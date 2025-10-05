#!/usr/bin/env node

const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';
const TEST_USER_ID = '058ae2ef-6c5b-4f1e-a7f8-12345678901f'; // User qui follow quelqu'un

async function testFollowingEndpoints() {
    console.log('🧪 Test des endpoints /videos/following et /photos/following...\n');
    
    try {
        // Test 1: Vérifier les followers
        console.log('1️⃣ Test GET /test/followers/' + TEST_USER_ID);
        const followersResponse = await axios.get(`${BASE_URL}/test/followers/${TEST_USER_ID}`);
        console.log('✅ Followers trouvés:', followersResponse.data);
        console.log('📊 Nombre de follows:', followersResponse.data.length);
        
        if (followersResponse.data.length === 0) {
            console.log('⚠️ Aucun abonnement trouvé pour cet utilisateur');
            return;
        }
        
        console.log('\n' + '='.repeat(50) + '\n');
        
        // Test 2: Videos des abonnements (sans token pour test direct)
        console.log('2️⃣ Test GET /videos/following (test direct sans authentification)');
        try {
            const videosResponse = await axios.get(`${BASE_URL}/videos/following`, {
                headers: {
                    'Authorization': `Bearer fake-token-for-test`,
                    'x-user-id': TEST_USER_ID  // Ajouter l'ID user en header pour test
                }
            });
            console.log('✅ Vidéos des abonnements:', {
                count: videosResponse.data?.length || 0,
                data: videosResponse.data?.slice(0, 2) // Afficher seulement les 2 premiers
            });
        } catch (error) {
            if (error.response) {
                console.log('❌ Erreur vidéos:', error.response.status, error.response.data);
            } else {
                console.log('❌ Erreur réseau vidéos:', error.message);
            }
        }
        
        console.log('\n' + '='.repeat(50) + '\n');
        
        // Test 3: Photos des abonnements (sans token pour test direct)
        console.log('3️⃣ Test GET /photos/following (test direct sans authentification)');
        try {
            const photosResponse = await axios.get(`${BASE_URL}/photos/following`, {
                headers: {
                    'Authorization': `Bearer fake-token-for-test`,
                    'x-user-id': TEST_USER_ID  // Ajouter l'ID user en header pour test
                }
            });
            console.log('✅ Photos des abonnements:', {
                count: photosResponse.data?.length || 0,
                data: photosResponse.data?.slice(0, 2) // Afficher seulement les 2 premiers
            });
        } catch (error) {
            if (error.response) {
                console.log('❌ Erreur photos:', error.response.status, error.response.data);
            } else {
                console.log('❌ Erreur réseau photos:', error.message);
            }
        }
        
    } catch (error) {
        console.error('💥 Erreur générale:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('🔧 Le serveur backend n\'est pas accessible sur', BASE_URL);
            console.log('   Vérifiez que le serveur est démarré avec: node server.js');
        }
    }
}

// Exécuter le test
testFollowingEndpoints().then(() => {
    console.log('\n🎯 Test terminé');
    process.exit(0);
}).catch(err => {
    console.error('💥 Erreur fatale:', err);
    process.exit(1);
});