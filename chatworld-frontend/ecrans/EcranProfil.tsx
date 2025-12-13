// Début du code
import 'react-native-get-random-values';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  FlatList,
  Modal,
  SafeAreaView,
  Platform,
  Share,
  RefreshControl,
  StatusBar,
  Dimensions,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { v4 as uuidv4 } from 'uuid';
import * as Linking from 'expo-linking';
import CarteVideo from '../components/CarteVideo';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { useFocusEffect } from '@react-navigation/native';
import apiClient from '../src/apiClient';
import styles, { NUM_COLUMNS, ITEM_MARGIN, ITEM_SIZE, ITEM_HEIGHT, HORIZONTAL_PADDING } from './EcranProfil.styles';
import { MaterialIcons } from '@expo/vector-icons';
import EcranUploadVideo from '../video_profil/EcranUploadVideo';
import EcranUploadPhotos from '../photo_profil/EcranUploadPhotos';
import { useProducts, Produit } from '../components/ProductContext';
import ProductDetailsModal from '../components/ProductDetailsModal';
import { deconnexion } from '../services/serviceAuth';
import { uploadPhotoProfilToWasabi, uploadVideoToWasabi, uploadThumbnailToWasabi } from '../services/wasabiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

// Fonction utilitaire pour la photo de profil
const getProfilePhotoSource = (photo) => {
  if (!photo || photo === 'null' || photo === 'undefined' || photo === 'default_photo_url' || photo.trim() === '') {
    return require('../assets/default.png');
  }
  // Si c'est une URL valide
  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return { uri: photo };
  }
  return require('../assets/default.png');
};


// Définition des types pour les photos
interface PhotoItem {
  id: string;
  utilisateur_id: string;
  url: string;
  urls?: string[] | null;
  description: string | null;
  date_creation: string;
  width: number | null;
  height: number | null;
  view_count: number;
  comment_count: number;
}

interface UserProfile {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  bio: string | null;
  pays: string;
  sexe: string;
  badge_verified: boolean;
  username: string | null;
  is_pro: boolean;
  categorie_pro: string | null;
  email: string;
}

interface VideoUserDetail {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
  username: string | null;
}

interface VideoItem {
  id: string;
  utilisateur_id: string;
  co_author_id?: string | null;
  url: string;
  description: string | null;
  date_creation: string;
  thumbnail_url?: string | null;
  thumbnail_text?: string | null;
  thumbnail_text_position?: { top: number; left: number } | null;
  view_count: number;
  comment_count: number;
  auteur: VideoUserDetail;
  coAuteur?: VideoUserDetail | null;
}

interface UserListItem {
  id: string;
  photo: string | null;
  prenom: string;
  nom: string;
  badge_verified: boolean;
}

type Props = NativeStackScreenProps<TypeNavigation, any>;

const { width: screenWidth } = Dimensions.get('window');

// Composant Squelette de chargement
const ProfileSkeleton = () => (
  <View style={styles.skeletonContainer}>
    <View style={styles.skeletonHeader}>
      {/* Photo de profil squelette */}
      <View style={styles.skeletonPhoto} />
      {/* Nom squelette */}
      <View style={[styles.skeletonText, styles.skeletonName]} />
      {/* Email squelette */}
      <View style={[styles.skeletonText, styles.skeletonEmail]} />
      {/* Bio squelette */}
      <View style={[styles.skeletonText, styles.skeletonBio]} />

      {/* Statistiques squelette */}
      <View style={styles.skeletonCountsContainer}>
        <View style={[styles.skeletonText, styles.skeletonCount]} />
        <View style={[styles.skeletonText, styles.skeletonCount]} />
      </View>

      {/* Boutons d'action squelette */}
      <View style={styles.skeletonActions}>
        <View style={[styles.skeletonText, { width: 80, height: 36, borderRadius: 18 }]} />
        <View style={[styles.skeletonText, { width: 80, height: 36, borderRadius: 18 }]} />
        <View style={[styles.skeletonText, { width: 80, height: 36, borderRadius: 18 }]} />
      </View>
    </View>

    {/* Grille de contenu squelette */}
    <View style={styles.skeletonGrid}>
      {[...Array(6)].map((_, index) => (
        <View key={index} style={styles.skeletonVideoCard} />
      ))}
    </View>
  </View>
);

