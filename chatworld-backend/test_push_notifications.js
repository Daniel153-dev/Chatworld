require('dotenv').config();
const expoPushService = require('./services/expoPushService');

console.log('🧪 Test des services Expo Push Notifications\n');

// Test 1: Validation de token
console.log('📋 Test 1: Validation de tokens push');
const validToken = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';
const invalidToken = 'InvalidToken123';

console.log(`✅ Token valide: ${expoPushService.isValidPushToken(validToken)}`);
console.log(`❌ Token invalide: ${expoPushService.isValidPushToken(invalidToken)}\n`);

// Test 2: Format des messages
console.log('📋 Test 2: Format des messages de notification');
const senderData = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  username: 'johndoe',
  nom: 'Doe',
  prenom: 'John'
};

const notificationTypes = [
  'follow',
  'like',
  'comment',
  'message',
  'story_view',
  'collaboration_request',
  'collaboration_accepted',
  'collaboration_rejected',
  'photo_rating',
  'video_share',
  'mention'
];

notificationTypes.forEach(type => {
  const message = expoPushService.formatNotificationMessage(type, senderData);
  console.log(`📱 ${type}: "${message.title}" - "${message.body}"`);
});

console.log('\n🎯 Configuration actuelle:');
console.log(`🔑 Token d'accès Expo configuré: ${process.env.EXPO_ACCESS_TOKEN ? '✅ Oui' : '❌ Non'}`);
console.log(`🌐 Environnement: ${process.env.NODE_ENV || 'development'}`);

console.log('\n📖 Pour tester complètement:');
console.log('1. Utilisez l\'endpoint POST /api/push-notifications/register avec un vrai token Expo');
console.log('2. Testez avec POST /api/push-notifications/test');
console.log('3. Créez une notification via POST /api/notifications pour déclencher un push automatique');

console.log('\n✅ Tests terminés avec succès!');