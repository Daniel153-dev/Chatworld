const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, adminOnly } = require('../middleware/auth');
const { uploadVerification } = require('../middleware/upload');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID
} = require('../utils/helpers');

// @desc    Submit verification request
// @route   POST /api/verification/request
// @access  Private
router.post('/request', protect, uploadVerification.fields([
  { name: 'cni_photo', maxCount: 1 },
  { name: 'selfie_cni', maxCount: 1 },
  { name: 'chatworld_photo', maxCount: 1 }
]), [
  body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Le nom complet doit contenir entre 2 et 100 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  if (!req.files || !req.files.cni_photo || !req.files.selfie_cni) {
    return res.status(400).json({
      success: false,
      message: 'Photo de CNI et selfie avec CNI requis'
    });
  }

  const { full_name } = req.body;

  try {
    // Check if user already has a pending or approved verification request
    const existingRequest = await db.query(
      'SELECT status FROM verification_requests WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [req.user.id]
    );

    if (existingRequest.rows.length > 0) {
      const status = existingRequest.rows[0].status;
      if (status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Vous avez déjà une demande de vérification en attente'
        });
      }
      if (status === 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Votre compte est déjà vérifié'
        });
      }
    }

    const cniPhotoUrl = getFileUrl(req, req.files.cni_photo[0].path);
    const selfieWithCniUrl = getFileUrl(req, req.files.selfie_cni[0].path);
    let chatworldPhotoUrl = null;

    if (req.files.chatworld_photo) {
      chatworldPhotoUrl = getFileUrl(req, req.files.chatworld_photo[0].path);
    }

    // Create verification request
    const result = await db.query(
      `INSERT INTO verification_requests (
        user_id, full_name, cni_photo_url, selfie_cni_url, chatworld_photo_url
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [req.user.id, full_name, cniPhotoUrl, selfieWithCniUrl, chatworldPhotoUrl]
    );

    const verificationRequest = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Demande de vérification soumise avec succès',
      data: {
        verification_request: verificationRequest
      }
    });

  } catch (error) {
    console.error('Erreur demande vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission de la demande de vérification'
    });
  }
}));

// @desc    Get verification requests (Admin only)
// @route   GET /api/verification/requests
// @access  Private/Admin
router.get('/requests', protect, adminOnly, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status = 'pending' } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT vr.*, u.nom, u.prenom, u.username, u.email, u.photo as user_photo,
              u.badge_verified, u.created_at as user_created_at
       FROM verification_requests vr
       JOIN utilisateurs u ON vr.user_id = u.id
       WHERE vr.status = $1
       ORDER BY vr.created_at ASC
       LIMIT $2 OFFSET $3`,
      [status, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM verification_requests WHERE status = $1',
      [status]
    );

    const total = parseInt(countResult.rows[0].total);
    const requests = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(requests, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération demandes vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes de vérification'
    });
  }
}));

// @desc    Get single verification request (Admin only)
// @route   GET /api/verification/requests/:requestId
// @access  Private/Admin
router.get('/requests/:requestId', protect, adminOnly, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID demande invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT vr.*, u.nom, u.prenom, u.username, u.email, u.photo as user_photo,
              u.badge_verified, u.created_at as user_created_at, u.pays, u.sexe,
              u.is_pro, u.categorie_pro,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
              (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) as photo_count,
              (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as video_count
       FROM verification_requests vr
       JOIN utilisateurs u ON vr.user_id = u.id
       WHERE vr.id = $1`,
      [requestId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de vérification non trouvée'
      });
    }

    const request = result.rows[0];

    res.json({
      success: true,
      data: {
        verification_request: request
      }
    });

  } catch (error) {
    console.error('Erreur récupération demande vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande de vérification'
    });
  }
}));

// @desc    Update verification request status (Admin only)
// @route   PUT /api/verification/requests/:requestId
// @access  Private/Admin
router.put('/requests/:requestId', protect, adminOnly, [
  body('status').isIn(['pending', 'approved', 'rejected']).withMessage('Statut invalide'),
  body('admin_notes').optional().isLength({ max: 1000 }).withMessage('Les notes ne peuvent pas dépasser 1000 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { requestId } = req.params;
  const { status, admin_notes } = req.body;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID demande invalide'
    });
  }

  try {
    // Get verification request
    const requestResult = await db.query(
      'SELECT user_id, status as current_status FROM verification_requests WHERE id = $1',
      [requestId]
    );

    if (requestResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de vérification non trouvée'
      });
    }

    const { user_id, current_status } = requestResult.rows[0];

    // Update verification request
    const result = await db.query(
      `UPDATE verification_requests
       SET status = $1, admin_notes = $2, reviewed_by = $3, reviewed_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, admin_notes, req.user.id, requestId]
    );

    // If approved, update user's verified status
    if (status === 'approved' && current_status !== 'approved') {
      await db.query(
        'UPDATE utilisateurs SET badge_verified = true WHERE id = $1',
        [user_id]
      );

      // Create notification for user
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content)
         VALUES ($1, NULL, 'verification_approved', 'Votre compte a été vérifié avec succès')`,
        [user_id]
      );
    } else if (status === 'rejected') {
      // Create notification for user
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content)
         VALUES ($1, NULL, 'verification_rejected', 'Votre demande de vérification a été rejetée')`,
        [user_id]
      );
    }

    res.json({
      success: true,
      message: 'Demande de vérification mise à jour avec succès',
      data: {
        verification_request: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour demande vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la demande de vérification'
    });
  }
}));

