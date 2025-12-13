import { useState, useEffect, useCallback } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { API_BASE_URL } from '../config/apiConfig';

// Assurez-vous d'avoir une interface 'StoryItem' et 'UserProfile'
interface UserProfile {
    id: string;
    nom: string;
    photo: string;
    badge_verified: boolean;
    username: string;
}

interface StoryItem {
    id: string;
    user_id: string;
    media_url: string;
    media_type: 'image' | 'video';
    created_at: string;
    expires_at: string;
    visibility: 'public' | 'private';
    view_count: number;
}

interface UserStoryGroup {
    user: UserProfile;
    stories: StoryItem[];
}


interface UseStoriesDataResult {
    loading: boolean;
    myProfile: UserProfile | null;
    myStories: StoryItem[];
    publicUserStories: UserStoryGroup[];
    followedUserStories: UserStoryGroup[];
    myViewedStoryIds: Set<string>;
    storyViewsCount: Map<string, number>;
    fetchInitialData: () => Promise<void>;
    markStoryAsViewed: (storyId: string) => void;
    updateStoryViewsCount: (storyId: string) => void;
}

// URL de l'API depuis la configuration centralisée
const API_URL = API_BASE_URL; 

// Remplacez cette fonction par votre propre logique d'authentification pour obtenir l'ID de l'utilisateur.
// Par exemple, en décodant un token JWT stocké.
const getAuthenticatedUserId = async () => {
    // const token = await AsyncStorage.getItem('userToken');
    // const userId = decodeJwt(token);
    return 'votre-utilisateur-id-actuel'; // Placeholder
};

