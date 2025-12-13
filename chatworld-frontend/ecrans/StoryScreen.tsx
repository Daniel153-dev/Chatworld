import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Dimensions,
  ActivityIndicator,
  Platform,
  StatusBar,
  RefreshControl,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useStories } from '../fonctionstorie/StoriesContext';
import StoryUploadModal from '../fonctionstorie/StoryUploadModal';
import { UserProfile, StoryItem } from '../fonctionstorie/interfaces';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { API_BASE_URL } from '../config/apiConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const defaultProfilePic = require('../assets/default.png');

const Colors = {
  primaryBackground: '#1a001a',
  secondaryBackground: '#330033',
  tertiaryBackground: '#4d004d',
  primaryText: '#ffffff',
  secondaryText: '#cccccc',
  accent: '#bb33ff',
  danger: '#ff4d4d',
  border: '#660066',
  darkOverlay: 'rgba(0,0,0,0.6)',
  followButtonBackground: '#bb33ff',
  followButtonText: '#ffffff',
  separator: '#660066',
  verifiedBadge: '#007AFF',
};

// URL de l'API depuis la configuration centralisée
const API_URL = API_BASE_URL.replace('/api', ''); 

const StoriesScreen = () => {
  const { user } = useAuth(); // Récupérer l'utilisateur authentifié
  const { groupedStories, myStories, followingStories, promotedStories, loading, refreshStories } = useStories();
  const navigation = useNavigation();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setIsRefreshing(false);
  }, []);

  const refreshAllData = async () => {
    await refreshStories();
    await fetchUserAndProfile();
  };

  // Utiliser l'utilisateur authentifié
  const fetchUserAndProfile = async () => {
    try {
      if (user) {
        console.log('👤 Utilisateur authentifié détecté:', user);
        setCurrentUserId(user.id);

        // Utiliser les données de l'utilisateur authentifié
        const userProfile = {
          id: user.id,
          username: user.username,
          prenom: user.prenom,
          nom: user.nom,
          photo: user.photo || '',
          badge_verified: user.badge_verified || false
        };
        setMyProfile({
          id: userProfile.id,
          username: userProfile.username ?? '',
          prenom: userProfile.prenom ?? '',
          nom: userProfile.nom ?? '',
          photo: userProfile.photo ?? '',
          badge_verified: userProfile.badge_verified ?? false
        });
        console.log('✅ Profil utilisateur configuré:', userProfile);
      } else {
        console.log('⚠️ Aucun utilisateur authentifié trouvé');
        // Fallback vers le compte de test si aucun utilisateur authentifié
        const fallbackUserId = '00000000-0000-0000-0000-000000000000';
        setCurrentUserId(fallbackUserId);
        setMyProfile({
          id: fallbackUserId,
          username: 'testuser',
          prenom: 'Test',
          nom: 'User',
          photo: '',
          badge_verified: false
        });
      }
    } catch (error: any) {
      console.error('Error fetching user profile:', error.message);
    }
  };
    
  useEffect(() => {
    fetchUserAndProfile();
  }, [user]); // Se déclenche quand l'utilisateur change


  const onPressStory = useCallback((user: any, stories: any[], index: number) => {
    (navigation as any).navigate('StoryViewer', {
      initialUser: user,
      initialStories: stories,
      initialIndex: index,
    });
  }, [navigation]);

  const handleOpenUploadModal = () => {
    setIsUploadModalVisible(true);
  };

  // Utiliser les données du contexte directement
  const myStoryData = myStories.length > 0 && myProfile && currentUserId ? {
    id: currentUserId,
    user: myProfile,
    stories: myStories
  } : null;

  // Fonction pour vérifier si l'utilisateur peut voir les stories d'un créateur
  const canViewUserStories = useCallback(async (creatorUserId: string): Promise<boolean> => {
    if (!currentUserId) return true;
    if (creatorUserId === currentUserId) return true; // Toujours afficher ses propres stories

    try {
      // Charger les paramètres de visibilité du créateur depuis AsyncStorage
      // Note: Pour l'instant, on ne peut charger que nos propres paramètres
      // Donc cette logique s'applique uniquement à NOS stories quand d'autres les voient
      // On laisse passer toutes les autres stories
      return true;
    } catch (error) {
      console.error('Erreur vérification visibilité:', error);
      return true; // En cas d'erreur, on affiche les stories
    }
  }, [currentUserId]);

  // Grouper les stories de following par utilisateur (en excluant mes propres stories)
  const followingGrouped = followingStories.reduce((acc: any, story: any) => {
    // Vérifier que story.user existe
    if (!story.user || !story.user.id) {
      console.warn('🔥 Story without user data:', story);
      return acc;
    }

    const userId = story.user.id;

    // Exclure mes propres stories de la liste des abonnements
    if (currentUserId && userId === currentUserId) {
      return acc;
    }

    if (!acc[userId]) {
      acc[userId] = {
        id: userId,
        user: story.user,
        stories: []
      };
    }
    
    acc[userId].stories.push(story);
    return acc;
  }, {});

  const allStories = myStoryData
    ? [myStoryData, ...Object.values(followingGrouped)]
    : Object.values(followingGrouped);

  const renderStoryCard = ({ item }: { item: any }) => {
    const hasStories = item.stories && item.stories.length > 0;

    // Debug: Log user data to see photo availability
    console.log('🔍 Story user data:', {
      id: item.user?.id,
      name: `${item.user?.prenom} ${item.user?.nom}`,
      photo: item.user?.photo,
      hasPhoto: !!item.user?.photo
    });

    // Correction: si la photo n'est pas une URL complète, on construit l'URL Wasabi
    let photoUrl = item.user.photo && typeof item.user.photo === 'string' && item.user.photo.trim() !== ''
      ? item.user.photo
      : null;
    if (photoUrl && !photoUrl.startsWith('http')) {
      photoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${photoUrl}`;
    }
    const profileImageSource = photoUrl
      ? { uri: photoUrl }
      : defaultProfilePic;

    return (
      <TouchableOpacity
        onPress={() => onPressStory(item.user, item.stories, 0)}
        style={localStyles.storyCard}
      >
        <View style={[localStyles.storyBorder, hasStories && localStyles.storyBorderActive]}>
          <Image source={profileImageSource} style={localStyles.storyUserImage} />
          {item.stories[0]?.is_sponsored && (
            <View style={{
              position: 'absolute',
              top: -5,
              right: -5,
              backgroundColor: '#FFD700',
              paddingHorizontal: 6,
              paddingVertical: 3,
              borderRadius: 6,
              borderWidth: 1.5,
              borderColor: '#1a001a',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 3,
              elevation: 5,
            }}>
              <Text style={{
                color: '#1a001a',
                fontSize: 9,
                fontWeight: 'bold',
                letterSpacing: 0.5,
              }}>SPONS.</Text>
            </View>
          )}
        </View>
        <View style={localStyles.nameAndBadgeContainer}>
          <Text style={localStyles.storyUsername} numberOfLines={1}>
            {item.user.prenom} {item.user.nom}
          </Text>
          {item.user.badge_verified && (
            <View style={localStyles.verifiedBadgeWrapper}>
              <Image
                source={require('../assets/badge_bleu.png')}
                style={localStyles.verifiedBadgeImage}
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderMyStoryCard = () => {
    if (!myProfile) return null;
    const hasStories = myStoryData && myStoryData.stories.length > 0;
    // Correction: si la photo n'est pas une URL complète, on construit l'URL Wasabi
    let myPhotoUrl = myProfile.photo && typeof myProfile.photo === 'string' && myProfile.photo.trim() !== ''
      ? myProfile.photo
      : null;
    if (myPhotoUrl && !myPhotoUrl.startsWith('http')) {
      myPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${myPhotoUrl}`;
    }
    const myProfileImageSource = myPhotoUrl
      ? { uri: myPhotoUrl }
      : defaultProfilePic;

    return (
      <TouchableOpacity
        onPress={() => {
          if (hasStories) {
            onPressStory(myProfile, myStoryData.stories, 0);
          } else {
            handleOpenUploadModal();
          }
        }}
        style={localStyles.createStoryCardContainer}
      >
        <View style={[localStyles.createStoryCard, hasStories && localStyles.storyBorderActive]}>
          <Image source={myProfileImageSource} style={localStyles.storyUserImage} />
          <View style={localStyles.myStoryAddIcon}>
            <Ionicons name="add-circle" size={24} color={Colors.accent} />
          </View>
        </View>
        <Text style={localStyles.createStoryLabel}>Ma story</Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={localStyles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryText} />
      </View>
    );
  }

  return (
    <SafeAreaView style={localStyles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />

      {/* Header avec bouton retour */}
      <View style={localStyles.topHeader}>
        <TouchableOpacity style={localStyles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
        </TouchableOpacity>
        <Text style={localStyles.topHeaderTitle}>Stories</Text>
        <View style={localStyles.placeholder} />
      </View>

      <ScrollView
        style={localStyles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={Colors.accent}
          />
        }
      >
        <View style={localStyles.header}>
          <Text style={localStyles.headerTitle}>Vos Stories</Text>
          <TouchableOpacity
            onPress={() => {
              console.log('🔥 Bouton + cliqué dans StoryScreen');
              console.log('👤 myProfile:', myProfile);
              console.log('📱 isUploadModalVisible avant:', isUploadModalVisible);
              setIsUploadModalVisible(true);
              console.log('📱 isUploadModalVisible après:', true);
            }}
            style={localStyles.createStoryButton}
          >
            <Ionicons name="add" size={30} color={Colors.primaryText} />
          </TouchableOpacity>
        </View>
        <View style={localStyles.content}>
          <View style={localStyles.sectionContainer}>
            <Text style={localStyles.sectionTitle}>Stories d'abonnements</Text>
            <FlatList
              horizontal
              data={allStories}
              renderItem={renderStoryCard}
              keyExtractor={(item: any) => item.user?.id || item.id || Math.random().toString()}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={localStyles.storyList}
            />
          </View>
          <View style={localStyles.sectionContainer}>
            <Text style={localStyles.sectionTitle}>Stories populaires</Text>
            <FlatList
              data={promotedStories.reduce((acc: any, story: any) => {
                const userId = story.user?.id;

                // DEBUG: Log pour vérifier les données utilisateur
                console.log('🔍 StoryScreen - Story user data:', {
                  storyId: story.id,
                  userId: userId,
                  userNom: story.user?.nom,
                  userPrenom: story.user?.prenom,
                  currentUser: user?.nom + ' ' + user?.prenom
                });

                // Les stories populaires (500+ vues en moins d'1h) peuvent inclure mes propres stories pour plus de visibilité
                const existingGroup = acc.find((g: any) => g.user?.id === userId);
                if (existingGroup) {
                  existingGroup.stories.push(story);
                } else {
                  acc.push({
                    id: userId,
                    user: story.user,
                    stories: [story]
                  });
                }
                return acc;
              }, [])}
              numColumns={2}
              renderItem={({ item, index }: { item: any; index: number }) => {
                const firstStory = item.stories[0];
                const source =
                  firstStory.media_type === 'video' && firstStory.thumbnail_url
                    ? { uri: firstStory.thumbnail_url }
                    : { uri: firstStory.media_url };

                const isFirstColumn = index % 2 === 0;

                return (
                  <View
                    style={[
                      localStyles.popularStoryWrapper,
                      { marginRight: isFirstColumn ? 8 : 0, marginLeft: isFirstColumn ? 0 : 8 },
                    ]}
                  >
                    <TouchableOpacity
                      onPress={() => onPressStory(item.user, item.stories, 0)}
                      style={localStyles.popularStoryCard}
                    >
                      <Image source={source} style={localStyles.popularStoryImage} />
                    </TouchableOpacity>
                    <View style={localStyles.popularStoryNameContainer}>
                      <Text style={localStyles.popularStoryUsername} numberOfLines={1}>
                        {item.user?.prenom} {item.user?.nom}
                      </Text>
                      {item.user?.badge_verified && (
                        <Image
                          source={require('../assets/badge_bleu.png')}
                          style={localStyles.verifiedBadgeImage}
                        />
                      )}
                    </View>
                  </View>
                );
              }}
              keyExtractor={(item: any) => item.user?.id || item.id || Math.random().toString()}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={localStyles.popularStoriesGrid}
              columnWrapperStyle={localStyles.popularStoriesRow}
              scrollEnabled={false}
              nestedScrollEnabled={true}
            />
          </View>
        </View>
      </ScrollView>
      {myProfile ? (
        <StoryUploadModal
          isVisible={isUploadModalVisible}
          onClose={() => {
            console.log('🚪 Modal fermé');
            setIsUploadModalVisible(false);
          }}
          myProfile={myProfile}
          onStoryUploaded={() => {
            setIsUploadModalVisible(false);
            refreshStories();
          }}
        />
      ) : (
        console.log('❌ Modal non affiché car myProfile est null:', myProfile),
        <StoryUploadModal
          isVisible={isUploadModalVisible}
          onClose={() => {
            console.log('🚪 Modal fermé (mode fallback)');
            setIsUploadModalVisible(false);
          }}
          myProfile={{ id: '00000000-0000-0000-0000-000000000000', username: 'testuser', prenom: 'Test', nom: 'User', photo: '', badge_verified: false }}
          onStoryUploaded={() => {
            setIsUploadModalVisible(false);
            refreshStories();
          }}
        />
      )}
    </SafeAreaView>
  );
};

const localStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primaryBackground,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: Colors.secondaryBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: 5,
  },
  topHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primaryText,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  placeholder: {
    width: 34,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.primaryBackground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primaryBackground,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 10,
    paddingBottom: 16,
    backgroundColor: Colors.secondaryBackground,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  createStoryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  content: {
    padding: 16,
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primaryText,
    marginBottom: 10,
  },
  storyList: {
    alignItems: 'center',
  },
  storyCard: {
    marginRight: 15,
    alignItems: 'center',
    width: 80,
  },
  storyUserImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  storyBorder: {
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 42,
  },
  storyBorderActive: {
    borderColor: Colors.accent,
  },
  storyUsername: {
    color: Colors.primaryText,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
    maxWidth: 80,
  },
  // *** Modifications ici pour le nom et le badge de la story standard ***
  nameAndBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginTop: 5,
    width: '100%',
  },
  // La logique pour ces styles n'a pas changé. C'est surtout les styles de la section "Populaires" qui doivent être ajustés.

  verifiedBadgeWrapper: {
    marginLeft: 1,
    marginBottom: 1,
  },
  createStoryCardContainer: {
    marginRight: 15,
    alignItems: 'center',
  },
  createStoryCard: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createStoryLabel: {
    color: Colors.primaryText,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
    maxWidth: 80,
  },
  myStoryAddIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primaryBackground,
    borderRadius: 12,
    padding: 1,
  },
  popularStoryWrapper: {
    width: (width - 48) / 2, // Largeur ajustée pour l'alignement
    marginBottom: 16, // Espacement vertical entre les éléments
  },
  popularStoryCard: {
    width: '100%',
    aspectRatio: 0.6, // Ratio plus proche de Snapchat
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: Colors.tertiaryBackground,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  popularStoryImage: {
    width: '100%',
    height: '100%',
    borderRadius: 15,
    backgroundColor: Colors.tertiaryBackground,
  },
  popularStoryNameContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    width: '100%',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  popularStoriesGrid: {
    paddingHorizontal: 8,
    flexGrow: 1,
  },
  popularStoriesRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 0,
  },
  popularStoryUsername: {
    color: Colors.primaryText,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'left',
    flexShrink: 1,
    maxWidth: '85%', // Limite la largeur pour laisser place au badge
  },
  verifiedBadgeImage: {
    width: 14,
    height: 14,
    tintColor: Colors.verifiedBadge,
    // Espace entre le texte et le badge
    marginLeft: 1,
    marginBottom: 1,
  },
  playIconOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 15,
  },
});

export default StoriesScreen;