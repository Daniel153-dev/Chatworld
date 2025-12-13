import { notificationManager } from '../services/NotificationManager';

export class NotificationUtils {
  static async handleNewMessage(
    recipientId: string,
    senderId: string,
    senderName: string,
    messageContent: string,
    conversationId: string
  ) {
    try {
      await notificationManager.sendMessageNotification(
        recipientId,
        senderId,
        senderName,
        messageContent,
        conversationId
      );
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de message:', error);
    }
  }

  static async handleNewComment(
    recipientId: string,
    senderId: string,
    senderName: string,
    commentText: string,
    contentId: string,
    contentType: 'video' | 'photo'
  ) {
    try {
      await notificationManager.sendCommentNotification(
        recipientId,
        senderId,
        senderName,
        commentText,
        contentId,
        contentType
      );
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de commentaire:', error);
    }
  }

  static async handleNewLike(
    recipientId: string,
    senderId: string,
    senderName: string,
    contentId: string,
    contentType: 'video' | 'photo'
  ) {
    try {
      await notificationManager.sendLikeNotification(
        recipientId,
        senderId,
        senderName,
        contentId,
        contentType
      );
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de like:', error);
    }
  }

  static async handleNewFollow(
    recipientId: string,
    senderId: string,
    senderName: string
  ) {
    try {
      await notificationManager.sendFollowNotification(
        recipientId,
        senderId,
        senderName
      );
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de follow:', error);
    }
  }

  static async handleNewVote(
    recipientId: string,
    senderId: string,
    senderName: string
  ) {
    try {
      await notificationManager.sendVoteNotification(
        recipientId,
        senderId,
        senderName
      );
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification de vote:', error);
    }
  }

  static async initializeForUser(userId: string) {
    try {
      const result = await notificationManager.initialize(userId);
      const environment = notificationManager.environment;

      if (result) {
        console.log(`✅ Notifications initialisées pour l'utilisateur: ${userId} (${environment})`);
        return result;
      } else {
        console.log(`❌ Échec de l'initialisation des notifications pour: ${userId} (${environment})`);
        return null;
      }
    } catch (error) {
      console.error('Erreur lors de l\'initialisation des notifications:', error);
      return null;
    }
  }

  static getEnvironmentInfo() {
    return notificationManager.getDebugInfo();
  }

  static getCapabilities() {
    return notificationManager.capabilities;
  }

  static formatNotificationTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) {
      return 'À l\'instant';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h`;
    } else if (diffInDays < 7) {
      return `${diffInDays}j`;
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
      });
    }
  }

  static getNotificationTypeIcon(type: string): string {
    switch (type) {
      case 'message':
        return 'chatbubble-outline';
      case 'comment':
        return 'chatbox-outline';
      case 'like':
        return 'heart-outline';
      case 'follow':
        return 'person-add-outline';
      case 'vote':
        return 'thumbs-up-outline';
      default:
        return 'notifications-outline';
    }
  }

  static getNotificationTypeColor(type: string): string {
    switch (type) {
      case 'message':
        return '#007AFF';
      case 'comment':
        return '#34C759';
      case 'like':
        return '#FF3B30';
      case 'follow':
        return '#AF52DE';
      case 'vote':
        return '#FF9500';
      default:
        return '#8E8E93';
    }
  }
}