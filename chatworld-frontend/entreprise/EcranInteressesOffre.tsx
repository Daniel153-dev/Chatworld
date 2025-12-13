import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, ActivityIndicator, Image, TouchableOpacity,
    Alert, RefreshControl, Dimensions
} from 'react-native';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

// Import des images locales
const InterestsHeaderImage = require('../assets/interresser.png');
const DEFAULT_PROFILE_IMAGE = require('../assets/default.png');
const BADGE_VERIFIED_IMAGE = require('../assets/badge_bleu.png');

// const { width } = Dimensions.get('window'); // Non utilisé pour le moment

const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
    shadowColor: '#000000',
};

interface InterestedUser {
    id: string;
    nom: string;
    prenom: string;
    username: string | null;
    photo: string | null;
    badge_verified: boolean;
    is_pro: boolean;
    categorie_pro: string | null;
    pays: string | null;
    sexe: string | null;
    age: number | null;
}

interface InterestData {
    id: string;
    date_interet: string;
    message_interet: string | null;
    utilisateur: InterestedUser;
}

interface MyOfferWithInterests {
    id: string;
    titre: string;
    description: string;
    image_url: string | null;
    date_creation: string;
    interests: InterestData[];
}

type InterestsScreenNavigationProp = NavigationProp<ParamListBase, 'AutreProfilUtilisateur'>;

