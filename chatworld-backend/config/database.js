const { Pool } = require('pg');
require('dotenv').config();

<<<<<<< HEAD
// Création du pool de connexions pour DigitalOcean
const pool = new Pool({
  host: process.env.DB_HOST || 'chatworld-do-user-27051606-0.k.db.ondigitalocean.com',
  port: process.env.DB_PORT || 25060,
  database: process.env.DB_NAME || 'defaultdb',
  user: process.env.DB_USER || 'doadmin',
  password: process.env.DB_PASSWORD || 'AVNS_cu3LdokVP2Do3_p3fUR',
  ssl: process.env.DB_SSL ? {
    rejectUnauthorized: false,
    require: true
  } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 60000,
  query_timeout: 60000,
  statement_timeout: 60000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 0,
=======
// Détection de l'environnement
const isProduction = process.env.DB_HOST && process.env.DB_HOST.includes('ondigitalocean.com');
const isLocal = !isProduction;

console.log(`🔧 Configuration DB: ${isProduction ? 'PRODUCTION (DigitalOcean)' : 'LOCAL (postgres)'}`);

// Configuration adaptée selon l'environnement
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'postgres',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: isProduction ? {
    rejectUnauthorized: false
  } : false,
  max: isProduction ? 10 : 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: isProduction ? 30000 : 10000,
  query_timeout: isProduction ? 30000 : 10000,
  statement_timeout: isProduction ? 30000 : 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: isProduction ? 1000 : 0,
};

// Log de la configuration (sans le mot de passe)
console.log('📋 Paramètres DB:', {
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  user: dbConfig.user,
  ssl: !!dbConfig.ssl,
  environment: isProduction ? 'production' : 'local'
>>>>>>> 2df0563 (Mise à jour: Finalisation de la migration DB et ajustements)
});

// Création du pool de connexions
const pool = new Pool(dbConfig);

// Vérifie la connexion
pool.connect()
  .then(() => console.log('✅ Connecté à PostgreSQL DigitalOcean'))
  .catch(err => console.error('❌ Erreur de connexion PostgreSQL DigitalOcean:', err));

// Gestion des erreurs globales
pool.on('error', (err) => {
  console.error('❌ Erreur inattendue sur le pool PostgreSQL:', err);
  process.exit(-1);
});

// Fonction générique pour exécuter une requête
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('📌 Requête exécutée:', { text, duration: `${duration}ms`, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('❌ Erreur lors de la requête SQL:', error);
    throw error;
  }
};

// Récupération d’un client pour usage manuel
const getClient = async () => {
  return await pool.connect();
};

// Gestion d’une transaction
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