// @desc    Get my verification status
// @route   GET /api/verification/my-status
// @access  Private
router.get('/my-status', protect, asyncHandler(async (req, res) => {
  try {
    // Get user's verification status
    const userResult = await db.query(
      'SELECT badge_verified FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );

    // Get latest verification request
    const requestResult = await db.query(
      'SELECT * FROM verification_requests WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [req.user.id]
    );

    const isVerified = userResult.rows[0].badge_verified;
    const latestRequest = requestResult.rows.length > 0 ? requestResult.rows[0] : null;

    res.json({
      success: true,
      data: {
        is_verified: isVerified,
        latest_request: latestRequest,
        can_request: !isVerified && (!latestRequest || latestRequest.status === 'rejected')
      }
    });

  } catch (error) {
    console.error('Erreur statut vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut de vérification'
    });
  }
}));

// @desc    Get verification statistics (Admin only)
// @route   GET /api/verification/stats
// @access  Private/Admin
router.get('/stats', protect, adminOnly, asyncHandler(async (req, res) => {
  try {
    const stats = await db.query(
      `SELECT
         COUNT(*) as total_requests,
         COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_requests,
         COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_requests,
         COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_requests,
         COUNT(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN 1 END) as requests_this_week,
         COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as requests_this_month
       FROM verification_requests`
    );

    const userStats = await db.query(
      `SELECT
         COUNT(*) as total_users,
         COUNT(CASE WHEN badge_verified = true THEN 1 END) as verified_users,
         ROUND((COUNT(CASE WHEN badge_verified = true THEN 1 END)::decimal / COUNT(*)) * 100, 2) as verification_rate
       FROM utilisateurs`
    );

    // Get verification trends (last 30 days)
    const trends = await db.query(
      `SELECT
         DATE(created_at) as date,
         COUNT(*) as requests,
         COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved
       FROM verification_requests
       WHERE created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at)
       ORDER BY date DESC`
    );

    const formattedStats = {
      requests: {},
      users: {}
    };

    // Format verification request stats
    Object.keys(stats.rows[0]).forEach(key => {
      formattedStats.requests[key] = parseInt(stats.rows[0][key]) || 0;
    });

    // Format user stats
    Object.keys(userStats.rows[0]).forEach(key => {
      if (key === 'verification_rate') {
        formattedStats.users[key] = parseFloat(userStats.rows[0][key]) || 0;
      } else {
        formattedStats.users[key] = parseInt(userStats.rows[0][key]) || 0;
      }
    });

    res.json({
      success: true,
      data: {
        stats: formattedStats,
        trends: trends.rows.map(row => ({
          date: row.date,
          requests: parseInt(row.requests),
          approved: parseInt(row.approved)
        }))
      }
    });

  } catch (error) {
    console.error('Erreur statistiques vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques de vérification'
    });
  }
}));

// @desc    Bulk update verification requests (Admin only)
// @route   PUT /api/verification/bulk-update
// @access  Private/Admin
router.put('/bulk-update', protect, adminOnly, [
  body('request_ids').isArray({ min: 1 }).withMessage('Liste d\'IDs requise'),
  body('request_ids.*').isUUID().withMessage('ID invalide'),
  body('status').isIn(['approved', 'rejected']).withMessage('Statut invalide'),
  body('admin_notes').optional().isLength({ max: 1000 }).withMessage('Notes trop longues')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { request_ids, status, admin_notes } = req.body;

  try {
    // Get all requests to update
    const placeholders = request_ids.map((_, i) => `$${i + 1}`).join(', ');
    const requestsResult = await db.query(
      `SELECT id, user_id, status as current_status
       FROM verification_requests
       WHERE id IN (${placeholders})`,
      request_ids
    );

    if (requestsResult.rows.length !== request_ids.length) {
      return res.status(400).json({
        success: false,
        message: 'Certaines demandes n\'ont pas été trouvées'
      });
    }

    // Update all requests
    const updateParams = [...request_ids, status, admin_notes, req.user.id];
    const result = await db.query(
      `UPDATE verification_requests
       SET status = $${request_ids.length + 1},
           admin_notes = $${request_ids.length + 2},
           reviewed_by = $${request_ids.length + 3},
           reviewed_at = NOW()
       WHERE id IN (${placeholders})
       RETURNING id, user_id`,
      updateParams
    );

    // Update users' verified status and create notifications
    const updatedRequests = result.rows;
    for (const request of updatedRequests) {
      if (status === 'approved') {
        await db.query(
          'UPDATE utilisateurs SET badge_verified = true WHERE id = $1',
          [request.user_id]
        );

        await db.query(
          `INSERT INTO notifications (recipient_id, sender_id, type, content)
           VALUES ($1, NULL, 'verification_approved', 'Votre compte a été vérifié avec succès')`,
          [request.user_id]
        );
      } else if (status === 'rejected') {
        await db.query(
          `INSERT INTO notifications (recipient_id, sender_id, type, content)
           VALUES ($1, NULL, 'verification_rejected', 'Votre demande de vérification a été rejetée')`,
          [request.user_id]
        );
      }
    }

    res.json({
      success: true,
      message: `${updatedRequests.length} demande(s) de vérification mise(s) à jour avec succès`,
      data: {
        updated_count: updatedRequests.length,
        updated_ids: updatedRequests.map(req => req.id)
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour en masse vérification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour en masse'
    });
  }
}));

module.exports = router;