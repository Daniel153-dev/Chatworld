const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');
const {
  formatUserResponse,
  calculatePagination,
  formatPaginationResponse,
  getFileUrl,
  checkUserBlocked,
  isValidUUID
} = require('../utils/helpers');

// @desc    Update user online status
// @route   POST /api/users/status
// @access  Private
router.post('/status', protect, asyncHandler(async (req, res) => {
  const { userId, isOnline } = req.body;
  if (!userId || typeof isOnline !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'userId et isOnline sont requis'
    });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Accès refusé'
    });
  }
  try {
    // Ici, on ne stocke plus is_online (voir migration Firebase), mais on peut mettre à jour last_seen
    await db.query(
      `UPDATE utilisateurs SET last_seen = NOW() WHERE id = $1`,
      [userId]
    );
    res.json({
      success: true,
      message: 'Statut en ligne mis à jour',
      data: { userId, isOnline }
    });
  } catch (error) {
    console.error('Erreur mise à jour statut en ligne:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut en ligne'
    });
  }
}));

// @desc    Get suggested users (verified users not followed)
// @route   GET /api/users/suggested
// @access  Private
router.get('/suggested', protect, asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const userId = req.user.id;

  try {
    console.log('🔍 Recherche suggestions utilisateurs pour:', userId);

    const result = await db.query(`
      SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
             (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count
      FROM utilisateurs u
      WHERE u.badge_verified = true 
        AND u.id != $1
        AND NOT EXISTS (
          SELECT 1 FROM followers f 
          WHERE f.follower_id = $1 AND f.following_id = u.id
        )
      ORDER BY followers_count DESC, u.created_at DESC
      LIMIT $2`,
      [userId, parseInt(limit)]
    );

    console.log(`✅ Trouvé ${result.rows.length} suggestions d'utilisateurs`);

    const suggestedUsers = result.rows.map(user => ({
      id: user.id,
      prenom: user.nom,
      nom: user.prenom, 
      username: user.username,
      photo: user.photo,
      badge_verified: user.badge_verified,
      followers_count: parseInt(user.followers_count) || 0
    }));

    res.json({
      success: true,
      data: suggestedUsers
    });

  } catch (error) {
    console.error('Erreur suggestions utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des suggestions'
    });
  }
}));

// @desc    Get all verified users sorted by followers
// @route   GET /api/users/verified
// @access  Private
router.get('/verified', protect, asyncHandler(async (req, res) => {
  try {
    console.log('🔍 Récupération de tous les comptes vérifiés');

    const result = await db.query(`
      SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified, u.is_pro, u.categorie_pro,
             (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
             (SELECT COUNT(*) > 0 FROM followers WHERE follower_id = $1 AND following_id = u.id) as is_following
      FROM utilisateurs u
      WHERE u.badge_verified = true 
      ORDER BY followers_count DESC, u.created_at DESC`,
      [req.user.id]
    );

    console.log(`✅ Trouvé ${result.rows.length} comptes vérifiés`);

    const verifiedUsers = result.rows.map(user => ({
      id: user.id,
      prenom: user.nom,
      nom: user.prenom, 
      username: user.username,
      photo: user.photo,
      badge_verified: user.badge_verified,
      is_pro: user.is_pro,
      categorie_pro: user.categorie_pro,
      followers_count: parseInt(user.followers_count) || 0,
      is_following: user.is_following
    }));

    res.json({
      success: true,
      data: verifiedUsers
    });

  } catch (error) {
    console.error('Erreur récupération comptes vérifiés:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des comptes vérifiés'
    });
  }
}));

