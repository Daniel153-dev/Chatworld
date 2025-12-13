import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react'; // <-- Ajout de useState et useMemo
import {
  View,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  Text,
  TouchableOpacity,
  Platform,
  Image,
  Alert,
  StyleSheet,
} from 'react-native';
import { formatRelativeTime, formatCount, formatFullDate } from '../utils/formatters';
import { FlashList } from '@shopify/flash-list';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { TypeNavigation } from '../App';

import { useVideoLogic } from '../video_profil/useVideoLogic';
import { useCommentsLogic } from '../video_profil/useCommentsLogic.simple';
import UniversalCommentsModal from '../components/UniversalCommentsModal';
import { videoStyles as styles } from '../video_profil/videoStyles';
import { VideoItem, UserProfile } from '../video_profil/appTypes';
import { ViewTracker } from '../components/ViewTracker';
import { useVideoView } from '../hooks/useVideoView';
import apiClient from '../src/apiClient';

// NOUVEL IMPORT: la modale de paiement Stripe
import SponsorVideoModal from '../filactu_fonction/SponsorVideoModal'; // <-- Vérifiez ce chemin d'accès

// Import du modal de collaboration vidéo
import CollaborationVideoModal from '../video_profil/CollaborationVideoModal';

// NOUVEL IMPORT: Import de l'image par défaut en local
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE_IMAGE = require('../assets/badge_bleu.png');

const { height: screenHeight } = Dimensions.get('window');
const VIDEO_HEIGHT = screenHeight;

type Props = NativeStackScreenProps<TypeNavigation, 'EcranDetailVideoProfil'>;

