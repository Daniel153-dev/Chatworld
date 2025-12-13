import { useCallback } from 'react';
import { useAuth } from './useAuthSession';
import socketService from '../services/socketService';
import { API_BASE_URL } from '../config/apiConfig';

export const useTypingStatus = () => {
    const { token, user } = useAuth();

    // Initialiser Socket.IO si pas déjà fait
    const initializeSocket = useCallback(async () => {
        if (token && user?.id && !socketService.isConnected()) {
            await socketService.initialize(token, user.id);
        }
    }, [token, user?.id]);

    // Envoyer le statut "en train d'écrire" via Socket.IO
    const setTypingStatus = useCallback(async (receiverId: string, isTyping: boolean) => {
        if (!receiverId || !token || !user?.id) return;

        try {
            // S'assurer que Socket.IO est initialisé
            await initializeSocket();

            // Envoyer via Socket.IO
            socketService.sendTypingStatus(receiverId, isTyping);

            console.log(`✅ Statut typing ${isTyping ? 'activé' : 'désactivé'} pour ${receiverId}`);
            console.log(`🔍 Debug envoi - Moi: ${user?.id}, Destinataire: ${receiverId}, Typing: ${isTyping}`);

        } catch (error) {
            console.error('❌ Erreur lors de la mise à jour du statut typing:', error);
        }
    }, [token, user?.id, initializeSocket]);

    // Récupérer le statut typing d'un utilisateur
    const getTypingStatus = useCallback(async (userId: string) => {
        if (!userId || !token) return { is_typing: false, typing_user: null };

        try {
            const response = await fetch(`${API_BASE_URL}/typing/${userId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                }
            });

            if (!response.ok) {
                throw new Error('Échec de la récupération du statut typing');
            }

            const data = await response.json();
            return data.data;

        } catch (error) {
            console.error('❌ Erreur lors de la récupération du statut typing:', error);
            return { is_typing: false, typing_user: null };
        }
    }, [token]);

    return { setTypingStatus, getTypingStatus };
};