import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, FlatList, ActivityIndicator, Text, TouchableOpacity, RefreshControl, Image, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import styles, { Colors } from '../ecrans/MessageScreenStyles';
import { formatMessageDateTime } from '../fonctionecranmessage/dateFormatter';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { useConversationLoader } from '../fonctionecranmessage/useConversationLoader';
import { useSendMessage } from '../fonctionecranmessage/useSendMessage';
import { useMessageOperations } from '../fonctionecranmessage/useMessageOperations';
import { useTypingStatus } from '../fonctionecranmessage/useTypingStatus';
import MessageContent from '../fonctionecranmessage/renderMessageContent';
import MessageStatusIcons from '../fonctionecranmessage/MessageStatusIcons';
import MessageInput from '../fonctionecranmessage/MessageInput';
import { useUserOnlineStatus } from '../hooks/useUserOnlineStatus';
import { type TypeNavigation } from '../App';
import { type Message } from '../fonctionecranmessage/messageTypes';
import { API_BASE_URL, WEBSOCKET_URL } from '../config/apiConfig'; // Nouvelle importation de la configuration de l'API
import { useStoryActions } from '../fonctionstorie/useStoryActions';
import ProductPurchaseModal from '../components/ProductPurchaseModal';
import { socketService } from '../services/socketService';
// Utiliser le WebSocket global natif en React Native

type EcranMessageRouteProp = RouteProp<TypeNavigation, 'EcranMessage'>;
type EcranMessageNavigationProp = NativeStackNavigationProp<TypeNavigation, 'EcranMessage'>;

const defaultUserPhoto = require('../assets/default.png');

interface CustomConversationHeaderProps {
    navigation: any;
    otherUserId: string;
    otherUserPrenom: string;
    otherUserNom: string;
    otherUserPhoto: string | null;
    otherUserVerified: boolean;
    otherUserIsTyping: boolean;
}

const CustomConversationHeader = ({ navigation, otherUserId, otherUserPrenom, otherUserNom, otherUserPhoto, otherUserVerified, otherUserIsTyping }: CustomConversationHeaderProps) => {
    const { isOnline: otherUserIsOnline } = useUserOnlineStatus(otherUserId || '');

    const handleProfilePress = () => {
        if (otherUserId) {
            navigation.navigate('AutreProfilUtilisateur', { userId: otherUserId });
        }
    };

    const isPhotoValid = otherUserPhoto && typeof otherUserPhoto === 'string' && otherUserPhoto.trim() !== '';

    return (
        <View style={styles.header}>
            <TouchableOpacity
                onPress={() => navigation.navigate('ListeConversations')}
                style={styles.backButton}
            >
                <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleProfilePress} style={styles.headerInfoContainer}>
                <View style={styles.avatarContainer}>
                    {otherUserIsOnline ? (
                        <View style={styles.onlineCircleHeader}>
                            <Image
                                source={isPhotoValid ? { uri: otherUserPhoto } : defaultUserPhoto}
                                style={styles.headerAvatarOnline}
                            />
                        </View>
                    ) : (
                        <Image
                            source={isPhotoValid ? { uri: otherUserPhoto } : defaultUserPhoto}
                            style={styles.headerAvatar}
                        />
                    )}
                    {otherUserIsOnline && <View style={styles.onlineIndicator} />}
                </View>
                <View style={styles.headerTextContainer}>
                    <View style={styles.nameWithBadgeRow}>
                        <Text style={styles.headerTitle} numberOfLines={1}>{`${otherUserPrenom} ${otherUserNom}`}</Text>
                        {otherUserVerified && <Image source={require('../assets/badge_bleu.png')} style={styles.verifiedBadgeImageHeader} />}
                    </View>
                    {otherUserIsTyping ? (
                        <Text style={styles.typingIndicator}>En train d'écrire...</Text>
                    ) : otherUserIsOnline ? (
                        <Text style={styles.onlineStatusText}>En ligne</Text>
                    ) : null}
                </View>
            </TouchableOpacity>
        </View>
    );
};

