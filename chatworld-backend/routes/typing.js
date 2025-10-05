const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const { isValidUUID } = require('../utils/helpers');

// @desc    Set typing status
// @route   POST /api/typing
// @access  Private
router.post('/', protect, asyncHandler(async (req, res) => {
  const { receiver_id, is_typing } = req.body;

  if (!isValidUUID(receiver_id)) {
    return res.status(400).json({
      success: false,
      message: 'ID destinataire invalide'
    });
  }

  if (receiver_id === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous envoyer un statut de frappe à vous-même'
    });
  }

  try {
    if (is_typing) {
      // Insérer ou mettre à jour le statut typing
      await db.query(
        `INSERT INTO typing_status (sender_id, receiver_id, is_typing, updated_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (sender_id, receiver_id)
         DO UPDATE SET is_typing = $3, updated_at = NOW()`,
        [req.user.id, receiver_id, true]
      );
    } else {
      // Supprimer le statut typing
      await db.query(
        'DELETE FROM typing_status WHERE sender_id = $1 AND receiver_id = $2',
        [req.user.id, receiver_id]
      );
    }

    // Envoyer via WebSocket en temps réel
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${receiver_id}`).emit('typing_status', {
        sender_id: req.user.id,
        is_typing: is_typing
      });
    }

    res.json({
      success: true,
      message: is_typing ? 'Statut frappe activé' : 'Statut frappe désactivé'
    });

  } catch (error) {
    console.error('Erreur statut typing:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut de frappe'
    });
  }
}));

// @desc    Get typing status for conversation
// @route   GET /api/typing/:userId
// @access  Private
router.get('/:userId', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT ts.*, u.prenom, u.nom
       FROM typing_status ts
       JOIN utilisateurs u ON ts.sender_id = u.id
       WHERE ts.sender_id = $1 AND ts.receiver_id = $2 AND ts.is_typing = true
       AND ts.updated_at > NOW() - INTERVAL '10 seconds'`,
      [userId, req.user.id]
    );

    const isTyping = result.rows.length > 0;
    const typingUser = isTyping ? result.rows[0] : null;

    res.json({
      success: true,
      data: {
        is_typing: isTyping,
        typing_user: typingUser
      }
    });

  } catch (error) {
    console.error('Erreur récupération statut typing:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut de frappe'
    });
  }
}));

// @desc    Clean old typing statuses (called by scheduler)
// @route   DELETE /api/typing/cleanup
// @access  Private
router.delete('/cleanup', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM typing_status WHERE updated_at < NOW() - INTERVAL \'30 seconds\' RETURNING *'
    );

    res.json({
      success: true,
      message: `${result.rows.length} statuts de frappe expirés supprimés`
    });

  } catch (error) {
    console.error('Erreur nettoyage statuts typing:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du nettoyage des statuts de frappe'
    });
  }
}));

module.exports = router;