// Modal isolé pour l'édition de la bio - complètement séparé du composant parent
const BioEditorModal = ({ visible, initialBio, onClose, onSave }: {
  visible: boolean;
  initialBio: string;
  onClose: () => void;
  onSave: (newBio: string) => Promise<void>;
}) => {
  const [localBio, setLocalBio] = useState(initialBio);
  const [saving, setSaving] = useState(false);

  // Réinitialiser localBio quand le modal s'ouvre
  useEffect(() => {
    if (visible) {
      setLocalBio(initialBio);
    }
  }, [visible, initialBio]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(localBio);
      onClose();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          padding: 20
        }}>
          <View style={{
            backgroundColor: '#2a0a3a',
            borderRadius: 15,
            padding: 20,
            maxHeight: '80%'
          }}>
            <Text style={{
              color: '#fff',
              fontSize: 20,
              fontWeight: 'bold',
              marginBottom: 15
            }}>
              Modifier votre bio
            </Text>

            <TextInput
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: 10,
                padding: 15,
                color: '#fff',
                fontSize: 16,
                minHeight: 150,
                textAlignVertical: 'top',
                marginBottom: 20
              }}
              value={localBio}
              onChangeText={setLocalBio}
              placeholder="Votre bio..."
              placeholderTextColor="#999"
              multiline
              maxLength={150}
              autoFocus
            />

            <Text style={{ color: '#999', marginBottom: 20, textAlign: 'right' }}>
              {localBio.length}/150
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: '#666',
                  padding: 15,
                  borderRadius: 10,
                  marginRight: 10,
                  alignItems: 'center'
                }}
                onPress={onClose}
                disabled={saving}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                  Annuler
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: '#7209b7',
                  padding: 15,
                  borderRadius: 10,
                  marginLeft: 10,
                  alignItems: 'center'
                }}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                    Enregistrer
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const EcranProfil = ({ navigation }: Props) => {
  const { user: authUser, loading: authLoading, setUser, setToken, setIsAuthenticated } = useAuth();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [profil, setProfil] = useState<any>(null);
  const [chargementInitial, setChargementInitial] = useState(true);
  const [chargementReseau, setChargementReseau] = useState(false);
  const [bio, setBio] = useState('');
  const [showBioModal, setShowBioModal] = useState(false);
  const [videos, setVideos] = useState<any[]>([]);
  const [photos, setPhotos] = useState<any[]>([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [showListModal, setShowListModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState([]);
  
  // Protection contre les appels multiples de chargerDepuisAPI
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const flatListRef = useRef(null);
  const [listLoading, setListLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [activeTab, setActiveTab] = useState('videos');
  
  // États pour la boutique
  const { products, loading: productsLoading, error: productsError, fetchMyProducts } = useProducts();
  const [userProducts, setUserProducts] = useState([]);
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const handleAuthenticationError = useCallback(async () => {
    Alert.alert('Session expirée', 'Veuillez vous reconnecter.');
    await apiClient.logout();
    // La navigation sera gérée automatiquement par App.tsx
  }, []);

  const chargerVideosDepuisAPI = useCallback(
    async (userId) => {
      console.log(`🎥 Chargement des vidéos pour userId: ${userId}`);
      const response = await apiClient.getUserVideos(userId);
      console.log('🎥 Réponse vidéos:', response);
      
      if (response.error) {
        console.error('Erreur de chargement des vidéos:', response.error);
        throw new Error("Erreur de chargement des vidéos.");
      }
      
      // L'API retourne directement le tableau dans response.data
      const videosData = response.data || [];
      console.log(`🎥 Vidéos chargées: ${videosData.length} vidéos`);
      if (videosData.length > 0) {
        console.log('🎥 Exemple première vidéo:', {
          id: videosData[0].id,
          url: videosData[0].url,
          thumbnail_url: videosData[0].thumbnail_url
        });
      }
      return videosData;
    },
    []
  );

  const chargerPhotosDepuisAPI = useCallback(
    async (userId) => {
      console.log(`📸 Chargement des photos pour userId: ${userId}`);
      const response = await apiClient.getUserPhotos(userId);
      console.log('📸 Réponse photos:', response);
      
      if (response.error) {
        console.error('Erreur de chargement des photos:', response.error);
        throw new Error("Erreur de chargement des photos.");
      }
      
      // L'API retourne directement le tableau dans response.data
      const photosData = response.data || [];
      console.log(`📸 Photos chargées: ${photosData.length} photos`);
      if (photosData.length > 0) {
        console.log('📸 Exemple première photo:', {
          id: photosData[0].id,
          url: photosData[0].url,
          urls: photosData[0].urls
        });
      }
      return photosData;
    },
    []
  );

  const chargerDepuisAPI = useCallback(async () => {
    // Protection contre les appels multiples
    if (isLoadingProfile) {
      console.log('🔄 Chargement déjà en cours, abandon de la requête');
      return;
    }
    
    setIsLoadingProfile(true);
    setChargementReseau(true);
    try {
      console.log('🔍 Début du chargement du profil...');

      // Utiliser l'utilisateur du contexte Auth
      if (!authUser) {
        console.log('❌ Aucun utilisateur authentifié dans le contexte');
        return;
      }

      console.log('✅ Utilisateur authentifié:', authUser);

      // Charger le profil utilisateur
      console.log('📄 Chargement du profil utilisateur...');
      const profilResponse = await apiClient.getUserProfile();
      console.log('📄 Réponse du profil:', profilResponse);

      if (profilResponse.error) {
        console.error('❌ Erreur de chargement du profil:', profilResponse.error);
        throw new Error("Erreur de chargement du profil.");
      }

      const userId = authUser.id;
      const videosData = await chargerVideosDepuisAPI(userId);
      const photosData = await chargerPhotosDepuisAPI(userId);

      // Charger les followers et following
      const followersResponse = await apiClient.getUserFollowers(userId);
      const followingResponse = await apiClient.getUserFollowing(userId);

      const followersCount = followersResponse.data?.pagination?.total_items || 0;
      const followingCount = followingResponse.data?.pagination?.total_items || 0;

      const profilData = profilResponse.data;
      console.log('📋 Structure des données de profil reçues:', {
        keys: Object.keys(profilData || {}),
        data: profilData
      });

      if (profilData) {
        if (profilData.photo === null) {
          profilData.photo = '';
        }
        setCurrentUserId(userId);
        setFollowersCount(followersCount);
        setFollowingCount(followingCount);
        setProfil(profilData);
        setBio(profilData.bio || '');
        setVideos(videosData || []);
        setPhotos(photosData || []);
        console.log('✅ Profil mis à jour avec succès:', profilData.prenom, profilData.nom);
      } else {
        console.log('❌ Aucune donnée de profil reçue');
      }
    } catch (err) {
      console.error('❌ Erreur dans chargerDepuisAPI:', err);

      // Si l'erreur contient "Token invalide" ou est liée à l'authentification, déconnecter l'utilisateur
      if (err.message && (err.message.includes('Token invalide') || err.message.includes('non autorisé') || err.message.includes('unauthorized'))) {
        console.log('🔓 Token invalide détecté, déconnexion automatique...');
        setIsAuthenticated(false);
        await apiClient.logout();
        navigation.replace('Connexion');
        return;
      }

      if (chargementInitial) {
        Alert.alert('Erreur', `Impossible de charger la page. ${err.message || 'Veuillez réessayer.'}`);
      }
    } finally {
      setChargementReseau(false);
      setChargementInitial(false);
      setIsLoadingProfile(false);
    }
  }, [handleAuthenticationError, chargementInitial, chargerVideosDepuisAPI, chargerPhotosDepuisAPI, navigation, authUser, setIsAuthenticated]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await chargerDepuisAPI();
    setIsRefreshing(false);
  }, [chargerDepuisAPI]);

  // Suppression de ce useEffect qui cause des boucles - l'auth est gérée par AuthContext

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      
      const loadProfile = async () => {
        if (!authLoading && authUser && isMounted && chargementInitial) {
          // Charger seulement lors du chargement initial pour éviter les boucles
          await chargerDepuisAPI();
        } else if (isMounted) {
          setChargementInitial(false);
        }
      };
      
      loadProfile();
      
      return () => {
        isMounted = false;
      };
    }, [authLoading, authUser, chargementInitial])
  );

  const fetchAndShowList = useCallback(
    async (type) => {
      if (!currentUserId) {
        handleAuthenticationError();
        return;
      }
      setListLoading(true);
      setModalTitle(type === 'followers' ? 'Abonnés' : 'Abonnements');
      setShowListModal(true);
      setModalData([]);
      try {
        let response;
        if (type === 'followers') {
          response = await apiClient.getUserFollowers(currentUserId);
        } else {
          response = await apiClient.getUserFollowing(currentUserId);
        }

        if (response.error) throw new Error(response.error);

        const userData = response.data?.data || [];
        const listData = userData.map((user) => {
          if (user.photo === null) {
            user.photo = '';
          }
          return {
            id: user.id,
            photo: user.photo,
            prenom: user.prenom,
            nom: user.nom,
            badge_verified: user.badge_verified,
          };
        });
        setModalData(listData);
      } catch (err) {
        console.error('Erreur lors du chargement des listes:', err);
        Alert.alert('Erreur', 'Impossible de charger les listes pour le moment.');
        setShowListModal(false);
      } finally {
        setListLoading(false);
      }
    },
    [currentUserId, handleAuthenticationError]
  );

  const modifierPhotoProfil = useCallback(async () => {
    if (!currentUserId) {
      handleAuthenticationError();
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission refusée', 'Vous devez autoriser l\'accès à la galerie pour modifier votre photo de profil.');
      return;
    }
    const resultat = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!resultat.canceled && resultat.assets.length > 0) {
      const imageUri = resultat.assets[0].uri;
      try {
        // Upload vers Wasabi
        const publicUrl = await uploadPhotoProfilToWasabi(imageUri, currentUserId);

        if (!publicUrl) {
          throw new Error('Erreur de récupération de l\'URL publique Wasabi.');
        }

        // Mettre à jour le profil via l'API
        const response = await apiClient.updateUserProfile({ photo: publicUrl });

        if (response.error) {
          throw new Error(response.error);
        }

        // Mettre à jour le profil local
        setProfil(prev => (prev ? { ...prev, photo: publicUrl } : null));

        // ✅ NOUVEAU: Mettre à jour le contexte global d'authentification
        if (authUser) {
          setUser({ ...authUser, photo: publicUrl });
        }

        Alert.alert('Succès', 'Photo de profil mise à jour !');
      } catch (err) {
        console.error('Erreur lors de la mise à jour de la photo:', err);
        Alert.alert('Erreur', `Échec de l'envoi de la photo: ${err.message}`);
      }
    }
  }, [currentUserId, handleAuthenticationError, authUser, setUser]);

  const enregistrerBio = useCallback(async (newBio: string) => {
    if (!currentUserId) {
      handleAuthenticationError();
      return;
    }
    try {
      const response = await apiClient.updateUserProfile({ bio: newBio });
      if (response.error) {
        throw new Error(response.error);
      }
      setBio(newBio);
      setProfil(prev => (prev ? { ...prev, bio: newBio } : null));
      Alert.alert('Succès', 'Bio mise à jour !');
    } catch (err) {
      console.error('Erreur lors de la mise à jour de la bio:', err);
      Alert.alert('Erreur', `Impossible de mettre à jour la bio: ${err.message}`);
    }
  }, [currentUserId, handleAuthenticationError]);

  const seDeconnecter = useCallback(async () => {
    try {
      // Déconnexion via l'API client
      await apiClient.logout();

      // Mettre à jour le contexte Auth
      setUser(null);
      setToken(null);

      // Naviguer vers l'écran de connexion
      navigation.replace('Connexion');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de se déconnecter. ' + error.message);
    }
  }, [navigation, setUser, setToken]);

  const onVideoWatchedForThreshold = useCallback(async (videoId) => {
    try {
      const response = await apiClient.recordVideoView(videoId);
      if (response.error) {
        console.error('Erreur lors de l\'enregistrement de la vue:', response.error);
      } else {
        setVideos(prevVideos =>
          prevVideos.map(video =>
            video.id === videoId ? { ...video, view_count: video.view_count + 1 } : video
          )
        );
      }
    } catch (err) {
      console.error('Erreur lors de l\'enregistrement de la vue:', err);
    }
  }, []);

  // Fonction pour transformer les vidéos au format attendu par EcranDetailVideoProfil
  const transformVideosForDetail = useCallback((videosData) => {
    return videosData.map(video => ({
      ...video,
      auteur: {
        id: video.utilisateur_id,
        nom: video.nom || profil?.nom || '',
        prenom: video.prenom || profil?.prenom || '',
        username: video.username || profil?.username || '',
        photo: video.user_photo || profil?.photo || null,
        badge_verified: video.badge_verified ?? profil?.badge_verified ?? false,
      },
      coAuteur: video.co_author_id ? {
        id: video.co_author_id,
        nom: video.co_author_nom || '',
        prenom: video.co_author_prenom || '',
        username: video.co_author_username || '',
        photo: video.co_author_photo || null,
        badge_verified: video.co_author_badge_verified || false,
      } : null,
    }));
  }, [profil]);

  const handlePressVideoFullScreen = useCallback(
    (videoUrl, videoId, onVideoWatchedForThreshold) => {
      console.log('🎥 Navigating to EcranDetailVideoProfil with:', {
        videosCount: videos.length,
        videoId: videoId,
        userId: profil?.id,
      });
      
      const formattedVideos = transformVideosForDetail(videos);
      console.log('🎥 Formatted videos for detail:', formattedVideos.length, formattedVideos[0]);
      
      navigation.navigate('EcranDetailVideoProfil', {
        videos: formattedVideos,
        initialVideoId: videoId,
        userId: profil?.id,
        onVideoWatchedForThreshold: onVideoWatchedForThreshold,
      });
    },
    [videos, navigation, profil, transformVideosForDetail]
  );

  const partagerProfil = useCallback(async () => {
    if (!profil || !profil.username) {
      Alert.alert('Erreur', 'Impossible de partager le profil: nom d\'utilisateur manquant.');
      return;
    }
    const profileLink = Linking.createURL(`profile/${profil.username}`);
    try {
      await Share.share({
        message: `Découvrez le profil de ${profil.prenom} ${profil.nom} sur ChatWorld !\n${profileLink}`,
        url: profileLink,
        title: `Profil de ${profil.prenom} ${profil.nom}`,
      });
    } catch (error) {
      
      Alert.alert('Erreur', 'Impossible de partager le profil pour le moment.');
    }
  }, [profil]);

  const handleDeleteVideo = useCallback(async (videoId) => {
    try {
      const response = await apiClient.deleteVideo(videoId);
      if (response.error) {
        throw new Error(response.error);
      }
      setVideos(prevVideos => prevVideos.filter(video => video.id !== videoId));
      Alert.alert('Succès', 'Vidéo supprimée avec succès.');
    } catch (err) {
      console.error('Erreur lors de la suppression de la vidéo:', err);
      Alert.alert('Erreur', "La suppression de la vidéo a échoué. Veuillez réessayer.");
    }
  }, []);

  const handleDeletePhoto = useCallback(async (photoId) => {
    try {
      const response = await apiClient.deletePhoto(photoId);
      if (response.error) {
        throw new Error(response.error);
      }
      setPhotos(prevPhotos => prevPhotos.filter(photo => photo.id !== photoId));
      Alert.alert('Succès', 'Photo supprimée avec succès.');
    } catch (err) {
      console.error('Erreur lors de la suppression de la photo:', err);
      Alert.alert('Erreur', "La suppression de la photo a échoué. Veuillez réessayer.");
    }
  }, []);

  const handlePublishPress = useCallback(() => {
    setShowUploadModal(true);
  }, []);

  const onUploadVideoSuccess = useCallback(
    async (
      localVideoUri,
      localThumbnailUri,
      text,
      position,
      description
    ) => {
      setShowUploadModal(false);
      if (!profil) return;

      console.log('🚀 DEBUT UPLOAD VERS WASABI');
      console.log('📹 Video URI:', localVideoUri);  
      console.log('🖼️ Thumbnail URI:', localThumbnailUri);

      try {
        // Vérification que profil existe
        if (!profil) {
          console.error('❌ PROFIL MANQUANT');
          Alert.alert('Erreur', 'Profil utilisateur non trouvé');
          return;
        }

        // UPLOAD RÉEL VERS WASABI
        const timestamp = Date.now();
        const tempVideoId = uuidv4(); // Pour la base de données
        const fileIdentifier = timestamp.toString(); // Pour nommer les fichiers sur Wasabi
        
        // 1. Upload vidéo vers Wasabi
        console.log('📤 Upload vidéo...');
        const videoWasabiUrl = await uploadVideoToWasabi(localVideoUri, fileIdentifier);
        console.log('✅ Vidéo uploadée:', videoWasabiUrl);
        
        // La miniature est maintenant uploadée par le backend directement
        console.log('ℹ️ La miniature sera traitée par le backend via l\'API');

        const newVideoItem = {
          id: tempVideoId,
          utilisateur_id: profil.id,
          url: videoWasabiUrl, // URL WASABI réelle
          description: description,
          date_creation: new Date().toISOString(),
          thumbnail_url: null, // Sera mise à jour depuis l'API response
          thumbnail_text: text,
          thumbnail_text_position: position,
          view_count: 0,
          comment_count: 0,
          auteur: {
            id: profil.id,
            prenom: profil.prenom,
            nom: profil.nom,
            photo: profil.photo,
            badge_verified: profil.badge_verified,
            username: profil.username,
          },
          coAuteur: null,
        };

        setVideos(prevVideos => [newVideoItem, ...prevVideos]);
        setActiveTab('videos');

      } catch (error) {
        console.error('❌ ERREUR UPLOAD WASABI:', error);
        Alert.alert('Erreur', 'Impossible d\'uploader la vidéo. Réessayez.');
        return;
      }

      // Recharger avec retry logic pour s'assurer que les données sont synchronisées
      const rechargerAvecRetry = async (tentatives = 0) => {
        const maxTentatives = 3;
        const delai = Math.min(5000 * (tentatives + 1), 15000); // 5s, 10s, 15s max
        
        setTimeout(async () => {
          try {
            console.log(`🔄 Tentative ${tentatives + 1} de rechargement après upload vidéo...`);
            await chargerDepuisAPI();
            
            // Vérifier si la vidéo est bien présente dans les données rechargées
            const userId = authUser?.id;
            if (userId) {
              try {
                const videosData = await chargerVideosDepuisAPI(userId);
                // S'assurer que videosData est un tableau
                const videosArray = Array.isArray(videosData) ? videosData : [];
                const videoTrouvee = videosArray.find((v: any) => 
                  v.description === description && 
                  v.thumbnail_text === text
                );
                
                if (!videoTrouvee && tentatives < maxTentatives - 1) {
                  console.log(`⚠️ Vidéo non trouvée, retry dans ${delai/1000}s...`);
                  rechargerAvecRetry(tentatives + 1);
                } else {
                  console.log('✅ Vidéo confirmée dans les données');
                }
              } catch (videoError) {
                console.error('❌ Erreur lors de la vérification de la vidéo:', videoError);
                if (tentatives < maxTentatives - 1) {
                  rechargerAvecRetry(tentatives + 1);
                }
              }
            }
          } catch (error) {
            console.error('❌ Erreur lors du rechargement:', error);
            if (tentatives < maxTentatives - 1) {
              rechargerAvecRetry(tentatives + 1);
            }
          }
        }, delai);
      };
      
      rechargerAvecRetry();
    },
    [chargerDepuisAPI, chargerVideosDepuisAPI, profil, authUser]
  );

  const onUploadPhotoSuccess = useCallback(
    async (uploadedPhotoUrls, description) => {
      setShowUploadModal(false);
      if (!profil) return;

      setActiveTab('photos');

      // Attendre un petit délai puis recharger une seule fois
      setTimeout(async () => {
        try {
          console.log('🔄 Rechargement simple après upload photo...');
          await chargerDepuisAPI();
          console.log('✅ Rechargement terminé après upload photo');
        } catch (error) {
          console.error('❌ Erreur lors du rechargement:', error);
        }
      }, 1000);
    },
    [chargerDepuisAPI, profil]
  );

  // Fonction pour gérer les produits utilisateur - supprimée pour éviter les boucles infinies

  // Charger les produits lorsque l'onglet boutique est actif pour la première fois
  useEffect(() => {
    if (activeTab === 'boutique' && currentUserId && userProducts.length === 0) {
      const loadProducts = async () => {
        try {
          await fetchMyProducts();
        } catch (error) {
          console.error('Erreur lors du chargement des produits:', error);
        }
      };
      loadProducts();
    }
  }, [activeTab, currentUserId, userProducts.length, fetchMyProducts]);

  // Mettre à jour les produits utilisateur quand les produits globaux changent
  useEffect(() => {
    if (currentUserId && products.length > 0) {
      const userProds = products.filter(p => p.user_id === currentUserId);
      setUserProducts(userProds);
    }
  }, [products, currentUserId]);


  const getPublicImageUrl = useCallback((imagePath) => {
    if (!imagePath) {
      
      return "https://placehold.co/100x100/A55EEA/fff?text=Default+Product";
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    // Pour le moment, retourner l'URL telle quelle
    // TODO: Implémenter la gestion des URLs avec le nouveau système
    return imagePath;
  }, []);

  const handleProductPress = (product) => {
    setSelectedProduct(product);
    setShowProductModal(true);
  };

  const handleProductInterested = (productId) => {
    // Cette fonction sera appelée depuis le modal, mais comme c'est le produit de l'utilisateur lui-même,
    // on peut juste fermer le modal
    setShowProductModal(false);
  };

  const renderProductItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.photoCard, { width: ITEM_SIZE, height: ITEM_HEIGHT }]}
      onPress={() => handleProductPress(item)}
    >
      <Image
        source={{ uri: getPublicImageUrl(item.photoUri) }}
        style={styles.photoImage}
      />
      <View style={styles.productOverlay}>
        <Text style={styles.productName} numberOfLines={1}>{item.nom}</Text>
        <Text style={styles.productPrice}>{item.prix.toFixed(2)} €</Text>
        <Text style={styles.productStock}>Stock: {item.stock}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderVideoItem = ({ item }) => {
    console.log('🎥 Rendu vidéo item:', { 
      id: item.id, 
      thumbnail_url: item.thumbnail_url, 
      videoUrl: item.url 
    });
    
    return (
      <CarteVideo
        videoId={item.id}
        videoUrl={item.url}
        videoDescription={item.description}
        thumbnailUrl={item.thumbnail_url}
        thumbnailText={item.thumbnail_text}
        thumbnailTextPosition={item.thumbnail_text_position}
        style={[styles.videoCard, { width: ITEM_SIZE, height: ITEM_HEIGHT }]}
        onPressFullScreen={handlePressVideoFullScreen}
        onVideoWatchedForThreshold={onVideoWatchedForThreshold}
        showDeleteOption={true}
        onDelete={handleDeleteVideo}
        viewsCount={item.view_count}
        commentsCount={item.comment_count}
      />
    );
  };

  const renderPhotoItem = ({ item }) => {
    // LOGIQUE BRUTALE ET SIMPLE - comme EcranAutreProfilUtilisateur
    let photoUrl = item.url;
    
    // Si on a plusieurs URLs, prendre la première
    if (item.urls && Array.isArray(item.urls) && item.urls.length > 0) {
      photoUrl = item.urls[0];
    }
    
    // Si pas d'URL complète, construire l'URL Wasabi
    if (photoUrl && !photoUrl.startsWith('http')) {
      // Nettoyer les slashes doubles
      photoUrl = photoUrl.replace(/^\/+/, '');
      // Construire l'URL Wasabi finale
      photoUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/photos/${photoUrl}`;
    }

    return (
      <TouchableOpacity
        style={[styles.photoCard, { width: ITEM_SIZE, height: ITEM_HEIGHT }]}
        onPress={() => navigation.navigate('EcranDetailPhoto', {
          initialPhoto: item,
          userId: profil?.id,
        })}
        onLongPress={() => Alert.alert(
          "Supprimer la photo",
          "Êtes-vous sûr de vouloir supprimer cette photo ?",
          [
            { text: "Annuler", style: "cancel" },
            { text: "Supprimer", onPress: () => handleDeletePhoto(item.id) },
          ]
        )}
      >
        <Image
          source={{ uri: photoUrl }}
          style={styles.photoImage}
          defaultSource={require('../assets/default.png')}
          onLoadStart={() => console.log('🔄 DEBUT CHARGEMENT PHOTO:', photoUrl)}
          onLoad={() => console.log('✅ PHOTO CHARGEE:', photoUrl)}
          onError={(e) => {
            console.error('❌ ERREUR PHOTO:', photoUrl, 'Erreur:', e.nativeEvent?.error);
            console.log('🔍 Item complet:', JSON.stringify(item, null, 2));
          }}
        />
        {item.urls && item.urls.length > 1 && (
          <View style={styles.carouselIconContainer}>
            <MaterialIcons name="collections" size={24} color="#fff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmptyList = () => {
    if (chargementInitial) return null;
    return (
      <View style={styles.center}>
        <Text style={styles.noVideosText}>
          {activeTab === 'videos'
            ? "Vous n'avez pas encore publié de vidéos."
            : activeTab === 'photos'
            ? "Vous n'avez pas encore publié de photos."
            : "Vous n'avez pas encore de produits dans votre boutique."
          }
        </Text>
        <Text style={styles.refreshHintText}>
          💡 Si vous venez de publier, tirez vers le bas pour actualiser ou appuyez sur le bouton ↻
        </Text>
      </View>
    );
  };

  if (chargementInitial) {
    return <ProfileSkeleton />;
  }

  const ListHeader = () => (
    <>
      {profil ? (
        <SafeAreaView style={styles.safeArea}>
          {Platform.OS === 'android' && <View style={styles.androidStatusBarSpacer} />}
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={modifierPhotoProfil} style={styles.photoContainer}>
              <Image source={getProfilePhotoSource(profil.photo)} style={styles.photo} />
              <Text style={styles.modifierTexte}>Modifier</Text>
            </TouchableOpacity>
            <View style={styles.nameContainer}>
              <Text style={styles.nom}>{String(profil.prenom || '')} {String(profil.nom || '')}</Text>
              {profil.badge_verified && <Image source={require('../assets/badge_bleu.png')} style={styles.verifiedBadgeImage} />}
            </View>
            <Text style={styles.emailText}>{profil.email}</Text>
            <View style={styles.proStatusContainer}>
              <Text style={styles.proStatusLabel}>Statut : </Text>
              <Text style={styles.proStatusValue}>
                {profil.is_pro ? 'Compte Professionnel' : 'Compte Standard'}
              </Text>
              {profil.is_pro && profil.categorie_pro && (
                <Text style={styles.proCategoryValue}> ({profil.categorie_pro})</Text>
              )}
            </View>
            <View style={styles.followCountsContainer}>
              <TouchableOpacity style={styles.followCountItem} onPress={() => fetchAndShowList('followers')}>
                <Text style={styles.followCountNumber}>{followersCount}</Text>
                <Text style={styles.followCountLabel}>Abonnés</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.followCountItem} onPress={() => fetchAndShowList('following')}>
                <Text style={styles.followCountNumber}>{followingCount}</Text>
                <Text style={styles.followCountLabel}>Abonnements</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.infoContainer}>
              <View style={styles.bioDisplayContainer}>
                <Text style={styles.infoBio}>{profil.bio || 'Pas de bio.'}</Text>
                <TouchableOpacity onPress={() => setShowBioModal(true)} style={styles.editBioButton}>
                  <Text style={styles.editBioButtonText}>Modifier la bio</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.profileActionsRow}>
              <TouchableOpacity style={styles.iconButton} onPress={handlePublishPress}>
                <MaterialIcons name="publish" size={24} color="#fff" />
                <Text style={styles.iconButtonText}>Publier</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconButton} onPress={partagerProfil} disabled={!profil || !profil.username}>
                <MaterialIcons name="share" size={24} color="#fff" />
                <Text style={styles.iconButtonText}>Partager</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('Parametres')}>
                <MaterialIcons name="settings" size={24} color="#fff" />
                <Text style={styles.iconButtonText}>Paramètres</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.logoutButtonGrid} onPress={seDeconnecter}>
                <Text style={styles.logoutButtonGridText}>Se déconnecter</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'videos' && styles.activeTab]}
                onPress={() => setActiveTab('videos')}
              >
                <Text style={[styles.tabText, activeTab === 'videos' && styles.activeTabText]}>
                  Vidéos ({videos.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'photos' && styles.activeTab]}
                onPress={() => setActiveTab('photos')}
              >
                <Text style={[styles.tabText, activeTab === 'photos' && styles.activeTabText]}>
                  Photos ({photos.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'boutique' && styles.activeTab]}
                onPress={() => setActiveTab('boutique')}
              >
                <Text style={[styles.tabText, activeTab === 'boutique' && styles.activeTabText]}>
                  Boutique ({userProducts.length})
                </Text>
              </TouchableOpacity>
              
            </View>
          </View>
        </SafeAreaView>
      ) : (
        <View style={styles.center}>
          {chargementInitial || chargementReseau ? (
            <ActivityIndicator size="large" color="#007AFF" />
          ) : (
            <>
              <Text style={styles.errorText}>Impossible de charger le profil.</Text>
              <TouchableOpacity onPress={chargerDepuisAPI} style={styles.retryButton}>
                <Text style={styles.retryButtonText}>Réessayer</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </>
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={styles.container.backgroundColor} />
      <FlatList
        key={`${NUM_COLUMNS}-${activeTab}`}
        ref={flatListRef}
        data={activeTab === 'videos' ? videos : activeTab === 'photos' ? photos : userProducts}
        keyExtractor={item => item.id.toString()}
        renderItem={activeTab === 'videos' ? renderVideoItem : activeTab === 'photos' ? renderPhotoItem : renderProductItem}
        numColumns={NUM_COLUMNS}
        columnWrapperStyle={NUM_COLUMNS > 1 ? { paddingHorizontal: HORIZONTAL_PADDING, justifyContent: 'flex-start' } : null}
        contentContainerStyle={styles.videoGrid}
        style={{ backgroundColor: '#1a001a', flex: 1 }}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={renderEmptyList()}
        removeClippedSubviews={true}
        initialNumToRender={NUM_COLUMNS * 3}
        maxToRenderPerBatch={NUM_COLUMNS * 2}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#bb33ff']}
            tintColor={'#bb33ff'}
          />
        }
      />
      <Modal animationType="slide" transparent={true} visible={showListModal} onRequestClose={() => setShowListModal(false)}>
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{modalTitle}</Text>
              <TouchableOpacity onPress={() => setShowListModal(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>X</Text>
              </TouchableOpacity>
            </View>
            {listLoading ? (
              <ActivityIndicator size="large" color="#bb33ff" style={styles.listLoadingIndicator} />
            ) : modalData.length === 0 ? (
              <Text style={styles.noDataText}>Aucun {modalTitle.toLowerCase()} trouvé.</Text>
            ) : (
              <FlatList
                data={modalData}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.listItem} onPress={() => {
                    setShowListModal(false);
                    navigation.push('AutreProfilUtilisateur', { userId: item.id });
                  }}>
                    <Image source={getProfilePhotoSource(item.photo)} style={styles.listItemPhoto} />
                    <View style={styles.listItemNameContainer}>
                      <Text style={styles.listItemText}>{String(item.prenom || '')} {String(item.nom || '')}</Text>
                      {item.badge_verified && <Image source={require('../assets/badge_bleu.png')} style={styles.listItemVerifiedBadge} />}
                    </View>
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ width: '100%' }}
              />
            )}
          </View>
        </SafeAreaView>
      </Modal>
      <Modal
        animationType="slide"
        transparent={false}
        visible={showUploadModal}
        onRequestClose={() => setShowUploadModal(false)}
      >
        <EcranUploadVideo
          onClose={() => setShowUploadModal(false)}
          onUploadSuccess={onUploadVideoSuccess}
          onPhotoUploadSuccess={onUploadPhotoSuccess}
        />
      </Modal>
      
      <ProductDetailsModal
        visible={showProductModal}
        product={selectedProduct}
        onClose={() => setShowProductModal(false)}
        onInterested={handleProductInterested}
        getPublicImageUrl={getPublicImageUrl}
        isCurrentUserSeller={true}
      />

      <BioEditorModal
        visible={showBioModal}
        initialBio={bio}
        onClose={() => setShowBioModal(false)}
        onSave={enregistrerBio}
      />
    </>
  );
};

export default EcranProfil;