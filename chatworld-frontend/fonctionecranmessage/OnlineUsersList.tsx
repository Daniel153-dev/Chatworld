import React from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useOnlineUsersSync } from '../hooks/useOnlineUsersSync';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import styles, { Colors } from '../ecrans/MessageScreenStyles';

interface OnlineUser {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
}

interface OnlineUsersListProps {
  currentUserId: string;
  onUserPress: (userId: string, userPrenom: string, userNom: string, userPhoto: string | null, userVerified: boolean) => void;
}

const OnlineUsersList: React.FC<OnlineUsersListProps> = ({ currentUserId, onUserPress }) => {
  const { onlineUsersData, loading } = useOnlineUsersSync(currentUserId);

  const renderOnlineUser = ({ item }: { item: OnlineUser }) => (
    <TouchableOpacity
      style={localStyles.onlineUserItem}
      onPress={() => onUserPress(item.id, item.prenom, item.nom, item.photo, item.badge_verified)}
    >
      <View style={localStyles.onlineUserAvatarContainer}>
        <Image
          source={getProfilePhotoSource(item.photo)}
          defaultSource={require('../assets/default.png')}
          style={localStyles.onlineUserAvatar}
          onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO UTILISATEUR EN LIGNE:", item.prenom, item.photo, e.nativeEvent.error)}
        />
        <View style={localStyles.onlineIndicatorSmall} />
      </View>
      <View style={localStyles.onlineUserInfo}>
        <View style={localStyles.onlineUserNameContainer}>
          <Text style={localStyles.onlineUserName} numberOfLines={1}>
            {item.prenom} {item.nom}
          </Text>
          {item.badge_verified && (
            <Image
              source={require('../assets/badge_bleu.png')}
              style={localStyles.onlineUserBadge}
            />
          )}
        </View>
        <Text style={localStyles.onlineUserStatus}>En ligne</Text>
      </View>
    </TouchableOpacity>
  );

  if (onlineUsersData.length === 0) {
    return null;
  }

  return (
    <View style={localStyles.onlineUsersContainer}>
      <Text style={localStyles.onlineUsersTitle}>Utilisateurs en ligne</Text>
      <FlatList
        data={onlineUsersData}
        renderItem={renderOnlineUser}
        keyExtractor={(item) => `online-${item.id}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={localStyles.onlineUsersList}
      />
    </View>
  );
};

const localStyles = StyleSheet.create({
  onlineUsersContainer: {
    backgroundColor: Colors.secondaryBackground,
    marginBottom: 10,
    paddingVertical: 15,
  },
  onlineUsersTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryText,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  onlineUsersList: {
    paddingHorizontal: 10,
  },
  onlineUserItem: {
    alignItems: 'center',
    marginHorizontal: 8,
    width: 70,
  },
  onlineUserAvatarContainer: {
    position: 'relative',
    marginBottom: 5,
  },
  onlineUserAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.tertiaryBackground,
    borderWidth: 2,
    borderColor: Colors.success,
  },
  onlineIndicatorSmall: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.secondaryBackground,
  },
  onlineUserInfo: {
    alignItems: 'center',
  },
  onlineUserNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  onlineUserName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryText,
    textAlign: 'center',
    maxWidth: 60,
  },
  onlineUserBadge: {
    width: 12,
    height: 12,
    marginLeft: 2,
  },
  onlineUserStatus: {
    fontSize: 10,
    color: Colors.success,
    textAlign: 'center',
  },
});

export default OnlineUsersList;