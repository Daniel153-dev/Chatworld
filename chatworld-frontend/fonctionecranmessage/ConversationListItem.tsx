import React, { memo } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// Assurez-vous d'avoir une fonction formatMessageDateTime compatible
// import { formatMessageDateTime } from './dateFormatter';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import styles, { Colors, Spacing } from '../ecrans/MessageScreenStyles';

// Importe l'image locale pour le badge de vérification
const verifiedBadgeImageSource = require('../assets/badge_bleu.png');

interface Props {
    conversation: any; // Remplacer par ConversationItemType
    onPress: () => void;
    onAccept: (conversationId: string) => void;
    onDecline: (conversationId: string) => void;
    onDelete?: (conversationId: string) => void;
    otherUserOnline: boolean; // ✨ Nouveau: le statut en ligne de l'autre utilisateur
}

// Fonction utilitaire pour le formatage de la date (simple)
const formatMessageDateTime = (timestamp: string | number | Date) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
};

const ConversationListItem: React.FC<Props> = ({ conversation, onPress, onAccept, onDecline, onDelete, otherUserOnline }) => {
    const {
        id,
        otherUserNom,
        otherUserPrenom,
        otherUserPhoto,
        otherUserVerified,
        status,
        lastMessageContent,
        lastMessageType,
        lastMessageTimestamp,
        unreadCount
    } = conversation;

    // Debug réduit
    if (__DEV__ && !lastMessageContent) {
        console.log('⚠️ ConversationListItem sans contenu:', { id, otherUserNom });
    }


    const isPending = status === 'pending';
    const hasUnreadMessages = unreadCount > 0;

    const handleDeleteConversation = () => {
        if (!onDelete) return;

        Alert.alert(
            "Supprimer la conversation",
            `Êtes-vous sûr de vouloir supprimer cette conversation avec ${otherUserPrenom} ${otherUserNom} ? Cette action est irréversible.`,
            [
                {
                    text: "Annuler",
                    style: "cancel"
                },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: () => onDelete(id)
                }
            ]
        );
    };

    const renderLastMessageContent = () => {
        if (lastMessageType === 'image') {
            return '📸 Photo';
        }
        if (lastMessageType === 'video') {
            return '📹 Vidéo';
        }
        return lastMessageContent || 'Nouvelle conversation';
    };

    const renderPendingActions = () => (
        <View style={styles.pendingRequestActions}>
            <TouchableOpacity onPress={() => onAccept(id)} style={styles.acceptButton}>
                <Ionicons name="checkmark-circle-outline" size={28} color={Colors.primaryText} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onDecline(id)} style={styles.declineButton}>
                <Ionicons name="close-circle-outline" size={28} color={Colors.primaryText} />
            </TouchableOpacity>
        </View>
    );

    const renderRegularContent = () => (
        <View style={styles.conversationContent}>
            <View style={styles.topLineContainer}>
                <View style={styles.nameAndBadgeContainer}>
                    <Text
                        style={[styles.conversationName, { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {`${otherUserPrenom || ''} ${otherUserNom || ''}`}
                    </Text>
                    {otherUserVerified && (
                        <Image
                            source={verifiedBadgeImageSource}
                            style={styles.verifiedBadgeImageListItem}
                        />
                    )}
                </View>
                <Text style={styles.conversationTime}>
                    {formatMessageDateTime(lastMessageTimestamp)}
                </Text>
            </View>

            <View style={styles.bottomLineContainer}>
                <Text
                    style={[styles.lastMessage, { color: '#CCCCCC', fontSize: 14 }]}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                >
                    {renderLastMessageContent()}
                </Text>
                {hasUnreadMessages && (
                    <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{unreadCount || 0}</Text>
                    </View>
                )}
            </View>
        </View>
    );

    return (
        <TouchableOpacity
            style={[
                isPending ? styles.pendingRequestItem : styles.conversationItem,
                // Styles normaux
                {
                    minHeight: 80,
                    paddingVertical: 10,
                    paddingHorizontal: 15,
                    flexDirection: 'row',
                    alignItems: 'center'
                }
            ]}
            onPress={isPending ? undefined : onPress}
            onLongPress={!isPending && onDelete ? handleDeleteConversation : undefined}
            disabled={isPending}
        >
            <View style={styles.avatarContainer}>
                <Image
                    source={getProfilePhotoSource(otherUserPhoto)}
                    defaultSource={require('../assets/default.png')}
                    style={styles.avatar}
                    onError={(e) => console.log("❌ ERREUR CHARGEMENT PHOTO CONVERSATION:", otherUserNom, otherUserPhoto, e.nativeEvent.error)}
                />
                {otherUserOnline && (
                    <View style={styles.onlineIndicator} />
                )}
            </View>
            {isPending ? (
                <>
                    <View style={styles.pendingRequestContent}>
                        <View style={styles.pendingRequestHeader}>
                            <Text style={styles.pendingRequestName}>{`${otherUserPrenom || ''} ${otherUserNom || ''}`}</Text>
                            <Text style={styles.pendingRequestTime}>
                                {formatMessageDateTime(lastMessageTimestamp)}
                            </Text>
                        </View>
                        <Text style={styles.pendingRequestMessage}>Demande de message</Text>
                    </View>
                    {renderPendingActions()}
                </>
            ) : renderRegularContent()}
        </TouchableOpacity>
    );
};

// Utilisation de React.memo pour éviter les re-rendus inutiles
export default memo(ConversationListItem);
