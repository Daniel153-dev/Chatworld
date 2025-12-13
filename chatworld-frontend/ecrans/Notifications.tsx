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

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl,
    Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useIsFocused } from '@react-navigation/native';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient'; // Updated import
import * as Notifications from 'expo-notifications';
import { registerForPushNotificationsAsync } from '../services/notificationService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

const VERIFIED_BADGE = require('../assets/badge_bleu.png');

const DEFAULT_PROFILE_IMAGE = require('../assets/default.png');

interface UserProfile {
    id: string;
    nom: string;
    prenom: string;
    username: string;
    photo: string | null;
    badge_verified: boolean;
}

interface Notification {
    id: string;
    created_at: string;
    recipient_id: string;
    sender_id: string | null;
    type: 'follow' | 'like' | 'comment' | 'comment_reply' | 'mention' | 'collaboration' | 'vote' | 'message' | 'product_interest';
    is_read: boolean;
    content: string | null;
    related_entity_id: string | null;
    content_type?: 'video' | 'photo' | 'message' | null;
}

interface NotificationWithUser extends Notification {
    sender_profile?: UserProfile;
    sender_nom?: string;
    sender_prenom?: string;
    sender_username?: string;
    sender_photo?: string;
    sender_verified?: boolean;
}

type Props = NativeStackScreenProps<TypeNavigation, 'Notifications'>;

