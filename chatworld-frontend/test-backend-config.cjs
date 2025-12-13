#!/usr/bin/env node

/**
 * Script de test pour vérifier la configuration backend
 * Simule la logique de détection pour voir quelle URL sera utilisée
 */

console.log('🧪 Test de Configuration Backend ChatWorld\n');
console.log('═'.repeat(60));

// Charger les variables d'environnement
require('dotenv').config();

// Simuler process.env comme dans l'app
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
const ENV_SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL;

console.log('\n📋 Variables d\'environnement chargées depuis .env:');
console.log('─'.repeat(60));
console.log(`EXPO_PUBLIC_API_URL    : ${ENV_API_URL || '❌ NON DÉFINIE'}`);
console.log(`EXPO_PUBLIC_SOCKET_URL : ${ENV_SOCKET_URL || '❌ NON DÉFINIE'}`);

console.log('\n🔍 Logique de Détection:');
console.log('─'.repeat(60));

if (ENV_API_URL && ENV_SOCKET_URL) {
  console.log('✅ Variables d\'environnement détectées');
  console.log('✅ Mode: PRODUCTION ou CONFIGURATION FIXE');
  console.log('✅ Système de détection IP: DÉSACTIVÉ');

  console.log('\n📌 URLs qui seront utilisées:');
  console.log('─'.repeat(60));
  console.log(`API    : ${ENV_API_URL}`);
  console.log(`Socket : ${ENV_SOCKET_URL}`);

  // Vérifier si c'est AWS ou local
  if (ENV_API_URL.includes('51.21.127.231')) {
    console.log('\n🚀 Configuration: PRODUCTION AWS EC2');
    console.log('✅ Backend: AWS EC2 (51.21.127.231:3001)');
    console.log('✅ Base de données: AWS RDS PostgreSQL');
  } else if (ENV_API_URL.includes('localhost') || ENV_API_URL.includes('127.0.0.1')) {
    console.log('\n🛠️  Configuration: DÉVELOPPEMENT LOCAL');
    console.log('✅ Backend: Localhost (127.0.0.1:3001)');
    console.log('✅ Base de données: PostgreSQL Local (chatworld_dev)');
  } else {
    console.log('\n🔧 Configuration: CUSTOM');
    console.log(`✅ Backend: ${ENV_API_URL}`);
  }

} else {
  console.log('⚠️  Variables d\'environnement NON définies');
  console.log('⚠️  Mode: DÉTECTION AUTOMATIQUE');
  console.log('⚠️  Système de scan IP: ACTIVÉ');

  console.log('\n🔄 Comportement:');
  console.log('─'.repeat(60));
  console.log('1. Vérifier le cache AsyncStorage');
  console.log('2. Scanner les plages IP locales:');
  console.log('   - 192.168.x.x (réseaux domestiques)');
  console.log('   - 172.20.x.x  (hotspots mobiles)');
  console.log('   - 10.x.x.x    (réseaux entreprise)');
  console.log('3. Utiliser 172.20.10.3 en fallback');

  console.log('\n⚠️  ATTENTION: Mode détection automatique');
  console.log('   Peut causer des erreurs réseau si backend non local');
}

console.log('\n═'.repeat(60));
console.log('✅ Test de configuration terminé\n');

// Test de connexion au backend
console.log('🌐 Test de connexion au backend...\n');

const fetch = require('node-fetch');

async function testBackend() {
  const url = ENV_API_URL ? ENV_API_URL.replace('/api', '') : 'http://51.21.127.231:3001';

  console.log(`🔗 URL testée: ${url}`);

  try {
    const response = await fetch(url, { timeout: 5000 });
    const data = await response.json();

    console.log('✅ Backend accessible!');
    console.log('📊 Réponse:', JSON.stringify(data, null, 2));

    if (data.environment) {
      console.log(`\n🏷️  Environnement backend: ${data.environment}`);
    }
    if (data.database) {
      console.log(`💾 Base de données: ${data.database}`);
    }

  } catch (error) {
    console.log('❌ Backend inaccessible');
    console.log(`⚠️  Erreur: ${error.message}`);

    if (error.code === 'ETIMEDOUT') {
      console.log('\n💡 Suggestions:');
      console.log('   - Vérifiez que le backend est démarré');
      console.log('   - Vérifiez votre connexion réseau');
      console.log('   - Vérifiez l\'URL dans .env');
    }
  }
}

testBackend();
