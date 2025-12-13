import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, Alert, AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import apiClient from '../src/apiClient';
import { TypeNavigation } from '../App';

export interface NotificationItem {
  id: string;
  recipient_id: string;
  sender_id: string;
  type: string;
  content: string;
  is_read: boolean;
  created_at: string;
  related_entity_id: string | null;
  sender?: {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified?: boolean;
  };
}

type NavigationProp = StackNavigationProp<TypeNavigation>;

export const useNotifications = (currentUserId: string | null) => {
  const navigation = useNavigation<NavigationProp>();
  const isFocused = useIsFocused();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const notificationListener = useRef<Notifications.NotificationSubscription | null>(null);
  const responseListener = useRef<Notifications.NotificationSubscription | null>(null);
  const appStateListener = useRef<any>(null);

  const fetchNotifications = useCallback(async () => {
    if (!currentUserId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.get(`/notifications/${currentUserId}`);
      if (response.status === 200) {
        setNotifications(response.data as NotificationItem[]);
      }

      const countResponse = await apiClient.get(`/notifications/unread-count/${currentUserId}`);
      if (countResponse.status === 200) {
        setUnreadCount(countResponse.data.count || 0);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const response = await apiClient.put(`/notifications/${notificationId}/read`);

      if (response.status === 200) {
        setNotifications(prev =>
          prev.map(notif =>
            notif.id === notificationId ? { ...notif, is_read: true } : notif
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!currentUserId) return;

    try {
      const response = await apiClient.put(`/notifications/read-all/${currentUserId}`);

      if (response.status === 200) {
        setNotifications(prev =>
          prev.map(notif => ({ ...notif, is_read: true }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Erreur lors du marquage de toutes les notifications:', error);
    }
  }, [currentUserId]);

  const handleNotificationPress = useCallback((notification: NotificationItem) => {
    markAsRead(notification.id);

    switch (notification.type) {
      case 'message':
        if (notification.related_entity_id) {
          navigation.navigate('EcranMessages', {
            conversationId: notification.related_entity_id,
            otherUserId: notification.sender_id
          });
        }
        break;

      case 'comment':
        if (notification.related_entity_id) {
          // Le related_entity_id contient maintenant "video:id" ou "photo:id"
          const [contentType, contentId] = notification.related_entity_id.split(':');

          if (contentType === 'video') {
            navigation.navigate('DetailVideo', {
              videoId: contentId,
              showComments: true
            });
          } else if (contentType === 'photo') {
            // Pour les photos, nous devrons récupérer les détails depuis la base
            navigation.navigate('EcranDetailPhoto', {
              photoId: contentId
            });
          }
        }
        break;

      case 'like':
        if (notification.related_entity_id) {
          // Navigation vers le fil d'actualité
          navigation.navigate('MainTabs', {
            screen: 'FilActu'
          });
        }
        break;

      case 'follow':
      case 'vote':
        navigation.navigate('AutreProfilUtilisateur', {
          userId: notification.sender_id
        });
        break;

      default:
        navigation.navigate('Notifications');
        break;
    }
  }, [navigation, markAsRead]);

  const setupNotificationListeners = useCallback(() => {
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification reçue:', notification);

      if (AppState.currentState === 'active') {
        const { title, body } = notification.request.content;
        Alert.alert(
          title || 'Nouvelle notification',
          body || 'Vous avez reçu une nouvelle notification',
          [
            { text: 'Ignorer', style: 'cancel' },
            {
              text: 'Voir',
              onPress: () => navigation.navigate('Notifications')
            }
          ]
        );
      }

      fetchNotifications();
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Réponse notification:', response);

      const data = response.notification.request.content.data;

      if (data?.type && data?.senderId) {
        switch (data.type) {
          case 'message':
            if (data.conversationId) {
              navigation.navigate('EcranMessages', {
                conversationId: data.conversationId,
                otherUserId: data.senderId
              });
            }
            break;

          case 'comment':
          case 'like':
            navigation.navigate('MainTabs', {
              screen: 'FilActu'
            });
            break;

          case 'follow':
          case 'vote':
            navigation.navigate('AutreProfilUtilisateur', {
              userId: data.senderId
            });
            break;

          default:
            navigation.navigate('Notifications');
            break;
        }
      } else {
        navigation.navigate('Notifications');
      }
    });
  }, [navigation, fetchNotifications]);

  const setupRealtimeListener = useCallback(() => {
    if (!currentUserId) return;

    // Configuration WebSocket ou autre méthode de temps réel avec Express
    console.log('Configuration du listener en temps réel pour Express/PostgreSQL');

    // TODO: Implémenter la logique de temps réel avec WebSocket/Socket.io

  }, [currentUserId, fetchNotifications]);

  const handleAppStateChange = useCallback((nextAppState: string) => {
    if (nextAppState === 'active' && currentUserId) {
      fetchNotifications();
    }
  }, [currentUserId, fetchNotifications]);

  useEffect(() => {
    if (currentUserId && !isInitialized) {
      console.log('Initialisation des notifications pour:', currentUserId);

      // TODO: Ajouter l'initialisation pour l'enregistrement des push tokens si nécessaire

      setIsInitialized(true);
    }
  }, [currentUserId, isInitialized]);

  useEffect(() => {
    if (currentUserId && isFocused) {
      fetchNotifications();
      setupNotificationListeners();
      setupRealtimeListener();

      appStateListener.current = AppState.addEventListener('change', handleAppStateChange);

      return () => {
        notificationListener.current?.remove();
        responseListener.current?.remove();
        appStateListener.current?.remove();

        // Nettoyage des listeners temps réel
      };
    }
  }, [
    currentUserId,
    isFocused,
    fetchNotifications,
    setupNotificationListeners,
    setupRealtimeListener,
    handleAppStateChange
  ]);

  useEffect(() => {
    const checkInitialNotification = async () => {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (response) {
        console.log('Notification initiale détectée:', response);

        const data = response.notification.request.content.data;
        if (data?.type && data?.senderId) {
          handleNotificationPress(data as any);
        }
      }
    };

    checkInitialNotification();
  }, [handleNotificationPress]);

  return {
    notifications,
    unreadCount,
    loading,
    hasUnreadNotifications: unreadCount > 0,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    handleNotificationPress,
    refreshNotifications: fetchNotifications,
  };
};