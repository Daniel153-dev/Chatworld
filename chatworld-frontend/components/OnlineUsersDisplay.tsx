import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import PresenceApiService, { UserPresence } from '../services/presenceApiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

interface OnlineUsersDisplayProps {
  onUserPress?: (user: UserPresence) => void;
  showCount?: boolean;
  maxUsers?: number;
  horizontal?: boolean;
}

const OnlineUsersDisplay: React.FC<OnlineUsersDisplayProps> = ({
  onUserPress,
  showCount = true,
  maxUsers = 10,
  horizontal = false,
}) => {
  const [onlineUsers, setOnlineUsers] = useState<UserPresence[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { token } = useAuth();

  // Charger les utilisateurs en ligne
  const loadOnlineUsers = async () => {
    if (!token) return;

    try {
      setLoading(true);
      PresenceApiService.setToken(token);
      const users = await PresenceApiService.getOnlineUsers();

      // Limiter le nombre d'utilisateurs affichés
      const limitedUsers = maxUsers ? users.slice(0, maxUsers) : users;
      setOnlineUsers(limitedUsers);

      console.log('👥 Utilisateurs en ligne chargés:', limitedUsers.length);
    } catch (error) {
      console.error('❌ Erreur chargement utilisateurs en ligne:', error);
    } finally {
      setLoading(false);
    }
  };

  // Actualiser la liste
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadOnlineUsers();
    setRefreshing(false);
  };

  // Charger au démarrage
  useEffect(() => {
    loadOnlineUsers();
  }, [token]);

  // Actualiser automatiquement toutes les 30 secondes
  useEffect(() => {
    const interval = setInterval(loadOnlineUsers, 30000);
    return () => clearInterval(interval);
  }, [token]);

  // Rendu d'un utilisateur
  const renderUser = ({ item }: { item: UserPresence }) => (
    <TouchableOpacity
      style={[styles.userContainer, horizontal && styles.userContainerHorizontal]}
      onPress={() => onUserPress?.(item)}
    >
      <View style={styles.avatarContainer}>
        <Image
          source={{
            uri: item.photo || 'https://via.placeholder.com/50',
          }}
          style={styles.avatar}
        />
        <View style={styles.onlineIndicator} />
      </View>

      {!horizontal && (
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {item.prenom} {item.nom}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{item.username}
          </Text>
          <Text style={styles.lastSeen}>
            {PresenceApiService.formatLastSeen(item.last_seen)}
          </Text>
        </View>
      )}

      {item.badge_verified && (
        <Text style={styles.verifiedBadge}>✓</Text>
      )}
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {showCount && (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {onlineUsers.length} utilisateur{onlineUsers.length !== 1 ? 's' : ''} en ligne
          </Text>
          <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
            <Text style={styles.refreshButton}>
              {refreshing ? '🔄' : '↻'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {onlineUsers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun utilisateur en ligne</Text>
        </View>
      ) : (
        <FlatList
          data={onlineUsers}
          renderItem={renderUser}
          keyExtractor={(item) => item.id}
          horizontal={horizontal}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          refreshControl={
            !horizontal ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={['#007AFF']}
              />
            ) : undefined
          }
          contentContainerStyle={[
            horizontal && styles.horizontalList,
            !horizontal && styles.verticalList,
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  refreshButton: {
    fontSize: 18,
    color: '#007AFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 8,
    color: '#666',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  userContainerHorizontal: {
    flexDirection: 'column',
    borderBottomWidth: 0,
    marginRight: 12,
    width: 70,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F0F0',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  username: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  lastSeen: {
    fontSize: 12,
    color: '#999',
  },
  verifiedBadge: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 8,
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  verticalList: {
    paddingBottom: 20,
  },
});

export default OnlineUsersDisplay;