#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config();

console.log('🚀 TEST CONNEXION PRODUCTION DATABASE');
console.log('=====================================');

// Configuration DigitalOcean Production
const config = {
  host: process.env.PROD_DB_HOST,
  port: parseInt(process.env.PROD_DB_PORT),
  database: process.env.PROD_DB_NAME,
  user: process.env.PROD_DB_USER,
  password: process.env.PROD_DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false,
    require: true
  },
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
  max: 1
};

console.log('📋 Configuration:');
console.log(`   Host: ${config.host}`);
console.log(`   Port: ${config.port}`);
console.log(`   Database: ${config.database}`);
console.log(`   User: ${config.user}`);
console.log(`   Password: ${config.password ? '***' + config.password.slice(-4) : 'NOT SET'}`);
console.log(`   SSL: ${JSON.stringify(config.ssl)}`);
console.log('');

async function testConnection() {
  const pool = new Pool(config);

  try {
    console.log('🔄 Tentative de connexion...');

    // Test avec timeout personnalisé
    const client = await Promise.race([
      pool.connect(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout après 30 secondes')), 30000)
      )
    ]);

    console.log('✅ Connexion réussie !');

    // Test simple query
    const result = await client.query('SELECT NOW() as current_time, current_database() as db');
    console.log('📊 Test query:', result.rows[0]);

    // Lister les tables
    const tablesQuery = `
      SELECT table_name, table_type
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;

    const tablesResult = await client.query(tablesQuery);
    console.log(`\n📋 Tables trouvées (${tablesResult.rows.length}):`);
    tablesResult.rows.forEach((table, index) => {
      console.log(`   ${index + 1}. ${table.table_name} (${table.table_type})`);
    });

    client.release();

  } catch (error) {
    console.error('\n❌ ERREUR DE CONNEXION:');
    console.error(`   Type: ${error.constructor.name}`);
    console.error(`   Message: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);

    if (error.code === 'ETIMEDOUT') {
      console.log('\n💡 SUGGESTIONS TIMEOUT:');
      console.log('   - Vérifiez votre connexion internet');
      console.log('   - Vérifiez les règles de firewall DigitalOcean');
      console.log('   - Vérifiez que votre IP est dans les "Trusted Sources"');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 SUGGESTIONS CONNEXION REFUSÉE:');
      console.log('   - Le serveur PostgreSQL n\'est peut-être pas en marche');
      console.log('   - Port 25060 bloqué par un firewall');
    } else if (error.message.includes('password') || error.message.includes('authentication')) {
      console.log('\n💡 SUGGESTIONS AUTHENTIFICATION:');
      console.log('   - Vérifiez le mot de passe dans .env');
      console.log('   - Vérifiez que l\'utilisateur doadmin existe');
    }

    process.exit(1);
  } finally {
    await pool.end();
  }
}

testConnection();