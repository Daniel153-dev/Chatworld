import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
    SafeAreaView,
    Platform,
    StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient'; 

// --- Configuration des assets locaux ---
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');

// 💡 NOUVELLE IMAGE : L'avatar que vous avez généré. Vous devez l'ajouter à vos assets.
const CollaborationAvatarImage = require('../assets/collaboration_demande.png'); // ASSUREZ-VOUS D'AVOIR CE FICHIER DANS VOTRE DOSSIER 'assets'

// --- Interfaces TypeScript ---
interface UserProfile {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified: boolean;
}

interface MediaDetails {
    id: string;
    url: string;
    description: string | null;
}

interface PhotoCollaborationRequest {
    id: string;
    photo_id: string;
    requester_id: string;
    requested_co_author_id: string;
    status: 'pending' | 'accepted' | 'rejected';
    created_at: string;
    // Données jointes
    photo_url?: string;
    photo_description?: string;
    nom?: string;
    prenom?: string;
    username?: string;
    user_photo?: string;
    badge_verified?: boolean;
}

interface VideoCollaborationRequest {
    id: string;
    video_id: string;
    requester_id: string;
    requested_co_author_id: string;
    status: 'pending' | 'accepted' | 'rejected';
    created_at: string;
    // Données jointes
    video_url?: string;
    video_description?: string;
    nom?: string;
    prenom?: string;
    username?: string;
    user_photo?: string;
    badge_verified?: boolean;
}

type CollaborationRequest = PhotoCollaborationRequest | VideoCollaborationRequest;

type TypeNavigation = any;
type Props = NativeStackScreenProps<TypeNavigation, 'Collaborer'>;

const API_BASE_URL = 'https://votre-domaine.com/api';

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
    verifiedBadgeColor: '#4CAF50',
    darkOverlay: 'rgba(0,0,0,0.7)',
    shadowColor: '#000000',
};

