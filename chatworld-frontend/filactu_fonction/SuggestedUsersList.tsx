// components/SuggestedUsersList.tsx
import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, Image, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App'; // Assurez-vous que le chemin est correct

import { UserProfile, DEFAULT_PROFILE_IMAGE, VERIFIED_BADGE_IMAGE } from '../filactu_fonction/feedConstants'; // Importer les constantes et interfaces
import EcranFilActuStyles from '../ecrans/EcranFilActu.styles'; // Importer les styles du parent
import SuggestedUsersSkeleton from '../components/SuggestedUsersSkeleton';

interface SuggestedUsersListProps {
  suggestedUsers: UserProfile[];
  loadingSuggestions: boolean;
  onFollowUser: (userId: string) => Promise<void>;
  navigation: StackNavigationProp<TypeNavigation, 'FilActu'>;
}

const SuggestedUsersList = ({
  suggestedUsers,
  loadingSuggestions,
  onFollowUser,
  navigation,
}: SuggestedUsersListProps) => {

  const renderSuggestedUser = useCallback(({ item: user }: { item: UserProfile }) => (
    <TouchableOpacity style={EcranFilActuStyles.suggestedUserCard} onPress={() => navigation.push('AutreProfilUtilisateur', { userId: user.id })}>
      <Image
        source={user.photo && user.photo.trim() !== '' && user.photo !== 'null' && user.photo !== 'default_photo_url' ? { uri: user.photo } : DEFAULT_PROFILE_IMAGE}
        style={EcranFilActuStyles.suggestedProfilePhoto}
        onError={(e) => console.log("ERREUR CHARGEMENT IMAGE SUGGEREE:", user.id, user.photo, e.nativeEvent.error)}
      />
      <View style={EcranFilActuStyles.suggestedUserInfo}>
        <View style={EcranFilActuStyles.suggestedUserNameContainer}>
          <Text style={EcranFilActuStyles.suggestedUserName} numberOfLines={1}>{user.prenom} {user.nom}</Text>
          {user.badge_verified && <Image source={VERIFIED_BADGE_IMAGE} style={EcranFilActuStyles.suggestedVerifiedBadge} />}
        </View>
      </View>
      <TouchableOpacity style={EcranFilActuStyles.followButton} onPress={() => onFollowUser(user.id)}>
        <Text style={EcranFilActuStyles.followButtonText}>Suivre</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  ), [navigation, onFollowUser]);

  // Ne rien afficher si pas de suggestions (comportement normal)
  if (!loadingSuggestions && suggestedUsers.length === 0) {
    return null;
  }

  // Afficher le skeleton pendant le chargement
  if (loadingSuggestions) {
    return <SuggestedUsersSkeleton />;
  }

  return (
    <View style={EcranFilActuStyles.suggestionsContainer}>
      <Text style={EcranFilActuStyles.suggestionsTitle}>Suggestions pour vous</Text>
      <TouchableOpacity style={EcranFilActuStyles.seeAllAccountsButton} onPress={() => navigation.navigate('EcranComptesCertifies')}>
        <Text style={EcranFilActuStyles.seeAllAccountsButtonText}>Voir tous les comptes</Text>
      </TouchableOpacity>
      <FlatList
        data={suggestedUsers}
        renderItem={renderSuggestedUser}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={EcranFilActuStyles.suggestionsList}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={21}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => ({
          length: 150,
          offset: 150 * index,
          index,
        })}
      />
    </View>
  );
};

export default React.memo(SuggestedUsersList);