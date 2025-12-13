import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

const InterestsHeaderImage = require('../assets/interresser.png');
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
}

interface InterestData {
    id: string;
    date_interet: string;
    message_interet: string | null;
    utilisateur: InterestedUser;
    offre: {
        id: string;
        titre: string;
        description: string;
        image_url: string | null;
        date_creation: string;
    };
}

type InterestsScreenNavigationProp = NavigationProp<ParamListBase, 'AutreProfilUtilisateur'>;

const EcranInterrserCollaboration = () => {
    const [interests, setInterests] = useState<InterestData[]>([]);
    const [loading, setLoading] = useState(true);
    const navigation = useNavigation<InterestsScreenNavigationProp>();
    const { user, loading: authLoading } = useAuth();

    useEffect(() => {
        const fetchInterestsInMyOffers = async () => {
            setLoading(true);
            try {
                if (authLoading) return;

                if (!user?.id) {
                    Alert.alert('Connexion requise', 'Veuillez vous connecter pour voir les intérêts.');
                    setLoading(false);
                    return;
                }

                console.log('🔍 [Intérêts] Récupération des utilisateurs intéressés par mes offres...');
                console.log('🔍 [Intérêts] User ID:', user.id);

                console.log('🔄 [Intérêts] Tentative de récupération via l\'endpoint principal');

                // Essayer d'abord l'endpoint principal
                try {
                    const response = await apiClient.get('/collaborations/interests-in-my-offers-detailed');
                    console.log('✅ [Intérêts] Réponse endpoint principal:', response.data);
                    const interestsData: InterestData[] = response.data?.data || [];
                    console.log('🎉 [Intérêts] Nombre d\'intérêts récupérés (endpoint principal):', interestsData.length);
                    setInterests(interestsData);
                    return;
                } catch (mainError) {
                    console.log('⚠️ [Intérêts] Endpoint principal échoué, tentative avec debug endpoint');
                }

                // Si l'endpoint principal échoue, utiliser le debug endpoint
                console.log('🔄 [Intérêts] Récupération via debug endpoint...');
                const debugResponse = await apiClient.get('/collaborations/debug-test-interests');
                console.log('✅ [Intérêts] Réponse debug endpoint:', debugResponse.data);

                const debugData = debugResponse.data?.data || [];
                console.log('🎉 [Intérêts] Nombre d\'intérêts récupérés (debug):', debugData.length);

                // Transformer les données du debug format vers le format attendu
                const transformedInterests: InterestData[] = debugData.map((item: any) => ({
                    id: item.id,
                    date_interet: item.date_interet,
                    message_interet: item.message_interet,
                    utilisateur: {
                        id: item.utilisateur.id,
                        nom: item.utilisateur.nom,
                        prenom: item.utilisateur.prenom,
                        username: item.utilisateur.username,
                        photo: item.utilisateur.photo,
                        badge_verified: item.utilisateur.badge_verified,
                        is_pro: item.utilisateur.is_pro,
                        categorie_pro: null,
                        pays: item.utilisateur.pays,
                        sexe: item.utilisateur.sexe
                    },
                    offre: {
                        id: item.offre.id,
                        titre: item.offre.titre,
                        description: item.offre.description,
                        image_url: item.offre.image_url,
                        date_creation: item.offre.date_creation
                    }
                }));

                setInterests(transformedInterests);

            } catch (error: any) {
                console.error("❌ [Intérêts] Erreur critique lors du chargement des intérêts:", {
                    message: error.message,
                    response: error.response?.data,
                    status: error.response?.status
                });

                // En cas d'erreur critique, affichage d'un message mais pas d'alert pour éviter de bloquer l'utilisateur
                console.log('⚠️ [Intérêts] Utilisation de données vides suite à l\'erreur');
                setInterests([]);
            } finally {
                setLoading(false);
            }
        };

        fetchInterestsInMyOffers();
    }, [user, authLoading]);

    const handleUserPress = (userId: string) => {
        if (userId) {
            navigation.navigate('AutreProfilUtilisateur', { userId: userId });
        }
    };

    const renderInterestItem = ({ item }: { item: InterestData }) => (
        <View style={styles.interestContainer}>
            {/* Section Profil Utilisateur */}
            <TouchableOpacity
                style={styles.userSection}
                onPress={() => handleUserPress(item.utilisateur.id)}
            >
                <Image
                    source={item.utilisateur.photo ? { uri: item.utilisateur.photo } : DEFAULT_PROFILE_IMAGE}
                    style={styles.userPhoto}
                />
                <View style={styles.userDetails}>
                    <View style={styles.userNameRow}>
                        <Text style={styles.userName}>
                            {item.utilisateur.prenom} {item.utilisateur.nom}
                        </Text>
                        {item.utilisateur.badge_verified && (
                            <Image
                                source={VERIFIED_BADGE_IMAGE}
                                style={styles.verifiedBadge}
                            />
                        )}
                        {item.utilisateur.is_pro && (
                            <Text style={styles.proBadge}>PRO</Text>
                        )}
                    </View>
                    {item.utilisateur.username && (
                        <Text style={styles.username}>@{item.utilisateur.username}</Text>
                    )}
                    <Text style={styles.interestDate}>
                        Intéressé le {new Date(item.date_interet).toLocaleDateString()}
                    </Text>
                </View>
            </TouchableOpacity>

            {/* Section Offre */}
            <View style={styles.offerSection}>
                <Text style={styles.offerLabel}>💼 Offre d'intérêt :</Text>
                <View style={styles.offerRow}>
                    {item.offre.image_url && (
                        <Image source={{ uri: item.offre.image_url }} style={styles.offerThumbnail} />
                    )}
                    <View style={styles.offerInfo}>
                        <Text style={styles.offerTitle}>{item.offre.titre}</Text>
                        <Text style={styles.offerDescription} numberOfLines={2}>
                            {item.offre.description}
                        </Text>
                    </View>
                </View>
                {item.message_interet && (
                    <View style={styles.messageContainer}>
                        <Text style={styles.messageLabel}>💬 Message :</Text>
                        <Text style={styles.interestMessage}>"{item.message_interet}"</Text>
                    </View>
                )}
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingText}>Chargement des utilisateurs intéressés...</Text>
            </View>
        );
    }

    if (!user?.id) {
        return (
            <View style={styles.container}>
                <Text style={styles.pageTitle}>Utilisateurs Intéressés</Text>
                <Image
                    source={InterestsHeaderImage}
                    style={styles.headerImage}
                />
                <Text style={styles.noInterestsText}>Vous devez être connecté pour voir les intérêts.</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.pageTitle}>Utilisateurs Intéressés par mes Collaborations</Text>
            <Image
                source={InterestsHeaderImage}
                style={styles.headerImage}
            />
            {interests.length === 0 ? (
                <Text style={styles.noInterestsText}>
                    Aucune personne n'a encore manifesté d'intérêt pour vos offres de collaboration.
                </Text>
            ) : (
                <>
                    <Text style={styles.statsText}>
                        {interests.length} utilisateur{interests.length > 1 ? 's' : ''} intéressé{interests.length > 1 ? 's' : ''}
                    </Text>
                    <FlatList
                        data={interests}
                        renderItem={renderInterestItem}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.mainListContent}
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
        height: 200,
        resizeMode: 'contain',
        marginBottom: 20,
        alignSelf: 'center',
    },
    statsText: {
        fontSize: 16,
        color: COLORS.accent,
        textAlign: 'center',
        marginBottom: 15,
        fontWeight: 'bold',
    },
    mainListContent: {
        paddingBottom: 20,
    },
    interestContainer: {
        marginBottom: 15,
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: COLORS.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    userSection: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        backgroundColor: COLORS.tertiaryBackground,
    },
    userPhoto: {
        width: 55,
        height: 55,
        borderRadius: 27.5,
        marginRight: 15,
        backgroundColor: COLORS.primaryBackground,
        borderWidth: 2,
        borderColor: COLORS.accent,
    },
    userDetails: {
        flex: 1,
    },
    userNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        flexDirection: 'row',
        alignItems: 'center',
    },
    verifiedBadge: {
        width: 16,
        height: 16,
        marginLeft: 5,
    },
    proBadge: {
        color: '#FFD700',
        fontWeight: 'bold',
        fontSize: 12,
    },
    username: {
        fontSize: 13,
        color: COLORS.secondaryText,
        marginTop: 2,
    },
    userCountry: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginTop: 2,
    },
    userGender: {
        fontSize: 12,
        color: COLORS.accent,
        marginTop: 2,
    },
    offerSection: {
        padding: 15,
        backgroundColor: COLORS.secondaryBackground,
    },
    offerLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.accent,
        marginBottom: 10,
    },
    offerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    offerThumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 12,
        backgroundColor: COLORS.tertiaryBackground,
    },
    offerInfo: {
        flex: 1,
    },
    offerTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 5,
    },
    offerDescription: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 8,
        lineHeight: 20,
    },
    interestDate: {
        fontSize: 12,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
        marginTop: 4,
    },
    messageContainer: {
        backgroundColor: COLORS.tertiaryBackground,
        borderRadius: 8,
        padding: 10,
        marginTop: 10,
        borderLeftWidth: 3,
        borderLeftColor: COLORS.accent,
    },
    messageLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.accent,
        marginBottom: 3,
    },
    interestMessage: {
        fontSize: 13,
        color: COLORS.primaryText,
        fontStyle: 'italic',
        lineHeight: 18,
    },
    noInterestsText: {
        color: COLORS.secondaryText,
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        lineHeight: 24,
    },
});

export default EcranInterrserCollaboration;