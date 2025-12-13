import { useCallback } from 'react';
import apiClient from '../src/apiClient';

interface UseConversationActionsProps {
    onActionSuccess: () => void; // Callback à appeler après une action réussie (par exemple, recharger la liste)
    currentUserId: string | null;
}

interface UseConversationActionsResult {
    handleAcceptRequest: (currentUserId: string, conversationId: string) => Promise<void>;
    handleDeclineRequest: (currentUserId: string, conversationId: string) => Promise<void>;
    deleteConversation: (conversationId: string) => Promise<void>;
}

export const useConversationActions = ({ onActionSuccess, currentUserId }: UseConversationActionsProps): UseConversationActionsResult => {

    /**
     * Accepte une demande de conversation en mettant à jour le statut via l'API Express.
     * @param currentUserId L'ID de l'utilisateur actuel.
     * @param conversationId L'ID de la conversation à accepter.
     */
    const handleAcceptRequest = useCallback(async (currentUserId: string, conversationId: string) => {
        if (!currentUserId || !conversationId) {
            console.error('Missing currentUserId or conversationId');
            return;
        }

        try {
            const response = await apiClient.put(`/conversations/${conversationId}/accept`, {
                userId: currentUserId
            });

            if (response.status === 200) {
                console.log('✅ Message request accepted successfully');
                onActionSuccess();
            }
        } catch (error) {
            console.error('❌ Error accepting message request:', error);
        }
    }, [onActionSuccess]);

    /**
     * Décline une demande de conversation en mettant à jour le statut via l'API Express.
     * @param currentUserId L'ID de l'utilisateur actuel.
     * @param conversationId L'ID de la conversation à décliner.
     */
    const handleDeclineRequest = useCallback(async (currentUserId: string, conversationId: string) => {
        if (!currentUserId || !conversationId) {
            console.error('Missing currentUserId or conversationId');
            return;
        }

        try {
            const response = await apiClient.put(`/conversations/${conversationId}/decline`, {
                userId: currentUserId
            });

            if (response.status === 200) {
                console.log('✅ Message request declined successfully');
                onActionSuccess();
            }
        } catch (error) {
            console.error('❌ Error declining message request:', error);
        }
    }, [onActionSuccess]);

    /**
     * Supprime complètement une conversation via l'API Express.
     * @param conversationId L'ID de la conversation à supprimer (format: userId1_userId2).
     */
    const deleteConversation = useCallback(async (conversationId: string) => {
        if (!currentUserId || !conversationId) {
            console.error('Missing currentUserId or conversationId');
            return;
        }

        try {
            // Extract other user ID from conversationId (format: userId1_userId2)
            const userIds = conversationId.split('_');
            const otherUserId = userIds[0] === currentUserId ? userIds[1] : userIds[0];

            if (!otherUserId) {
                console.error('Could not extract other user ID from conversationId:', conversationId);
                return;
            }

            console.log('🗑️ Deleting conversation with user:', otherUserId);

            const response = await apiClient.delete(`/messages/conversation/${otherUserId}`);

            if (response.status === 200) {
                console.log('✅ Conversation supprimée avec succès');
                onActionSuccess();
            }
        } catch (error) {
            console.error('❌ Error deleting conversation:', error);
        }
    }, [onActionSuccess, currentUserId]);

    return {
        handleAcceptRequest,
        handleDeclineRequest,
        deleteConversation,
    };
};