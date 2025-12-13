import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Image, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { TypeNavigation } from '../App';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import apiClient from '../src/apiClient';

// Import des assets locaux
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');
// --- IMPORT D'IMAGE : Trophée/Vote ---
const TrophyHeaderImage = require('../assets/top30.png'); // Assurez-vous d'avoir cette image dans votre dossier assets


type Props = NativeStackScreenProps<TypeNavigation, 'Top30'>;

// --- Palette de couleurs violet sombre (réutilisée) ---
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
    inputBackground: '#400040',
    placeholderText: '#999999',
    buttonDisabled: '#7733cc',
    cardBackground: '#2a002a',
};

interface TopUser {
    id: string;
    nom: string;
    prenom: string;
    photo: string | null;
    badge_verified: boolean;
    vote_count: number;
    full_name?: string;
}

 

const EcranTop30 = ({ navigation }: Props) => {
    const [topUsers, setTopUsers] = useState<TopUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [currentMonthText, setCurrentMonthText] = useState('');

    // Debug: Vérifier les imports d'images au chargement du composant
    console.log('🖼️ Images importées dans EcranTop30:');
    console.log('🖼️ DefaultProfileImage:', DefaultProfileImage);
    console.log('🖼️ VerifiedBadgeImage:', VerifiedBadgeImage);
    console.log('🖼️ TrophyHeaderImage:', TrophyHeaderImage);

    const fetchTop30 = useCallback(async () => {
        setRefreshing(true);
        // Ne pas remettre le loading à true si on est juste en refresh, mais on le garde pour l'initialisation
        if (topUsers.length === 0) setLoading(true);

        // Met le nom du mois en majuscule pour la première lettre
        const monthName = format(new Date(), 'MMMM', { locale: fr });
        setCurrentMonthText(monthName.charAt(0).toUpperCase() + monthName.slice(1));

        try {
            console.log('🏆 Récupération du Top 30...');

            // Utilise apiClient avec gestion automatique des IPs
            const response = await apiClient.getTop30Users();

            if (response.error) {
                throw new Error(response.error);
            }

            console.log('🏆 Top 30 reçu:', response.data);

            if (!response.data || response.data.length === 0) {
                setTopUsers([]);
            } else {
                // Ajouter vote_count depuis votes pour compatibilité ET normaliser badge_verified
                const usersWithVoteCount = response.data.map((user: any) => {
                    const normalizedUser = {
                        ...user,
                        vote_count: user.votes || 0,
                        // Normaliser badge_verified en boolean (au cas où c'est une string ou autre)
                        badge_verified: user.badge_verified === true || user.badge_verified === 'true' || user.badge_verified === 1
                    };

                    console.log('🔍 TOP30 User normalisé:', {
                        name: `${user.prenom} ${user.nom}`,
                        badge_verified_original: user.badge_verified,
                        badge_verified_normalized: normalizedUser.badge_verified,
                        type_original: typeof user.badge_verified,
                        type_normalized: typeof normalizedUser.badge_verified
                    });

                    return normalizedUser;
                });
                setTopUsers(usersWithVoteCount as TopUser[]);
            }

        } catch (error: any) {
            console.error('❌ Erreur Top 30:', error);
            Alert.alert("Erreur", "Impossible de charger le Top 30. " + (error.message || "Une erreur inconnue est survenue."));
            setTopUsers([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [topUsers.length]); // Ajout de topUsers.length dans les dépendances pour une meilleure logique de `loading` initial.

    useEffect(() => {
        fetchTop30();
    }, [fetchTop30]);

    const handleUserPress = (userId: string) => {
        // Navigue vers la page de profil de l'utilisateur
        navigation.navigate('AutreProfilUtilisateur', { userId: userId });
    };

    // Utiliser la fonction centralisée pour les photos de profil

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>Chargement du Top 30...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.fullScreenContainer}>
            <View style={styles.header}>
                <Text style={styles.title}>Top 30 des Utilisateurs</Text>
                <Text style={styles.subtitle}>Mois de {currentMonthText}</Text>
                
                {/* --- IMAGE DE TROPHÉE AJOUTÉE ICI --- */}
                <Image
                    source={TrophyHeaderImage}
                    style={styles.headerImage}
                    onError={(e) => {
                        console.log("❌ ERREUR CHARGEMENT IMAGE TROPHEE:", e.nativeEvent.error);
                        console.log("❌ Source image trophée:", TrophyHeaderImage);
                    }}
                    onLoad={() => console.log("✅ Image trophée chargée avec succès")}
                    onLoadStart={() => console.log("🔄 Début chargement image trophée")}
                />

                {topUsers.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>Aucun vote pour le moment ce mois-ci.</Text>
                        <Text style={styles.emptyStateSubText}>Soyez le premier à voter !</Text>
                        <TouchableOpacity
                            style={styles.goToVoteButton}
                            onPress={() => navigation.navigate('VoterUtilisateur')}
                        >
                            <Text style={styles.goToVoteButtonText}>Voter maintenant</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <FlatList
                        data={topUsers}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item, index }) => {
                            const profileImageSource = getProfilePhotoSource(item.photo);

                            // Debug badge_verified
                            console.log(`👤 TOP30 User #${index + 1}:`, {
                                name: `${item.prenom} ${item.nom}`,
                                badge_verified: item.badge_verified,
                                badge_type: typeof item.badge_verified,
                                platform: Platform.OS
                            });

                            return (
                                <View style={styles.userItem}>
                                    <Text style={styles.rankText}>#{index + 1}</Text>
                                    <View style={styles.userInfoContainer}>
                                        <Image
                                            source={profileImageSource}
                                            style={styles.userPhoto}
                                            onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO PROFIL TOP30:", item.id, item.photo, e.nativeEvent.error)}
                                            onLoad={() => console.log("✅ Photo profil chargée pour:", item.prenom, item.nom)}
                                            onLoadStart={() => console.log("🔄 Début chargement photo pour:", item.prenom, item.nom)}
                                        />
                                        <TouchableOpacity onPress={() => handleUserPress(item.id)} style={styles.userNameContainer}>
                                            <View style={styles.nameAndBadgeWrapper}>
                                                <Text style={styles.userName}>
                                                    {String(item.prenom || '')} {String(item.nom || '')}
                                                </Text>
                                                {item.badge_verified && (
                                                    <View style={styles.badgeWrapper}>
                                                        <Image
                                                            source={VerifiedBadgeImage}
                                                            style={styles.verifiedBadge}
                                                            onError={(e) => {
                                                                console.log("❌ ERREUR CHARGEMENT BADGE VERIFIED:", {
                                                                    user: `${item.prenom} ${item.nom}`,
                                                                    platform: Platform.OS,
                                                                    error: e.nativeEvent.error,
                                                                    source: VerifiedBadgeImage
                                                                });
                                                            }}
                                                            onLoad={() => {
                                                                console.log("✅ Badge verified chargé pour:", `${item.prenom} ${item.nom}`, Platform.OS);
                                                            }}
                                                        />
                                                    </View>
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.voteCountContainer}>
                                        <Text style={styles.voteCountText}>{item.vote_count}</Text>
                                        <Text style={styles.voteCountLabel}>votes</Text>
                                    </View>
                                </View>
                            );
                        }}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={fetchTop30}
                                tintColor={Colors.accent}
                                colors={[Colors.accent]}
                            />
                        }
                    />
                )}
            </View>
        </SafeAreaView>
    );
};

