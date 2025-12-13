import { useEffect, useRef, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../src/apiClient'; // Importez votre client d'API pour Express

interface ViewedItem {
  id: string;
  timestamp: number;
}

interface UseViewTrackingOptions {
  itemId: string;
  itemType: 'photo' | 'video';
  userId: string | null;
  onViewIncremented?: (itemId: string) => void;
}

export const useViewTracking = ({
  itemId,
  itemType,
  userId,
  onViewIncremented
}: UseViewTrackingOptions) => {
  const [isVisible, setIsVisible] = useState(false);
  const [visibilityPercentage, setVisibilityPercentage] = useState(0);
  const visibilityStartTime = useRef<number | null>(null);
  const hasBeenViewed = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const viewedItemsKey = `viewed_${itemType}s_${userId}`;

  const getViewedItems = useCallback(async (): Promise<ViewedItem[]> => {
    try {
      const stored = await AsyncStorage.getItem(viewedItemsKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }, [viewedItemsKey]);

  const addViewedItem = useCallback(async (id: string) => {
    try {
      const viewedItems = await getViewedItems();
      const newItem: ViewedItem = {
        id,
        timestamp: Date.now()
      };

      const updatedItems = [newItem, ...viewedItems.slice(0, 999)];
      await AsyncStorage.setItem(viewedItemsKey, JSON.stringify(updatedItems));
    } catch (error) {
      console.warn('Erreur lors de la sauvegarde des vues:', error);
    }
  }, [viewedItemsKey, getViewedItems]);

  const hasItemBeenViewed = useCallback(async (id: string): Promise<boolean> => {
    const viewedItems = await getViewedItems();
    return viewedItems.some(item => item.id === id);
  }, [getViewedItems]);

  const incrementViewCount = useCallback(async () => {
    console.log(`🚀 DÉBUT incrementViewCount pour ${itemType} ${itemId}`);
    console.log(`🚀 userId: ${userId}, hasBeenViewed: ${hasBeenViewed.current}`);

    if (!userId || !itemId || hasBeenViewed.current) {
      console.log(`❌ ARRÊT incrementViewCount: userId=${userId}, itemId=${itemId}, hasBeenViewed=${hasBeenViewed.current}`);
      return;
    }

    const alreadyViewed = await hasItemBeenViewed(itemId);
    if (alreadyViewed) {
      console.log(`❌ ARRÊT incrementViewCount: ${itemType} ${itemId} déjà vu selon le cache`);
      hasBeenViewed.current = true;
      return;
    }

    console.log(`✅ CONTINUONS avec l'incrémentation pour ${itemType} ${itemId}`);

    try {
      if (itemType === 'photo') {
        // Appel dédié pour les photos
        const response = await apiClient.post(`/photos/${itemId}/view`);
        if (response.status === 201 || response.status === 200) {
          console.log(`✅ Vue photo enregistrée avec succès.`);
          await addViewedItem(itemId);
          hasBeenViewed.current = true;
          onViewIncremented?.(itemId);
        } else {
          throw new Error(response.data?.message || 'Erreur lors de l\'enregistrement de la vue photo.');
        }
      } else if (itemType === 'video') {
        // Appel dédié pour les vidéos avec duree_visionnage
        const response = await apiClient.post(`/videos/${itemId}/view`, {
          duree_visionnage: 30  // Durée minimale requise par le backend (30 secondes)
        });
        if (response.status === 201 || response.status === 200) {
          console.log(`✅ Vue vidéo enregistrée avec succès.`);
          await addViewedItem(itemId);
          hasBeenViewed.current = true;
          onViewIncremented?.(itemId);
        } else if (response.status === 409) {
          console.log(`❌ Conflit: ${itemType} ${itemId} déjà vu par l'utilisateur`);
          await addViewedItem(itemId);
          hasBeenViewed.current = true;
        } else {
          throw new Error(response.data?.message || 'Erreur lors de l\'enregistrement de la vue vidéo.');
        }
      }
    } catch (error: any) {
      console.error(`Erreur lors de l'incrémentation des vues:`, error.response?.data?.message || error.message || error);
    }
  }, [userId, itemId, itemType, hasItemBeenViewed, addViewedItem, onViewIncremented]);

  const handleVisibilityChange = useCallback((visible: boolean, percentage: number = 0) => {
    setIsVisible(visible);
    setVisibilityPercentage(percentage);

    if (visible && percentage >= 100 && !hasBeenViewed.current) {
      if (!visibilityStartTime.current) {
        console.log(`⏰ Élément visible à 100% pour ${itemType} ${itemId}, démarrage du timer de 30 secondes`);
        visibilityStartTime.current = Date.now();

        timeoutRef.current = setTimeout(() => {
          console.log(`⏰ 30 secondes écoulées pour ${itemType} ${itemId}, enregistrement de la vue`);
          incrementViewCount();
        }, 30000);
      }
    } else {
      if (visibilityStartTime.current) {
        console.log(`⏹️ Élément plus visible à 100% pour ${itemType} ${itemId}, annulation du timer`);
        visibilityStartTime.current = null;
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
      }
    }
  }, [itemId, itemType, incrementViewCount]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const checkIfViewed = async () => {
      const wasViewed = await hasItemBeenViewed(itemId);
      hasBeenViewed.current = wasViewed;
      console.log(`🔄 Initialisation ${itemType} ${itemId}: hasBeenViewed = ${hasBeenViewed.current}`);
    };
    checkIfViewed();
    visibilityStartTime.current = null;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [itemId, hasItemBeenViewed, itemType]);

  return {
    isVisible,
    visibilityPercentage,
    handleVisibilityChange,
    hasBeenViewed: hasBeenViewed.current
  };
};