// @desc    Get user profile
// @route   GET /api/users/:userId
// @access  Public
router.get('/:userId', optionalAuth, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked (if authenticated)
    if (req.user) {
      const isBlocked = await checkUserBlocked(db, req.user.id, userId);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    const result = await db.query(
      `SELECT u.*,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count,
              (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) as photos_count,
              (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as videos_count,
              (SELECT COUNT(*) FROM stories WHERE user_id = u.id AND created_at > NOW() - INTERVAL '24 hours') as stories_count,
              (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = u.id AND view_week = DATE_TRUNC('week', CURRENT_DATE)) as weekly_views,
              CASE
                WHEN $2::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) > 0 FROM followers
                  WHERE follower_id = $2 AND following_id = u.id
                )
                ELSE false
              END as is_following
       FROM utilisateurs u
       WHERE u.id = $1`,
      [userId, req.user?.id || null]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = result.rows[0];

    // Record profile view if authenticated and viewing another user
    if (req.user && req.user.id !== userId) {
      await db.query(
        `INSERT INTO profile_views (viewer_id, viewed_profile_id, view_week)
         VALUES ($1, $2, DATE_TRUNC('week', CURRENT_DATE))
         ON CONFLICT (viewer_id, viewed_profile_id, view_week) DO NOTHING`,
        [req.user.id, userId]
      );
    }

    res.json({
      success: true,
      data: {
        user: formatUserResponse(user)
      }
    });

  } catch (error) {
    console.error('Erreur récupération profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil'
    });
  }
}));

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, [
  body('nom').optional().notEmpty().withMessage('Le nom ne peut pas être vide'),
  body('prenom').optional().notEmpty().withMessage('Le prénom ne peut pas être vide'),
  body('bio').optional().isLength({ max: 500 }).withMessage('La bio ne peut pas dépasser 500 caractères'),
  body('pays').optional().notEmpty().withMessage('Le pays ne peut pas être vide'),
  body('sexe').optional().isIn(['homme', 'femme', 'autre']).withMessage('Sexe invalide'),
  body('username').optional().isLength({ min: 3, max: 30 }).withMessage('Le nom d\'utilisateur doit contenir entre 3 et 30 caractères'),
  body('is_pro').optional().toBoolean().isBoolean().withMessage('is_pro doit être un booléen'),
  body('categorie_pro').optional().isLength({ max: 100 }).withMessage('La catégorie professionnelle ne peut pas dépasser 100 caractères'),
  body('photo').optional().isString().withMessage('La photo doit être une URL')
], asyncHandler(async (req, res) => {
  console.log('🔄 Route PUT /users/profile appelée avec body:', req.body);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreurs de validation:', errors.array());
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { nom, prenom, bio, pays, sexe, username, date_de_naissance, is_pro, categorie_pro, photo } = req.body;

  console.log('Données reçues pour mise à jour profil:', {
    is_pro,
    categorie_pro,
    type_is_pro: typeof is_pro,
    type_categorie_pro: typeof categorie_pro
  });

  try {
    // Check if username is taken (if updating username)
    if (username) {
      const usernameCheck = await db.query(
        'SELECT id FROM utilisateurs WHERE username = $1 AND id != $2',
        [username, req.user.id]
      );
      if (usernameCheck.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Ce nom d\'utilisateur est déjà pris'
        });
      }
    }

    // Build update query dynamically
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (nom !== undefined) {
      updateFields.push(`nom = $${paramCount}`);
      values.push(nom);
      paramCount++;
    }
    if (prenom !== undefined) {
      updateFields.push(`prenom = $${paramCount}`);
      values.push(prenom);
      paramCount++;
    }
    if (bio !== undefined) {
      updateFields.push(`bio = $${paramCount}`);
      values.push(bio);
      paramCount++;
    }
    if (pays !== undefined) {
      updateFields.push(`pays = $${paramCount}`);
      values.push(pays);
      paramCount++;
    }
    if (sexe !== undefined) {
      updateFields.push(`sexe = $${paramCount}`);
      values.push(sexe);
      paramCount++;
    }
    if (username !== undefined) {
      updateFields.push(`username = $${paramCount}`);
      values.push(username);
      paramCount++;
    }
    if (date_de_naissance !== undefined) {
      updateFields.push(`date_de_naissance = $${paramCount}`);
      values.push(date_de_naissance);
      paramCount++;
    }
    if (is_pro !== undefined) {
      updateFields.push(`is_pro = $${paramCount}`);
      values.push(is_pro);
      paramCount++;
    }
    if (categorie_pro !== undefined) {
      updateFields.push(`categorie_pro = $${paramCount}`);
      values.push(categorie_pro);
      paramCount++;
    }
    if (photo !== undefined) {
      updateFields.push(`photo = $${paramCount}`);
      values.push(photo);
      paramCount++;
    }

    if (updateFields.length === 0) {
      // Si le champ photo est présent dans le body, on force la mise à jour
      if (photo !== undefined) {
        updateFields.push(`photo = $${paramCount}`);
        values.push(photo);
        paramCount++;
      }
      if (updateFields.length === 0) {
        console.log('⚠️ Aucun champ détecté pour mise à jour. Champs reçus:', {
          nom, prenom, bio, pays, sexe, username, date_de_naissance, is_pro, categorie_pro, photo
        });
        return res.status(400).json({
          success: false,
          message: 'Aucune donnée à mettre à jour'
        });
      }
    }

    // Update full_name if nom or prenom changed
    if (nom !== undefined || prenom !== undefined) {
      const currentUser = await db.query(
        'SELECT nom, prenom FROM utilisateurs WHERE id = $1',
        [req.user.id]
      );
      const currentNom = nom !== undefined ? nom : currentUser.rows[0].nom;
      const currentPrenom = prenom !== undefined ? prenom : currentUser.rows[0].prenom;

      updateFields.push(`full_name = $${paramCount}`);
      values.push(`${currentNom} ${currentPrenom}`);
      paramCount++;
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(req.user.id);

    const query = `
      UPDATE utilisateurs
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, nom, prenom, email, username, photo, bio, pays, sexe,
                badge_verified, is_pro, categorie_pro, created_at, updated_at
    `;

    const result = await db.query(query, values);

    res.json({
      success: true,
      message: 'Profil mis à jour avec succès',
      data: {
        user: formatUserResponse(result.rows[0])
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du profil'
    });
  }
}));

