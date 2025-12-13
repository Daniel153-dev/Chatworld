import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    Image,
    ActivityIndicator,
    Alert,
    ScrollView,
    TouchableOpacity,
    Modal,
    FlatList,
    Button,
    Dimensions,
    Platform,
    StatusBar as RNStatusBar,
    SafeAreaView
} from 'react-native';

import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient'; // Updated import
import { useIsFocused } from '@react-navigation/native';
import CarteVideo from '../components/CarteVideo';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import styles, { NUM_COLUMNS, ITEM_MARGIN, ITEM_SIZE, ITEM_HEIGHT, HORIZONTAL_PADDING } from './EcranAutreProfilUtilisateurStyles';
import { useProducts, Produit } from '../components/ProductContext';
import ProductDetailsModal from '../components/ProductDetailsModal';
import DonationToUserModal from '../components/DonationToUserModal';

import { createFollowNotification } from '../services/notificationService';

const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');

interface UserProfile {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified: boolean;
    email: string;
    bio: string | null;
    username?: string | null;
    is_pro: boolean;
    categorie_pro: string | null;
}

interface CommentItem {
    id: string;
}

export interface VideoItem {
    id: string;
    url: string;
    description: string | null;
    date_creation: string;
    utilisateur_id: string;
    co_author_id?: string | null;
    auteur: UserProfile;
    coAuteur?: UserProfile | null;
    comment_count?: number;
    view_count?: number;
    thumbnail_url?: string;
    thumbnail_text?: string | null;
    thumbnail_text_position?: { top: number, left: number } | null;
    commentaires?: CommentItem[];
}

interface PhotoItem {
    id: string;
    utilisateur_id: string;
    url: string;
    urls?: string[] | null;
    description: string | null;
    date_creation: string;
    width: number | null;
    height: number | null;
    view_count: number;
    comment_count: number;
}

type Props = NativeStackScreenProps<TypeNavigation, 'AutreProfilUtilisateur'>;

// Composant Skeleton
const ProfileSkeleton = () => (
    <View style={styles.skeletonContainer}>
        <View style={styles.skeletonPhoto} />
        <View style={styles.skeletonTextContainer}>
            <View style={styles.skeletonTextLong} />
            <View style={styles.skeletonTextShort} />
        </View>
        <View style={styles.skeletonBio} />
        <View style={styles.skeletonFollowContainer}>
            <View style={styles.skeletonFollowItem} />
            <View style={styles.skeletonFollowItem} />
        </View>
        <View style={styles.skeletonButtonContainer}>
            <View style={styles.skeletonButton} />
            <View style={styles.skeletonButton} />
            <View style={styles.skeletonButton} />
        </View>
    </View>
);

const ContentGridSkeleton = () => (
    <View style={styles.videoGrid}>
        {[...Array(6)].map((_, index) => (
            <View key={index} style={[styles.videoGridItem, { width: ITEM_SIZE, margin: ITEM_MARGIN }]}>
                <View style={styles.skeletonVideo} />
            </View>
        ))}
    </View>
);

