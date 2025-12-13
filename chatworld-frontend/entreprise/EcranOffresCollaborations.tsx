import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

// --- Import des images locales ---
const CollaborationHeaderImage = require('../assets/offre_collaboration.png');
const DEFAULT_PROFILE_IMAGE = require('../assets/default.png');
const VERIFIED_BADGE_IMAGE = require('../assets/badge_bleu.png');

const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    shadowColor: '#000000',
    buttonInterested: '#4CAF50',
    buttonInterestedText: '#FFFFFF',
    buttonInterestedActive: '#66bb6a',
};

interface OffreAvecUtilisateur {
    id: string;
    titre: string;
    description: string;
    image_url: string | null;
    date_creation: string;
    utilisateur_id: string;
    nom?: string;
    prenom?: string;
    username?: string | null;
    user_photo?: string | null;
    badge_verified?: boolean;
    utilisateurs?: {
        id: string;
        nom: string;
        prenom: string;
        username: string | null;
        photo: string | null;
        badge_verified: boolean;
    } | null;
    is_interested?: boolean;
}

type CollaborationScreenNavigationProp = NavigationProp<ParamListBase, 'AutreProfilUtilisateur'>;

const EcranCollaborations = () => {
    const [offers, setOffers] = useState<OffreAvecUtilisateur[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const navigation = useNavigation<CollaborationScreenNavigationProp>();
    const { user, loading: authLoading } = useAuth(); // Utilisation du hook d'authentification

    useEffect(() => {
        const fetchUserAndOffers = async () => {
            setLoading(true);
            try {
                if (authLoading) return;

                const userId = user?.id || null;
                setCurrentUserId(userId);

                // Appel à votre endpoint Express pour récupérer les offres de collaboration
                console.log('🔍 [Collaborations] Récupération des offres...');
                console.log('🔍 [Collaborations] User ID:', userId);
                const offersResponse = await apiClient.get('/collaborations');
                console.log('🔍 [Collaborations] Réponse raw:', offersResponse.data);
                const offersData: OffreAvecUtilisateur[] = offersResponse.data?.data || [];
                console.log('🔍 [Collaborations] Nombre d\'offres reçues:', offersData.length);

                let allOffers = offersData;

                if (userId) {
                    try {
                        // Appel à votre endpoint Express pour vérifier si l'utilisateur est intéressé
                        const interestsResponse = await apiClient.get('/collaborations/my-interests');
                        const interestsData = interestsResponse.data?.data || [];
                        const interestedOfferIds = new Set(interestsData.map((item: { id: string }) => item.id) || []);
                        allOffers = allOffers.map(offer => ({
                            ...offer,
                            is_interested: interestedOfferIds.has(offer.id),
                        }));
                    } catch (error) {
                        console.warn('Erreur de chargement des intérêts de l\'utilisateur:', error);
                    }
                }

                setOffers(allOffers);
            } catch (error: any) {
                console.error("❌ [Collaborations] Erreur lors du chargement des offres:", {
                    message: error.message,
                    response: error.response?.data,
                    status: error.response?.status
                });
                Alert.alert('Erreur', 'Impossible de charger les offres. Veuillez réessayer.');
            } finally {
                setLoading(false);
            }
        };

        fetchUserAndOffers();
    }, [user, authLoading]);

    const handleInterested = async (offerId: string, isCurrentlyInterested: boolean) => {
        if (!currentUserId) {
            Alert.alert('Connexion requise', 'Veuillez vous connecter pour manifester votre intérêt.');
            return;
        }

        try {
            if (isCurrentlyInterested) {
                // Retirer l'intérêt
                await apiClient.delete(`/collaborations/${offerId}/interest`);
                Alert.alert('Succès', 'Votre intérêt a été retiré avec succès.');
            } else {
                // Ajouter l'intérêt
                await apiClient.post(`/collaborations/${offerId}/interest`, {
                    message_interet: ''
                });
                Alert.alert('Succès', 'Votre intérêt a été enregistré avec succès.');
            }

            // Mettre à jour l'état local
            setOffers(prevOffers =>
                prevOffers.map(offer =>
                    offer.id === offerId ? { ...offer, is_interested: !isCurrentlyInterested } : offer
                )
            );
        } catch (error: any) {
            console.error("Erreur lors de la mise à jour de l'intérêt:", error);

            // Gestion spécifique de l'erreur "déjà intéressé"
            if (error.response?.status === 400) {
                const errorMessage = error.response?.data?.message || error.message;
                if (errorMessage.includes('déjà exprimé')) {
                    // L'utilisateur a déjà exprimé son intérêt, mais l'état local n'était pas à jour
                    setOffers(prevOffers =>
                        prevOffers.map(offer =>
                            offer.id === offerId ? { ...offer, is_interested: true } : offer
                        )
                    );
                    Alert.alert('Information', 'Vous avez déjà exprimé votre intérêt pour cette collaboration.');
                    return;
                }
                Alert.alert('Erreur', errorMessage);
            } else {
                Alert.alert('Erreur', "Impossible de mettre à jour votre intérêt. Veuillez réessayer.");
            }
        }
    };

    const handleDeleteOffer = async (offerId: string) => {
        Alert.alert(
            "Supprimer l'offre",
            "Êtes-vous sûr de vouloir supprimer cette offre ? Cette action est irréversible.",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Supprimer", 
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await apiClient.delete(`/collaborations/${offerId}`);
                            
                            setOffers(prevOffers => prevOffers.filter(offer => offer.id !== offerId));
                            Alert.alert("Succès", "L'offre a été supprimée avec succès.");
                        } catch (error: any) {
                            console.error("Erreur lors de la suppression de l'offre:", error.message);
                            Alert.alert('Erreur', 'Impossible de supprimer cette offre.');
                        }
                    }
                }
            ]
        );
    };

    const handleUserPress = (userId: string) => {
        if (userId) {
            navigation.navigate('AutreProfilUtilisateur', { userId: userId });
        }
    };

    const getProfileImageSource = (photoUrl: string | null) => {
        let finalPhotoUrl = photoUrl && typeof photoUrl === 'string' && photoUrl.trim() !== '' && photoUrl !== 'default_photo_url'
            ? photoUrl : null;
        if (finalPhotoUrl && !finalPhotoUrl.startsWith('http')) {
            finalPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${finalPhotoUrl}`;
        }
        return finalPhotoUrl ? { uri: finalPhotoUrl } : DEFAULT_PROFILE_IMAGE;
    };

    const renderItem = ({ item }: { item: OffreAvecUtilisateur }) => (
        <View style={styles.offerContainer}>
            <TouchableOpacity
                style={styles.userHeader}
                onPress={() => handleUserPress(item.utilisateur_id)}
            >
                <Image
                    source={getProfileImageSource(item.user_photo || item.utilisateurs?.photo || null)}
                    style={styles.userPhoto}
                    onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO COLLABORATION:", item.prenom || item.utilisateurs?.prenom, item.user_photo || item.utilisateurs?.photo, e.nativeEvent.error)}
                />
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>
                        {(item.prenom || item.utilisateurs?.prenom)} {(item.nom || item.utilisateurs?.nom)}
                        {(item.badge_verified || item.utilisateurs?.badge_verified) && (
                            <Image
                                source={VERIFIED_BADGE_IMAGE}
                                style={styles.verifiedBadge}
                            />
                        )}
                    </Text>
                </View>
            </TouchableOpacity>

            <View style={styles.offerCard}>
                {item.image_url && (
                    <Image source={{ uri: item.image_url }} style={styles.offerImage} />
                )}
                <View style={styles.offerContent}>
                    <Text style={styles.offerTitle}>{item.titre}</Text>
                    <Text style={styles.offerDescription}>{item.description}</Text>
                    <Text style={styles.offerDate}>Publié le: {new Date(item.date_creation).toLocaleDateString()}</Text>
                </View>
            </View>

            <View style={styles.buttonContainer}>
                {currentUserId === item.utilisateur_id ? (
                    <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteOffer(item.id)}
                    >
                        <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                        <Text style={styles.deleteButtonText}>Supprimer l'offre</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[styles.interestedButton, item.is_interested && styles.interestedButtonActive]}
                        onPress={() => handleInterested(item.id, item.is_interested!)}
                    >
                        <Text style={styles.interestedButtonText}>
                            {item.is_interested ? "Intérêt enregistré" : "Je suis intéressé"}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    if (loading || authLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingText}>Chargement des offres de collaboration...</Text>
            </View>
        );
    }

    if (offers.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.pageTitle}>Toutes les offres de collaboration</Text>
                <Image
                    source={CollaborationHeaderImage}
                    style={styles.headerImage}
                />
                <Text style={styles.noOffersText}>Il n'y a pas d'offres de collaboration disponibles pour le moment.</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.pageTitle}>Toutes les offres de collaboration</Text>
            <Image
                source={CollaborationHeaderImage}
                style={styles.headerImage}
            />
            <FlatList
                data={offers}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.mainListContent}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
        padding: 15,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        color: COLORS.secondaryText,
        fontSize: 16,
    },
    pageTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 15,
        textAlign: 'center',
    },
    headerImage: {
        width: '100%',
        height: 200,
        resizeMode: 'contain',
        marginBottom: 20,
        alignSelf: 'center',
    },
    mainListContent: {
        paddingBottom: 20,
    },
    offerContainer: {
        marginBottom: 25,
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: COLORS.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    userHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    userPhoto: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        backgroundColor: COLORS.secondaryBackground,
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 15,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        alignItems: 'center',
        flexDirection: 'row',
    },
    verifiedBadge: {
        width: 14,
        height: 14,
        marginLeft: 5,
    },
    offerCard: {
        overflow: 'hidden',
    },
    offerImage: {
        width: '100%',
        height: 250,
        resizeMode: 'cover',
        borderRadius: 8,
        marginBottom: 10,
    },
    offerContent: {
    },
    offerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 5,
    },
    offerDescription: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 5,
    },
    offerDate: {
        fontSize: 12,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
    },
    buttonContainer: {
        flexDirection: 'row',
        marginTop: 15,
        justifyContent: 'center',
    },
    interestedButton: {
        backgroundColor: COLORS.buttonInterested,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
    },
    interestedButtonActive: {
        backgroundColor: COLORS.buttonInterestedActive,
    },
    interestedButtonText: {
        color: COLORS.buttonInterestedText,
        fontWeight: 'bold',
        fontSize: 16,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        backgroundColor: `${COLORS.danger}22`,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.danger,
        flex: 1,
    },
    deleteButtonText: {
        color: COLORS.danger,
        fontWeight: 'bold',
        marginLeft: 5,
    },
    noOffersText: {
        color: COLORS.secondaryText,
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    },
});

export default EcranCollaborations;