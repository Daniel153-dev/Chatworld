const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const expoPushService = require('../services/expoPushService');

// @desc    Register or update push token
// @route   POST /api/push-notifications/register
// @access  Private
router.post('/register', protect, [
  body('pushToken').notEmpty().withMessage('Token push requis')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { pushToken } = req.body;

  // Valider le token Expo
  if (!expoPushService.isValidPushToken(pushToken)) {
    return res.status(400).json({
      success: false,
      message: 'Token push Expo invalide'
    });
  }

  try {
    // Mettre à jour le token push de l'utilisateur
    const result = await db.query(
      `UPDATE utilisateurs
       SET expo_push_token = $1,
           push_notifications_enabled = true,
           updated_at = NOW()
       WHERE id = $2
       RETURNING id, expo_push_token, push_notifications_enabled`,
      [pushToken, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    console.log('✅ Token push enregistré:', {
      userId: req.user.id,
      pushToken: pushToken
    });

    res.json({
      success: true,
      message: 'Token push enregistré avec succès',
      data: {
        pushToken: result.rows[0].expo_push_token,
        enabled: result.rows[0].push_notifications_enabled
      }
    });

  } catch (error) {
    console.error('Erreur enregistrement token push:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'enregistrement du token push'
    });
  }
}));

// @desc    Update push notification settings
// @route   PUT /api/push-notifications/settings
// @access  Private
router.put('/settings', protect, [
  body('enabled').isBoolean().withMessage('Le paramètre doit être un booléen')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { enabled } = req.body;

  try {
    const result = await db.query(
      `UPDATE utilisateurs
       SET push_notifications_enabled = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING push_notifications_enabled`,
      [enabled, req.user.id]
    );

    res.json({
      success: true,
      message: 'Paramètres de notifications push mis à jour',
      data: {
        enabled: result.rows[0].push_notifications_enabled
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour paramètres push:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres'
    });
  }
}));

// @desc    Get push notification settings
// @route   GET /api/push-notifications/settings
// @access  Private
router.get('/settings', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'SELECT expo_push_token, push_notifications_enabled FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const settings = result.rows[0];

    res.json({
      success: true,
      data: {
        hasToken: !!settings.expo_push_token,
        enabled: settings.push_notifications_enabled
      }
    });

  } catch (error) {
    console.error('Erreur récupération paramètres push:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres'
    });
  }
}));

// @desc    Test push notification
// @route   POST /api/push-notifications/test
// @access  Private
router.post('/test', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'SELECT expo_push_token, push_notifications_enabled, nom, prenom, username FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = result.rows[0];

    if (!user.expo_push_token) {
      return res.status(400).json({
        success: false,
        message: 'Aucun token push enregistré'
      });
    }

    if (!user.push_notifications_enabled) {
      return res.status(400).json({
        success: false,
        message: 'Notifications push désactivées'
      });
    }

    // Envoyer une notification de test
    const ticket = await expoPushService.sendPushNotification(
      user.expo_push_token,
      'Test de notification',
      `Bonjour ${user.prenom || user.username}, vos notifications push fonctionnent !`,
      { type: 'test' }
    );

    // Enregistrer dans les logs
    await db.query(
      `INSERT INTO push_notification_logs (user_id, push_token, notification_type, title, body, data, expo_ticket_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        req.user.id,
        user.expo_push_token,
        'test',
        'Test de notification',
        `Bonjour ${user.prenom || user.username}, vos notifications push fonctionnent !`,
        JSON.stringify({ type: 'test' }),
        ticket.id
      ]
    );

    res.json({
      success: true,
      message: 'Notification de test envoyée',
      data: {
        ticketId: ticket.id
      }
    });

  } catch (error) {
    console.error('Erreur envoi notification test:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi de la notification test'
    });
  }
}));

// @desc    Remove push token
// @route   DELETE /api/push-notifications/token
// @access  Private
router.delete('/token', protect, asyncHandler(async (req, res) => {
  try {
    await db.query(
      `UPDATE utilisateurs
       SET expo_push_token = NULL,
           updated_at = NOW()
       WHERE id = $1`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Token push supprimé'
    });

  } catch (error) {
    console.error('Erreur suppression token push:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du token push'
    });
  }
}));

// @desc    Get push notification logs
// @route   GET /api/push-notifications/logs
// @access  Private
router.get('/logs', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT * FROM push_notification_logs
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM push_notification_logs WHERE user_id = $1',
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: {
        logs: result.rows,
        pagination: {
          current_page: parseInt(page),
          total_pages: Math.ceil(total / limit),
          total_items: total,
          items_per_page: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Erreur récupération logs push:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des logs'
    });
  }
}));

module.exports = router;