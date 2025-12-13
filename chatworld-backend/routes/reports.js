const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, adminOnly } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  isValidUUID
} = require('../utils/helpers');

// @desc    Report user
// @route   POST /api/reports/user/:userId
// @access  Private
router.post('/user/:userId', protect, [
  body('reason').isIn([
    'contenu_inapproprie',
    'spam',
    'harcelement',
    'fausses_informations',
    'usurpation_identite',
    'contenu_haineux',
    'autre'
  ]).withMessage('Raison de signalement invalide'),
  body('description').optional().isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { userId } = req.params;
  const { reason, description } = req.body;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  if (userId === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous signaler vous-même'
    });
  }

  try {
    // Check if user exists
    const userExists = await db.query(
      'SELECT id FROM utilisateurs WHERE id = $1',
      [userId]
    );

    if (userExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Check if already reported
    const existingReport = await db.query(
      'SELECT id FROM user_reports WHERE reporter_id = $1 AND reported_user_id = $2',
      [req.user.id, userId]
    );

    if (existingReport.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà signalé cet utilisateur'
      });
    }

    // Create report
    await db.query(
      `INSERT INTO user_reports (reporter_id, reported_user_id, reason, description)
       VALUES ($1, $2, $3, $4)`,
      [req.user.id, userId, reason, description]
    );

    res.status(201).json({
      success: true,
      message: 'Utilisateur signalé avec succès'
    });

  } catch (error) {
    console.error('Erreur signalement utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du signalement'
    });
  }
}));

// @desc    Get reports (Admin only)
// @route   GET /api/reports
// @access  Private/Admin
router.get('/', protect, adminOnly, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type, status = 'pending' } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let query = '';
    let countQuery = '';
    const params = [];
    let paramCount = 0;

    if (type === 'user') {
      paramCount++;
      query = `
        SELECT ur.*,
               reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
               reporter.username as reporter_username,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username
        FROM user_reports ur
        JOIN utilisateurs reporter ON ur.reporter_id = reporter.id
        JOIN utilisateurs reported ON ur.reported_user_id = reported.id
        WHERE ur.status = $${paramCount}
      `;
      countQuery = `
        SELECT COUNT(*) as total FROM user_reports ur WHERE ur.status = $${paramCount}
      `;
      params.push(status);
    } else if (type === 'photo') {
      paramCount++;
      query = `
        SELECT pr.*,
               reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
               reporter.username as reporter_username,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username,
               p.url as photo_url, p.description as photo_description
        FROM photo_reports pr
        JOIN utilisateurs reporter ON pr.reporter_id = reporter.id
        JOIN utilisateurs reported ON pr.reported_user_id = reported.id
        JOIN photos p ON pr.photo_id = p.id
        WHERE pr.status = $${paramCount}
      `;
      countQuery = `
        SELECT COUNT(*) as total FROM photo_reports pr WHERE pr.status = $${paramCount}
      `;
      params.push(status);
    } else if (type === 'video') {
      paramCount++;
      query = `
        SELECT vr.*,
               reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
               reporter.username as reporter_username,
               v.utilisateur_id as reported_user_id,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username,
               v.url as video_url, v.description as video_description
        FROM video_reports vr
        JOIN utilisateurs reporter ON vr.reporter_id = reporter.id
        JOIN videos v ON vr.video_id = v.id
        JOIN utilisateurs reported ON v.utilisateur_id = reported.id
        WHERE vr.status = $${paramCount}
      `;
      countQuery = `
        SELECT COUNT(*) as total FROM video_reports vr WHERE vr.status = $${paramCount}
      `;
      params.push(status);
    } else {
      // All reports combined
      paramCount++;
      query = `
        (SELECT 'user' as report_type, ur.id, ur.reason, ur.description, ur.status,
                ur.created_at, ur.updated_at,
                reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
                reporter.username as reporter_username,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                NULL as content_url, NULL as content_description
         FROM user_reports ur
         JOIN utilisateurs reporter ON ur.reporter_id = reporter.id
         JOIN utilisateurs reported ON ur.reported_user_id = reported.id
         WHERE ur.status = $${paramCount})
        UNION ALL
        (SELECT 'photo' as report_type, pr.id, pr.reason, pr.description, pr.status,
                pr.created_at, pr.updated_at,
                reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
                reporter.username as reporter_username,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                p.url as content_url, p.description as content_description
         FROM photo_reports pr
         JOIN utilisateurs reporter ON pr.reporter_id = reporter.id
         JOIN utilisateurs reported ON pr.reported_user_id = reported.id
         JOIN photos p ON pr.photo_id = p.id
         WHERE pr.status = $${paramCount})
        UNION ALL
        (SELECT 'video' as report_type, vr.id, vr.reason, NULL as description, vr.status,
                vr.created_at, vr.updated_at,
                reporter.nom as reporter_nom, reporter.prenom as reporter_prenom,
                reporter.username as reporter_username,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                v.url as content_url, v.description as content_description
         FROM video_reports vr
         JOIN utilisateurs reporter ON vr.reporter_id = reporter.id
         JOIN videos v ON vr.video_id = v.id
         JOIN utilisateurs reported ON v.utilisateur_id = reported.id
         WHERE vr.status = $${paramCount})
      `;

      countQuery = `
        SELECT
          (SELECT COUNT(*) FROM user_reports WHERE status = $${paramCount}) +
          (SELECT COUNT(*) FROM photo_reports WHERE status = $${paramCount}) +
          (SELECT COUNT(*) FROM video_reports WHERE status = $${paramCount}) as total
      `;
      params.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limitNum, offset);

    const result = await db.query(query, params);
    const countResult = await db.query(countQuery, params.slice(0, -2));

    const total = parseInt(countResult.rows[0].total);
    const reports = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(reports, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération signalements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des signalements'
    });
  }
}));

