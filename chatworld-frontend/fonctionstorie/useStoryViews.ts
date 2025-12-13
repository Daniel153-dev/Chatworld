// hooks/useStoryViews.ts
import { useCallback } from 'react';
import { UserProfile, StoryItem } from './interfaces';
import { API_BASE_URL } from '../config/apiConfig';

interface UseStoryViewsProps {
  myProfile: UserProfile | null;
  myStories: StoryItem[];
  myViewedStoryIds: Set<string>;
  setMyViewedStoryIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  setStoryViewsCount: React.Dispatch<React.SetStateAction<Map<string, number>>>;
  fetchInitialData: () => Promise<void>; // Pour rafraîchir les données après promotion
}

// URL de l'API depuis la configuration centralisée
const API_URL = API_BASE_URL; 

export const useStoryViews = ({
  myProfile,
  myStories,
  myViewedStoryIds,
  setMyViewedStoryIds,
  setStoryViewsCount,
  fetchInitialData,
}: UseStoryViewsProps) => {

  const recordStoryView = useCallback(async (storyId: string) => {
    if (!myProfile) return;

    const isMyOwnStory = myStories.some(s => s.id === storyId);
    if (isMyOwnStory) {
        console.log(`[recordStoryView] Not recording view for my own story: ${storyId}`);
        return;
    }

    // Check if the story has already been viewed in the current session
    if (myViewedStoryIds.has(storyId)) {
      console.log(`[recordStoryView] Story ${storyId} already viewed by user ${myProfile.id} (local cache).`);
      return;
    }

    try {
      // Send a POST request to the API to record the view
      const response = await fetch(`${API_URL}/stories/record-view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story_id: storyId, user_id: myProfile.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        // Check for specific error code from the API (e.g., if a view already exists)
        if (response.status === 409) { // 409 Conflict for existing view
          console.log(`[recordStoryView] Story ${storyId} already viewed by user ${myProfile.id} (DB check via API).`);
        } else {
          console.warn("[recordStoryView] Error recording view:", errorData.message || 'Unknown error');
        }
        return;
      }
      
      console.log(`[recordStoryView] Story ${storyId} viewed by ${myProfile.id}.`);
      setMyViewedStoryIds(prev => new Set(prev).add(storyId));

      // Get view count and check for promotion via API
      const promotionResponse = await fetch(`${API_URL}/stories/check-promotion/${storyId}`);
      if (!promotionResponse.ok) {
          console.error("[recordStoryView] Error checking promotion:", (await promotionResponse.json()).message);
          return;
      }

      const { shouldPromote, newViewsCount } = await promotionResponse.json();
      
      console.log(`[recordStoryView] Story ${storyId} has ${newViewsCount} relevant views.`);

      if (shouldPromote) {
          console.log(`[recordStoryView] Story ${storyId} reached threshold, promoting...`);
          // A separate API call to promote the story
          const promoteResponse = await fetch(`${API_URL}/stories/promote/${storyId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
          });

          if (!promoteResponse.ok) {
              console.error("[recordStoryView] Error promoting story:", (await promoteResponse.json()).message);
          } else {
              console.log(`[recordStoryView] Story ${storyId} successfully promoted.`);
              fetchInitialData();
          }
      }

      // Update local view count for the specific story
      setStoryViewsCount(prev => {
          const newMap = new Map(prev);
          newMap.set(storyId, newViewsCount);
          return newMap;
      });

    } catch (err: any) {
      console.error("[recordStoryView] Unexpected error while recording view:", err);
    }
  }, [myProfile, myStories, myViewedStoryIds, setMyViewedStoryIds, setStoryViewsCount, fetchInitialData]);

  return { recordStoryView };
};