// @desc    Upload user avatar
// @route   POST /api/users/avatar
// @access  Private
router.post('/avatar', protect, uploadAvatar.single('avatar'), asyncHandler(async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni'
      });
    }

    const avatarUrl = getFileUrl(req, req.file.path);

    // Update user avatar
    const result = await db.query(
      `UPDATE utilisateurs
       SET photo = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, nom, prenom, email, username, photo, badge_verified, is_pro`,
      [avatarUrl, req.user.id]
    );

    res.json({
      success: true,
      message: 'Avatar mis à jour avec succès',
      data: {
        user: formatUserResponse(result.rows[0]),
        avatar_url: avatarUrl
      }
    });

  } catch (error) {
    console.error('Erreur upload avatar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de l\'avatar'
    });
  }
}));

// @desc    Search users
// @route   GET /api/users/search
// @access  Private
router.get('/search/:query', protect, asyncHandler(async (req, res) => {
  const { query } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'La recherche doit contenir au moins 2 caractères'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);
    const searchTerm = `%${query.trim()}%`;

    // Get blocked users to exclude from search
    const blockedUsersResult = await db.query(
      `SELECT bloque_id as user_id FROM blocages WHERE bloqueur_id = $1
       UNION
       SELECT bloqueur_id as user_id FROM blocages WHERE bloque_id = $1`,
      [req.user.id]
    );

    const blockedUserIds = blockedUsersResult.rows.map(row => row.user_id);
    const excludeClause = blockedUserIds.length > 0
      ? `AND u.id NOT IN (${blockedUserIds.map((_, i) => `$${i + 2}`).join(', ')})`
      : '';

    const queryParams = [searchTerm, ...blockedUserIds, limitNum, offset];
    const paramOffset = blockedUserIds.length + 2;

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) > 0 FROM followers
               WHERE follower_id = $1 AND following_id = u.id) as is_following
       FROM utilisateurs u
       WHERE u.id != $1
       AND (u.nom ILIKE $1 OR u.prenom ILIKE $1 OR u.username ILIKE $1 OR u.full_name ILIKE $1)
       ${excludeClause}
       ORDER BY
         CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
         CASE WHEN u.is_pro THEN 1 ELSE 2 END,
         followers_count DESC,
         u.nom, u.prenom
       LIMIT $${paramOffset} OFFSET $${paramOffset + 1}`,
      queryParams
    );

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM utilisateurs u
       WHERE u.id != $1
       AND (u.nom ILIKE $2 OR u.prenom ILIKE $2 OR u.username ILIKE $2 OR u.full_name ILIKE $2)
       ${excludeClause}`,
      [req.user.id, searchTerm, ...blockedUserIds]
    );

    const total = parseInt(countResult.rows[0].total);
    const users = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(users, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur recherche utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche'
    });
  }
}));

