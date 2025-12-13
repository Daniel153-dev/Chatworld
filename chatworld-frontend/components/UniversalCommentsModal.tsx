import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    FlatList,
    TextInput,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Image,
    Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import 'moment/locale/fr';
import apiClient from '../src/apiClient';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import styles from './UniversalCommentsModal.styles';

moment.locale('fr');

const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');
const COMMENTS_IMAGE = require('../assets/commentaires.png');

interface Comment {
    id: string;
    contenu: string;
    date_creation: string;
    utilisateur_id: string;
    video_id?: string;
    photo_id?: string;
    creator_id?: string;
    parent_id?: string; // Pour les réponses aux commentaires
    // Données utilisateur jointes
    nom?: string;
    prenom?: string;
    photo?: string;
    badge_verified?: boolean;
    // Pour l'affichage des réponses
    replies?: Comment[];
    level?: number; // Niveau d'indentation pour l'affichage Instagram-style
}

interface UniversalCommentsModalProps {
    visible: boolean;
    onClose: () => void;
    itemId: string | null;
    itemType: 'photo' | 'video';
    itemAuthorId?: string;
    onCommentAdded?: (itemId: string, itemType: 'photo' | 'video') => void;
    onCommentDeleted?: (itemId: string, itemType: 'photo' | 'video') => void;
    navigation?: any;
    highlightComment?: string;
}

