#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config();

// Fonction pour obtenir la configuration selon l'environnement
function getDbConfig() {
  const currentEnv = process.env.CURRENT_ENV || process.env.NODE_ENV || 'development';

  let config = {};

  switch(currentEnv) {
    case 'local':
      config = {
        host: process.env.LOCAL_DB_HOST,
        port: parseInt(process.env.LOCAL_DB_PORT),
        database: process.env.LOCAL_DB_NAME,
        user: process.env.LOCAL_DB_USER,
        password: process.env.LOCAL_DB_PASSWORD,
        ssl: false,
        env_name: 'LOCAL',
        env_emoji: '🏠'
      };
      break;

    case 'development':
    case 'dev':
      config = {
        host: process.env.DEV_DB_HOST,
        port: parseInt(process.env.DEV_DB_PORT),
        database: process.env.DEV_DB_NAME,
        user: process.env.DEV_DB_USER,
        password: process.env.DEV_DB_PASSWORD,
        ssl: { rejectUnauthorized: false },
        env_name: 'DÉVELOPPEMENT',
        env_emoji: '🏗️'
      };
      break;

    case 'production':
    case 'prod':
      config = {
        host: process.env.PROD_DB_HOST,
        port: parseInt(process.env.PROD_DB_PORT),
        database: process.env.PROD_DB_NAME,
        user: process.env.PROD_DB_USER,
        password: process.env.PROD_DB_PASSWORD,
        ssl: { rejectUnauthorized: false },
        env_name: 'PRODUCTION',
        env_emoji: '🚀'
      };
      break;

    default:
      throw new Error(`Environnement non supporté: ${currentEnv}`);
  }

  return { ...config, currentEnv };
}

async function listTables() {
  const dbConfig = getDbConfig();

  console.log(`${dbConfig.env_emoji} LISTE DES TABLES - ${dbConfig.env_name}`);
  console.log(`📊 Base: ${dbConfig.database}`);
  console.log(`🌐 Serveur: ${dbConfig.host}:${dbConfig.port}`);
  console.log(`👤 Utilisateur: ${dbConfig.user}`);
  console.log();

  // Configuration du pool
  const poolConfig = {
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    user: dbConfig.user,
    password: dbConfig.password,
    ssl: dbConfig.ssl,
    max: 5,
    connectionTimeoutMillis: 10000
  };

  const pool = new Pool(poolConfig);

  try {
    console.log('🔄 Connexion à la base de données...');

    // Test de connexion
    const client = await pool.connect();
    console.log('✅ Connexion réussie !');
    client.release();

    // Lister toutes les tables
    const tablesQuery = `
      SELECT
        table_name,
        table_type,
        is_insertable_into
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `;

    const tablesResult = await pool.query(tablesQuery);

    if (tablesResult.rows.length === 0) {
      console.log('📋 Aucune table trouvée dans le schéma public');
    } else {
      console.log(`\n📋 TABLES TROUVÉES (${tablesResult.rows.length}):\n`);

      tablesResult.rows.forEach((table, index) => {
        const icon = table.table_type === 'BASE TABLE' ? '📊' : '👁️';
        console.log(`${icon} ${(index + 1).toString().padStart(2)}) ${table.table_name}`);
      });
    }

    // Compter les enregistrements dans chaque table
    console.log(`\n📈 NOMBRE D'ENREGISTREMENTS:\n`);

    for (const table of tablesResult.rows) {
      if (table.table_type === 'BASE TABLE') {
        try {
          const countQuery = `SELECT COUNT(*) as count FROM "${table.table_name}"`;
          const countResult = await pool.query(countQuery);
          const count = parseInt(countResult.rows[0].count);

          console.log(`📊 ${table.table_name.padEnd(25)} → ${count.toLocaleString()} enregistrement${count > 1 ? 's' : ''}`);
        } catch (error) {
          console.log(`❌ ${table.table_name.padEnd(25)} → Erreur: ${error.message}`);
        }
      }
    }

    // Informations sur la base
    const dbInfoQuery = `
      SELECT
        version() as version,
        current_database() as database,
        current_user as user,
        inet_server_addr() as server_ip,
        inet_server_port() as server_port
    `;

    const dbInfoResult = await pool.query(dbInfoQuery);
    const dbInfo = dbInfoResult.rows[0];

    console.log(`\n🔍 INFORMATIONS BASE DE DONNÉES:`);
    console.log(`├─ Version PostgreSQL: ${dbInfo.version.split(' ')[1]}`);
    console.log(`├─ Base actuelle: ${dbInfo.database}`);
    console.log(`├─ Utilisateur: ${dbInfo.user}`);
    console.log(`├─ IP serveur: ${dbInfo.server_ip || 'localhost'}`);
    console.log(`└─ Port serveur: ${dbInfo.server_port || dbConfig.port}`);

  } catch (error) {
    console.error(`\n❌ ERREUR DE CONNEXION:`);
    console.error(`├─ Message: ${error.message}`);
    console.error(`├─ Code: ${error.code || 'N/A'}`);
    console.error(`└─ Host: ${dbConfig.host}:${dbConfig.port}`);

    if (error.code === 'ENOTFOUND') {
      console.log('\n💡 SUGGESTIONS:');
      console.log('- Vérifiez votre connexion internet');
      console.log('- Vérifiez l\'adresse du serveur DigitalOcean');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 SUGGESTIONS:');
      console.log('- Vérifiez que votre IP est dans les trusted sources DigitalOcean');
      console.log('- Vérifiez que le port 25060 est ouvert');
    } else if (error.message.includes('password')) {
      console.log('\n💡 SUGGESTIONS:');
      console.log('- Vérifiez le mot de passe dans les variables d\'environnement');
      console.log('- Vérifiez que l\'utilisateur doadmin existe');
    }

    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Interface de ligne de commande
const command = process.argv[2];

if (command === 'help' || command === '--help') {
  console.log('🗄️  LISTE DES TABLES CHATWORLD\n');
  console.log('Usage:');
  console.log('  node list-tables.js              # Tables de l\'environnement actuel');
  console.log('  node list-tables.js help         # Afficher cette aide');
  console.log('\nEnvironnements disponibles:');
  console.log('  - local: PostgreSQL local (pgAdmin)');
  console.log('  - development: chatworld_dev (DigitalOcean)');
  console.log('  - production: defaultdb (DigitalOcean)');
  console.log('\nPour changer d\'environnement:');
  console.log('  npm run db:local      # → local');
  console.log('  npm run db:dev        # → development');
  console.log('  npm run db:production # → production');
} else {
  listTables().catch(console.error);
}