const EcranMessages: React.FC = () => {
    const route = useRoute<EcranMessageRouteProp>();
    const navigation = useNavigation<EcranMessageNavigationProp>();
    const {
        otherUserId,
        otherUserPrenom,
        otherUserNom,
        otherUserPhoto,
        otherUserVerified,
        otherUserIsAdmin,
        storyId,
        storyMediaUrl,
        storyCaption,
        storyOwnerId
    } = route.params || {};

    const [messagesDisplay, setMessagesDisplay] = useState<Message[]>([]);
    const flatListRef = useRef<FlatList<Message>>(null);
    const hasScrolledToBottom = useRef(true);
    const currentTempMessageId = useRef<string | null>(null); // Stocker l'ID du message temporaire actuel

    // États pour le modal d'achat de produit
    const [showProductPurchaseModal, setShowProductPurchaseModal] = useState(false);
    const [selectedProductData, setSelectedProductData] = useState<any>(null);

    const { user, token } = useAuth();
    const currentUserId = user?.id;

    const {
        messages,
        loading,
        otherUserIsTyping,
        loadSpecificConversation,
        conversationId,
        addMessageToList
    } = useConversationLoader({ currentUserId: currentUserId ?? null, otherUserId });

    const { markMessagesAsRead, deleteMessage } = useMessageOperations();
    const { setTypingStatus } = useTypingStatus();

    // Callbacks pour gérer l'envoi de messages
    const handleMessageSentCallback = useCallback((sentMessage: Message) => {
        console.log('✅ Message envoyé avec succès:', {
            messageId: sentMessage.id,
            sender_id: sentMessage.sender_id,
            tempMessageId: currentTempMessageId.current
        });

        // Ajouter le message reçu du serveur à la liste messages (pas messagesDisplay)
        // Cela déclenchera la synchronisation qui mettra à jour messagesDisplay correctement
        const messageToAdd = {
            ...sentMessage,
            // NE PAS forcer le sender_id - utiliser celui du serveur
            status: 'sent' as 'sent' | 'read' | 'sending' | 'failed'
        };

        addMessageToList(messageToAdd);

        // Supprimer le message temporaire de messagesDisplay
        const tempId = currentTempMessageId.current;
        if (tempId) {
            setMessagesDisplay(prev => prev.filter(msg => msg.id !== tempId));
            currentTempMessageId.current = null;
        }
    }, [addMessageToList]);

    const handleMessageFailedCallback = useCallback((tempMessageId: string) => {
        console.log('❌ Échec envoi message:', tempMessageId);
        // Marquer le message temporaire comme échoué
        setMessagesDisplay(prev =>
            prev.map(msg =>
                msg.id === tempMessageId
                    ? { ...msg, status: 'failed' as 'sent' | 'read' | 'sending' | 'failed' }
                    : msg
            )
        );
    }, []);

    const { sendMessage, isSending } = useSendMessage({
        currentUserId: currentUserId || '',
        otherUserId: otherUserId || '',
        conversationId: conversationId || '',
        onMessageSent: handleMessageSentCallback,
        onMessageFailed: handleMessageFailedCallback,
    });

    // Initialize story actions for story replies
    const { sendStoryReply } = useStoryActions(
        {
            myProfile: user ? {
                id: user.id,
                nom: user.nom || '',
                prenom: user.prenom || '',
                photo: user.photo || null,
                badge_verified: user.badge_verified || false,
                is_online: user.is_online || false,
                username: user.username || ''
            } : null,
            fetchInitialData: async () => {}
        },
        navigation
    );

    useEffect(() => {
        if (!currentUserId || !otherUserId) {
            return;
        }

        loadSpecificConversation();
    }, [currentUserId, otherUserId, loadSpecificConversation]);

    // SYNCHRONISER messages avec messagesDisplay (en préservant les messages temporaires)
    useEffect(() => {
        console.log('🔄 Synchronisation messages:', messages.length);

        setMessagesDisplay(prevDisplay => {
            // Garder les messages temporaires (ceux qui commencent par 'temp_')
            const tempMessages = prevDisplay.filter(msg => msg.id.toString().startsWith('temp_'));

            // Initialiser le statut des messages en fonction de is_read
            const updatedMessages = messages.map(msg => {
                // IMPORTANT: Préserver le sender_id original du serveur - NE JAMAIS le modifier
                console.log('📊 Traitement message sync:', {
                    id: msg.id.substring(0, 15),
                    sender_id: msg.sender_id,
                    currentUserId: currentUserId,
                    isFromMe: msg.sender_id === currentUserId,
                    content: msg.content?.substring(0, 20)
                });

                // Si c'est un message que j'ai envoyé
                if (msg.sender_id === currentUserId) {
                    // Vérifier is_read pour savoir si l'autre l'a lu
                    const status = (msg as any).is_read ? 'read' : 'sent';
                    return {
                        ...msg,
                        status: status as 'sent' | 'read' | 'sending' | 'failed'
                    };
                }
                // Si c'est un message que j'ai reçu, il est toujours "read" pour moi
                return {
                    ...msg,
                    status: 'read' as 'sent' | 'read' | 'sending' | 'failed'
                };
            });

            // Ajouter uniquement les messages temporaires qui n'ont pas été supprimés
            // (handleMessageSentCallback les supprime quand le vrai message arrive)
            const allMessages = [...updatedMessages, ...tempMessages];

            // Trier par date de création
            const sorted = allMessages.sort((a, b) =>
                new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );

            console.log('📋 Messages finaux après sync:');
            sorted.forEach((m, i) => {
                console.log(`  [${i}] ${m.id.substring(0, 15)} - sender: ${m.sender_id === currentUserId ? 'MOI' : 'AUTRE'} - "${m.content?.substring(0, 30)}"`);
            });

            return sorted;
        });

        // Marquer les messages reçus comme lus côté serveur via REST API
        const unreadMessages = messages.filter(msg =>
            msg.sender_id === otherUserId &&
            msg.receiver_id === currentUserId &&
            (!msg.status || msg.status !== 'read')
        );

        if (unreadMessages.length > 0 && otherUserId && currentUserId) {
            console.log(`📖 Marquage de ${unreadMessages.length} messages non lus comme lus via REST API`);
            markMessagesAsRead(otherUserId, token || '');
        }
    }, [messages, currentUserId, otherUserId, markMessagesAsRead, token]);

    // ✅ GESTION DES ACCUSÉS DE LECTURE EN TEMPS RÉEL via Socket.IO
    useEffect(() => {
        if (!currentUserId || !otherUserId || !token) return;

        console.log('🔌 Initialisation Socket.IO pour accusés de lecture...');

        // Initialiser Socket.IO
        const initSocket = async () => {
            try {
                await socketService.initialize(token, currentUserId);

                // Marquer les messages comme lus via Socket.IO
                if (socketService.isConnected()) {
                    console.log('✅ Socket connecté, envoi mark_messages_read pour', otherUserId);
                    socketService.markMessagesAsRead(otherUserId);
                }

                // Écouter les accusés de lecture
                socketService.onMessagesRead((data) => {
                    if (data.readBy === otherUserId) {
                        console.log('✅ Accusé de lecture reçu de', otherUserId);

                        // Mettre à jour mes messages vers "read"
                        setMessagesDisplay(prevMessages =>
                            prevMessages.map(msg => {
                                if (msg.sender_id === currentUserId && msg.receiver_id === otherUserId && msg.status === 'sent') {
                                    return { ...msg, status: 'read' as 'sent' | 'read' | 'sending' | 'failed' };
                                }
                                return msg;
                            })
                        );
                    }
                });
            } catch (error) {
                console.error('❌ Erreur initialisation Socket.IO:', error);
            }
        };

        initSocket();

        // Cleanup : retirer l'écouteur messages_read quand on quitte l'écran
        return () => {
            console.log('🧹 [MESSAGES] Nettoyage écouteur messages_read');
            socketService.offMessagesRead();
        };
    }, [currentUserId, otherUserId, token]);


    // ✅ Les messages en temps réel sont gérés par Socket.IO dans useConversationLoader
    // Pas besoin de WebSocket natif ici - Socket.IO est déjà configuré

    // Fonction pour détecter les numéros de téléphone (tous formats et langues)
    const containsPhoneNumber = (text: string): boolean => {
        const normalizedText = text.toLowerCase().trim();

        // 1. Détection de numéros écrits en lettres (français, anglais, espagnol, arabe, etc.)
        const writtenNumbersPatterns = [
            /\b(zéro|zero|un|une|deux|two|trois|three|quatre|four|cinq|five|six|sept|seven|huit|eight|neuf|nine|dix|ten)\b/gi,
            /\b(cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/gi,
            /\b(صفر|واحد|اثنان|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\b/gi,
        ];

        for (const pattern of writtenNumbersPatterns) {
            if (pattern.test(normalizedText)) {
                // Vérifier s'il y a plusieurs chiffres écrits consécutifs (probable numéro)
                const matches = normalizedText.match(pattern);
                if (matches && matches.length >= 3) return true;
            }
        }

        // 2. Détection de numéros avec indicatifs internationaux
        const internationalPatterns = [
            /\+\d{1,4}[\s.-]?\d+/g,  // +33, +237, etc.
            /00\d{1,4}[\s.-]?\d+/g,  // 00237, 0033, etc.
            /\(\+?\d{1,4}\)[\s.-]?\d+/g,  // (+33), (+237), etc.
        ];

        for (const pattern of internationalPatterns) {
            if (pattern.test(text)) return true;
        }

        // 3. Détection de séquences de chiffres (6+ chiffres consécutifs ou avec séparateurs)
        // Nettoyer le texte : enlever les séparateurs communs
        const cleanedForDigits = text.replace(/[\s.\-()]/g, '');

        // Chercher 6+ chiffres consécutifs (couvre 655205136, 0612345678, etc.)
        if (/\d{6,}/g.test(cleanedForDigits)) return true;

        // 4. Détection de formats typiques avec séparateurs
        const formattedPatterns = [
            /\d{2,4}[\s.-]\d{2,4}[\s.-]\d{2,4}/g,  // 06-12-34-56-78, 655 20 51 36
            /\d{3}[\s.-]\d{3}[\s.-]\d{3,4}/g,  // 655-205-136
            /\(\d{2,4}\)[\s.-]?\d+/g,  // (06) 12345678
        ];

        for (const pattern of formattedPatterns) {
            if (pattern.test(text)) return true;
        }

        // 5. Détection de mots-clés + chiffres (numéro, téléphone, appel, whatsapp, contact, etc.)
        const keywordPatterns = [
            /(numéro|numero|telephone|téléphone|phone|tel|appel|appelle|whatsapp|contact|mobile|portable)[\s:.-]*\d+/gi,
            /\d+[\s.-]*(numéro|numero|telephone|téléphone|phone|tel|appel|whatsapp|contact)/gi,
        ];

        for (const pattern of keywordPatterns) {
            if (pattern.test(text)) return true;
        }

        return false;
    };

    const handleSendMessage = useCallback(async (text: string) => {
        if (!currentUserId || !otherUserId || !text.trim()) return;

        // Vérifier si le message contient un numéro de téléphone
        // EXCEPTION : autoriser si l'expéditeur est admin OU si le destinataire est admin
        const currentUserIsAdmin = user?.is_admin === true;
        const recipientIsAdmin = otherUserIsAdmin === true;

        if (containsPhoneNumber(text.trim())) {
            // Si l'expéditeur est admin → autoriser
            // Si le destinataire est admin → autoriser (client peut envoyer son numéro à l'admin)
            // Sinon → bloquer
            if (!currentUserIsAdmin && !recipientIsAdmin) {
                Alert.alert(
                    "Message bloqué",
                    "Pour votre sécurité, l'envoi de numéros de téléphone n'est pas autorisé.",
                    [{ text: "OK", style: "default" }]
                );
                return;
            }
        }

        console.log('📤 Envoi message:', text.trim());

        // Check if this is a story reply (story parameters are present)
        const isStoryReply = !!(storyId && storyMediaUrl && storyOwnerId);

        // Créer un message temporaire pour affichage immédiat
        const tempMessageId = `temp_${Date.now()}_${currentUserId}`;
        const tempMessage: Message = {
            id: tempMessageId,
            sender_id: currentUserId,
            receiver_id: otherUserId,
            content: text.trim(),
            created_at: new Date().toISOString(),
            status: 'sending',
            conversation_status: 'active' as any,
            // Add story fields if this is a story reply
            ...(isStoryReply && {
                story_id: storyId,
                story_media_url: storyMediaUrl,
                story_media_type: storyMediaUrl?.includes('.mp4') || storyMediaUrl?.includes('video') ? 'video' : 'image',
                story_caption: storyCaption
            })
        };

        // Stocker l'ID du message temporaire
        currentTempMessageId.current = tempMessageId;

        // Ajouter immédiatement à l'affichage
        console.log('📤 Ajout message temporaire:', {
            id: tempMessageId,
            sender_id: currentUserId,
            content: text.trim()
        });
        setMessagesDisplay(prev => [...prev, tempMessage]);

        try {
            if (isStoryReply) {
                // Use story reply system
                console.log('📤 Envoi réponse story:', { storyId, storyMediaUrl, storyCaption });
                await sendStoryReply(
                    storyId!,
                    storyOwnerId!,
                    otherUserPrenom || 'Utilisateur',
                    storyMediaUrl!,
                    storyCaption,
                    text.trim()
                );
                console.log('✅ Réponse story envoyée avec succès');
                // Le message temporaire sera supprimé par handleMessageSentCallback
            } else {
                // Use regular message system
                if (!conversationId) return;
                await sendMessage(text.trim());
                console.log('✅ Message envoyé avec succès');
                // Le message temporaire sera supprimé par handleMessageSentCallback via useSendMessage
            }
        } catch (error) {
            console.error('❌ Erreur envoi message:', error);
            // Marquer le message temporaire comme échoué
            setMessagesDisplay(prev =>
                prev.map(msg =>
                    msg.id === tempMessage.id
                        ? { ...msg, status: 'failed' as 'sent' | 'read' | 'sending' | 'failed' }
                        : msg
                )
            );
        }
    }, [currentUserId, otherUserId, conversationId, sendMessage, sendStoryReply, storyId, storyMediaUrl, storyCaption, storyOwnerId, otherUserPrenom, loadSpecificConversation, user, otherUserIsAdmin]);

    const handleDeleteMessage = useCallback((messageId: string, senderId: string) => {
        if (senderId !== currentUserId) return;

        Alert.alert(
            "Supprimer le message",
            "Êtes-vous sûr de vouloir supprimer ce message ?",
            [
                {
                    text: "Annuler",
                    style: "cancel"
                },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: async () => {
                        if (conversationId) {
                            try {
                                await deleteMessage(messageId, token || '');
                                setMessagesDisplay(prev => prev.filter(msg => msg.id !== messageId));
                            } catch (error) {
                                Alert.alert("Erreur", "Impossible de supprimer le message");
                            }
                        }
                    }
                }
            ]
        );
    }, [currentUserId, conversationId, deleteMessage, token]);

    const handleBuyProduct = useCallback((productData: any) => {
        console.log('🛒 Ouverture modal achat produit:', productData);
        setSelectedProductData(productData);
        setShowProductPurchaseModal(true);
    }, []);

    const handlePurchaseSuccess = useCallback(() => {
        console.log('✅ Achat réussi, rechargement conversation...');
        loadSpecificConversation();
    }, [loadSpecificConversation]);

    const onRefresh = useCallback(() => {
        loadSpecificConversation();
    }, [loadSpecificConversation]);

    useEffect(() => {
        navigation.setOptions({
            header: () => (
                <CustomConversationHeader
                    navigation={navigation}
                    otherUserId={otherUserId}
                    otherUserPrenom={otherUserPrenom}
                    otherUserNom={otherUserNom}
                    otherUserPhoto={otherUserPhoto}
                    otherUserVerified={otherUserVerified}
                    otherUserIsTyping={otherUserIsTyping}
                />
            ),
            headerShown: true,
        });
    }, [navigation, otherUserId, otherUserPrenom, otherUserNom, otherUserPhoto, otherUserVerified, otherUserIsTyping]);

    const handleScroll = useCallback((event: any) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        const isAtBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 50;
        hasScrolledToBottom.current = isAtBottom;
    }, []);

    if (!currentUserId || !otherUserId) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>
                    {otherUserId ? "Chargement de la conversation..." : "Informations utilisateur manquantes."}
                </Text>
            </View>
        );
    }

    // DEBUG: Log des messages à afficher
    console.log('🖥️ EcranMessages render - messagesDisplay:', messagesDisplay.length, 'messages');
    messagesDisplay.forEach((msg, i) => {
        if (msg.story_id || msg.story_media_url) {
            console.log(`🖥️ Message ${i} avec story dans FlatList:`, {
                id: msg.id,
                content: msg.content,
                story_id: msg.story_id,
                story_media_url: msg.story_media_url ? '✅' : '❌'
            });
        }
    });

    return (
        <View style={styles.container}>
            {loading && messagesDisplay.length === 0 ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                    <Text style={styles.loadingText}>Chargement des messages...</Text>
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messagesDisplay}
                    renderItem={({ item }) => {
                        // Check if this is a story reply
                        const isStoryReply = !!(item.story_id && item.story_media_url);

                        return (
                            <TouchableOpacity
                                style={[
                                    isStoryReply ? styles.storyMessageBubble : styles.messageBubble,
                                    item.sender_id === currentUserId ? styles.myMessage : styles.otherMessage
                                ]}
                                onLongPress={() => handleDeleteMessage(item.id, item.sender_id)}
                                disabled={item.sender_id !== currentUserId}
                            >
                                <MessageContent
                                    content={item.content}
                                    storyId={item.story_id}
                                    storyMediaUrl={item.story_media_url}
                                    storyMediaType={item.story_media_type}
                                    storyCaption={item.story_caption}
                                    messageType={item.message_type}
                                    productData={item.product_data}
                                    currentUserId={currentUserId}
                                    onBuyProduct={handleBuyProduct}
                                />
                            <View style={styles.messageMeta}>
                                <Text style={styles.messageTime}>
                                    {formatMessageDateTime(item.created_at)}
                                </Text>
                                <MessageStatusIcons
                                    status={item.status === 'typing' ? 'sending' : (item.status || 'sent')}
                                    isMyMessage={item.sender_id === currentUserId}
                                />
                            </View>
                        </TouchableOpacity>
                        );
                    }}
                    keyExtractor={(item, index) => item.id || `index_${index}`}
                    style={styles.list}
                    contentContainerStyle={styles.messageList}
                    inverted={false}
                    onScroll={handleScroll}
                    onEndReached={() => {
                        // La pagination (si nécessaire) se ferait ici
                    }}
                    onEndReachedThreshold={0.5}
                    refreshControl={
                        <RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={Colors.accent} />
                    }
                />
            )}
            <MessageInput
                onSendMessage={handleSendMessage}
                onTypingStarted={() => setTypingStatus(otherUserId || '', true)}
                onTypingStopped={() => setTypingStatus(otherUserId || '', false)}
                isSending={isSending}
            />

            {/* Modal d'achat de produit */}
            {selectedProductData && conversationId && (
                <ProductPurchaseModal
                    visible={showProductPurchaseModal}
                    onClose={() => {
                        setShowProductPurchaseModal(false);
                        setSelectedProductData(null);
                    }}
                    productData={selectedProductData}
                    conversationId={conversationId}
                    onPurchaseSuccess={handlePurchaseSuccess}
                />
            )}
        </View>
    );
};

export default EcranMessages;