const UniversalCommentsModal: React.FC<UniversalCommentsModalProps> = ({
    visible,
    onClose,
    itemId,
    itemType,
    itemAuthorId,
    onCommentAdded,
    onCommentDeleted,
    navigation,
    highlightComment
}) => {
    const { user } = useAuth();
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
    const [refreshKey, setRefreshKey] = useState(0); // Pour forcer le re-rendu
    const commentsListRef = React.useRef<FlatList>(null);

    const handleNavigateToProfile = useCallback((userId: string) => {
        console.log('🔄 handleNavigateToProfile called with:', { userId, navigationExists: !!navigation });
        if (navigation && userId) {
            console.log('✅ Navigating to profile for userId:', userId);
            navigation.navigate('AutreProfilUtilisateur', { userId });
        } else {
            console.log('❌ Navigation failed - navigation:', !!navigation, 'userId:', userId);
        }
    }, [navigation]);

    // Fonction pour organiser les commentaires dans une liste plate (style Instagram)
    const organizeComments = useCallback((commentsList: Comment[]) => {
        if (!commentsList || commentsList.length === 0) return [];
        
        const flatComments: Comment[] = [];

        // Fonction récursive pour ajouter les commentaires et leurs réponses
        const addCommentsRecursively = (comments: Comment[], level: number = 0) => {
            // Trier les commentaires par date de création (plus récents en premier pour les principaux, chronologique pour les réponses)
            const sortedComments = [...comments].sort((a, b) => {
                if (level === 0) {
                    // Commentaires principaux: plus récents en premier
                    return new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime();
                } else {
                    // Réponses: chronologique (plus anciens en premier)
                    return new Date(a.date_creation).getTime() - new Date(b.date_creation).getTime();
                }
            });

            sortedComments.forEach(comment => {
                const commentWithLevel = { ...comment, level };
                flatComments.push(commentWithLevel);

                // Trouver et ajouter les réponses directement après ce commentaire
                const replies = commentsList.filter(c => c.parent_id === comment.id);
                if (replies.length > 0) {
                    addCommentsRecursively(replies, level + 1);
                }
            });
        };

        // Commencer avec les commentaires racine (sans parent_id)
        const rootComments = commentsList.filter(c => !c.parent_id);
        addCommentsRecursively(rootComments, 0);

        console.log('📊 Organized comments:', flatComments.length, 'total comments');
        return flatComments;
    }, []);    const handleReplyToComment = useCallback((comment: Comment) => {
        console.log('🔗 Replying to comment:', {
            id: comment.id,
            parent_id: comment.parent_id,
            isReply: !!comment.parent_id,
            author: `${comment.prenom} ${comment.nom}`
        });
        
        setReplyingTo(comment);
        // Mentionner l'utilisateur à qui on répond
        setNewComment(`@${comment.prenom} `);
    }, []);

    const cancelReply = useCallback(() => {
        setReplyingTo(null);
        setNewComment('');
    }, []);

    const fetchComments = useCallback(async () => {
        if (!itemId || !visible) return;

        console.log('🔍 Fetching comments for:', { itemId, itemType });
        console.log('🌐 Current API Base URL:', apiClient.getCurrentBaseURL());
        
        setLoading(true);
        try {
            console.log('📡 About to call API...');
            
            // Essayer avec un retry automatique en cas d'échec
            let response;
            let attempts = 0;
            const maxAttempts = 2;
            
            while (attempts < maxAttempts) {
                attempts++;
                console.log(`📡 Tentative ${attempts}/${maxAttempts} pour récupérer les commentaires`);
                
                response = itemType === 'photo'
                    ? await apiClient.getPhotoComments(itemId)
                    : await apiClient.getVideoComments(itemId);
                
                if (!response.error) {
                    break; // Succès, sortir de la boucle
                }
                
                if (attempts < maxAttempts) {
                    console.log(`⚠️ Tentative ${attempts} échouée, retry dans 1s...`);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
            
            console.log('📡 API call completed');
            console.log('📝 Comments response:', response);
            
            if (!response || response.error) {
                throw new Error(response?.error || 'Erreur inconnue lors de la récupération des commentaires');
            }

            // Gérer la structure imbriquée de l'API: response.data.data
            const commentsData = response.data?.data || response.data || [];
            console.log('📊 Number of comments received:', commentsData.length);

            // Debug pour voir la structure exacte des commentaires
            console.log('🔍 [COMMENT API DEBUG] Premier commentaire reçu:', commentsData[0]);
            console.log('🔍 [COMMENT API DEBUG] Structure photo du premier commentaire:', {
                photo: commentsData[0]?.photo,
                user_photo: commentsData[0]?.user_photo,
                nom: commentsData[0]?.nom,
                prenom: commentsData[0]?.prenom,
                utilisateur_id: commentsData[0]?.utilisateur_id
            });
            
            // Log pour débugger la hiérarchie
            const mainComments = commentsData.filter((c: Comment) => !c.parent_id);
            const replies = commentsData.filter((c: Comment) => c.parent_id);
            console.log('💬 Main comments:', mainComments.length, 'Replies:', replies.length);
            
            if (replies.length > 0) {
                console.log('📋 Reply structure:');
                replies.forEach((reply: Comment) => {
                    console.log(`  Reply ${reply.id} -> Parent ${reply.parent_id}`);
                });
            }
            
            console.log('💾 Setting comments state with:', commentsData.length, 'comments');
            setComments(commentsData);
        } catch (error: any) {
            console.error('❌ Erreur lors du chargement des commentaires:', error);
            
            // Améliorer la gestion d'erreurs avec plus de détails
            let errorMessage = 'Impossible de charger les commentaires.';
            
            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
            } else if (error.message) {
                errorMessage = error.message;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }
            
            console.error('💥 Détail de l\'erreur de chargement:', {
                errorMessage,
                fullError: error,
                responseData: error.response?.data,
                status: error.response?.status,
                itemId,
                itemType
            });
            
            // Solution temporaire : au lieu de faire planter l'interface, 
            // on continue avec une liste vide et on informe l'utilisateur
            if (error.response?.status === 500) {
                console.log('🔄 Erreur serveur 500 détectée, fallback vers liste vide');
                setComments([]); // Liste vide pour éviter le crash
                Alert.alert(
                    'Commentaires temporairement indisponibles', 
                    'Le serveur rencontre un problème temporaire. Les commentaires seront disponibles sous peu.'
                );
            } else {
                Alert.alert('Erreur de chargement des commentaires', `Erreur: ${errorMessage}`);
            }
        } finally {
            setLoading(false);
        }
    }, [itemId, itemType]);

    const handleSubmitComment = useCallback(async () => {
        if (!newComment.trim() || !itemId || !user) return;

        const isReply = replyingTo !== null;
        console.log('💬 Submitting comment:', { 
            itemId, 
            itemType, 
            comment: newComment.trim(),
            isReply,
            parentId: replyingTo?.id 
        });
        setSubmitting(true);
        try {
            // Essayer avec un retry automatique en cas d'échec
            let response;
            let attempts = 0;
            const maxAttempts = 2;
            
            while (attempts < maxAttempts) {
                attempts++;
                console.log(`📡 Tentative ${attempts}/${maxAttempts} pour ajouter le commentaire`);
                
                response = itemType === 'photo'
                    ? await apiClient.addPhotoComment(itemId, newComment.trim(), replyingTo?.id)
                    : await apiClient.addVideoComment(itemId, newComment.trim(), replyingTo?.id);

                if (!response.error) {
                    break; // Succès, sortir de la boucle
                }
                
                if (attempts < maxAttempts) {
                    console.log(`⚠️ Tentative ${attempts} échouée, retry dans 1s...`);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            console.log('✅ Comment submission response:', response);
            console.log('🔍 Response structure:', JSON.stringify(response, null, 2));

            if (!response || response.error) {
                throw new Error(response?.error || 'Erreur inconnue lors de l\'ajout du commentaire');
            }

            // Gérer la structure imbriquée de la réponse API
            const commentData = response.data?.data?.comment || response.data?.comment || response.data;
            console.log('📝 Extracted comment data:', JSON.stringify(commentData, null, 2));

            // Construire le nouveau commentaire avec les données de l'API + données utilisateur
            const newCommentData: Comment = {
                // Utiliser les données de l'API si disponibles, sinon fallback
                id: commentData.id || `temp_${Date.now()}`,
                contenu: commentData.contenu || newComment.trim(),
                date_creation: commentData.date_creation || new Date().toISOString(),
                utilisateur_id: commentData.utilisateur_id || user.id,
                [itemType === 'photo' ? 'photo_id' : 'video_id']: commentData.photo_id || commentData.video_id || itemId,
                creator_id: commentData.creator_id || user.id,
                parent_id: commentData.parent_id || replyingTo?.id || null,
                // Données utilisateur jointes
                nom: user.nom,
                prenom: user.prenom,
                photo: (user as any).photo,
                badge_verified: (user as any).badge_verified,
                replies: []
            };

            console.log('🏗️ Built comment data:', JSON.stringify(newCommentData, null, 2));

            setComments(prev => {
                const prevArray = Array.isArray(prev) ? prev : [];
                console.log('🔄 Current comments before adding:', prevArray.length);
                console.log('📋 Current comments list:', prevArray.map(c => ({ id: c.id, parent_id: c.parent_id, contenu: c.contenu?.substring(0, 20) })));
                
                let newArray;
                
                // Si c'est une réponse, l'ajouter dans l'ordre chronologique
                if (newCommentData.parent_id) {
                    console.log('➕ Adding REPLY with parent_id:', newCommentData.parent_id);
                    // Pour une réponse, l'ajouter à la fin pour respecter l'ordre chronologique
                    newArray = [...prevArray, newCommentData];
                    console.log('💬 Reply added to local state. Previous:', prevArray.length, 'New total:', newArray.length);
                } else {
                    console.log('➕ Adding MAIN COMMENT (no parent_id)');
                    // Pour un commentaire principal, l'ajouter au début
                    newArray = [newCommentData, ...prevArray];
                    console.log('💬 Main comment added to local state. Previous:', prevArray.length, 'New total:', newArray.length);
                }
                
                // Forcer la re-organisation immédiatement
                console.log('🔄 Forcing immediate re-organization of comments');
                const organized = organizeComments(newArray);
                console.log('📊 Immediate organization result:', organized.length, 'comments');
                
                return newArray;
            });
            setNewComment('');
            setReplyingTo(null); // Réinitialiser l'état de réponse
            
            // Forcer le re-rendu de la FlatList
            setTimeout(() => {
                setRefreshKey(prev => prev + 1);
                console.log('🔄 Forcing FlatList re-render');
            }, 100);

            // Notifier le parent
            console.log('🔔 Calling onCommentAdded for itemId:', itemId, 'itemType:', itemType);
            onCommentAdded?.(itemId, itemType);

            // Créer une notification pour l'auteur (si ce n'est pas soi-même)
            if (itemAuthorId && itemAuthorId !== user.id) {
                await createCommentNotification(itemId, itemType, itemAuthorId, newComment.trim());
            }

        } catch (error: any) {
            console.error('Erreur lors de l\'ajout du commentaire:', error);
            
            // Améliorer la gestion d'erreurs avec plus de détails
            let errorMessage = 'Impossible d\'ajouter le commentaire.';
            
            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.data?.error) {
                errorMessage = error.response.data.error;
            } else if (error.message) {
                errorMessage = error.message;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }
            
            console.error('💥 Détail de l\'erreur:', {
                errorMessage,
                fullError: error,
                responseData: error.response?.data,
                status: error.response?.status
            });
            
            Alert.alert('Erreur lors de l\'ajout du commentaire', `Erreur: ${errorMessage}`);
        } finally {
            setSubmitting(false);
        }
    }, [newComment, itemId, itemType, user, itemAuthorId, onCommentAdded]);

    const createCommentNotification = useCallback(async (
        itemId: string,
        itemType: 'photo' | 'video',
        authorId: string,
        commentContent: string
    ) => {
        try {
            await apiClient.createNotification({
                utilisateur_id: authorId,
                type: `${itemType}_comment`,
                contenu: `${user?.prenom} ${user?.nom} a commenté votre ${itemType === 'photo' ? 'photo' : 'vidéo'}: "${commentContent.substring(0, 50)}${commentContent.length > 50 ? '...' : ''}"`,
                data: {
                    commenterId: user?.id,
                    commenterName: `${user?.prenom} ${user?.nom}`,
                    commenterPhoto: (user as any)?.photo,
                    itemId: itemId,
                    itemType: itemType,
                    commentContent: commentContent
                }
            });
        } catch (error) {
            console.error('Erreur lors de la création de la notification:', error);
        }
    }, [user]);

    const handleDeleteComment = useCallback(async (commentId: string, commentUserId: string) => {
        if (!user || (user.id !== commentUserId)) return;

        try {
            const response = await apiClient.deleteComment(commentId);
            if (response.error) {
                throw new Error(response.error);
            }

            setComments(prev => (Array.isArray(prev) ? prev : []).filter(c => c.id !== commentId));
            onCommentDeleted?.(itemId!, itemType);

        } catch (error: any) {
            console.error('Erreur lors de la suppression:', error);
            Alert.alert('Erreur', 'Impossible de supprimer le commentaire.');
        }
    }, [user, itemId, itemType, onCommentDeleted]);

    const renderComment = useCallback(({ item }: { item: Comment }) => {
        const isReply = (item.level || 0) > 0;
        const marginLeft = (item.level || 0) * 20; // 20px d'indentation par niveau

        // Vérifier si ce commentaire doit être mis en évidence
        const isHighlighted = highlightComment && item.contenu.includes(highlightComment);

        // Debug pour voir la structure exacte des données
        console.log('🔍 [COMMENT DEBUG] Item reçu:', {
            id: item.id,
            photo: item.photo,
            user_photo: (item as any).user_photo,
            nom: item.nom,
            prenom: item.prenom,
            utilisateur_id: item.utilisateur_id
        });

        // 🔧 CORRECTION: L'API utilise 'user_photo', pas 'photo'
        const photoField = (item as any).user_photo || item.photo;

        // Logique de photo de profil - même logique que StoryScreen.tsx
        let commentPhotoUrl = photoField &&
                             typeof photoField === 'string' &&
                             photoField.trim() !== '' &&
                             photoField !== 'default_photo_url'
            ? photoField
            : null;

        console.log('🔍 [COMMENT DEBUG] commentPhotoUrl après vérification:', commentPhotoUrl);

        if (commentPhotoUrl && !commentPhotoUrl.startsWith('http')) {
            commentPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${commentPhotoUrl}`;
            console.log('🔍 [COMMENT DEBUG] URL Wasabi construite:', commentPhotoUrl);
        }

        const commentImageSource = commentPhotoUrl ? { uri: commentPhotoUrl } : DEFAULT_PROFILE_PHOTO;
        console.log('🔍 [COMMENT DEBUG] Source d\'image finale:', commentImageSource === DEFAULT_PROFILE_PHOTO ? 'IMAGE_PAR_DEFAUT' : commentImageSource);

        return (
            <View style={[
                styles.commentItem,
                { marginLeft },
                isReply && styles.replyItem,
                isHighlighted && styles.highlightedComment // Style spécial pour le commentaire mis en évidence
            ]}>
                <TouchableOpacity onPress={() => handleNavigateToProfile(item.utilisateur_id)}>
                    <Image
                        source={commentImageSource}
                        style={isReply ? styles.replyUserPhoto : styles.commentUserPhoto}
                    />
                </TouchableOpacity>
                <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                        <View style={styles.commentUserInfo}>
                            <TouchableOpacity onPress={() => handleNavigateToProfile(item.utilisateur_id)}>
                                <Text style={isReply ? styles.replyUsername : styles.commentUsername}>
                                    {item.prenom} {item.nom}
                                </Text>
                            </TouchableOpacity>
                            {item.badge_verified && (
                                <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                            )}
                        </View>
                        <View style={styles.commentActions}>
                            <Text style={isReply ? styles.replyDate : styles.commentDate}>
                                {moment(item.date_creation).fromNow()}
                            </Text>
                            {user?.id === item.utilisateur_id && (
                                <TouchableOpacity
                                    onPress={() => handleDeleteComment(item.id, item.utilisateur_id)}
                                    style={styles.deleteButton}
                                >
                                    <Ionicons name="trash-outline" size={16} color="#ff4444" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                    <Text style={styles.commentText}>{item.contenu}</Text>
                    
                    {/* 🔥 CORRECTION: Bouton Répondre pour TOUS les commentaires (style Instagram) */}
                    <TouchableOpacity 
                        style={styles.replyButton}
                        onPress={() => handleReplyToComment(item)}
                    >
                        <Text style={styles.replyText}>Répondre</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }, [user, handleDeleteComment, handleNavigateToProfile, handleReplyToComment]);

    useEffect(() => {
        console.log('🔄 useEffect triggered - visible:', visible, 'itemId:', itemId);
        if (visible && itemId) {
            console.log('✅ Conditions met, calling fetchComments');
            fetchComments();
        } else {
            console.log('❌ Conditions not met, clearing comments');
            setComments([]);
            setNewComment('');
        }
    }, [visible, itemId, fetchComments]);

    // useEffect pour faire défiler jusqu'au commentaire mis en évidence
    useEffect(() => {
        if (highlightComment && comments.length > 0 && commentsListRef.current) {
            setTimeout(() => {
                const highlightedIndex = comments.findIndex(comment => 
                    comment.contenu.includes(highlightComment)
                );
                if (highlightedIndex !== -1) {
                    commentsListRef.current?.scrollToIndex({
                        index: highlightedIndex,
                        animated: true,
                        viewPosition: 0.5 // Centrer le commentaire à l'écran
                    });
                }
            }, 500); // Délai pour s'assurer que la liste est rendue
        }
    }, [highlightComment, comments]);

    console.log('🏗️ UniversalCommentsModal render - visible:', visible, 'itemId:', itemId, 'itemType:', itemType);
    
    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalContainer}
            >
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.headerSimple}>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={28} color="#fff" />
                        </TouchableOpacity>
                    </View>

                    {/* Section image seulement */}
                    <View style={styles.imageSection}>
                        <Image
                            source={COMMENTS_IMAGE}
                            style={styles.centerImage}
                            resizeMode="contain"
                            onLoad={() => console.log('✅ Image commentaires chargée avec succès')}
                            onError={(error) => console.error('❌ Erreur chargement image commentaires:', error)}
                        />
                    </View>

                    {/* Comments List Container */}
                    <View style={styles.commentsContainer}>
                        {loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color="#bb33ff" />
                                <Text style={styles.loadingText}>Chargement des commentaires...</Text>
                            </View>
                        ) : (
                            <>
                                {console.log('📋 Rendering FlatList with comments:', comments?.length, 'comments')}
                                <FlatList
                                    ref={commentsListRef}
                                    key={refreshKey} // Force re-render when refreshKey changes
                                    data={organizeComments(comments)}
                                    renderItem={renderComment}
                                    keyExtractor={(item) => `${item.id}-${refreshKey}`}
                                style={styles.commentsList}
                                showsVerticalScrollIndicator={false}
                                ListEmptyComponent={
                                    <View style={styles.emptyContainer}>
                                        <Text style={styles.emptyText}>
                                            Aucun commentaire pour le moment
                                        </Text>
                                        <Text style={styles.emptySubText}>
                                            Soyez le premier à commenter !
                                        </Text>
                                    </View>
                                }
                                />
                            </>
                        )}
                    </View>

                    {/* Comment Input */}
                    <View style={styles.inputContainer}>
                        {/* Indicateur de réponse */}
                        {replyingTo && (
                            <View style={styles.replyingToContainer}>
                                <Text style={styles.replyingToText}>
                                    Réponse à {replyingTo.prenom} {replyingTo.nom}
                                </Text>
                                <TouchableOpacity onPress={cancelReply} style={styles.cancelReplyButton}>
                                    <Ionicons name="close" size={16} color="#bb33ff" />
                                </TouchableOpacity>
                            </View>
                        )}
                        
                        <View style={styles.inputRow}>
                            {(() => {
                                // Logique de photo de profil pour l'utilisateur actuel - même logique que StoryScreen.tsx
                                let userPhotoUrl = (user as any)?.photo &&
                                                  typeof (user as any)?.photo === 'string' &&
                                                  (user as any)?.photo.trim() !== '' &&
                                                  (user as any)?.photo !== 'default_photo_url'
                                    ? (user as any)?.photo
                                    : null;

                                if (userPhotoUrl && !userPhotoUrl.startsWith('http')) {
                                    userPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${userPhotoUrl}`;
                                }

                                const userImageSource = userPhotoUrl ? { uri: userPhotoUrl } : DEFAULT_PROFILE_PHOTO;

                                return (
                                    <Image
                                        source={userImageSource}
                                        style={styles.userPhoto}
                                    />
                                );
                            })()}
                            <TextInput
                                style={styles.textInput}
                                placeholder={replyingTo ? `Répondre à ${replyingTo.prenom}...` : "Écrivez votre commentaire..."}
                                placeholderTextColor="#999"
                                value={newComment}
                                onChangeText={setNewComment}
                                multiline={true}
                                maxLength={500}
                            />
                            <TouchableOpacity
                                onPress={handleSubmitComment}
                                disabled={!newComment.trim() || submitting}
                                style={[
                                    styles.sendButton,
                                (!newComment.trim() || submitting) && styles.sendButtonDisabled
                            ]}
                        >
                            {submitting ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Ionicons name="send" size={20} color="#fff" />
                            )}
                        </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default UniversalCommentsModal;