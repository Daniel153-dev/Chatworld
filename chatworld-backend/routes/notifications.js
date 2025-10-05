const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  isValidUUID
} = require('../utils/helpers');
const expoPushService = require('../services/expoPushService');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
router.get('/', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, unread_only = false } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE n.recipient_id = $1';
    const params = [req.user.id];

    if (unread_only === 'true') {
      whereClause += ' AND n.is_read = false';
    }

    console.log('📡 [API NOTIFICATIONS] Fetching notifications for user:', {
      userId: req.user.id,
      whereClause,
      params,
      unread_only
    });

    const result = await db.query(
      `SELECT n.*,
              sender.nom as sender_nom, sender.prenom as sender_prenom,
              sender.username as sender_username, sender.photo as sender_photo,
              sender.badge_verified as sender_verified
       FROM notifications n
       LEFT JOIN utilisateurs sender ON n.sender_id = sender.id
       ${whereClause}
       ORDER BY n.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limitNum, offset]
    );

    console.log('📊 [API NOTIFICATIONS] Query result:', {
      notificationsCount: result.rows.length,
      notifications: result.rows,
      sampleNotification: result.rows[0] ? {
        id: result.rows[0].id,
        type: result.rows[0].type,
        content: result.rows[0].content,
        sender_nom: result.rows[0].sender_nom,
        sender_prenom: result.rows[0].sender_prenom,
        sender_username: result.rows[0].sender_username,
        sender_photo: result.rows[0].sender_photo
      } : 'No notifications'
    });

    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM notifications n ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const notifications = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(notifications, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notifications'
    });
  }
}));

// @desc    Get unread notifications count
// @route   GET /api/notifications/unread-count
// @access  Private
router.get('/unread-count', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'SELECT COUNT(*) as unread_count FROM notifications WHERE recipient_id = $1 AND is_read = false',
      [req.user.id]
    );

    const unreadCount = parseInt(result.rows[0].unread_count);

    res.json({
      success: true,
      data: {
        unread_count: unreadCount
      }
    });

  } catch (error) {
    console.error('Erreur comptage notifications non lues:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du comptage des notifications non lues'
    });
  }
}));

// @desc    Mark notification as read
// @route   PUT /api/notifications/:notificationId/read
// @access  Private
router.put('/:notificationId/read', protect, asyncHandler(async (req, res) => {
  const { notificationId } = req.params;

  if (!isValidUUID(notificationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID notification invalide'
    });
  }

  try {
    const result = await db.query(
      'UPDATE notifications SET is_read = true, updated_at = NOW() WHERE id = $1 AND recipient_id = $2 RETURNING *',
      [notificationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification non trouvée'
      });
    }

    res.json({
      success: true,
      message: 'Notification marquée comme lue',
      data: {
        notification: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur marquage notification lue:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage de la notification'
    });
  }
}));

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
router.put('/read-all', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'UPDATE notifications SET is_read = true, updated_at = NOW() WHERE recipient_id = $1 AND is_read = false RETURNING id',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Toutes les notifications ont été marquées comme lues',
      data: {
        updated_count: result.rows.length
      }
    });

  } catch (error) {
    console.error('Erreur marquage toutes notifications lues:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage des notifications'
    });
  }
}));

// @desc    Delete notification
// @route   DELETE /api/notifications/:notificationId
// @access  Private
router.delete('/:notificationId', protect, asyncHandler(async (req, res) => {
  const { notificationId } = req.params;

  if (!isValidUUID(notificationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID notification invalide'
    });
  }

  try {
    const result = await db.query(
      'DELETE FROM notifications WHERE id = $1 AND recipient_id = $2 RETURNING id',
      [notificationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Notification non trouvée'
      });
    }

    res.json({
      success: true,
      message: 'Notification supprimée'
    });

  } catch (error) {
    console.error('Erreur suppression notification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la notification'
    });
  }
}));

// @desc    Delete all notifications
// @route   DELETE /api/notifications/all
// @access  Private
router.delete('/all', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM notifications WHERE recipient_id = $1 RETURNING id',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Toutes les notifications ont été supprimées',
      data: {
        deleted_count: result.rows.length
      }
    });

  } catch (error) {
    console.error('Erreur suppression toutes notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression des notifications'
    });
  }
}));

// @desc    Get notification settings
// @route   GET /api/notifications/settings
// @access  Private
router.get('/settings', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      'SELECT notification_enabled, last_notification_check FROM utilisateurs WHERE id = $1',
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
        settings: {
          notifications_enabled: settings.notification_enabled,
          last_check: settings.last_notification_check
        }
      }
    });

  } catch (error) {
    console.error('Erreur récupération paramètres notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres'
    });
  }
}));

// @desc    Update notification settings
// @route   PUT /api/notifications/settings
// @access  Private
router.put('/settings', protect, [
  body('notifications_enabled').isBoolean().withMessage('Le paramètre doit être un booléen')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { notifications_enabled } = req.body;

  try {
    const result = await db.query(
      'UPDATE utilisateurs SET notification_enabled = $1, updated_at = NOW() WHERE id = $2 RETURNING notification_enabled',
      [notifications_enabled, req.user.id]
    );

    res.json({
      success: true,
      message: 'Paramètres de notification mis à jour',
      data: {
        settings: {
          notifications_enabled: result.rows[0].notification_enabled
        }
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour paramètres notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres'
    });
  }
}));

// @desc    Get notifications by type
// @route   GET /api/notifications/type/:type
// @access  Private
router.get('/type/:type', protect, asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const validTypes = [
    'follow', 'like', 'comment', 'message', 'story_view',
    'collaboration_request', 'collaboration_accepted', 'collaboration_rejected',
    'photo_rating', 'video_share', 'mention'
  ];

  if (!validTypes.includes(type)) {
    return res.status(400).json({
      success: false,
      message: 'Type de notification invalide'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT n.*,
              sender.nom as sender_nom, sender.prenom as sender_prenom,
              sender.username as sender_username, sender.photo as sender_photo,
              sender.badge_verified as sender_verified
       FROM notifications n
       LEFT JOIN utilisateurs sender ON n.sender_id = sender.id
       WHERE n.recipient_id = $1 AND n.type = $2
       ORDER BY n.created_at DESC
       LIMIT $3 OFFSET $4`,
      [req.user.id, type, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM notifications WHERE recipient_id = $1 AND type = $2',
      [req.user.id, type]
    );

    const total = parseInt(countResult.rows[0].total);
    const notifications = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(notifications, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération notifications par type:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notifications'
    });
  }
}));