// --- Styles mis à jour ---

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 10,
        backgroundColor: Colors.primaryBackground,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 5, 
        textAlign: 'center',
        color: Colors.primaryText,
    },
    subtitle: {
        fontSize: 18,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginBottom: 5, 
        textTransform: 'capitalize',
    },
    // --- STYLE MIS À JOUR POUR L'IMAGE DE TROPHÉE (taille augmentée à 250x250) ---
    headerImage: {
        width: 250, // Augmenté de 180 à 250
        height: 250, // Augmenté de 180 à 250
        resizeMode: 'contain',
        alignSelf: 'center',
        marginTop: 5, // Ajusté pour l'espace
        marginBottom: 15, // Ajusté pour l'espace
        backgroundColor: 'transparent',
        borderRadius: 10,
        // Amélioration de la visibilité
        shadowColor: '#bb33ff',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
        elevation: 8,
    },
    listContent: {
        paddingHorizontal: 20, 
        paddingBottom: 20,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.cardBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    rankText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.accent,
        width: 40,
        textAlign: 'center',
    },
    userInfoContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 10,
    },
    userPhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 10,
        backgroundColor: Colors.tertiaryBackground,
        borderColor: Colors.accent,
        borderWidth: 1,
    },
    userNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 1,
        overflow: 'visible', // S'assurer que le badge n'est pas coupé
    },
    nameAndBadgeWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    userName: {
        fontSize: 18,
        fontWeight: '600',
        color: Colors.primaryText,
        flexShrink: 1,
        includeFontPadding: false, // Android: supprime le padding interne du texte
        textAlignVertical: 'center', // Android: centre verticalement
    },
    badgeWrapper: {
        marginLeft: 4,
        justifyContent: 'center',
        alignItems: 'center',
        height: 18, // Même hauteur que le badge
        width: 18, // Même largeur que le badge
        // Forcer la visibilité du badge
        zIndex: 1000,
        elevation: 10,
    },
    verifiedBadge: {
        width: 18,
        height: 18,
        resizeMode: 'contain',
        // Forcer l'affichage visible
        backgroundColor: 'transparent',
        opacity: 1,
    },
    voteCountContainer: {
        alignItems: 'center',
        marginLeft: 'auto',
        backgroundColor: Colors.tertiaryBackground,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    voteCountText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.accent,
    },
    voteCountLabel: {
        fontSize: 12,
        color: Colors.secondaryText,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        minHeight: 200, 
    },
    emptyStateText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 10,
        textAlign: 'center',
    },
    emptyStateSubText: {
        fontSize: 15,
        color: Colors.secondaryText,
        marginBottom: 20,
        textAlign: 'center',
    },
    goToVoteButton: {
        backgroundColor: Colors.accent,
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    goToVoteButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default EcranTop30;