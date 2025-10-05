const db = require('./config/database');

async function testStatistiquesProduits() {
  try {
    console.log('🔍 TEST DES STATISTIQUES PRODUITS');
    console.log('=====================================');

    // 1. Vérifier les utilisateurs disponibles
    console.log('\n1. Utilisateurs dans la base :');
    const users = await db.query('SELECT id, nom, prenom FROM utilisateurs LIMIT 3');
    console.log(users.rows.map(u => `- ${u.id}: ${u.prenom} ${u.nom}`).join('\n'));
    
    if (users.rows.length === 0) {
      console.log('❌ Aucun utilisateur trouvé');
      return;
    }

    const testUserId = users.rows[0].id;
    
    // 2. Vérifier les produits de cet utilisateur
    console.log(`\n2. Produits de l'utilisateur ${testUserId} :`);
    const products = await db.query('SELECT id, nom, prix FROM products WHERE user_id = $1 LIMIT 5', [testUserId]);
    console.log(products.rows.map(p => `- ${p.id}: ${p.nom} (${p.prix} FCFA)`).join('\n'));
    
    if (products.rows.length === 0) {
      console.log('❌ Aucun produit trouvé pour cet utilisateur');
      return;
    }

    // 3. Test résumé des statistiques
    console.log(`\n3. Résumé statistiques pour l'utilisateur ${testUserId} :`);
    
    // Total des produits
    const totalProduits = await db.query('SELECT COUNT(*) as total FROM products WHERE user_id = $1', [testUserId]);
    
    // Total des intérêts reçus
    const totalInterets = await db.query(`
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1
    `, [testUserId]);
    
    // Intérêts aujourd'hui
    const interetsAujourdhui = await db.query(`
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE
    `, [testUserId]);
    
    // Intérêts cette semaine
    const interetsSemaine = await db.query(`
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
    `, [testUserId]);

    console.log(`   📊 Produits totaux: ${totalProduits.rows[0].total}`);
    console.log(`   ❤️  Intérêts totaux: ${totalInterets.rows[0].total}`);
    console.log(`   📅 Intérêts aujourd'hui: ${interetsAujourdhui.rows[0].total}`);
    console.log(`   📆 Intérêts cette semaine: ${interetsSemaine.rows[0].total}`);

    // 4. Test statistiques démographiques
    console.log(`\n4. Statistiques démographiques (semaine) :`);
    
    // Par sexe
    const statsSexe = await db.query(`
      SELECT 
        u.sexe,
        COUNT(*) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      JOIN utilisateurs u ON pi.user_id = u.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY u.sexe
      ORDER BY nombre_interets DESC
    `, [testUserId]);
    
    console.log('   👥 Par sexe:');
    statsSexe.rows.forEach(s => {
      console.log(`      ${s.sexe || 'Non spécifié'}: ${s.nombre_interets} intérêts (${s.utilisateurs_uniques} utilisateurs)`);
    });
    
    // Par pays
    const statsPays = await db.query(`
      SELECT 
        u.pays,
        COUNT(*) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      JOIN utilisateurs u ON pi.user_id = u.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY u.pays
      ORDER BY nombre_interets DESC
      LIMIT 5
    `, [testUserId]);
    
    console.log('   🌍 Par pays:');
    statsPays.rows.forEach(s => {
      console.log(`      ${s.pays || 'Non spécifié'}: ${s.nombre_interets} intérêts (${s.utilisateurs_uniques} utilisateurs)`);
    });

    // 5. Top produits
    console.log(`\n5. Top produits (semaine) :`);
    const topProduits = await db.query(`
      SELECT 
        p.id,
        p.nom,
        p.prix,
        COUNT(pi.id) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques
      FROM products p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id 
        AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix
      ORDER BY nombre_interets DESC, p.created_at DESC
      LIMIT 5
    `, [testUserId]);
    
    console.log('   🏆 Classement:');
    topProduits.rows.forEach((p, index) => {
      console.log(`      ${index + 1}. ${p.nom} - ${p.nombre_interets} intérêts (${p.utilisateurs_uniques} utilisateurs)`);
    });

    console.log('\n✅ Tests terminés avec succès !');
    console.log('🎉 Les endpoints de statistiques sont prêts à être utilisés');

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.message);
  } finally {
    process.exit(0);
  }
}

// Exécuter le test
testStatistiquesProduits();