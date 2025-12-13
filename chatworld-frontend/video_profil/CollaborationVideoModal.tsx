import React, { useState, useEffect, useCallback, memo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Modal,
    ActivityIndicator, Alert, Dimensions, ScrollView, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../src/apiClient';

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

interface CollaborationVideoModalProps {
    visible: boolean;
    videoId: string | null;
    currentUserId: string | null;
    videoAuthorId?: string | null;
    onClose: () => void;
}

const CollaborationVideoModal = memo(({ visible, videoId, currentUserId, videoAuthorId, onClose }: CollaborationVideoModalProps) => {
    const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
    const [selectedCollaboratorId, setSelectedCollaboratorId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);

    // Log des props au changement
    useEffect(() => {
        console.log('🎥 CollaborationVideoModal - Props reçues:', {
            visible,
            videoId,
            currentUserId,
            videoAuthorId,
            modalRendering: visible ? 'OUI' : 'NON'
        });
    }, [visible, videoId, currentUserId, videoAuthorId]);

    const fetchFollowersAndFollowing = useCallback(async () => {
        if (!currentUserId) {
            console.log('❌ CollaborationVideoModal - currentUserId manquant');
            return;
        }

        console.log('🔍 CollaborationVideoModal - Récupération des followers et following pour:', currentUserId);
        console.log('🔍 CollaborationVideoModal - videoAuthorId:', videoAuthorId);
        console.log('🔍 CollaborationVideoModal - API Base URL:', apiClient.getCurrentBaseURL());

        setLoading(true);
        try {
            // Test de connectivité d'abord
            console.log('🔐 CollaborationVideoModal - Test de connexion...');
            const testResponse = await apiClient.getUserProfile();
            console.log('🔐 CollaborationVideoModal - Test connexion résultat:', testResponse);

            if (testResponse.error) {
                throw new Error('Problème d\'authentification: ' + testResponse.error);
            }

            // Récupérer les followers (ceux qui me suivent)
            console.log('📡 CollaborationVideoModal - Récupération followers...');
            const followersResponse = await apiClient.getUserFollowers(currentUserId);
            console.log('📡 CollaborationVideoModal - Réponse followers complète:', {
                error: followersResponse.error,
                data: followersResponse.data,
                dataType: typeof followersResponse.data,
                dataKeys: followersResponse.data ? Object.keys(followersResponse.data) : null
            });

            // Récupérer les following (ceux que je suis)
            console.log('📡 CollaborationVideoModal - Récupération following...');
            const followingResponse = await apiClient.getUserFollowing(currentUserId);
            console.log('📡 CollaborationVideoModal - Réponse following complète:', {
                error: followingResponse.error,
                data: followingResponse.data,
                dataType: typeof followingResponse.data,
                dataKeys: followingResponse.data ? Object.keys(followingResponse.data) : null
            });

            let followers: UserProfile[] = [];
            let following: UserProfile[] = [];

            // Traiter les followers (ceux qui me suivent)
            if (!followersResponse.error && followersResponse.data) {
                const followersData = followersResponse.data?.data || followersResponse.data?.items || followersResponse.data || [];
                console.log('👥 CollaborationVideoModal - Followers trouvés:', followersData.length, followersData);
                if (Array.isArray(followersData)) {
                    followers = followersData;
                } else {
                    console.warn('⚠️ CollaborationVideoModal - Followers pas un array:', typeof followersData, followersData);
                }
            } else {
                console.warn('⚠️ CollaborationVideoModal - Erreur followers:', followersResponse.error);
            }

            // Traiter les following (ceux que je suis)
            if (!followingResponse.error && followingResponse.data) {
                const followingData = followingResponse.data?.data || followingResponse.data?.items || followingResponse.data || [];
                console.log('👥 CollaborationVideoModal - Following trouvés:', followingData.length, followingData);
                if (Array.isArray(followingData)) {
                    following = followingData;
                } else {
                    console.warn('⚠️ CollaborationVideoModal - Following pas un array:', typeof followingData, followingData);
                }
            } else {
                console.warn('⚠️ CollaborationVideoModal - Erreur following:', followingResponse.error);
            }

            // Ne garder que les utilisateurs qui sont dans les DEUX listes (suivis mutuellement)
            const mutualFollows = followers.filter(follower =>
                following.some(followed => followed.id === follower.id)
            );
            console.log('👥 CollaborationVideoModal - Suivis mutuels trouvés:', mutualFollows.length, mutualFollows);

            const uniqueUsers = mutualFollows;
            console.log('👥 CollaborationVideoModal - Utilisateurs finaux (suivis mutuels):', uniqueUsers.length, uniqueUsers);

            // Exclure l'utilisateur actuel et l'auteur de la vidéo s'il est dans la liste
            const filteredUsers = uniqueUsers.filter(user =>
                user.id !== currentUserId && user.id !== videoAuthorId
            );

            console.log('👥 CollaborationVideoModal - Utilisateurs disponibles après filtrage:', filteredUsers.length, filteredUsers);
            console.log('👥 CollaborationVideoModal - Utilisateurs exclus: currentUserId=', currentUserId, 'videoAuthorId=', videoAuthorId);

            setAvailableUsers(filteredUsers);
            if (filteredUsers.length > 0) {
                setSelectedCollaboratorId(filteredUsers[0].id);
                console.log('✅ CollaborationVideoModal - Premier collaborateur sélectionné:', filteredUsers[0].id, filteredUsers[0]);
            } else {
                setSelectedCollaboratorId(null);
                console.log('⚠️ CollaborationVideoModal - Aucun utilisateur disponible');
            }

        } catch (err: any) {
            console.error("❌ CollaborationVideoModal - Erreur lors du chargement des utilisateurs:", {
                message: err.message,
                stack: err.stack,
                response: err.response?.data
            });
            Alert.alert("Erreur", "Impossible de charger les utilisateurs: " + err.message);
        } finally {
            setLoading(false);
        }
    }, [currentUserId, videoAuthorId]);

    useEffect(() => {
        if (visible) {
            fetchFollowersAndFollowing();
        }
    }, [visible, fetchFollowersAndFollowing]);

    const handleSendCollaborationRequest = async () => {
        if (!videoId || !currentUserId || !selectedCollaboratorId || isSending) return;

        setIsSending(true);
        try {
            console.log('📤 CollaborationVideoModal - Envoi demande collaboration vidéo:', {
                video_id: videoId,
                requester_id: currentUserId,
                requested_co_author_id: selectedCollaboratorId,
            });

            // Appel à l'API Express pour les demandes de collaboration vidéo
            const response = await apiClient.post('/collaborations/video-collaboration-requests', {
                video_id: videoId,
                requester_id: currentUserId,
                requested_co_author_id: selectedCollaboratorId,
            });

            console.log('📡 CollaborationVideoModal - Réponse API:', response);

            if (response?.data?.message === 'Demande de collaboration envoyée.') {
                Alert.alert("Succès", "Demande de collaboration envoyée !");
                onClose();
            } else if (response?.data?.message === 'Demande déjà envoyée.') {
                Alert.alert("Déjà envoyé", "Une demande de collaboration est déjà en attente ou acceptée.");
                onClose();
            } else {
                throw new Error(response?.data?.message || "Erreur inconnue lors de l'envoi de la demande.");
            }
        } catch (err: any) {
            console.error("❌ CollaborationVideoModal - Erreur lors de l'envoi de la demande:", err);
            Alert.alert("Erreur", "Impossible d'envoyer la demande: " + (err.response?.data?.message || err.message));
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
                        <Text style={styles.headerTitle}>Demander une collaboration vidéo</Text>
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
                                Sélectionnez un utilisateur parmi ceux que vous suivez mutuellement pour collaborer sur cette vidéo.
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
                                        Vous n'avez aucun utilisateur suivi mutuellement disponible pour collaborer sur cette vidéo.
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

export default CollaborationVideoModal;