const EcranAutreProfilUtilisateur = ({ route, navigation }: Props) => {
    const { userId } = route.params;
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [followersCount, setFollowersCount] = useState(0);
    const [followingCount, setFollowingCount] = useState(0);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isBlockedByCurrentUser, setIsBlockedByCurrentUser] = useState(false);
    const [hasBlockedCurrentUser, setHasBlockedCurrentUser] = useState(false);
    const isFocused = useIsFocused();
    const [showListModal, setShowListModal] = useState(false);
    const [modalTitle, setModalTitle] = useState('');
    const [modalData, setModalData] = useState<any[]>([]);
    const [listLoading, setListLoading] = useState(false);
    const [userVideos, setUserVideos] = useState<VideoItem[]>([]);
    const [userPhotos, setUserPhotos] = useState<PhotoItem[]>([]);
    const [videosLoading, setVideosLoading] = useState(true);
    const [photosLoading, setPhotosLoading] = useState(true);
    const [videosError, setVideosError] = useState<string | null>(null);
    const [photosError, setPhotosError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'videos' | 'photos' | 'boutique'>('videos');
    const [donationModalVisible, setDonationModalVisible] = useState(false);

    // États pour la boutique
    const { products, loading: productsLoading, error: productsError } = useProducts();
    const [userProducts, setUserProducts] = useState<Produit[]>([]);
    const [productsLoadingUser, setProductsLoadingUser] = useState(true);
    const [productsErrorUser, setProductsErrorUser] = useState<string | null>(null);
    const [showProductModal, setShowProductModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Produit | null>(null);

    const trackProfileView = async () => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (!authResponse.data?.valid || authResponse.data.user.id === userId) {
                return;
            }
            await apiClient.trackProfileView(userId);
            console.log('Profile view tracked for user:', userId);
        } catch (e: any) {
            console.error('Error tracking profile view:', e);
        }
    };

    const fetchCurrentUserIdAndProfile = useCallback(async () => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error) throw new Error(authResponse.error);

            const id = authResponse.data?.valid ? authResponse.data.user.id : null;
            setCurrentUserId(id);

            if (id) {
                const profileResponse = await apiClient.getUserProfile();
                if (profileResponse.error) {
                    console.error('Error fetching current user profile:', profileResponse.error);
                } else {
                    setCurrentUserProfile(profileResponse.data);
                }
            }
        } catch (e: any) {
            console.error('Error fetching current user:', e);
            setCurrentUserId(null);
            setCurrentUserProfile(null);
        }
    }, []);

    const fetchUserProfile = useCallback(async () => {
        setLoading(true);
        if (!userId) {
            Alert.alert("Erreur", "ID utilisateur manquant pour afficher le profil.");
            navigation.goBack();
            setLoading(false);
            return;
        }
        try {
            const response = await apiClient.getUserById(userId);
            if (response.error) {
                console.error('Error fetching user profile:', response.error);
                Alert.alert("Erreur", "Impossible de charger le profil de cet utilisateur.");
                setProfile(null);
            } else if (response.data && response.data.user) {
                console.log('👤 Profil utilisateur reçu:', response.data.user);
                setProfile(response.data.user);
            } else {
                Alert.alert("Profil introuvable", "Ce profil utilisateur n'existe pas.");
                navigation.goBack();
            }
        } catch (e: any) {
            console.error('Unexpected error fetching profile:', e);
            Alert.alert("Erreur", "Une erreur inattendue est survenue.");
        } finally {
            setLoading(false);
        }
    }, [userId, navigation]);

    const fetchUserVideos = useCallback(async () => {
        console.log('📹 Démarrage du chargement des vidéos pour userId:', userId);
        setVideosLoading(true);
        setVideosError(null);
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            console.log('🚫 Chargement vidéos annulé - utilisateur bloqué');
            setUserVideos([]);
            setVideosLoading(false);
            return;
        }
        try {
            const response = await apiClient.getUserVideos(userId);
            console.log('📹 Réponse API vidéos:', response);
            if (response.error) {
                console.error("Error loading user videos:", response.error);
                setVideosError("Impossible de charger les vidéos.");
                return;
            }
            if (response.data) {
                console.log('📹 Vidéos chargées:', response.data.length, 'vidéos trouvées');
                setUserVideos(response.data);
            } else {
                console.log('📹 Aucune donnée vidéo retournée');
                setUserVideos([]);
            }
        } catch (e: any) {
            console.error('Error fetching videos:', e);
            setVideosError("Une erreur est survenue lors du chargement des vidéos.");
        } finally {
            setVideosLoading(false);
        }
    }, [userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const fetchUserPhotos = useCallback(async () => {
        console.log('📸 Démarrage du chargement des photos pour userId:', userId);
        setPhotosLoading(true);
        setPhotosError(null);
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            console.log('🚫 Chargement photos annulé - utilisateur bloqué');
            setUserPhotos([]);
            setPhotosLoading(false);
            return;
        }
        try {
            const response = await apiClient.getUserPhotos(userId);
            console.log('📸 Réponse API photos:', response);
            if (response.error) {
                console.error("Error loading user photos:", response.error);
                setPhotosError("Impossible de charger les photos.");
                return;
            }
            if (response.data) {
                console.log('📸 Photos chargées:', response.data.length, 'photos trouvées');
                setUserPhotos(response.data);
            } else {
                console.log('📸 Aucune donnée photo retournée');
                setUserPhotos([]);
            }
        } catch (e: any) {
            console.error('Error fetching photos:', e);
            setPhotosError("Une erreur est survenue lors du chargement des photos.");
        } finally {
            setPhotosLoading(false);
        }
    }, [userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const fetchUserProducts = useCallback(async () => {
        setProductsLoadingUser(true);
        setProductsErrorUser(null);
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            setUserProducts([]);
            setProductsLoadingUser(false);
            return;
        }
        try {
            const response = await apiClient.getUserProducts(userId);
            if (response.error) {
                setProductsErrorUser("Impossible de charger les produits.");
                setUserProducts([]);
            } else if (response.data && response.data.success && response.data.data) {
                setUserProducts(response.data.data);
            } else if (response.data && response.data.products) {
                setUserProducts(response.data.products);
            } else {
                setUserProducts([]);
            }
        } catch (e: any) {
            console.error('Error fetching products:', e);
            setProductsErrorUser("Une erreur est survenue lors du chargement des produits.");
        } finally {
            setProductsLoadingUser(false);
        }
    }, [userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const fetchFollowCounts = useCallback(async () => {
        if (!userId || isBlockedByCurrentUser || hasBlockedCurrentUser) {
            setFollowersCount(0);
            setFollowingCount(0);
            return;
        }
        try {
            // Utiliser les fonctions existantes de l'apiClient
            const followersResponse = await apiClient.getUserFollowers(userId);
            const followingResponse = await apiClient.getUserFollowing(userId);

            // Utiliser pagination.total_items au lieu de data.length
            setFollowersCount(followersResponse.data?.pagination?.total_items || 0);
            setFollowingCount(followingResponse.data?.pagination?.total_items || 0);
        } catch (error: any) {
            console.error('Error fetching follow counts:', error);
        }
    }, [userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const checkFollowingStatus = useCallback(async () => {
        if (!currentUserId || !userId || currentUserId === userId) {
            setIsFollowing(false);
            return;
        }
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            setIsFollowing(false);
            return;
        }
        try {
            // Vérifier le statut de suivi avec l'API
            const response = await apiClient.checkIfFollowing(userId);

            console.log('Check following response:', response);

            if (response.data && response.data.success && !response.error) {
                setIsFollowing(response.data.data?.isFollowing || false);
                console.log('Follow status checked for:', userId, 'isFollowing:', response.data.data?.isFollowing);
            } else {
                setIsFollowing(false);
                console.log('Failed to check follow status or user not following');
            }
        } catch (err: any) {
            console.error('Error checking follow status:', err);
            setIsFollowing(false);
        }
    }, [currentUserId, userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const checkBlockingStatus = useCallback(async () => {
        if (!currentUserId || !userId || currentUserId === userId) {
            setIsBlockedByCurrentUser(false);
            setHasBlockedCurrentUser(false);
            return;
        }
        try {
            // TODO: Implémenter getBlockStatus dans apiClient
            console.log('Checking block status for:', userId);
            setIsBlockedByCurrentUser(false);
            setHasBlockedCurrentUser(false);
        } catch (err: any) {
            console.error('Error checking block status:', err);
            setIsBlockedByCurrentUser(false);
            setHasBlockedCurrentUser(false);
        }
    }, [currentUserId, userId]);

    const handleFollowToggle = useCallback(async () => {
        if (!currentUserId || !userId || currentUserId === userId) return;
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            Alert.alert("Action impossible", "Le suivi n'est pas possible en raison d'un blocage.");
            return;
        }

        console.log('🔐 DEBUG AUTH - currentUserId:', currentUserId);
        console.log('🎯 DEBUG TARGET - userId:', userId);
        console.log('📝 DEBUG ACTION - wasFollowing:', isFollowing);

        const wasFollowing = isFollowing;

        try {
            // Appel API réel pour follow/unfollow
            const response = wasFollowing
                ? await apiClient.unfollowUser(userId)
                : await apiClient.followUser(userId);

            console.log('Follow API response:', JSON.stringify(response, null, 2));

            // Vérifier si c'est une erreur
            if (response.error) {
                throw new Error(response.error);
            }

            // Le backend retourne { success: true, data: { following: true/false } }
            // L'apiClient encapsule ça dans { data: {...} }
            if (response.data && response.data.success) {
                console.log(wasFollowing ? 'Successfully unfollowed user:' : 'Successfully followed user:', userId);

                // Mettre à jour l'état de suivi basé sur la réponse du serveur
                const newFollowingStatus = response.data.data?.following;
                if (typeof newFollowingStatus === 'boolean') {
                    setIsFollowing(newFollowingStatus);
                    // Mettre à jour le compteur localement
                    setFollowersCount(prev => newFollowingStatus ? prev + 1 : prev - 1);
                } else {
                    // Si pas de retour explicite, recharger depuis l'API
                    await fetchFollowCounts();
                    await checkFollowingStatus();
                }
            } else {
                // Même si pas de confirmation explicite, si pas d'erreur, on considère que ça a marché
                console.log('Follow/unfollow completed without explicit success flag');
                await fetchFollowCounts();
                await checkFollowingStatus();
            }
        } catch (err: any) {
            console.error('Error during follow/unfollow:', err);
            Alert.alert("Erreur", "Impossible de mettre à jour le statut de suivi.");
        }
    }, [currentUserId, userId, isFollowing, isBlockedByCurrentUser, hasBlockedCurrentUser, currentUserProfile, fetchFollowCounts]);

    const handleBlockToggle = useCallback(async () => {
        if (!currentUserId || !userId || currentUserId === userId) return;
        try {
            // TODO: Implémenter blockUser/unblockUser dans apiClient
            console.log(isBlockedByCurrentUser ? 'Unblocking user:' : 'Blocking user:', userId);

            Alert.alert("Succès", isBlockedByCurrentUser
                ? `Vous avez débloqué ${profile?.prenom || 'cet utilisateur'}.`
                : `Vous avez bloqué ${profile?.prenom || 'cet utilisateur'}.`);

            setIsBlockedByCurrentUser(!isBlockedByCurrentUser);
            setHasBlockedCurrentUser(false);
            fetchFollowCounts();
            fetchUserVideos();
            fetchUserPhotos();
            checkFollowingStatus();
        } catch (err: any) {
            console.error('Error during block/unblock:', err);
            Alert.alert("Erreur", "Impossible de mettre à jour le statut de blocage.");
        }
    }, [currentUserId, userId, isBlockedByCurrentUser, profile, fetchFollowCounts, fetchUserVideos, fetchUserPhotos, checkFollowingStatus]);

    const fetchAndShowList = useCallback(async (type: 'followers' | 'following') => {
        if (!userId || isBlockedByCurrentUser || hasBlockedCurrentUser) {
            Alert.alert("Accès refusé", "Vous ne pouvez pas voir cette liste en raison d'un blocage.");
            return;
        }
        setListLoading(true);
        setModalTitle(type === 'followers' ? 'Abonnés' : 'Abonnements');
        setShowListModal(true);
        setModalData([]);
        try {
            console.log(`📋 Fetching ${type} for userId:`, userId);
            const response = type === 'followers'
                ? await apiClient.getUserFollowers(userId)
                : await apiClient.getUserFollowing(userId);

            console.log(`📋 ${type} API response:`, JSON.stringify(response, null, 2));

            if (response.error) throw new Error(response.error);

            const users = response.data?.data || [];
            console.log(`📋 Found ${users.length} ${type}:`, users);
            setModalData(users);
        } catch (error: any) {
            console.error(`Error loading ${type}:`, error);
            Alert.alert("Erreur", `Impossible de charger la liste des ${type}.`);
            setModalData([]);
        } finally {
            setListLoading(false);
        }
    }, [userId, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    const handleVideoViewed = useCallback(async (videoId: string) => {
        if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
            return;
        }
        try {
            // TODO: Implémenter trackVideoView dans apiClient si nécessaire
            console.log('Video view tracked for video:', videoId);
            setUserVideos(prevVideos =>
                prevVideos.map(video =>
                    video.id === videoId
                        ? { ...video, view_count: (video.view_count || 0) + 1 }
                        : video
                )
            );
        } catch (e: any) {
            console.error('Error tracking video view:', e);
        }
    }, [isBlockedByCurrentUser, hasBlockedCurrentUser]);

    useEffect(() => {
        navigation.setOptions({
            headerLeft: () => (
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginLeft: 10 }}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
            ),
            headerTitle: '',
            headerStyle: {
                backgroundColor: '#1a001a',
            },
            headerTintColor: '#fff',
        });
    }, [navigation]);

    const getPublicImageUrl = useCallback((imagePath: string | null): string => {
        console.log('🔍 getPublicImageUrl appelée avec:', imagePath);

        if (!imagePath) {
            // Plusieurs fallbacks pour l'image par défaut
            const fallbackUrls = [
                "https://placehold.co/300x300/A55EEA/fff?text=Produit",
                "https://via.placeholder.com/300x300/A55EEA/ffffff?text=Produit"
            ];
            console.log('📷 Pas d\'image, utilisation fallback:', fallbackUrls[0]);
            return fallbackUrls[0];
        }

        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            console.log('📷 URL complète trouvée:', imagePath);
            return imagePath;
        }

        // Essayer différents formats d'URL
        const currentBaseURL = apiClient.getCurrentBaseURL();
        const baseUrlWithoutApi = currentBaseURL.replace('/api', '');

        const possibleUrls = [
            `${baseUrlWithoutApi}/api/images/${imagePath}`,
            `${baseUrlWithoutApi}/images/${imagePath}`,
            `https://filactualiter.s3.eu-west-2.wasabisys.com/products/${imagePath}`,
            `${currentBaseURL}/images/${imagePath}`
        ];

        const finalUrl = possibleUrls[0];
        console.log('📷 URL générée:', finalUrl);
        console.log('📷 Toutes les possibilités:', possibleUrls);

        return finalUrl;
    }, []);

    const handleProductPress = (product: Produit) => {
        setSelectedProduct(product);
        setShowProductModal(true);
    };

    const handleInterestPress = async (productId: string) => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (!authResponse.data?.valid) {
                Alert.alert("Connexion requise", "Vous devez être connecté pour marquer un produit comme 'intéressé'.");
                return;
            }

            const currentUserId = authResponse.data.user.id;
            const product = userProducts.find(p => p.id === productId);
            if (product && product.user_id === currentUserId) {
                Alert.alert("Action impossible", "Vous ne pouvez pas marquer votre propre produit comme 'intéressé'.");
                return;
            }

            try {
                console.log('🔍 [INTEREST] Début enregistrement intérêt:', {
                    productId,
                    userId: currentUserId,
                    url: `/products/${productId}/interest`,
                    timestamp: new Date().toISOString()
                });

                // Enregistrer l'intérêt directement - le backend gère les doublons
                const response = await apiClient.post(`/products/${productId}/interest`);

                console.log('🌟 [INTEREST] Réponse serveur:', response);

                // Rediriger vers la conversation avec le vendeur
                if (product) {
                    console.log('🔄 Redirection vers conversation avec vendeur:', product.utilisateur);
                    (navigation as any).navigate('MainTabs', {
                        screen: 'MessagesStack',
                        params: {
                            screen: 'EcranMessage',
                            params: {
                                otherUserId: product.user_id,
                                otherUserPrenom: product.utilisateur?.prenom || profile?.prenom,
                                otherUserNom: product.utilisateur?.nom || profile?.nom,
                                otherUserPhoto: product.utilisateur?.photo || profile?.photo,
                                otherUserVerified: product.utilisateur?.badge_verified || profile?.badge_verified || false,
                            }
                        }
                    });
                    setShowProductModal(false);
                }

            } catch (apiError: any) {
                console.error('🔥 [INTEREST ERROR] Détails complets de l\'erreur:', {
                    message: apiError.message,
                    response: apiError.response,
                    status: apiError.response?.status,
                    data: apiError.response?.data,
                    url: `/products/${productId}/interest`,
                    method: 'POST'
                });

                // Gestion spéciale pour les doublons (erreur 400 avec message spécifique)
                if (apiError.response?.status === 400 && apiError.response?.data?.data?.alreadyInterested) {
                    console.log('ℹ️ Déjà intéressé, redirection vers conversation quand même');
                    // Rediriger vers la conversation même si déjà intéressé
                    if (product) {
                        (navigation as any).navigate('MainTabs', {
                            screen: 'MessagesStack',
                            params: {
                                screen: 'EcranMessage',
                                params: {
                                    otherUserId: product.user_id,
                                    otherUserPrenom: product.utilisateur?.prenom || profile?.prenom,
                                    otherUserNom: product.utilisateur?.nom || profile?.nom,
                                    otherUserPhoto: product.utilisateur?.photo || profile?.photo,
                                    otherUserVerified: product.utilisateur?.badge_verified || profile?.badge_verified || false,
                                }
                            }
                        });
                        setShowProductModal(false);
                    }
                } else {
                    Alert.alert("Erreur", "Impossible d'enregistrer votre intérêt. Veuillez réessayer.");
                }
            }
        } catch (error: any) {
            console.error('Error marking product interest:', error);
            Alert.alert("Erreur", `Impossible d'enregistrer votre intérêt: ${error.message}`);
        }
    };

    // FONCTION SIMPLE POUR AFFICHER LES VIDÉOS
    const renderVideoItem = useCallback((itemData, globalIndex?) => {
        const { item } = itemData;
        // Construction simple de l'URL thumbnail
        let thumbnailUrl = item.thumbnail_url;
        if (!thumbnailUrl && item.url && item.url.includes('filactualiter')) {
            const fileName = item.url.split('/').pop();
            if (fileName) {
                const nameWithoutExtension = fileName.replace(/\.[^/.]+$/, "");
                thumbnailUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/videos/thumbnails/${nameWithoutExtension}_thumbnail.jpg`;
            }
        }
        if (!thumbnailUrl) {
            thumbnailUrl = 'https://filactualiter.s3.eu-west-2.wasabisys.com/videos/default-video-thumbnail.jpg';
        }

        return (
            <View style={[{ width: ITEM_SIZE, height: ITEM_HEIGHT }]}>
                <CarteVideo
                    videoId={item.id}
                    videoUrl={item.url}
                    videoDescription={item.description}
                    thumbnailUrl={thumbnailUrl}
                    thumbnailText={item.thumbnail_text}
                    thumbnailTextPosition={item.thumbnail_text_position}
                    style={[styles.videoCard, { width: ITEM_SIZE, height: ITEM_HEIGHT }]}
                onPressFullScreen={() => {
                    // Transformer les vidéos au format attendu par EcranDetailVideoProfil
                    const formattedVideos = userVideos.map((video: any) => ({
                        ...video,
                        auteur: {
                            id: video.utilisateur_id || profile?.id || '',
                            nom: video.nom || profile?.nom || '',
                            prenom: video.prenom || profile?.prenom || '',
                            username: video.username || profile?.username || '',
                            photo: video.user_photo || profile?.photo || null,
                            badge_verified: video.badge_verified ?? profile?.badge_verified ?? false,
                        },
                        coAuteur: video.co_author_id ? {
                            id: video.co_author_id,
                            nom: video.co_author_nom || '',
                            prenom: video.co_author_prenom || '',
                            username: video.co_author_username || '',
                            photo: video.co_author_photo || null,
                            badge_verified: video.co_author_badge_verified || false,
                        } : null,
                    }));

                    console.log('🎥 Navigating to EcranDetailVideoProfil with formatted videos:', formattedVideos.length);

                    navigation.navigate('EcranDetailVideoProfil', {
                        videos: formattedVideos,
                        initialVideoId: item.id,
                        userId: item.utilisateur_id
                    });
                }}
                showDeleteOption={false}
                viewsCount={item.view_count}
                commentsCount={item.comment_count}
                onVideoWatchedForThreshold={async (videoId: string) => {
                    // Optionnel: fonction appelée quand la vidéo est regardée
                    console.log('Video watched for threshold:', videoId);
                }}
            />
            </View>
        );
    }, [userVideos, navigation]);

    // FONCTION SIMPLE POUR AFFICHER LES PHOTOS (exactement comme EcranProfil.tsx)
    const renderPhotoItem = useCallback(({ item }) => {
        // LOGIQUE BRUTALE ET SIMPLE - comme EcranProfil.tsx
        let photoUrl = item.url;

        // Si on a plusieurs URLs, prendre la première
        if (item.urls && Array.isArray(item.urls) && item.urls.length > 0) {
            photoUrl = item.urls[0];
        }

        // Si pas d'URL complète, construire l'URL Wasabi
        if (photoUrl && !photoUrl.startsWith('http')) {
            // Nettoyer les slashes doubles
            photoUrl = photoUrl.replace(/^\/+/, '');
            // Construire l'URL Wasabi finale
            photoUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/photos/${photoUrl}`;
        }

        return (
            <TouchableOpacity
                style={[styles.photoCard, { width: ITEM_SIZE, height: ITEM_HEIGHT }]}
                onPress={() => navigation.navigate('EcranDetailPhoto', {
                    initialPhoto: item,
                    userId: item.utilisateur_id,
                })}
            >
                <Image
                    source={{ uri: photoUrl }}
                    style={styles.photoImage}
                    defaultSource={require('../assets/default.png')}
                />
                {item.urls && item.urls.length > 1 && (
                    <View style={styles.carouselIconContainer}>
                        <MaterialIcons name="collections" size={16} color="#fff" />
                    </View>
                )}
            </TouchableOpacity>
        );
    }, [navigation]);

    // FONCTION SIMPLE POUR AFFICHER LES PRODUITS
    const renderProductItem = useCallback(({ item }: { item: Produit }) => {
        // Utiliser directement photo_url de la base de données ou fallback sur photoUri
        const productImageUrl = item.photo_url || getPublicImageUrl(item.photoUri);

        // Debug log pour voir les URLs générées
        console.log('🖼️ Rendu produit:', {
            id: item.id,
            nom: item.nom,
            photo_url: item.photo_url,
            photoUri: item.photoUri,
            productImageUrl: productImageUrl
        });

        return (
            <View style={{ width: ITEM_SIZE, height: ITEM_HEIGHT }}>
                <TouchableOpacity
                    style={styles.productCard}
                    onPress={() => handleProductPress(item)}
                >
                    <Image
                        source={{ uri: productImageUrl }}
                        style={styles.productImage}
                        defaultSource={require('../assets/default.png')}
                        onError={(e) => {
                            console.log('❌ Erreur de chargement image produit:', {
                                productId: item.id,
                                photo_url: item.photo_url,
                                photoUri: item.photoUri,
                                productImageUrl: productImageUrl,
                                error: e.nativeEvent.error
                            });
                        }}
                        onLoad={() => {
                            console.log('✅ Image produit chargée avec succès:', {
                                productId: item.id,
                                productImageUrl: productImageUrl
                            });
                        }}
                    />
                    <View style={styles.productOverlay}>
                        <Text style={styles.productName} numberOfLines={1}>{item.nom}</Text>
                        <Text style={styles.productPrice}>{item.prix.toFixed(2)} €</Text>
                    </View>
                </TouchableOpacity>
            </View>
        );
    }, [getPublicImageUrl, handleProductPress]);

    useEffect(() => {
        fetchCurrentUserIdAndProfile();
        if (isFocused) {
            trackProfileView();
        }
    }, [fetchCurrentUserIdAndProfile, isFocused]);

    useEffect(() => {
        if (isFocused && userId) {
            fetchUserProfile();
        }
    }, [userId, isFocused, fetchUserProfile]);

    useEffect(() => {
        if (isFocused && currentUserId && userId) {
            checkBlockingStatus();
        }
    }, [isFocused, currentUserId, userId, checkBlockingStatus]);

    useEffect(() => {
        if (isFocused && profile && !isBlockedByCurrentUser && !hasBlockedCurrentUser) {
            console.log('🔄 Chargement des données pour utilisateur:', userId);
            fetchFollowCounts();
            fetchUserVideos();
            fetchUserPhotos();
            fetchUserProducts();
            checkFollowingStatus();
        }
    }, [isFocused, profile, isBlockedByCurrentUser, hasBlockedCurrentUser, fetchFollowCounts, fetchUserVideos, fetchUserPhotos, fetchUserProducts, checkFollowingStatus]);

    // UseEffect séparé pour forcer le rechargement quand l'utilisateur change
    useEffect(() => {
        if (userId && profile && !loading) {
            console.log('🔄 Rechargement forcé des médias pour utilisateur:', userId);
            fetchUserVideos();
            fetchUserPhotos();
        }
    }, [userId, profile, loading, fetchUserVideos, fetchUserPhotos]);


    const startConversation = useCallback(() => {
        if (profile && profile.id) {
            if (isBlockedByCurrentUser || hasBlockedCurrentUser) {
                Alert.alert("Action impossible", "Vous ne pouvez pas démarrer de conversation en raison d'un blocage.");
                return;
            }
            navigation.navigate('MainTabs', {
                screen: 'MessagesStack',
                params: {
                    screen: 'EcranMessage',
                    params: {
                        otherUserId: profile.id,
                        otherUserPrenom: profile.prenom,
                        otherUserNom: profile.nom,
                    },
                },
            });
        } else {
            Alert.alert("Erreur", "Impossible de démarrer la conversation. Informations de profil manquantes.");
        }
    }, [profile, navigation, isBlockedByCurrentUser, hasBlockedCurrentUser]);

    if (loading) {
        return (
            <ScrollView contentContainerStyle={styles.container}>
                <ProfileSkeleton />
                <Text style={styles.sectionTitle}>Contenu</Text>
                <ContentGridSkeleton />
            </ScrollView>
        );
    }

    if (!profile) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Profil non disponible.</Text>
                <Button title="Retour" onPress={() => navigation.goBack()} color="#bb86fc" />
            </View>
        );
    }

    if (hasBlockedCurrentUser) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Cet utilisateur vous a bloqué(e). Vous ne pouvez pas voir son profil.</Text>
                <Button title="Retour" onPress={() => navigation.goBack()} color="#bb86fc" />
            </View>
        );
    }

    // Composant pour le header du profil (comme ListHeaderComponent dans EcranProfil.tsx)
    const ListHeader = () => (
        <SafeAreaView style={{ backgroundColor: '#1a001a' }}>
            <View style={styles.container}>
                {isBlockedByCurrentUser ? (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>Vous avez bloqué {profile.prenom} {profile.nom}.</Text>
                        <TouchableOpacity style={styles.unblockButton} onPress={handleBlockToggle}>
                            <Text style={styles.actionButtonText}>Débloquer</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        {console.log('✅ RENDU PRINCIPAL - Affichage du profil pour:', profile.prenom, profile.nom)}
                        {/* HEADER DU PROFIL */}
                        <Image
                            source={(profile?.photo && profile.photo !== 'default_photo_url') ? { uri: profile.photo } : DEFAULT_PROFILE_PHOTO}
                            style={styles.photo}
                        />
                        <View style={styles.nameBadgeContainer}>
                            <Text style={styles.nom}>{profile.prenom} {profile.nom}</Text>
                            {profile.badge_verified && (
                                <Image source={VerifiedBadgeImage} style={styles.badgeIcon} />
                            )}
                        </View>

                        <View style={styles.proStatusContainer}>
                            <Text style={styles.proStatusLabel}>Statut : </Text>
                            <Text style={styles.proStatusValue}>
                                {profile.is_pro ? 'Compte Professionnel' : 'Compte Standard'}
                            </Text>
                            {profile.is_pro && profile.categorie_pro && (
                                <Text style={styles.proCategoryValue}> ({profile.categorie_pro})</Text>
                            )}
                        </View>

                        <View style={styles.infoContainer}>
                            <Text style={styles.info}>Bio : {profile.bio || 'Pas de bio.'}</Text>
                        </View>

                        <View style={styles.followCountsContainer}>
                            <TouchableOpacity style={styles.followCountItem} onPress={() => fetchAndShowList('followers')}>
                                <Text style={styles.followCountNumber}>{followersCount}</Text>
                                <Text style={styles.followCountLabel}>Abonnés</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.followCountItem} onPress={() => fetchAndShowList('following')}>
                                <Text style={styles.followCountNumber}>{followingCount}</Text>
                                <Text style={styles.followCountLabel}>Abonnements</Text>
                            </TouchableOpacity>
                        </View>

                        {currentUserId && userId && currentUserId !== userId && (
                            <View style={styles.actionButtonsContainer}>
                                <TouchableOpacity
                                    style={[styles.actionButton, isFollowing ? styles.unfollowButton : styles.followButton]}
                                    onPress={handleFollowToggle}
                                >
                                    <Text style={styles.actionButtonText}>
                                        {isFollowing ? 'Désabonner' : 'Suivre'}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.messageButton]}
                                    onPress={startConversation}
                                >
                                    <Text style={styles.actionButtonText}>Écrire</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.actionButton, isBlockedByCurrentUser ? styles.unblockButton : styles.blockButton]}
                                    onPress={handleBlockToggle}
                                >
                                    <Text style={styles.actionButtonText}>
                                        {isBlockedByCurrentUser ? 'Débloquer' : 'Bloquer'}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.donateButton]}
                                    onPress={() => setDonationModalVisible(true)}
                                >
                                    <Ionicons name="heart" size={18} color="#fff" style={{ marginRight: 5 }} />
                                    <Text style={styles.actionButtonText}>Faire un don</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* ONGLETS */}
                        <View style={styles.tabContainer}>
                            <TouchableOpacity
                                style={[styles.tabButton, activeTab === 'videos' && styles.activeTab]}
                                onPress={() => setActiveTab('videos')}
                            >
                                <Text style={[styles.tabText, activeTab === 'videos' && styles.activeTabText]}>
                                    Vidéos ({Array.isArray(userVideos) ? userVideos.length : 0})
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabButton, activeTab === 'photos' && styles.activeTab]}
                                onPress={() => setActiveTab('photos')}
                            >
                                <Text style={[styles.tabText, activeTab === 'photos' && styles.activeTabText]}>
                                    Photos ({Array.isArray(userPhotos) ? userPhotos.length : 0})
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabButton, activeTab === 'boutique' && styles.activeTab]}
                                onPress={() => setActiveTab('boutique')}
                            >
                                <Text style={[styles.tabText, activeTab === 'boutique' && styles.activeTabText]}>
                                    Boutique ({Array.isArray(userProducts) ? userProducts.length : 0})
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </View>
        </SafeAreaView>
    );

    // Fonction pour afficher les messages vides - comme EcranProfil.tsx
    const renderEmptyList = () => {
        if (activeTab === 'videos') {
            if (videosLoading) return <ContentGridSkeleton />;
            if (videosError) {
                return (
                    <View style={styles.centerMessage}>
                        <Text style={styles.errorText}>{videosError}</Text>
                        <TouchableOpacity onPress={fetchUserVideos} style={styles.retryButton}>
                            <Text style={styles.retryButtonText}>Réessayer</Text>
                        </TouchableOpacity>
                    </View>
                );
            }
            return (
                <View style={styles.centerMessage}>
                    <Text style={styles.noVideosText}>Aucune vidéo publiée par cet utilisateur.</Text>
                </View>
            );
        } else if (activeTab === 'photos') {
            if (photosLoading) return <ContentGridSkeleton />;
            if (photosError) {
                return (
                    <View style={styles.centerMessage}>
                        <Text style={styles.errorText}>{photosError}</Text>
                        <TouchableOpacity onPress={fetchUserPhotos} style={styles.retryButton}>
                            <Text style={styles.retryButtonText}>Réessayer</Text>
                        </TouchableOpacity>
                    </View>
                );
            }
            return (
                <View style={styles.centerMessage}>
                    <Text style={styles.noVideosText}>Aucune photo publiée par cet utilisateur.</Text>
                </View>
            );
        } else {
            if (productsLoadingUser) return <ContentGridSkeleton />;
            if (productsErrorUser) {
                return (
                    <View style={styles.centerMessage}>
                        <Text style={styles.errorText}>{productsErrorUser}</Text>
                        <TouchableOpacity onPress={fetchUserProducts} style={styles.retryButton}>
                            <Text style={styles.retryButtonText}>Réessayer</Text>
                        </TouchableOpacity>
                    </View>
                );
            }
            return (
                <View style={styles.centerMessage}>
                    <Text style={styles.noVideosText}>Aucun produit disponible dans la boutique de cet utilisateur.</Text>
                </View>
            );
        }
    };

    // EXACTEMENT COMME ECRANPROFIL.TSX
    return (
        <>
            <RNStatusBar barStyle="light-content" backgroundColor="#1a001a" />
            <FlatList
                key={`${NUM_COLUMNS}-${activeTab}`}
                data={activeTab === 'videos' ? userVideos : activeTab === 'photos' ? userPhotos : userProducts}
                keyExtractor={item => item.id.toString()}
                renderItem={activeTab === 'videos' ? renderVideoItem : activeTab === 'photos' ? renderPhotoItem : renderProductItem}
                numColumns={NUM_COLUMNS}
                columnWrapperStyle={NUM_COLUMNS > 1 ? { paddingHorizontal: HORIZONTAL_PADDING, justifyContent: 'flex-start' } : null}
                contentContainerStyle={styles.videoGrid}
                style={{ backgroundColor: '#1a001a', flex: 1 }}
                ListHeaderComponent={ListHeader}
                ListEmptyComponent={renderEmptyList()}
                removeClippedSubviews={true}
                initialNumToRender={NUM_COLUMNS * 3}
                maxToRenderPerBatch={NUM_COLUMNS * 2}
                windowSize={5}
                showsVerticalScrollIndicator={false}
            />
            <Modal
                animationType="slide"
                transparent={true}
                visible={showListModal}
                onRequestClose={() => setShowListModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{modalTitle}</Text>
                            <TouchableOpacity onPress={() => setShowListModal(false)} style={styles.closeButton}>
                                <Ionicons name="close-circle-outline" size={30} color="#333" />
                            </TouchableOpacity>
                        </View>
                        {listLoading ? (
                            <View style={styles.listLoadingContainer}>
                                <ActivityIndicator size="large" color="#bb86fc" />
                            </View>
                        ) : modalData.length > 0 ? (
                            <FlatList
                                data={modalData}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={styles.listItem}
                                        onPress={() => {
                                            setShowListModal(false);
                                            navigation.push('AutreProfilUtilisateur', { userId: item.id });
                                        }}
                                    >
                                        <Image source={(item.photo && item.photo !== 'default_photo_url') ? { uri: item.photo } : DEFAULT_PROFILE_PHOTO} style={styles.listItemPhoto} />
                                        <View style={styles.listItemTextContainer}>
                                            <Text style={styles.listItemText}>{item.prenom} {item.nom}</Text>
                                            {item.badge_verified && <Image source={VerifiedBadgeImage} style={styles.listItemVerifiedBadge} />}
                                        </View>
                                    </TouchableOpacity>
                                )}
                            />
                        ) : (
                            <Text style={styles.noDataText}>Aucun {modalTitle.toLowerCase()} trouvé.</Text>
                        )}
                    </View>
                </View>
            </Modal>

            <ProductDetailsModal
                visible={showProductModal}
                product={selectedProduct}
                onClose={() => setShowProductModal(false)}
                onInterested={handleInterestPress}
                getPublicImageUrl={getPublicImageUrl}
                isCurrentUserSeller={currentUserId === userId}
            />

            {profile && currentUserId && (
                <DonationToUserModal
                    visible={donationModalVisible}
                    onClose={() => setDonationModalVisible(false)}
                    recipientUser={{
                        id: userId,
                        nom_utilisateur: profile.username || `${profile.prenom} ${profile.nom}`,
                        nom: profile.nom,
                        prenom: profile.prenom,
                        profile_photo_url: profile.photo || undefined,
                    }}
                    currentUserId={currentUserId}
                />
            )}
        </>
    );
};

export default EcranAutreProfilUtilisateur;