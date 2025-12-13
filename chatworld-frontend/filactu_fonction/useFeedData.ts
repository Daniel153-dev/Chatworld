import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import apiClient from '../src/apiClient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import { ITEMS_PER_PAGE, VideoItem, UserProfile, FeedItem, PhotoItem } from './feedConstants';
import { TikTokPromotionSystem } from '../components/VideophotonotePromotionSystem';

type FeedNavigationProp = StackNavigationProp<TypeNavigation, 'FilActu'>;

const tikTokPromotionSystem = new TikTokPromotionSystem();

export const useFeedData = () => {
    const navigation = useNavigation<FeedNavigationProp>();
    const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [loadingMoreItems, setLoadingMoreItems] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [page, setPage] = useState(0);
    const [hasMoreItems, setHasMoreItems] = useState(true);
    const [suggestedUsers, setSuggestedUsers] = useState<UserProfile[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(true);

    const handleAuthenticationError = useCallback(() => {
        Alert.alert("Session expirée", "Veuillez vous reconnecter.");
        navigation.replace('Connexion');
    }, [navigation]);

    const fetchFeedItems = useCallback(async (pageToLoad: number) => {
        try {
            // Vérifier l'authentification
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                console.error("Erreur de session:", authResponse.error || "Pas de session active.");
                handleAuthenticationError();
                return { items: [], hasMore: false };
            }
            const userId = authResponse.data.user.id;
            setCurrentUserId(userId);

            const rangeStart = pageToLoad * ITEMS_PER_PAGE;
            const rangeEnd = rangeStart + ITEMS_PER_PAGE - 1;

            // Charger séquentiellement pour éviter surcharge serveur AWS
            const videosResponse = await apiClient.getVideosFeed(ITEMS_PER_PAGE, rangeStart);
            await new Promise(resolve => setTimeout(resolve, 600)); // Délai 600ms
            const photosResponse = await apiClient.getPhotosFeed(ITEMS_PER_PAGE, rangeStart);

            if (videosResponse.error || photosResponse.error) {
                throw new Error(videosResponse.error?.message || photosResponse.error?.message || "Erreur lors du chargement des publications.");
            }

            console.log('Raw videos data:', videosResponse.data);
            console.log('Raw photos data:', photosResponse.data);

            // Extraire les données des réponses API (structure: response.data.data)
            const videosArray = videosResponse.data?.data || [];
            const photosArray = photosResponse.data?.data || [];

            // Transformer les données en format attendu par le feed
            const rawVideos = videosArray.filter((video: any) => video.utilisateur_id !== null).map((item: any) => ({ 
                ...item, 
                type: 'video' as const,
                // Créer l'objet utilisateur à partir des données de l'item
                utilisateur: {
                    id: item.utilisateur_id,
                    prenom: item.prenom,
                    nom: item.nom,
                    username: item.username,
                    photo: item.user_photo === 'default_photo_url' ? null : item.user_photo,
                    badge_verified: item.badge_verified
                }
            }));
            const filteredVideos = rawVideos.filter((item: any) => !tikTokPromotionSystem.shouldRemoveVideo(item));
            
            const rawPhotos = photosArray.filter((photo: any) => photo.utilisateur_id !== null).map((item: any) => {
                console.log('Processing photo item (RAW):', item);
                
                return {
                    ...item, 
                    type: 'photo' as const,
                    // Créer l'objet utilisateur à partir des données de l'item
                    utilisateur: {
                        id: item.utilisateur_id,
                        prenom: item.prenom,
                        nom: item.nom,
                        username: item.username,
                        photo: item.user_photo === 'default_photo_url' ? null : item.user_photo,
                        badge_verified: item.badge_verified
                    },
                    // Garder les données exactement comme dans EcranDetailPhoto
                    url: item.url,
                    urls: item.urls,
                    images: [] // Seulement pour satisfaire le type, la vraie logique est dans le composant
                };
            });

            // Appliquer le filtre TikTok aux photos aussi
            const filteredPhotos = rawPhotos.filter((item: any) => !tikTokPromotionSystem.shouldRemovePhoto(item));

            console.log('Processed photos:', rawPhotos);
            console.log('Filtered photos (TikTok algorithm):', filteredPhotos);

            // Debug: Afficher les scores TikTok pour chaque item
            console.log('📊 TikTok Scores:');
            [...filteredVideos, ...filteredPhotos].forEach(item => {
                const breakdown = tikTokPromotionSystem.getScoreBreakdown(item);
                console.log(`${item.type} ${item.id}: Score=${breakdown.finalScore}, Level=${breakdown.level}, Verified=${breakdown.verifiedBonus}, Views=${breakdown.views}, Votes=${breakdown.votes}, Comments=${breakdown.comments}`);
            });

            // Fusionner et trier avec algorithme TikTok
            const combinedItems = [...filteredVideos, ...filteredPhotos];

            // Trier d'abord par statut sponsorisé, puis par score TikTok, puis par date
            combinedItems.sort((a, b) => {
                // Vérifier si les vidéos OU photos sont sponsorisées et actives
                const now = new Date();
                const isSponsoredA = a.is_sponsored && a.sponsored_until && new Date(a.sponsored_until) > now;
                const isSponsoredB = b.is_sponsored && b.sponsored_until && new Date(b.sponsored_until) > now;

                // Les contenus sponsorisés (vidéos ET photos) passent en premier
                if (isSponsoredA && !isSponsoredB) return -1;
                if (!isSponsoredA && isSponsoredB) return 1;

                // Si même statut de sponsorisation, trier par score TikTok
                const scoreA = tikTokPromotionSystem.calculateTikTokScore(a);
                const scoreB = tikTokPromotionSystem.calculateTikTokScore(b);

                if (scoreA !== scoreB) {
                    return scoreB - scoreA; // Score plus élevé en premier
                }

                // Si scores égaux, trier par date récente
                return new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime();
            });

            // Vérifier s'il y a plus de données à charger
            const hasMore = (combinedItems.length === (rangeEnd - rangeStart + 1));

            return { items: combinedItems as FeedItem[], hasMore: hasMore };
        } catch (err: any) {
            setError(err.message || "Une erreur est survenue lors du chargement des publications.");
            return { items: [], hasMore: false };
        }
    }, [handleAuthenticationError]);

    const fetchInitialData = useCallback(async () => {
        setLoadingInitial(true);
        setError(null);

        try {
            // Vérifier l'authentification avec apiClient
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                console.error("Erreur de session:", authResponse.error || "Pas de session active.");
                handleAuthenticationError();
                setLoadingInitial(false);
                setRefreshing(false);
                return;
            }
            
            const userId = authResponse.data.user.id;
            setCurrentUserId(userId);
            console.log("Current user ID:", userId);

            // Récupérer les utilisateurs suggérés (avec badge_verified) via apiClient
            console.log("🔍 Récupération des utilisateurs suggérés...");
            const suggestedUsersResponse = await apiClient.getSuggestedUsers();
            console.log("📋 Réponse suggestions:", suggestedUsersResponse);
            
            if (!suggestedUsersResponse.error && suggestedUsersResponse.data) {
                // La réponse API a le format: {data: {data: [...], success: true}}
                const suggestionsArray = suggestedUsersResponse.data.data || [];
                console.log("✅ Suggestions reçues:", suggestionsArray.length, "utilisateurs");
                console.log("📋 Détails suggestions:", suggestionsArray);
                setSuggestedUsers(suggestionsArray);
            } else {
                console.log("❌ Erreur suggestions:", suggestedUsersResponse.error);
                setSuggestedUsers([]);
            }
            setLoadingSuggestions(false);

            const { items: initialItems, hasMore: initialHasMore } = await fetchFeedItems(0);
            setFeedItems(initialItems);
            setPage(0);
            setHasMoreItems(initialHasMore);
            setLoadingInitial(false);

        } catch (err: any) {
            console.error("Erreur lors du chargement initial:", err);
            setError(err.message || "Une erreur est survenue lors du chargement initial.");
            setHasMoreItems(false);
            setSuggestedUsers([]);
            setLoadingInitial(false);
        } finally {
            setRefreshing(false);
        }
    }, [fetchFeedItems, handleAuthenticationError]);

    const fetchMoreItems = useCallback(async () => {
        if (!hasMoreItems || loadingMoreItems || refreshing) return;

        setLoadingMoreItems(true);
        try {
            const { items: newItems, hasMore: newHasMore } = await fetchFeedItems(page + 1);
            setFeedItems(prevItems => {
                const existingItemIds = new Set(prevItems.map(v => v.id));
                const uniqueNewItems = newItems.filter(v => !existingItemIds.has(v.id));
                return [...prevItems, ...uniqueNewItems];
            });
            setPage(prevPage => prevPage + 1);
            setHasMoreItems(newHasMore);
        } finally {
            setLoadingMoreItems(false);
        }
    }, [hasMoreItems, loadingMoreItems, refreshing, page, fetchFeedItems]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        setPage(0);
        setFeedItems([]);
        setHasMoreItems(true);
        await fetchInitialData();
    }, [fetchInitialData]);

    const handleFollow = useCallback(async (userToFollowId: string) => {
        if (!currentUserId) {
            Alert.alert("Erreur", "Vous devez être connecté pour suivre des comptes.");
            return;
        }
        
        // Retirer immédiatement l'utilisateur des suggestions
        setSuggestedUsers(prevSuggestions => prevSuggestions.filter(user => user.id !== userToFollowId));
        
        try {
            const followResponse = await apiClient.followUser(userToFollowId);
            if (followResponse.error) {
                console.error("Erreur lors de l'abonnement:", followResponse.error);
                Alert.alert("Erreur", "Impossible de suivre cet utilisateur. Veuillez réessayer.");
                
                // Recharger les suggestions en cas d'erreur
                const suggestedUsersResponse = await apiClient.getSuggestedUsers();
                if (!suggestedUsersResponse.error && suggestedUsersResponse.data) {
                    setSuggestedUsers(suggestedUsersResponse.data);
                }
                return;
            }
            
            // Message de succès
            Alert.alert("Succès", "Vous suivez maintenant ce compte !");
            
        } catch (e: any) {
            console.error("Erreur inattendue lors du suivi:", e.message);
            Alert.alert("Erreur", "Une erreur inattendue est survenue lors du suivi.");
            
            // Recharger les suggestions en cas d'erreur
            try {
                const suggestedUsersResponse = await apiClient.getSuggestedUsers();
                if (!suggestedUsersResponse.error && suggestedUsersResponse.data) {
                    setSuggestedUsers(suggestedUsersResponse.data);
                }
            } catch (reloadError) {
                console.error("Erreur lors du rechargement des suggestions:", reloadError);
            }
        }
    }, [currentUserId]);

    // ✅ FONCTION DÉSACTIVÉE - Maintenant gérée par le ViewTracker
    const handleItemViewed = useCallback(async (itemId: string) => {
        // Cette fonction est maintenant gérée par le ViewTracker
        // On garde juste pour la compatibilité mais elle ne fait rien
        console.log(`📝 handleItemViewed appelé pour ${itemId} (géré par ViewTracker maintenant)`);
    }, []);
    
    const handleCommentSubmit = useCallback(async (postId: string, commentText: string) => {
        if (!currentUserId) {
            Alert.alert("Erreur", "Vous devez être connecté pour commenter.");
            return;
        }
        
        if (!commentText.trim()) {
            Alert.alert("Erreur", "Le commentaire ne peut pas être vide.");
            return;
        }

        try {
            // Utiliser apiClient pour ajouter un commentaire (vous devrez implémenter cette méthode)
            const response = await apiClient.addComment(postId, commentText);
            
            if (response.error) {
                console.error("Erreur lors de l'ajout du commentaire:", response.error);
                Alert.alert("Erreur", "Impossible d'ajouter le commentaire. Veuillez réessayer.");
            } else {
                Alert.alert("Succès", "Votre commentaire a été ajouté !");
            }
        } catch (e: any) {
            console.error("Erreur inattendue lors de l'ajout du commentaire:", e.message);
            Alert.alert("Erreur", "Une erreur inattendue est survenue.");
        }
    }, [currentUserId]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    return {
        feedItems,
        loadingInitial,
        loadingMoreItems,
        refreshing,
        error,
        currentUserId,
        page,
        hasMoreItems,
        suggestedUsers,
        loadingSuggestions,
        fetchMoreItems,
        onRefresh,
        handleFollow,
        handleItemViewed,
        handleCommentSubmit,
        setFeedItems,
    };
};