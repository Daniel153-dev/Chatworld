import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
  Dimensions,
  Button,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import 'moment/locale/fr';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import FeedItem from '../filactu_fonction/FeedItem';
import PhotoPostItem from '../components/PhotoPostItem';
import { Alert } from 'react-native';
import ReportVideoModal from '../filactu_fonction/ReportVideoModal';
import ReportPhotoModal from '../filactu_fonction/ReportPhotoModal';
import SponsorVideoModal from '../filactu_fonction/SponsorVideoModal';
import VideoFullScreenModal from '../components/VideoFullScreenModal';
import ShareVideoModal from '../components/ShareVideoModal';
import FeedSkeleton from '../components/FeedSkeleton';
import UniversalCommentsModal from '../components/UniversalCommentsModal';
import { ViewTracker } from '../components/ViewTracker';
import styles, { Colors } from './EcranFilActu.styles';
import { DEFAULT_INITIAL_NUM_TO_RENDER, VideoItem, PhotoItem } from '../filactu_fonction/feedConstants';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import apiClient from '../src/apiClient';

moment.locale('fr');
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

type Props = NativeStackScreenProps<TypeNavigation, 'Abonnement'>;

const Abonnement = ({ navigation }: Props) => {
  const { user } = useAuth();
  const currentUserId = user?.id || null;

  // États principaux
  const [feedItems, setFeedItems] = useState<(VideoItem | PhotoItem)[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMoreItems, setLoadingMoreItems] = useState(false);
  const [hasMoreItems, setHasMoreItems] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // États pour la lecture vidéo
  const [activeVideoIdOnScreen, setActiveVideoIdOnScreen] = useState<string | null>(null);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);

  // États pour les modaux
  const [showFullScreenVideo, setShowFullScreenVideo] = useState(false);
  const [fullScreenVideoUrl, setFullScreenVideoUrl] = useState<string | null>(null);
  const [fullScreenVideoId, setFullScreenVideoId] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [videoUrlToShare, setVideoUrlToShare] = useState<string | null>(null);
  const [showReportVideoModal, setShowReportVideoModal] = useState(false);
  const [showReportPhotoModal, setShowReportPhotoModal] = useState(false);
  const [reportVideoId, setReportVideoId] = useState<string | null>(null);
  const [reportPhotoId, setReportPhotoId] = useState<string | null>(null);
  const [reportCreatorId, setReportCreatorId] = useState<string | null>(null);
  const [showSponsorVideoModal, setShowSponsorVideoModal] = useState(false);
  const [sponsorVideoId, setSponsorVideoId] = useState<string | null>(null);
  const [showCollaborationModal, setShowCollaborationModal] = useState(false);
  const [selectedPhotoForCollab, setSelectedPhotoForCollab] = useState<string | null>(null);
  const [showUniversalCommentsModal, setShowUniversalCommentsModal] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItemType, setSelectedItemType] = useState<'photo' | 'video' | null>(null);
  const [selectedItemAuthorId, setSelectedItemAuthorId] = useState<string | undefined>(undefined);

  // Refs
  const flatListRef = useRef<FlatList>(null);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Chargement des abonnements
  const fetchSubscriptionsFeed = useCallback(async (page = 1, isRefresh = false) => {
    try {
      console.log('🔄 [ABONNEMENTS] Chargement des publications des abonnements...');
      if (page === 1 && !isRefresh) setLoadingInitial(true);
      if (isRefresh) setRefreshing(true);
      if (page > 1) setLoadingMoreItems(true);

  // Appel API pour récupérer les données (à adapter selon votre backend)
      // Charger séquentiellement pour éviter surcharge serveur AWS
      const videosRes = await apiClient.get(`/abonnement/videos?page=${page}&limit=${itemsPerPage}`);
      await new Promise(resolve => setTimeout(resolve, 400)); // Délai 400ms
      const photosRes = await apiClient.get(`/abonnement/photos?page=${page}&limit=${itemsPerPage}`);
      const videosArray = Array.isArray(videosRes.data?.videos) ? videosRes.data.videos : [];
      const photosArray = Array.isArray(photosRes.data?.photos) ? photosRes.data.photos : [];
      console.log('[DEBUG][ABONNEMENTS] videosArray:', videosArray);
      console.log('[DEBUG][ABONNEMENTS] photosArray:', photosArray);

      // Mapping des vidéos
      const videos = videosArray.map((item: any) => ({
        ...item,
        type: 'video',
        utilisateur: {
          id: item.utilisateur_id,
          prenom: item.prenom,
          nom: item.nom,
          username: item.username,
          photo: item.user_photo === 'default_photo_url' ? null : item.user_photo,
          badge_verified: item.badge_verified
        },
        co_author: item.co_author_id ? {
          id: item.co_author_id,
          prenom: item.co_author_prenom,
          nom: item.co_author_nom,
          username: item.co_author_username,
          photo: item.co_author_photo,
          badge_verified: false // ou à adapter si dispo
        } : null,
      }));

      // Mapping des photos
      const photos = photosArray.map((item: any) => ({
        ...item,
        type: 'photo',
        utilisateur: {
          id: item.utilisateur_id,
          prenom: item.prenom,
          nom: item.nom,
          username: item.username,
          photo: item.user_photo === 'default_photo_url' ? null : item.user_photo,
          badge_verified: item.badge_verified
        },
        co_author: item.co_author_id ? {
          id: item.co_author_id,
          prenom: item.co_author_prenom,
          nom: item.co_author_nom,
          username: item.co_author_username,
          photo: item.co_author_photo,
          badge_verified: false // ou à adapter si dispo
        } : null,
        images: item.images || [],
      }));

      // Fusionner et trier par date
      const combinedFeedItems = [...videos, ...photos];
      combinedFeedItems.sort((a, b) => new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime());

      console.log('🔗 [ABONNEMENTS] Items combinés:', {
        total: combinedFeedItems.length,
        videos: videos.length,
        photos: photos.length,
      });

      if (page === 1 || isRefresh) {
        setFeedItems(combinedFeedItems);
        setCurrentPage(1);
      } else {
        setFeedItems(prev => [...prev, ...combinedFeedItems]);
      }

      // Calculer s'il y a plus d'éléments
      const hasMoreVideos = videosArray.length === Math.ceil(itemsPerPage / 2);
      const hasMorePhotos = photosArray.length === Math.ceil(itemsPerPage / 2);
      setHasMoreItems(hasMoreVideos || hasMorePhotos);
      setCurrentPage(page);
      setError(null);

    } catch (error: any) {
      console.error('❌ [ABONNEMENTS] Erreur lors du chargement:', error);
      setError(error?.response?.data?.message || 'Erreur lors du chargement des publications');
    } finally {
      setLoadingInitial(false);
      setRefreshing(false);
      setLoadingMoreItems(false);
    }
  }, [itemsPerPage]);

  // Chargement initial
  useEffect(() => {
    fetchSubscriptionsFeed(1, false);
  }, [fetchSubscriptionsFeed]);

  // Rafraîchissement
  const onRefresh = useCallback(() => {
    fetchSubscriptionsFeed(1, true);
  }, [fetchSubscriptionsFeed]);

  // Chargement de plus d'éléments
  const fetchMoreItems = useCallback(() => {
    if (!loadingMoreItems && hasMoreItems) {
      fetchSubscriptionsFeed(currentPage + 1, false);
    }
  }, [fetchSubscriptionsFeed, currentPage, loadingMoreItems, hasMoreItems]);

  // Gestion des vues
  const handleItemViewed = useCallback(async (itemId: string) => {
    console.log('👁️ [ABONNEMENTS] Vue ajoutée pour item:', itemId);
  }, []);

  // Navigation vers un profil
  const handleNavigateToProfile = useCallback((userId: string) => {
    navigation.navigate('AutreProfilUtilisateur', { userId });
  }, [navigation]);

  // Gestion vidéo plein écran
  const handlePressVideoFullScreen = useCallback((videoUrl: string, videoId: string, onVideoWatchedForThresholdCallback: (id: string) => Promise<void>) => {
    setFullScreenVideoUrl(videoUrl);
    setFullScreenVideoId(videoId);
    setShowFullScreenVideo(true);
  }, []);

  // Gestion du partage
  const handleShareVideo = useCallback((videoUrl: string) => {
    setVideoUrlToShare(videoUrl);
    setShowShareModal(true);
  }, []);

  // Gestion des signalements
  const handleReportVideo = useCallback((videoId: string, creatorId?: string) => {
    setReportVideoId(videoId);
    setReportCreatorId(creatorId || null);
    setShowReportVideoModal(true);
  }, []);

  const handleReportPhoto = useCallback((photoId: string, creatorId?: string) => {
    setReportPhotoId(photoId);
    setReportCreatorId(creatorId || null);
    setShowReportPhotoModal(true);
  }, []);

  // Gestion des commentaires
  const handleCommentsVideo = useCallback((videoId: string) => {
    const videoItem = feedItems.find(item => item.id === videoId && item.type === 'video') as VideoItem;
    setSelectedItemId(videoId);
    setSelectedItemType('video');
    setSelectedItemAuthorId(videoItem?.utilisateur_id);
    setShowUniversalCommentsModal(true);
  }, [feedItems]);

  const openCommentsPhotoModal = useCallback((photoId: string) => {
    const photoItem = feedItems.find(item => item.id === photoId && item.type === 'photo') as PhotoItem;
    setSelectedItemId(photoId);
    setSelectedItemType('photo');
    setSelectedItemAuthorId(photoItem?.utilisateur_id);
    setShowUniversalCommentsModal(true);
  }, [feedItems]);

  const closeCommentsPhotoModal = useCallback(() => {
    setShowUniversalCommentsModal(false);
    setSelectedItemId(null);
    setSelectedItemAuthorId(undefined);
  }, []);

  // Gestion des commentaires ajoutés/supprimés
  const onVideoCommentAdded = useCallback((videoId: string) => {
    setFeedItems(prevItems => prevItems.map(item => {
      if (item.id === videoId && 'comment_count' in item) {
        const currentCount = Number(item.comment_count) || 0;
        return { ...item, comment_count: currentCount + 1 };
      }
      return item;
    }));
  }, []);

  const onVideoCommentDeleted = useCallback((videoId: string) => {
    setFeedItems(prevItems => prevItems.map(item => {
      if (item.id === videoId && 'comment_count' in item) {
        const currentCount = Number(item.comment_count) || 0;
        return { ...item, comment_count: Math.max(0, currentCount - 1) };
      }
      return item;
    }));
  }, []);

  const onUniversalCommentAdded = useCallback((itemId: string, itemType: 'photo' | 'video') => {
    setFeedItems(prevItems =>
      prevItems.map(item => {
        if (item.id === itemId && 'comment_count' in item) {
          const currentCount = Number(item.comment_count) || 0;
          return { ...item, comment_count: currentCount + 1 };
        }
        return item;
      })
    );
  }, []);

  const onUniversalCommentDeleted = useCallback((itemId: string, itemType: 'photo' | 'video') => {
    setFeedItems(prevItems =>
      prevItems.map(item => {
        if (item.id === itemId && 'comment_count' in item) {
          const currentCount = Number(item.comment_count) || 0;
          return { ...item, comment_count: Math.max(0, currentCount - 1) };
        }
        return item;
      })
    );
  }, []);

  // Gestion des vues de photos
  const onPhotoViewIncremented = useCallback((photoId: string) => {
    setFeedItems(prevItems =>
      prevItems.map(item => {
        if (item.id === photoId && 'view_count' in item) {
          const currentCount = Number(item.view_count) || 0;
          return { ...item, view_count: currentCount + 1 };
        }
        return item;
      })
    );
  }, []);

  // Notation utilisateur locale persistante
  const [userRatings, setUserRatings] = useState<{ [photoId: string]: number }>({});
  // Charger la note utilisateur pour chaque photo du feed
  const loadUserRatings = useCallback(async (photos: PhotoItem[]) => {
    if (!currentUserId) return;
    const ratings: { [photoId: string]: number } = {};
    await Promise.all(photos.map(async (photo) => {
      try {
        const res = await apiClient.get(`/photos/${photo.id}/user-rating?userId=${currentUserId}`);
        if (res.data && typeof res.data.rating === 'number') {
          ratings[photo.id] = res.data.rating;
        }
      } catch {}
    }));
    setUserRatings(ratings);
  }, [currentUserId]);

  // Fonction de vote persistante (doit être ici pour accéder à currentUserId, setUserRatings, setFeedItems)
  const onRatePhoto = useCallback(async (photoId: string, rating: number) => {
    if (userRatings[photoId] !== undefined) {
      Alert.alert('Déjà noté', 'Vous avez déjà noté cette photo.');
      return;
    }
    try {
      await apiClient.post(`/photos/${photoId}/rate`, { rating, userId: currentUserId });
      setUserRatings(prev => ({ ...prev, [photoId]: rating }));
      setFeedItems(prevItems => prevItems.map(item => {
        if (item.id === photoId && item.type === 'photo') {
          // Incrémente localement la note et le nombre de votes
          const prevTotal = Number(item.total_rating) || 0;
          const prevCount = Number(item.rating_count) || 0;
          return {
            ...item,
            total_rating: prevTotal + rating,
            rating_count: prevCount + 1,
          };
        }
        return item;
      }));
    } catch (e) {
      Alert.alert('Erreur', "Impossible d'enregistrer la note");
    }
  }, [currentUserId, userRatings]);

  // Charger les notes utilisateur à chaque chargement du feed
  useEffect(() => {
    const photos = feedItems.filter(item => item.type === 'photo') as PhotoItem[];
    if (photos.length > 0) {
      loadUserRatings(photos);
    }
  }, [feedItems, loadUserRatings]);

  // Gestion du scroll
  const handleScrollEnd = useCallback(() => {
    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current);
    }
    scrollTimeout.current = setTimeout(() => {
      setIsScrolling(false);
    }, 100);
  }, []);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    if (showFullScreenVideo || isScrolling) {
      setActiveVideoIdOnScreen(null);
      return;
    }
    if (viewableItems.length > 0) {
      const firstVisibleItem = viewableItems[0];
      if (firstVisibleItem.item.type === 'video') {
        setActiveVideoIdOnScreen(firstVisibleItem.item.id);
      } else {
        setActiveVideoIdOnScreen(null);
      }
      setActiveItemIndex(firstVisibleItem.index);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 80,
  }).current;

  // Ouvre la modale de collaboration pour une photo
  const openCollaborationModal = useCallback((photoId: string) => {
    setSelectedPhotoForCollab(photoId);
    setShowCollaborationModal(true);
  }, []);

  // Rendu des éléments
  const renderItem = ({ item, index }: { item: VideoItem | PhotoItem, index: number }) => {
    if (item.type === 'video') {
      const videoItem = item as VideoItem;
      return (
        <FeedItem
          item={videoItem}
          currentUserId={currentUserId}
          navigation={navigation as any}
          activeItemIdOnScreen={activeVideoIdOnScreen}
          handleItemViewed={handleItemViewed}
          onCommentAdded={onVideoCommentAdded}
          onCommentDeleted={onVideoCommentDeleted}
          onShareItem={handleShareVideo}
          onReportItem={handleReportVideo}
          onPressFullScreenVideo={handlePressVideoFullScreen}
          isSponsored={!!videoItem.is_sponsored}
          onSponsorItem={() => {}}
          preload={Math.abs(index - activeItemIndex) <= 2}
          onCommentItem={() => handleCommentsVideo(videoItem.id)}
          onPressProfile={handleNavigateToProfile}
        />
      );
    } else if (item.type === 'photo') {
      const photoItem = item as PhotoItem;
      return (
        <PhotoPostItem
          item={photoItem}
          navigation={navigation as any}
          openCommentsModal={openCommentsPhotoModal}
          openCollaborationModal={openCollaborationModal}
          isMyPhoto={photoItem.utilisateur_id === currentUserId}
          currentUserId={currentUserId}
          onReportPhoto={handleReportPhoto}
          onPhotoViewIncremented={onPhotoViewIncremented}
          onRatePhoto={onRatePhoto}
          userRating={userRatings[photoItem.id]}
        />
      );
    }
    return null;
  };

  // Affichage du chargement initial
  if (loadingInitial) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
        <View style={styles.topSection}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Abonnements</Text>
        </View>
        <FeedSkeleton />
      </View>
    );
  }

  // Affichage en cas d'erreur
  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
        <View style={styles.topSection}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Abonnements</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <Text style={styles.title}>{error}</Text>
          <Button title="Réessayer" onPress={onRefresh} color="#0095F6" />
        </View>
      </View>
    );
  }

  // Affichage principal
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
      <View style={styles.topSection}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Abonnements</Text>
      </View>

      {feedItems.length > 0 ? (
        <View style={styles.listContainer}>
          <FlatList
            ref={flatListRef}
            data={feedItems}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            onEndReached={fetchMoreItems}
            onEndReachedThreshold={0.1}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[Colors.accent]}
                tintColor={Colors.accent}
              />
            }
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            initialNumToRender={DEFAULT_INITIAL_NUM_TO_RENDER}
            maxToRenderPerBatch={5}
            windowSize={10}
            onScroll={() => setIsScrolling(true)}
            onScrollEndDrag={handleScrollEnd}
            onMomentumScrollEnd={handleScrollEnd}
            scrollEventThrottle={16}
            ListFooterComponent={
              loadingMoreItems ? (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="large" color={Colors.accent} />
                </View>
              ) : null
            }
          />
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <Ionicons name="people-outline" size={64} color="#999" />
          <Text style={styles.title}>Aucune publication</Text>
          <Text style={styles.subtitle}>
            Les publications de vos abonnements apparaîtront ici
          </Text>
        </View>
      )}

      {/* Modaux */}
      {showFullScreenVideo && fullScreenVideoUrl && (
        <VideoFullScreenModal
          videoUrl={fullScreenVideoUrl}
          videoId={fullScreenVideoId}
          visible={showFullScreenVideo}
          onClose={() => setShowFullScreenVideo(false)}
          onVideoWatchedForThreshold={handleItemViewed}
        />
      )}

      {showShareModal && (
        <ShareVideoModal
          videoUrl={videoUrlToShare || ''}
          visible={showShareModal}
          currentUserId={currentUserId || ''}
          onClose={() => setShowShareModal(false)}
        />
      )}

      <ReportVideoModal
        visible={showReportVideoModal}
        videoId={reportVideoId}
        creatorId={reportCreatorId}
        currentUserId={currentUserId}
        onClose={() => setShowReportVideoModal(false)}
      />

      <ReportPhotoModal
        visible={showReportPhotoModal}
        photoId={reportPhotoId}
        creatorId={reportCreatorId}
        currentUserId={currentUserId}
        onClose={() => setShowReportPhotoModal(false)}
      />

      <SponsorVideoModal
        visible={showSponsorVideoModal}
        videoId={sponsorVideoId}
        onClose={() => setShowSponsorVideoModal(false)}
        onSponsorSuccess={() => setShowSponsorVideoModal(false)}
      />

      <UniversalCommentsModal
        visible={showUniversalCommentsModal}
        itemId={selectedItemId}
        itemType={selectedItemType || 'photo'}
        itemAuthorId={selectedItemAuthorId}
        onClose={closeCommentsPhotoModal}
        onCommentAdded={onUniversalCommentAdded}
        onCommentDeleted={onUniversalCommentDeleted}
        navigation={navigation}
      />
    </View>
  );
};

export default Abonnement;
