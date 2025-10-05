const db = require('./config/database');

/**
 * Script de test pour vérifier le filtrage des produits par âge
 */

async function testProductAgeFiltering() {
  try {
    console.log('🧪 [TEST] Vérification du filtrage des produits par âge...');
    
    // 1. Récupérer tous les produits avec leurs âges
    const allProducts = await db.query(
      `SELECT id, nom, created_at, 
              EXTRACT(DAY FROM (NOW() - created_at)) as age_days
       FROM products 
       ORDER BY created_at DESC`
    );
    
    console.log('\n📊 [TEST] Tous les produits dans la base:');
    allProducts.rows.forEach(product => {
      const ageText = product.age_days < 1 ? 'moins d\'1 jour' : `${Math.floor(product.age_days)} jour(s)`;
      const status = product.age_days <= 30 ? '✅ VISIBLE' : '❌ MASQUÉ';
      console.log(`   - ${product.nom} (âge: ${ageText}) ${status}`);
    });
    
    // 2. Test du filtre API - produits visibles (moins de 30 jours)
    const visibleProducts = await db.query(
      `SELECT id, nom, created_at, 
              EXTRACT(DAY FROM (NOW() - created_at)) as age_days
       FROM products 
       WHERE created_at > NOW() - INTERVAL '30 days'
       ORDER BY created_at DESC`
    );
    
    console.log(`\n🔍 [TEST] Produits visibles dans l'API (${visibleProducts.rows.length} produit(s)):`);
    if (visibleProducts.rows.length === 0) {
      console.log('   Aucun produit visible (tous ont plus de 30 jours)');
    } else {
      visibleProducts.rows.forEach(product => {
        const ageText = product.age_days < 1 ? 'moins d\'1 jour' : `${Math.floor(product.age_days)} jour(s)`;
        console.log(`   - ${product.nom} (âge: ${ageText})`);
      });
    }
    
    // 3. Produits masqués (plus de 30 jours)
    const hiddenProducts = await db.query(
      `SELECT id, nom, created_at, 
              EXTRACT(DAY FROM (NOW() - created_at)) as age_days
       FROM products 
       WHERE created_at <= NOW() - INTERVAL '30 days'
       ORDER BY created_at DESC`
    );
    
    console.log(`\n🚫 [TEST] Produits masqués (${hiddenProducts.rows.length} produit(s)):`);
    if (hiddenProducts.rows.length === 0) {
      console.log('   Aucun produit masqué (tous ont moins de 30 jours)');
    } else {
      hiddenProducts.rows.forEach(product => {
        const ageText = `${Math.floor(product.age_days)} jour(s)`;
        console.log(`   - ${product.nom} (âge: ${ageText})`);
      });
    }
    
    // 4. Simulation d'un appel API
    console.log(`\n📡 [TEST] Test de l'endpoint API /products...`);
    const apiResult = await db.query(
      `SELECT p.*, u.nom as user_nom, u.prenom as user_prenom,
              u.username, u.photo as user_photo, u.badge_verified, u.pays as user_pays,
              (SELECT COUNT(*) FROM produit_interet WHERE product_id = p.id) as interest_count
       FROM products p
       JOIN utilisateurs u ON p.user_id = u.id
       WHERE 1=1
       AND (p.date_expiration IS NULL OR p.date_expiration > NOW())
       AND p.created_at > NOW() - INTERVAL '30 days'
       ORDER BY p.created_at DESC`
    );
    
    console.log(`   Résultat API: ${apiResult.rows.length} produit(s) retourné(s)`);
    apiResult.rows.forEach(product => {
      console.log(`   - ${product.nom} par ${product.user_prenom} ${product.user_nom}`);
    });
    
    console.log('\n✅ [TEST] Test terminé !');
    
  } catch (error) {
    console.error('❌ [TEST] Erreur:', error);
  }
}

// Exécution du test
testProductAgeFiltering()
  .then(() => {
    console.log('\n🏁 [TEST] Script de test terminé');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ [TEST] Erreur script:', error);
    process.exit(1);
  });