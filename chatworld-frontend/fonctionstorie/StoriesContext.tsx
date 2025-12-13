import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, StoryItem } from './interfaces';
import { TikTokPromotionSystem } from '../components/VideophotonotePromotionSystem';
import { API_BASE_URL } from '../config/apiConfig';

// Définition de l'interface pour le contexte
interface GroupedStories {
  [userId: string]: {
    user: UserProfile;
    stories: StoryItem[];
  };
}

interface StoriesContextType {
  myStories: StoryItem[];
  followingStories: StoryItem[];
  promotedStories: StoryItem[];
  groupedStories: GroupedStories;
  loading: boolean;
  refreshStories: () => Promise<void>;
  updateMyStories: (newStory: StoryItem) => void;
  incrementStoryViewCount: (storyId: string) => void;
}

const StoriesContext = createContext<StoriesContextType | undefined>(undefined);

// URL de l'API depuis la configuration centralisée
const API_URL = API_BASE_URL; 

export const StoriesProvider = ({
  children,
  userId,
}: {
  children: React.ReactNode;
  userId: string | null;
}) => {
  const [myStories, setMyStories] = useState<StoryItem[]>([]);
  const [followingStories, setFollowingStories] = useState<StoryItem[]>([]);
  const [promotedStories, setPromotedStories] = useState<StoryItem[]>([]);
  const [groupedStories, setGroupedStories] = useState<GroupedStories>({});
  const [loading, setLoading] = useState(true);

  // Instance du système de promotion TikTok pour les stories
  const tikTokPromotionSystem = new TikTokPromotionSystem();

  /**
   * Filtre les stories populaires selon le nouveau critère :
   * 500+ vues en moins d'1 heure (au lieu de 2+ vues en 24h)
   * Les stories sponsorisées sont TOUJOURS incluses, peu importe les vues
   */
  const filterPopularStories = useCallback((stories: StoryItem[]): StoryItem[] => {
    const now = new Date();

    return stories.filter(story => {
      // ✅ Les stories sponsorisées passent toujours le filtre
      if (story.is_sponsored) {
        return true;
      }

      const createdAt = new Date(story.created_at);
      const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

      // Nouveau critère : 500+ vues et créé il y a moins d'1 heure
      return story.view_count >= 500 && hoursSinceCreation <= 1;
    });
  }, []);

  /**
   * Fonction pour récupérer toutes les stories nécessaires (miennes, abonnements, promues).
   * Utilise useCallback pour éviter une recréation inutile de la fonction.
   */
  const fetchInitialData = useCallback(async () => {
    setLoading(true);

    if (!userId) {
      console.warn('WARN: userId est null ou non défini.');
      setLoading(false);
      return;
    }

    try {
      // Met à jour les appels pour utiliser les endpoints d'API Express
      const [
        myStoriesResponse,
        followingStoriesResponse,
        promotedStoriesResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/stories/my-stories/${userId}`),
        fetch(`${API_URL}/stories/following-stories/${userId}`),
        fetch(`${API_URL}/stories/promoted-stories`), // Garder l'ancien endpoint
      ]);

      const myStoriesData = await myStoriesResponse.json();
      const followingStoriesData = await followingStoriesResponse.json();
      const promotedStoriesData = await promotedStoriesResponse.json();

      if (!myStoriesResponse.ok || !followingStoriesResponse.ok || !promotedStoriesResponse.ok) {
        throw new Error('Failed to fetch stories data from API');
      }

      // Combine toutes les stories disponibles pour appliquer le nouveau critère
      const allAvailableStories = [
        ...myStoriesData,
        ...followingStoriesData,
        ...promotedStoriesData
      ];

      // Applique le nouveau critère de popularité : 500+ vues en moins d'1 heure
      const popularStoriesData = filterPopularStories(allAvailableStories);

      console.log('🔥 DEBUG - My stories:', myStoriesData);
      console.log('🔥 DEBUG - Following stories:', followingStoriesData);
      console.log('🔥 DEBUG - All available stories combined:', allAvailableStories.length);
      console.log('🔥 DEBUG - Popular stories (nouveau critère 500+ vues/1h):', popularStoriesData);

      // Met à jour les états avec les données récupérées
      setMyStories(myStoriesData);
      setFollowingStories(followingStoriesData);
      setPromotedStories(popularStoriesData); // Utilise les stories filtrées selon le nouveau critère

      // Regroupe toutes les stories par utilisateur
      const allStories = [
        ...myStoriesData,
        ...followingStoriesData,
        ...popularStoriesData, // Utilise les stories filtrées selon le nouveau critère
      ];

      const newGroupedStories = allStories.reduce((acc, story) => {
        const user = story.user;
        if (user && user.id) {
          if (!acc[user.id]) {
            acc[user.id] = { user, stories: [] };
          }
          acc[user.id].stories.push(story);
        }
        return acc;
      }, {} as GroupedStories);

      setGroupedStories(newGroupedStories);
    } catch (error) {
      console.error('ERREUR: Échec du chargement des données des stories.', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Effect pour le chargement initial des données
  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Fonction pour rafraîchir les stories
  const refreshStories = useCallback(async () => {
    await fetchInitialData();
  }, [fetchInitialData]);

  // Fonction pour ajouter une nouvelle story à la liste locale
  const updateMyStories = useCallback((newStory: StoryItem) => {
    setMyStories((prevStories) => [newStory, ...prevStories]);
  }, []);

  // Fonction pour incrémenter le nombre de vues d'une story
  const incrementStoryViewCount = useCallback((storyId: string) => {
    setGroupedStories((prevGroupedStories) => {
      const newGroupedStories = { ...prevGroupedStories };
      for (const userId in newGroupedStories) {
        const userStories = newGroupedStories[userId].stories;
        const storyToUpdate = userStories.find((s) => s.id === storyId);
        if (storyToUpdate) {
          // On assume que le backend a déjà incrémenté le compteur
          // On met à jour l'état local pour refléter ce changement
          storyToUpdate.view_count = (storyToUpdate.view_count || 0) + 1;
          break; // Sort de la boucle une fois la story trouvée
        }
      }
      return newGroupedStories;
    });
  }, []);

  // Valeur fournie par le contexte
  const value = {
    myStories,
    followingStories,
    promotedStories,
    groupedStories,
    loading,
    refreshStories,
    updateMyStories,
    incrementStoryViewCount,
  };

  return <StoriesContext.Provider value={value}>{children}</StoriesContext.Provider>;
};

// Hook personnalisé pour accéder au contexte
export const useStories = () => {
  const context = useContext(StoriesContext);
  if (context === undefined) {
    throw new Error('useStories doit être utilisé à l\'intérieur d\'un StoriesProvider');
  }
  return context;
};