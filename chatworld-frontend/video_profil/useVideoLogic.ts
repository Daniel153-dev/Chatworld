import { useState, useRef, useCallback } from 'react';
import { Alert, Share, Dimensions } from 'react-native';
import { Video } from 'expo-av';
import { FlashList } from '@shopify/flash-list';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express
import { useAuth } from '../fonctionecranmessage/useAuthSession'; // Pour gérer l'authentification
import { VideoItem, TypeNavigation } from './appTypes';

// Dimensions de l'écran
const { height: screenHeight } = Dimensions.get('window');

export const useVideoLogic = (
  initialVideos: VideoItem[],
  initialVideoId: string,
  routeUserId: string,
  navigation: any
) => {
  const [videos, setVideos] = useState<VideoItem[]>(initialVideos);
  const [currentPlayingIndex, setCurrentPlayingIndex] = useState(0);
  const videoRefs = useRef<(Video | null)[]>([]);
  const flashListRef = useRef<InstanceType<typeof FlashList> | null>(null);
  const [isLoadingVideos, setIsLoadingVideos] = useState(true);

  // Utiliser AuthContext pour récupérer l'utilisateur connecté
  const { user } = useAuth();
  const currentUserId = user?.id || null;

  // Fonction pour charger les vidéos depuis votre API Express
  const fetchVideosData = useCallback(async () => {
    setIsLoadingVideos(true);
    try {
      // Utiliser les vidéos passées en paramètre si disponibles
      if (initialVideos && initialVideos.length > 0) {
        console.log('📱 Utilisation des vidéos passées en paramètre:', initialVideos.length);
        setVideos(initialVideos);
        
        const initialIndex = initialVideos.findIndex(video => video.id === initialVideoId);
        if (initialIndex !== -1) {
          setCurrentPlayingIndex(initialIndex);
          setTimeout(() => {
            if (flashListRef.current) {
              flashListRef.current.scrollToIndex({ index: initialIndex, animated: false });
            }
          }, 100);
        } else {
          setCurrentPlayingIndex(0);
        }
        
        setIsLoadingVideos(false);
        return;
      }

      // Sinon, charger depuis l'API
      console.log('🌐 Chargement des vidéos depuis l\'API pour:', routeUserId);
      const response = await apiClient.getUserVideos(routeUserId);

      if (response.error) {
        throw new Error(response.error);
      }

      // La structure de réponse est response.data.data pour les vidéos avec pagination
      const videosData = (response.data?.data || []) as VideoItem[];
      console.log('🌐 Vidéos chargées depuis l\'API:', videosData.length);
      setVideos(videosData);
      
      const initialIndex = videosData.findIndex(video => video.id === initialVideoId);
      if (initialIndex !== -1) {
        setCurrentPlayingIndex(initialIndex);
        setTimeout(() => {
          if (flashListRef.current) {
            flashListRef.current.scrollToIndex({ index: initialIndex, animated: false });
          }
        }, 100);
      } else {
        setCurrentPlayingIndex(0);
      }

    } catch (error: any) {
      console.error("Erreur lors du chargement des vidéos:", error.message);
      Alert.alert("Erreur", "Impossible de charger les vidéos de l'utilisateur.");
      setVideos([]);
    } finally {
      setIsLoadingVideos(false);
    }
  }, [routeUserId, initialVideoId, initialVideos]);

  // Fonction pour contrôler la lecture ou la pause d'une vidéo spécifique
  const handlePlayback = useCallback((index: number, shouldPlay: boolean) => {
    const videoPlayer = videoRefs.current[index];
    if (videoPlayer) {
      if (shouldPlay) {
        videoPlayer.playAsync().catch(e => console.error("Erreur lecture vidéo:", e));
      } else {
        videoPlayer.pauseAsync().catch(e => console.error("Erreur pause vidéo:", e));
      }
    }
  }, []);

  // Logique pour détecter les vidéos visibles et incrémenter le compteur de vues
  const onViewableItemsChanged = useRef(async ({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const mainVisible = viewableItems.find((item: any) => item.isViewable && item.index !== undefined);
      if (mainVisible && mainVisible.index !== currentPlayingIndex) {
        setCurrentPlayingIndex(mainVisible.index);
        const videoId = videos[mainVisible.index]?.id;
        if (videoId) {
          try {
            // Appel à votre API Express pour incrémenter le compteur de vues
            await apiClient.recordVideoView(videoId);
            
            // Mise à jour de l'état local des vidéos
            setVideos(prevVideos => prevVideos.map(video =>
              video.id === videoId
                ? { ...video, view_count: (video.view_count || 0) + 1 }
                : video
            ));
          } catch (error: any) {
            console.error("Erreur lors de l'incrémentation du view_count:", error.message);
          }
        }
      }
    }
  });

  // Gérer la suppression d'une vidéo
  const handleDeleteVideo = useCallback(async (videoId: string) => {
    Alert.alert(
      "Supprimer la vidéo",
      "Êtes-vous sûr de vouloir supprimer cette vidéo définitivement ? Cette action est irréversible et supprimera également les commentaires, vues et partages liés.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              if (!currentUserId) {
                Alert.alert("Accès refusé", "Vous devez être connecté pour effectuer cette action.");
                return;
              }

              const response = await apiClient.deleteVideo(videoId);

              if (response.error) {
                throw new Error(response.error);
              }

              Alert.alert("Succès", "La vidéo a été supprimée.");

              const updatedVideos = videos.filter(v => v.id !== videoId);
              setVideos(updatedVideos);

              if (updatedVideos.length === 0) {
                  navigation.goBack();
              } else {
                  const newCurrentIndex = Math.min(currentPlayingIndex, updatedVideos.length - 1);
                  setCurrentPlayingIndex(newCurrentIndex);
                  if (flashListRef.current) {
                    flashListRef.current.scrollToIndex({ index: newCurrentIndex, animated: true });
                  }
              }

            } catch (error: any) {
              console.error("Erreur lors de la suppression de la vidéo:", error.message);
              Alert.alert("Erreur", `Échec de la suppression de la vidéo: ${error.message}`);
            }
          },
        },
      ],
    );
  }, [videos, currentUserId, navigation, currentPlayingIndex, setVideos]);

  // Gérer le partage d'une vidéo
  const handleShareVideo = useCallback(async (video: VideoItem) => {
    try {
      // Note: L'API ne semble pas avoir d'endpoint pour enregistrer les partages actuellement
      // Cette fonctionnalité pourrait être ajoutée plus tard
      
      const result = await Share.share({
        message: `Découvrez cette vidéo unique de ${video.auteur?.username || `${video.auteur?.prenom || ''} ${video.auteur?.nom || ''}`} sur ChatWorld !\n\n "${video.description || ''}"\n\nRegardez-la ici : ${video.url}`,
        url: video.url,
        title: `Vidéo de ${video.auteur?.username || `${video.auteur?.prenom || ''} ${video.auteur?.nom || ''}`} sur ChatWorld`,
      });
      if (result.action === Share.sharedAction) {
        console.log('Partage réussi.');
      } else if (result.action === Share.dismissedAction) {
        console.log('Partage annulé.');
      }
    } catch (error: any) {
      console.error('Erreur lors du partage de la vidéo:', error.message);
      Alert.alert('Erreur de partage', `Impossible de partager la vidéo: ${error.message}`);
    }
  }, [currentUserId]);

  return {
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
  };
};
