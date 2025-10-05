const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Route temporaire pour tester les followers
router.get('/followers', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT f.*, 
                   u1.username as follower_name, u1.prenom as follower_prenom, u1.nom as follower_nom,
                   u2.username as following_name, u2.prenom as following_prenom, u2.nom as following_nom
            FROM followers f 
            LEFT JOIN utilisateurs u1 ON f.follower_id = u1.id 
            LEFT JOIN utilisateurs u2 ON f.following_id = u2.id
            ORDER BY f.date_creation DESC
        `);
        
        console.log('🔍 [TEST] Données followers trouvées:', result.rows);
        
        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('❌ [TEST] Erreur:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Route temporaire pour tester les vidéos d'un utilisateur spécifique
router.get('/videos/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const result = await db.query(`
            SELECT v.*, u.username, u.prenom, u.nom
            FROM videos v
            LEFT JOIN utilisateurs u ON v.utilisateur_id = u.id
            WHERE v.utilisateur_id = $1
            ORDER BY v.date_creation DESC
        `, [userId]);
        
        console.log(`🎥 [TEST] Vidéos pour user ${userId}:`, result.rows.length);
        
        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('❌ [TEST] Erreur:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Route temporaire pour tester les photos d'un utilisateur spécifique
router.get('/photos/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const result = await db.query(`
            SELECT p.*, u.username, u.prenom, u.nom
            FROM photos p
            LEFT JOIN utilisateurs u ON p.utilisateur_id = u.id
            WHERE p.utilisateur_id = $1
            ORDER BY p.date_creation DESC
        `, [userId]);
        
        console.log(`📸 [TEST] Photos pour user ${userId}:`, result.rows.length);
        
        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });
    } catch (error) {
        console.error('❌ [TEST] Erreur:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;