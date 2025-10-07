#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config();

console.log('🔍 Test de connexion DigitalOcean PostgreSQL...');
console.log('Host:', process.env.DB_HOST);
console.log('Port:', process.env.DB_PORT);
console.log('Database:', process.env.DB_NAME);
console.log('User:', process.env.DB_USER);
console.log('SSL:', process.env.DB_SSL);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false,
    require: true
  },
  max: 1,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: 30000
});

async function testConnection() {
  try {
    console.log('⏳ Connexion en cours...');
    const client = await pool.connect();
    console.log('✅ Connexion établie!');

    const result = await client.query('SELECT version(), now();');
    console.log('📊 Version PostgreSQL:', result.rows[0].version);
    console.log('🕐 Heure serveur:', result.rows[0].now);

    // Test de création d'une table simple
    console.log('🧪 Test de création de table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS test_connection (
        id SERIAL PRIMARY KEY,
        test_time TIMESTAMP DEFAULT NOW(),
        message TEXT
      );
    `);

    await client.query(`
      INSERT INTO test_connection (message) VALUES ('Test from Node.js');
    `);

    const testResult = await client.query('SELECT * FROM test_connection ORDER BY test_time DESC LIMIT 1;');
    console.log('📝 Test d\'écriture:', testResult.rows[0]);

    await client.query('DROP TABLE test_connection;');
    console.log('🧹 Table de test supprimée');

    client.release();
    console.log('✅ Test complet réussi!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error('🔍 Détails:', error);
    process.exit(1);
  }
}

testConnection();