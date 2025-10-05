const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const { uploadVideo } = require('../middleware/upload');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Send story reply message
// @route   POST /api/messages/reply
// @access  Private
router.post('/reply', protect, [
  body('receiverId').isUUID().withMessage('ID destinataire invalide'),
  body('content').isLength({ min: 1, max: 2000 }).withMessage('Le contenu doit contenir entre 1 et 2000 caractères'),
  body('storyId').optional().isUUID().withMessage('ID story invalide'),
  body('storyMediaUrl').optional().isURL().withMessage('URL story invalide'),
  body('storyMediaType').optional().isIn(['image', 'video']).withMessage('Type de media story invalide'),
  body('storyCaption').optional().isLength({ max: 500 }).withMessage('Caption story trop long')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const {
    senderId, // Note: dans useStoryActions.ts on envoie "senderId" et "receiverId"
    receiverId,
    content,
    storyId,
    storyMediaUrl,
    storyMediaType,
    storyCaption
  } = req.body;

  console.log('📨 Route /messages/reply - Données reçues:', {
    senderId,
    receiverId,
    content,
    storyId,
    storyMediaUrl,
    storyMediaType,
    storyCaption
  });

  // Use senderId from request body or fallback to authenticated user
  const actualSenderId = senderId || req.user.id;

  if (receiverId === actualSenderId) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous envoyer un message à vous-même'
    });
  }

  try {
    // Check if receiver exists
    const receiverExists = await db.query(
      'SELECT id, nom, prenom, username FROM utilisateurs WHERE id = $1',
      [receiverId]
    );

    if (receiverExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destinataire non trouvé'
      });
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, actualSenderId, receiverId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'envoyer un message à cet utilisateur'
      });
    }

    // Create message with story metadata
    const result = await db.query(
      `INSERT INTO messages (
        sender_id, receiver_id, content, story_id, story_media_url, story_media_type, story_caption
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        actualSenderId,
        receiverId,
        cleanTextContent(content),
        storyId || null,
        storyMediaUrl || null,
        storyMediaType || null,
        storyCaption || null
      ]
    );

    const message = result.rows[0];
    console.log('✅ Message story sauvegardé:', {
      id: message.id,
      story_id: message.story_id,
      story_media_url: message.story_media_url,
      story_media_type: message.story_media_type,
      story_caption: message.story_caption
    });

    // Get message with sender info
    const messageWithSender = await db.query(
      `SELECT m.*, u.nom, u.prenom, u.username, u.photo as sender_photo
       FROM messages m
       JOIN utilisateurs u ON m.sender_id = u.id
       WHERE m.id = $1`,
      [message.id]
    );

    const io = req.app.get('io');
    if (io) {
      // Send real-time message to receiver
      io.to(`user_${receiverId}`).emit('new_message', messageWithSender.rows[0]);
    }

    res.status(201).json({
      success: true,
      message: 'Message story envoyé avec succès',
      data: {
        message: messageWithSender.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur envoi message story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message story'
    });
  }
}));

// @desc    Send message
// @route   POST /api/messages
// @access  Private
router.post('/', protect, [
  body('receiver_id').isUUID().withMessage('ID destinataire invalide'),
  body('content').isLength({ min: 1, max: 2000 }).withMessage('Le contenu doit contenir entre 1 et 2000 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const {
    receiver_id,
    content
  } = req.body;

  if (receiver_id === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous envoyer un message à vous-même'
    });
  }

  try {
    // Check if receiver exists
    const receiverExists = await db.query(
      'SELECT id, nom, prenom, username FROM utilisateurs WHERE id = $1',
      [receiver_id]
    );

    if (receiverExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destinataire non trouvé'
      });
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, receiver_id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'envoyer un message à cet utilisateur'
      });
    }


    // Create message
    const result = await db.query(
      `INSERT INTO messages (
        sender_id, receiver_id, content
      ) VALUES ($1, $2, $3)
      RETURNING *`,
      [
        req.user.id,
        receiver_id,
        cleanTextContent(content)
      ]
    );

    const message = result.rows[0];

    // Pas besoin de table conversations - les conversations sont générées dynamiquement depuis messages

    // Get message with sender info
    const messageWithSender = await db.query(
      `SELECT m.*, u.nom, u.prenom, u.username, u.photo as sender_photo
       FROM messages m
       JOIN utilisateurs u ON m.sender_id = u.id
       WHERE m.id = $1`,
      [message.id]
    );

    const io = req.app.get('io');
    if (io) {
      // Send real-time message to receiver
      io.to(`user_${receiver_id}`).emit('new_message', messageWithSender.rows[0]);
    }

    res.status(201).json({
      success: true,
      message: 'Message envoyé avec succès',
      data: {
        message: messageWithSender.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur envoi message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message'
    });
  }
}));

// @desc    Send video message
// @route   POST /api/messages/video
// @access  Private
router.post('/video', protect, uploadVideo.single('video'), [
  body('receiver_id').isUUID().withMessage('ID destinataire invalide'),
  body('content').optional().isLength({ max: 500 }).withMessage('Le contenu ne peut pas dépasser 500 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Aucune vidéo fournie'
    });
  }

  const { receiver_id, content } = req.body;

  if (receiver_id === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous envoyer un message à vous-même'
    });
  }

  try {
    // Check if receiver exists
    const receiverExists = await db.query(
      'SELECT id FROM utilisateurs WHERE id = $1',
      [receiver_id]
    );

    if (receiverExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Destinataire non trouvé'
      });
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, receiver_id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'envoyer un message à cet utilisateur'
      });
    }

    const videoUrl = getFileUrl(req, req.file.path);

    // Create message with video
    const result = await db.query(
      `INSERT INTO messages (
        sender_id, receiver_id, content
      ) VALUES ($1, $2, $3)
      RETURNING *`,
      [
        req.user.id,
        receiver_id,
        cleanTextContent(content) + ` [VIDEO: ${videoUrl}]`
      ]
    );

    const message = result.rows[0];

    // Pas besoin de table conversations - les conversations sont générées dynamiquement depuis messages

    const io = req.app.get('io');
    if (io) {
      io.to(`user_${receiver_id}`).emit('new_message', {
        ...message,
        sender: {
          id: req.user.id,
          nom: req.user.nom,
          prenom: req.user.prenom,
          username: req.user.username,
          photo: req.user.photo
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Message vidéo envoyé avec succès',
      data: {
        message: {
          ...message,
          sender: {
            id: req.user.id,
            nom: req.user.nom,
            prenom: req.user.prenom,
            username: req.user.username,
            photo: req.user.photo
          }
        }
      }
    });

  } catch (error) {
    console.error('Erreur envoi message vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message vidéo'
    });
  }
}));

// @desc    Get conversations
// @route   GET /api/messages/conversations
// @access  Private
router.get('/conversations', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Génère les conversations directement depuis la table messages
    const result = await db.query(
      `WITH conversation_list AS (
         SELECT DISTINCT
           CASE
             WHEN m.sender_id = $1 THEN m.receiver_id
             ELSE m.sender_id
           END as other_user_id,
           MAX(m.created_at) as last_message_timestamp
         FROM messages m
         WHERE (m.sender_id = $1 OR m.receiver_id = $1)
         AND m.deleted_for_user_id IS DISTINCT FROM $1
         GROUP BY other_user_id
       )
       SELECT
         cl.other_user_id,
         u.nom, u.prenom, u.username, u.photo, u.badge_verified,
         COALESCE(u.is_online, false) as is_online,
         u.last_seen,
         lm.content as last_message_content,
         cl.last_message_timestamp,
         lm.sender_id as last_message_sender_id,
         lm.story_id as last_message_story_id,
         lm.story_media_url as last_message_story_media_url,
         lm.story_media_type as last_message_story_media_type,
         lm.story_caption as last_message_story_caption,
         (SELECT COUNT(*) FROM messages
          WHERE sender_id = cl.other_user_id AND receiver_id = $1
          AND is_read = false AND deleted_for_user_id IS DISTINCT FROM $1) as unread_count,
         'active' as status
       FROM conversation_list cl
       JOIN utilisateurs u ON u.id = cl.other_user_id
       LEFT JOIN messages lm ON (
         (lm.sender_id = $1 AND lm.receiver_id = cl.other_user_id) OR
         (lm.sender_id = cl.other_user_id AND lm.receiver_id = $1)
       ) AND lm.created_at = cl.last_message_timestamp
       AND lm.deleted_for_user_id IS DISTINCT FROM $1
       WHERE u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY cl.last_message_timestamp DESC NULLS LAST
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(DISTINCT
         CASE
           WHEN m.sender_id = $1 THEN m.receiver_id
           ELSE m.sender_id
         END
       ) as total
       FROM messages m
       JOIN utilisateurs u ON (
         u.id = CASE
           WHEN m.sender_id = $1 THEN m.receiver_id
           ELSE m.sender_id
         END
       )
       WHERE (m.sender_id = $1 OR m.receiver_id = $1)
       AND m.deleted_for_user_id IS DISTINCT FROM $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const conversations = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(conversations, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération conversations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des conversations'
    });
  }
}));

