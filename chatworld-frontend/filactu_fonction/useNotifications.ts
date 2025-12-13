// hooks/useNotifications.ts

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { useIsFocused } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express
import { TypeNavigation } from '../App';

export interface Notification {
    id: string;
    recipient_id: string;
    sender_id: string;
    type: 'follow' | 'like' | 'comment' | 'mention' | 'collaboration' | 'vote' | 'message';
    content: string;
    is_read: boolean;
    created_at: string;
    related_entity_id: string | null;
    content_type?: 'video' | 'photo' | 'message' | null;
}

type FeedNavigationProp = StackNavigationProp<TypeNavigation, 'FilActu'>;

// Configuration des notifications
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

async function registerForPushNotificationsAsync(userId: string) {
    console.log("🚀 Démarrage de l'enregistrement des notifications push pour l'utilisateur:", userId);
    let token;

    // Note: Les notifications push peuvent fonctionner sur les émulateurs avec Expo
    if (!Device.isDevice) {
        console.log('📱 Émulateur détecté - tentative d\'enregistrement des notifications push');
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'ChatWorld Notifications',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
        console.log('📱 Canal de notification Android configuré');
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    console.log('🔐 Statut des permissions actuel:', existingStatus);

    if (existingStatus !== 'granted') {
        console.log('📋 Demande de permissions de notification...');
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
        console.log('🔐 Nouveau statut des permissions:', status);
    }

    if (finalStatus !== 'granted') {
        Alert.alert('Permissions requises', 'Les notifications push sont nécessaires pour recevoir les alertes en temps réel.');
        console.log('❌ Permissions de notification refusées');
        return;
    }

    try {
        // Obtenir le token avec le projectId
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        console.log('🆔 Project ID:', projectId);

        token = (await Notifications.getExpoPushTokenAsync({
            projectId: projectId
        })).data;

        console.log("✅ Token Expo généré:", token);
    } catch (error) {
        console.error('❌ Erreur lors de la génération du token:', error);
        Alert.alert('Erreur', 'Impossible de générer le token de notification.');
        return;
    }

    try {
        const response = await apiClient.post('/push-notifications/register', {
            pushToken: token,
        });

        if (response.status !== 200 && response.status !== 201) {
            throw new Error(response.data?.message || "Erreur lors de l'enregistrement du push token.");
        } else {
            console.log("✅ Token push Expo enregistré avec succès !");
            console.log("📱 Token:", token);
        }
    } catch (err: any) {
        console.error("❌ Erreur inattendue lors de l'enregistrement du push token :", err.message);
        console.error("📊 Détails de l'erreur:", err.response?.data || err);
    }

    return token;
}

export const useNotifications = (currentUserId: string | null) => {
    const isFocused = useIsFocused();
    const navigation = useNavigation<FeedNavigationProp>();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    const notificationListener = useRef<any>(null);
    const responseListener = useRef<any>(null);

    const fetchNotifications = useCallback(async () => {
        if (!currentUserId) {
            setNotifications([]);
            return;
        }
        setLoading(true);
        try {
            console.log('🔄 [FRONTEND] Fetching notifications for user:', currentUserId);
            const response = await apiClient.get('/notifications');

            console.log('📨 [FRONTEND] Notifications API response:', {
                status: response.status,
                data: response.data
            });

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur de chargement des notifications.');
            }

            const fetchedNotifications = response.data?.data || [];
            console.log('📋 [FRONTEND] Raw response data structure:', response.data);
            console.log('📋 [FRONTEND] Extracted notifications array:', fetchedNotifications);
            console.log('📋 [FRONTEND] Processed notifications:', {
                count: fetchedNotifications.length,
                notifications: fetchedNotifications,
                sampleNotification: fetchedNotifications[0] || 'No notifications'
            });

            setNotifications(fetchedNotifications);
            const unreadNotifs = fetchedNotifications.filter((notif: any) => !notif.is_read);
            const unreadCountValue = unreadNotifs.length;
            setUnreadCount(unreadCountValue);
            setHasUnreadNotifications(unreadCountValue > 0);

            console.log('📊 [FRONTEND] Notification state updated:', {
                totalCount: fetchedNotifications.length,
                unreadCount: unreadCountValue,
                hasUnread: unreadCountValue > 0
            });
        } catch (error: any) {
            console.error('Erreur lors du chargement des notifications:', error.message);
            Alert.alert('Erreur', 'Impossible de charger les notifications.');
            setNotifications([]);
        } finally {
            setLoading(false);
        }
    }, [currentUserId]);

    const markNotificationAsRead = useCallback(async (notificationId: string) => {
        try {
            const response = await apiClient.put(`/notifications/${notificationId}/read`);
            
            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur lors du marquage comme lu.');
            }

            setNotifications(prev =>
                prev.map(notif =>
                    notif.id === notificationId ? { ...notif, is_read: true } : notif
                )
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error: any) {
            console.error('Erreur lors du marquage comme lu:', error.message);
        }
    }, []);

    const markAllNotificationsAsRead = useCallback(async () => {
        try {
            const response = await apiClient.put('/notifications/read-all');

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur lors du marquage de toutes les notifications.');
            }

            setNotifications(prev => prev.map(notif => ({ ...notif, is_read: true })));
            setUnreadCount(0);
            setHasUnreadNotifications(false);
        } catch (error: any) {
            console.error('Erreur lors du marquage de toutes les notifications:', error.message);
        }
    }, [currentUserId]);

    const handleNotificationNavigation = useCallback((notificationData: any) => {
        console.log('🧭 Navigation depuis notification:', notificationData);

        try {
            switch (notificationData.type) {
                case 'follow':
                    // Naviguer vers le profil de l'utilisateur
                    if (notificationData.senderId) {
                        navigation.navigate('Profile', { userId: notificationData.senderId });
                    }
                    break;
                case 'like':
                case 'comment':
                    // Naviguer vers la publication
                    if (notificationData.relatedEntityId) {
                        navigation.navigate('PostDetails', { postId: notificationData.relatedEntityId });
                    }
                    break;
                case 'message':
                    // Naviguer vers la conversation
                    if (notificationData.senderId) {
                        navigation.navigate('Chat', { userId: notificationData.senderId });
                    }
                    break;
                case 'collaboration_request':
                case 'collaboration_accepted':
                case 'collaboration_rejected':
                    // Naviguer vers les collaborations
                    navigation.navigate('Collaborations');
                    break;
                default:
                    // Par défaut, aller aux notifications
                    navigation.navigate('Notifications');
                    break;
            }
        } catch (error) {
            console.error('Erreur navigation notification:', error);
            navigation.navigate('Notifications');
        }
    }, [navigation]);

    const sendTestPushNotification = useCallback(async () => {
        if (!currentUserId) {
            Alert.alert('Erreur', 'Vous devez être connecté pour tester les notifications');
            return;
        }

        try {
            console.log('🧪 Envoi notification de test...');
            const response = await apiClient.post('/push-notifications/test');

            if (response.status === 200) {
                console.log('✅ Test notification envoyée avec succès');
                Alert.alert('Test envoyé', 'Notification de test envoyée ! Vérifiez votre appareil.');
            } else {
                throw new Error(response.data?.message || 'Erreur envoi test');
            }
        } catch (error: any) {
            console.error('❌ Erreur test notification:', error);
            Alert.alert('Erreur', error.response?.data?.message || 'Impossible d\'envoyer la notification de test');
        }
    }, [currentUserId]);

    const handleNotificationsPress = useCallback(async () => {
        navigation.navigate('Notifications');
        if (currentUserId) {
            try {
                const response = await apiClient.put('/notifications/read-all');
                if (response.status !== 200) {
                    console.error("Erreur lors de la mise à jour des notifications:", response.data?.message);
                }
            } catch (error: any) {
                console.error("Erreur lors de la mise à jour des notifications:", error.message);
            }
        }
        setUnreadCount(0);
        setHasUnreadNotifications(false);
    }, [navigation, currentUserId]);

    useEffect(() => {
        if (currentUserId) {
            registerForPushNotificationsAsync(currentUserId);
        }

        notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
            console.log('📱 Notification push reçue :', {
                title: notification.request.content.title,
                body: notification.request.content.body,
                data: notification.request.content.data
            });

            // Rafraîchir les notifications quand on en reçoit une nouvelle
            fetchNotifications();
        });

        responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
            console.log('👆 Utilisateur a cliqué sur la notification :', {
                title: response.notification.request.content.title,
                data: response.notification.request.content.data
            });

            // Naviguer selon le type de notification
            const notificationData = response.notification.request.content.data as any;
            if (notificationData?.type) {
                handleNotificationNavigation(notificationData);
            }
        });

        return () => {
            notificationListener.current?.remove();
            responseListener.current?.remove();
        };
    }, [currentUserId]);

    useEffect(() => {
        async function getInitialNotification() {
            const response = await Notifications.getLastNotificationResponseAsync();
            if (response) {
                console.log('Notification initiale reçue :', JSON.stringify(response, null, 2));
                const { title, body } = response.notification.request.content;
                Alert.alert(title || "Notification", body || "Nouveau message !");
            }
        }
        getInitialNotification();
    }, []);

    useEffect(() => {
        let isSubscribed = true;
        const fetchUnreadNotifications = async () => {
            if (!currentUserId) return;
            
            try {
                const response = await apiClient.get('/notifications/unread-count');
                if (response.status === 200 && isSubscribed) {
                    const count = response.data?.data?.unread_count || 0;
                    setUnreadCount(count);
                    setHasUnreadNotifications(count > 0);
                }
            } catch (error: any) {
                console.error("Erreur de vérification des notifications non lues:", error.message || "Une erreur inconnue est survenue.");
            }
        };

        const setupRealtimeListener = () => {
            

            return () => {}; // Fonction de nettoyage par défaut
        };

        if (currentUserId && isFocused) {
            fetchNotifications();
            fetchUnreadNotifications();
            const cleanup = setupRealtimeListener();
            return () => {
                isSubscribed = false;
                cleanup();
            };
        }
    }, [currentUserId, isFocused, fetchNotifications]);

    return {
        notifications,
        hasUnreadNotifications,
        unreadCount,
        loading,
        fetchNotifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        handleNotificationsPress,
        sendTestPushNotification, // 🧪 Fonction pour tester les notifications push
    };
};