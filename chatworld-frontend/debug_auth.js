const AsyncStorage = require('@react-native-async-storage/async-storage');

async function debugAuthToken() {
  console.log('🔍 Debug de l\'authentification...');

  try {
    // Simuler la récupération du token comme dans l'app
    const token = await AsyncStorage.getItem('auth_token');
    console.log('📱 Token trouvé dans AsyncStorage:', !!token);

    if (token) {
      console.log('🎫 Token (premiers 50 caractères):', token.substring(0, 50) + '...');
      console.log('🎫 Token complet:', token);

      // Tester si le token est bien formaté
      const parts = token.split('.');
      console.log('🔍 Parties du token JWT:', parts.length);

      if (parts.length === 3) {
        console.log('✅ Format JWT valide (3 parties)');

        // Decoder le header et payload (sans vérifier la signature)
        try {
          const header = JSON.parse(Buffer.from(parts[0], 'base64').toString());
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());

          console.log('📋 Header JWT:', header);
          console.log('📋 Payload JWT:', payload);
          console.log('📅 Expiration:', new Date(payload.exp * 1000));
          console.log('⏰ Maintenant:', new Date());
          console.log('⏰ Token expiré?', payload.exp * 1000 < Date.now());
        } catch (e) {
          console.error('❌ Erreur décodage JWT:', e.message);
        }
      } else {
        console.error('❌ Format JWT invalide');
      }
    }

    // Test d'une requête avec le token
    console.log('\n🧪 Test requête avec token...');
    const response = await fetch('http://172.20.10.3:3001/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('📊 Réponse statut:', response.status);
    const responseText = await response.text();
    console.log('📄 Réponse body:', responseText);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

// Export pour utilisation en Node.js
module.exports = { debugAuthToken };

// Si exécuté directement
if (require.main === module) {
  debugAuthToken();
}