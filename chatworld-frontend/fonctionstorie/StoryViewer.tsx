import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import StoryViewerModal from './StoryViewerModal';
import { useRoute, useNavigation } from '@react-navigation/native';
import { UserProfile, StoryItem } from './interfaces';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { API_BASE_URL } from '../config/apiConfig';

interface RouteParams {
  initialUser: UserProfile;
  initialStories: StoryItem[];
  initialIndex: number;
}

const API_URL = API_BASE_URL.replace('/api', '');

const StoryViewer: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const params = route.params as RouteParams | undefined;

  const initialUser = params?.initialUser;
  const initialStories = params?.initialStories || [];
  const initialIndex = params?.initialIndex ?? 0;

  const [storyViewsCount, setStoryViewsCount] = useState<Map<string, number>>(new Map());
  const hasLoadedViewCounts = useRef(false);

  // Créer le profil de l'utilisateur connecté
  const myProfile: UserProfile | null = user ? {
    id: user.id,
    username: user.username || '',
    prenom: user.prenom || '',
    nom: user.nom || '',
    photo: user.photo || '',
    badge_verified: user.badge_verified || false
  } : null;

  // Mémoriser les story IDs pour éviter les boucles infinies
  const storyIds = useMemo(() => initialStories.map(s => s.id), []);

  console.log('🎬 StoryViewer params:', {
    hasUser: !!initialUser,
    storiesCount: initialStories.length,
    index: initialIndex,
    myProfileId: myProfile?.id,
    initialUserId: initialUser?.id
  });

  // Si pas de données valides, retourner à l'écran précédent
  if (!initialUser || initialStories.length === 0) {
    console.error('❌ StoryViewer: Données invalides');
    navigation.goBack();
    return null;
  }

  const handleClose = () => {
    navigation.goBack();
  };

  // Fonction pour récupérer les compteurs de vues
  const fetchViewCounts = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;

    try {
      const response = await fetch(`${API_URL}/api/stories/views-count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storyIds: ids }),
      });

      if (!response.ok) {
        console.error('❌ Erreur récupération view counts');
        return;
      }

      const data = await response.json();
      const newViewsMap = new Map<string, number>();
      data.forEach((row: any) => newViewsMap.set(row.story_id, row.views_count));
      setStoryViewsCount(newViewsMap);

      console.log('✅ View counts récupérés:', data);
    } catch (error) {
      console.error('❌ Erreur fetchViewCounts:', error);
    }
  }, []);

  // Charger les compteurs de vues une seule fois au démarrage
  useEffect(() => {
    if (!hasLoadedViewCounts.current && storyIds.length > 0) {
      hasLoadedViewCounts.current = true;
      fetchViewCounts(storyIds);
    }
  }, []);

  // Fonction pour enregistrer une vue
  const recordStoryView = useCallback(async (storyId: string) => {
    if (!myProfile) {
      console.log('⚠️ Pas d\'utilisateur connecté, vue non enregistrée');
      return;
    }

    try {
      console.log('📊 Enregistrement vue pour story:', storyId, 'par user:', myProfile.id);

      const response = await fetch(`${API_URL}/api/stories/${storyId}/view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_id: myProfile.id }),
      });

      if (!response.ok) {
        console.error('❌ Erreur enregistrement vue');
        return;
      }

      const result = await response.json();
      console.log('✅ Vue enregistrée:', result);

      // Mettre à jour localement le compteur au lieu de recharger tous les compteurs
      if (result.view_count !== undefined) {
        setStoryViewsCount(prev => {
          const newMap = new Map(prev);
          newMap.set(storyId, result.view_count);
          return newMap;
        });
      }

    } catch (error) {
      console.error('❌ Erreur recordStoryView:', error);
    }
  }, [myProfile]);

  return (
    <View style={{ flex: 1 }}>
      <StoryViewerModal
        isVisible={true}
        onClose={handleClose}
        myProfile={myProfile}
        initialUser={initialUser}
        initialStories={initialStories}
        initialIndex={initialIndex}
        recordStoryView={recordStoryView}
        storyViewsCount={storyViewsCount}
      />
    </View>
  );
};

export default StoryViewer;
