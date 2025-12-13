import React, { useState, useEffect, useCallback, memo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Modal,
    ActivityIndicator, Alert, Dimensions, ScrollView, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../src/apiClient'; // Importez votre client d'API

// Importation des images locales
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

const { width } = Dimensions.get('window');

interface UserProfile {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified: boolean | null;
}

interface CollaborationPhotoModalProps {
    visible: boolean;
    photoId: string | null;
    currentUserId: string | null;
    photoAuthorId?: string | null;
    onClose: () => void;
}


const CollaborationPhotoModalNew = memo(({ visible, photoId, currentUserId, photoAuthorId, onClose }: CollaborationPhotoModalProps) => {
    const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
    const [selectedCollaboratorId, setSelectedCollaboratorId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const fetchFollowersAndFollowing = useCallback(async () => {
        if (!currentUserId) {
            console.log('❌ CollaborationPhotoModal - currentUserId manquant');
            return;
        }

        console.log('🔍 CollaborationPhotoModal - Récupération des followers et following pour:', currentUserId);
        setLoading(true);
        try {
            // Récupérer les followers (ceux qui me suivent)
            const followersResponse = await apiClient.getUserFollowers(currentUserId);
            console.log('📡 CollaborationPhotoModal - Réponse followers:', followersResponse);

            // Récupérer les following (ceux que je suis)
            const followingResponse = await apiClient.getUserFollowing(currentUserId);
            console.log('📡 CollaborationPhotoModal - Réponse following:', followingResponse);

            let followers: UserProfile[] = [];
            let following: UserProfile[] = [];

            // Traiter les followers (ceux qui me suivent)
            if (!followersResponse.error && followersResponse.data) {
                followers = followersResponse.data?.data || followersResponse.data?.items || followersResponse.data || [];
                console.log('👥 CollaborationPhotoModal - Followers trouvés:', followers.length);
            }

            // Traiter les following (ceux que je suis)
            if (!followingResponse.error && followingResponse.data) {
                following = followingResponse.data?.data || followingResponse.data?.items || followingResponse.data || [];
                console.log('👥 CollaborationPhotoModal - Following trouvés:', following.length);
            }

            // Ne garder que les utilisateurs qui sont dans les DEUX listes (suivis mutuellement)
            const mutualFollows = followers.filter(follower =>
                following.some(followed => followed.id === follower.id)
            );
            console.log('👥 CollaborationPhotoModal - Suivis mutuels trouvés:', mutualFollows.length);

            const uniqueUsers = mutualFollows;

            // Exclure l'utilisateur actuel et l'auteur de la photo s'il est dans la liste
            const filteredUsers = uniqueUsers.filter(user =>
                user.id !== currentUserId && user.id !== photoAuthorId
            );

            console.log('👥 CollaborationPhotoModal - Utilisateurs disponibles après filtrage:', filteredUsers.length, filteredUsers);

            setAvailableUsers(filteredUsers);
            if (filteredUsers.length > 0) {
                setSelectedCollaboratorId(filteredUsers[0].id);
                console.log('✅ CollaborationPhotoModal - Premier collaborateur sélectionné:', filteredUsers[0].id);
            } else {
                setSelectedCollaboratorId(null);
                console.log('⚠️ CollaborationPhotoModal - Aucun utilisateur disponible');
            }

        } catch (err: any) {
            console.error("❌ CollaborationPhotoModal - Erreur lors du chargement des utilisateurs:", err);
            Alert.alert("Erreur", "Impossible de charger les utilisateurs: " + err.message);
        } finally {
            setLoading(false);
        }
    }, [currentUserId, photoAuthorId]);

    useEffect(() => {
        if (visible) {
            fetchFollowersAndFollowing();
        }
    }, [visible, fetchFollowersAndFollowing]);

    const handleSendCollaborationRequest = async () => {
        if (!photoId || !currentUserId || !selectedCollaboratorId || isSending) return;

        console.log('📤 Envoi demande collaboration - Données:', {
            photo_id: photoId,
            requester_id: currentUserId,
            requested_co_author_id: selectedCollaboratorId,
            photoId_type: typeof photoId,
            photoId_length: photoId.length
        });

        setIsSending(true);
        try {
            // Vérifier que photoId est un UUID valide
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (!uuidRegex.test(photoId)) {
                throw new Error(`UUID photo invalide: ${photoId} (type: ${typeof photoId})`);
            }

            // Utiliser la nouvelle méthode spécialisée
            const response = await apiClient.sendPhotoCollaborationRequest(photoId, selectedCollaboratorId);

            if (response.error) {
                throw new Error(response.error);
            }

            if (response.data?.success) {
                Alert.alert("Succès", response.data.message || "Demande de collaboration envoyée !");
                onClose();
            } else {
                throw new Error(response.data?.message || "Réponse inattendue du serveur.");
            }
        } catch (err: any) {
            console.error("Erreur lors de l'envoi de la demande:", err.message);
            Alert.alert("Erreur", "Impossible d'envoyer la demande: " + err.message);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Demander une collaboration</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color="#bb33ff" />
                        </View>
                    ) : (
                        <>
                            <Text style={styles.subtitle}>
                                Sélectionnez un utilisateur parmi ceux que vous suivez mutuellement pour collaborer.
                            </Text>

                            {availableUsers.length > 0 ? (
                                <ScrollView style={styles.userList}>
                                    {availableUsers.map((user) => (
                                        <TouchableOpacity
                                            key={user.id}
                                            style={[
                                                styles.userItem,
                                                selectedCollaboratorId === user.id && styles.userItemSelected,
                                            ]}
                                            onPress={() => setSelectedCollaboratorId(user.id)}
                                        >
                                            <Image
                                                source={user.photo ? { uri: user.photo } : DEFAULT_PROFILE_PHOTO}
                                                style={styles.profileImage}
                                            />
                                            <View style={styles.userInfo}>
                                                <View style={styles.nameContainer}>
                                                    <Text style={styles.userName}>{`${user.prenom} ${user.nom}`}</Text>
                                                    {user.badge_verified && (
                                                        <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                                                    )}
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            ) : (
                                <View style={styles.noFollowersContainer}>
                                    <Text style={styles.noFollowersText}>
                                        Vous n'avez aucun utilisateur suivi mutuellement disponible pour collaborer.
                                    </Text>
                                </View>
                            )}

                            <TouchableOpacity
                                onPress={handleSendCollaborationRequest}
                                style={[styles.sendButton, (!selectedCollaboratorId || isSending) && styles.sendButtonDisabled]}
                                disabled={!selectedCollaboratorId || isSending}
                            >
                                {isSending ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.sendButtonText}>Envoyer la demande</Text>
                                )}
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
});

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: width * 0.9,
        backgroundColor: '#1a001a',
        borderRadius: 15,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#330033',
        paddingBottom: 10,
        marginBottom: 10,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    closeButton: {
        padding: 5,
    },
    subtitle: {
        color: '#ccc',
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 15,
    },
    loadingContainer: {
        minHeight: 150,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userList: {
        maxHeight: 200,
        marginBottom: 20,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        backgroundColor: '#4d004d',
        borderRadius: 10,
        marginBottom: 8,
    },
    userItemSelected: {
        borderWidth: 2,
        borderColor: '#bb33ff',
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    userInfo: {
        flex: 1,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    verifiedBadge: {
        width: 16,
        height: 16,
        marginLeft: 5,
    },
    noFollowersContainer: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    noFollowersText: {
        color: '#ccc',
        fontSize: 16,
        textAlign: 'center',
    },
    sendButton: {
        backgroundColor: '#bb33ff',
        paddingVertical: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    sendButtonDisabled: {
        opacity: 0.5,
    },
    sendButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
});

export default CollaborationPhotoModalNew;