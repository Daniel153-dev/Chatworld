import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';

export interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string | null;
    created_at: string;
    status: 'sending' | 'sent' | 'read' | 'failed' | 'typing';
    conversation_status: 'active' | 'pending_acceptance' | 'blocked';
    isOptimistic?: boolean;
    tempId?: string;
    type?: 'text' | 'image' | 'video' | 'audio' | 'document'; // Ajouté le type de message
    // Champs pour les réponses aux stories
    story_id?: string;
    story_media_url?: string;
    story_media_type?: 'image' | 'video';
    story_caption?: string;
    // Champs pour les messages de produits
    message_type?: string; // 'product_inquiry', 'product_purchase_confirmation', etc.
    product_data?: string | null; // JSON string des données produit
}

export interface ConversationListItem {
    id: string; // Ajout de l'ID
    otherUserId: string;
    otherUserPrenom: string;
    otherUserNom: string;
    otherUserPhoto?: string | null;
    otherUserVerified: boolean;
    otherUserIsAdmin?: boolean;
    lastMessageContent: string | null;
    lastMessageType?: 'text' | 'image' | 'video' | 'audio' | 'document';
    lastMessageTimestamp?: Date | string | null;
    unreadCount: number;
    conversationId?: string;
    status?: 'active' | 'pending' | string; // Accepter string pour la compatibilité
    isTyping?: boolean;
    isMutualFollow?: boolean; // Indique si c'est un abonnement mutuel
    // Champs pour afficher la miniature de story dans la liste des conversations
    lastMessageStoryId?: string;
    lastMessageStoryMediaUrl?: string;
    lastMessageStoryMediaType?: 'image' | 'video';
    lastMessageStoryCaption?: string;
}

export interface MessageStatusIconsProps {
    status: 'sending' | 'sent' | 'read' | 'failed';
    isMyMessage: boolean;
}

export type MessageScreenProps = NativeStackScreenProps<TypeNavigation, 'EcranMessage'>;