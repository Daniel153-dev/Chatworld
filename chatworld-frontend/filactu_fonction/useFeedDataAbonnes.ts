import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express
import { VideoPromotionSystem } from '../components/VideophotonotePromotionSystem';
import { VIDEOS_PER_PAGE, VideoItem } from '../filactu_fonction/feedConstants';

type FeedNavigationProp = StackNavigationProp<TypeNavigation, 'FilActuAbonnes'>;

const videoPromotionSystem = new VideoPromotionSystem();

interface UseFeedDataAbonnesReturn {
  videos: VideoItem[];
  loadingInitial: boolean;
  loadingMoreVideos: boolean;
  refreshing: boolean;
  error: string | null;
  currentUserId: string | null;
  hasMoreVideos: boolean;
  fetchMoreVideos: () => Promise<void>;
  onRefresh: () => Promise<void>;
  handleVideoViewed: (videoId: string) => Promise<void>;
  setVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>;
}

export const useFeedDataAbonnes = (): UseFeedDataAbonnesReturn => {
  const navigation = useNavigation<FeedNavigationProp>();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMoreVideos, setLoadingMoreVideos] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMoreVideos, setHasMoreVideos] = useState(true);

  const handleAuthenticationError = useCallback(() => {
    Alert.alert("Session expirée", "Veuillez vous reconnecter.");
    navigation.replace('Connexion');
  }, [navigation]);

  const fetchVideosFromSubscriptions = useCallback(async (pageToLoad: number) => {
    try {
      if (!currentUserId) {
        throw new Error("Erreur de session: utilisateur non authentifié.");
      }

      const response = await apiClient.api.get(`/videos/abonnements`, {
        params: {
          userId: currentUserId,
          offset: pageToLoad * VIDEOS_PER_PAGE,
          limit: VIDEOS_PER_PAGE,
        }
      });

      if (response.status !== 200 || !response.data) {
        throw new Error(response.data?.message || `Erreur HTTP pour les vidéos: ${response.status}`);
      }

      const { videos: rawNewVideos, hasMore } = response.data;

      const filteredNewVideos = rawNewVideos.filter(video => !videoPromotionSystem.shouldRemoveVideo(video));

      return { videos: filteredNewVideos, hasMore };
    } catch (err: any) {
      setError(err.message || "Une erreur est survenue lors du chargement des vidéos des abonnements.");
      return { videos: [], hasMore: false };
    }
  }, [currentUserId]);

  const fetchInitialData = useCallback(async () => {
    console.log("Démarrage de la fonction fetchInitialData pour les abonnés (Hook)");
    setLoadingInitial(true);
    setError(null);

    // TODO: Assurez-vous que currentUserId est disponible via votre contexte d'auth
    // Pour l'exemple, nous allons le définir manuellement ou le récupérer d'un contexte global
    const userId = "VOTRE_ID_UTILISATEUR_ICI"; // REMPLACEZ PAR VOTRE LOGIQUE
    if (!userId) {
      handleAuthenticationError();
      setLoadingInitial(false);
      setRefreshing(false);
      return;
    }
    setCurrentUserId(userId);

    try {
      const { videos: initialVideos, hasMore: initialHasMore } = await fetchVideosFromSubscriptions(0);

      setVideos(initialVideos);
      setPage(0);
      setHasMoreVideos(initialHasMore);

      if (initialVideos.length === 0) {
        setError("Aucune vidéo trouvée dans vos abonnements. Suivez des comptes pour voir leur contenu ici !");
      }

    } catch (err: any) {
      console.error("Erreur lors du chargement initial des données des abonnés:", err);
      setError(err.message || "Une erreur est survenue lors du chargement initial des abonnements.");
      setHasMoreVideos(false);
    } finally {
      console.log("LOG Fin de la fonction fetchInitialData abonnés (Hook). loadingInitial mis à false.");
      setLoadingInitial(false);
      setRefreshing(false);
    }
  }, [fetchVideosFromSubscriptions, handleAuthenticationError]);

  const fetchMoreVideos = useCallback(async () => {
    if (!hasMoreVideos || loadingMoreVideos || refreshing) return;

    setLoadingMoreVideos(true);
    try {
      const { videos: newVideos, hasMore: newHasMore } = await fetchVideosFromSubscriptions(page + 1);
      setVideos(prevVideos => {
        const existingVideoIds = new Set(prevVideos.map(v => v.id));
        const uniqueNewVideos = newVideos.filter(v => !existingVideoIds.has(v.id));
        return [...prevVideos, ...uniqueNewVideos];
      });
      setPage(prevPage => prevPage + 1);
      setHasMoreVideos(newHasMore);
    } finally {
      setLoadingMoreVideos(false);
    }
  }, [hasMoreVideos, loadingMoreVideos, refreshing, page, fetchVideosFromSubscriptions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(0);
    setVideos([]);
    setHasMoreVideos(true);
    await fetchInitialData();
  }, [fetchInitialData]);

  const handleVideoViewed = useCallback(async (videoId: string) => {
    if (!currentUserId) {
      console.warn("Impossible d'enregistrer la vue: Utilisateur non connecté.");
      return;
    }
    try {
      const response = await apiClient.api.post(`/videos/views`, {
        video_id: videoId,
        user_id: currentUserId,
      });

      if (response.status !== 200) {
        throw new Error(response.data?.message || 'Erreur lors de l\'enregistrement de la vue vidéo.');
      }

      setVideos(prevVideos => prevVideos.map(video => video.id === videoId ? { ...video, view_count: (video.view_count || 0) + 1 } : video));
    } catch (e: any) {
      console.error("Erreur inattendue dans handleVideoViewed:", e.message);
    }
  }, [currentUserId, setVideos]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  return {
    videos,
    loadingInitial,
    loadingMoreVideos,
    refreshing,
    error,
    currentUserId,
    hasMoreVideos,
    fetchMoreVideos,
    onRefresh,
    handleVideoViewed,
    setVideos,
  };
};