// @desc    Update report status (Admin only)
// @route   PUT /api/reports/:type/:reportId
// @access  Private/Admin
router.put('/:type/:reportId', protect, adminOnly, [
  body('status').isIn(['pending', 'reviewed', 'resolved', 'dismissed']).withMessage('Statut invalide'),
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

  const { type, reportId } = req.params;
  const { status, admin_notes } = req.body;

  if (!isValidUUID(reportId)) {
    return res.status(400).json({
      success: false,
      message: 'ID signalement invalide'
    });
  }

  const validTypes = ['user', 'photo', 'video'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({
      success: false,
      message: 'Type de signalement invalide'
    });
  }

  try {
    let table = '';
    switch (type) {
      case 'user':
        table = 'user_reports';
        break;
      case 'photo':
        table = 'photo_reports';
        break;
      case 'video':
        table = 'video_reports';
        break;
    }

    const result = await db.query(
      `UPDATE ${table}
       SET status = $1, admin_notes = $2, reviewed_by = $3, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, admin_notes, req.user.id, reportId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Signalement non trouvé'
      });
    }

    res.json({
      success: true,
      message: 'Signalement mis à jour avec succès',
      data: {
        report: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour signalement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du signalement'
    });
  }
}));

// @desc    Get report statistics (Admin only)
// @route   GET /api/reports/stats
// @access  Private/Admin
router.get('/stats', protect, adminOnly, asyncHandler(async (req, res) => {
  try {
    // Get counts by type and status
    const userReports = await db.query(
      `SELECT status, COUNT(*) as count
       FROM user_reports
       GROUP BY status`
    );

    const photoReports = await db.query(
      `SELECT status, COUNT(*) as count
       FROM photo_reports
       GROUP BY status`
    );

    const videoReports = await db.query(
      `SELECT status, COUNT(*) as count
       FROM video_reports
       GROUP BY status`
    );

    // Get recent activity (last 7 days)
    const recentActivity = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM user_reports WHERE created_at > NOW() - INTERVAL '7 days') as user_reports_week,
         (SELECT COUNT(*) FROM photo_reports WHERE created_at > NOW() - INTERVAL '7 days') as photo_reports_week,
         (SELECT COUNT(*) FROM video_reports WHERE created_at > NOW() - INTERVAL '7 days') as video_reports_week,
         (SELECT COUNT(*) FROM user_reports WHERE created_at > NOW() - INTERVAL '1 day') as user_reports_day,
         (SELECT COUNT(*) FROM photo_reports WHERE created_at > NOW() - INTERVAL '1 day') as photo_reports_day,
         (SELECT COUNT(*) FROM video_reports WHERE created_at > NOW() - INTERVAL '1 day') as video_reports_day`
    );

    // Get top reported reasons
    const topReasons = await db.query(
      `SELECT reason, COUNT(*) as count FROM (
         SELECT reason FROM user_reports
         UNION ALL
         SELECT reason FROM photo_reports
         UNION ALL
         SELECT reason FROM video_reports
       ) all_reports
       GROUP BY reason
       ORDER BY count DESC`
    );

    const stats = {
      by_type: {
        user: userReports.rows.reduce((acc, row) => {
          acc[row.status] = parseInt(row.count);
          return acc;
        }, {}),
        photo: photoReports.rows.reduce((acc, row) => {
          acc[row.status] = parseInt(row.count);
          return acc;
        }, {}),
        video: videoReports.rows.reduce((acc, row) => {
          acc[row.status] = parseInt(row.count);
          return acc;
        }, {})
      },
      recent_activity: {
        last_7_days: {
          user_reports: parseInt(recentActivity.rows[0].user_reports_week),
          photo_reports: parseInt(recentActivity.rows[0].photo_reports_week),
          video_reports: parseInt(recentActivity.rows[0].video_reports_week)
        },
        last_24_hours: {
          user_reports: parseInt(recentActivity.rows[0].user_reports_day),
          photo_reports: parseInt(recentActivity.rows[0].photo_reports_day),
          video_reports: parseInt(recentActivity.rows[0].video_reports_day)
        }
      },
      top_reasons: topReasons.rows.map(row => ({
        reason: row.reason,
        count: parseInt(row.count)
      }))
    };

    res.json({
      success: true,
      data: {
        stats
      }
    });

  } catch (error) {
    console.error('Erreur statistiques signalements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
}));

// @desc    Bulk update reports (Admin only)
// @route   PUT /api/reports/bulk
// @access  Private/Admin
router.put('/bulk', protect, adminOnly, [
  body('report_ids').isArray({ min: 1 }).withMessage('Liste d\'IDs requise'),
  body('report_ids.*').isUUID().withMessage('ID invalide'),
  body('type').isIn(['user', 'photo', 'video']).withMessage('Type invalide'),
  body('status').isIn(['pending', 'reviewed', 'resolved', 'dismissed']).withMessage('Statut invalide'),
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

  const { report_ids, type, status, admin_notes } = req.body;

  try {
    let table = '';
    switch (type) {
      case 'user':
        table = 'user_reports';
        break;
      case 'photo':
        table = 'photo_reports';
        break;
      case 'video':
        table = 'video_reports';
        break;
    }

    const placeholders = report_ids.map((_, i) => `$${i + 1}`).join(', ');
    const params = [...report_ids, status, admin_notes, req.user.id];

    const result = await db.query(
      `UPDATE ${table}
       SET status = $${report_ids.length + 1},
           admin_notes = $${report_ids.length + 2},
           reviewed_by = $${report_ids.length + 3},
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id IN (${placeholders})
       RETURNING id`,
      params
    );

    res.json({
      success: true,
      message: `${result.rows.length} signalement(s) mis à jour avec succès`,
      data: {
        updated_count: result.rows.length,
        updated_ids: result.rows.map(row => row.id)
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour en masse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour en masse'
    });
  }
}));

// @desc    Get my reports
// @route   GET /api/reports/my-reports
// @access  Private
router.get('/my-reports', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let query = '';
    let countQuery = '';
    const params = [req.user.id];

    if (type === 'user') {
      query = `
        SELECT ur.*,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username
        FROM user_reports ur
        JOIN utilisateurs reported ON ur.reported_user_id = reported.id
        WHERE ur.reporter_id = $1
        ORDER BY ur.created_at DESC
        LIMIT $2 OFFSET $3
      `;
      countQuery = `SELECT COUNT(*) as total FROM user_reports WHERE reporter_id = $1`;
    } else if (type === 'photo') {
      query = `
        SELECT pr.*,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username,
               p.url as photo_url
        FROM photo_reports pr
        JOIN utilisateurs reported ON pr.reported_user_id = reported.id
        JOIN photos p ON pr.photo_id = p.id
        WHERE pr.reporter_id = $1
        ORDER BY pr.created_at DESC
        LIMIT $2 OFFSET $3
      `;
      countQuery = `SELECT COUNT(*) as total FROM photo_reports WHERE reporter_id = $1`;
    } else if (type === 'video') {
      query = `
        SELECT vr.*,
               v.utilisateur_id as reported_user_id,
               reported.nom as reported_nom, reported.prenom as reported_prenom,
               reported.username as reported_username,
               v.url as video_url
        FROM video_reports vr
        JOIN videos v ON vr.video_id = v.id
        JOIN utilisateurs reported ON v.utilisateur_id = reported.id
        WHERE vr.reporter_id = $1
        ORDER BY vr.created_at DESC
        LIMIT $2 OFFSET $3
      `;
      countQuery = `SELECT COUNT(*) as total FROM video_reports WHERE reporter_id = $1`;
    } else {
      // All reports
      query = `
        (SELECT 'user' as report_type, ur.id, ur.reason, ur.description, ur.status,
                ur.created_at, ur.updated_at,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                NULL as content_url
         FROM user_reports ur
         JOIN utilisateurs reported ON ur.reported_user_id = reported.id
         WHERE ur.reporter_id = $1)
        UNION ALL
        (SELECT 'photo' as report_type, pr.id, pr.reason, pr.description, pr.status,
                pr.created_at, pr.updated_at,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                p.url as content_url
         FROM photo_reports pr
         JOIN utilisateurs reported ON pr.reported_user_id = reported.id
         JOIN photos p ON pr.photo_id = p.id
         WHERE pr.reporter_id = $1)
        UNION ALL
        (SELECT 'video' as report_type, vr.id, vr.reason, NULL as description, vr.status,
                vr.created_at, vr.updated_at,
                reported.nom as reported_nom, reported.prenom as reported_prenom,
                reported.username as reported_username,
                v.url as content_url
         FROM video_reports vr
         JOIN videos v ON vr.video_id = v.id
         JOIN utilisateurs reported ON v.utilisateur_id = reported.id
         WHERE vr.reporter_id = $1)
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3
      `;

      countQuery = `
        SELECT
          (SELECT COUNT(*) FROM user_reports WHERE reporter_id = $1) +
          (SELECT COUNT(*) FROM photo_reports WHERE reporter_id = $1) +
          (SELECT COUNT(*) FROM video_reports WHERE reporter_id = $1) as total
      `;
    }

    params.push(limitNum, offset);

    const result = await db.query(query, params);
    const countResult = await db.query(countQuery, [req.user.id]);

    const total = parseInt(countResult.rows[0].total);
    const reports = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(reports, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération mes signalements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de vos signalements'
    });
  }
}));

module.exports = router;