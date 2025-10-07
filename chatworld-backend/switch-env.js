#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '.env');

function switchToLocal() {
  console.log('🔄 Basculement vers la configuration locale...');

  let envContent = fs.readFileSync(envFile, 'utf8');

  // Commenter les paramètres DigitalOcean
  envContent = envContent.replace(/^DB_HOST=chatworld-do-user-27051606-0\.k\.db\.ondigitalocean\.com/gm, '# DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com');
  envContent = envContent.replace(/^DB_PORT=25060/gm, '# DB_PORT=25060');
  envContent = envContent.replace(/^DB_NAME=defaultdb/gm, '# DB_NAME=defaultdb');
  envContent = envContent.replace(/^DB_USER=doadmin/gm, '# DB_USER=doadmin');
  envContent = envContent.replace(/^DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR/gm, '# DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR');
  envContent = envContent.replace(/^DB_SSL=require/gm, '# DB_SSL=require');

  // Décommenter les paramètres locaux
  envContent = envContent.replace(/^# DB_HOST=localhost/gm, 'DB_HOST=localhost');
  envContent = envContent.replace(/^# DB_PORT=5432/gm, 'DB_PORT=5432');
  envContent = envContent.replace(/^# DB_NAME=postgres/gm, 'DB_NAME=postgres');
  envContent = envContent.replace(/^# DB_USER=postgres/gm, 'DB_USER=postgres');
  envContent = envContent.replace(/^# DB_PASSWORD=danielnitha2000/gm, 'DB_PASSWORD=danielnitha2000');
  envContent = envContent.replace(/^# DB_SSL=false/gm, 'DB_SSL=false');

  // Mettre à jour les commentaires de section
  envContent = envContent.replace(/# 🏠 BASE DE DONNÉES LOCALE \(COMMENTÉE - DÉSACTIVÉE\)/, '# 🏠 BASE DE DONNÉES LOCALE (ACTUELLEMENT ACTIVE)');
  envContent = envContent.replace(/# ☁️ BASE DE DONNÉES DIGITALOCEAN \(ACTUELLEMENT ACTIVE\)/, '# ☁️ BASE DE DONNÉES DIGITALOCEAN (COMMENTÉE - DÉSACTIVÉE)');

  fs.writeFileSync(envFile, envContent);
  console.log('✅ Configuration locale activée');
  console.log('📍 Base de données: localhost:5432/postgres');
}

function switchToProduction() {
  console.log('🔄 Basculement vers la configuration DigitalOcean...');

  let envContent = fs.readFileSync(envFile, 'utf8');

  // Commenter les paramètres locaux
  envContent = envContent.replace(/^DB_HOST=localhost/gm, '# DB_HOST=localhost');
  envContent = envContent.replace(/^DB_PORT=5432/gm, '# DB_PORT=5432');
  envContent = envContent.replace(/^DB_NAME=postgres/gm, '# DB_NAME=postgres');
  envContent = envContent.replace(/^DB_USER=postgres/gm, '# DB_USER=postgres');
  envContent = envContent.replace(/^DB_PASSWORD=danielnitha2000/gm, '# DB_PASSWORD=danielnitha2000');
  envContent = envContent.replace(/^DB_SSL=false/gm, '# DB_SSL=false');

  // Décommenter les paramètres DigitalOcean
  envContent = envContent.replace(/^# DB_HOST=chatworld-do-user-27051606-0\.k\.db\.ondigitalocean\.com/gm, 'DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com');
  envContent = envContent.replace(/^# DB_PORT=25060/gm, 'DB_PORT=25060');
  envContent = envContent.replace(/^# DB_NAME=defaultdb/gm, 'DB_NAME=defaultdb');
  envContent = envContent.replace(/^# DB_USER=doadmin/gm, 'DB_USER=doadmin');
  envContent = envContent.replace(/^# DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR/gm, 'DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR');
  envContent = envContent.replace(/^# DB_SSL=require/gm, 'DB_SSL=require');

  // Mettre à jour les commentaires de section
  envContent = envContent.replace(/# 🏠 BASE DE DONNÉES LOCALE \(ACTUELLEMENT ACTIVE\)/, '# 🏠 BASE DE DONNÉES LOCALE (COMMENTÉE - DÉSACTIVÉE)');
  envContent = envContent.replace(/# ☁️ BASE DE DONNÉES DIGITALOCEAN \(COMMENTÉE - DÉSACTIVÉE\)/, '# ☁️ BASE DE DONNÉES DIGITALOCEAN (ACTUELLEMENT ACTIVE)');

  fs.writeFileSync(envFile, envContent);
  console.log('✅ Configuration DigitalOcean activée');
  console.log('📍 Base de données: chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb');
}

function showStatus() {
  const envContent = fs.readFileSync(envFile, 'utf8');
  const isLocal = envContent.includes('DB_HOST=localhost') && !envContent.includes('# DB_HOST=localhost');

  console.log('\n📊 CONFIGURATION ACTUELLE:');
  console.log(`├─ Base de données: ${isLocal ? 'LOCAL (postgres)' : 'DIGITALOCEAN (production)'}`);

  if (isLocal) {
    console.log('├─ Host: localhost:5432');
    console.log('├─ Database: postgres');
    console.log('└─ Statut: 🏠 Développement local');
  } else {
    console.log('├─ Host: chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060');
    console.log('├─ Database: defaultdb');
    console.log('└─ Statut: ☁️ DigitalOcean production');
  }

  console.log('\n📋 CONFIGURATIONS VISIBLES:');
  console.log('✅ Local et DigitalOcean sont toutes deux présentes dans .env');
  console.log('✅ Utilisez les commandes pour basculer entre elles');
}

const command = process.argv[2];

switch(command) {
  case 'local':
    switchToLocal();
    break;
  case 'prod':
  case 'production':
    switchToProduction();
    break;
  case 'status':
    showStatus();
    break;
  default:
    console.log('🔧 UTILISATION:');
    console.log('   node switch-env.js local      # Basculer vers configuration locale');
    console.log('   node switch-env.js prod       # Basculer vers configuration DigitalOcean');
    console.log('   node switch-env.js status     # Afficher la configuration actuelle');
    console.log('\n💡 AVANTAGE: Les deux configurations sont maintenant visibles dans .env !');
    break;
}