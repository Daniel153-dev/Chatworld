#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '.env');

function switchToLocal() {
  console.log('🔄 Basculement vers la configuration locale...');

  let envContent = fs.readFileSync(envFile, 'utf8');

  // Activer les paramètres locaux
  envContent = envContent.replace(/DB_HOST=\${DB_HOST_LOCAL}/, 'DB_HOST=localhost');
  envContent = envContent.replace(/DB_PORT=\${DB_PORT_LOCAL}/, 'DB_PORT=5432');
  envContent = envContent.replace(/DB_NAME=\${DB_NAME_LOCAL}/, 'DB_NAME=postgres');
  envContent = envContent.replace(/DB_USER=\${DB_USER_LOCAL}/, 'DB_USER=postgres');
  envContent = envContent.replace(/DB_PASSWORD=\${DB_PASSWORD_LOCAL}/, 'DB_PASSWORD=danielnitha2000');
  envContent = envContent.replace(/DB_SSL=false/, 'DB_SSL=false');

  fs.writeFileSync(envFile, envContent);
  console.log('✅ Configuration locale activée');
}

function switchToProduction() {
  console.log('🔄 Basculement vers la configuration DigitalOcean...');

  let envContent = fs.readFileSync(envFile, 'utf8');

  // Activer les paramètres de production
  envContent = envContent.replace(/DB_HOST=localhost/, 'DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com');
  envContent = envContent.replace(/DB_PORT=5432/, 'DB_PORT=25060');
  envContent = envContent.replace(/DB_NAME=postgres/, 'DB_NAME=defaultdb');
  envContent = envContent.replace(/DB_USER=postgres/, 'DB_USER=doadmin');
  envContent = envContent.replace(/DB_PASSWORD=danielnitha2000/, 'DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR');
  envContent = envContent.replace(/DB_SSL=false/, 'DB_SSL=require');

  fs.writeFileSync(envFile, envContent);
  console.log('✅ Configuration DigitalOcean activée');
}

function showStatus() {
  const envContent = fs.readFileSync(envFile, 'utf8');
  const isLocal = envContent.includes('DB_HOST=localhost');

  console.log('📊 Configuration actuelle:');
  console.log(`   Base de données: ${isLocal ? 'LOCAL (postgres)' : 'DIGITALOCEAN (production)'}`);

  if (isLocal) {
    console.log('   Host: localhost:5432');
    console.log('   Database: postgres');
  } else {
    console.log('   Host: chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060');
    console.log('   Database: defaultdb');
  }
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
    console.log('🔧 Utilisation:');
    console.log('   node switch-env.js local      # Basculer vers configuration locale');
    console.log('   node switch-env.js prod       # Basculer vers configuration DigitalOcean');
    console.log('   node switch-env.js status     # Afficher la configuration actuelle');
    break;
}