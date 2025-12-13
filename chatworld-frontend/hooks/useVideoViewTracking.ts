import { useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../src/apiClient'; // Importez votre client d'API pour Express

interface ViewedItem {
  id: string;
  timestamp: number;
}

interface UseVideoViewTrackingOptions {
  videoId: string;
  userId: string | null;
  isPlaying: boolean;
  onViewIncremented?: (videoId: string) => void;
}

export const useVideoViewTracking = ({
  videoId,
  userId,
  isPlaying,
  onViewIncremented
}: UseVideoViewTrackingOptions) => {
  const hasBeenViewed = useRef(false);
  const viewedVideosKey = `viewed_videos_${userId}`;
  const viewingTimer = useRef<NodeJS.Timeout | null>(null);
  const viewingStartTime = useRef<number | null>(null);

  const getViewedVideos = useCallback(async (): Promise<ViewedItem[]> => {
    try {
      const stored = await AsyncStorage.getItem(viewedVideosKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }, [viewedVideosKey]);

  const addViewedVideo = useCallback(async (id: string) => {
    try {
      const viewedVideos = await getViewedVideos();
      const newItem: ViewedItem = {
        id,
        timestamp: Date.now()
      };

      const updatedItems = [newItem, ...viewedVideos.slice(0, 999)];
      await AsyncStorage.setItem(viewedVideosKey, JSON.stringify(updatedItems));
    } catch (error) {
      console.warn('Erreur lors de la sauvegarde des vues vidéo:', error);
    }
  }, [viewedVideosKey, getViewedVideos]);

  const hasVideoBeenViewed = useCallback(async (id: string): Promise<boolean> => {
    const viewedVideos = await getViewedVideos();
    return viewedVideos.some(item => item.id === id);
  }, [getViewedVideos]);

  const incrementingRef = useRef(false);

  const incrementVideoViewCount = useCallback(async () => {
    if (!userId || !videoId || hasBeenViewed.current || incrementingRef.current) {
      console.log(`🛑 Blocage incrémentation: userId=${userId}, videoId=${videoId}, hasBeenViewed=${hasBeenViewed.current}, incrementing=${incrementingRef.current}`);
      return;
    }

    incrementingRef.current = true;

    const alreadyViewed = await hasVideoBeenViewed(videoId);
    if (alreadyViewed) {
      console.log(`🎬 Vidéo ${videoId} déjà vue localement, pas d'incrémentation`);
      incrementingRef.current = false;
      return;
    }

    console.log(`🎬 Incrémentation des vues pour la vidéo ${videoId}`);

    try {
      console.log(`🔍 Envoi de la requête au backend pour incrémenter la vue...`);
      // Remplacer toutes les requêtes Supabase par un seul appel à votre endpoint Express
      const response = await apiClient.post(`/videos/${videoId}/view`, {
        duree_visionnage: 30 // 30 secondes minimum pour correspondre au backend
      });

      if (response.data?.success) {
        console.log(`✅ Vue enregistrée avec succès:`, response.data.data);

        // Marquer comme vu localement
        await addViewedVideo(videoId);
        hasBeenViewed.current = true;

        // Callback optionnel pour mettre à jour l'UI
        onViewIncremented?.(videoId);
      } else {
        throw new Error(response.data?.message || 'Erreur inconnue lors de l\'enregistrement de la vue.');
      }

    } catch (error: any) {
      console.error(`❌ Erreur lors de l'incrémentation des vues vidéo:`, error.message);
    } finally {
      incrementingRef.current = false;
    }
  }, [userId, videoId, hasVideoBeenViewed, addViewedVideo, onViewIncremented]);


  useEffect(() => {
    const checkIfViewed = async () => {
      const wasViewed = await hasVideoBeenViewed(videoId);
      hasBeenViewed.current = wasViewed;
      console.log(`🔄 Initialisation vidéo ${videoId}: hasBeenViewed = ${hasBeenViewed.current}`);
    };
    checkIfViewed();

    incrementingRef.current = false;
    if (viewingTimer.current) {
      clearTimeout(viewingTimer.current);
      viewingTimer.current = null;
    }
    viewingStartTime.current = null;
  }, [videoId, hasVideoBeenViewed]);

  useEffect(() => {
    if (isPlaying && !hasBeenViewed.current) {
      console.log(`▶️ Vidéo ${videoId} commence à jouer, démarrage du timer de 30 secondes`);

      viewingStartTime.current = Date.now();

      viewingTimer.current = setTimeout(() => {
        console.log(`⏰ 30 secondes écoulées pour la vidéo ${videoId}, enregistrement de la vue`);
        incrementVideoViewCount();
      }, 30000);

    } else if (!isPlaying || hasBeenViewed.current) {
      if (viewingTimer.current) {
        const reason = !isPlaying ? "mise en pause" : "déjà vue";
        console.log(`⏸️ Vidéo ${videoId} ${reason}, annulation du timer`);
        clearTimeout(viewingTimer.current);
        viewingTimer.current = null;
      }
      viewingStartTime.current = null;
    }

    return () => {
      if (viewingTimer.current) {
        clearTimeout(viewingTimer.current);
        viewingTimer.current = null;
      }
    };
  }, [isPlaying, incrementVideoViewCount, videoId]);

  return {
    hasBeenViewed: hasBeenViewed.current
  };
};