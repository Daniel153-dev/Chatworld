const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testAbonnements() {
    try {
        console.log('🔍 Test des routes des abonnements...\n');

        // Test 1: Vérifier la connexion au serveur
        console.log('1️⃣ Test de connexion au serveur...');
        try {
            const pingResponse = await axios.get('http://localhost:3001/', {
                timeout: 5000
            });
            console.log('✅ Serveur accessible');
        } catch (error) {
            console.log('❌ Serveur non accessible:', error.message);
            return;
        }

        // Test 2: Vérifier la table followers directement via une requête test
        console.log('\n2️⃣ Test de la table followers...');
        try {
            const followersResponse = await axios.get(`${API_BASE}/test/followers`, {
                timeout: 5000
            });
            console.log('✅ Table followers accessible, données:', followersResponse.data);
            
            if (followersResponse.data.count > 0) {
                const followerData = followersResponse.data.data[0];
                console.log('\n📋 Exemple de relation follower:');
                console.log(`   ${followerData.follower_name} (${followerData.follower_id}) suit ${followerData.following_name} (${followerData.following_id})`);
                
                // Tester les vidéos de l'utilisateur suivi
                console.log('\n3️⃣ Test des vidéos de l\'utilisateur suivi...');
                try {
                    const videosResponse = await axios.get(`${API_BASE}/test/videos/${followerData.following_id}`, { timeout: 5000 });
                    console.log(`✅ Vidéos de ${followerData.following_name}: ${videosResponse.data.count}`);
                } catch (error) {
                    console.log('❌ Erreur vidéos:', error.message);
                }
                
                // Tester les photos de l'utilisateur suivi
                console.log('\n4️⃣ Test des photos de l\'utilisateur suivi...');
                try {
                    const photosResponse = await axios.get(`${API_BASE}/test/photos/${followerData.following_id}`, { timeout: 5000 });
                    console.log(`✅ Photos de ${followerData.following_name}: ${photosResponse.data.count}`);
                } catch (error) {
                    console.log('❌ Erreur photos:', error.message);
                }
            } else {
                console.log('⚠️ Aucune relation follower trouvée dans la base');
            }
        } catch (error) {
            console.log('❌ Erreur route de test:', error.message);
        }

        console.log('\n🔍 Vous devez maintenant:');
        console.log('1. Ouvrir l\'application mobile');
        console.log('2. Vous connecter');
        console.log('3. Aller dans l\'onglet Abonnement');
        console.log('4. Regarder les logs dans la console');

    } catch (error) {
        console.error('❌ Erreur générale:', error.message);
    }
}

testAbonnements();