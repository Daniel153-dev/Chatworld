import { useEffect, useRef, useCallback } from 'react';
import apiClient from '../src/apiClient';

interface UseVideoViewOptions {
  videoId: string;
  isPlaying: boolean;
  isVisible: boolean; // Si la vidéo est visible à l'écran
  onViewRecorded?: (data: any) => void;
  onError?: (error: any) => void;
}

interface ViewData {
  video_id: string;
  duree_visionnage: number;
  new_view_count?: number;
  already_viewed: boolean;
}

/**
 * Hook pour enregistrer automatiquement les vues vidéo après 30 secondes de visionnage
 * - Suit le temps de visionnage uniquement quand la vidéo est en lecture et visible
 * - Enregistre la vue une seule fois par utilisateur par vidéo
 * - Gère la mise à jour de la durée si l'utilisateur revient
 */
export const useVideoView = ({
  videoId,
  isPlaying,
  isVisible,
  onViewRecorded,
  onError
}: UseVideoViewOptions) => {
  const watchTimeRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const viewRecordedRef = useRef(false);
  const lastRecordedTimeRef = useRef(0);

  // Fonction pour enregistrer la vue
  const recordView = useCallback(async (watchTime: number) => {
    if (!videoId || watchTime < 30) return;

    try {
      console.log(`🎥 [HOOK] Enregistrement vue pour vidéo ${videoId}, durée: ${watchTime}s`);
      console.log(`🎥 [HOOK] URL complète: /videos/${videoId}/view`);

      const response = await apiClient.post(`/videos/${videoId}/view`, {
        duree_visionnage: Math.floor(watchTime)
      });

      if (response.data?.success) {
        const viewData: ViewData = response.data.data;
        console.log(`🎥 [HOOK] Vue enregistrée:`, viewData);

        if (!viewData.already_viewed) {
          viewRecordedRef.current = true;
        }

        lastRecordedTimeRef.current = watchTime;
        onViewRecorded?.(viewData);
      }
    } catch (error) {
      console.error('❌ [HOOK] Erreur enregistrement vue:', error);
      onError?.(error);
    }
  }, [videoId, onViewRecorded, onError]);

  // Démarrer/arrêter le compteur de temps
  useEffect(() => {
    if (isPlaying && isVisible && videoId) {
      // Démarrer le compteur
      intervalRef.current = setInterval(() => {
        watchTimeRef.current += 1;

        // Enregistrer la vue après 30 secondes pour la première fois
        if (watchTimeRef.current >= 30 && !viewRecordedRef.current) {
          recordView(watchTimeRef.current);
        }

        // Mettre à jour la durée toutes les 30 secondes après le premier enregistrement
        else if (watchTimeRef.current > lastRecordedTimeRef.current &&
                 watchTimeRef.current % 30 === 0 &&
                 viewRecordedRef.current) {
          recordView(watchTimeRef.current);
        }
      }, 1000);
    } else {
      // Arrêter le compteur
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isPlaying, isVisible, videoId, recordView]);

  // Reset quand la vidéo change
  useEffect(() => {
    watchTimeRef.current = 0;
    viewRecordedRef.current = false;
    lastRecordedTimeRef.current = 0;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [videoId]);

  // Cleanup final
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    watchTime: watchTimeRef.current,
    viewRecorded: viewRecordedRef.current,
    lastRecordedTime: lastRecordedTimeRef.current
  };
};