// Fonction pour obtenir la source de l'image de profil - logique StoryScreen.tsx
const getProfileImageSource = (photoUrl: string | null) => {
    // Même logique que StoryScreen.tsx qui fonctionne + traitement de "default_photo_url"
    let finalPhotoUrl = photoUrl && typeof photoUrl === 'string' && photoUrl.trim() !== '' && photoUrl !== 'default_photo_url'
        ? photoUrl
        : null;

    if (finalPhotoUrl && !finalPhotoUrl.startsWith('http')) {
        finalPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${finalPhotoUrl}`;
    }

    return finalPhotoUrl
        ? { uri: finalPhotoUrl }
        : DefaultProfileImage;
};

const EcranCollaborer = ({ route, navigation }: Props) => {
    const { user, token, loading: authLoading } = useAuth();
    const mediaId = route.params?.videoId || route.params?.photoId;
    const mediaType = route.params?.videoId ? 'video' : route.params?.photoId ? 'photo' : null;

    const [mutualFollowers, setMutualFollowers] = useState<UserProfile[]>([]);
    const [receivedRequests, setReceivedRequests] = useState<CollaborationRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [requestType, setRequestType] = useState<'photo' | 'video' | 'all'>('all');

    const handleAuthenticationError = useCallback(() => {
        Alert.alert("Session expirée", "Veuillez vous reconnecter.");
        navigation.replace('Connexion');
    }, [navigation]);

    const fetchData = useCallback(async () => {
        if (authLoading) return;
        if (!user) {
            handleAuthenticationError();
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            if (mediaId && mediaType) {
                // Pour l'instant, on ne gère que les demandes reçues
                // Vous pouvez implémenter la liste des mutual followers plus tard si nécessaire
                setMutualFollowers([]);
            } else {
                // Récupérer les demandes de collaboration photo reçues
                console.log('🔍 Collaborer.tsx - Récupération des demandes de collaboration photo...');
                console.log('🔍 Collaborer.tsx - User ID:', user.id);
                console.log('🔍 Collaborer.tsx - API Base URL:', apiClient.getCurrentBaseURL());

                // Récupérer les demandes avec délai pour éviter surcharge serveur AWS
                const photoResponse = await apiClient.getPhotoCollaborationRequests('pending');
                await new Promise(resolve => setTimeout(resolve, 500)); // Délai 500ms
                const videoResponse = await apiClient.getVideoCollaborationRequests('pending');

                console.log('📡 Collaborer.tsx - Réponse demandes photo:', photoResponse);
                console.log('📡 Collaborer.tsx - Réponse demandes vidéo:', videoResponse);

                let allRequests: CollaborationRequest[] = [];

                // Traiter les demandes photo
                if (!photoResponse.error && photoResponse.data?.success && photoResponse.data?.data) {
                    const photoRequests = photoResponse.data.data.map((req: any) => ({ ...req, type: 'photo' }));
                    allRequests = [...allRequests, ...photoRequests];
                    console.log('✅ Collaborer.tsx - Demandes photo:', photoRequests.length);
                }

                // Traiter les demandes vidéo
                if (!videoResponse.error && videoResponse.data?.success && videoResponse.data?.data) {
                    const videoRequests = videoResponse.data.data.map((req: any) => ({ ...req, type: 'video' }));
                    allRequests = [...allRequests, ...videoRequests];
                    console.log('✅ Collaborer.tsx - Demandes vidéo:', videoRequests.length);
                }

                // Trier par date de création (plus récent d'abord)
                allRequests.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

                console.log('✅ Collaborer.tsx - Total demandes:', allRequests.length);
                setReceivedRequests(allRequests);
            }
        } catch (err: any) {
            console.error("❌ Erreur lors de la récupération des données:", err);
            setError("Impossible de charger les demandes. Veuillez réessayer.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [mediaId, mediaType, user, authLoading, handleAuthenticationError]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData();
    }, [fetchData]);

    const handleSendCollaborationRequest = async (requestedCoAuthorId: string) => {
        if (!mediaId || !user?.id || !mediaType || !token) {
            Alert.alert("Erreur", "Données manquantes pour envoyer une demande.");
            return;
        }

        Alert.alert(
            "Confirmer la demande",
            `Voulez-vous envoyer une demande de collaboration à cet utilisateur pour cette ${mediaType} ?`,
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Envoyer",
                    onPress: async () => {
                        try {
                            const response = await fetch(`${API_BASE_URL}/collaborations/send`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                },
                                body: JSON.stringify({
                                    mediaId,
                                    mediaType,
                                    requestedCoAuthorId,
                                }),
                            });

                            const data = await response.json();

                            if (!response.ok) {
                                throw new Error(data.message || "Impossible d'envoyer la demande.");
                            }

                            Alert.alert("Succès", `Demande de collaboration de ${mediaType} envoyée !`);
                            fetchData();
                        } catch (err: any) {
                            Alert.alert("Erreur", "Impossible d'envoyer la demande de collaboration: " + err.message);
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };

    const handleAcceptRequest = async (requestId: string, type: 'photo' | 'video') => {
        if (!user) {
            handleAuthenticationError();
            return;
        }

        const mediaType = type === 'photo' ? 'photo' : 'vidéo';
        Alert.alert(
            "Accepter la demande",
            `Voulez-vous accepter cette demande de collaboration et devenir co-auteur de cette ${mediaType} ?`,
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Accepter",
                    onPress: async () => {
                        try {
                            console.log('✅ Collaborer.tsx - Acceptation demande collaboration:', requestId, type);

                            const response = type === 'photo'
                                ? await apiClient.respondToPhotoCollaborationRequest(requestId, 'accept')
                                : await apiClient.respondToVideoCollaborationRequest(requestId, 'accept');

                            console.log('📡 Collaborer.tsx - Réponse acceptation:', response);

                            if (response.error) {
                                throw new Error(response.error);
                            }

                            if (response.data?.success) {
                                Alert.alert("Succès", `Demande acceptée ! Vous êtes maintenant co-auteur de cette ${mediaType}.`);
                                fetchData();
                            } else {
                                throw new Error(response.data?.message || "Réponse inattendue du serveur.");
                            }
                        } catch (err: any) {
                            console.error('❌ Collaborer.tsx - Erreur acceptation:', err);
                            Alert.alert("Erreur", "Impossible d'accepter la demande: " + err.message);
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };

    const handleDeclineRequest = async (requestId: string, type: 'photo' | 'video') => {
        if (!user) {
            handleAuthenticationError();
            return;
        }

        const mediaType = type === 'photo' ? 'photo' : 'vidéo';
        Alert.alert(
            "Refuser la demande",
            `Voulez-vous refuser cette demande de collaboration ${mediaType} ?`,
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Refuser",
                    onPress: async () => {
                        try {
                            console.log('❌ Collaborer.tsx - Refus demande collaboration:', requestId, type);

                            const response = type === 'photo'
                                ? await apiClient.respondToPhotoCollaborationRequest(requestId, 'reject')
                                : await apiClient.respondToVideoCollaborationRequest(requestId, 'reject');

                            console.log('📡 Collaborer.tsx - Réponse refus:', response);

                            if (response.error) {
                                throw new Error(response.error);
                            }

                            if (response.data?.success) {
                                Alert.alert("Succès", "Demande refusée.");
                                fetchData();
                            } else {
                                throw new Error(response.data?.message || "Réponse inattendue du serveur.");
                            }
                        } catch (err: any) {
                            console.error('❌ Collaborer.tsx - Erreur refus:', err);
                            Alert.alert("Erreur", "Impossible de refuser la demande: " + err.message);
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };

    const renderMutualFollowerItem = ({ item }: { item: UserProfile }) => {
        const profilePhotoSource = getProfileImageSource(item.photo);
        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => handleSendCollaborationRequest(item.id)}
            >
                <Image
                    source={profilePhotoSource}
                    style={styles.profilePhoto}
                    onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO COLLABORER:", item.prenom, item.photo, e.nativeEvent.error)}
                />
                <View style={styles.infoContainer}>
                    <Text style={styles.name}>
                        {item.prenom} {item.nom}
                        {item.badge_verified && (
                            <Image
                                source={VerifiedBadgeImage}
                                style={styles.verifiedBadge}
                            />
                        )}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    const renderReceivedRequestItem = ({ item }: { item: CollaborationRequest }) => {
        const requesterProfilePhotoSource = getProfileImageSource(item.user_photo || null);
        const isPhoto = 'photo_id' in item;
        const isVideo = 'video_id' in item;
        const mediaType = isPhoto ? 'photo' : 'vidéo';
        const mediaId = isPhoto ? (item as PhotoCollaborationRequest).photo_id : (item as VideoCollaborationRequest).video_id;
        const mediaUrl = isPhoto ? (item as PhotoCollaborationRequest).photo_url : (item as VideoCollaborationRequest).video_url;
        const mediaDescription = isPhoto ? (item as PhotoCollaborationRequest).photo_description : (item as VideoCollaborationRequest).video_description;

        return (
            <View style={styles.requestCard}>
                <View style={styles.requestHeader}>
                    <TouchableOpacity
                        onPress={() => navigation.push('AutreProfilUtilisateur', { userId: item.requester_id })}
                    >
                        <Image
                            source={requesterProfilePhotoSource}
                            style={styles.profilePhoto}
                            onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO DEMANDEUR:", item.prenom, item.user_photo, e.nativeEvent.error)}
                        />
                    </TouchableOpacity>
                    <View style={styles.requesterInfo}>
                        <TouchableOpacity
                            onPress={() => navigation.push('AutreProfilUtilisateur', { userId: item.requester_id })}
                        >
                            <Text style={styles.requesterName}>
                                {item.prenom} {item.nom}
                                {item.badge_verified && (
                                    <Image
                                        source={VerifiedBadgeImage}
                                        style={styles.verifiedBadge}
                                    />
                                )}
                            </Text>
                        </TouchableOpacity>
                        <Text style={styles.requestTime}>
                            a demandé à collaborer sur une {mediaType}
                            <Text style={styles.boldText}> "{mediaDescription?.substring(0, 30) || 'Sans description'}..."</Text>
                            <Text style={styles.requestDate}> ({new Date(item.created_at).toLocaleDateString()})</Text>
                        </Text>
                    </View>
                </View>
                {mediaUrl && (
                    <TouchableOpacity
                        style={styles.viewVideoButton}
                        onPress={async () => {
                            if (isPhoto) {
                                // Navigation vers EcranDetailPhoto
                                navigation.push('EcranDetailPhoto', {
                                    userId: item.requester_id,
                                    initialPhoto: { id: mediaId, url: mediaUrl }
                                });
                            } else {
                                // Navigation vers EcranDetailVideoProfil (comme pour les photos)
                                const videoRequest = item as VideoCollaborationRequest;
                                navigation.push('EcranDetailVideoProfil', {
                                    userId: item.requester_id,
                                    initialVideoId: mediaId,
                                    initialVideo: {
                                        id: mediaId,
                                        url: mediaUrl,
                                        description: videoRequest.video_description,
                                        auteur: {
                                            id: item.requester_id,
                                            prenom: videoRequest.prenom || '',
                                            nom: videoRequest.nom || '',
                                            username: videoRequest.username || '',
                                            photo: videoRequest.user_photo,
                                            badge_verified: videoRequest.badge_verified || false
                                        }
                                    }
                                });
                            }
                        }}
                    >
                        <Text style={styles.viewVideoButtonText}>Voir la {mediaType}</Text>
                    </TouchableOpacity>
                )}
                {/* Afficher les actions seulement si la demande est en attente */}
                {item.status === 'pending' ? (
                    <View style={styles.actionsContainer}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.acceptButton]}
                            onPress={() => handleAcceptRequest(item.id, isPhoto ? 'photo' : 'video')}
                        >
                            <Text style={styles.actionButtonText}>Accepter</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.declineButton]}
                            onPress={() => handleDeclineRequest(item.id, isPhoto ? 'photo' : 'video')}
                        >
                            <Text style={styles.actionButtonText}>Refuser</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.statusContainer}>
                        <Text style={[
                            styles.statusText,
                            item.status === 'accepted' ? styles.statusAccepted : styles.statusRejected
                        ]}>
                            {item.status === 'accepted' ? 'Demande acceptée' : 'Demande refusée'}
                        </Text>
                    </View>
                )}
            </View>
        );
    };

    const renderContent = () => {
        if (loading) {
            return <ActivityIndicator size="large" color={Colors.accent} style={styles.loadingIndicator} />;
        }
        if (error) {
            return <Text style={styles.errorText}>{error}</Text>;
        }
        if (mediaId) {
            if (mutualFollowers.length === 0) {
                return <Text style={styles.noDataText}>Aucun abonné mutuel trouvé à qui envoyer une demande.</Text>;
            }
            return (
                <FlatList
                    data={mutualFollowers}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMutualFollowerItem}
                    contentContainerStyle={styles.listContainer}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
                    }
                />
            );
        } else {
            // Affichage de l'avatar et du contenu des demandes reçues
            return (
                <View style={styles.requestsMainContainer}>
                    <Image
                        source={CollaborationAvatarImage}
                        style={styles.collaborationAvatar}
                    />
                    <Text style={styles.subtitle}>
                        Gérez les demandes de collaboration (photos et vidéos) que vous avez reçues.
                    </Text>
                    {receivedRequests.length === 0 ? (
                        <Text style={styles.noDataText}>Vous n'avez aucune demande de collaboration en attente.</Text>
                    ) : (
                        <FlatList
                            data={receivedRequests}
                            keyExtractor={(item) => item.id}
                            renderItem={renderReceivedRequestItem}
                            contentContainerStyle={styles.listContainer}
                            refreshControl={
                                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
                            }
                        />
                    )}
                </View>
            );
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    {mediaId ? `Collaborer sur cette ${mediaType}` : 'Demandes de Collaboration'}
                </Text>
            </View>
            <View style={styles.contentContainer}>
                {/* L'avatar est maintenant affiché dans renderContent si mediaId est null */}
                {mediaId ? (
                    <Text style={styles.subtitle}>
                        Sélectionnez un abonné mutuel pour lui envoyer une demande de collaboration pour cette **{mediaType}**.
                    </Text>
                ) : null}
                {renderContent()}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    contentContainer: {
        flex: 1,
    },
    // NOUVEAU STYLE POUR L'AVATAR
    collaborationAvatar: {
        width: '80%', // Ajustez la taille selon vos besoins
        height: 180, // Ajustez la hauteur selon vos besoins
        resizeMode: 'contain',
        alignSelf: 'center', // Centrage horizontal
        marginTop: 10,
        marginBottom: 10,
    },
    requestsMainContainer: {
        flex: 1,
    },
    subtitle: {
        fontSize: 15,
        color: Colors.secondaryText,
        marginVertical: 10,
        textAlign: 'center',
        paddingHorizontal: 20,
    },
    loadingIndicator: {
        marginTop: 50,
    },
    errorText: {
        fontSize: 16,
        color: Colors.danger,
        textAlign: 'center',
        marginTop: 20,
    },
    noDataText: {
        fontSize: 16,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 20,
        paddingHorizontal: 20,
    },
    listContainer: {
        paddingHorizontal: 15,
        paddingBottom: 20,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3.84,
        elevation: 5,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    profilePhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        backgroundColor: Colors.tertiaryBackground,
        resizeMode: 'cover',
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    infoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    verifiedBadge: {
        width: 20,
        height: 20,
        marginLeft: 8,
        resizeMode: 'contain',
    },
    requestCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3.84,
        elevation: 5,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    requestHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    requesterInfo: {
        flex: 1,
    },
    requesterName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
    },
    requestTime: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginTop: 2,
    },
    boldText: {
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    requestDate: {
        fontSize: 12,
        color: Colors.secondaryText,
        fontStyle: 'italic',
    },
    viewVideoButton: {
        backgroundColor: Colors.tertiaryBackground,
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
        alignSelf: 'flex-start',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    viewVideoButtonText: {
        color: Colors.accent,
        fontWeight: '600',
        fontSize: 14,
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 10,
    },
    actionButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        flex: 1,
        marginHorizontal: 5,
        alignItems: 'center',
    },
    acceptButton: {
        backgroundColor: Colors.success,
    },
    declineButton: {
        backgroundColor: Colors.danger,
    },
    actionButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
        fontSize: 16,
    },
    statusContainer: {
        alignItems: 'center',
        marginTop: 10,
        paddingVertical: 8,
    },
    statusText: {
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    statusAccepted: {
        color: Colors.success,
    },
    statusRejected: {
        color: Colors.danger,
    },
});

export default EcranCollaborer;