export const useStoriesData = (): UseStoriesDataResult => {
    const isFocused = useIsFocused();
    const [loading, setLoading] = useState(true);
    const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
    const [myStories, setMyStories] = useState<StoryItem[]>([]);
    const [publicUserStories, setPublicUserStories] = useState<UserStoryGroup[]>([]);
    const [followedUserStories, setFollowedUserStories] = useState<UserStoryGroup[]>([]);
    const [myViewedStoryIds, setMyViewedStoryIds] = useState<Set<string>>(new Set());
    const [storyViewsCount, setStoryViewsCount] = useState<Map<string, number>>(new Map());

    // Fonction utilitaire pour nettoyer les photos et s'assurer que c'est une chaîne
    const cleanPhotoUrl = (photo: string | null | undefined): string => {
        if (!photo || typeof photo !== 'string' || photo.trim().length === 0) {
            return ''; // Retourne une chaîne vide si la photo est null, undefined, ou vide
        }
        return photo;
    };

    const markStoryAsViewed = useCallback(async (storyId: string) => {
        if (!myProfile || myViewedStoryIds.has(storyId)) return;
        try {
            setMyViewedStoryIds(prev => new Set(prev).add(storyId));
            // Appel à l'API pour enregistrer la vue
            await fetch(`${API_URL}/stories/mark-viewed`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: myProfile.id, storyId }),
            });
        } catch (error) {
            console.error("Failed to mark story as viewed:", error);
        }
    }, [myProfile, myViewedStoryIds]);

    const updateStoryViewsCount = useCallback((storyId: string) => {
        setStoryViewsCount(prev => {
            const newMap = new Map(prev);
            const currentCount = newMap.get(storyId) || 0;
            newMap.set(storyId, currentCount + 1);
            return newMap;
        });
    }, []);

    const fetchStoryViewCounts = async (storyIds: string[]) => {
        if (storyIds.length === 0) {
            return new Map();
        }
        try {
            // Appel à l'API pour récupérer les vues
            const response = await fetch(`${API_URL}/stories/views-count`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ storyIds }),
            });
            if (!response.ok) throw new Error("Erreur de récupération des vues.");
            
            const data = await response.json();
            const viewsMap = new Map<string, number>();
            data.forEach((row: any) => viewsMap.set(row.story_id, row.views_count));
            return viewsMap;
        } catch (err) {
            console.error("Erreur lors de la récupération des vues:", err);
            return new Map();
        }
    };

    const fetchPublicAndFollowedStories = useCallback(async (userId: string) => {
        try {
            // Appel à l'API pour récupérer les stories publiques et suivies
            const response = await fetch(`${API_URL}/stories/public-and-followed/${userId}`);
            if (!response.ok) throw new Error("Erreur de récupération des stories.");
            
            const { storiesData, followedUserIds } = await response.json();
            
            const allFetchedStoryIds = storiesData.map((s: any) => s.id);
            const viewsCountMap = await fetchStoryViewCounts(allFetchedStoryIds);

            const newFollowedUserStoriesMap = new Map<string, UserStoryGroup>();
            const newPublicUserStoriesMap = new Map<string, UserStoryGroup>();

            storiesData.forEach((story: any) => {
                const userProfile = {
                    id: story.user_id,
                    nom: story.nom,
                    photo: cleanPhotoUrl(story.photo),
                    badge_verified: story.badge_verified,
                    username: story.username,
                } as UserProfile;
                const viewsCount = viewsCountMap.get(story.id) || 0;
                
                const storyItem = { ...story, view_count: viewsCount } as StoryItem;

                if (followedUserIds.includes(userProfile.id)) {
                    if (!newFollowedUserStoriesMap.has(userProfile.id)) {
                        newFollowedUserStoriesMap.set(userProfile.id, { user: userProfile, stories: [] });
                    }
                    newFollowedUserStoriesMap.get(userProfile.id)?.stories.push(storyItem);
                }

                if (story.visibility === 'public') {
                    if (!newPublicUserStoriesMap.has(userProfile.id)) {
                        newPublicUserStoriesMap.set(userProfile.id, { user: userProfile, stories: [] });
                    }
                    newPublicUserStoriesMap.get(userProfile.id)?.stories.push(storyItem);
                }
            });

            setFollowedUserStories(Array.from(newFollowedUserStoriesMap.values()));
            setPublicUserStories(Array.from(newPublicUserStoriesMap.values()));

        } catch (err) {
            console.error("Erreur lors de la récupération des stories:", err);
        }
    }, []);

    const fetchInitialData = useCallback(async () => {
        setLoading(true);
        try {
            const userId = await getAuthenticatedUserId();
            if (!userId) {
                setLoading(false);
                return;
            }

            // Récupérer le profil, les stories de l'utilisateur et ses vues en parallèle
            const [profileResponse, myStoriesResponse, myViewsResponse] = await Promise.all([
                fetch(`${API_URL}/users/profile/${userId}`),
                fetch(`${API_URL}/stories/my-stories/${userId}`),
                fetch(`${API_URL}/stories/my-viewed/${userId}`),
            ]);

            if (!profileResponse.ok || !myStoriesResponse.ok || !myViewsResponse.ok) {
                throw new Error("Erreur lors de la récupération des données initiales.");
            }

            const profileData = await profileResponse.json();
            const myStoriesData = await myStoriesResponse.json();
            const myViewsData = await myViewsResponse.json();
            
            setMyProfile(profileData as UserProfile);
            setMyStories(myStoriesData as StoryItem[]);

            const myStoryIds = myStoriesData.map((s: any) => s.id);
            const myViewsCountMap = await fetchStoryViewCounts(myStoryIds);
            setStoryViewsCount(myViewsCountMap);

            setMyViewedStoryIds(new Set(myViewsData.map((v: any) => v.story_id)));

        } catch (error: any) {
            console.error("Error fetching initial data:", error.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isFocused) {
            fetchInitialData();
        }
    }, [isFocused, fetchInitialData]);

    useEffect(() => {
        if (!myProfile || !isFocused) return;
        
        
        const intervalId = setInterval(() => {
            fetchStoryViewCounts(myStories.map(s => s.id)).then(viewsMap => {
                setStoryViewsCount(viewsMap);
            });
            fetchPublicAndFollowedStories(myProfile.id);
        }, 10000); // 10 secondes

        return () => clearInterval(intervalId);
    }, [isFocused, myProfile, myStories, fetchStoryViewCounts, fetchPublicAndFollowedStories]);


    return {
        loading,
        myProfile,
        myStories,
        publicUserStories,
        followedUserStories,
        myViewedStoryIds,
        storyViewsCount,
        fetchInitialData,
        markStoryAsViewed,
        updateStoryViewsCount,
    };
};