const db = require('./config/database');
const { isValidUUID, checkUserBlocked } = require('./utils/helpers');

// Fonction de test pour diagnostiquer le problème d'intérêt
async function testInterestFlow(productId, userId) {
  console.log('🔍 [DEBUG] Test du flux d\'intérêt...');
  console.log('ProductId:', productId);
  console.log('UserId:', userId);
  
  try {
    // 1. Vérifier la validité de l'UUID du produit
    console.log('1. Validation UUID produit...');
    const isValidProductId = isValidUUID(productId);
    console.log('   UUID produit valide:', isValidProductId);
    
    if (!isValidProductId) {
      console.log('❌ ERREUR: UUID produit invalide');
      return;
    }
    
    // 2. Vérifier l'existence du produit
    console.log('2. Vérification existence produit...');
    const productResult = await db.query(
      'SELECT user_id FROM products WHERE id = $1',
      [productId]
    );
    console.log('   Résultat produit:', productResult.rows);
    
    if (productResult.rows.length === 0) {
      console.log('❌ ERREUR: Produit non trouvé');
      return;
    }
    
    const productOwnerId = productResult.rows[0].user_id;
    console.log('   Propriétaire du produit:', productOwnerId);
    
    // 3. Vérifier si c'est son propre produit
    console.log('3. Vérification propriétaire...');
    if (productOwnerId === userId) {
      console.log('❌ ERREUR: Utilisateur essaie d\'être intéressé par son propre produit');
      return;
    }
    
    // 4. Vérifier les blocages
    console.log('4. Vérification blocages...');
    try {
      const isBlocked = await checkUserBlocked(db, userId, productOwnerId);
      console.log('   Utilisateurs bloqués:', isBlocked);
      
      if (isBlocked) {
        console.log('❌ ERREUR: Utilisateurs bloqués');
        return;
      }
    } catch (blockError) {
      console.error('❌ ERREUR dans checkUserBlocked:', blockError);
      return;
    }
    
    // 5. Vérifier intérêt existant
    console.log('5. Vérification intérêt existant...');
    const existingInterest = await db.query(
      'SELECT id FROM produit_interet WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );
    console.log('   Intérêt existant:', existingInterest.rows);
    
    if (existingInterest.rows.length > 0) {
      console.log('ℹ️ INFO: Intérêt déjà exprimé, suppression...');
      await db.query(
        'DELETE FROM produit_interet WHERE user_id = $1 AND product_id = $2',
        [userId, productId]
      );
      console.log('✅ Intérêt retiré avec succès');
    } else {
      console.log('ℹ️ INFO: Nouvel intérêt, insertion...');
      await db.query(
        'INSERT INTO produit_interet (user_id, product_id) VALUES ($1, $2)',
        [userId, productId]
      );
      
      // Créer la notification
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'product_interest', 'S\'intéresse à votre produit', $3)`,
        [productOwnerId, userId, productId]
      );
      
      console.log('✅ Intérêt ajouté avec succès + notification créée');
    }
    
  } catch (error) {
    console.error('❌ ERREUR GÉNÉRALE:', error);
  }
}

// Prendre les arguments en ligne de commande
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: node debug_interest.js <productId> <userId>');
  process.exit(1);
}

const [productId, userId] = args;
testInterestFlow(productId, userId);