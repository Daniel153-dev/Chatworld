const { Pool } = require('pg');
require('dotenv').config();

// Création du pool de connexions
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'postgres',   // ← ta base est "postgres" d’après DBeaver
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000, // un peu plus long que 2000ms
});

// Vérifie la connexion
pool.connect()
  .then(() => console.log('✅ Connecté à PostgreSQL'))
  .catch(err => console.error('❌ Erreur de connexion PostgreSQL:', err));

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
