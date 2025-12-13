import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator,
    Modal, TextInput, KeyboardAvoidingView, Image, Dimensions, Platform, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express
import { createCommentNotification } from '../services/notificationService';

// Importation des images locales
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

interface Comment {
    id: string;
    contenu: string;
    date_creation: string;
    utilisateur: {
        id: string;
        username: string | null;
        photo: string | null;
        nom: string | null;
        prenom: string | null;
        badge_verified: boolean;
    };
}

interface VideoCommentsModalProps {
    visible: boolean;
    videoId: string | null;
    currentUserId: string | null;
    videoAuthorId: string | null;
    onClose: () => void;
    onCommentAdded: (videoId: string) => void;
    onCommentDeleted: (videoId: string) => void;
}

const VideoCommentsModal = memo(({ visible, videoId, currentUserId, videoAuthorId, onClose, onCommentAdded, onCommentDeleted }: VideoCommentsModalProps) => {
    const navigation = useNavigation<NativeStackNavigationProp<TypeNavigation>>();
    const [comments, setComments] = useState<Comment[]>([]);
    const [loadingInitialComments, setLoadingInitialComments] = useState(true);
    const [loadingMoreComments, setLoadingMoreComments] = useState(false);
    const [newCommentText, setNewCommentText] = useState('');
    const [hasMoreComments, setHasMoreComments] = useState(true);
    const [isPostingComment, setIsPostingComment] = useState(false);

    const flatListRef = useRef<FlatList<Comment>>(null);

    const fetchComments = useCallback(async (isInitialLoad: boolean = true) => {
        if (!videoId || (loadingMoreComments && !isInitialLoad)) return;

        if (isInitialLoad) {
            setLoadingInitialComments(true);
            setComments([]);
        } else {
            setLoadingMoreComments(true);
        }

        const offset = isInitialLoad ? 0 : comments.length;
        const limit = isInitialLoad ? 20 : 10;

        try {
            const response = await apiClient.api.get(`/commentaires/video/${videoId}`, {
                params: {
                    limit: limit,
                    offset: offset
                }
            });

            if (response.status !== 200 || !response.data) {
                throw new Error(response.data?.message || 'Erreur lors de la récupération des commentaires.');
            }

            const fetchedComments = response.data.filter((comment: any) => comment.utilisateur !== null) as Comment[];

            if (isInitialLoad) {
                setComments(fetchedComments);
            } else {
                setComments(prevComments => [...prevComments, ...fetchedComments]);
            }
            setHasMoreComments(fetchedComments.length === limit);

        } catch (err: any) {
            console.error('Erreur:', err.message);
            Alert.alert('Erreur', 'Impossible de charger les commentaires.');
        } finally {
            if (isInitialLoad) {
                setLoadingInitialComments(false);
            } else {
                setLoadingMoreComments(false);
            }
        }
    }, [videoId, loadingMoreComments, comments.length]);

    const handlePostComment = useCallback(async () => {
        if (!newCommentText.trim() || !videoId || !currentUserId || isPostingComment) return;

        setIsPostingComment(true);
        try {
            const payload = {
                contenu: newCommentText.trim(),
                video_id: videoId,
                utilisateur_id: currentUserId,
            };

            const response = await apiClient.api.post('/commentaires', payload);

            if (response.status !== 201 || !response.data) {
                throw new Error(response.data?.message || 'Erreur lors de l’ajout du commentaire.');
            }

            const newComment = response.data as Comment;
            
            setComments(prevComments => [newComment, ...prevComments]);
            onCommentAdded(videoId);
            setNewCommentText('');

            // Créer une notification pour l'auteur de la vidéo
            if (videoAuthorId) {
                try {
                    console.log('DEBUG: VideoCommentsModal creating notification with commentText:', newCommentText);
                    await createCommentNotification({
                        senderId: currentUserId,
                        recipientId: videoAuthorId,
                        contentId: videoId,
                        contentType: 'video',
                        commentText: newCommentText.trim(),
                        senderName: newComment.utilisateur?.prenom && newComment.utilisateur?.nom
                            ? `${newComment.utilisateur.prenom} ${newComment.utilisateur.nom}`
                            : newComment.utilisateur?.username || 'Utilisateur inconnu'
                    });
                } catch (notificationError) {
                    console.error('Erreur lors de la création de la notification:', notificationError);
                }
            }
        } catch (err: any) {
            Alert.alert('Erreur', `Impossible d’envoyer le commentaire : ${err.message}`);
        } finally {
            setIsPostingComment(false);
        }
    }, [newCommentText, videoId, currentUserId, videoAuthorId, onCommentAdded, isPostingComment]);

    const handleDeleteComment = useCallback(async (commentId: string) => {
        Alert.alert(
            "Confirmer la suppression",
            "Êtes-vous sûr de vouloir supprimer ce commentaire ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer",
                    onPress: async () => {
                        try {
                            const response = await apiClient.api.delete(`/commentaires/${commentId}`);
                            
                            if (response.status !== 200) {
                                throw new Error(response.data?.message || 'Impossible de supprimer le commentaire.');
                            }

                            setComments(prevComments => prevComments.filter(c => c.id !== commentId));
                            if (videoId) onCommentDeleted(videoId);
                        } catch (error: any) {
                            console.error('Erreur lors de la suppression:', error.message);
                            Alert.alert('Erreur', 'Impossible de supprimer le commentaire.');
                        }
                    },
                    style: 'destructive'
                }
            ]
        );
    }, [videoId, onCommentDeleted]);

    const handleProfilePress = useCallback((userId: string) => {
        onClose();
        navigation.navigate('AutreProfilUtilisateur', { userId });
    }, [navigation, onClose]);

    useEffect(() => {
        if (visible) {
            fetchComments();
        }
    }, [visible, fetchComments]);

    const renderComment = ({ item }: { item: Comment }) => {
        const displayName = item.utilisateur?.prenom && item.utilisateur?.nom
            ? `${item.utilisateur.prenom} ${item.utilisateur.nom}`
            : item.utilisateur?.username || 'Utilisateur inconnu';
        
        const profilePhotoSource = item.utilisateur?.photo 
            ? { uri: item.utilisateur.photo } 
            : DEFAULT_PROFILE_PHOTO;
        
        const isUserAvailable = item.utilisateur?.id !== undefined;

        const canDelete = item.utilisateur?.id === currentUserId || videoAuthorId === currentUserId;

        return (
            <View style={commentStyles.commentContainer}>
                <TouchableOpacity
                    onPress={() => isUserAvailable && handleProfilePress(item.utilisateur.id)}
                    disabled={!isUserAvailable}
                >
                    <Image
                        source={profilePhotoSource}
                        style={commentStyles.profileImage}
                    />
                </TouchableOpacity>

                <View style={commentStyles.commentContent}>
                    <TouchableOpacity
                        onPress={() => isUserAvailable && handleProfilePress(item.utilisateur.id)}
                        disabled={!isUserAvailable}
                        style={commentStyles.nameContainer}
                    >
                        <Text style={commentStyles.usernameText}>{displayName}</Text>
                        {item.utilisateur?.badge_verified && (
                            <Image
                                source={VERIFIED_BADGE}
                                style={commentStyles.verifiedBadgeImage}
                            />
                        )}
                    </TouchableOpacity>
                    <Text style={commentStyles.commentText}>{item.contenu}</Text>
                </View>

                {canDelete && (
                    <TouchableOpacity onPress={() => handleDeleteComment(item.id)} style={commentStyles.deleteButton}>
                        <Ionicons name="trash-outline" size={18} color="#cc0000" />
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={commentStyles.modalOverlay}>
                <View style={commentStyles.modalContent}>
                    <View style={commentStyles.header}>
                        <Text style={commentStyles.headerTitle}>Commentaires</Text>
                        <TouchableOpacity onPress={onClose} style={commentStyles.closeButton}>
                            <Ionicons name="close" size={24} color="#ccc" />
                        </TouchableOpacity>
                    </View>

                    {loadingInitialComments ? (
                        <View style={commentStyles.loadingContainer}>
                            <ActivityIndicator size="large" color="#fff" />
                        </View>
                    ) : (
                        <FlatList
                            ref={flatListRef}
                            data={comments}
                            renderItem={renderComment}
                            keyExtractor={(item) => item.id}
                            contentContainerStyle={commentStyles.commentsList}
                            ListEmptyComponent={() => (
                                <View style={commentStyles.emptyComments}>
                                    <Text style={commentStyles.emptyText}>Soyez le premier à commenter !</Text>
                                </View>
                            )}
                            onEndReached={() => {
                                if (hasMoreComments && !loadingMoreComments) {
                                    fetchComments(false);
                                }
                            }}
                            onEndReachedThreshold={0.5}
                            ListFooterComponent={() => loadingMoreComments ? <ActivityIndicator size="small" color="#fff" style={{ marginVertical: 10 }} /> : null}
                            inverted={false}
                        />
                    )}

                    <KeyboardAvoidingView
                        behavior={Platform.OS === "ios" ? "padding" : "height"}
                        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
                        style={commentStyles.inputContainer}
                    >
                        <TextInput
                            style={commentStyles.input}
                            placeholder="Ajouter un commentaire..."
                            placeholderTextColor="#ccc"
                            value={newCommentText}
                            onChangeText={setNewCommentText}
                            multiline={true}
                            scrollEnabled={true}
                            editable={!isPostingComment}
                        />
                        <TouchableOpacity onPress={handlePostComment} style={[commentStyles.sendButton, (isPostingComment || !newCommentText.trim()) && commentStyles.sendButtonDisabled]} disabled={isPostingComment || !newCommentText.trim()}>
                            {isPostingComment ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Ionicons name="send" size={24} color="#fff" />
                            )}
                        </TouchableOpacity>
                    </KeyboardAvoidingView>
                </View>
            </View>
        </Modal>
    );
});

