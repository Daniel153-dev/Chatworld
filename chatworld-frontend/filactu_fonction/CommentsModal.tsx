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

interface CommentsModalProps {
    visible: boolean;
    itemId: string | null;
    itemType: 'video' | 'photo';
    currentUserId: string | null;
    itemAuthorId: string | null;
    onClose: () => void;
    onCommentAdded: (itemId: string) => void;
    onCommentDeleted: (itemId: string) => void;
}

const CommentsModal = memo(({
    visible,
    itemId,
    itemType,
    currentUserId,
    itemAuthorId,
    onClose,
    onCommentAdded,
    onCommentDeleted
}: CommentsModalProps) => {
    const navigation = useNavigation<NativeStackNavigationProp<TypeNavigation>>();
    const [comments, setComments] = useState<Comment[]>([]);
    const [loadingInitialComments, setLoadingInitialComments] = useState(true);
    const [loadingMoreComments, setLoadingMoreComments] = useState(false);
    const [newCommentText, setNewCommentText] = useState('');
    const [hasMoreComments, setHasMoreComments] = useState(true);
    const [isPostingComment, setIsPostingComment] = useState(false);

    const flatListRef = useRef<FlatList<Comment>>(null);

    const fetchComments = useCallback(async (isInitialLoad: boolean = true) => {
        if (!itemId) return;
        if (loadingMoreComments && !isInitialLoad) return;

        if (isInitialLoad) {
            setLoadingInitialComments(true);
            setComments([]);
        } else {
            setLoadingMoreComments(true);
        }

        const offset = isInitialLoad ? 0 : comments.length;
        const limit = isInitialLoad ? 20 : 10;
        const endpoint = itemType === 'video' ? `/commentaires/video/${itemId}` : `/commentaires/photo/${itemId}`;

        try {
            const response = await apiClient.api.get(endpoint, {
                params: { offset, limit }
            });

            if (response.status !== 200 || !response.data) {
                throw new Error(response.data?.message || 'Erreur lors de la récupération des commentaires.');
            }

            const fetchedComments = response.data.comments.filter((comment: any) => comment.utilisateur !== null) as Comment[];
            const hasMore = response.data.hasMore;

            if (isInitialLoad) {
                setComments(fetchedComments);
            } else {
                setComments(prevComments => [...prevComments, ...fetchedComments]);
            }
            setHasMoreComments(hasMore);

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
    }, [itemId, itemType, loadingMoreComments, comments.length]);

    const handlePostComment = useCallback(async () => {
        if (!newCommentText.trim() || !itemId || !currentUserId || isPostingComment) return;

        setIsPostingComment(true);

        try {
            const payload = {
                contenu: newCommentText.trim(),
                utilisateur_id: currentUserId,
                [`${itemType}_id`]: itemId,
            };

            const response = await apiClient.api.post('/commentaires', payload);

            if (response.status !== 201 || !response.data) {
                throw new Error(response.data?.message || 'Erreur lors de l\'ajout du commentaire.');
            }

            const newComment = response.data;
            setComments(prevComments => [newComment as Comment, ...prevComments]);
            onCommentAdded(itemId);
            setNewCommentText('');

            if (itemAuthorId) {
                try {
                    await createCommentNotification({
                        senderId: currentUserId,
                        recipientId: itemAuthorId,
                        contentId: itemId,
                        contentType: itemType,
                        commentText: newComment.contenu,
                        senderName: newComment.utilisateur?.prenom && newComment.utilisateur?.nom
                            ? `${newComment.utilisateur.prenom} ${newComment.utilisateur.nom}`
                            : newComment.utilisateur?.username || 'Utilisateur inconnu'
                    });
                } catch (notificationError) {
                    console.error('Erreur lors de la création de la notification:', notificationError);
                }
            }
        } catch (err: any) {
            console.error('Erreur lors de l\'ajout du commentaire:', err);
            Alert.alert('Erreur', `Impossible d'envoyer le commentaire : ${err.message}`);
        } finally {
            setIsPostingComment(false);
        }
    }, [newCommentText, itemId, itemType, currentUserId, itemAuthorId, onCommentAdded, isPostingComment]);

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
                            if (itemId) onCommentDeleted(itemId);
                        } catch (error: any) {
                            console.error('Erreur lors de la suppression:', error.message);
                            Alert.alert('Erreur', 'Impossible de supprimer le commentaire.');
                        }
                    },
                    style: 'destructive'
                }
            ]
        );
    }, [itemId, onCommentDeleted]);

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
        const canDelete = currentUserId === item.utilisateur?.id || currentUserId === itemAuthorId;

        return (
            <View style={styles.commentContainer}>
                <TouchableOpacity
                    onPress={() => isUserAvailable && handleProfilePress(item.utilisateur.id)}
                    disabled={!isUserAvailable}
                >
                    <Image source={profilePhotoSource} style={styles.commentAvatar} />
                </TouchableOpacity>
                <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                        <TouchableOpacity
                            onPress={() => isUserAvailable && handleProfilePress(item.utilisateur.id)}
                            disabled={!isUserAvailable}
                            style={styles.commentAuthorContainer}
                        >
                            <Text style={styles.commentAuthor}>{displayName}</Text>
                            {item.utilisateur?.badge_verified && (
                                <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                            )}
                        </TouchableOpacity>
                        <Text style={styles.commentDate}>
                            {new Date(item.date_creation).toLocaleDateString()}
                        </Text>
                    </View>
                    <Text style={styles.commentText}>{item.contenu}</Text>
                </View>
                {canDelete && (
                    <TouchableOpacity onPress={() => handleDeleteComment(item.id)} style={styles.deleteButton}>
                        <Ionicons name="trash-outline" size={18} color="#ff0000" />
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    const keyExtractor = (item: Comment) => item.id;

    return (
        <Modal visible={visible} animationType="slide" transparent={true}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalContainer}
            >
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Commentaires</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color="#000" />
                        </TouchableOpacity>
                    </View>

                    {loadingInitialComments ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color="#0095F6" />
                            <Text style={styles.loadingText}>Chargement des commentaires...</Text>
                        </View>
                    ) : (
                        <>
                            <FlatList
                                ref={flatListRef}
                                data={comments}
                                renderItem={renderComment}
                                keyExtractor={keyExtractor}
                                contentContainerStyle={styles.commentsList}
                                showsVerticalScrollIndicator={false}
                                onEndReached={() => {
                                    if (hasMoreComments && !loadingMoreComments) {
                                        fetchComments(false);
                                    }
                                }}
                                onEndReachedThreshold={0.1}
                                ListEmptyComponent={
                                    <Text style={styles.noCommentsText}>
                                        Aucun commentaire pour le moment. Soyez le premier à commenter !
                                    </Text>
                                }
                                ListFooterComponent={
                                    loadingMoreComments ? (
                                        <ActivityIndicator size="small" color="#0095F6" style={styles.loadingMore} />
                                    ) : null
                                }
                            />
                            <View style={styles.inputContainer}>
                                <TextInput
                                    style={styles.commentInput}
                                    placeholder="Ajouter un commentaire..."
                                    placeholderTextColor="#666"
                                    value={newCommentText}
                                    onChangeText={setNewCommentText}
                                    multiline
                                    maxLength={500}
                                />
                                <TouchableOpacity
                                    onPress={handlePostComment}
                                    disabled={!newCommentText.trim() || isPostingComment}
                                    style={[
                                        styles.sendButton,
                                        (!newCommentText.trim() || isPostingComment) && styles.sendButtonDisabled
                                    ]}
                                >
                                    {isPostingComment ? (
                                        <ActivityIndicator size="small" color="#0095F6" />
                                    ) : (
                                        <Ionicons name="send" size={20} color={newCommentText.trim() ? "#0095F6" : "#999"} />
                                    )}
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
});

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: screenHeight * 0.8,
        paddingBottom: Platform.OS === 'ios' ? 20 : 0,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
    closeButton: {
        padding: 5,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: '#666',
        fontSize: 14,
    },
    commentsList: {
        paddingHorizontal: 15,
        paddingVertical: 10,
    },
    commentContainer: {
        flexDirection: 'row',
        marginBottom: 15,
        alignItems: 'flex-start',
    },
    commentAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        marginRight: 10,
    },
    commentContent: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        borderRadius: 10,
        padding: 10,
    },
    commentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
    },
    commentAuthorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    commentAuthor: {
        fontWeight: '600',
        fontSize: 14,
        color: '#000',
    },
    verifiedBadge: {
        width: 16,
        height: 16,
        marginLeft: 5,
    },
    commentDate: {
        fontSize: 12,
        color: '#666',
    },
    commentText: {
        fontSize: 14,
        color: '#333',
        lineHeight: 18,
    },
    deleteButton: {
        padding: 5,
        marginLeft: 5,
    },
    noCommentsText: {
        textAlign: 'center',
        color: '#666',
        fontSize: 14,
        marginTop: 50,
        paddingHorizontal: 20,
    },
    loadingMore: {
        marginVertical: 10,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        backgroundColor: '#fff',
    },
    commentInput: {
        flex: 1,
        minHeight: 40,
        maxHeight: 100,
        backgroundColor: '#f0f0f0',
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        fontSize: 14,
        color: '#000',
    },
    sendButton: {
        marginLeft: 10,
        padding: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        opacity: 0.5,
    },
});

export default CommentsModal;