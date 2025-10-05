# Configuration des Notifications Push Expo

Ce guide explique comment configurer et utiliser les notifications push Expo dans votre application Chatworld.

## 📋 Prérequis

1. Un projet Expo configuré
2. Un compte Expo (https://expo.dev)
3. Une base de données PostgreSQL

## 🔧 Installation et Configuration

### 1. Variables d'environnement

Ajoutez cette variable à votre fichier `.env` :

```bash
EXPO_ACCESS_TOKEN=your_expo_access_token
```

Pour obtenir votre token d'accès :
1. Connectez-vous à https://expo.dev
2. Allez dans Account Settings > Access Tokens
3. Créez un nouveau token avec les permissions appropriées

### 2. Migration de base de données

Exécutez la migration pour ajouter les tables nécessaires :

```sql
-- Exécutez le fichier migrations/add_push_token_to_users.sql
psql -d your_database -f migrations/add_push_token_to_users.sql
```

Cela ajoutera :
- Colonnes `expo_push_token`, `push_notifications_enabled`, `last_push_sent_at` à la table `utilisateurs`
- Table `push_notification_logs` pour l'historique
- Table `invalid_push_tokens` pour gérer les tokens invalides

## 🚀 Utilisation des API

### Enregistrer un token push

```javascript
POST /api/push-notifications/register
Authorization: Bearer your_jwt_token

{
  "pushToken": "ExponentPushToken[your_expo_push_token]"
}
```

### Obtenir les paramètres de notification

```javascript
GET /api/push-notifications/settings
Authorization: Bearer your_jwt_token
```

### Mettre à jour les paramètres

```javascript
PUT /api/push-notifications/settings
Authorization: Bearer your_jwt_token

{
  "enabled": true
}
```

### Envoyer une notification de test

```javascript
POST /api/push-notifications/test
Authorization: Bearer your_jwt_token
```

### Supprimer le token push

```javascript
DELETE /api/push-notifications/token
Authorization: Bearer your_jwt_token
```

### Consulter les logs de notifications

```javascript
GET /api/push-notifications/logs?page=1&limit=20
Authorization: Bearer your_jwt_token
```

## 📱 Intégration côté client (React Native/Expo)

### 1. Installation des dépendances

```bash
npx expo install expo-notifications expo-device expo-constants
```

### 2. Configuration des permissions

```javascript
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

// Configuration des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Demander les permissions et obtenir le token
export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }

    token = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });
  } else {
    alert('Must use physical device for Push Notifications');
  }

  return token?.data;
}
```

### 3. Enregistrement du token

```javascript
import axios from 'axios';

// Enregistrer le token auprès du backend
export async function registerPushToken(token, authToken) {
  try {
    const response = await axios.post(
      'http://your-server.com/api/push-notifications/register',
      { pushToken: token },
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('Token push enregistré:', response.data);
    return response.data;
  } catch (error) {
    console.error('Erreur enregistrement token:', error);
    throw error;
  }
}
```

### 4. Écouter les notifications

```javascript
import { useEffect, useRef } from 'react';

export function useNotifications() {
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    // Écouter les notifications reçues
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification reçue:', notification);
    });

    // Écouter les interactions avec les notifications
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification cliquée:', response);
      // Naviguer vers l'écran approprié
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, []);
}
```

## 🔄 Automatisation des notifications

Les notifications push sont automatiquement envoyées quand :

- Un utilisateur reçoit un nouveau message
- Quelqu'un like une publication
- Un utilisateur reçoit un nouveau follower
- Une collaboration est demandée/acceptée/refusée
- Une story est vue
- L'utilisateur est mentionné

Les types de notifications supportés :
- `follow` - Nouveau follower
- `like` - Like sur une publication
- `comment` - Nouveau commentaire
- `message` - Nouveau message
- `story_view` - Story vue
- `collaboration_request` - Demande de collaboration
- `collaboration_accepted` - Collaboration acceptée
- `collaboration_rejected` - Collaboration refusée
- `photo_rating` - Évaluation de photo
- `video_share` - Partage de vidéo
- `mention` - Mention

## 🐛 Dépannage

### Erreurs communes

1. **Token invalide** : Vérifiez que le token commence par `ExponentPushToken[`
2. **Permissions refusées** : L'utilisateur doit accepter les notifications
3. **Device non physique** : Les notifications ne fonctionnent que sur des appareils réels
4. **Token expiré** : Les tokens peuvent expirer, il faut les renouveler

### Logs et monitoring

- Consultez les logs avec `/api/push-notifications/logs`
- Les erreurs sont stockées dans `push_notification_logs`
- Les tokens invalides sont trackés dans `invalid_push_tokens`

## 📊 Métriques

Le système track automatiquement :
- Nombre de notifications envoyées
- Taux de livraison
- Tokens invalides
- Erreurs d'envoi

## 🔒 Sécurité

- Les tokens push sont chiffrés en base
- Seul l'utilisateur propriétaire peut modifier ses paramètres
- Rate limiting sur les endpoints d'envoi
- Validation des permissions avant envoi