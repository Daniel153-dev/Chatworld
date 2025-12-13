const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  isValidUUID,
  checkUserBlocked,
  formatUserResponse
} = require('../utils/helpers');

// @desc    Follow/Unfollow user
// @route   POST /api/follows/:userId
// @access  Private
router.post('/:userId', protect, asyncHandler(async (req, res) => {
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
      message: 'Vous ne pouvez pas vous suivre vous-même'
    });
  }

  try {
    // Check if user exists
    const userExists = await db.query(
      'SELECT id, nom, prenom, username FROM utilisateurs WHERE id = $1',
      [userId]
    );

    if (userExists.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const targetUser = userExists.rows[0];

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, userId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible de suivre cet utilisateur'
      });
    }

    // Check if already following
    const existingFollow = await db.query(
      'SELECT id FROM followers WHERE follower_id = $1 AND following_id = $2',
      [req.user.id, userId]
    );

    if (existingFollow.rows.length > 0) {
      // Unfollow
      await db.query(
        'DELETE FROM followers WHERE follower_id = $1 AND following_id = $2',
        [req.user.id, userId]
      );

      // Update user relations
      await db.query(
        `INSERT INTO user_relations (follower_id, following_id, status)
         VALUES ($1, $2, 'not_following')
         ON CONFLICT (follower_id, following_id)
         DO UPDATE SET status = 'not_following'`,
        [req.user.id, userId]
      );

      res.json({
        success: true,
        message: 'Utilisateur non suivi',
        data: {
          following: false,
          user: targetUser
        }
      });
    } else {
      // Follow
      await db.query(
        'INSERT INTO followers (follower_id, following_id) VALUES ($1, $2)',
        [req.user.id, userId]
      );

      // Update user relations
      await db.query(
        `INSERT INTO user_relations (follower_id, following_id, status)
         VALUES ($1, $2, 'following')
         ON CONFLICT (follower_id, following_id)
         DO UPDATE SET status = 'following'`,
        [req.user.id, userId]
      );

      // Create notification
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content)
         VALUES ($1, $2, 'follow', 'Vous suit maintenant')`,
        [userId, req.user.id]
      );

      res.json({
        success: true,
        message: 'Utilisateur suivi',
        data: {
          following: true,
          user: targetUser
        }
      });
    }

  } catch (error) {
    console.error('Erreur follow/unfollow:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'opération'
    });
  }
}));

// @desc    Get user followers
// @route   GET /api/follows/:userId/followers
// @access  Private
router.get('/:userId/followers', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked
    if (userId !== req.user.id) {
      const isBlocked = await checkUserBlocked(db, req.user.id, userId);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays, f.date_creation,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) > 0 FROM followers
               WHERE follower_id = $1 AND following_id = u.id) as is_following
       FROM followers f
       JOIN utilisateurs u ON f.follower_id = u.id
       WHERE f.following_id = $2
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY f.date_creation DESC
       LIMIT $3 OFFSET $4`,
      [req.user.id, userId, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM followers f
       JOIN utilisateurs u ON f.follower_id = u.id
       WHERE f.following_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )`,
      [userId, req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const followers = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(followers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération followers:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des followers'
    });
  }
}));

// @desc    Get user following
// @route   GET /api/follows/:userId/following
// @access  Private
router.get('/:userId/following', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked
    if (userId !== req.user.id) {
      const isBlocked = await checkUserBlocked(db, req.user.id, userId);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays, f.date_creation,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) > 0 FROM followers
               WHERE follower_id = $1 AND following_id = u.id) as is_following
       FROM followers f
       JOIN utilisateurs u ON f.following_id = u.id
       WHERE f.follower_id = $2
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY f.date_creation DESC
       LIMIT $3 OFFSET $4`,
      [req.user.id, userId, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM followers f
       JOIN utilisateurs u ON f.following_id = u.id
       WHERE f.follower_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )`,
      [userId, req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const following = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(following, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération following:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des abonnements'
    });
  }
}));

// @desc    Check follow status
// @route   GET /api/follows/:userId/status
// @access  Private
router.get('/:userId/status', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  if (userId === req.user.id) {
    return res.json({
      success: true,
      data: {
        is_following: false,
        is_followed_by: false,
        is_self: true
      }
    });
  }

  try {
    // Check if current user follows target user
    const isFollowing = await db.query(
      'SELECT COUNT(*) as count FROM followers WHERE follower_id = $1 AND following_id = $2',
      [req.user.id, userId]
    );

    // Check if target user follows current user
    const isFollowedBy = await db.query(
      'SELECT COUNT(*) as count FROM followers WHERE follower_id = $1 AND following_id = $2',
      [userId, req.user.id]
    );

    // Check if blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, userId);

    res.json({
      success: true,
      data: {
        is_following: parseInt(isFollowing.rows[0].count) > 0,
        is_followed_by: parseInt(isFollowedBy.rows[0].count) > 0,
        is_blocked: isBlocked,
        is_self: false
      }
    });

  } catch (error) {
    console.error('Erreur vérification statut follow:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du statut'
    });
  }
}));

// @desc    Check if following user (simplified)
// @route   GET /api/follows/check/:userId
// @access  Private
router.get('/check/:userId', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  if (userId === req.user.id) {
    return res.json({
      success: true,
      data: {
        isFollowing: false
      }
    });
  }

  try {
    // Check if current user follows target user
    const result = await db.query(
      'SELECT COUNT(*) as count FROM followers WHERE follower_id = $1 AND following_id = $2',
      [req.user.id, userId]
    );

    const isFollowing = parseInt(result.rows[0].count) > 0;

    res.json({
      success: true,
      data: {
        isFollowing
      }
    });
  } catch (err) {
    console.error('Error checking follow status:', err);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du statut de suivi'
    });
  }
}));

// @desc    Get mutual followers
// @route   GET /api/follows/:userId/mutual
// @access  Private
router.get('/:userId/mutual', protect, asyncHandler(async (req, res) => {
  console.log('[MUTUAL FOLLOWERS] userId param:', req.params.userId, '| req.user.id:', req.user.id);
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  if (userId === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'Impossible de trouver des followers mutuels avec soi-même'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Trouve les utilisateurs qui se suivent mutuellement avec req.user.id
    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count
       FROM utilisateurs u
       WHERE u.id != $1
         AND EXISTS (
           SELECT 1 FROM followers f1 WHERE f1.follower_id = $1 AND f1.following_id = u.id
         )
         AND EXISTS (
           SELECT 1 FROM followers f2 WHERE f2.follower_id = u.id AND f2.following_id = $1
         )
         AND u.id NOT IN (
           SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
           UNION
           SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
         )
       ORDER BY u.nom, u.prenom
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM utilisateurs u
       WHERE u.id != $1
         AND EXISTS (
           SELECT 1 FROM followers f1 WHERE f1.follower_id = $1 AND f1.following_id = u.id
         )
         AND EXISTS (
           SELECT 1 FROM followers f2 WHERE f2.follower_id = u.id AND f2.following_id = $1
         )
         AND u.id NOT IN (
           SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
           UNION
           SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
         )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const mutualFollowers = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(mutualFollowers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération followers mutuels:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des followers mutuels'
    });
  }
}));

// @desc    Remove follower
// @route   DELETE /api/follows/follower/:userId
// @access  Private
router.delete('/follower/:userId', protect, asyncHandler(async (req, res) => {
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
      message: 'Vous ne pouvez pas vous retirer de vos propres followers'
    });
  }

  try {
    // Check if user is actually following
    const existingFollow = await db.query(
      'SELECT id FROM followers WHERE follower_id = $1 AND following_id = $2',
      [userId, req.user.id]
    );

    if (existingFollow.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cet utilisateur ne vous suit pas'
      });
    }

    // Remove follower
    await db.query(
      'DELETE FROM followers WHERE follower_id = $1 AND following_id = $2',
      [userId, req.user.id]
    );

    // Update user relations
    await db.query(
      `INSERT INTO user_relations (follower_id, following_id, status)
       VALUES ($1, $2, 'not_following')
       ON CONFLICT (follower_id, following_id)
       DO UPDATE SET status = 'not_following'`,
      [userId, req.user.id]
    );

    res.json({
      success: true,
      message: 'Follower retiré avec succès'
    });

  } catch (error) {
    console.error('Erreur retrait follower:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du retrait du follower'
    });
  }
}));

// @desc    Get follow suggestions
// @route   GET /api/follows/suggestions
// @access  Private
router.get('/suggestions', protect, asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  try {
    // Get users that current user might want to follow
    // Based on: mutual followers, same country, similar interests, not following, not blocked
    const result = await db.query(
      `SELECT DISTINCT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (
                SELECT COUNT(*)
                FROM followers f1
                JOIN followers f2 ON f1.following_id = f2.following_id
                WHERE f1.follower_id = $1 AND f2.follower_id = u.id
              ) as mutual_followers_count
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
         mutual_followers_count DESC,
         CASE WHEN u.pays = (SELECT pays FROM utilisateurs WHERE id = $1) THEN 1 ELSE 2 END,
         CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
         CASE WHEN u.is_pro THEN 1 ELSE 2 END,
         followers_count DESC,
         RANDOM()
       LIMIT $2`,
      [req.user.id, parseInt(limit)]
    );

    const suggestions = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      data: {
        suggestions
      }
    });

  } catch (error) {
    console.error('Erreur suggestions follow:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des suggestions'
    });
  }
}));

// @desc    Get follow activity
// @route   GET /api/follows/activity
// @access  Private
router.get('/activity', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Get recent follow activity from people user follows
    const result = await db.query(
      `SELECT f.*,
              follower.nom as follower_nom, follower.prenom as follower_prenom,
              follower.username as follower_username, follower.photo as follower_photo,
              following.nom as following_nom, following.prenom as following_prenom,
              following.username as following_username, following.photo as following_photo
       FROM followers f
       JOIN utilisateurs follower ON f.follower_id = follower.id
       JOIN utilisateurs following ON f.following_id = following.id
       WHERE f.follower_id IN (
         SELECT following_id FROM followers WHERE follower_id = $1
       )
       AND f.follower_id != $1
       AND f.following_id != $1
       AND f.date_creation > NOW() - INTERVAL '7 days'
       AND f.follower_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       AND f.following_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY f.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM followers f
       WHERE f.follower_id IN (
         SELECT following_id FROM followers WHERE follower_id = $1
       )
       AND f.follower_id != $1
       AND f.following_id != $1
       AND f.date_creation > NOW() - INTERVAL '7 days'
       AND f.follower_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       AND f.following_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const activities = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(activities, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur activité follow:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'activité'
    });
  }
}));

module.exports = router;