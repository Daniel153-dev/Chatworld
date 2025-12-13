// EcranDetailPhoto.tsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Image, SafeAreaView, StatusBar, FlatList, ActivityIndicator, Alert, TouchableOpacity, RefreshControl, ScrollView, NativeScrollEvent, NativeSyntheticEvent, Modal } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import 'moment/locale/fr';
import apiClient from '../src/apiClient';
import UniversalCommentsModal from '../components/UniversalCommentsModal';
import CollaborationPhotoModal from './CollaborationPhotoModal';
import RatingGauge from './RatingGauge';
import { ViewTracker } from '../components/ViewTracker';
import RatingStars from './RatingStars';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import ReportPhotoModal from '../filactu_fonction/ReportPhotoModal';
import SponsorVideoModal from '../filactu_fonction/SponsorVideoModal';

// Importation du fichier de style séparé
import styles from './EcranDetailPhotoStyle';


// Ce useEffect doit être placé dans le composant principal, après les hooks d’état :
//
//   useEffect(() => {
//     if (showCollaborationModal) {
//       console.log('photoAuthorId:', userProfile?.id, 'currentUserId:', currentUserId);
//     }
//   }, [showCollaborationModal, userProfile?.id, currentUserId]);

// Place ce bloc juste après tous les useState/useRef du composant principal !

moment.locale('fr');

const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

const formatCount = (count: number) => {
    if (count >= 1000) {
        return (count / 1000).toFixed(1) + 'K';
    }
    return count;
};

// Définition des interfaces pour les photos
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
  total_rating: number;
  rating_count: number;
  is_sponsored?: boolean;
  sponsored_until?: string | null;
  // Données utilisateur intégrées
  nom?: string;
  prenom?: string;
  username?: string;
  user_photo?: string;
  badge_verified?: boolean;
  // Données co-auteur
  co_author_id?: string | null;
  co_author_nom?: string | null;
  co_author_prenom?: string | null;
  co_author_username?: string | null;
  co_author_photo?: string | null;
  co_author_badge_verified?: boolean;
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

// Fonction utilitaire pour la photo de profil - maintenant importée depuis utils

