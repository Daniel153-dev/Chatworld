#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const os = require('os');

const envConfigs = {
  local: '.env.local',
  development: '.env.local', // Alias pour local
  staging: '.env.staging',
  production: '.env.production'
};

// Détection automatique de l'environnement
function detectEnvironment() {
  // 1. Variable d'environnement explicite
  if (process.env.CHATWORLD_ENV) {
    return process.env.CHATWORLD_ENV;
  }

  // 2. NODE_ENV
  if (process.env.NODE_ENV === 'production') {
    return 'production';
  }
  if (process.env.NODE_ENV === 'staging') {
    return 'staging';
  }

  // 3. Détection par hostname (pour les serveurs)
  const hostname = os.hostname().toLowerCase();
  if (hostname.includes('prod') || hostname.includes('live')) {
    return 'production';
  }
  if (hostname.includes('staging') || hostname.includes('stage')) {
    return 'staging';
  }

  // 4. Détection par défaut (développement local)
  return 'local';
}

function getCurrentEnvironment() {
  if (!fs.existsSync('.env')) {
    return 'Aucun';
  }

  const content = fs.readFileSync('.env', 'utf8');
  if (content.includes('ENVIRONMENT=production')) return 'production';
  if (content.includes('ENVIRONMENT=staging')) return 'staging';
  if (content.includes('ENVIRONMENT=local')) return 'local';

  return 'Inconnu';
}

function switchEnvironment(env) {
  const sourceFile = envConfigs[env];
  if (!sourceFile) {
    console.error(`❌ Environnement non supporté: ${env}`);
    console.log(`✅ Environnements disponibles: ${Object.keys(envConfigs).join(', ')}`);
    process.exit(1);
  }

  if (!fs.existsSync(sourceFile)) {
    console.error(`❌ Fichier de configuration non trouvé: ${sourceFile}`);
    console.log(`💡 Créez d'abord le fichier: ${sourceFile}`);
    process.exit(1);
  }

  const currentEnv = getCurrentEnvironment();

  try {
    fs.copyFileSync(sourceFile, '.env');
    console.log(`\n🔄 CHANGEMENT D'ENVIRONNEMENT`);
    console.log(`├─ Précédent: ${currentEnv}`);
    console.log(`├─ Nouveau: ${env.toUpperCase()}`);
    console.log(`└─ Configuration: ${sourceFile} -> .env`);

    // Affichage des informations de l'environnement
    displayEnvironmentInfo(env);

  } catch (error) {
    console.error(`❌ Erreur lors de la bascule: ${error.message}`);
    process.exit(1);
  }
}

function displayEnvironmentInfo(env) {
  console.log(`\n📋 INFORMATIONS ENVIRONNEMENT: ${env.toUpperCase()}`);

  switch(env) {
    case 'local':
    case 'development':
      console.log('├─ 🏠 Base de données: PostgreSQL Local');
      console.log('├─ 🔧 Debug: Activé');
      console.log('├─ 🔐 Sécurité: Minimale');
      console.log('└─ 📊 Données: Fictives/Test');
      break;

    case 'staging':
      console.log('├─ ☁️  Base de données: DigitalOcean (Test)');
      console.log('├─ 🔧 Debug: Partiel');
      console.log('├─ 🔐 Sécurité: Intermédiaire');
      console.log('└─ 📊 Données: Fictives/Anonymisées');
      break;

    case 'production':
      console.log('├─ ☁️  Base de données: DigitalOcean (Prod)');
      console.log('├─ 🔧 Debug: Désactivé');
      console.log('├─ 🔐 Sécurité: Maximale');
      console.log('└─ 📊 Données: RÉELLES');
      console.log('\n⚠️  ATTENTION: Environnement de production !');
      break;
  }
}

function listEnvironments() {
  console.log('\n🌍 ENVIRONNEMENTS DISPONIBLES:\n');

  Object.entries(envConfigs).forEach(([env, file]) => {
    const exists = fs.existsSync(file);
    const current = getCurrentEnvironment() === env ? ' (ACTUEL)' : '';
    const status = exists ? '✅' : '❌';

    console.log(`${status} ${env.padEnd(12)} → ${file}${current}`);
  });

  console.log(`\n📍 Environnement détecté automatiquement: ${detectEnvironment()}`);
  console.log(`📍 Environnement actuel: ${getCurrentEnvironment()}`);
}

function validateEnvironment(env) {
  const sourceFile = envConfigs[env];

  if (!fs.existsSync(sourceFile)) {
    console.error(`❌ Fichier de configuration manquant: ${sourceFile}`);
    return false;
  }

  const content = fs.readFileSync(sourceFile, 'utf8');
  const requiredVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];

  for (const varName of requiredVars) {
    if (!content.includes(`${varName}=`)) {
      console.error(`❌ Variable manquante dans ${sourceFile}: ${varName}`);
      return false;
    }
  }

  console.log(`✅ Configuration ${env} validée`);
  return true;
}

if (require.main === module) {
  const env = process.argv[2];

  if (!env) {
    console.log('🔧 GESTIONNAIRE D\'ENVIRONNEMENTS CHATWORLD\n');
    console.log('Usage:');
    console.log('  node env-manager.js <environment>  # Basculer vers un environnement');
    console.log('  node env-manager.js list           # Lister les environnements');
    console.log('  node env-manager.js auto           # Basculer automatiquement');
    console.log('  node env-manager.js validate <env> # Valider une configuration\n');

    listEnvironments();
    process.exit(1);
  }

  if (env === 'list') {
    listEnvironments();
  } else if (env === 'auto') {
    const detectedEnv = detectEnvironment();
    console.log(`🤖 Détection automatique: ${detectedEnv}`);
    if (validateEnvironment(detectedEnv)) {
      switchEnvironment(detectedEnv);
    }
  } else if (env === 'validate') {
    const targetEnv = process.argv[3];
    if (!targetEnv) {
      console.error('❌ Spécifiez un environnement à valider');
      process.exit(1);
    }
    validateEnvironment(targetEnv);
  } else {
    if (validateEnvironment(env)) {
      switchEnvironment(env);
    }
  }
}