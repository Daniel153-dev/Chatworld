const axios = require('axios');

const BASE_URL = 'http://172.20.10.3:3001/api';

async function testWithAuth() {
  try {
    console.log('=== TEST D\'AUTHENTIFICATION ET STATS PRODUITS ===\n');
    
    // Étape 1: Connexion pour obtenir un token
    console.log('🔐 Tentative de connexion...');
    const loginData = {
      email: 'test@example.com',
      password: 'password123'
    };
    
    let token;
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, loginData);
      token = loginResponse.data.token;
      console.log('✅ Connexion réussie, token obtenu');
    } catch (error) {
      console.log('⚠️  Connexion échouée, utilisation d\'un token factice pour les tests');
      // En cas d'échec de connexion, on teste quand même l'endpoint pour voir l'erreur
      token = 'fake_token_for_testing';
    }
    
    // Étape 2: Test des endpoints de statistiques produits
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
    
    console.log('\n📊 Test endpoint résumé...');
    try {
      const resumeResponse = await axios.get(`${BASE_URL}/stats/produits/resume`, { headers });
      console.log('✅ Résumé:', JSON.stringify(resumeResponse.data, null, 2));
    } catch (error) {
      console.log('❌ Erreur résumé:', error.response?.status, error.response?.data || error.message);
    }
    
    console.log('\n📊 Test endpoint intérêts (jour)...');
    try {
      const interetsResponse = await axios.get(`${BASE_URL}/stats/produits/interets/day`, { headers });
      console.log('✅ Intérêts jour:', JSON.stringify(interetsResponse.data, null, 2));
    } catch (error) {
      console.log('❌ Erreur intérêts:', error.response?.status, error.response?.data || error.message);
    }
    
    console.log('\n📊 Test endpoint démographiques (semaine)...');
    try {
      const demoResponse = await axios.get(`${BASE_URL}/stats/produits/demographiques/week`, { headers });
      console.log('✅ Démographiques:', JSON.stringify(demoResponse.data, null, 2));
    } catch (error) {
      console.log('❌ Erreur démographiques:', error.response?.status, error.response?.data || error.message);
    }
    
    console.log('\n📊 Test endpoint top produits (mois)...');
    try {
      const topResponse = await axios.get(`${BASE_URL}/stats/produits/top/month`, { headers });
      console.log('✅ Top produits:', JSON.stringify(topResponse.data, null, 2));
    } catch (error) {
      console.log('❌ Erreur top produits:', error.response?.status, error.response?.data || error.message);
    }
    
  } catch (error) {
    console.error('❌ Erreur générale:', error.message);
  }
}

testWithAuth();