const EcranNotifications = ({ navigation }: Props) => {
    const { user } = useAuth(); // ✅ Utiliser le contexte d'authentification
    const currentUserId = user?.id || null; // ✅ Récupérer directement l'ID utilisateur
    const [notifications, setNotifications] = useState<NotificationWithUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

    const isFocused = useIsFocused();

    // Références pour les listeners de notifications push
    const notificationListener = useRef<Notifications.NotificationSubscription | null>(null);
    const responseListener = useRef<Notifications.NotificationSubscription | null>(null);

    // ✅ Enregistrer pour les notifications push quand l'utilisateur change
    useEffect(() => {
        if (currentUserId) {
            registerForPushNotificationsAsync(currentUserId);
        }
    }, [currentUserId]);

    const fetchNotifications = useCallback(async () => {
        if (!currentUserId) return;
        setLoading(true);
        setRefreshing(true);
        try {
            const response = await apiClient.getNotifications();

            if (response.error) {
                throw new Error(response.error);
            }

            console.log('📨 [NOTIFICATIONS.TSX] Raw API response:', response);
            
            // Les notifications sont dans response.data.data (à cause de la structure de formatPaginationResponse)
            const notificationsList = response.data?.data || [];
            console.log('📋 [NOTIFICATIONS.TSX] Extracted notifications:', notificationsList);
            
            setNotifications(notificationsList as NotificationWithUser[]);
            setHasUnreadNotifications(notificationsList.some((n: any) => !n.is_read));
        } catch (e: any) {
            console.error('Erreur lors du chargement des notifications:', e);
            Alert.alert("Erreur", "Impossible de charger les notifications.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [currentUserId]);

    // Effect pour configurer les listeners de notifications push
    useEffect(() => {
        if (!currentUserId) return;

        // Listener pour les notifications reçues quand l'app est en premier plan
        notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
            console.log('Notification push reçue:', notification);
            // Rafraîchir automatiquement la liste des notifications
            fetchNotifications();
        });

        // Listener pour les réponses aux notifications (tap sur la notification)
        responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
            console.log('Réponse notification push:', response);
            const { data } = response.notification.request.content;

            // Navigation automatique selon le type de notification
            if (data) {
                handlePushNotificationNavigation(data);
            }

            // Rafraîchir la liste des notifications
            fetchNotifications();
        });

        // Nettoyage des listeners
        return () => {
            notificationListener.current?.remove();
            responseListener.current?.remove();
        };
    }, [currentUserId]);

    useEffect(() => {
        if (currentUserId) {
            fetchNotifications();
        }
    }, [currentUserId, fetchNotifications]);

    // Marquer toutes les notifications comme lues quand l'écran devient visible
    useEffect(() => {
        if (isFocused && currentUserId && notifications.length > 0) {
            const unreadNotifications = notifications.filter(n => !n.is_read);
            if (unreadNotifications.length > 0) {
                // Marquer automatiquement toutes les notifications comme lues
                setTimeout(() => {
                    markAllNotificationsAsRead();
                }, 1000); // Délai de 1 seconde pour que l'utilisateur voit les notifications
            }
        }
    }, [isFocused, currentUserId, notifications]);

    const markNotificationAsRead = async (notificationId: string) => {
        try {
            const response = await apiClient.markNotificationAsRead(notificationId);
            if (response.error) {
                throw new Error(response.error);
            }
            setNotifications(prev =>
                prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
            );
            setHasUnreadNotifications(notifications.some(n => n.id !== notificationId && !n.is_read));
        } catch (e: any) {
            console.error('Erreur lors du marquage de la notification:', e);
        }
    };

    const markAllNotificationsAsRead = async () => {
        if (!currentUserId) return;
        try {
            // Mark all unread notifications as read via API
            const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
            await Promise.all(unreadIds.map(id => apiClient.markNotificationAsRead(id)));

            setNotifications(prev =>
                prev.map(n => ({ ...n, is_read: true }))
            );
            setHasUnreadNotifications(false);
        } catch (e: any) {
            console.error('Erreur lors du marquage de toutes les notifications:', e);
        }
    };

    // Fonction pour gérer la navigation depuis les notifications push
    const handlePushNotificationNavigation = async (data: any) => {
        try {
            if (data.type === 'comment' && data.contentId) {
                // Gérer navigation pour les commentaires
                const videoResponse = await apiClient.getUserVideos(data.userId || currentUserId);
                const videoData = videoResponse.data?.find((v: any) => v.id === data.contentId);

                if (videoData) {
                    navigation.navigate('EcranDetailVideoProfil', {
                        videos: [videoData],
                        initialVideoId: videoData.id,
                        userId: videoData.utilisateur_id,
                        highlightComment: data.commentText
                    });
                } else {
                    const photoResponse = await apiClient.getUserPhotos(data.userId || currentUserId);
                    const photoData = photoResponse.data?.find((p: any) => p.id === data.contentId);

                    if (photoData) {
                        navigation.navigate('EcranDetailPhoto', {
                            initialPhoto: photoData,
                            userId: photoData.utilisateur_id,
                            highlightComment: data.commentText
                        });
                    }
                }
            } else if (data.type === 'message' && data.senderId) {
                // Navigation vers la messagerie
                // Navigation vers l'écran de message (adapter selon votre structure de navigation)
                console.log('Navigation vers message avec senderId:', data.senderId);
            } else if (data.type === 'follow' && data.senderId) {
                // Navigation vers le profil
                navigation.navigate('AutreProfilUtilisateur', {
                    userId: data.senderId
                });
            }
        } catch (error) {
            console.error('Erreur navigation notification push:', error);
        }
    };

    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

        if (diffInHours < 1) {
            return 'À l\'instant';
        } else if (diffInHours < 24) {
            return `Il y a ${diffInHours}h`;
        } else {
            const diffInDays = Math.floor(diffInHours / 24);
            return `Il y a ${diffInDays}j`;
        }
    };

    const handleNotificationPress = async (notification: NotificationWithUser) => {
        console.log('🔍 [NOTIFICATION PRESS] Full notification object:', JSON.stringify(notification, null, 2));
        
        if (!notification.is_read) {
            await markNotificationAsRead(notification.id);
        }

        // Navigation vers le contenu selon le type de notification
        if ((notification.type === 'comment' || notification.type === 'comment_reply') && notification.related_entity_id) {
            try {
                // ✅ CORRECTION: Extraction d'aperçu pour les deux types de notifications
                let commentPreview = '';
                
                if (notification.type === 'comment') {
                    // Format: "A commenté votre photo: "contenu""
                    const commentMatch = notification.content?.match(/(photo|vidéo|video): "(.+?)"$/);
                    commentPreview = commentMatch ? commentMatch[2] : '';
                } else if (notification.type === 'comment_reply') {
                    // Format: "A répondu à votre commentaire: "contenu""
                    const replyMatch = notification.content?.match(/commentaire: "(.+?)"$/);
                    commentPreview = replyMatch ? replyMatch[1] : '';
                }
                
                console.log('🔍 [NOTIFICATION NAV] Navigating with:', {
                    type: notification.type,
                    related_entity_id: notification.related_entity_id,
                    commentPreview: commentPreview,
                    content: notification.content
                });
                
                // Récupérer directement la photo/vidéo par son ID pour obtenir le vrai propriétaire
                const entityId = notification.related_entity_id;
                
                // D'abord essayer de récupérer comme vidéo
                try {
                    const videoResponse = await apiClient.get(`/videos/${entityId}`);
                    console.log('🎥 [NOTIFICATION NAV] Video API response:', videoResponse);
                    
                    if (videoResponse.data && videoResponse.data.success && videoResponse.data.data) {
                        const videoData = videoResponse.data.data.video;
                        console.log('🎥 [NOTIFICATION NAV] Found video data:', videoData);
                        
                        // 🔥 CORRECTION: Assurer la structure correcte pour EcranDetailVideoProfil
                        const formattedVideoData = {
                            id: videoData.id,
                            url: videoData.url,
                            description: videoData.description,
                            thumbnailUrl: videoData.thumbnail_url || null,
                            utilisateur_id: videoData.utilisateur_id,
                            co_author_id: videoData.co_author_id || null,
                            comment_count: videoData.comment_count || 0,
                            view_count: (videoData.view_count || 0) + 1, // API incremente automatiquement
                            date_creation: videoData.date_creation,
                            auteur: {
                                id: videoData.utilisateur_id,
                                nom: videoData.nom || 'Unknown',
                                prenom: videoData.prenom || 'User',
                                username: videoData.username || 'user',
                                photo: videoData.user_photo || null,
                                badge_verified: videoData.badge_verified || false
                            },
                            coAuteur: videoData.co_author_id ? {
                                id: videoData.co_author_id,
                                nom: videoData.co_author_nom || 'Unknown',
                                prenom: videoData.co_author_prenom || 'User',
                                username: videoData.co_author_username || 'coauteur',
                                photo: videoData.co_author_photo || null,
                                badge_verified: videoData.co_author_badge_verified || false
                            } : null
                        };
                        
                        console.log('🎥 [NOTIFICATION NAV] Navigating to EcranDetailVideoProfil with formatted data:', formattedVideoData);
                        
                        navigation.navigate('EcranDetailVideoProfil', {
                            videos: [formattedVideoData],
                            initialVideoId: videoData.id,
                            userId: videoData.utilisateur_id,
                            highlightComment: commentPreview
                        });
                        return;
                    }
                } catch (videoError) {
                    console.log('🔍 [NOTIFICATION NAV] Not a video, trying photo...', videoError);
                }
                
                // Si ce n'est pas une vidéo, essayer comme photo
                try {
                    const photoResponse = await apiClient.get(`/photos/${entityId}`);
                    console.log('🔍 [NOTIFICATION NAV] Photo response structure:', photoResponse);
                    
                    // ✅ CORRECTION: Structure correcte Axios Response
                    let photoData = null;
                    
                    // Structure Axios: response.data contient la réponse du backend
                    if (photoResponse.data?.success && photoResponse.data?.data?.photo) {
                        photoData = photoResponse.data.data.photo;
                        console.log('📷 [NOTIFICATION NAV] Found photo via data.data.photo');
                    }
                    // Alternative: peut-être que c'est directement dans data
                    else if (photoResponse.data?.success && photoResponse.data?.photo) {
                        photoData = photoResponse.data.photo;
                        console.log('📷 [NOTIFICATION NAV] Found photo via data.photo');
                    }
                    
                    if (photoData) {
                        console.log('📷 [NOTIFICATION NAV] Photo data:', photoData);
                        navigation.navigate('EcranDetailPhoto', {
                            initialPhoto: photoData,
                            userId: photoData.utilisateur_id,
                            highlightComment: commentPreview
                        });
                        return;
                    } else {
                        console.log('❌ [NOTIFICATION NAV] No valid photo structure found');
                    }
                } catch (photoError) {
                    console.log('❌ [NOTIFICATION NAV] Photo error:', photoError);
                }
                
                // Si aucun contenu trouvé, afficher un message d'erreur
                Alert.alert('Erreur', 'Le contenu commenté n\'existe plus ou n\'est plus accessible.');
            } catch (error) {
                console.error('Erreur lors de la navigation vers le contenu:', error);
                Alert.alert('Erreur', 'Impossible d\'ouvrir le contenu.');
            }
        } else if ((notification.type === 'comment' || notification.type === 'comment_reply') && !notification.related_entity_id) {
            console.log('❌ [NOTIFICATION NAV] Missing related_entity_id:', {
                type: notification.type,
                related_entity_id: notification.related_entity_id,
                hasRelatedEntityId: 'related_entity_id' in notification
            });
            Alert.alert('Erreur', 'Notification incomplète - impossible de naviguer vers le contenu.');
        } else if (notification.type === 'message' && notification.sender_id) {
            try {
                // Navigation vers la messagerie
                // Navigation vers l'écran de message (adapter selon votre structure de navigation)  
                console.log('Navigation vers message avec sender_id:', notification.sender_id);
            } catch (error) {
                console.error('Erreur lors de la navigation vers le chat:', error);
                Alert.alert('Erreur', 'Impossible d\'ouvrir la conversation.');
            }
        } else if (notification.type === 'follow' && notification.sender_id) {
            try {
                // Navigation vers le profil de la personne qui suit
                navigation.navigate('AutreProfilUtilisateur', {
                    userId: notification.sender_id
                });
            } catch (error) {
                console.error('Erreur lors de la navigation vers le profil:', error);
                Alert.alert('Erreur', 'Impossible d\'ouvrir le profil.');
            }
        } else if (notification.type === 'product_interest' && notification.related_entity_id) {
            try {
                // Navigation vers InteressedUsersScreen pour voir les utilisateurs intéressés par le produit
                // D'abord récupérer les informations du produit pour obtenir le nom
                const productResponse = await apiClient.get(`/products/${notification.related_entity_id}`);
                if (productResponse.data && productResponse.data.success) {
                    const productData = productResponse.data.data.product || productResponse.data.data;
                    navigation.navigate('InteressedUsersScreen', {
                        productId: notification.related_entity_id,
                        productName: productData.nom || 'Produit'
                    });
                } else {
                    Alert.alert('Erreur', 'Impossible de charger les informations du produit.');
                }
            } catch (error) {
                console.error('Erreur lors de la navigation vers les utilisateurs intéressés:', error);
                Alert.alert('Erreur', 'Impossible d\'ouvrir la liste des utilisateurs intéressés.');
            }
        }
    };
    
    const handleProfilePress = (userId: string | undefined) => {
        if (userId) {
            navigation.navigate('AutreProfilUtilisateur', { userId: userId });
        }
    };

    const renderNotificationItem = ({ item }: { item: NotificationWithUser }) => {
        const isFollow = item.type === 'follow';
        const isVote = item.type === 'vote';
        const isComment = item.type === 'comment' || item.type === 'comment_reply';
        const isMessage = item.type === 'message';
        const isLike = item.type === 'like';
        const isProductInterest = item.type === 'product_interest';
        // Les données du sender viennent directement de l'API JOIN avec utilisateurs
        console.log('🔍 [NOTIFICATION ITEM] Processing notification:', {
            id: item.id,
            type: item.type,
            content: item.content,
            related_entity_id: item.related_entity_id,
            sender_nom: (item as any).sender_nom,
            sender_prenom: (item as any).sender_prenom,
            sender_username: (item as any).sender_username,
            sender_photo: (item as any).sender_photo
        });
        
        const senderNom = (item as any).sender_nom;
        const senderPrenom = (item as any).sender_prenom;
        const senderUsername = (item as any).sender_username;
        const senderPhoto = (item as any).sender_photo;
        
        const displayName = senderNom ? `${senderPrenom} ${senderNom}` : senderUsername || 'Utilisateur inconnu';
        
        // 🔍 Logique de photo de profil - même logique que StoryScreen.tsx
        let finalPhotoUrl = senderPhoto &&
                           typeof senderPhoto === 'string' &&
                           senderPhoto.trim() !== '' &&
                           senderPhoto !== 'default_photo_url'
            ? senderPhoto
            : null;

        // Si c'est un nom de fichier (pas encore une URL complète), construire l'URL Wasabi
        if (finalPhotoUrl && !finalPhotoUrl.startsWith('http')) {
            finalPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${finalPhotoUrl}`;
        }

        // Décider de la source d'image finale
        const imageSource = finalPhotoUrl ? { uri: finalPhotoUrl } : DEFAULT_PROFILE_IMAGE;

        const isProfileNavigable = isFollow || isVote || isComment || isMessage || isLike || isProductInterest;

        // Déterminer l'icône et le texte selon le type
        const getNotificationContent = () => {
            switch(item.type) {
                case 'follow':
                    return {
                        icon: 'person-add',
                        iconColor: Colors.accent,
                        text: 'a commencé à vous suivre',
                        showButton: true
                    };
                case 'like':
                    return {
                        icon: 'heart',
                        iconColor: '#ff3040',
                        text: 'a aimé votre publication',
                        showButton: false
                    };
                case 'comment':
                    // Extraire l'aperçu du commentaire du contenu
                    // Format: "A commenté votre photo: "commentaire"" ou "A commenté votre vidéo: "commentaire""
                    console.log('🔍 [DEBUG] Contenu notification:', item.content);
                    // Améliorer la regex pour capturer différents formats
                    const commentMatch = item.content?.match(/(photo|vidéo|video): "(.+?)"$/);
                    const commentPreview = commentMatch ? commentMatch[2] : '';
                    const contentType = commentMatch ? commentMatch[1] : '';
                    console.log('🔍 [DEBUG] Comment match:', commentMatch);
                    console.log('🔍 [DEBUG] Content type:', contentType);
                    console.log('🔍 [DEBUG] Comment preview:', commentPreview);
                    const truncatedComment = commentPreview && commentPreview.length > 50 ? 
                        commentPreview.substring(0, 50) + '...' : commentPreview;
                    console.log('🔍 [DEBUG] Truncated comment:', truncatedComment);
                    
                    // Déterminer le texte selon le type de contenu
                    let actionText = 'a commenté';
                    if (contentType === 'photo') {
                        actionText = 'a commenté votre photo';
                    } else if (contentType === 'vidéo' || contentType === 'video') {
                        actionText = 'a commenté votre vidéo';
                    }
                    
                    return {
                        icon: 'chatbubble',
                        iconColor: Colors.accent,
                        text: actionText,
                        commentPreview: truncatedComment,
                        showButton: false
                    };
                case 'vote':
                    return {
                        icon: 'trophy',
                        iconColor: '#ffd700',
                        text: 'a voté pour vous !',
                        showButton: false
                    };
                case 'message':
                    return {
                        icon: 'mail',
                        iconColor: Colors.accent,
                        text: 'vous a envoyé un message',
                        showButton: false
                    };
                case 'product_interest':
                    return {
                        icon: 'basket',
                        iconColor: Colors.success,
                        text: 's\'intéresse à votre produit',
                        showButton: false
                    };
                default:
                    return {
                        icon: 'notifications',
                        iconColor: Colors.secondaryText,
                        text: item.content || 'notification',
                        showButton: false
                    };
            }
        };

        const notificationContent = getNotificationContent();

        return (
            <TouchableOpacity
                style={[
                    styles.notificationItem,
                    !item.is_read && styles.unreadNotification
                ]}
                onPress={() => handleNotificationPress(item)}
                activeOpacity={0.7}
            >
                {/* Photo de profil */}
                <View style={styles.profileSection}>
                    <TouchableOpacity
                        onPress={() => item.sender_id && handleProfilePress(item.sender_id)}
                        activeOpacity={0.7}
                    >
                        <Image source={imageSource} style={styles.profileImage} />
                    </TouchableOpacity>
                </View>

                {/* Contenu principal */}
                <View style={styles.contentContainer}>
                    <View style={styles.textContainer}>
                        {/* 🔥 CORRECTION: Seul le nom d'utilisateur va vers le profil */}
                        <Text style={[
                            styles.notificationText,
                            !item.is_read && styles.unreadText
                        ]}>
                            <TouchableOpacity 
                                onPress={() => item.sender_id && handleProfilePress(item.sender_id)}
                                activeOpacity={0.7}
                                style={{flexDirection: 'row', alignItems: 'center'}}
                            >
                                <Text style={styles.usernameText}>
                                    {displayName}
                                </Text>
                                {item.sender_verified && (
                                    <Image 
                                        source={VERIFIED_BADGE}
                                        style={styles.verifiedBadge}
                                    />
                                )}
                            </TouchableOpacity>
                            <Text style={styles.actionText}> {notificationContent.text}</Text>
                        </Text>

                        {/* Aperçu du commentaire style Instagram - Plus besoin de TouchableOpacity séparé */}
                        {notificationContent.commentPreview && (
                            <Text style={styles.commentPreviewText} numberOfLines={2}>
                                "{notificationContent.commentPreview}"
                            </Text>
                        )}

                        <Text style={styles.timeText}>
                            {formatTimeAgo(item.created_at)}
                        </Text>
                    </View>

                    {/* Bouton Follow pour les nouveaux abonnés */}
                    {isFollow && (
                        <TouchableOpacity style={styles.followButton}>
                            <Text style={styles.followButtonText}>Suivre</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Indicateur non lu */}
                {!item.is_read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
        );
    };

    const renderEmptyState = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off" size={64} color={Colors.secondaryText} />
            <Text style={styles.emptyTitle}>Aucune notification</Text>
            <Text style={styles.emptySubtitle}>
                Vous serez notifié ici des nouvelles interactions
            </Text>
        </View>
    );

    const renderHeader = () => (
        <View style={styles.header}>
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
            >
                <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Notifications</Text>

            {hasUnreadNotifications && (
                <TouchableOpacity
                    style={styles.markAllButton}
                    onPress={markAllNotificationsAsRead}
                >
                    <Text style={styles.markAllText}>Tout marquer</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    if (loading && notifications.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>Chargement des notifications...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {renderHeader()}
            <FlatList
                data={notifications}
                renderItem={renderNotificationItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={notifications.length === 0 ? styles.emptyContentContainer : undefined}
                ListEmptyComponent={renderEmptyState}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={fetchNotifications}
                        tintColor={Colors.accent}
                    />
                }
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        backgroundColor: Colors.secondaryBackground,
        paddingTop: 50,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
        textAlign: 'center',
        marginRight: 40,
    },
    markAllButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: Colors.accent,
        borderRadius: 16,
    },
    markAllText: {
        color: Colors.primaryText,
        fontSize: 12,
        fontWeight: '600',
    },
    notificationItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        backgroundColor: Colors.cardBackground,
    },
    unreadNotification: {
        backgroundColor: Colors.inputBackground,
    },
    profileImageContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    profileImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    contentContainer: {
        flex: 1,
    },
    notificationText: {
        fontSize: 15,
        color: Colors.secondaryText,
        lineHeight: 22,
    },
    unreadText: {
        color: Colors.primaryText,
        fontWeight: '500',
    },
    usernameText: {
        fontWeight: 'bold',
        color: Colors.accent,
        fontSize: 16,
        lineHeight: 22,
    },
    verifiedBadge: {
        width: 18,
        height: 18,
        marginLeft: 5,
        resizeMode: 'contain',
        top: 2,
    },
    timeText: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginTop: 5,
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.accent,
        marginLeft: 10,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 14,
        color: Colors.secondaryText,
    },
    emptyContentContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    emptyContainer: {
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.primaryText,
        marginTop: 16,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.secondaryText,
        textAlign: 'center',
        lineHeight: 20,
    },
    commentPreview: {
        marginTop: 8,
        padding: 12,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: Colors.accent,
    },
    commentText: {
        fontSize: 14,
        color: Colors.primaryText,
        fontStyle: 'italic',
        lineHeight: 18,
    },
    // Nouveaux styles Instagram-style
    profileSection: {
        marginRight: 12,
    },
    unreadProfileContainer: {
        borderWidth: 3,
        borderColor: Colors.accent,
    },
    notificationTypeIcon: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.primaryBackground,
    },
    textContainer: {
        flex: 1,
    },
    actionText: {
        color: Colors.secondaryText,
        fontWeight: 'normal',
    },
    commentPreviewText: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginTop: 4,
        fontStyle: 'italic',
    },
    followButton: {
        backgroundColor: Colors.accent,
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 6,
        alignSelf: 'center',
    },
    followButtonText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
    },
});

export default EcranNotifications;