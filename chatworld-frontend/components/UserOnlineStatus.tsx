import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PresenceApiService, { UserStatus } from '../services/presenceApiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

interface UserOnlineStatusProps {
  userId: string;
  showText?: boolean;
  showLastSeen?: boolean;
  size?: 'small' | 'medium' | 'large';
  style?: any;
}

const UserOnlineStatus: React.FC<UserOnlineStatusProps> = ({
  userId,
  showText = false,
  showLastSeen = false,
  size = 'medium',
  style,
}) => {
  const [userStatus, setUserStatus] = useState<UserStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  // Charger le statut de l'utilisateur
  const loadUserStatus = async () => {
    if (!token || !userId) return;

    try {
      PresenceApiService.setToken(token);
      const status = await PresenceApiService.getUserStatus(userId);
      setUserStatus(status);
    } catch (error) {
      console.error('❌ Erreur chargement statut utilisateur:', error);
    } finally {
      setLoading(false);
    }
  };

  // Charger au démarrage
  useEffect(() => {
    loadUserStatus();
  }, [userId, token]);

  // Actualiser le statut toutes les 60 secondes
  useEffect(() => {
    const interval = setInterval(loadUserStatus, 60000);
    return () => clearInterval(interval);
  }, [userId, token]);

  // Déterminer la taille de l'indicateur
  const getIndicatorSize = () => {
    switch (size) {
      case 'small':
        return 8;
      case 'large':
        return 16;
      default:
        return 12;
    }
  };

  // Déterminer si l'utilisateur est en ligne ou récemment actif
  const isOnline = userStatus?.is_online;
  const isRecentlyActive = userStatus?.last_seen
    ? PresenceApiService.isRecentlyActive(userStatus.last_seen)
    : false;

  // Déterminer la couleur de l'indicateur
  const getIndicatorColor = () => {
    if (isOnline) return '#4CAF50'; // Vert pour en ligne
    if (isRecentlyActive) return '#FF9800'; // Orange pour récemment actif
    return '#9E9E9E'; // Gris pour hors ligne
  };

  // Déterminer le texte du statut
  const getStatusText = () => {
    if (loading) return 'Chargement...';
    if (isOnline) return 'En ligne';
    if (isRecentlyActive) return 'Récemment actif';
    return 'Hors ligne';
  };

  if (loading && !userStatus) {
    return (
      <View style={[styles.container, style]}>
        <View
          style={[
            styles.indicator,
            {
              width: getIndicatorSize(),
              height: getIndicatorSize(),
              borderRadius: getIndicatorSize() / 2,
              backgroundColor: '#E0E0E0',
            },
          ]}
        />
        {showText && <Text style={styles.statusText}>...</Text>}
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.indicator,
          {
            width: getIndicatorSize(),
            height: getIndicatorSize(),
            borderRadius: getIndicatorSize() / 2,
            backgroundColor: getIndicatorColor(),
          },
        ]}
      />

      {showText && (
        <Text style={[styles.statusText, { color: getIndicatorColor() }]}>
          {getStatusText()}
        </Text>
      )}

      {showLastSeen && userStatus?.last_seen && !isOnline && (
        <Text style={styles.lastSeenText}>
          {PresenceApiService.formatLastSeen(userStatus.last_seen)}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicator: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  statusText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
  },
  lastSeenText: {
    marginLeft: 6,
    fontSize: 10,
    color: '#999',
  },
});

export default UserOnlineStatus;