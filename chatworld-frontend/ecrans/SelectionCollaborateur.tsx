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
    SafeAreaView,
    Platform,
    StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../config/apiConfig';

// Import des assets locaux
const DefaultProfileImage = require('../assets/default.png');

interface CollaborationRequest {
    id: string;
    status: 'pending' | 'accepted' | 'decline'; // Correction de la faute de frappe
    video_id: string;
    requester_id: string;
    requested_co_author_id: string;
    requester_profile: {
        prenom: string;
        nom: string;
        photo: string | null;
    };
    video_details: {
        url: string;
    };
}

// Ensure that TypeNavigation is correctly defined
type TypeNavigation = any;
type Props = NativeStackScreenProps<TypeNavigation, 'CollaborationRequests'>;


const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
};

const getProfileImageSource = (photoUrl: string | null) => {
    if (!photoUrl || photoUrl.trim() === '') {
        return DefaultProfileImage;
    }
    return { uri: photoUrl };
};

const CollaborationRequestsScreen = ({ navigation }: Props) => {
    const [pendingRequests, setPendingRequests] = useState<CollaborationRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // URL de l'API depuis la configuration centralisée
    const API_URL = API_BASE_URL; 

    // Remplacez cette fonction par une logique qui récupère l'ID de l'utilisateur
    // actuellement connecté (ex: à partir d'un token JWT, du localStorage, etc.).
    const getAuthenticatedUserId = async () => {
        // Logique de récupération de l'ID utilisateur
        return 'votre-utilisateur-id'; 
    };

    const fetchRequests = useCallback(async (userId: string) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/collaborations/requests/${userId}`);
            
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || "Impossible de charger les demandes de collaboration.");
            }

            const requests = await response.json();
            setPendingRequests(requests as CollaborationRequest[]);
        } catch (err: any) {
            console.error("Erreur de chargement des demandes :", err);
            setError("Impossible de charger les demandes de collaboration.");
        } finally {
            setLoading(false);
        }
    }, [API_URL]);

    useEffect(() => {
        const checkAuthAndFetch = async () => {
            const userId = await getAuthenticatedUserId();
            if (userId) {
                setCurrentUserId(userId);
                fetchRequests(userId);
            } else {
                Alert.alert("Session expirée", "Veuillez vous reconnecter.");
                navigation.replace('Connexion');
            }
        };

        checkAuthAndFetch();
    }, [fetchRequests, navigation]);

    const handleRequest = async (requestId: string, videoIdToUpdate: string | null, action: 'accept' | 'decline') => {
        if (!currentUserId) {
            Alert.alert("Erreur", "Utilisateur non authentifié.");
            return;
        }

        const title = action === 'accept' ? "Accepter la demande" : "Refuser la demande";
        const message = action === 'accept'
            ? "Voulez-vous accepter cette demande et devenir co-auteur de cette vidéo ?"
            : "Voulez-vous refuser cette demande de collaboration ?";
        const successMessage = action === 'accept' ? "Demande acceptée !" : "Demande refusée.";
        const failureMessage = action === 'accept' ? "Impossible d'accepter la demande: " : "Impossible de refuser la demande: ";

        Alert.alert(
            title,
            message,
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: title.split(' ')[0], // 'Accepter' or 'Refuser'
                    onPress: async () => {
                        try {
                            const endpoint = action === 'accept' ? 'accept' : 'decline';
                            const response = await fetch(`${API_URL}/collaborations/${endpoint}`, {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({
                                    requestId: requestId,
                                    // Ajoutez d'autres données si nécessaire, comme l'ID de l'utilisateur
                                }),
                            });

                            if (!response.ok) {
                                const errData = await response.json();
                                throw new Error(errData.error || 'Erreur inconnue.');
                            }

                            Alert.alert("Succès", successMessage);
                            // Recharger la liste des demandes après la mise à jour
                            fetchRequests(currentUserId);
                        } catch (err: any) {
                            console.error("Erreur de gestion de la demande:", err);
                            Alert.alert("Erreur", failureMessage + err.message);
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };

    const renderRequestItem = ({ item }: { item: CollaborationRequest }) => {
        const profileImageSource = getProfileImageSource(item.requester_profile?.photo);

        return (
            <View style={styles.requestCard}>
                <Image source={profileImageSource} style={styles.profilePhoto} />
                <View style={styles.requestInfo}>
                    <Text style={styles.requestText}>
                        <Text style={styles.requesterName}>
                            {item.requester_profile?.prenom || 'Utilisateur'} {item.requester_profile?.nom || ''}
                        </Text> a demandé à collaborer avec vous sur une vidéo.
                    </Text>
                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.acceptButton]}
                            onPress={() => handleRequest(item.id, item.video_id, 'accept')}
                        >
                            <Text style={styles.buttonText}>Accepter</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.declineButton]}
                            onPress={() => handleRequest(item.id, null, 'decline')}
                        >
                            <Text style={styles.buttonText}>Refuser</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Demandes de collaboration</Text>
            </View>
            <View style={styles.contentContainer}>
                {loading ? (
                    <ActivityIndicator size="large" color={Colors.accent} style={styles.loadingIndicator} />
                ) : error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : pendingRequests.length === 0 ? (
                    <Text style={styles.noRequestsText}>Vous n'avez aucune demande de collaboration en attente.</Text>
                ) : (
                    <FlatList
                        data={pendingRequests}
                        keyExtractor={(item) => item.id}
                        renderItem={renderRequestItem}
                        contentContainerStyle={styles.listContainer}
                    />
                )}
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
    loadingIndicator: {
        marginTop: 50,
    },
    errorText: {
        fontSize: 16,
        color: Colors.danger,
        textAlign: 'center',
        marginTop: 20,
    },
    noRequestsText: {
        fontSize: 16,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 20,
        paddingHorizontal: 20,
    },
    listContainer: {
        paddingHorizontal: 15,
        paddingVertical: 20,
    },
    requestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    profilePhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
    },
    requestInfo: {
        flex: 1,
    },
    requestText: {
        fontSize: 16,
        color: Colors.primaryText,
        marginBottom: 10,
    },
    requesterName: {
        fontWeight: 'bold',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    actionButton: {
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
    },
    acceptButton: {
        backgroundColor: Colors.success,
    },
    declineButton: {
        backgroundColor: Colors.danger,
    },
    buttonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
});

export default CollaborationRequestsScreen;