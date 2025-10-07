const { Pool } = require('pg');
const PsqlWrapper = require('../psql-wrapper');
require('dotenv').config();

// Détection de l'environnement basé sur CURRENT_ENV
const currentEnv = process.env.CURRENT_ENV || process.env.NODE_ENV || 'production';

// Sélection des variables d'environnement selon l'environnement actuel
function getDbConfig() {
  let config = {};

  switch(currentEnv) {
    case 'local':
    case 'development': // Support aussi 'development'
      config = {
        host: process.env.DB_HOST || process.env.LOCAL_DB_HOST,
        port: parseInt(process.env.DB_PORT || process.env.LOCAL_DB_PORT),
        database: process.env.DB_NAME || process.env.LOCAL_DB_NAME,
        user: process.env.DB_USER || process.env.LOCAL_DB_USER,
        password: process.env.DB_PASSWORD || process.env.LOCAL_DB_PASSWORD,
        ssl: (process.env.DB_SSL || process.env.LOCAL_DB_SSL) === 'require' ? { rejectUnauthorized: false } : false,
        env_name: 'LOCAL',
        env_emoji: '🏠',
        db_description: 'chatworld (PostgreSQL local)'
      };
      break;

    case 'production':
    case 'prod':
      config = {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: process.env.DB_SSL === 'require' ? { rejectUnauthorized: false } : false,
        env_name: 'PRODUCTION',
        env_emoji: '🚀',
        db_description: 'AWS RDS PostgreSQL (eu-north-1)'
      };
      break;

    default:
      throw new Error(`Environnement non supporté: ${currentEnv}. Utilisez 'local', 'development' ou 'production'`);
  }

  return config;
}

const dbConfig = getDbConfig();

// Configuration étendue pour DigitalOcean
const finalDbConfig = {
  ...dbConfig,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  query_timeout: 30000,
  statement_timeout: 30000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 1000,
};

console.log(`${dbConfig.env_emoji} ENVIRONNEMENT: ${dbConfig.env_name}`);
console.log(`📊 Base de données: ${dbConfig.db_description}`);

// Log de la configuration (sans le mot de passe)
if (finalDbConfig.connectionString) {
  console.log('📋 Paramètres DB:', {
    connectionString: finalDbConfig.connectionString.replace(/:[^:@]+@/, ':***@'),
    environment: currentEnv
  });
} else {
  console.log('📋 Paramètres DB:', {
    host: finalDbConfig.host,
    port: finalDbConfig.port,
    database: finalDbConfig.database,
    user: finalDbConfig.user,
    ssl: !!finalDbConfig.ssl,
    environment: currentEnv
  });
}

// Création du pool de connexions avec pg Pool (AWS RDS supporte bien pg)
const pool = new Pool(finalDbConfig);

// Test de connexion
pool.connect()
  .then(() => console.log(`✅ Connecté à ${dbConfig.db_description}`))
  .catch(err => console.error(`❌ Erreur de connexion ${dbConfig.db_description}:`, err));

// Gestion des erreurs globales
if (pool.on) {
  pool.on('error', (err) => {
    console.error('❌ Erreur inattendue sur le pool PostgreSQL:', err);
    // Ne pas appeler process.exit ici si l'application doit continuer à tourner sans DB
    // process.exit(-1);
  });
}

// Fonction de requête simplifiée (pg Pool pour tous)
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('📌 Requête exécutée:', { text: text.substring(0, 100), duration: `${duration}ms`, rows: res.rows?.length || res.rowCount });
    return res;
  } catch (error) {
    console.error('❌ Erreur lors de la requête SQL:', error);
    throw error;
  }
};

const getClient = async () => {
  return await pool.connect();
};

const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  query,
  getClient,
  transaction,
  pool,
  end: () => pool.end(),
};