// Composant PhotoPostItem
const PhotoPostItem = ({ item, userProfile, navigation, openCommentsModal, openCollaborationModal, isMyPhoto, currentUserId, onPhotoViewIncremented, onRatePhoto, userRating, onReportPhoto, onDeletePhoto, onSponsorPhoto }: {
  item: PhotoItem;
  userProfile: UserProfile | null;
  navigation: any;
  openCommentsModal: (photoId: string) => void;
  openCollaborationModal: (photoId: string) => void;
  isMyPhoto: boolean;
  currentUserId: string | null;
  onPhotoViewIncremented: (photoId: string) => void;
  onRatePhoto: (photoId: string, rating: number) => Promise<void>;
  userRating?: number;
  onReportPhoto: (photoId: string, creatorId: string | undefined) => void;
  onDeletePhoto?: (photoId: string) => void;
  onSponsorPhoto?: (photoId: string) => void;
}) => {
  // État pour gérer le carrousel de photos
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  // État pour le modal de suppression
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Préparer la liste des images (carrousel ou image unique)
  const images = item.urls && item.urls.length > 0 ? item.urls : [item.url];
  
  return (
    <ViewTracker
      itemId={item.id}
      itemType="photo"
      userId={currentUserId}
      onViewIncremented={onPhotoViewIncremented}
      style={styles.photoContainer}
    >
      <View style={styles.photoPost}>
        {/* Header du post avec profil utilisateur et co-auteur */}
        <View style={styles.photoHeader}>
          <View style={styles.authorsContainer}>
            {/* Auteur principal */}
            <TouchableOpacity
              style={[styles.profileSection, { flexDirection: 'row', alignItems: 'center', marginRight: 2 }]}
              onPress={() => {
                if (item.utilisateur_id) {
                  navigation.navigate('AutreProfilUtilisateur', { userId: item.utilisateur_id });
                }
              }}
            >
              <Image
                source={getProfilePhotoSource(item.user_photo || null)}
                style={styles.profilePhoto}
              />
              <View style={styles.profileInfo}>
                <View style={styles.nameContainer}>
                  <Text style={styles.userName}>
                    {item.prenom} {item.nom}
                  </Text>
                  {item.badge_verified && (
                    <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                  )}
                </View>
                <Text style={styles.postDate}>
                  {moment(item.date_creation).fromNow()}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Co-auteur s'il existe */}
            {(item as any).co_author_id && (
              <>
                <Text style={[styles.collaborationText, { marginHorizontal: 2 }]}>ft.</Text>
                <TouchableOpacity
                  style={[styles.coAuthorSection, { flexDirection: 'row', alignItems: 'center', marginLeft: -2 }]}
                  onPress={() => {
                    if ((item as any).co_author_id) {
                      navigation.navigate('AutreProfilUtilisateur', { userId: (item as any).co_author_id });
                    }
                  }}
                >
                  <Image
                    source={getProfilePhotoSource((item as any).co_author_photo || null)}
                    style={styles.coAuthorPhoto}
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
                    <Text
                      style={[styles.coAuthorName, { flexShrink: 1 }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {(item as any).co_author_prenom} {(item as any).co_author_nom}
                    </Text>
                    {(item as any).co_author_badge_verified && (
                      <Image
                        source={VERIFIED_BADGE}
                        style={{
                          width: 16,
                          height: 16,
                          marginLeft: 4,
                          flexShrink: 0
                        }}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Badge Sponsorisé */}
        {item.is_sponsored && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: 'rgba(255, 215, 0, 0.15)',
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 6,
            marginHorizontal: 15,
            marginTop: 8,
            marginBottom: 8,
            alignSelf: 'flex-start',
            borderWidth: 1,
            borderColor: 'rgba(255, 215, 0, 0.3)',
          }}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={{ color: '#FFD700', fontSize: 12, fontWeight: '600', marginLeft: 6 }}>Sponsorisé</Text>
          </View>
        )}

        {/* Photos - Carrousel ou image unique */}
        <View style={styles.photoContainer}>
          {images.length > 1 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
                const slideWidth = event.nativeEvent.layoutMeasurement.width;
                const index = Math.floor(event.nativeEvent.contentOffset.x / slideWidth);
                setCurrentImageIndex(index);
              }}
              style={styles.photoScrollView}
            >
              {images.map((imageUrl, index) => (
                <Image
                  key={index}
                  source={{ uri: imageUrl }}
                  style={styles.photoImage}
                  resizeMode="contain"
                />
              ))}
            </ScrollView>
          ) : (
            <Image
              source={{ uri: images[0] }}
              style={styles.photoImage}
              resizeMode="contain"
            />
          )}

          {/* Bouton menu (...) en haut à droite si c'est ma photo */}
          {isMyPhoto && (
            <TouchableOpacity
              onPress={() => setShowDeleteModal(true)}
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                borderRadius: 20,
                padding: 8,
                zIndex: 10
              }}
            >
              <Ionicons name="ellipsis-horizontal" size={24} color="#fff" />
            </TouchableOpacity>
          )}

          {/* Indicateurs de diapositives si plusieurs images */}
          {images.length > 1 && (
            <View style={styles.pagination}>
              {images.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.paginationDot,
                    index === currentImageIndex && styles.paginationDotActive
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Système de notation avec étoiles */}
        <View style={styles.ratingContainer}>
          <RatingStars
            photoId={item.id}
            currentRating={item.rating_count > 0 ? item.total_rating / item.rating_count : 0}
            ratingCount={item.rating_count}
            userRating={userRating}
            onRate={onRatePhoto}
            disabled={isMyPhoto} // Désactiver si c'est la photo de l'utilisateur
          />
        </View>

        {/* Actions avec icônes - Style FilActu */}
        <View style={styles.footer}>
          <View style={styles.actions}>
            <View style={styles.actionItem}>
              <Ionicons name="eye-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>{formatCount(item.view_count || 0)}</Text>
            </View>

            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => openCommentsModal(item.id)}
            >
              <Ionicons name="chatbox-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>{formatCount(item.comment_count || 0)}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => onReportPhoto(item.id, item.utilisateur_id)}
            >
              <Ionicons name="flag-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>Signaler</Text>
            </TouchableOpacity>

            {isMyPhoto && !item.co_author_id && (
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => openCollaborationModal(item.id)}
              >
                <Ionicons name="people-outline" size={24} color="#fff" />
              </TouchableOpacity>
            )}

            {isMyPhoto && !item.is_sponsored && (
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => onSponsorPhoto && onSponsorPhoto(item.id)}
              >
                <Ionicons name="star-outline" size={24} color="#ffd700" />
                <Text style={{ color: '#ffd700', fontSize: 12, marginLeft: 4 }}>Sponsoriser</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Description */}
          {item.description && (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          {/* Date de publication */}
          <Text style={styles.date}>
            {new Date(item.date_creation).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </Text>
        </View>
      </View>

      {/* Modal de suppression */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <View style={{
            backgroundColor: '#2a0a3a',
            borderRadius: 15,
            padding: 20,
            width: '80%',
            maxWidth: 400
          }}>
            <Text style={{
              color: '#fff',
              fontSize: 18,
              fontWeight: 'bold',
              marginBottom: 15,
              textAlign: 'center'
            }}>
              Supprimer la photo
            </Text>

            <Text style={{
              color: '#ccc',
              fontSize: 14,
              marginBottom: 20,
              textAlign: 'center'
            }}>
              Êtes-vous sûr de vouloir supprimer cette photo ? Cette action est irréversible.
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
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                  Annuler
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  backgroundColor: '#d32f2f',
                  padding: 15,
                  borderRadius: 10,
                  marginLeft: 10,
                  alignItems: 'center'
                }}
                onPress={() => {
                  setShowDeleteModal(false);
                  if (onDeletePhoto) {
                    onDeletePhoto(item.id);
                  }
                }}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: 'bold' }}>
                  Supprimer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ViewTracker>
  );
};

