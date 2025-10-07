const { Pool } = require('pg');
const dns = require('dns').promises;
const { promisify } = require('util');
const exec = promisify(require('child_process').exec);
require('dotenv').config();

async function diagnoseConnection() {
  console.log('🔍 DIAGNOSTIC COMPLET DE CONNEXION DIGITALOCEAN\n');

  // 1. Vérification de votre IP publique
  console.log('1️⃣ Vérification de votre IP publique...');
  try {
    const { stdout } = await exec('curl -s https://api.ipify.org');
    const publicIP = stdout.trim();
    console.log(`✅ Votre IP publique: ${publicIP}`);
    console.log(`⚠️  IMPORTANT: Cette IP doit être ajoutée aux "Trusted Sources" dans DigitalOcean\n`);
  } catch (error) {
    console.log('❌ Impossible de récupérer l\'IP publique\n');
  }

  // 2. Test de résolution DNS
  console.log('2️⃣ Test de résolution DNS...');
  try {
    const addresses = await dns.lookup(process.env.DB_HOST);
    console.log(`✅ DNS résolu: ${process.env.DB_HOST} -> ${addresses.address}\n`);
  } catch (error) {
    console.log(`❌ Erreur DNS: ${error.message}\n`);
    return;
  }

  // 3. Test de connectivité réseau (ping)
  console.log('3️⃣ Test de connectivité réseau...');
  try {
    await exec(`ping -c 3 ${process.env.DB_HOST}`);
    console.log('✅ Connectivité réseau OK\n');
  } catch (error) {
    console.log('❌ Problème de connectivité réseau\n');
  }

  // 4. Test de port ouvert
  console.log('4️⃣ Test du port PostgreSQL...');
  try {
    await exec(`timeout 10 bash -c "echo >/dev/tcp/${process.env.DB_HOST}/${process.env.DB_PORT}"`);
    console.log('✅ Port 25060 accessible\n');
  } catch (error) {
    console.log('❌ Port 25060 inaccessible - vérifiez les trusted sources DigitalOcean\n');
  }

  // 5. Test de connexion PostgreSQL avec différentes configurations SSL
  console.log('5️⃣ Test de connexions PostgreSQL...\n');

  const sslConfigs = [
    {
      name: 'SSL Requis (recommandé DigitalOcean)',
      ssl: { rejectUnauthorized: false, require: true }
    },
    {
      name: 'SSL Préféré',
      ssl: { rejectUnauthorized: false }
    },
    {
      name: 'SSL Désactivé (non recommandé)',
      ssl: false
    }
  ];

  for (const config of sslConfigs) {
    console.log(`🔄 Test: ${config.name}...`);

    const dbConfig = {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: config.ssl,
      connectionTimeoutMillis: 10000,
      query_timeout: 5000
    };

    const pool = new Pool(dbConfig);

    try {
      const client = await pool.connect();
      const result = await client.query('SELECT NOW()');
      console.log(`✅ ${config.name}: SUCCÈS !`);
      console.log(`   Temps: ${result.rows[0].now}\n`);
      client.release();
      await pool.end();

      // Si une configuration fonctionne, on s'arrête
      console.log(`🎉 SOLUTION TROUVÉE: Utilisez la configuration "${config.name}"\n`);

      console.log('📝 Configuration recommandée pour database.js:');
      console.log('ssl: ' + JSON.stringify(config.ssl, null, 2));
      return;

    } catch (error) {
      console.log(`❌ ${config.name}: ${error.message}`);
      await pool.end();
    }
  }

  console.log('\n🔧 ÉTAPES DE RÉSOLUTION:');
  console.log('1. Connectez-vous à votre tableau de bord DigitalOcean');
  console.log('2. Allez dans Databases > votre base de données');
  console.log('3. Cliquez sur "Settings" puis "Trusted Sources"');
  console.log('4. Ajoutez votre IP publique aux sources autorisées');
  console.log('5. Attendez quelques minutes que les changements prennent effet');
  console.log('6. Relancez ce script\n');
}

diagnoseConnection().catch(console.error);