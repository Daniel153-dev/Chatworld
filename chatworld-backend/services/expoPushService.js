const { Expo } = require('expo-server-sdk');

class ExpoPushService {
  constructor() {
    this.expo = new Expo({
      accessToken: process.env.EXPO_ACCESS_TOKEN,
      useFcmV1: true
    });
  }

  isValidPushToken(pushToken) {
    return Expo.isExpoPushToken(pushToken);
  }

  async sendPushNotification(pushToken, title, body, data = {}) {
    if (!this.isValidPushToken(pushToken)) {
      throw new Error('Push token invalide');
    }

    const message = {
      to: pushToken,
      sound: 'default',
      title: title,
      body: body,
      data: data,
      priority: 'high',
    };

    try {
      const tickets = await this.expo.sendPushNotificationsAsync([message]);
      console.log('Push notification envoyée:', tickets);
      return tickets[0];
    } catch (error) {
      console.error('Erreur envoi push notification:', error);
      throw error;
    }
  }

  async sendBulkPushNotifications(messages) {
    const validMessages = messages.filter(message =>
      this.isValidPushToken(message.to)
    );

    if (validMessages.length === 0) {
      throw new Error('Aucun token valide trouvé');
    }

    try {
      const chunks = this.expo.chunkPushNotifications(validMessages);
      const tickets = [];

      for (const chunk of chunks) {
        const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      }

      console.log('Push notifications en lot envoyées:', tickets.length);
      return tickets;
    } catch (error) {
      console.error('Erreur envoi push notifications en lot:', error);
      throw error;
    }
  }

  async handlePushTickets(tickets) {
    const receiptIds = tickets
      .filter(ticket => ticket.id)
      .map(ticket => ticket.id);

    if (receiptIds.length === 0) {
      return [];
    }

    try {
      const receiptIdChunks = this.expo.chunkPushNotificationReceiptIds(receiptIds);
      const receipts = [];

      for (const chunk of receiptIdChunks) {
        const receiptChunk = await this.expo.getPushNotificationReceiptsAsync(chunk);
        receipts.push(receiptChunk);
      }

      const errors = [];
      const invalidTokens = [];

      for (const receipt of receipts) {
        for (const receiptId in receipt) {
          const { status, message, details } = receipt[receiptId];

          if (status === 'error') {
            errors.push({ receiptId, message, details });

            if (details && details.error === 'DeviceNotRegistered') {
              invalidTokens.push(receiptId);
            }
          }
        }
      }

      return { errors, invalidTokens };
    } catch (error) {
      console.error('Erreur traitement tickets push:', error);
      throw error;
    }
  }

  formatNotificationMessage(type, senderData, extraData = {}) {
    const messageTemplates = {
      follow: {
        title: 'Nouvel abonné',
        body: `${senderData.username} a commencé à vous suivre`
      },
      like: {
        title: 'Nouveau j\'aime',
        body: `${senderData.username} a aimé votre ${extraData.contentType || 'publication'}`
      },
      comment: {
        title: 'Nouveau commentaire',
        body: `${senderData.username} a commenté votre ${extraData.contentType || 'publication'}`
      },
      message: {
        title: 'Nouveau message',
        body: `${senderData.username}: ${extraData.preview || 'Vous a envoyé un message'}`
      },
      story_view: {
        title: 'Story vue',
        body: `${senderData.username} a vu votre story`
      },
      collaboration_request: {
        title: 'Demande de collaboration',
        body: `${senderData.username} vous a envoyé une demande de collaboration`
      },
      collaboration_accepted: {
        title: 'Collaboration acceptée',
        body: `${senderData.username} a accepté votre demande de collaboration`
      },
      collaboration_rejected: {
        title: 'Collaboration refusée',
        body: `${senderData.username} a refusé votre demande de collaboration`
      },
      photo_rating: {
        title: 'Nouvelle évaluation',
        body: `${senderData.username} a évalué votre photo`
      },
      video_share: {
        title: 'Vidéo partagée',
        body: `${senderData.username} a partagé votre vidéo`
      },
      mention: {
        title: 'Vous avez été mentionné',
        body: `${senderData.username} vous a mentionné dans une publication`
      }
    };

    return messageTemplates[type] || {
      title: 'Nouvelle notification',
      body: `${senderData.username} a interagi avec vous`
    };
  }

  async sendNotificationToUser(pushToken, notificationType, senderData, extraData = {}) {
    if (!pushToken || !this.isValidPushToken(pushToken)) {
      console.warn('Token push invalide ou manquant:', pushToken);
      return null;
    }

    const { title, body } = this.formatNotificationMessage(notificationType, senderData, extraData);

    const data = {
      type: notificationType,
      senderId: senderData.id,
      senderUsername: senderData.username,
      ...extraData
    };

    try {
      return await this.sendPushNotification(pushToken, title, body, data);
    } catch (error) {
      console.error('Erreur envoi notification à l\'utilisateur:', error);
      return null;
    }
  }
}

module.exports = new ExpoPushService();