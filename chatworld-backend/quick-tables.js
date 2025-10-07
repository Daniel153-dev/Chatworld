#!/usr/bin/env node

const { Client } = require('pg');
require('dotenv').config();

async function showTables() {
  const currentEnv = process.env.CURRENT_ENV || 'production';

  let config;
  if (currentEnv === 'production') {
    config = {
      connectionString: `postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require`
    };
  } else {
    config = {
      connectionString: `postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/chatworld_dev?sslmode=require`
    };
  }

  const client = new Client(config);

  try {
    console.log(`🚀 CONNEXION À LA BASE ${currentEnv.toUpperCase()}`);
    console.log('=====================================');

    await client.connect();
    console.log('✅ Connexion réussie !');

    // Lister les tables
    const tablesQuery = `
      SELECT table_name, table_type
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;

    const tablesResult = await client.query(tablesQuery);

    if (tablesResult.rows.length === 0) {
      console.log('📋 Aucune table trouvée');
    } else {
      console.log(`\n📋 TABLES TROUVÉES (${tablesResult.rows.length}):\n`);

      tablesResult.rows.forEach((table, index) => {
        const icon = table.table_type === 'BASE TABLE' ? '📊' : '👁️';
        console.log(`${icon} ${(index + 1).toString().padStart(2)}) ${table.table_name}`);
      });

      // Compter les enregistrements
      console.log(`\n📈 NOMBRE D'ENREGISTREMENTS:\n`);

      for (const table of tablesResult.rows) {
        if (table.table_type === 'BASE TABLE') {
          try {
            const countQuery = `SELECT COUNT(*) as count FROM "${table.table_name}"`;
            const countResult = await client.query(countQuery);
            const count = parseInt(countResult.rows[0].count);

            console.log(`📊 ${table.table_name.padEnd(25)} → ${count.toLocaleString()} enregistrement${count > 1 ? 's' : ''}`);
          } catch (error) {
            console.log(`❌ ${table.table_name.padEnd(25)} → Erreur: ${error.message}`);
          }
        }
      }
    }

  } catch (error) {
    console.error(`❌ Erreur: ${error.message}`);
    process.exit(1);
  } finally {
    await client.end();
  }
}

showTables();