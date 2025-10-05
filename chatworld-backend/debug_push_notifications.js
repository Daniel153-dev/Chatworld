require('dotenv').config();
const expoPushService = require('./services/expoPushService');

console.log('🔍 Debug des Notifications Push Expo\n');

// Test de configuration
console.log('📋 Configuration:');
console.log(`✅ Token Expo: ${process.env.EXPO_ACCESS_TOKEN ? 'Configuré' : 'Manquant'}`);
console.log(`📱 Service instancié: ${expoPushService ? 'Oui' : 'Non'}`);

// Test avec un faux token valide
const testToken = 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';
console.log(`\n🧪 Test de validation token: ${expoPushService.isValidPushToken(testToken)}`);

// Test d'envoi (ne va pas fonctionner car faux token mais on va voir l'erreur)
async function testPushSend() {
  console.log('\n📤 Test d\'envoi de notification...');

  try {
    const result = await expoPushService.sendPushNotification(
      testToken,
      'Test de notification',
      'Ceci est un test de notification push',
      { type: 'test' }
    );

    console.log('✅ Résultat envoi:', result);
  } catch (error) {
    console.log('❌ Erreur d\'envoi:', {
      name: error.name,
      message: error.message,
      code: error.code,
      stack: error.stack?.split('\n')[0]
    });
  }
}

// Test de formatage des messages
console.log('\n📝 Test formatage message:');
const senderData = { username: 'testuser', nom: 'Test', prenom: 'User' };
const message = expoPushService.formatNotificationMessage('follow', senderData);
console.log(`📱 Message formaté: "${message.title}" - "${message.body}"`);

testPushSend().then(() => {
  console.log('\n✅ Tests terminés');
});