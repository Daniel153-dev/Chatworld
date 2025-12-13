import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, TextInput, Image, SafeAreaView, Platform, StatusBar } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient';
import { format } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { createVoteNotification } from '../services/notificationService';

// Import des assets locaux
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');
// --- IMPORT D'IMAGE : Trophée/Vote ---
const TrophyHeaderImage = require('../assets/voter.png'); // Assurez-vous d'avoir cette image dans votre dossier assets


type Props = NativeStackScreenProps<TypeNavigation, 'VoterUtilisateur'>;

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
    shadowColor: '#000000',
};

interface Utilisateur {
    id: string;
    nom: string;
    prenom: string;
    bio: string;
    photo: string | null;
    badge_verified: boolean;
    full_name?: string;
}

const PAGE_SIZE = 20;

const getProfileImageSource = (photoUrl: string | null) => {
    if (!photoUrl || photoUrl.trim() === '') {
        return DefaultProfileImage;
    }
    return { uri: photoUrl };
};

const EcranVoterUtilisateur = ({ navigation }: Props) => {
    const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [currentUserProfile, setCurrentUserProfile] = useState<Utilisateur | null>(null);
    const [aDejaVoteCeMois, setADejaVoteCeMois] = useState(false);
    const [voteEnCours, setVoteEnCours] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);

    const nav = useNavigation();

    const searchUsers = useCallback(async (query: string) => {
        if (query.trim().length === 0) {
            setUtilisateurs([]);
            setLoading(false);
            setHasSearched(false);
            return;
        }

        setLoading(true);
        setHasSearched(true);
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                console.error('Erreur d\'authentification:', authResponse.error);
                Alert.alert("Erreur d'authentification", "Veuillez vous reconnecter.");
                return;
            }

            const userId = authResponse.data.user.id;
            const searchResponse = await apiClient.searchUsers(query, PAGE_SIZE);

            if (searchResponse.error) {
                throw new Error(searchResponse.error);
            }

            // Filtrer pour exclure l'utilisateur actuel
            const filteredUsers = searchResponse.data.filter((user: any) => user.id !== userId);
            const usersWithFullName = filteredUsers.map((u: any) => ({
                ...u,
                full_name: `${u.prenom} ${u.nom}`.toLowerCase()
            }));
            setUtilisateurs(usersWithFullName);

        } catch (error: any) {
            console.error('Erreur lors de la recherche des utilisateurs:', error);
            Alert.alert("Erreur", "Impossible de rechercher les utilisateurs. " + error.message);
            setUtilisateurs([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            searchUsers(searchQuery);
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery, searchUsers]);

    useEffect(() => {
        const checkVoteStatus = async () => {
            try {
                const authResponse = await apiClient.verifyToken();
                if (authResponse.error || !authResponse.data?.valid) {
                    console.error('Erreur d\'authentification:', authResponse.error);
                    return;
                }

                const userId = authResponse.data.user.id;
                setCurrentUserId(userId);

                // Récupérer le profil de l'utilisateur actuel
                const profileResponse = await apiClient.getUserProfile();
                if (!profileResponse.error && profileResponse.data) {
                    setCurrentUserProfile(profileResponse.data);
                }

                const currentMonth = format(new Date(), 'yyyy-MM-01');

                // Vérifier si l'utilisateur a déjà voté ce mois
                try {
                    const voteCheckResponse = await apiClient.api.get('/votes/check', {
                        params: {
                            voter_id: userId,
                            vote_month: currentMonth
                        }
                    });
                    setADejaVoteCeMois(voteCheckResponse.data?.hasVoted || false);
                } catch (voteError) {
                    console.error('Erreur lors de la vérification du vote:', voteError);
                    setADejaVoteCeMois(false);
                }

            } catch (error: any) {
                console.error('Erreur lors de la vérification du statut de vote:', error);
            }
        };
        checkVoteStatus();
    }, []);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);
        setSearchQuery('');
        setUtilisateurs([]);
        setHasSearched(false);
        setRefreshing(false);
    }, []);

    const handleVote = async (votedForUserId: string) => {
        if (!currentUserId) {
            Alert.alert("Erreur", "Votre ID utilisateur n'est pas disponible. Veuillez vous reconnecter.");
            return;
        }
        if (aDejaVoteCeMois) {
            Alert.alert("Action impossible", "Vous avez déjà voté ce mois-ci.");
            return;
        }
        if (voteEnCours) {
            return;
        }

        Alert.alert(
            "Confirmer votre vote",
            "Voulez-vous vraiment voter pour cet utilisateur ce mois-ci ? Vous ne pourrez pas changer votre vote.",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Voter",
                    onPress: async () => {
                        setVoteEnCours(true);
                        const currentMonth = format(new Date(), 'yyyy-MM-01');

                        try {
                            const voteResponse = await apiClient.api.post('/votes', {
                                voter_id: currentUserId,
                                voted_for_id: votedForUserId,
                                vote_month: currentMonth,
                            });

                            if (voteResponse.status === 200 || voteResponse.status === 201) {
                                // Créer une notification de vote avec notification push
                                if (currentUserProfile?.nom || currentUserProfile?.prenom) {
                                    const senderName = `${currentUserProfile.prenom || ''} ${currentUserProfile.nom || ''}`.trim();
                                    await createVoteNotification({
                                        senderId: currentUserId,
                                        recipientId: votedForUserId,
                                        senderName: senderName
                                    });
                                }

                                Alert.alert("Vote enregistré !", "Merci d'avoir voté !");
                                setADejaVoteCeMois(true);
                                navigation.navigate('MainTabs', { screen: 'Top30' });
                            } else {
                                throw new Error('Erreur lors de l\'enregistrement du vote');
                            }
                        } catch (error: any) {
                            console.error('Erreur lors de l\'enregistrement du vote:', error);
                            if (error.response?.status === 409 || error.response?.data?.code === 'DUPLICATE_VOTE') {
                                Alert.alert("Vote déjà enregistré", "Vous avez déjà voté ce mois-ci pour cet utilisateur ou un autre.");
                                setADejaVoteCeMois(true);
                            } else {
                                Alert.alert("Erreur", "Impossible d'enregistrer votre vote. " + (error.response?.data?.message || error.message));
                            }
                        } finally {
                            setVoteEnCours(false);
                        }
                    },
                },
            ]
        );
    };

    const EmptyListComponent = () => {
        if (loading) {
            return <ActivityIndicator size="large" color={Colors.accent} style={styles.emptyContainer} />;
        }
        if (hasSearched && utilisateurs.length === 0) {
            return <Text style={styles.emptyListText}>Aucun utilisateur trouvé.</Text>;
        }
        if (!hasSearched) {
            return <Text style={styles.emptyListText}>Tapez un nom pour commencer la recherche...</Text>;
        }
        return null;
    };

    const renderUserItem = ({ item }: { item: Utilisateur }) => (
        <TouchableOpacity
            style={styles.userCard}
            onPress={() => handleVote(item.id)}
            disabled={voteEnCours || aDejaVoteCeMois} // Désactive le bouton si l'utilisateur a déjà voté
        >
            <Image
                source={getProfileImageSource(item.photo)}
                style={styles.userPhotoLarge}
            />
            <View style={styles.userInfo}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
                    {item.badge_verified && (
                        <Image
                            source={VerifiedBadgeImage}
                            style={styles.verifiedBadge}
                        />
                    )}
                </View>
            </View>
            {voteEnCours && <ActivityIndicator size="small" color={Colors.accent} />}
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.fullScreenContainer}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => nav.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Voter pour un utilisateur</Text>
            </View>
            <View style={styles.contentContainer}>
                
                <Text style={styles.description}>Participez à l'élection de l'utilisateur du mois !</Text>
                
                {aDejaVoteCeMois ? (
                    <View style={styles.voteStatusContainer}>
                        {/* --- L'image n'est pas affichée ici car l'action est terminée --- */}
                        <Text style={styles.voteStatusText}>✔️ Vous avez déjà voté ce mois-ci.</Text>
                        <Text style={styles.voteStatusSubText}>Revenez le mois prochain pour un nouveau vote !</Text>
                        <TouchableOpacity
                            style={styles.goToTopButton}
                            onPress={() => navigation.navigate('MainTabs', { screen: 'Top30' })}
                        >
                            <Text style={styles.goToTopButtonText}>Voir le Top 30</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        {/* 1. BARRE DE RECHERCHE */}
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Rechercher un utilisateur..."
                            placeholderTextColor={Colors.placeholderText}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                        
                        {/* 2. IMAGE PLACÉE APRÈS LA BARRE DE RECHERCHE (votre demande) */}
                        <View style={styles.imageContainer}>
                            <Image
                                source={TrophyHeaderImage}
                                style={styles.headerImage}
                            />
                        </View>

                        {/* 3. LISTE DES UTILISATEURS */}
                        <FlatList
                            data={utilisateurs}
                            keyExtractor={(item) => item.id}
                            renderItem={renderUserItem}
                            contentContainerStyle={styles.listContent}
                            refreshControl={
                                <RefreshControl
                                    refreshing={refreshing}
                                    onRefresh={handleRefresh}
                                    tintColor={Colors.accent}
                                    colors={[Colors.accent]}
                                />
                            }
                            ListEmptyComponent={EmptyListComponent}
                        />
                        {voteEnCours && (
                            <View style={styles.overlay}>
                                <ActivityIndicator size="large" color={Colors.primaryText} />
                                <Text style={styles.overlayText}>Envoi du vote...</Text>
                            </View>
                        )}
                    </>
                )}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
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
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        flex: 1,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    // --- STYLE POUR L'IMAGE (ajusté pour une utilisation après la barre de recherche) ---
    imageContainer: {
        backgroundColor: 'transparent',
        marginBottom: 30,
        alignItems: 'center',
    },
    headerImage: {
        width: '100%',
        height: 180,
        resizeMode: 'contain',
        backgroundColor: 'transparent',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
    description: {
        fontSize: 15,
        textAlign: 'center',
        marginBottom: 20, 
        color: Colors.secondaryText,
    },
    searchInput: {
        height: 45,
        borderColor: Colors.border,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        marginBottom: 15, // Marge avant l'image/le reste du contenu
        fontSize: 16,
        backgroundColor: Colors.inputBackground,
        color: Colors.primaryText,
    },
    listContent: {
        paddingBottom: 20,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.cardBackground,
        padding: 15,
        borderRadius: 8,
        marginBottom: 10,
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    userPhotoSmall: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        backgroundColor: Colors.tertiaryBackground,
        borderColor: Colors.accent,
        borderWidth: 1,
    },
    userPhotoLarge: {
        width: 60,
        height: 60,
        borderRadius: 30, 
        marginRight: 15, 
        backgroundColor: Colors.tertiaryBackground,
        borderColor: Colors.accent,
        borderWidth: 1.5, 
    },
    userPhotoSmallPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        backgroundColor: Colors.tertiaryBackground,
        justifyContent: 'center',
        alignItems: 'center',
        borderColor: Colors.accent,
        borderWidth: 1,
    },
    userPhotoSmallPlaceholderText: {
        color: Colors.secondaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
        flexDirection: 'column',
    },
    userName: {
        fontSize: 18,
        fontWeight: '600',
        color: Colors.primaryText,
    },
    verifiedBadge: {
        width: 18,
        height: 18,
        marginLeft: 5,
        resizeMode: 'contain',
    },
    voteStatusContainer: {
        marginTop: 30,
        padding: 20,
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    voteStatusText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.success,
        marginBottom: 5,
    },
    voteStatusSubText: {
        fontSize: 14,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginBottom: 15,
    },
    goToTopButton: {
        backgroundColor: Colors.accent,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    goToTopButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    overlayText: {
        color: Colors.primaryText,
        marginTop: 10,
        fontSize: 16,
    },
    emptyListText: {
        textAlign: 'center',
        marginTop: 20,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    footerLoader: {
        marginVertical: 20,
    },
});

export default EcranVoterUtilisateur;