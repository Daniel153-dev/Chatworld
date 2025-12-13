import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import PresenceApiService, { UserPresence } from '../services/presenceApiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

interface MutualFollowersOnlineProps {
  onUserPress: (userId: string, userPrenom: string, userNom: string, userPhoto: string | null, userVerified: boolean) => void;
  style?: any;
}

const MutualFollowersOnline: React.FC<MutualFollowersOnlineProps> = ({ onUserPress, style }) => {
  const [mutualFollowersOnline, setMutualFollowersOnline] = useState<UserPresence[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { token } = useAuth();

  // Charger les followers mutuels en ligne
  const loadMutualFollowersOnline = async () => {
    if (!token) return;

    try {
      PresenceApiService.setToken(token);
      const followers = await PresenceApiService.getMutualFollowersOnline();
      setMutualFollowersOnline(followers);
      console.log('👥 Followers mutuels en ligne chargés:', followers.length);
      console.log('📋 Détails des followers:', followers);
    } catch (error) {
      console.error('❌ Erreur chargement followers mutuels en ligne:', error);
    } finally {
      setLoading(false);
    }
  };

  // Actualiser la liste
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMutualFollowersOnline();
    setRefreshing(false);
  };

  // Charger au démarrage
  useEffect(() => {
    loadMutualFollowersOnline();
  }, [token]);

  // Actualiser automatiquement toutes les 30 secondes
  useEffect(() => {
    const interval = setInterval(loadMutualFollowersOnline, 30000);
    return () => clearInterval(interval);
  }, [token]);

  // Rendu d'un follower mutuel en ligne
  const renderMutualFollower = ({ item }: { item: UserPresence }) => {
    console.log('🔍 Rendu utilisateur:', {
      id: item.id,
      prenom: item.prenom,
      nom: item.nom,
      badge_verified: item.badge_verified,
      photo: item.photo
    });

    // Vérifier que les données existent et ne sont pas null/undefined
  const displayNom = item.nom && item.nom.trim() ? item.nom.trim() : 'Utilisateur';
    const hasValidPhoto = item.photo && typeof item.photo === 'string' && item.photo.trim() !== '';

    return (
      <TouchableOpacity
        style={styles.userItem}
        onPress={() => onUserPress(item.id, '', displayNom, item.photo, item.badge_verified === true)}
      >
        <View style={styles.avatarContainer}>
          {/* Cercle vert autour du profil */}
          <View style={styles.onlineCircle}>
            <Image
              source={hasValidPhoto ? { uri: item.photo } : require('../assets/default.png')}
              style={styles.avatar}
            />
          </View>
          <View style={styles.onlineIndicator} />
        </View>
        <View style={styles.userInfo}>
          <View style={{ flexDirection: 'column', alignItems: 'flex-start', width: '100%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 0 }}>
              <Text style={styles.userName} numberOfLines={2} ellipsizeMode="tail">
                {displayNom}
              </Text>
              {item.badge_verified === true && (
                <Image
                  source={require('../assets/badge_bleu.png')}
                  style={styles.verifiedBadge}
                />
              )}
            </View>
            <Text style={styles.userStatus}>En ligne</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Amis en ligne</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
        </View>
      </View>
    );
  }

  if (mutualFollowersOnline.length === 0) {
    return null; // Ne rien afficher s'il n'y a pas d'amis en ligne
  }

  return (
    <View style={[styles.container, style, { minHeight: Math.max(180, mutualFollowersOnline.length * 90) }]}> {/* Hauteur dynamique selon le nombre d'amis */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {mutualFollowersOnline.length} ami{mutualFollowersOnline.length !== 1 ? 's' : ''} en ligne
        </Text>
        <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
          <Text style={styles.refreshButton}>
            {refreshing ? '🔄' : '↻'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={mutualFollowersOnline}
        renderItem={renderMutualFollower}
        keyExtractor={(item) => `mutual-${item.id}`}
        horizontal={false}
        showsVerticalScrollIndicator={true}
  contentContainerStyle={{ paddingHorizontal: 15, paddingVertical: 10, alignItems: 'flex-start' }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#330033', // secondaryBackground pour s'intégrer au thème violet
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#660066', // border color du thème
    minHeight: 140, // Hauteur minimale plus grande pour éviter que les éléments soient cachés
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15, // Augmenté de 12 à 15
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff', // primaryText du thème
  },
  refreshButton: {
    fontSize: 18,
    color: '#bb33ff', // accent color du thème
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  horizontalList: {
    paddingHorizontal: 15,
    paddingVertical: 20, // Augmenté de 15 à 20 pour plus d'espace
    minHeight: 100, // Hauteur minimale pour la liste horizontale
  },
  userItem: {
    alignItems: 'flex-start', // Aligne le contenu à gauche
    marginHorizontal: 12,
    width: 140,
    paddingVertical: 10,
    minHeight: 80,
    justifyContent: 'flex-start', // Aligne le contenu à gauche
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 10, // Augmenté de 8 à 10 pour plus d'espace
  },
  onlineCircle: {
    width: 65, // Augmenté de 59 à 65 pour un cercle plus visible
    height: 65,
    borderRadius: 32.5,
    borderWidth: 3, // Augmenté de 2 à 3 pour une bordure plus visible
    borderColor: '#4CAF50', // Cercle vert pour indiquer qu'il est en ligne
    padding: 2,
    backgroundColor: '#4CAF50', // Même couleur que la bordure
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 55, // Augmenté de 51 à 55 pour un avatar plus grand
    height: 55,
    borderRadius: 27.5,
    backgroundColor: '#4d004d', // tertiaryBackground du thème
    borderWidth: 1,
    borderColor: '#330033', // Pour bien contraster avec le cercle vert
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4CAF50', // success color
    borderWidth: 2,
    borderColor: '#330033', // pour bien contraster
  },
  userInfo: {
          alignItems: 'center',
          width: '100%',
          minHeight: 50, // Hauteur minimale augmentée
          justifyContent: 'center',
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start', // Aligne le nom, prénom et badge à gauche
    marginBottom: 6,
    width: '100%',
    minHeight: 28,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'left', // Aligne le texte à gauche
    flexShrink: 1,
    maxWidth: 130,
    lineHeight: 22,
  },
  verifiedBadge: {
          width: 20,
          height: 20,
          marginLeft: 6,
  },
  userStatus: {
    fontSize: 14,
    color: '#4CAF50',
    textAlign: 'left',
    fontWeight: '700',
    alignSelf: 'flex-start',
  },
});

export default MutualFollowersOnline;