// @desc    Get messages in conversation
// @route   GET /api/messages/conversation/:userId
// @access  Private
router.get('/conversation/:userId', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 50, before } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, userId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Conversation non accessible'
      });
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let query = `
      SELECT m.*, u.nom, u.prenom, u.username, u.photo as sender_photo
      FROM messages m
      JOIN utilisateurs u ON m.sender_id = u.id
      WHERE ((m.sender_id = $1 AND m.receiver_id = $2) OR
             (m.sender_id = $2 AND m.receiver_id = $1))
      AND m.deleted_for_user_id IS DISTINCT FROM $1
    `;

    const params = [req.user.id, userId];

    if (before) {
      query += ` AND m.created_at < $3`;
      params.push(before);
    }

    query += ` ORDER BY m.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limitNum, offset);

    const result = await db.query(query, params);

    // Mark messages as read
    await db.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [userId, req.user.id]
    );

    const messages = result.rows.reverse(); // Reverse to show oldest first

    res.json({
      success: true,
      data: {
        messages
      }
    });

  } catch (error) {
    console.error('Erreur récupération messages:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des messages'
    });
  }
}));

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:userId
// @access  Private
router.put('/read/:userId', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    const result = await db.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false RETURNING id',
      [userId, req.user.id]
    );

    const io = req.app.get('io');
    if (io && result.rows.length > 0) {
      io.to(`user_${userId}`).emit('messages_read', {
        readBy: req.user.id,
        messageIds: result.rows.map(row => row.id)
      });
    }

    res.json({
      success: true,
      message: 'Messages marqués comme lus',
      data: {
        markedCount: result.rows.length
      }
    });

  } catch (error) {
    console.error('Erreur marquage messages lus:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage des messages'
    });
  }
}));

// @desc    Delete message
// @route   DELETE /api/messages/:messageId
// @access  Private
router.delete('/:messageId', protect, asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { delete_for_everyone = false } = req.body;

  if (!isValidUUID(messageId)) {
    return res.status(400).json({
      success: false,
      message: 'ID message invalide'
    });
  }

  try {
    const messageResult = await db.query(
      'SELECT sender_id, receiver_id, created_at FROM messages WHERE id = $1',
      [messageId]
    );

    if (messageResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé'
      });
    }

    const message = messageResult.rows[0];

    // Check if user is involved in the message
    if (message.sender_id !== req.user.id && message.receiver_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer ce message'
      });
    }

    if (delete_for_everyone) {
      // Can only delete for everyone if sender and message is less than 24 hours old
      if (message.sender_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Seul l\'expéditeur peut supprimer pour tous'
        });
      }

      const messageAge = Date.now() - new Date(message.created_at).getTime();
      const twentyFourHours = 24 * 60 * 60 * 1000;

      if (messageAge > twentyFourHours) {
        return res.status(400).json({
          success: false,
          message: 'Impossible de supprimer ce message pour tous (plus de 24h)'
        });
      }

      // Delete for everyone
      await db.query('DELETE FROM messages WHERE id = $1', [messageId]);

      const io = req.app.get('io');
      if (io) {
        const otherUserId = message.sender_id === req.user.id ? message.receiver_id : message.sender_id;
        io.to(`user_${otherUserId}`).emit('message_deleted', {
          messageId,
          deletedForEveryone: true
        });
      }

      res.json({
        success: true,
        message: 'Message supprimé pour tous'
      });
    } else {
      // Delete for current user only
      await db.query(
        'UPDATE messages SET deleted_for_user_id = $1 WHERE id = $2',
        [req.user.id, messageId]
      );

      res.json({
        success: true,
        message: 'Message supprimé pour vous'
      });
    }

  } catch (error) {
    console.error('Erreur suppression message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du message'
    });
  }
}));

// @desc    Search messages
// @route   GET /api/messages/search
// @access  Private
router.get('/search', protect, asyncHandler(async (req, res) => {
  const { query, user_id, page = 1, limit = 20 } = req.query;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'La recherche doit contenir au moins 2 caractères'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);
    const searchTerm = `%${query.trim()}%`;

    let whereClause = `
      ((m.sender_id = $1 AND m.receiver_id = $2) OR
       (m.sender_id = $2 AND m.receiver_id = $1))
    `;
    const params = [req.user.id];

    if (user_id && isValidUUID(user_id)) {
      params.push(user_id);
    } else {
      // Search in all conversations
      whereClause = `
        (m.sender_id = $1 OR m.receiver_id = $1)
      `;
    }

    whereClause += ` AND m.content ILIKE $${params.length + 1}`;
    params.push(searchTerm);

    whereClause += ` AND m.deleted_for_user_id IS DISTINCT FROM $1`;

    params.push(limitNum, offset);

    const result = await db.query(
      `SELECT m.*,
              sender.nom as sender_nom, sender.prenom as sender_prenom,
              sender.username as sender_username, sender.photo as sender_photo,
              receiver.nom as receiver_nom, receiver.prenom as receiver_prenom,
              receiver.username as receiver_username, receiver.photo as receiver_photo
       FROM messages m
       JOIN utilisateurs sender ON m.sender_id = sender.id
       JOIN utilisateurs receiver ON m.receiver_id = receiver.id
       WHERE ${whereClause}
       ORDER BY m.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const countParams = params.slice(0, -2);
    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM messages m
       WHERE ${whereClause}`,
      countParams
    );

    const total = parseInt(countResult.rows[0].total);
    const messages = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(messages, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur recherche messages:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche'
    });
  }
}));

// @desc    Get unread messages count
// @route   GET /api/messages/unread-count
// @access  Private
router.get('/unread-count', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*) as unread_count
       FROM messages m
       JOIN utilisateurs u ON m.sender_id = u.id
       WHERE m.receiver_id = $1
       AND m.is_read = false
       AND m.deleted_for_user_id IS DISTINCT FROM $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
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
    console.error('Erreur comptage messages non lus:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du comptage des messages non lus'
    });
  }
}));

// @desc    Block conversation (use general user blocking instead)
// @route   POST /api/messages/conversation/:userId/block
// @access  Private
router.post('/conversation/:userId/block', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Use the general user blocking system instead of conversation-specific blocking
    await db.query(
      `INSERT INTO blocages (bloqueur_id, bloque_id) VALUES ($1, $2)
       ON CONFLICT (bloqueur_id, bloque_id) DO NOTHING`,
      [req.user.id, userId]
    );

    res.json({
      success: true,
      message: 'Utilisateur bloqué'
    });

  } catch (error) {
    console.error('Erreur blocage utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du blocage de l\'utilisateur'
    });
  }
}));

module.exports = router;