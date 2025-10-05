# 🔧 Dépannage des Notifications Push Expo

## ✅ Statut actuel du système

### Backend ✅ FONCTIONNEL
- ✅ Service Expo configuré avec token d'accès valide
- ✅ Base de données correctement migrée
- ✅ Endpoints API créés et fonctionnels
- ✅ Intégration automatique avec le système de notifications existant
- ✅ Serveur démarré sans erreurs

### Ce qui fonctionne déjà :
1. **Service de validation** - Les tokens Expo sont validés correctement
2. **Formatage des messages** - Tous les types de notifications sont supportés
3. **Endpoints API** - Tous les endpoints répondent (avec authentification requise)
4. **Base de données** - Tables créées et prêtes à recevoir les données

## 🔍 Problèmes identifiés et solutions

### Problème 1: Pas de token push enregistré
**Symptôme**: Les notifications ne sont pas envoyées
**Cause**: Aucun utilisateur n'a encore enregistré de token push Expo

**Solution**:
```javascript
// Côté client React Native/Expo - À implémenter
import * as Notifications from 'expo-notifications';

// 1. Obtenir le token push
const token = await Notifications.getExpoPushTokenAsync({
  projectId: 'your-project-id' // Remplacez par votre ID de projet Expo
});

// 2. L'envoyer au backend
const response = await fetch('http://localhost:3001/api/push-notifications/register', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_JWT_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    pushToken: token.data
  })
});
```

### Problème 2: Permissions non accordées
**Symptôme**: Impossible d'obtenir le token push
**Cause**: L'utilisateur n'a pas accordé les permissions de notification

**Solution**:
```javascript
// Demander les permissions
const { status } = await Notifications.requestPermissionsAsync();
if (status !== 'granted') {
  alert('Permission de notification requise!');
  return;
}
```

### Problème 3: Token Expo invalide
**Symptôme**: Erreur "DeviceNotRegistered"
**Cause**: Le token n'est pas valide ou l'appareil n'est pas enregistré

**Solution**:
- Vérifiez que vous utilisez un appareil physique (pas un simulateur)
- Assurez-vous que votre projet Expo est correctement configuré
- Régénérez le token push si nécessaire

## 🧪 Tests pour valider le fonctionnement

### Test 1: Vérifier le service backend
```bash
# Exécutez ce script pour tester le service
node debug_push_notifications.js
```

### Test 2: Tester l'endpoint d'enregistrement
```bash
# Avec un token JWT valide et un vrai token Expo
curl -X POST http://localhost:3001/api/push-notifications/register \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"pushToken": "ExponentPushToken[REAL_TOKEN_HERE]"}'
```

### Test 3: Envoyer une notification de test
```bash
# Après avoir enregistré un token
curl -X POST http://localhost:3001/api/push-notifications/test \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Test 4: Vérifier les logs
```bash
# Consulter l'historique des notifications
curl -X GET http://localhost:3001/api/push-notifications/logs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 📱 Checklist d'implémentation côté client

### Étapes obligatoires :

1. **Installation des dépendances**
   ```bash
   npx expo install expo-notifications expo-device expo-constants
   ```

2. **Configuration des permissions** (app.json)
   ```json
   {
     "expo": {
       "plugins": [
         [
           "expo-notifications",
           {
             "icon": "./assets/notification-icon.png",
             "color": "#ffffff"
           }
         ]
       ]
     }
   }
   ```

3. **Implémentation du service de notifications**
   - Copier le code depuis `EXPO_PUSH_NOTIFICATIONS.md`
   - Intégrer dans votre App.js principal
   - Appeler l'enregistrement après connexion de l'utilisateur

4. **Gestion des notifications reçues**
   - Écouter les notifications en arrière-plan
   - Gérer les actions de clic sur notification
   - Naviguer vers les écrans appropriés

## 🔍 Debug étape par étape

### Étape 1: Vérifier la configuration backend
```bash
# Le serveur doit démarrer sans erreurs
npm start
```

### Étape 2: Vérifier la base de données
```sql
-- Vérifier les colonnes ajoutées
SELECT column_name FROM information_schema.columns
WHERE table_name = 'utilisateurs'
AND column_name LIKE '%push%';

-- Vérifier les tables créées
SELECT table_name FROM information_schema.tables
WHERE table_name LIKE '%push%';
```

### Étape 3: Test avec un utilisateur réel
1. Connectez-vous à l'app
2. Obtenez le token JWT
3. Obtenez le token push Expo depuis l'app
4. Enregistrez le token via l'API
5. Testez l'envoi de notification

## 🚨 Erreurs communes et solutions

### Erreur: "DeviceNotRegistered"
- **Cause**: Token invalide ou appareil non enregistré
- **Solution**: Utilisez un vrai appareil, vérifiez le projectId Expo

### Erreur: "Non autorisé, pas de token"
- **Cause**: Token JWT manquant ou invalide
- **Solution**: Assurez-vous d'être connecté et d'avoir un token valide

### Erreur: "Push token invalid"
- **Cause**: Format de token incorrect
- **Solution**: Vérifiez que le token commence par "ExponentPushToken["

### Notifications non reçues
- **Cause**: App fermée ou permissions refusées
- **Solution**: Testez avec l'app en premier plan, vérifiez les permissions

## 📊 Monitoring et logs

Les notifications push sont loggées dans la table `push_notification_logs` avec :
- Statut d'envoi (sent/delivered/failed)
- ID du ticket Expo
- Messages d'erreur éventuels
- Timestamps d'envoi et de livraison

## ✅ Validation finale

Pour confirmer que tout fonctionne :

1. ✅ Backend configuré et démarré
2. ✅ Base de données migrée
3. ❓ Client mobile implémenté (à faire)
4. ❓ Token push enregistré (à faire)
5. ❓ Notification test reçue (à faire)

**Status**: Le backend est 100% fonctionnel. Il ne reste qu'à implémenter côté client mobile.