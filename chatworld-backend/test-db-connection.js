#!/usr/bin/env node
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function testConnection() {
  console.log('🔍 Test de connexion à DigitalOcean...\n');

  const connectionString = 'postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require';

  try {
    console.log('📡 Tentative de connexion...');
    const { stdout, stderr } = await execPromise(
      `psql "${connectionString}" -t -c "SELECT current_database(), current_user, version();"`,
      { timeout: 10000 }
    );

    console.log('✅ CONNEXION RÉUSSIE!\n');
    console.log('📊 Informations de la base:');
    console.log(stdout);

    // Test une requête simple
    const { stdout: tables } = await execPromise(
      `psql "${connectionString}" -t -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' LIMIT 5;"`,
      { timeout: 10000 }
    );
    console.log('📋 Tables disponibles:');
    console.log(tables);

    return true;
  } catch (error) {
    console.log('❌ ÉCHEC DE CONNEXION\n');
    console.log('Erreur:', error.message);
    console.log('\n🔧 SOLUTIONS:');
    console.log('1. Ajoutez votre IP (102.244.98.57) aux Trusted Sources sur DigitalOcean');
    console.log('2. Vérifiez que votre pare-feu autorise les connexions sortantes sur le port 25060');
    console.log('3. Si vous utilisez un VPN, essayez de le désactiver temporairement');
    return false;
  }
}

testConnection().then(success => {
  process.exit(success ? 0 : 1);
});
