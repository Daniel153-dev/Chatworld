const { Pool } = require('pg');

const db = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'chatworld_db',
  password: 'yourpassword',
  port: 5432,
});

async function testPhotos() {
  try {
    console.log('🔍 Test des duplications de photos...\n');
    
    // Compter le nombre total de photos
    const totalResult = await db.query('SELECT COUNT(*) as total FROM photos');
    console.log(`📊 Total photos en base: ${totalResult.rows[0].total}`);
    
    // Chercher les photos avec plusieurs URLs (carrousels)
    const carouselResult = await db.query(`
      SELECT id, utilisateur_id, url, urls, date_creation, description 
      FROM photos 
      WHERE urls IS NOT NULL AND array_length(urls, 1) > 1
      ORDER BY date_creation DESC 
      LIMIT 10
    `);
    
    console.log(`\n📸 Photos carrousel récentes (${carouselResult.rows.length}):`)
    carouselResult.rows.forEach((photo, index) => {
      console.log(`${index + 1}. ID: ${photo.id}`);
      console.log(`   Utilisateur: ${photo.utilisateur_id}`);
      console.log(`   URL principale: ${photo.url}`);
      console.log(`   URLs carrousel: [${photo.urls.length} photos]`);
      console.log(`   Description: ${photo.description || 'Aucune'}`);
      console.log(`   Date: ${photo.date_creation}`);
      console.log('');
    });
    
    // Chercher les doublons potentiels (même URL)
    const duplicateResult = await db.query(`
      SELECT url, COUNT(*) as count 
      FROM photos 
      GROUP BY url 
      HAVING COUNT(*) > 1
      ORDER BY count DESC
    `);
    
    if (duplicateResult.rows.length > 0) {
      console.log(`\n⚠️  URLs dupliquées détectées (${duplicateResult.rows.length}):`);
      duplicateResult.rows.forEach((dup, index) => {
        console.log(`${index + 1}. URL: ${dup.url} (${dup.count} fois)`);
      });
    } else {
      console.log('\n✅ Aucune duplication d\'URL détectée!');
    }
    
    // Photos les plus récentes d'un utilisateur spécifique
    const recentResult = await db.query(`
      SELECT p.*, u.prenom, u.nom 
      FROM photos p 
      JOIN utilisateurs u ON p.utilisateur_id = u.id 
      ORDER BY p.date_creation DESC 
      LIMIT 5
    `);
    
    console.log(`\n📸 5 dernières photos uploadées:`);
    recentResult.rows.forEach((photo, index) => {
      console.log(`${index + 1}. ${photo.prenom} ${photo.nom} - ${photo.urls ? photo.urls.length + ' photos' : '1 photo'}`);
      console.log(`   Date: ${photo.date_creation}`);
      console.log(`   ID: ${photo.id}`);
    });
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  } finally {
    await db.end();
  }
}

testPhotos();