// @desc    Get suggested users
// @route   GET /api/users/suggestions
// @access  Private
router.get('/suggestions', protect, asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  try {
    // Get users that current user might be interested in
    // Based on: same country, not following, not blocked, active users
    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) as photos_count,
              (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as videos_count
       FROM utilisateurs u
       WHERE u.id != $1
       AND u.id NOT IN (
         SELECT following_id FROM followers WHERE follower_id = $1
       )
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       AND u.last_seen > NOW() - INTERVAL '30 days'
       ORDER BY
         CASE WHEN u.pays = (SELECT pays FROM utilisateurs WHERE id = $1) THEN 1 ELSE 2 END,
         CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
         CASE WHEN u.is_pro THEN 1 ELSE 2 END,
         followers_count DESC,
         RANDOM()
       LIMIT $2`,
      [req.user.id, parseInt(limit)]
    );

    const users = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      data: {
        suggestions: users
      }
    });

  } catch (error) {
    console.error('Erreur suggestions utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des suggestions'
    });
  }
}));

// @desc    Block/Unblock user
// @route   POST /api/users/:userId/block
// @access  Private
router.post('/:userId/block', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  if (userId === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Vous ne pouvez pas vous bloquer vous-même'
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

    // Check if already blocked
    const existingBlock = await db.query(
      'SELECT id FROM blocages WHERE bloqueur_id = $1 AND bloque_id = $2',
      [req.user.id, userId]
    );

    if (existingBlock.rows.length > 0) {
      // Unblock user
      await db.query(
        'DELETE FROM blocages WHERE bloqueur_id = $1 AND bloque_id = $2',
        [req.user.id, userId]
      );

      res.json({
        success: true,
        message: 'Utilisateur débloqué',
        data: { blocked: false }
      });
    } else {
      // Block user
      await db.query(
        'INSERT INTO blocages (bloqueur_id, bloque_id) VALUES ($1, $2)',
        [req.user.id, userId]
      );

      // Remove any follow relationships
      await db.query(
        'DELETE FROM followers WHERE (follower_id = $1 AND following_id = $2) OR (follower_id = $2 AND following_id = $1)',
        [req.user.id, userId]
      );

      res.json({
        success: true,
        message: 'Utilisateur bloqué',
        data: { blocked: true }
      });
    }

  } catch (error) {
    console.error('Erreur blocage utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du blocage/déblocage'
    });
  }
}));

// @desc    Get blocked users
// @route   GET /api/users/blocked
// @access  Private
router.get('/blocked', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              b.date_blocage
       FROM blocages b
       JOIN utilisateurs u ON b.bloque_id = u.id
       WHERE b.bloqueur_id = $1
       ORDER BY b.date_blocage DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM blocages WHERE bloqueur_id = $1',
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const blockedUsers = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(blockedUsers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération utilisateurs bloqués:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs bloqués'
    });
  }
}));

// @desc    Get user statistics
// @route   GET /api/users/:userId/stats
// @access  Private
router.get('/:userId/stats', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  // Only allow users to see their own detailed stats
  if (userId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Accès refusé'
    });
  }

  try {
    const result = await db.query(
      `SELECT
         (SELECT COUNT(*) FROM followers WHERE following_id = $1) as followers_count,
         (SELECT COUNT(*) FROM followers WHERE follower_id = $1) as following_count,
         (SELECT COUNT(*) FROM photos WHERE utilisateur_id = $1) as photos_count,
         (SELECT COUNT(*) FROM videos WHERE utilisateur_id = $1) as videos_count,
         (SELECT COUNT(*) FROM stories WHERE user_id = $1) as stories_count,
         (SELECT COALESCE(SUM(view_count), 0) FROM photos WHERE utilisateur_id = $1) as total_photo_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM videos WHERE utilisateur_id = $1) as total_video_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM stories WHERE user_id = $1) as total_story_views,
         (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1) as total_profile_views,
         (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 AND view_week = DATE_TRUNC('week', CURRENT_DATE)) as weekly_profile_views,
         (SELECT COUNT(*) FROM votes WHERE voted_for_id = $1 AND vote_month = DATE_TRUNC('month', CURRENT_DATE)::DATE) as monthly_votes,
         (SELECT COUNT(*) FROM notifications WHERE recipient_id = $1 AND is_read = false) as unread_notifications,
         (SELECT COUNT(*) FROM products WHERE user_id = $1) as products_count`,
      [userId]
    );

    const stats = result.rows[0];

    res.json({
      success: true,
      data: {
        stats: {
          ...stats,
          total_views: parseInt(stats.total_photo_views) + parseInt(stats.total_video_views) + parseInt(stats.total_story_views)
        }
      }
    });

  } catch (error) {
    console.error('Erreur statistiques utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
}));

module.exports = router;