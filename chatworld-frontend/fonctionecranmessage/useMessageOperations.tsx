// fonctionecranmessage/useMessageOperations.ts

import { useCallback } from 'react';
import { API_BASE_URL, WEBSOCKET_URL } from '../config/apiConfig';
// Utiliser le WebSocket natif pour React Native

export const useMessageOperations = () => {

    // ✅ Marquer les messages comme lus via une requête HTTP
    const markMessagesAsRead = useCallback(async (otherUserId: string, token: string) => {
        if (!otherUserId || !token) return;

        try {
            const response = await fetch(`${API_BASE_URL}/messages/read/${otherUserId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Échec de la mise à jour des messages.');
            }

            console.log('✅ Messages marqués comme lus avec succès sur le serveur.');

            // ✅ Le serveur backend se charge automatiquement d'envoyer la notification WebSocket
            // aux expéditeurs pour les informer que leurs messages ont été lus

        } catch (error) {
            console.error('❌ Erreur lors de la mise à jour des messages lus:', error);
        }
    }, []);

    // ✅ Envoyer le statut de frappe via WebSocket
    const sendTypingStatus = useCallback(async (currentUserId: string, otherUserId: string) => {
        if (!currentUserId || !otherUserId) return;
        
        // Créer une connexion WebSocket dédiée si elle n'existe pas déjà
        const ws = new WebSocket(`${WEBSOCKET_URL}/typing`);

        ws.onopen = () => {
            ws.send(JSON.stringify({
                type: 'typing_status',
                senderId: currentUserId,
                recipientId: otherUserId,
                isTyping: true,
            }));
            ws.close();
        };

        ws.onerror = (e) => console.error('Erreur WebSocket pour le statut de frappe:', e);

    }, []);

    // ✅ Supprimer le statut de frappe via WebSocket
    const removeTypingStatus = useCallback(async (currentUserId: string, otherUserId: string) => {
        if (!currentUserId || !otherUserId) return;

        const ws = new WebSocket(`${WEBSOCKET_URL}/typing`);
        
        ws.onopen = () => {
            ws.send(JSON.stringify({
                type: 'typing_status',
                senderId: currentUserId,
                recipientId: otherUserId,
                isTyping: false,
            }));
            ws.close();
        };

        ws.onerror = (e) => console.error('Erreur WebSocket pour le statut de frappe:', e);

    }, []);

    // ✅ Supprimer un message via une requête HTTP
    const deleteMessage = useCallback(async (messageId: string, token: string) => {
        if (!messageId || !token) return;

        try {
            const response = await fetch(`${API_BASE_URL}/messages/${messageId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Échec de la suppression du message.');
            }
            
            console.log('🗑️ Message supprimé avec succès sur le serveur.');

        } catch (error) {
            console.error('❌ Erreur lors de la suppression du message:', error);
        }
    }, []);

    return { markMessagesAsRead, sendTypingStatus, removeTypingStatus, deleteMessage };
};