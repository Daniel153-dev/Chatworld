import { useCallback } from 'react';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express

export const useFollowerCheck = () => {
    const checkIsFollowing = useCallback(async (currentUserId: string, otherUserId: string): Promise<boolean> => {
        if (!currentUserId || !otherUserId) return false;

        try {
            const response = await apiClient.api.get(`/followers/check`, {
                params: {
                    follower_id: currentUserId,
                    following_id: otherUserId
                }
            });

            if (response.status === 200) {
                return response.data.isFollowing;
            }

            return false;
        } catch (error: any) {
            console.error('Error checking follow status:', error.message);
            return false;
        }
    }, []);

    const checkAreMutualFollowers = useCallback(async (user1Id: string, user2Id: string): Promise<boolean> => {
        if (!user1Id || !user2Id) return false;

        try {
            const [isUser1FollowingUser2, isUser2FollowingUser1] = await Promise.all([
                checkIsFollowing(user1Id, user2Id),
                checkIsFollowing(user2Id, user1Id)
            ]);

            return isUser1FollowingUser2 || isUser2FollowingUser1;
        } catch (error: any) {
            console.error('Error checking mutual follow status:', error.message);
            return false;
        }
    }, [checkIsFollowing]);

    return {
        checkIsFollowing,
        checkAreMutualFollowers
    };
};