const EcranDetailPhoto = ({ route, navigation }: NativeStackScreenProps<TypeNavigation, 'EcranDetailPhoto'>) => {
    const { initialPhoto, userId, highlightComment } = route.params;
    const { user: authUser } = useAuth();
    const [photos, setPhotos] = useState<PhotoItem[]>([]);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const mainFlatListRef = useRef<FlatList>(null);
    const currentUserId = authUser?.id || null;

    const [showCommentsModal, setShowCommentsModal] = useState(false);
    const [selectedPhotoId, setSelectedPhotoId] = useState('');
    const [showCollaborationModal, setShowCollaborationModal] = useState(false);
    const [selectedPhotoForCollab, setSelectedPhotoForCollab] = useState('');
    const [userRatings, setUserRatings] = useState<{[photoId: string]: number}>({});
    const [showReportPhotoModal, setShowReportPhotoModal] = useState(false);
    const [photoToReportId, setPhotoToReportId] = useState<string | null>(null);
    const [photoToReportCreatorId, setPhotoToReportCreatorId] = useState<string | null>(null);
    const [showSponsorModal, setShowSponsorModal] = useState(false);
    const [photoToSponsorId, setPhotoToSponsorId] = useState<string | null>(null);

    // DEBUG : log des IDs lors de l’ouverture de la modale de collaboration
    useEffect(() => {
      if (showCollaborationModal) {
        console.log('photoAuthorId:', userProfile?.id, 'currentUserId:', currentUserId);
      }
    }, [showCollaborationModal, userProfile?.id, currentUserId]);

    // L'ID utilisateur est maintenant récupéré directement du contexte Auth

    const fetchPostsAndProfile = useCallback(async () => {
        try {
            setRefreshing(true);

            // Requête pour les photos en utilisant la méthode correcte d'apiClient
            if (!userId) return;
            const photosResponse = await apiClient.getUserPhotos(userId);
            console.log('📸 EcranDetailPhoto - Réponse photos:', photosResponse);
            if (photosResponse.error) {
                throw new Error(photosResponse.error);
            }
            // L'API retourne maintenant directement le tableau dans response.data
            const photosData = photosResponse.data || [];
            console.log('📸 EcranDetailPhoto - Photos chargées:', photosData.length);
            if (photosData.length > 0) {
                console.log('📸 EcranDetailPhoto - Première photo exemple:', {
                    id: photosData[0].id,
                    nom: photosData[0].nom,
                    prenom: photosData[0].prenom,
                    badge_verified: photosData[0].badge_verified,
                    url: photosData[0].url
                });
            }
            setPhotos(photosData);

            // Requête pour le profil de l'utilisateur
            const userResponse = await apiClient.getUserById(userId);
            console.log('👤 EcranDetailPhoto - Réponse profil utilisateur:', userResponse);
            if (userResponse.error) {
                throw new Error(userResponse.error);
            }
            console.log('👤 EcranDetailPhoto - Profil utilisateur chargé:', {
                id: userResponse.data?.id,
                nom: userResponse.data?.nom,
                prenom: userResponse.data?.prenom,
                badge_verified: userResponse.data?.badge_verified
            });
            setUserProfile(userResponse.data);

            // Charger les notes utilisateur pour chaque photo
            if (currentUserId && photosData.length > 0) {
                await loadUserRatings(photosData);
            }

        } catch (err: any) {
            console.error("Erreur lors du chargement des données:", err.message);
            Alert.alert("Erreur", "Impossible de charger les publications de l'utilisateur.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [userId, currentUserId]);

    const loadUserRatings = useCallback(async (photosData: PhotoItem[]) => {
        if (!currentUserId) return;

        const ratings: {[photoId: string]: number} = {};

        for (const photo of photosData) {
            try {
                const ratingResponse = await apiClient.getUserPhotoRating(photo.id);
                if (!ratingResponse.error && ratingResponse.data?.rating) {
                    ratings[photo.id] = ratingResponse.data.rating;
                }
            } catch (error) {
                console.error(`Erreur lors du chargement de la note pour la photo ${photo.id}:`, error);
            }
        }

        setUserRatings(ratings);
    }, [currentUserId]);

    const onRefresh = useCallback(() => {
        fetchPostsAndProfile();
    }, [fetchPostsAndProfile]);

    const onCommentAdded = useCallback((photoId: string) => {
        console.log('📈 onCommentAdded called for photoId:', photoId);
        // ✅ CORRECTION INTELLIGENTE: Incrément local pour UI réactive + refetch pour sync backend
        setPhotos(prevPhotos =>
            prevPhotos.map(photo => {
                if (photo.id === photoId) {
                    const currentCount = Number(photo.comment_count) || 0;
                    const newCount = currentCount + 1;
                    console.log('📊 Updating comment count for photo:', photoId, 'from', photo.comment_count, 'to', newCount);
                    return { ...photo, comment_count: newCount };
                }
                return photo;
            })
        );
        
        // Refetch les données après 2 secondes pour synchroniser avec le backend
        setTimeout(() => {
            console.log('🔄 Syncing photo data with backend after comment...');
            // Le refetch se fera naturellement lors de la navigation ou actualisation
        }, 2000);
    }, []);

    const onCommentDeleted = useCallback((photoId: string) => {
        console.log('📉 onCommentDeleted called for photoId:', photoId);
        setPhotos(prevPhotos =>
            prevPhotos.map(photo => {
                if (photo.id === photoId) {
                    const currentCount = Number(photo.comment_count) || 0;
                    const newCount = Math.max(0, currentCount - 1);
                    console.log('📊 Updating comment count for photo:', photoId, 'from', photo.comment_count, '(type:', typeof photo.comment_count, ') to', newCount);
                    return { ...photo, comment_count: newCount };
                }
                return photo;
            })
        );
    }, []);

    const onPhotoViewIncremented = useCallback((photoId: string) => {
        setPhotos(prevPhotos =>
            prevPhotos.map(photo =>
                photo.id === photoId ? { ...photo, view_count: photo.view_count + 1 } : photo
            )
        );
    }, []);

    const handleRatePhoto = useCallback(async (photoId: string, rating: number) => {
        if (!currentUserId) {
            Alert.alert("Connexion requise", "Vous devez être connecté pour noter une photo.");
            return;
        }

        try {
            const response = await apiClient.ratePhoto(photoId, rating);
            if (response.error) {
                throw new Error(response.error);
            }

            // Mettre à jour la note utilisateur localement
            setUserRatings(prev => ({
                ...prev,
                [photoId]: rating
            }));

            // Mettre à jour les données de la photo avec les nouvelles statistiques
            if (response.data) {
                setPhotos(prevPhotos =>
                    prevPhotos.map(photo =>
                        photo.id === photoId
                            ? {
                                ...photo,
                                total_rating: response.data.total_rating || photo.total_rating,
                                rating_count: response.data.rating_count || photo.rating_count
                              }
                            : photo
                    )
                );
            }

            Alert.alert("Merci !", `Vous avez donné ${rating} étoile${rating > 1 ? 's' : ''} à cette photo.`);
        } catch (error: any) {
            console.error("Erreur lors de la notation:", error);
            Alert.alert("Erreur", "Impossible de noter la photo. Veuillez réessayer.");
        }
    }, [currentUserId]);

    const openCommentsModal = (photoId: string) => {
        setSelectedPhotoId(photoId);
        setShowCommentsModal(true);
    };

    const openCollaborationModal = useCallback((photoId: string) => {
        console.log('🤝 EcranDetailPhoto - ouverture modal collaboration:', {
            photoId: photoId,
            photoId_type: typeof photoId,
            photoId_length: photoId?.length
        });
        setSelectedPhotoForCollab(photoId);
        setShowCollaborationModal(true);
    }, []);

    const handleReportPhoto = useCallback((photoId: string, creatorId: string | undefined) => {
        setPhotoToReportId(photoId);
        setPhotoToReportCreatorId(creatorId || null);
        setShowReportPhotoModal(true);
    }, []);

    const handleDeletePhoto = useCallback(async (photoId: string) => {
        try {
            const response = await apiClient.deletePhoto(photoId);
            if (response.error) {
                throw new Error(response.error);
            }

            // Remove from local state
            setPhotos(prevPhotos => prevPhotos.filter(photo => photo.id !== photoId));

            Alert.alert('Succès', 'Photo supprimée avec succès.');

            // If no more photos, go back
            if (photos.length <= 1) {
                navigation.goBack();
            }
        } catch (err: any) {
            console.error('Erreur lors de la suppression de la photo:', err);
            Alert.alert('Erreur', "La suppression de la photo a échoué. Veuillez réessayer.");
        }
    }, [photos, navigation]);

    const handleCloseReportPhotoModal = useCallback(() => {
        setShowReportPhotoModal(false);
        setPhotoToReportId(null);
        setPhotoToReportCreatorId(null);
    }, []);

    const handleSponsorPhoto = useCallback((photoId: string) => {
        setPhotoToSponsorId(photoId);
        setShowSponsorModal(true);
    }, []);

    const handleSponsorSuccess = useCallback(async () => {
        setShowSponsorModal(false);
        setPhotoToSponsorId(null);
        // Rafraîchir les photos pour afficher le badge sponsorisé
        await fetchPostsAndProfile();
    }, [fetchPostsAndProfile]);

    useEffect(() => {
        fetchPostsAndProfile();
    }, [fetchPostsAndProfile]);

    useEffect(() => {
        if (photos.length > 0 && initialPhoto) {
            const initialIndex = photos.findIndex(p => p.id === initialPhoto.id);
            if (initialIndex !== -1) {
                setTimeout(() => {
                    mainFlatListRef.current?.scrollToIndex({ index: initialIndex, animated: false, viewPosition: 0 });
                }, 100);
            }
        }
    }, [photos, initialPhoto]);

    // Ouvrir automatiquement le modal des commentaires si highlightComment est présent
    useEffect(() => {
        if (highlightComment && initialPhoto && photos.length > 0) {
            setTimeout(() => {
                setSelectedPhotoId(initialPhoto.id);
                setShowCommentsModal(true);
            }, 500); // Délai pour s'assurer que la navigation est complète
        }
    }, [highlightComment, initialPhoto, photos]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#bb33ff" />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#000" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={28} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Photos</Text>
            </View>
            <FlatList
                ref={mainFlatListRef}
                data={photos}
                renderItem={({ item }) => (
                    <PhotoPostItem
                        item={item}
                        userProfile={userProfile}
                        navigation={navigation}
                        openCommentsModal={openCommentsModal}
                        openCollaborationModal={openCollaborationModal}
                        isMyPhoto={item.utilisateur_id === currentUserId}
                        currentUserId={currentUserId}
                        onPhotoViewIncremented={onPhotoViewIncremented}
                        onRatePhoto={handleRatePhoto}
                        userRating={userRatings[item.id]}
                        onReportPhoto={handleReportPhoto}
                        onDeletePhoto={handleDeletePhoto}
                        onSponsorPhoto={handleSponsorPhoto}
                    />
                )}
                keyExtractor={item => item.id.toString()}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 50 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#bb33ff"
                        colors={['#bb33ff']}
                    />
                }
            />
            <UniversalCommentsModal
                visible={showCommentsModal}
                onClose={() => setShowCommentsModal(false)}
                itemId={selectedPhotoId}
                itemType="photo"
                itemAuthorId={userProfile?.id}
                onCommentAdded={(itemId, itemType) => onCommentAdded(itemId)}
                onCommentDeleted={(itemId, itemType) => onCommentDeleted(itemId)}
                highlightComment={highlightComment}
                navigation={navigation}
            />
      <CollaborationPhotoModal
        visible={showCollaborationModal}
        photoId={selectedPhotoForCollab}
        currentUserId={currentUserId}
        photoAuthorId={userProfile?.id || null}
        onClose={() => setShowCollaborationModal(false)}
      />
            <ReportPhotoModal
                visible={showReportPhotoModal}
                photoId={photoToReportId}
                onClose={handleCloseReportPhotoModal}
            />
            <SponsorVideoModal
                visible={showSponsorModal}
                onClose={() => setShowSponsorModal(false)}
                videoId={photoToSponsorId || ''}
                onSponsorSuccess={handleSponsorSuccess}
                itemType="photo"
            />
        </SafeAreaView>
    );
};

export default EcranDetailPhoto;