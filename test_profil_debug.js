// Test pour diagnostiquer le problème de profil utilisateur
const apiClient = require('./chatworld-backend/config/database');

async function testUserProfile() {
    try {
        console.log('🔍 Test 1: Connexion à la base de données...');
        
        // Test 1: Lister tous les utilisateurs
        const users = await apiClient.query('SELECT id, prenom, nom, email FROM utilisateurs LIMIT 5');
        console.log('👥 Utilisateurs trouvés:', users.rows);
        
        if (users.rows.length > 0) {
            const userId = users.rows[0].id;
            console.log('📋 Test avec userId:', userId);
            
            // Test 2: Récupérer profil utilisateur
            const userProfile = await apiClient.query('SELECT * FROM utilisateurs WHERE id = $1', [userId]);
            console.log('👤 Profil utilisateur:', userProfile.rows[0]);
            
            // Test 3: Récupérer vidéos de l'utilisateur
            const videos = await apiClient.query('SELECT * FROM videos WHERE utilisateur_id = $1', [userId]);
            console.log('📹 Vidéos:', videos.rows.length, 'trouvées');
            
            // Test 4: Récupérer photos de l'utilisateur
            const photos = await apiClient.query('SELECT * FROM photos WHERE utilisateur_id = $1', [userId]);
            console.log('📸 Photos:', photos.rows.length, 'trouvées');
        }
        
    } catch (error) {
        console.error('❌ Erreur:', error);
    } finally {
        process.exit(0);
    }
}

testUserProfile();