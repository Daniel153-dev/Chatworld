import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NotificationItem as NotificationItemType } from '../hooks/useNotifications';

// Images par défaut
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

interface NotificationItemProps {
  notification: NotificationItemType;
  onPress: (notification: NotificationItemType) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onPress,
}) => {
  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return '?';
    const first = firstName?.charAt(0).toUpperCase() || '';
    const last = lastName?.charAt(0).toUpperCase() || '';
    return `${first}${last}`.slice(0, 2);
  };

  const getAvatarBackgroundColor = (name?: string) => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    if (!name) return colors[0];
    const charCode = name.charCodeAt(0);
    return colors[charCode % colors.length];
  };
  const getNotificationIcon = () => {
    switch (notification.type) {
      case 'message':
        return 'chatbubble-outline';
      case 'comment':
        return 'chatbox-outline';
      case 'like':
        return 'heart-outline';
      case 'follow':
        return 'person-add-outline';
      default:
        return 'notifications-outline';
    }
  };

  const getNotificationColor = () => {
    switch (notification.type) {
      case 'message':
        return '#007AFF';
      case 'comment':
        return '#34C759';
      case 'like':
        return '#FF3B30';
      case 'follow':
        return '#AF52DE';
      default:
        return '#8E8E93';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) {
      return 'À l\'instant';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h`;
    } else if (diffInDays < 7) {
      return `${diffInDays}j`;
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
      });
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !notification.is_read && styles.unreadContainer,
      ]}
      onPress={() => onPress(notification)}
    >
      <View style={styles.leftSection}>
        {notification.sender?.photo ? (
          <Image
            source={{ uri: notification.sender.photo }}
            style={styles.avatar}
            onError={(error) => {
              console.log('Erreur chargement photo profil:', notification.sender?.photo, error);
            }}
          />
        ) : notification.sender?.prenom || notification.sender?.nom ? (
          <View style={[
            styles.avatarPlaceholder,
            { backgroundColor: getAvatarBackgroundColor(notification.sender?.prenom) }
          ]}>
            <Text style={styles.avatarText}>
              {getInitials(notification.sender?.prenom, notification.sender?.nom)}
            </Text>
          </View>
        ) : (
          <Image
            source={DEFAULT_PROFILE_PHOTO}
            style={styles.avatar}
          />
        )}

        {/* Badge vérifié sur l'avatar si l'utilisateur est vérifié */}
        {notification.sender?.badge_verified && (
          <View style={styles.verifiedBadgeContainer}>
            <Image
              source={VERIFIED_BADGE}
              style={styles.verifiedBadgeImage}
              resizeMode="contain"
            />
          </View>
        )}

        <View style={[styles.iconContainer, { backgroundColor: getNotificationColor() }]}>
          <Ionicons
            name={getNotificationIcon()}
            size={12}
            color="#FFFFFF"
          />
        </View>
      </View>

      <View style={styles.contentSection}>
        <Text style={[styles.content, !notification.is_read && styles.unreadText]}>
          {notification.content}
        </Text>
        <Text style={styles.timestamp}>
          {formatDate(notification.created_at)}
        </Text>
      </View>

      {!notification.is_read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  unreadContainer: {
    backgroundColor: '#F8F9FA',
  },
  leftSection: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  iconContainer: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  contentSection: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    fontSize: 15,
    color: '#1C1C1E',
    lineHeight: 20,
    marginBottom: 2,
  },
  unreadText: {
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 13,
    color: '#8E8E93',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    marginLeft: 8,
  },
  verifiedBadgeContainer: {
    position: 'absolute',
    bottom: -2,
    right: 14,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  verifiedBadgeImage: {
    width: 14,
    height: 14,
  },
});