const commentStyles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#1a001a',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: Dimensions.get('window').height * 0.7,
        padding: 15,
        flexDirection: 'column',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#330033',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    closeButton: {
        padding: 5,
    },
    commentsList: {
        paddingVertical: 10,
        flexGrow: 1,
    },
    commentContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        position: 'relative',
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#bb33ff',
    },
    commentContent: {
        flex: 1,
        backgroundColor: '#330033',
        borderRadius: 15,
        padding: 10,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    usernameText: {
        fontWeight: 'bold',
        color: '#e0b3ff',
        marginBottom: 2,
    },
    verifiedBadgeImage: {
        width: 14,
        height: 14,
        marginLeft: 5,
        resizeMode: 'contain',
    },
    commentText: {
        color: '#fff',
    },
    deleteButton: {
        position: 'absolute',
        right: 0,
        top: 0,
        padding: 5,
        zIndex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyComments: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        color: '#ccc',
        textAlign: 'center',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#330033',
        paddingTop: 10,
        marginTop: 'auto',
    },
    input: {
        flex: 1,
        backgroundColor: '#4d004d',
        borderRadius: 20,
        color: '#fff',
        paddingHorizontal: 15,
        paddingVertical: 10,
        marginRight: 10,
        maxHeight: 120,
    },
    sendButton: {
        backgroundColor: '#bb33ff',
        borderRadius: 20,
        padding: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: '#7F52B4',
        opacity: 0.5,
    },
});

export default VideoCommentsModal;