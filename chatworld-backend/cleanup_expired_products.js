const db = require('./config/database');

/**
 * Script de maintenance - Nettoyage automatique des produits expirés
 * Supprime les produits de plus de 30 jours de la base de données
 */

async function cleanupExpiredProducts() {
  try {
    console.log('🧹 [MAINTENANCE] Début du nettoyage des produits expirés...');
    
    // 1. Identifier les produits expirés
    const expiredProducts = await db.query(
      `SELECT id, nom, created_at, user_id 
       FROM products 
       WHERE created_at <= NOW() - INTERVAL '30 days'`
    );
    
    console.log(`📊 [MAINTENANCE] Produits expirés trouvés: ${expiredProducts.rows.length}`);
    
    if (expiredProducts.rows.length === 0) {
      console.log('✅ [MAINTENANCE] Aucun produit expiré à supprimer');
      return;
    }
    
    // Afficher les produits qui seront supprimés
    expiredProducts.rows.forEach(product => {
      console.log(`   - ${product.nom} (créé le: ${product.created_at.toLocaleDateString()})`);
    });
    
    // 2. Supprimer les intérêts liés aux produits expirés
    const deleteInterests = await db.query(
      `DELETE FROM produit_interet 
       WHERE product_id IN (
         SELECT id FROM products 
         WHERE created_at <= NOW() - INTERVAL '30 days'
       )`
    );
    console.log(`🗑️ [MAINTENANCE] Intérêts supprimés: ${deleteInterests.rowCount}`);
    
    // 3. Supprimer les notifications liées aux produits expirés
    const deleteNotifications = await db.query(
      `DELETE FROM notifications 
       WHERE type = 'product_interest' 
       AND related_entity_id IN (
         SELECT id FROM products 
         WHERE created_at <= NOW() - INTERVAL '30 days'
       )`
    );
    console.log(`🔔 [MAINTENANCE] Notifications supprimées: ${deleteNotifications.rowCount}`);
    
    // 4. Supprimer les produits expirés
    const deleteProducts = await db.query(
      `DELETE FROM products 
       WHERE created_at <= NOW() - INTERVAL '30 days'`
    );
    console.log(`📦 [MAINTENANCE] Produits supprimés: ${deleteProducts.rowCount}`);
    
    console.log('✅ [MAINTENANCE] Nettoyage terminé avec succès !');
    
  } catch (error) {
    console.error('❌ [MAINTENANCE] Erreur lors du nettoyage:', error);
  }
}

// Fonction pour programmer le nettoyage automatique quotidien
function scheduleAutomaticCleanup() {
  console.log('⏰ [SCHEDULER] Programmation du nettoyage automatique quotidien...');
  
  // Exécuter le nettoyage tous les jours à 2h du matin
  const scheduleTime = 2 * 60 * 60 * 1000; // 2 heures en millisecondes
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(2, 0, 0, 0); // 2h00 du matin
  
  const timeUntilTomorrow = tomorrow.getTime() - now.getTime();
  
  // Premier nettoyage programmé pour demain à 2h
  setTimeout(() => {
    cleanupExpiredProducts();
    
    // Puis répéter toutes les 24h
    setInterval(cleanupExpiredProducts, 24 * 60 * 60 * 1000);
  }, timeUntilTomorrow);
  
  console.log(`⏰ [SCHEDULER] Prochain nettoyage programmé pour: ${tomorrow.toLocaleString()}`);
}

// Si le script est exécuté directement
if (require.main === module) {
  console.log('🚀 [MAINTENANCE] Exécution manuelle du nettoyage...');
  cleanupExpiredProducts()
    .then(() => {
      console.log('✅ [MAINTENANCE] Script terminé');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ [MAINTENANCE] Erreur script:', error);
      process.exit(1);
    });
}

module.exports = {
  cleanupExpiredProducts,
  scheduleAutomaticCleanup
};