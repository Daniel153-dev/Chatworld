const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const PresenceService = require('../services/presenceService');

// Route pour obtenir les utilisateurs en ligne
router.get('/online', protect, async (req, res) => {
    try {
        const onlineUsers = await PresenceService.getOnlineUsers();

        res.json({
            success: true,
            data: onlineUsers,
            count: onlineUsers.length
        });
    } catch (error) {
        console.error('Erreur API utilisateurs en ligne:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la récupération des utilisateurs en ligne'
        });
    }
});

// Route pour obtenir le statut d'un utilisateur spécifique
router.get('/status/:userId', protect, async (req, res) => {
    try {
        const { userId } = req.params;
        const status = await PresenceService.getUserStatus(userId);

        res.json({
            success: true,
            data: status
        });
    } catch (error) {
        console.error('Erreur API statut utilisateur:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la récupération du statut utilisateur'
        });
    }
});

// Route pour obtenir les utilisateurs en ligne qui sont des followers mutuels
router.get('/mutual-followers', protect, async (req, res) => {
    try {
        const currentUserId = req.user.id;

        // Mettre à jour le last_seen de l'utilisateur actuel pour qu'il reste "en ligne"
        await PresenceService.setUserOnline(currentUserId);

        // Récupérer les utilisateurs en ligne qui sont des followers mutuels
        const mutualFollowersOnline = await PresenceService.getMutualFollowersOnline(currentUserId);

        res.json({
            success: true,
            data: mutualFollowersOnline,
            count: mutualFollowersOnline.length
        });
    } catch (error) {
        console.error('Erreur API mutual followers online:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la récupération des followers mutuels en ligne'
        });
    }
});

// Route pour marquer manuellement un utilisateur en ligne (pour debug)
router.post('/set-online', protect, async (req, res) => {
    try {
        const userId = req.user.id;
        const success = await PresenceService.setUserOnline(userId);

        if (success) {
            res.json({
                success: true,
                message: 'Statut en ligne mis à jour'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Erreur lors de la mise à jour du statut'
            });
        }
    } catch (error) {
        console.error('Erreur API set online:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la mise à jour du statut'
        });
    }
});

module.exports = router;