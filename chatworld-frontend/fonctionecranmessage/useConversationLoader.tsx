import { useState, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '../config/apiConfig';
import { useAuth } from './useAuthSession'; // Utilisation du hook d'authentification
import { useIsFocused } from '@react-navigation/native';
import socketService from '../services/socketService';
import { type Message } from './messageTypes';
// Utiliser le WebSocket global natif en React Native

interface UseConversationLoaderProps {
    currentUserId: string | null;
    otherUserId?: string;
}

interface ConversationListItem {
    conversationId: string;
    lastMessageContent: string;
    lastMessageTimestamp: string;
    otherUserPhoto: string;
    otherUserPrenom: string;
    otherUserNom: string;
    otherUserId: string;
    unreadCount: number;
    otherUserVerified: boolean;
    otherUserIsAdmin?: boolean;
}


interface UseConversationLoaderResult {
    messages: Message[];
    conversations: ConversationListItem[];
    loading: boolean;
    otherUserIsTyping: boolean;
    loadConversationList: () => Promise<void>;
    loadSpecificConversation: () => Promise<void>;
    loadMoreMessages: () => Promise<void>;
    addMessageToList: (message: Message) => void; // Nouvelle fonction
    pendingConversations: ConversationListItem[];
    filteredConversations: ConversationListItem[];
    searchQuery: string;
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
    showPendingRequestsView: boolean;
    setShowPendingRequestsView: React.Dispatch<React.SetStateAction<boolean>>;
    conversationId: string | null;
}

export const useConversationLoader = ({ currentUserId, otherUserId }: UseConversationLoaderProps): UseConversationLoaderResult => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [conversations, setConversations] = useState<ConversationListItem[]>([]);
    const [pendingConversations, setPendingConversations] = useState<ConversationListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [otherUserIsTyping, setOtherUserIsTyping] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showPendingRequestsView, setShowPendingRequestsView] = useState(false);
    const [conversationId, setConversationId] = useState<string | null>(null);

    const isFocused = useIsFocused();
    const { token } = useAuth();

    // Logique de chargement initial des messages de la conversation
    const loadSpecificConversation = useCallback(async () => {
        if (!currentUserId || !otherUserId) {
            setLoading(false);
            return;
        }

        // L'ID de conversation est maintenant une convention de votre backend
        const convId = [currentUserId, otherUserId].sort().join('_');
        setConversationId(convId);
        setLoading(true);

        try {
            // Requête HTTP pour obtenir les messages
            const response = await fetch(`${API_BASE_URL}/messages/conversation/${otherUserId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) {
                throw new Error('Failed to load messages');
            }
            const data = await response.json();
            const fetchedMessages: Message[] = data.success ? data.data.messages : [];

            // DEBUG: Log pour vérifier les données story dans les messages
            fetchedMessages.forEach((msg, index) => {
                if (msg.story_id || msg.story_media_url) {
                    console.log(`📥 Message ${index} avec story:`, {
                        id: msg.id,
                        content: msg.content,
                        story_id: msg.story_id,
                        story_media_url: msg.story_media_url,
                        story_media_type: msg.story_media_type,
                        story_caption: msg.story_caption
                    });
                }
            });

            setMessages(fetchedMessages);

        } catch (e: any) {
            console.error("Erreur lors du chargement de la conversation:", e);
        } finally {
            setLoading(false);
        }
    }, [currentUserId, otherUserId]);

    // Chargement de la liste des conversations via une requête HTTP
    const loadConversationList = useCallback(async () => {
        if (!currentUserId) {
            console.log('❌ Pas de currentUserId pour charger les conversations');
            return;
        }
        console.log('🚀 Début chargement conversations pour:', currentUserId);
        setLoading(true);

        try {
            console.log('📡 Requête vers:', `${API_BASE_URL}/messages/conversations`);
            console.log('🔑 Token:', token ? 'Présent' : 'Manquant');

            // Requête HTTP pour obtenir la liste des conversations
            const response = await fetch(`${API_BASE_URL}/messages/conversations`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('📡 Réponse status:', response.status);
            if (!response.ok) {
                throw new Error('Failed to load conversation list');
            }
            const response_data = await response.json();
            const rawData = response_data.success ? response_data.data : [];

            console.log('📱 Données brutes de l\'API conversations:', {
                success: response_data.success,
                dataLength: rawData.length,
                sampleData: rawData.slice(0, 2)
            });

            // Mapper les données de l'API vers le format attendu par le frontend
            const mappedConversations = rawData.map((conv: any) => ({
                id: [currentUserId, conv.other_user_id].sort().join('_'), // ID unique pour React
                conversationId: [currentUserId, conv.other_user_id].sort().join('_'),
                lastMessageContent: conv.last_message_content || '',
                lastMessageTimestamp: conv.last_message_timestamp || '',
                otherUserPhoto: conv.photo || '',
                otherUserPrenom: conv.prenom || '',
                otherUserNom: conv.nom || '',
                otherUserId: conv.other_user_id,
                unreadCount: parseInt(conv.unread_count) || 0,
                otherUserVerified: conv.badge_verified || false,
                isMutualFollow: conv.is_mutual_follow || false, // Ajout de l'abonnement mutuel
                status: conv.status || 'active'
            }));

            // Sépare les conversations en actives et en attente selon le statut
            const activeConversations = mappedConversations.filter((conv: any) => conv.status !== 'pending');
            const pendingRequests = mappedConversations.filter((conv: any) => conv.status === 'pending');

            console.log('💬 Conversations mappées:', {
                total: mappedConversations.length,
                active: activeConversations.length,
                pending: pendingRequests.length,
                sampleActive: activeConversations.slice(0, 2)
            });

            setConversations(activeConversations);
            setPendingConversations(pendingRequests);
        } catch (error) {
            console.error('Erreur lors du chargement de la liste des conversations:', error);
        } finally {
            setLoading(false);
        }
    }, [currentUserId]);

    // Fonction pour charger plus de messages (pagination HTTP)
    const loadMoreMessages = useCallback(async () => {
        // La pagination se ferait ici avec des paramètres comme un "page" ou "offset"
        console.log('Fonction de pagination non implémentée pour l\'instant.');
        return;
    }, []);

    // Fonction pour ajouter manuellement un message à la liste
    const addMessageToList = useCallback((message: Message) => {
        console.log('➕ Ajout manuel message à la liste:', {
            id: message.id,
            sender_id: message.sender_id,
            content: message.content?.substring(0, 30)
        });

        setMessages(prevMessages => {
            // Vérifier si le message existe déjà
            const exists = prevMessages.some(msg => msg.id === message.id);
            if (exists) {
                console.log('⚠️ Message existe déjà, remplacement');
                return prevMessages.map(msg => msg.id === message.id ? message : msg);
            }

            console.log('✅ Nouveau message ajouté à messages');
            return [...prevMessages, message].sort((a, b) =>
                new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
        });
    }, []);

    // ✅ Utiliser Socket.IO pour les messages en temps réel (remplacement WebSocket natif)
    useEffect(() => {
        if (!conversationId || !currentUserId || !token) return;

        const initializeSocket = async () => {
            // Initialiser la connexion Socket.IO si elle n'existe pas
            const socket = await socketService.initialize(token, currentUserId);

            // Écouter les nouveaux messages via Socket.IO
            const handleNewMessage = (data: any) => {
                console.log('📨 Socket.IO - Nouveau message reçu:', {
                    sender_id: data.sender_id,
                    currentUserId: currentUserId,
                    content: data.content?.substring(0, 50)
                });

                // Vérifier que le message est bien destiné à cette conversation
                if (data.sender_id !== currentUserId && data.sender_id === otherUserId) {
                    const newMessage = {
                        id: data.id,
                        content: data.content,
                        sender_id: data.sender_id,
                        receiver_id: data.receiver_id,
                        created_at: data.created_at,
                        status: 'sent',
                        conversation_status: 'active',
                        // Inclure les champs story s'ils existent
                        story_id: data.story_id || null,
                        story_media_url: data.story_media_url || null,
                        story_media_type: data.story_media_type || null,
                        story_caption: data.story_caption || null,
                        // Inclure les champs produit s'ils existent
                        message_type: data.message_type || 'text',
                        product_data: data.product_data || null
                    } as Message;

                    console.log('✅ Ajout du message à la liste:', {
                        id: newMessage.id,
                        hasStory: !!(newMessage.story_id || newMessage.story_media_url)
                    });

                    setMessages(prevMessages => {
                        const existingMessage = prevMessages.find(msg => msg.id === newMessage.id);
                        if (existingMessage) {
                            console.log('🔄 Message existe déjà, remplacement');
                            return prevMessages.map(msg => msg.id === newMessage.id ? newMessage : msg);
                        }
                        console.log('➕ Nouveau message ajouté');
                        return [...prevMessages, newMessage].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
                    });
                } else if (data.sender_id === currentUserId) {
                    console.log('🚫 Message de moi-même ignoré (sera ajouté par la synchronisation)');
                } else {
                    console.log('⚠️ Message d\'une autre conversation ignoré');
                }
            };

            socket.on('new_message', handleNewMessage);
            console.log('📡 Socket.IO connecté pour écouter les messages');

            return () => {
                socket.off('new_message', handleNewMessage);
                console.log('📵 Nettoyage des listeners Socket.IO pour les messages');
            };
        };

        initializeSocket();
    }, [conversationId, currentUserId, token]);

    // ✅ Socket.IO pour écouter le statut de frappe en temps réel
    useEffect(() => {
        if (!currentUserId || !otherUserId || !token) return;

        const initializeTypingSocket = async () => {
            // Initialiser Socket.IO
            const socket = await socketService.initialize(token, currentUserId);

            // Écouter les événements typing
            const handleTypingStatus = (data: { sender_id: string; is_typing: boolean }) => {
                console.log('📨 Événement typing reçu:', data);
                console.log('🔍 Debug typing - currentUserId:', currentUserId, 'otherUserId:', otherUserId, 'sender_id:', data.sender_id);

                // Vérifier si l'événement vient bien de l'autre utilisateur (pas de soi-même)
                if (data.sender_id === otherUserId && data.sender_id !== currentUserId) {
                    setOtherUserIsTyping(data.is_typing);
                    console.log(`✅ ${otherUserId} ${data.is_typing ? 'commence' : 'arrête'} de taper - Statut affiché`);
                } else if (data.sender_id === currentUserId) {
                    console.log(`⚠️ Événement typing reçu de soi-même (${currentUserId}) - IGNORÉ`);
                } else {
                    console.log(`⚠️ Événement typing d'un autre utilisateur (${data.sender_id}) - IGNORÉ`);
                }
            };

            socketService.onTypingStatus(handleTypingStatus);

            return () => {
                // Nettoyer les listeners lors du démontage du composant
                console.log('🧹 Nettoyage des listeners typing...');
                if (socket) {
                    socket.off('typing_status', handleTypingStatus);
                }
                // Également réinitialiser le statut local
                setOtherUserIsTyping(false);
            };
        };

        let cleanup: (() => void) | undefined;

        initializeTypingSocket().then((cleanupFn) => {
            cleanup = cleanupFn;
        });

        return () => {
            if (cleanup) {
                cleanup();
            }
            // Réinitialiser le statut local dans tous les cas
            setOtherUserIsTyping(false);
        };
    }, [currentUserId, otherUserId, token]);

    // Déclenchement du chargement initial pour la liste des conversations
    useEffect(() => {
        console.log('🔄 useEffect déclenché:', { isFocused, currentUserId, otherUserId });
        if (isFocused && currentUserId && !otherUserId) {
            console.log('🔄 Chargement de la liste des conversations...');
            loadConversationList();
        }
    }, [isFocused, currentUserId, loadConversationList]);

    // Déclenchement du chargement pour une conversation spécifique
    useEffect(() => {
        if (isFocused && currentUserId && otherUserId) {
            loadSpecificConversation();
        }
    }, [isFocused, currentUserId, otherUserId]);

    const filteredConversations = (showPendingRequestsView ? pendingConversations : conversations).filter(conv =>
        conv.otherUserPrenom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.otherUserNom?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return {
        messages,
        conversations,
        pendingConversations,
        filteredConversations,
        loading,
        otherUserIsTyping,
        loadConversationList,
        loadSpecificConversation,
        loadMoreMessages,
        addMessageToList, // Exposer la nouvelle fonction
        searchQuery,
        setSearchQuery,
        showPendingRequestsView,
        setShowPendingRequestsView,
        conversationId
    };
};