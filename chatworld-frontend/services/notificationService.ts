// services/notificationService.ts

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants'; // Pour obtenir le projectId si nécessaire
import * as Device from 'expo-device'; // AJOUTÉ : Import pour vérifier si c'est un appareil physique
import apiClient from '../src/apiClient';

// Fonction supprimée - remplacée par getUserNotificationData qui est plus complète

/**
 * Récupère les données complètes d'un utilisateur pour les notifications
 */
async function getUserNotificationData(userId: string): Promise<{
  pushToken: string | null;
  photo: string | null;
  badge_verified: boolean;
  nom: string;
  prenom: string;
} | null> {
  try {
    // Récupérer les données utilisateur
    const response = await apiClient.getUserById(userId);

    if (response.error || !response.data) {
      console.error('Erreur lors de la récupération des données utilisateur:', response.error);
      return null;
    }

    const userData = response.data;

    return {
      pushToken: userData.expo_push_token || null,
      photo: userData.photo,
      badge_verified: userData.badge_verified || false,
      nom: userData.nom || '',
      prenom: userData.prenom || ''
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des données utilisateur:', error);
    return null;
  }
}

// Configure le gestionnaire de notifications pour l'application
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Enregistre le jeton Expo Push pour l'utilisateur actuel.
 * Compatible avec Expo Go (utilise notifications locales) et Development Build (notifications push)
 */
export async function registerForPushNotificationsAsync(userId: string) {
  let token;

  // Détecte si on est dans Expo Go
  const isExpoGo = Constants.executionEnvironment === 'storeClient';

  console.log('🔍 Mode détecté:', {
    isExpoGo,
    platform: Platform.OS,
    isDevice: Device.isDevice,
    executionEnvironment: Constants.executionEnvironment
  });

  // Vérifie si le code est exécuté sur un appareil physique
  if (Device.isDevice) {
    
    if (Platform.OS === 'android') {
      // Crée une chaîne de canaux de notification pour Android avec l'identité ChatWorld
      await Notifications.setNotificationChannelAsync('default', {
        name: 'ChatWorld Notifications',
        description: 'Notifications de l\'application ChatWorld',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7209b7', // Couleur violette ChatWorld
        sound: 'default',
        enableLights: true,
        enableVibrate: true,
      });
    }

    // Vérifie les permissions de notification
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // Si les permissions ne sont pas accordées, les demander
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    // Si les permissions ne sont toujours pas accordées, afficher une alerte
    if (finalStatus !== 'granted') {
      console.warn('⚠️ Permissions de notifications refusées');
      
      // En mode Expo Go, continuer quand même pour les notifications locales
      if (isExpoGo) {
        console.log('📱 Mode Expo Go: Utilisation des notifications locales uniquement');
        await registerForLocalNotifications(userId);
        return 'expo-go-local-notifications';
      } else {
        alert('Échec de l\'obtention du jeton push pour la notification ! Veuillez activer les notifications dans les paramètres de votre appareil.');
        return null;
      }
    }

    // Mode Expo Go : utiliser notifications locales + token factice
    if (isExpoGo) {
      console.log('📱 Mode Expo Go: Configuration des notifications locales');
      
      // Enregistrer pour les notifications locales
      await registerForLocalNotifications(userId);
      
      // Pour iOS dans Expo Go, on peut parfois obtenir un token
      if (Platform.OS === 'ios') {
        try {
          console.log('📱 Mode Expo Go iOS: Tentative d\'obtention du token push');
          token = (await Notifications.getExpoPushTokenAsync()).data;
          console.log('✅ Token push iOS Expo Go obtenu:', token);
        } catch (error) {
          console.warn('⚠️ Impossible d\'obtenir le token push iOS dans Expo Go, utilisation des notifications locales uniquement');
          token = `expo-go-ios-${userId}-${Date.now()}`;
        }
      } else {
        // Android Expo Go : utiliser un token factice pour les notifications locales
        console.log('📱 Mode Expo Go Android: Utilisation des notifications locales uniquement');
        token = `expo-go-android-${userId}-${Date.now()}`;
      }
    } else {
      // Development Build ou Production : utiliser les vraies notifications push
    }

    // Obtient le jeton push
    try {
      // Dans Expo Go, toujours utiliser la méthode sans projectId
      if (isExpoGo) {
        console.log('📱 Mode Expo Go: Obtention du token sans projectId');
        token = (await Notifications.getExpoPushTokenAsync()).data;
      } else {
        // En development build, essayer avec projectId depuis app.config.js
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId || 
                         Constants?.manifest2?.extra?.eas?.projectId ||
                         'b7990005-671f-44a9-9496-3131da345a83'; // Fallback avec notre projectId

        console.log('📱 Mode Dev Build: Obtention du token avec projectId:', projectId);
        console.log('🔍 Constants.expoConfig:', Constants?.expoConfig?.extra);
        
        try {
          token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
        } catch (errorWithProjectId) {
          console.warn('⚠️ Erreur avec projectId, essai sans projectId:', errorWithProjectId);
          token = (await Notifications.getExpoPushTokenAsync()).data;
        }
      }

      console.log('✅ Token push obtenu:', token);

      // Stocke le jeton dans la base de données via l'API
      const response = await apiClient.registerPushToken(token, Device.osName || 'unknown');

      if (response.error) {
        console.error('Erreur lors de l\'enregistrement du token:', response.error);
      } else {
        console.log('Token push enregistré avec succès');
      }
    } catch (e: any) {
      // MODIFIÉ : Affiche l'objet d'erreur complet pour un meilleur débogage
      
      alert(`Erreur lors de l'obtention du jeton de notification: ${e.message || 'Vérifiez votre connexion ou réessayez.'}`);
    }
  } else {
    // Message pour les environnements non physiques (ex: simulateurs web)
    
    alert('Les notifications push ne fonctionnent que sur un appareil physique.');
  }

  return token;
}

/**
 * Enregistre l'utilisateur pour les notifications locales (fallback pour Expo Go)
 */
async function registerForLocalNotifications(userId: string) {
  try {
    console.log('📱 Enregistrement pour notifications locales:', userId);
    
    // Marquer que l'utilisateur est enregistré pour les notifications locales
    await apiClient.registerPushToken(`local-notifications-${userId}`, `${Platform.OS}-expo-go`);
    
    console.log('✅ Notifications locales configurées pour:', userId);
    return true;
  } catch (error) {
    console.error('❌ Erreur lors de l\'enregistrement des notifications locales:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de bienvenue (pour Expo Go)
 */
export async function sendLocalWelcomeNotification(userName: string = 'Utilisateur') {
  try {
    console.log('🎉 Envoi notification locale de bienvenue');
    
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎉 Bienvenue sur ChatWorld !',
        body: `Salut ${userName} ! Heureux de te revoir sur ChatWorld. Découvre les nouvelles fonctionnalités et connecte-toi avec tes amis !`,
        data: {
          type: 'welcome',
          userId: 'current-user',
          timestamp: new Date().toISOString(),
          mode: 'local',
          // Ajouter les informations ChatWorld
          appName: 'ChatWorld',
          appIcon: 'chatworld_icon'
        },
        // Ajouter une image pour la notification (visible dans le contenu étendu)
        attachments: [
          {
            identifier: 'chatworld-logo',
            url: 'https://res.cloudinary.com/djwt5rwwo/image/upload/v1751991268/bcji8vp4h8oi9gebyidu.png',
            type: 'image'
          }
        ],
        color: '#7209b7', // Couleur violette ChatWorld
        priority: 'max',
        sound: 'default'
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2, // Délai de 2 secondes
      },
    });
    
    console.log('✅ Notification locale de bienvenue programmée');
    
    // Pour Expo Go, afficher aussi un message informatif
    console.log('📱 Note: Dans Expo Go, l\'icône système est utilisée.');
    console.log('🔧 Pour voir l\'icône ChatWorld, utilisez un Development Build.');
    
    return true;
  } catch (error) {
    console.error('❌ Erreur notification locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale enrichie avec plus de branding ChatWorld
 */
export async function sendRichWelcomeNotification(userName: string = 'Utilisateur') {
  try {
    console.log('🎨 Envoi notification enrichie ChatWorld');
    
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎉 ChatWorld - Bienvenue !',
        body: `Hey ${userName} ! 👋 Tu es maintenant connecté(e) à ChatWorld. Explore tes nouvelles fonctionnalités !`,
        subtitle: 'Application ChatWorld',
        data: {
          type: 'welcome-rich',
          userId: 'current-user',
          timestamp: new Date().toISOString(),
          mode: 'local-rich',
          appBranding: 'ChatWorld'
        },
        // Image de grande taille pour le contenu étendu
        attachments: [
          {
            identifier: 'chatworld-banner',
            url: 'https://res.cloudinary.com/djwt5rwwo/image/upload/v1751991268/bcji8vp4h8oi9gebyidu.png',
            type: 'image'
          }
        ],
        color: '#7209b7',
        priority: 'high',
        sound: 'default'
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
      },
    });
    
    console.log('✅ Notification enrichie ChatWorld programmée');
    return true;
  } catch (error) {
    console.error('❌ Erreur notification enrichie:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de like/vote
 */
export async function sendLocalLikeNotification(senderName: string, contentType: 'photo' | 'video') {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '❤️ Nouveau like',
        body: `${senderName} a aimé votre ${contentType === 'video' ? 'vidéo' : 'photo'}`,
        data: { type: 'like', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification like locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de commentaire
 */
export async function sendLocalCommentNotification(senderName: string, contentType: 'photo' | 'video', comment: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💬 Nouveau commentaire',
        body: `${senderName} a commenté votre ${contentType === 'video' ? 'vidéo' : 'photo'}: "${comment.substring(0, 50)}${comment.length > 50 ? '...' : ''}"`,
        data: { type: 'comment', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification commentaire locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de message
 */
export async function sendLocalMessageNotification(senderName: string, message: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💌 Nouveau message',
        body: `${senderName}: ${message.substring(0, 60)}${message.length > 60 ? '...' : ''}`,
        data: { type: 'message', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification message locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de follow
 */
export async function sendLocalFollowNotification(senderName: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '👥 Nouveau follower',
        body: `${senderName} a commencé à vous suivre`,
        data: { type: 'follow', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification follow locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de note/rating
 */
export async function sendLocalRatingNotification(senderName: string, contentType: 'photo' | 'video', rating: number) {
  try {
    const stars = '⭐'.repeat(Math.round(rating));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⭐ Nouvelle note',
        body: `${senderName} a noté votre ${contentType === 'video' ? 'vidéo' : 'photo'} ${stars} (${rating}/5)`,
        data: { type: 'rating', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification rating locale:', error);
    return false;
  }
}

/**
 * Envoie une notification locale de vote utilisateur
 */
export async function sendLocalUserVoteNotification(senderName: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🗳️ Nouveau vote',
        body: `${senderName} a voté pour vous !`,
        data: { type: 'user_vote', mode: 'local' },
        color: '#7209b7',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    });
    return true;
  } catch (error) {
    console.error('❌ Erreur notification vote locale:', error);
    return false;
  }
}

/**
 * Envoie une notification push à un appareil spécifique via Expo.
 */
export async function sendPushNotification(
  expoPushToken: string,
  title: string,
  body: string,
  data = {},
  senderPhoto?: string | null,
  senderBadgeVerified?: boolean
) {
  // Construire l'URL de l'image selon la plateforme
  let imageUrl = undefined;
  if (senderPhoto) {
    // Si c'est déjà une URL complète, l'utiliser directement
    if (senderPhoto.startsWith('http://') || senderPhoto.startsWith('https://')) {
      imageUrl = senderPhoto;
    } else {
      // Sinon, construire l'URL Cloudinary
      imageUrl = `https://res.cloudinary.com/djwt5rwwo/image/upload/c_fill,h_64,w_64,g_face,f_auto/${senderPhoto}`;
    }
  } else {
    // Image par défaut
    imageUrl = 'https://res.cloudinary.com/djwt5rwwo/image/upload/v1751991268/bcji8vp4h8oi9gebyidu.png';
  }

  const message = {
    to: expoPushToken,
    sound: 'default',
    title: title,
    body: body,
    data: {
      ...data,
      senderPhoto: imageUrl,
      senderBadgeVerified: senderBadgeVerified || false,
      senderBadgeUrl: senderBadgeVerified ? 'https://res.cloudinary.com/djwt5rwwo/image/upload/v1751991266/k5kmrmtyggqezays7jck.png' : null
    },
    // Pour iOS - image dans la notification
    ...(Platform.OS === 'ios' && {
      mutableContent: true,
      attachments: [{
        url: imageUrl,
        options: {
          typeHint: 'public.jpeg',
          thumbnailHidden: false,
          thumbnailClippingRect: { x: 0, y: 0, width: 1, height: 1 }
        }
      }]
    }),
    // Pour Android - style avec grande image
    ...(Platform.OS === 'android' && {
      android: {
        imageUrl: imageUrl,
        largeIcon: imageUrl,
        style: 'bigpicture',
        picture: imageUrl
      }
    })
  };

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    console.log('Notification push envoyée:', result);

  } catch (error) {
    console.error('Erreur envoi notification push:', error);
  }
}

/**
 * Crée une notification pour un commentaire sur une vidéo ou photo
 */
export async function createCommentNotification({
  senderId,
  recipientId,
  contentId,
  contentType,
  commentText,
  senderName
}: {
  senderId: string;
  recipientId: string;
  contentId: string;
  contentType: 'video' | 'photo';
  commentText: string;
  senderName: string;
}) {
  // Ne pas créer de notification si l'utilisateur commente son propre contenu
  if (senderId === recipientId) return;

  console.log('DEBUG createCommentNotification - commentText:', commentText);
  console.log('DEBUG createCommentNotification - senderName:', senderName);

  try {
    // TODO: Ajouter une route API pour créer des notifications
    // Pour l'instant, on envoie juste la notification push
    console.log('Création de notification comment - à implémenter via API');

    // Récupérer les données du destinataire pour la notification push
    const recipientData = await getUserNotificationData(recipientId);

    if (recipientData?.pushToken) {
      const pushTitle = `Nouveau commentaire`;
      const pushBody = `${senderName} a commenté votre ${contentType === 'video' ? 'vidéo' : 'photo'}: "${commentText}"`;

      // Récupérer les données de l'expéditeur pour l'image
      const senderData = await getUserNotificationData(senderId);

      await sendPushNotification(
        recipientData.pushToken,
        pushTitle,
        pushBody,
        {
          type: 'comment',
          contentId,
          contentType,
          commentText
        },
        senderData?.photo,
        senderData?.badge_verified
      );
    }
  } catch (error) {
    console.error('Erreur lors de la création de la notification de commentaire:', error);
  }
}

/**
 * Crée une notification pour un nouveau message
 */
export async function createMessageNotification({
  senderId,
  recipientId,
  messageText,
  senderName,
  conversationId
}: {
  senderId: string;
  recipientId: string;
  messageText: string;
  senderName: string;
  conversationId?: string;
}) {
  // Ne pas créer de notification si l'utilisateur s'envoie un message à lui-même
  if (senderId === recipientId) return;

  try {
    // TODO: Ajouter une route API pour créer des notifications de message
    console.log('Création de notification message - à implémenter via API');

    // Récupérer les données du destinataire pour la notification push
    const recipientData = await getUserNotificationData(recipientId);

    if (recipientData?.pushToken) {
      const pushTitle = `Nouveau message`;
      const pushBody = `${senderName}: ${messageText}`;

      // Récupérer les données de l'expéditeur pour l'image
      const senderData = await getUserNotificationData(senderId);

      await sendPushNotification(
        recipientData.pushToken,
        pushTitle,
        pushBody,
        {
          type: 'message',
          senderId,
          conversationId: conversationId || null,
          messageText
        },
        senderData?.photo,
        senderData?.badge_verified
      );
    }
  } catch (error) {
    console.error('Erreur lors de la création de la notification de message:', error);
  }
}

/**
 * Envoie uniquement une notification push pour un message (sans stockage en base)
 */
export async function sendMessagePushNotification({
  senderId,
  recipientId,
  messageText,
  senderName,
  conversationId
}: {
  senderId: string;
  recipientId: string;
  messageText: string;
  senderName: string;
  conversationId?: string;
}) {
  // Ne pas envoyer si l'utilisateur s'envoie un message à lui-même
  if (senderId === recipientId) return;

  try {
    // Récupérer les données du destinataire pour la notification push
    const recipientData = await getUserNotificationData(recipientId);

    if (recipientData?.pushToken) {
      const pushTitle = `Nouveau message`;
      const pushBody = `${senderName}: ${messageText}`;

      // Récupérer les données de l'expéditeur pour l'image
      const senderData = await getUserNotificationData(senderId);

      await sendPushNotification(
        recipientData.pushToken,
        pushTitle,
        pushBody,
        {
          type: 'message',
          senderId,
          conversationId: conversationId || null,
          messageText
        },
        senderData?.photo,
        senderData?.badge_verified
      );
    }
  } catch (error) {
    console.error('Erreur lors de l\'envoi de la notification push de message:', error);
  }
}

/**
 * Crée une notification pour un nouveau follow
 */
export async function createFollowNotification({
  senderId,
  recipientId,
  senderName
}: {
  senderId: string;
  recipientId: string;
  senderName: string;
}) {
  // Ne pas créer de notification si l'utilisateur se suit lui-même
  if (senderId === recipientId) return;

  try {
    // TODO: Ajouter une route API pour créer des notifications de follow
    console.log('Création de notification follow - à implémenter via API');

    // Récupérer les données du destinataire pour la notification push
    const recipientData = await getUserNotificationData(recipientId);

    if (recipientData?.pushToken) {
      const pushTitle = `Nouveau follower`;
      const pushBody = `${senderName} a commencé à vous suivre`;

      // Récupérer les données de l'expéditeur pour l'image
      const senderData = await getUserNotificationData(senderId);

      await sendPushNotification(
        recipientData.pushToken,
        pushTitle,
        pushBody,
        {
          type: 'follow',
          senderId
        },
        senderData?.photo,
        senderData?.badge_verified
      );
    }
  } catch (error) {
    console.error('Erreur lors de la création de la notification de follow:', error);
  }
}

/**
 * Crée une notification pour un vote
 */
export async function createVoteNotification({
  senderId,
  recipientId,
  senderName
}: {
  senderId: string;
  recipientId: string;
  senderName: string;
}) {
  // Ne pas créer de notification si l'utilisateur vote pour lui-même
  if (senderId === recipientId) return;

  try {
    // TODO: Ajouter une route API pour créer des notifications de vote
    console.log('Création de notification vote - à implémenter via API');

    // Récupérer les données du destinataire pour la notification push
    const recipientData = await getUserNotificationData(recipientId);

    if (recipientData?.pushToken) {
      const pushTitle = `Nouveau vote !`;
      const pushBody = `${senderName} a voté pour vous ce mois-ci !`;

      // Récupérer les données de l'expéditeur pour l'image
      const senderData = await getUserNotificationData(senderId);

      await sendPushNotification(
        recipientData.pushToken,
        pushTitle,
        pushBody,
        {
          type: 'vote',
          senderId
        },
        senderData?.photo,
        senderData?.badge_verified
      );
    }
  } catch (error) {
    console.error('Erreur lors de la création de la notification de vote:', error);
  }
}
