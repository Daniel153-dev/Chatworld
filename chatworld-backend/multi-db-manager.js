#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '.env');

// Configuration des 3 bases de données
const databases = {
  local: {
    name: 'chatworld (PostgreSQL local)',
    description: 'Données de développement personnel',
    emoji: '🏠',
    prefix: 'LOCAL_DB'
  },
  development: {
    name: 'chatworld_dev',
    description: 'Données fictives pour développement',
    emoji: '🏗️',
    prefix: 'DEV_DB'
  },
  production: {
    name: 'defaultdb (chatworld_prod)',
    description: 'DONNÉES RÉELLES des utilisateurs',
    emoji: '🚀',
    prefix: 'PROD_DB'
  }
};

function getCurrentEnvironment() {
  if (!fs.existsSync(envFile)) {
    return 'unknown';
  }

  const content = fs.readFileSync(envFile, 'utf8');
  const match = content.match(/CURRENT_ENV=(\w+)/);
  return match ? match[1] : 'development';
}

function switchEnvironment(targetEnv) {
  if (!databases[targetEnv]) {
    console.error(`❌ Environnement non supporté: ${targetEnv}`);
    console.log(`✅ Environnements disponibles: ${Object.keys(databases).join(', ')}`);
    process.exit(1);
  }

  const currentEnv = getCurrentEnvironment();

  if (!fs.existsSync(envFile)) {
    console.error('❌ Fichier .env introuvable');
    process.exit(1);
  }

  try {
    let envContent = fs.readFileSync(envFile, 'utf8');

    // Mettre à jour la variable CURRENT_ENV
    if (envContent.includes('CURRENT_ENV=')) {
      envContent = envContent.replace(/CURRENT_ENV=\w+/, `CURRENT_ENV=${targetEnv}`);
    } else {
      envContent = envContent.replace(/NODE_ENV=\w+/, `NODE_ENV=${targetEnv}\nCURRENT_ENV=${targetEnv}`);
    }

    fs.writeFileSync(envFile, envContent);

    const dbInfo = databases[targetEnv];

    console.log(`\n🔄 CHANGEMENT D'ENVIRONNEMENT`);
    console.log(`├─ Précédent: ${databases[currentEnv]?.emoji || '❓'} ${currentEnv}`);
    console.log(`├─ Nouveau: ${dbInfo.emoji} ${targetEnv.toUpperCase()}`);
    console.log(`└─ Base de données: ${dbInfo.name}`);

    console.log(`\n${dbInfo.emoji} ENVIRONNEMENT ACTIF: ${targetEnv.toUpperCase()}`);
    console.log(`├─ Base: ${dbInfo.name}`);
    console.log(`├─ Type: ${dbInfo.description}`);

    if (targetEnv === 'production') {
      console.log(`└─ ⚠️  ATTENTION: Données utilisateurs réelles !`);
    } else {
      console.log(`└─ ✅ Sécurisé: Données fictives uniquement`);
    }

  } catch (error) {
    console.error(`❌ Erreur lors du changement: ${error.message}`);
    process.exit(1);
  }
}

function showStatus() {
  const currentEnv = getCurrentEnvironment();
  const dbInfo = databases[currentEnv] || { emoji: '❓', name: 'Inconnu', description: 'Non défini' };

  console.log('\n📊 STATUT DES 3 BASES DE DONNÉES\n');

  // Afficher toutes les bases avec leur statut
  Object.entries(databases).forEach(([env, info]) => {
    const isActive = env === currentEnv;
    const status = isActive ? '🟢 ACTIVE' : '⚪ Disponible';
    const marker = isActive ? '👉' : '  ';

    console.log(`${marker} ${info.emoji} ${env.toUpperCase().padEnd(12)} → ${info.name}`);
    console.log(`     ${status} - ${info.description}`);
    console.log('');
  });

  console.log('📍 CONFIGURATION ACTUELLE:');
  console.log(`├─ Environnement: ${dbInfo.emoji} ${currentEnv.toUpperCase()}`);
  console.log(`├─ Base active: ${dbInfo.name}`);
  console.log(`└─ Type de données: ${dbInfo.description}`);

  console.log('\n🔄 POUR CHANGER:');
  console.log('├─ npm run db:local      → PostgreSQL local (pgAdmin)');
  console.log('├─ npm run db:dev        → chatworld_dev (DigitalOcean fictif)');
  console.log('└─ npm run db:production → defaultdb (DigitalOcean RÉEL)');
}

function listDatabases() {
  console.log('\n🗄️  BASES DE DONNÉES CHATWORLD\n');

  Object.entries(databases).forEach(([env, info]) => {
    const server = env === 'local' ? 'Local (pgAdmin)' : 'DigitalOcean';
    console.log(`${info.emoji} ${env.toUpperCase()}`);
    console.log(`   ├─ Base: ${info.name}`);
    console.log(`   ├─ Serveur: ${server}`);
    console.log(`   └─ Données: ${info.description}\n`);
  });

  console.log('💡 AVANTAGES:');
  console.log('✅ 3 bases séparées (locale + 2 DigitalOcean)');
  console.log('✅ Développement local avec pgAdmin');
  console.log('✅ Base de développement DigitalOcean isolée');
  console.log('✅ Production sécurisée sans impact');
  console.log('✅ Architecture professionnelle complète');
}

function validateConfiguration() {
  const content = fs.readFileSync(envFile, 'utf8');
  const currentEnv = getCurrentEnvironment();
  let isValid = true;

  console.log('\n🔍 VALIDATION DE LA CONFIGURATION\n');

  Object.entries(databases).forEach(([env, info]) => {
    console.log(`${info.emoji} Validation ${env.toUpperCase()}:`);

    const requiredVars = ['HOST', 'PORT', 'NAME', 'USER', 'PASSWORD', 'SSL'];

    requiredVars.forEach(varSuffix => {
      const varName = `${info.prefix}_${varSuffix}`;
      if (content.includes(`${varName}=`)) {
        console.log(`   ✅ ${varName}`);
      } else {
        console.log(`   ❌ ${varName} - MANQUANT`);
        isValid = false;
      }
    });
    console.log('');
  });

  if (isValid) {
    console.log('🎉 Toutes les configurations sont valides !');
    console.log(`📍 Environnement actuel: ${databases[currentEnv]?.emoji} ${currentEnv}`);
  } else {
    console.log('❌ Configuration incomplète détectée');
    process.exit(1);
  }
}

// Interface en ligne de commande
const command = process.argv[2];

switch(command) {
  case 'local':
    switchEnvironment('local');
    break;

  case 'dev':
  case 'development':
    switchEnvironment('development');
    break;


  case 'prod':
  case 'production':
    switchEnvironment('production');
    break;

  case 'status':
    showStatus();
    break;

  case 'list':
    listDatabases();
    break;

  case 'validate':
    validateConfiguration();
    break;

  default:
    console.log('🗄️  GESTIONNAIRE 3 BASES DE DONNÉES CHATWORLD\n');
    console.log('Usage:');
    console.log('  node multi-db-manager.js local       # PostgreSQL local (pgAdmin)');
    console.log('  node multi-db-manager.js dev         # chatworld_dev (DigitalOcean fictif)');
    console.log('  node multi-db-manager.js production  # defaultdb (DigitalOcean RÉEL)');
    console.log('  node multi-db-manager.js status      # Afficher statut');
    console.log('  node multi-db-manager.js list        # Lister toutes les bases');
    console.log('  node multi-db-manager.js validate    # Valider config\n');

    showStatus();
    break;
}