const EcranInteressesOffre = () => {
    const [myOffersWithInterests, setMyOffersWithInterests] = useState<MyOfferWithInterests[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation<InterestsScreenNavigationProp>();
    const { user, loading: authLoading } = useAuth();

    const fetchMyOffersInterests = async () => {
        if (!user?.id || authLoading) {
            console.log('❌ Utilisateur non connecté ou chargement en cours');
            setMyOffersWithInterests([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            console.log('🔍 Récupération des intérêts pour MES offres personnelles uniquement');
            console.log('🔍 User ID:', user.id);

            // SOLUTION DE SECOURS : Construire manuellement les données
            console.log('🔍 Construction manuelle des intérêts depuis les tables');

            // 1. Récupérer MES offres de collaboration
            const offersResponse = await apiClient.get('/collaborations');
            console.log('🔍 [Offres] Réponse complète:', offersResponse.data);

            const allOffers = offersResponse.data?.data || [];
            const myOffers = allOffers.filter((offer: any) => offer.utilisateur_id === user.id);
            console.log('🔍 [Mes Offres] Trouvées:', myOffers.length);

            if (myOffers.length === 0) {
                console.log('❌ Aucune offre personnelle trouvée');
                setMyOffersWithInterests([]);
                setLoading(false);
                return;
            }

            // 2. Pour chaque offre, récupérer les intérêts
            const offersWithInterestsData: MyOfferWithInterests[] = [];

            for (const offer of myOffers) {
                console.log(`🔍 [Offre ${offer.id}] Recherche des intérêts...`);

                try {
                    // Utiliser l'endpoint pour récupérer les intéressés pour cette offre spécifique
                    console.log(`🔍 [Offre ${offer.id}] Appel API: /collaborations/${offer.id}/interested`);
                    const interestsResponse = await apiClient.get(`/collaborations/${offer.id}/interested`);
                    console.log(`✅ [Offre ${offer.id}] Réponse complète:`, interestsResponse.data);
                    console.log(`✅ [Offre ${offer.id}] Intérêts trouvés:`, interestsResponse.data?.data?.length || 0);

                    const interests = interestsResponse.data?.data || [];

                    if (interests.length > 0) {
                        // Transformer les données pour correspondre à notre interface
                        // Les champs viennent directement de la requête SQL
                        const formattedInterests = interests.map((user: any) => ({
                            id: `interest_${user.id}_${offer.id}`, // ID unique
                            date_interet: user.date_interet,
                            message_interet: user.message_interet,
                            utilisateur: {
                                id: user.id,
                                nom: user.nom,
                                prenom: user.prenom,
                                username: user.username,
                                photo: user.photo,
                                badge_verified: user.badge_verified,
                                is_pro: user.is_pro,
                                categorie_pro: user.categorie_pro,
                                pays: user.pays,
                                sexe: user.sexe || null, // Peut ne pas être dans la requête
                                age: user.age || null    // Peut ne pas être dans la requête
                            }
                        }));

                        console.log(`✅ [Offre ${offer.id}] ${formattedInterests.length} intérêts formatés`);

                        offersWithInterestsData.push({
                            id: offer.id,
                            titre: offer.titre,
                            description: offer.description,
                            image_url: offer.image_url,
                            date_creation: offer.date_creation,
                            interests: formattedInterests
                        });

                        console.log(`✅ [Offre ${offer.id}] Ajoutée avec ${formattedInterests.length} intérêts`);
                    }
                } catch (offerError) {
                    console.log(`⚠️ [Offre ${offer.id}] Erreur récupération intérêts:`, offerError);
                    // Continuer avec les autres offres même si une échoue
                }
            }

            console.log('✅ Construction terminée:', offersWithInterestsData.length, 'offres avec intérêts');
            setMyOffersWithInterests(offersWithInterestsData);

        } catch (error: any) {
            console.error('❌ Erreur lors du chargement des intérêts:', error);
            Alert.alert('Erreur', 'Impossible de charger les intérêts de vos offres. Veuillez réessayer.');
            setMyOffersWithInterests([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        console.log('🔄 Actualisation des données...');
        await fetchMyOffersInterests();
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

    useEffect(() => {
        fetchMyOffersInterests();
    }, [user, authLoading]);

    const renderInterestItem = (interest: InterestData, offerTitle: string) => (
        <TouchableOpacity
            key={interest.id}
            style={styles.interestCard}
            onPress={() => handleUserPress(interest.utilisateur.id)}
        >
            <View style={styles.userHeader}>
                <Image
                    source={getProfileImageSource(interest.utilisateur.photo)}
                    style={styles.profileImage}
                    onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO INTÉRESSÉS:", interest.utilisateur.prenom, interest.utilisateur.photo, e.nativeEvent.error)}
                />
                <View style={styles.userInfo}>
                    <View style={styles.userNameRow}>
                        <Text style={styles.userName}>
                            {interest.utilisateur.prenom} {interest.utilisateur.nom}
                        </Text>
                        {interest.utilisateur.is_pro && (
                            <Text style={styles.proBadge}>✓ PRO</Text>
                        )}
                        {interest.utilisateur.badge_verified && (
                            <Image source={BADGE_VERIFIED_IMAGE} style={styles.badgeImage} />
                        )}
                    </View>
                    <Text style={styles.userDetails}>
                        {interest.utilisateur.pays && `📍 ${interest.utilisateur.pays}`}
                        {interest.utilisateur.sexe && ` • ${interest.utilisateur.sexe === 'homme' ? '♂️' : interest.utilisateur.sexe === 'femme' ? '♀️' : ''}`}
                        {interest.utilisateur.age && ` • ${interest.utilisateur.age} ans`}
                    </Text>
                    <Text style={styles.interestDate}>
                        Intéressé le {new Date(interest.date_interet).toLocaleDateString()}
                    </Text>
                </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.offerSection}>
                <Text style={styles.offerSectionTitle}>💼 Offre concernée :</Text>
                <Text style={styles.offerTitleText}>{offerTitle}</Text>

                {interest.message_interet && (
                    <View style={styles.messageContainer}>
                        <Text style={styles.messageLabel}>💬 Message d'intérêt :</Text>
                        <Text style={styles.messageText}>"{interest.message_interet}"</Text>
                    </View>
                )}

                {!interest.message_interet && (
                    <View style={styles.messageContainer}>
                        <Text style={styles.messageLabel}>💬 Message d'intérêt :</Text>
                        <Text style={styles.messageText}>"Je suis disponible pour cette collaboration"</Text>
                    </View>
                )}
            </View>

            <TouchableOpacity
                style={styles.contactButton}
                onPress={() => handleUserPress(interest.utilisateur.id)}
            >
                <Ionicons name="person" size={16} color={COLORS.primaryBackground} />
                <Text style={styles.contactButtonText}>Voir le profil</Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );

    const renderOfferItem = ({ item }: { item: MyOfferWithInterests }) => (
        <View style={styles.offerContainer}>
            {/* En-tête de l'offre */}
            <View style={styles.offerDetailsCard}>
                {item.image_url && (
                    <Image source={{ uri: item.image_url }} style={styles.offerDetailImage} />
                )}
                <View style={styles.offerDetailContent}>
                    <Text style={styles.offerDetailTitle}>{item.titre}</Text>
                    <Text style={styles.offerDetailDescription}>{item.description}</Text>
                    <Text style={styles.offerDate}>
                        Publiée le: {new Date(item.date_creation).toLocaleDateString()}
                    </Text>
                    <View style={styles.interestsSummary}>
                        <Text style={styles.interestedUsersTitle}>
                            {item.interests.length} personne{item.interests.length > 1 ? 's' : ''} intéressée{item.interests.length > 1 ? 's' : ''}
                        </Text>
                        <Text style={styles.uniqueUsersCount}>
                            {new Set(item.interests.map(i => i.utilisateur.id)).size} utilisateur{new Set(item.interests.map(i => i.utilisateur.id)).size > 1 ? 's' : ''} unique{new Set(item.interests.map(i => i.utilisateur.id)).size > 1 ? 's' : ''}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Liste des personnes intéressées */}
            <View style={styles.interestedUsersList}>
                {item.interests.map((interest) => renderInterestItem(interest, item.titre))}
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingText}>Chargement des intérêts pour VOS offres...</Text>
            </View>
        );
    }

    if (!user?.id) {
        return (
            <View style={styles.container}>
                <Text style={styles.pageTitle}>Intérêts pour Mes Offres</Text>
                <Image source={InterestsHeaderImage} style={styles.headerImage} />
                <Text style={styles.noOffersText}>
                    Vous devez être connecté pour voir les intérêts de vos offres.
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.pageTitle}>Intérêts pour MES Offres Personnelles</Text>
            <Image source={InterestsHeaderImage} style={styles.headerImage} />

            {myOffersWithInterests.length === 0 ? (
                <View style={styles.noDataContainer}>
                    <Text style={styles.noOffersText}>
                        Aucune personne n'a encore manifesté d'intérêt pour VOS offres de collaboration personnelles.
                        {'\n\n'}📝 Assurez-vous d'avoir publié des offres de collaboration pour commencer à recevoir des intérêts !
                    </Text>
                </View>
            ) : (
                <>

                    <FlatList
                        data={myOffersWithInterests}
                        renderItem={renderOfferItem}
                        keyExtractor={(offer) => offer.id}
                        contentContainerStyle={styles.mainListContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor={COLORS.accent}
                                colors={[COLORS.accent]}
                            />
                        }
                        showsVerticalScrollIndicator={true}
                        removeClippedSubviews={true}
                        maxToRenderPerBatch={5}
                        windowSize={10}
                        initialNumToRender={3}
                    />
                </>
            )}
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
        height: 180,
        resizeMode: 'contain',
        marginBottom: 20,
        alignSelf: 'center',
    },
    summaryContainer: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    summaryTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        textAlign: 'center',
        marginBottom: 10,
    },
    summaryText: {
        fontSize: 14,
        color: COLORS.accent,
        textAlign: 'center',
        marginBottom: 3,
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
    offerDetailsCard: {
        marginBottom: 15,
        overflow: 'hidden',
    },
    offerDetailImage: {
        width: '100%',
        height: 200,
        resizeMode: 'cover',
        borderRadius: 8,
        marginBottom: 10,
    },
    offerDetailContent: {},
    offerDetailTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 5,
    },
    offerDetailDescription: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 8,
        lineHeight: 20,
    },
    offerDate: {
        fontSize: 12,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
        marginBottom: 10,
    },
    interestsSummary: {
        backgroundColor: COLORS.tertiaryBackground,
        borderRadius: 8,
        padding: 10,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.accent,
    },
    interestedUsersTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 3,
    },
    uniqueUsersCount: {
        fontSize: 14,
        color: COLORS.accent,
        fontWeight: '500',
    },
    interestedUsersList: {},
    interestCard: {
        backgroundColor: COLORS.tertiaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: COLORS.shadowColor,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 2,
    },
    userHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    profileImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        backgroundColor: COLORS.secondaryBackground,
        borderWidth: 2,
        borderColor: COLORS.accent,
    },
    userInfo: {
        flex: 1,
    },
    userNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
        flexWrap: 'wrap',
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginRight: 8,
    },
    proBadge: {
        fontSize: 10,
        color: '#FFD700',
        fontWeight: 'bold',
        marginRight: 5,
        backgroundColor: 'rgba(255, 215, 0, 0.2)',
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 4,
    },
    userHandle: {
        fontSize: 14,
        color: COLORS.accent,
        marginBottom: 4,
    },
    userDetails: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginBottom: 4,
    },
    interestDate: {
        fontSize: 12,
        color: COLORS.accent,
        fontStyle: 'italic',
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 10,
    },
    offerSection: {
        marginBottom: 15,
    },
    offerSectionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 5,
    },
    offerTitleText: {
        fontSize: 14,
        color: COLORS.accent,
        fontWeight: '600',
        marginBottom: 8,
    },
    messageContainer: {
        backgroundColor: COLORS.primaryBackground,
        borderRadius: 6,
        padding: 10,
        borderLeftWidth: 3,
        borderLeftColor: COLORS.accent,
    },
    messageLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.accent,
        marginBottom: 4,
    },
    messageText: {
        fontSize: 13,
        color: COLORS.primaryText,
        fontStyle: 'italic',
        lineHeight: 18,
    },
    contactButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.accent,
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 15,
        marginTop: 5,
    },
    contactButtonText: {
        color: COLORS.primaryBackground,
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 14,
    },
    badgeImage: {
        width: 16,
        height: 16,
        marginLeft: 5,
    },
    noDataContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 50,
        paddingHorizontal: 20,
    },
    noOffersText: {
        color: COLORS.secondaryText,
        textAlign: 'center',
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 20,
    },
});

export default EcranInteressesOffre;