const EcranDetailVideoProfil = ({ route, navigation }: Props) => {
  const { videos: initialVideos, initialVideoId, userId: routeUserId, highlightComment, initialVideo } = route.params || {};

  console.log('🎬 EcranDetailVideoProfil - Paramètres reçus:', {
    videosCount: initialVideos?.length || 0,
    initialVideoId,
    userId: routeUserId,
    hasVideos: !!initialVideos && Array.isArray(initialVideos),
    highlightComment,
    initialVideo,
    firstVideoData: initialVideos?.[0]
  });

  // Vérification des paramètres - Si pas de vidéos initiales mais initialVideo et userId, on peut charger
  const shouldLoadVideos = (!initialVideos || !Array.isArray(initialVideos) || initialVideos.length === 0) && initialVideo && routeUserId;

  if (!initialVideos && !shouldLoadVideos) {
    console.log('❌ EcranDetailVideoProfil - Erreur: Paramètres insuffisants');
    return (
      <View style={styles.container}>
        <StatusBar hidden={true} />
        <View style={styles.emptyListContainer}>
          <Text style={styles.emptyListText}>Erreur: Paramètres manquants pour afficher la vidéo</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
            <Text style={{ color: '#FFF', fontSize: 16 }}>Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // État pour gérer la visibilité de la modale de sponsorisation
  const [isSponsorModalVisible, setIsSponsorModalVisible] = useState(false);
  // État pour stocker l'ID de la vidéo à sponsoriser
  const [videoToSponsorId, setVideoToSponsorId] = useState<string | null>(null);
  // État pour gérer la visibilité de la modale de collaboration
  const [collaborationModalVisible, setCollaborationModalVisible] = useState(false);
  // État pour suivre si les données complètes ont été chargées
  const [videoDataLoaded, setVideoDataLoaded] = useState(false);

  // Créer un tableau initial avec initialVideo si nécessaire - utilisé avec useMemo pour éviter les re-créations
  const initialVideosArray = useMemo(() => {
    if (initialVideos && initialVideos.length > 0) {
      return initialVideos;
    } else if (initialVideo && routeUserId) {
      // Créer un VideoItem à partir de initialVideo avec les données enrichies
      const videoItem: VideoItem = {
        id: initialVideo.id,
        url: initialVideo.url,
        utilisateur_id: routeUserId,
        description: (initialVideo as any).description || null,
        date_creation: new Date().toISOString(),
        view_count: 0,
        comment_count: 0,
        auteur: (initialVideo as any).auteur || {
          id: routeUserId,
          prenom: '',
          nom: '',
          username: '',
          photo: null,
          badge_verified: false
        }
      };
      console.log('🎬 Création d\'un tableau initial avec initialVideo:', videoItem);
      return [videoItem];
    }
    return [];
  }, [initialVideos, initialVideo, routeUserId]);

  const {
    videos,
    setVideos,
    currentPlayingIndex,
    setCurrentPlayingIndex,
    videoRefs,
    flashListRef,
    currentUserId,
    isLoadingVideos,
    fetchVideosData,
    handlePlayback,
    onViewableItemsChanged,
    handleDeleteVideo,
    handleShareVideo,
  } = useVideoLogic(initialVideosArray, initialVideoId || initialVideo?.id || '', routeUserId || '', navigation);

  // Calculer la vidéo courante
  const currentVideo = videos[currentPlayingIndex];

  // États pour le tracking des vues vidéo
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(true);

  // Hook pour gérer les vues vidéo automatiques pour la vidéo courante
  const { watchTime, viewRecorded } = useVideoView({
    videoId: currentVideo?.id || '',
    isPlaying: isVideoPlaying && isVideoVisible,
    isVisible: isVideoVisible,
    onViewRecorded: (data) => {
      console.log(`🎥 [EcranDetailVideoProfil] Vue enregistrée pour ${currentVideo?.id}:`, data);
      // Mettre à jour le compteur de vues localement si c'est une nouvelle vue
      if (!data.already_viewed && currentVideo) {
        setVideos(prevVideos =>
          prevVideos.map(video =>
            video.id === currentVideo.id
              ? { ...video, view_count: data.new_view_count || video.view_count + 1 }
              : video
          )
        );
      }
    },
    onError: (error) => {
      console.error(`❌ [EcranDetailVideoProfil] Erreur vue ${currentVideo?.id}:`, error);
    }
  });

  // 🔥 CORRECTION: État local pour les commentaires
  const [localVideoComments, setLocalVideoComments] = useState<any[]>([]);

  const {
    isCommentsModalVisible,
    setCommentsModalVisible,
    currentVideoComments,
    setCurrentVideoComments,
    newCommentText,
    setNewCommentText,
    isLoadingComments,
    selectedVideoForComments,
    setSelectedVideoForComments,
    fetchCommentsForVideo,
    handleOpenComments,
    handleCloseCommentsModal,
    handlePostComment,
    handleDeleteComment,
  } = useCommentsLogic(currentUserId, setVideos, setLocalVideoComments, highlightComment);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 70,
    minimumViewTime: 500,
  }).current;

  useEffect(() => {
    fetchVideosData();
  }, [fetchVideosData]);

  // Charger les données complètes de la vidéo si on vient de Collaborer.tsx avec initialVideo
  useEffect(() => {
    if (initialVideo && !videoDataLoaded && !isLoadingVideos) {
      const loadVideoData = async () => {
        try {
          console.log('🎬 Chargement des données complètes pour la vidéo:', initialVideo.id);

          // Récupérer les données complètes de la vidéo depuis l'API
          const response = await apiClient.getUserVideos(routeUserId || '');

          if (!response.error && response.data?.data) {
            const userVideos = response.data.data;
            const fullVideoData = userVideos.find((v: any) => v.id === initialVideo.id);

            if (fullVideoData) {
              console.log('🎬 Données complètes trouvées:', fullVideoData);
              // Mettre à jour la vidéo avec les vraies données
              setVideos(prevVideos => {
                return prevVideos.map(video =>
                  video.id === initialVideo.id
                    ? {
                        ...video,
                        view_count: fullVideoData.view_count || 0,
                        comment_count: fullVideoData.comment_count || 0,
                        date_creation: fullVideoData.date_creation || video.date_creation,
                        description: fullVideoData.description || video.description,
                      }
                    : video
                );
              });
            }
          }
          setVideoDataLoaded(true);
        } catch (error) {
          console.log('⚠️ Impossible de charger les données complètes de la vidéo:', error);
          setVideoDataLoaded(true); // Marquer comme tenté même en cas d'erreur
        }
      };

      loadVideoData();
    }
  }, [initialVideo, videoDataLoaded, isLoadingVideos, routeUserId, setVideos]);


  // Ouvrir automatiquement le modal des commentaires si highlightComment est présent
  useEffect(() => {
    if (highlightComment && initialVideoId && videos.length > 0) {
      setTimeout(() => {
        const targetVideo = videos.find(video => video.id === initialVideoId);
        if (targetVideo && targetVideo.comment_count !== undefined) {
          handleOpenComments(targetVideo);
        }
      }, 1000); // Délai pour s'assurer que la navigation et le chargement des vidéos sont terminés
    }
  }, [highlightComment, initialVideoId, videos, handleOpenComments]);

  useEffect(() => {
    if (videos.length === 0) return;
    videos.forEach((_, index) => {
      if (index === currentPlayingIndex) {
        handlePlayback(index, true);
      } else {
        handlePlayback(index, false);
      }
    });
    return () => {
      videos.forEach((_, index) => {
        handlePlayback(index, false);
      });
    };
  }, [currentPlayingIndex, videos, handlePlayback]);

  const renderUserChip = useCallback((user: UserProfile | undefined, video: VideoItem, isCoAuthor: boolean = false) => {
    if (!user || !user.id) {
      return null;
    }

    // 🔍 DEBUG: Log des données utilisateur pour vérifier badge_verified
    console.log('👤 [renderUserChip] Données utilisateur:', {
      isCoAuthor,
      userId: user.id,
      prenom: user.prenom,
      nom: user.nom,
      badge_verified: user.badge_verified,
      badge_verified_type: typeof user.badge_verified,
      user_keys: Object.keys(user)
    });

    // Vérifier si l'URL est valide, sinon utiliser l'image par défaut
    const isPhotoValid = user.photo &&
      user.photo !== 'https://via.placeholder.com/100' &&
      user.photo.trim() !== '' &&
      (user.photo.startsWith('http') || user.photo.startsWith('https'));

    const profilePhotoSource = isPhotoValid
      ? { uri: user.photo }
      : DEFAULT_PROFILE_PHOTO;

    console.log('📸 Photo profil debug:', {
      userId: user.id,
      userPhoto: user.photo,
      isPhotoValid,
      usingDefault: !isPhotoValid
    });

    return (
      <TouchableOpacity
        style={styles.enhancedProfileHeader}
        onPress={() => {
          if (user.id) {
            navigation.navigate('AutreProfilUtilisateur', { userId: user.id });
          }
        }}
      >
        <Image
          source={profilePhotoSource}
          defaultSource={DEFAULT_PROFILE_PHOTO}
          style={styles.enhancedProfileImage}
          onError={(e) => console.log("ERREUR CHARGEMENT IMAGE PROFIL:", user.id, profilePhotoSource, e.nativeEvent.error)}
        />
        <View style={styles.userInfoContainer}>
          <View style={styles.userNameRow}>
            <Text style={styles.enhancedUsernameText}>
              {isCoAuthor ? 'ft. ' : ''}
              {user.prenom} {user.nom}
            </Text>
            {user.badge_verified && (
              <Image
                source={VERIFIED_BADGE_IMAGE}
                style={styles.enhancedVerifiedBadge}
                onError={(e) => console.log("ERREUR CHARGEMENT BADGE IMAGE LOCAL:", e.nativeEvent.error)}
              />
            )}
          </View>
          {video.date_creation && (
            <Text style={styles.timeAgoText}>
              {formatRelativeTime(video.date_creation)}
            </Text>
          )}
          {video.description && (
            <Text style={styles.videoDescriptionText} numberOfLines={3} ellipsizeMode="tail">
              {video.description}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [navigation]);

  // --- Fonction pour gérer la sponsorisation de la vidéo (modifiée) ---
  const handleSponsorVideo = useCallback((videoId: string) => {
    // Demandez confirmation avant d'ouvrir la modale de paiement
    Alert.alert(
      "Sponsoriser la vidéo",
      "Voulez-vous promouvoir cette vidéo ? Elle apparaîtra en haut du fil d'actualité avec la mention 'Sponsorisé'.",
      [
        {
          text: "Annuler",
          style: "cancel",
          onPress: () => {}
        },
        {
          text: "Continuer vers le paiement",
          onPress: () => {
            setVideoToSponsorId(videoId); // Stocke l'ID de la vidéo
            setIsSponsorModalVisible(true); // Ouvre la modale de paiement
          }
        }
      ]
    );
  }, []);

  // Fonction appelée après un paiement réussi (depuis SponsorVideoModal)
  const onSponsorSuccess = useCallback((sponsoredVideoId: string) => {
    Alert.alert("Succès !", "Votre vidéo sera sponsorisée prochainement !");
    setVideos(prevVideos => prevVideos.map(video =>
      video.id === sponsoredVideoId ? { ...video, is_sponsored: true } : video
    ));
    setIsSponsorModalVisible(false); // Ferme la modale
    setVideoToSponsorId(null); // Réinitialise l'ID
  }, [setVideos]);

  // Fonction pour fermer la modale de sponsorisation
  const onCloseSponsorModal = useCallback(() => {
    setIsSponsorModalVisible(false);
    setVideoToSponsorId(null);
  }, []);

  // Fonction pour ouvrir le modal de collaboration
  const openCollaborationModal = useCallback(() => {
    console.log('🎥 EcranDetailVideoProfil - Ouverture modal collaboration:', {
      currentPlayingIndex,
      currentVideo: currentVideo ? {
        id: currentVideo.id,
        utilisateur_id: currentVideo.utilisateur_id,
        auteur: currentVideo.auteur
      } : null,
      currentUserId,
      videosLength: videos.length
    });
    setCollaborationModalVisible(true);
  }, [currentPlayingIndex, videos, currentUserId, currentVideo]);

  const renderItem = ({ item, index }: { item: VideoItem; index: number }) => {
    if (!item) {
      return null;
    }

    const isPrimaryAuthorOfVideo = currentUserId && item.auteur && item.auteur.id === currentUserId;
    const isOwnerOfVideo = isPrimaryAuthorOfVideo || (currentUserId && item.co_author_id === currentUserId);

    // Optimisation: Ne charger la vidéo que si elle est proche de la position actuelle
    // (index actuel, précédent, ou suivant)
    const shouldLoadVideo = Math.abs(index - currentPlayingIndex) <= 1;

    return (
      <ViewTracker
        itemId={item.id}
        itemType="video"
        userId={currentUserId}
        onViewIncremented={(videoId) => {
          // Mettre à jour le compteur de vues dans l'UI
          console.log(`Vue incrémentée pour la vidéo ${videoId}`);
          // Optionnel : mettre à jour le state local pour refléter l'incrémentation
          setVideos(prevVideos =>
            prevVideos.map(video =>
              video.id === videoId
                ? { ...video, view_count: (video.view_count || 0) + 1 }
                : video
            )
          );
        }}
        style={styles.videoContainer}
      >
        {shouldLoadVideo ? (
          <>
            <Video
              ref={el => (videoRefs.current[index] = el)}
              style={styles.videoPlayer}
              source={{ uri: item.url }}
              useNativeControls={false}
              resizeMode={ResizeMode.COVER}
              isLooping
              shouldPlay={index === currentPlayingIndex}
              isMuted={false}
              volume={index === currentPlayingIndex ? 1.0 : 0.0}
              posterSource={item.thumbnail_url ? { uri: item.thumbnail_url } : undefined}
              posterStyle={{ resizeMode: 'cover' }}
              progressUpdateIntervalMillis={500}
              onLoadStart={() => {
                console.log(`Chargement de la vidéo ${item.id} démarré`);
              }}
              onLoad={(status) => {
                console.log(`✅ Vidéo ${item.id} chargée avec succès`);
                if (status.isLoaded) {
                  if (index === currentPlayingIndex && !status.isPlaying) {
                    handlePlayback(index, true);
                  }
                }
              }}
              onPlaybackStatusUpdate={(status) => {
                // Mettre à jour l'état de lecture uniquement pour la vidéo courante
                if (index === currentPlayingIndex && status.isLoaded) {
                  setIsVideoPlaying(status.isPlaying);
                }
              }}
              onError={(error) => {
                console.error(`❌ Erreur de lecture vidéo ${item.id}:`, error);
                console.log(`🔄 Tentative de rechargement pour ${item.id}`);
              }}
            />
          </>
        ) : (
          <View style={[styles.videoPlayer, { backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }]}>
            {item.thumbnail_url ? (
              <Image 
                source={{ uri: item.thumbnail_url }} 
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
            ) : null}
            <ActivityIndicator size="large" color="#bb33ff" />
          </View>
        )}
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.backButtonOverlay} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.contentLeft}>
            <View style={styles.userChipsContainer}>
              {/* 🔍 DEBUG: Log complet des données vidéo */}
              {(() => {
                console.log('🎬 [renderItem] Données vidéo complètes:', {
                  videoId: item.id,
                  hasAuteur: !!item.auteur,
                  auteur: item.auteur ? {
                    id: item.auteur.id,
                    nom: item.auteur.nom,
                    prenom: item.auteur.prenom,
                    badge_verified: item.auteur.badge_verified
                  } : null,
                  hasCoAuteur: !!item.coAuteur,
                  coAuteur: item.coAuteur ? {
                    id: item.coAuteur.id,
                    nom: item.coAuteur.nom,
                    prenom: item.coAuteur.prenom,
                    badge_verified: item.coAuteur.badge_verified
                  } : null,
                  co_author_id: item.co_author_id,
                  raw_co_author_badge: (item as any).co_author_badge_verified
                });
                return null;
              })()}
              {item.auteur && item.auteur.id && renderUserChip(item.auteur, item)}
              {item.coAuteur && item.coAuteur?.id && renderUserChip(item.coAuteur, item, true)}
            </View>
            
            {/* Badge sponsorisé uniquement si nécessaire */}
            {item.is_sponsored && (
              <View style={styles.sponsorBadge}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.sponsorBadgeText}>Sponsorisé</Text>
              </View>
            )}
          </View>
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity style={styles.actionButton} onPress={() => Alert.alert("Vues", `Cette vidéo a été vue ${formatCount(item.view_count || 0)} fois.\n\nPubliée ${item.date_creation ? formatFullDate(item.date_creation) : 'date inconnue'}`)}>
              <Ionicons name="eye-outline" size={30} color="#FFF" />
              <Text style={styles.actionButtonText}>
                {formatCount(item.view_count || 0)}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={() => handleShareVideo(item)}>
              <Ionicons name="arrow-redo-outline" size={30} color="#FFF" />
              <Text style={styles.actionButtonText}>Partager</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={() => handleOpenComments({...item, comment_count: item.comment_count || 0})}>
              <Ionicons name="chatbox-outline" size={30} color="#FFF" />
              <Text style={styles.actionButtonText}>
                {formatCount(item.comment_count || 0)}
              </Text>
            </TouchableOpacity>
            
            {/* Icône collaboration visible seulement pour l'auteur de la vidéo et pas depuis Collaborer.tsx */}
            {currentUserId === item.utilisateur_id && !initialVideo && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => openCollaborationModal()}
              >
                <MaterialIcons name="people" size={30} color="#FFF" />
                <Text style={styles.actionButtonText}>Collaborer</Text>
              </TouchableOpacity>
            )}

            {isPrimaryAuthorOfVideo && !item.is_sponsored && (
              <TouchableOpacity
                style={styles.sponsorButton}
                onPress={() => handleSponsorVideo(item.id)}
              >
                <Ionicons name="star-outline" size={24} color="#FFD700" />
                <Text style={styles.sponsorButtonText}>Sponsoriser</Text>
              </TouchableOpacity>
            )}
            
            {isPrimaryAuthorOfVideo && item.is_sponsored && (
              <View style={[styles.sponsorButton, {backgroundColor: 'rgba(255, 215, 0, 0.3)'}]}>
                <Ionicons name="star" size={24} color="#FFD700" />
                <Text style={[styles.sponsorButtonText, {fontSize: 12}]}>Sponsorisée</Text>
              </View>
            )}
            
            {/* Bouton supprimer - visible seulement pour l'auteur principal (pas pour le co-auteur) */}
            {currentUserId && item.utilisateur_id && String(currentUserId) === String(item.utilisateur_id) && (
              <TouchableOpacity
                style={[styles.actionButton, {backgroundColor: 'rgba(255, 59, 48, 0.2)', borderRadius: 12, paddingHorizontal: 8}]}
                onPress={() => {
                  console.log('🗑️ Tentative de suppression:', {
                    currentUserId,
                    videoAuthorId: item.utilisateur_id,
                    videoId: item.id,
                    isMatch: String(currentUserId) === String(item.utilisateur_id)
                  });
                  handleDeleteVideo(item.id);
                }}
              >
                <Ionicons name="trash-outline" size={24} color="#FF3B30" />
                <Text style={[styles.actionButtonText, {color: '#FF3B30', fontSize: 10}]}>Supprimer</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ViewTracker>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden={true} />
      {isLoadingVideos ? (
        <View style={styles.emptyListContainer}>
          <ActivityIndicator size="large" color="#FFF" />
          <Text style={styles.emptyListText}>Chargement des vidéos...</Text>
        </View>
      ) : (
        <FlashList
          ref={flashListRef}
          data={videos}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          estimatedItemSize={VIDEO_HEIGHT}
          showsVerticalScrollIndicator={false}
          pagingEnabled
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={viewabilityConfig}
          initialScrollIndex={currentPlayingIndex}
          onScrollToIndexFailed={info => {
            
            if (info.index >= videos.length && videos.length > 0) {
              setCurrentPlayingIndex(0);
              flashListRef.current?.scrollToOffset({ offset: 0, animated: false });
            } else if (videos.length === 0) {
              navigation.goBack();
            }
          }}
          ListEmptyComponent={
            <View style={styles.emptyListContainer}>
              <Text style={styles.emptyListText}>Aucune vidéo disponible pour cet utilisateur.</Text>
            </View>
          }
        />
      )}

      <UniversalCommentsModal
        visible={isCommentsModalVisible}
        onClose={handleCloseCommentsModal}
        itemId={selectedVideoForComments?.id || null}
        itemType="video"
        itemAuthorId={selectedVideoForComments?.utilisateur_id}
        onCommentAdded={(itemId, itemType) => {
          console.log('📈 onCommentAdded called for videoId:', itemId);
          // ✅ CORRECTION INTELLIGENTE: Incrément local pour UI réactive
          setVideos(prev => prev.map(video => {
            if (video.id === itemId) {
              const currentCount = Number(video.comment_count) || 0;
              const newCount = currentCount + 1;
              console.log('📊 Updating comment count for video:', itemId, 'from', video.comment_count, 'to', newCount);
              return { ...video, comment_count: newCount };
            }
            return video;
          }));
        }}
        onCommentDeleted={(itemId, itemType) => {
          console.log('📉 onCommentDeleted called for videoId:', itemId);
          setVideos(prev => prev.map(video => {
            if (video.id === itemId) {
              const currentCount = Number(video.comment_count) || 0;
              const newCount = Math.max(0, currentCount - 1);
              console.log('📊 Updating comment count for video:', itemId, 'from', video.comment_count, '(type:', typeof video.comment_count, ') to', newCount);
              return { ...video, comment_count: newCount };
            }
            return video;
          }));
        }}
        highlightComment={highlightComment}
        navigation={navigation}
      />

      {/* NOUVEAU: Inclusion de la modale de sponsorisation */}
      <SponsorVideoModal
        visible={isSponsorModalVisible}
        onClose={onCloseSponsorModal}
        videoId={videoToSponsorId}
        onSponsorSuccess={onSponsorSuccess}
      />

      {/* Modal de collaboration vidéo */}
      <CollaborationVideoModal
        visible={collaborationModalVisible}
        videoId={videos[currentPlayingIndex]?.id || ''}
        currentUserId={currentUserId}
        videoAuthorId={videos[currentPlayingIndex]?.utilisateur_id || null}
        onClose={() => setCollaborationModalVisible(false)}
      />
    </View>
  );
};

export default EcranDetailVideoProfil;