// fonctionecranmessage/useSendMessage.ts

import { useState, useCallback } from 'react';
import { API_BASE_URL } from '../config/apiConfig';
import { Message } from './messageTypes';
import { useAuth } from './useAuthSession'; // Utilisation du hook d'authentification
import { sendMessagePushNotification } from '../services/notificationService'; // Reste inchangé

interface UseSendMessageProps {
    currentUserId: string;
    otherUserId: string;
    onMessageSent: (message: Message) => void;
    onMessageFailed: (tempMessageId: string) => void;
    conversationId: string;
}

interface UseSendMessageResult {
    sendMessage: (content: string) => Promise<void>;
    isSending: boolean;
    error: string | null;
}

export const useSendMessage = ({
    currentUserId,
    otherUserId,
    onMessageSent,
    onMessageFailed,
    conversationId
}: UseSendMessageProps): UseSendMessageResult => {
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { token } = useAuth();

    const sendMessage = useCallback(async (content: string) => {
        if (!currentUserId || !otherUserId || !content.trim()) {
            setError("Le contenu du message est vide ou les IDs d'utilisateur sont manquants.");
            return;
        }

        if (!token) {
            setError("Token d'authentification manquant.");
            return;
        }

        setIsSending(true);
        setError(null);

        try {
            // Requête POST vers l'API Express.js
            const response = await fetch(`${API_BASE_URL}/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    receiver_id: otherUserId,
                    content: content.trim(),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || errorData.error || `Échec de l'envoi du message. Status: ${response.status}`);
            }

            const responseData = await response.json();

            if (!responseData.success || !responseData.data || !responseData.data.message) {
                throw new Error('Structure de réponse invalide du serveur');
            }

            const messageSent = responseData.data.message;
            onMessageSent(messageSent);

          
            try {
                 // Remplacez cette logique par la récupération du nom d'utilisateur si nécessaire
                const senderName = 'Utilisateur'; // Exemple

                await sendMessagePushNotification({
                    senderId: currentUserId,
                    recipientId: otherUserId,
                    messageText: content.trim(),
                    senderName: senderName,
                    conversationId: conversationId
                });
            } catch (notificationError) {
                console.error('Erreur lors de l\'envoi de la notification push:', notificationError);
            }

        } catch (e: any) {
            console.error('Erreur lors de l\'envoi du message:', e);
            setError(e.message || 'Erreur lors de l\'envoi du message');
            onMessageFailed('');
        } finally {
            setIsSending(false);
        }
    }, [currentUserId, otherUserId, onMessageSent, onMessageFailed, conversationId, token]);

    return {
        sendMessage,
        isSending,
        error,
    };
};