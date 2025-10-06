const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
  console.log('🚀 Démarrage de la migration de la base de données...');

  try {
    // Test de connexion
    console.log('📡 Test de la connexion à la base de données...');
    const versionResult = await db.query('SELECT version() as version;');
    console.log('✅ Connexion réussie!');
    console.log('📊 Version PostgreSQL:', versionResult.rows[0].version);

    // Vérifier si des tables existent déjà
    const tablesResult = await db.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE';
    `);

    if (tablesResult.rows.length > 0) {
      console.log('⚠️ La base de données contient déjà des tables:');
      tablesResult.rows.forEach(row => console.log(`   - ${row.table_name}`));
      console.log('');
    } else {
      console.log('✨ Base de données vide, prête pour la migration');
    }

    // Exécuter le schéma complet
    console.log('📄 Lecture du schéma de base de données...');
    const schemaPath = path.join(__dirname, '..', 'complete_database_schema.sql');

    if (!fs.existsSync(schemaPath)) {
      console.error('❌ Fichier de schéma non trouvé:', schemaPath);
      return;
    }

    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    console.log('✅ Schéma lu avec succès');

    // Diviser le schéma en commandes individuelles (éviter les problèmes avec les transactions)
    const statements = schemaSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && !stmt.startsWith('--') && !stmt.includes('avoir tous les utilisateurs'));

    console.log(`📝 Exécution de ${statements.length} commandes SQL...`);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (!statement) continue;

      try {
        await db.query(statement + ';');
        successCount++;
        if (statement.includes('CREATE TABLE')) {
          const tableName = statement.match(/CREATE TABLE[^\\s]+\\s+([^\\s(]+)/i);
          if (tableName) {
            console.log(`✅ Table créée: ${tableName[1]}`);
          }
        }
      } catch (error) {
        // Ignorer les erreurs "already exists"
        if (error.message.includes('already exists') || error.message.includes('does not exist')) {
          console.log(`⚠️ Ignoré (déjà existant): ${statement.substring(0, 50)}...`);
          successCount++;
        } else {
          console.error(`❌ Erreur avec: ${statement.substring(0, 50)}...`);
          console.error(`   ${error.message}`);
          errorCount++;
        }
      }
    }

    console.log('\\n📊 Résumé de la migration:');
    console.log(`✅ Commandes réussies: ${successCount}`);
    console.log(`❌ Commandes échouées: ${errorCount}`);

    // Vérifier les tables créées
    const finalTablesResult = await db.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    console.log('\\n📋 Tables dans la base de données:');
    finalTablesResult.rows.forEach(row => console.log(`   ✓ ${row.table_name}`));

    console.log('\\n🎉 Migration de base terminée!');

  } catch (error) {
    console.error('❌ Erreur de migration:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    // Fermer la connexion
    await db.end();
    process.exit(0);
  }
}

// Exécuter la migration
runMigration();