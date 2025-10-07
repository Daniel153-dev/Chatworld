#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config();

// Configuration exacte qui fonctionne avec psql
const prodConfig = {
  connectionString: 'postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require',
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000
};

const devConfig = {
  connectionString: 'postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/chatworld_dev?sslmode=require',
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000
};

async function testConnections() {
  console.log('🚀 TEST DES CONNEXIONS PRODUCTION ET DÉVELOPPEMENT');
  console.log('=================================================');

  // Test Production
  console.log('\n📊 TEST PRODUCTION:');
  const prodPool = new Pool(prodConfig);

  try {
    const prodClient = await prodPool.connect();
    console.log('✅ Production: Connexion réussie');

    const result = await prodClient.query('SELECT COUNT(*) as users FROM utilisateurs');
    console.log(`👥 Utilisateurs en production: ${result.rows[0].users}`);

    prodClient.release();
  } catch (error) {
    console.error(`❌ Production: ${error.message}`);
  } finally {
    await prodPool.end();
  }

  // Test Development
  console.log('\n🏗️ TEST DÉVELOPPEMENT:');
  const devPool = new Pool(devConfig);

  try {
    const devClient = await devPool.connect();
    console.log('✅ Développement: Connexion réussie');

    const result = await devClient.query('SELECT COUNT(*) as tables FROM information_schema.tables WHERE table_schema = \'public\'');
    console.log(`📋 Tables en développement: ${result.rows[0].tables}`);

    devClient.release();
  } catch (error) {
    console.error(`❌ Développement: ${error.message}`);
  } finally {
    await devPool.end();
  }

  console.log('\n🔧 Si les connexions fonctionnent, on peut mettre à jour config/database.js');
}

testConnections();