const db = require('./config/database');

async function finalAnalysisMyInterests() {
  try {
    console.log('🎯 ANALYSE FINALE - Endpoint my-interests et Structure OffreInteresse');
    console.log('================================================================\n');

    // 1. Structure de la table interets_collaboration
    console.log('1️⃣ STRUCTURE TABLE interets_collaboration:');
    const tableStructure = await db.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'interets_collaboration'
      ORDER BY ordinal_position;
    `);

    tableStructure.rows.forEach(row => {
      console.log(`   ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });

    // 2. Structure de la table offres_collaboration
    console.log('\n2️⃣ STRUCTURE TABLE offres_collaboration:');
    const offreStructure = await db.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'offres_collaboration'
      ORDER BY ordinal_position;
    `);

    offreStructure.rows.forEach(row => {
      console.log(`   ${row.column_name}: ${row.data_type} (nullable: ${row.is_nullable})`);
    });

    // 3. Test de la requête my-interests avec données réelles
    console.log('\n3️⃣ TEST REQUÊTE MY-INTERESTS:');
    const testUser = await db.query(`
      SELECT utilisateur_id FROM interets_collaboration LIMIT 1
    `);

    if (testUser.rows.length > 0) {
      const userId = testUser.rows[0].utilisateur_id;
      console.log(`   Testing avec user ID: ${userId}`);

      const myInterestsResult = await db.query(`
        SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
               u.badge_verified, u.is_pro, u.categorie_pro,
               ic.date_interet, ic.message_interet,
               (SELECT COUNT(*) FROM interets_collaboration WHERE offre_id = oc.id) as interest_count
        FROM interets_collaboration ic
        JOIN offres_collaboration oc ON ic.offre_id = oc.id
        JOIN utilisateurs u ON oc.utilisateur_id = u.id
        WHERE ic.utilisateur_id = $1
        AND u.id NOT IN (
          SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
          UNION
          SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
        )
        ORDER BY ic.date_interet DESC
        LIMIT 20 OFFSET 0
      `, [userId]);

      console.log(`   ✅ Requête réussie: ${myInterestsResult.rows.length} résultats`);

      if (myInterestsResult.rows.length > 0) {
        const sample = myInterestsResult.rows[0];

        // 4. Vérification conformité avec interface OffreInteresse
        console.log('\n4️⃣ CONFORMITÉ INTERFACE OffreInteresse:');

        const requiredFields = {
          'id': 'string',
          'titre': 'string',
          'description': 'string',
          'image_url': 'string | null',
          'date_creation': 'string',
          'utilisateur_id': 'string',
          'date_interet': 'string',
          'message_interet': 'string (optional)',
          'interest_count': 'string',
          'nom': 'string (optional)',
          'prenom': 'string (optional)',
          'username': 'string | null (optional)',
          'user_photo': 'string | null (optional)',
          'badge_verified': 'boolean (optional)'
        };

        console.log('   Champs attendus vs trouvés:');
        Object.keys(requiredFields).forEach(field => {
          const exists = field in sample;
          const value = sample[field];
          const actualType = Array.isArray(value) ? 'array' : (value === null ? 'null' : typeof value);
          console.log(`   ${exists ? '✅' : '❌'} ${field}: ${requiredFields[field]} → ${exists ? actualType : 'MANQUANT'}`);
        });

        // 5. Problèmes détectés
        console.log('\n5️⃣ PROBLÈMES DÉTECTÉS:');

        const problems = [];

        // Vérification des types de données critiques
        if (typeof sample.interest_count === 'string') {
          problems.push('⚠️ interest_count est string au lieu de number');
        }

        if (sample.date_interet && typeof sample.date_interet === 'object') {
          problems.push('⚠️ date_interet est object au lieu de string ISO');
        }

        if (sample.date_creation && typeof sample.date_creation === 'object') {
          problems.push('⚠️ date_creation est object au lieu de string ISO');
        }

        // 6. Format des réponses pour le frontend
        console.log('\n6️⃣ FORMAT RÉPONSE POUR FRONTEND:');
        console.log('   Structure attendue par EcranInteressesOffre.tsx:');
        console.log('   {');
        console.log('     success: boolean,');
        console.log('     data: OffreInteresse[],');
        console.log('     totalPages?: number,');
        console.log('     currentPage?: number,');
        console.log('     totalItems?: number');
        console.log('   }');

        if (problems.length > 0) {
          console.log('\n❌ PROBLÈMES TROUVÉS:');
          problems.forEach(problem => console.log(`   ${problem}`));
        } else {
          console.log('\n✅ AUCUN PROBLÈME CRITIQUE DÉTECTÉ');
        }

        // 7. Recommandations
        console.log('\n7️⃣ RECOMMANDATIONS:');
        console.log('   1. Restaurer le middleware protect sur /my-interests');
        console.log('   2. Convertir interest_count en nombre dans la réponse');
        console.log('   3. Convertir les dates en format ISO string');
        console.log('   4. Ajouter une gestion d\'erreur plus robuste');
      }
    } else {
      console.log('   ⚠️ Aucune donnée de test disponible');
    }

    console.log('\n================================================================');
    console.log('✅ ANALYSE TERMINÉE');

  } catch (error) {
    console.error('❌ Erreur lors de l\'analyse:', error);
  } finally {
    await db.end();
  }
}

finalAnalysisMyInterests();