// @desc    Create notification (internal use)
// @route   POST /api/notifications
// @access  Private
router.post('/', protect, [
  body('recipient_id').isUUID().withMessage('ID destinataire invalide'),
  body('type').notEmpty().withMessage('Type de notification requis'),
  body('content').optional().isLength({ max: 500 }).withMessage('Le contenu ne peut pas dépasser 500 caractères'),
  body('related_entity_id').optional().isUUID().withMessage('ID entité liée invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { recipient_id, type, content, related_entity_id } = req.body;

  if (recipient_id === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Impossible de s\'envoyer une notification à soi-même'
    });
  }

  try {
    // Check if recipient exists and get push token
    const recipientExists = await db.query(
      'SELECT id, notification_enabled, expo_push_token, push_notifications_enabled, nom, prenom, username FROM utilisateurs WHERE id = $1',
      [recipient_id]
    );

    if (recipientExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destinataire non trouvé'
      });
    }

    const recipient = recipientExists.rows[0];

    if (!recipient.notification_enabled) {
      return res.status(400).json({
        success: false,
        message: 'Les notifications sont désactivées pour cet utilisateur'
      });
    }

    // Create notification
    const result = await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [recipient_id, req.user.id, type, content, related_entity_id]
    );

    const notification = result.rows[0];

    // Send real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${recipient_id}`).emit('new_notification', {
        ...notification,
        sender: {
          id: req.user.id,
          nom: req.user.nom,
          prenom: req.user.prenom,
          username: req.user.username,
          photo: req.user.photo,
          badge_verified: req.user.badge_verified
        }
      });
    }

    // Send push notification if enabled and token available
    if (recipient.push_notifications_enabled && recipient.expo_push_token) {
      try {
        const senderData = {
          id: req.user.id,
          username: req.user.username,
          nom: req.user.nom,
          prenom: req.user.prenom
        };

        const extraData = {
          notificationId: notification.id,
          relatedEntityId: related_entity_id
        };

        const pushTicket = await expoPushService.sendNotificationToUser(
          recipient.expo_push_token,
          type,
          senderData,
          extraData
        );

        // Log push notification
        if (pushTicket) {
          await db.query(
            `INSERT INTO push_notification_logs (user_id, push_token, notification_type, title, body, data, expo_ticket_id, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              recipient_id,
              recipient.expo_push_token,
              type,
              expoPushService.formatNotificationMessage(type, senderData, extraData).title,
              expoPushService.formatNotificationMessage(type, senderData, extraData).body,
              JSON.stringify(extraData),
              pushTicket.id,
              pushTicket.status === 'ok' ? 'sent' : 'failed'
            ]
          );
        }

        console.log('📱 Push notification envoyée:', {
          recipient: recipient_id,
          type: type,
          ticketId: pushTicket?.id
        });

      } catch (pushError) {
        console.error('Erreur envoi push notification:', pushError);
        // Ne pas faire échouer la création de notification si le push échoue
      }
    }

    res.status(201).json({
      success: true,
      message: 'Notification créée',
      data: {
        notification
      }
    });

  } catch (error) {
    console.error('Erreur création notification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la notification'
    });
  }
}));

// @desc    Update last notification check
// @route   PUT /api/notifications/last-check
// @access  Private
router.put('/last-check', protect, asyncHandler(async (req, res) => {
  try {
    await db.query(
      'UPDATE utilisateurs SET last_notification_check = NOW() WHERE id = $1',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Heure de dernière vérification mise à jour'
    });

  } catch (error) {
    console.error('Erreur mise à jour dernière vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour'
    });
  }
}));

// @desc    Get notification summary
// @route   GET /api/notifications/summary
// @access  Private
router.get('/summary', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         type,
         COUNT(*) as count,
         COUNT(CASE WHEN is_read = false THEN 1 END) as unread_count
       FROM notifications
       WHERE recipient_id = $1
       AND created_at > NOW() - INTERVAL '7 days'
       GROUP BY type
       ORDER BY count DESC`,
      [req.user.id]
    );

    const totalResult = await db.query(
      `SELECT
         COUNT(*) as total_count,
         COUNT(CASE WHEN is_read = false THEN 1 END) as total_unread
       FROM notifications
       WHERE recipient_id = $1`,
      [req.user.id]
    );

    const summary = {
      total_notifications: parseInt(totalResult.rows[0].total_count),
      total_unread: parseInt(totalResult.rows[0].total_unread),
      by_type: result.rows
    };

    res.json({
      success: true,
      data: {
        summary
      }
    });

  } catch (error) {
    console.error('Erreur résumé notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du résumé'
    });
  }
}));

module.exports = router;