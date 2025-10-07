const { Pool } = require('pg');
require('dotenv').config();

console.log('🔍 Test de connexion DigitalOcean - Debug détaillé');
console.log('📋 Variables d\'environnement détectées:');
console.log({
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_NAME: process.env.DB_NAME,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD ? '***masqué***' : 'NON DÉFINI',
  DB_SSL: process.env.DB_SSL,
  NODE_ENV: process.env.NODE_ENV
});

// Configuration SSL explicite pour DigitalOcean
const dbConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false,
    require: true
  },
  connectionTimeoutMillis: 60000,
  idleTimeoutMillis: 30000,
  query_timeout: 60000,
  statement_timeout: 60000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
};

console.log('\n📡 Configuration de connexion:');
console.log({
  ...dbConfig,
  password: '***masqué***'
});

async function testConnection() {
  console.log('\n🔄 Tentative de connexion...');

  const pool = new Pool(dbConfig);

  try {
    console.log('⏳ Connexion en cours...');
    const client = await pool.connect();
    console.log('✅ Connexion réussie !');

    console.log('🔍 Test de requête simple...');
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('✅ Requête réussie:', result.rows[0]);

    client.release();
    await pool.end();

    console.log('\n🎉 Connexion DigitalOcean fonctionnelle !');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Erreur de connexion:', error.message);
    console.error('📋 Détails de l\'erreur:', {
      code: error.code,
      errno: error.errno,
      syscall: error.syscall,
      address: error.address,
      port: error.port
    });

    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Suggestions:');
      console.log('- Vérifiez que l\'adresse IP est autorisée dans les trusted sources de DigitalOcean');
      console.log('- Vérifiez les paramètres de firewall');
      console.log('- Assurez-vous que la base de données est active');
    }

    if (error.code === 'ETIMEDOUT') {
      console.log('\n💡 Suggestions:');
      console.log('- Problème de réseau ou de firewall');
      console.log('- Vérifiez votre connexion internet');
      console.log('- Ajoutez votre IP aux trusted sources DigitalOcean');
    }

    await pool.end();
    process.exit(1);
  }
}

testConnection();