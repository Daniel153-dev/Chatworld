const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();
const db = require('../config/database');
const { protect } = require('../middleware/auth');
const { calculatePagination } = require('../utils/helpers');

// @desc    Get videos from followed users and their co-authors (for Abonnement tab)
// @route   GET /api/abonnement/videos
// @access  Private
router.get('/videos', protect, asyncHandler(async (req, res) => {
  console.log('🎥 [ABONNEMENT VIDEOS] Route appelée par user:', req.user?.id);
  const { page = 1, limit = 10 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // 1. Récupérer les IDs des utilisateurs suivis
    const followersResult = await db.query(
      'SELECT following_id FROM followers WHERE follower_id = $1',
      [req.user.id]
    );
    const followedUserIds = followersResult.rows.map(row => row.following_id);

    if (followedUserIds.length === 0) {
      console.log('ℹ️ [ABONNEMENT VIDEOS] L\'utilisateur ne suit personne');
      return res.json({
        success: true,
        videos: [],
        total: 0,
        message: "Vous ne suivez personne pour le moment."
      });
    }

    // 2. Récupérer les vidéos des utilisateurs suivis + leurs co-auteurs
    const videosQuery = `
      SELECT
        v.*,
        u.id as utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo as user_photo,
        u.badge_verified,
        co_author.nom as co_author_nom,
        co_author.prenom as co_author_prenom,
        co_author.username as co_author_username,
        co_author.photo as co_author_photo,
        (SELECT COUNT(*) FROM commentaires WHERE video_id = v.id) as comment_count
      FROM videos v
      JOIN utilisateurs u ON v.utilisateur_id = u.id
      LEFT JOIN utilisateurs co_author ON v.co_author_id = co_author.id
      WHERE (
        -- 1. Vidéos des utilisateurs suivis
        v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 2. Vidéos où un utilisateur suivi est co-auteur
        v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 3. Vidéos où l'utilisateur principal collabore avec un suivi
        (v.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
      )
      AND v.utilisateur_id NOT IN (
        SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
        UNION
        SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
      )
      ORDER BY v.date_creation DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM videos v
      WHERE (
        v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        (v.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
      )
      AND v.utilisateur_id NOT IN (
        SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
        UNION
        SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
      )
    `;

    const [videosResult, countResult] = await Promise.all([
      db.query(videosQuery, [req.user.id, limitNum, offset]),
      db.query(countQuery, [req.user.id])
    ]);

    const videos = videosResult.rows.map(video => ({
      ...video,
      type: 'video',
      urls: video.url ? [video.url] : [],
    }));

    const total = parseInt(countResult.rows[0]?.total) || 0;

    console.log(`✅ [ABONNEMENT VIDEOS] ${videos.length} vidéos récupérées`);

    res.json({
      success: true,
      videos,
      total,
      hasMore: videos.length === limitNum,
    });

  } catch (error) {
    console.error('❌ [ABONNEMENT VIDEOS] Erreur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des vidéos des abonnements'
    });
  }
}));

// @desc    Get photos from followed users and their co-authors (for Abonnement tab)
// @route   GET /api/abonnement/photos
// @access  Private
router.get('/photos', protect, asyncHandler(async (req, res) => {
  console.log('📸 [ABONNEMENT PHOTOS] Route appelée par user:', req.user?.id);
  const { page = 1, limit = 10 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // 1. Récupérer les IDs des utilisateurs suivis
    const followersResult = await db.query(
      'SELECT following_id FROM followers WHERE follower_id = $1',
      [req.user.id]
    );
    const followedUserIds = followersResult.rows.map(row => row.following_id);

    if (followedUserIds.length === 0) {
      console.log('ℹ️ [ABONNEMENT PHOTOS] L\'utilisateur ne suit personne');
      return res.json({
        success: true,
        photos: [],
        total: 0,
        message: "Vous ne suivez personne pour le moment."
      });
    }

    // 2. Récupérer les photos des utilisateurs suivis + leurs co-auteurs
    const photosQuery = `
      SELECT
        p.*,
        u.id as utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo as user_photo,
        u.badge_verified,
        co_author.nom as co_author_nom,
        co_author.prenom as co_author_prenom,
        co_author.username as co_author_username,
        co_author.photo as co_author_photo,
        (SELECT COUNT(*) FROM commentaires WHERE photo_id = p.id) as comment_count
      FROM photos p
      JOIN utilisateurs u ON p.utilisateur_id = u.id
      LEFT JOIN utilisateurs co_author ON p.co_author_id = co_author.id
      WHERE (
        -- 1. Photos des utilisateurs suivis
        p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 2. Photos où un utilisateur suivi est co-auteur
        p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 3. Photos où l'utilisateur principal collabore avec un suivi
        (p.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
      )
      AND p.utilisateur_id NOT IN (
        SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
        UNION
        SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
      )
      ORDER BY p.date_creation DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM photos p
      WHERE (
        p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        (p.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
      )
      AND p.utilisateur_id NOT IN (
        SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
        UNION
        SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
      )
    `;

    const [photosResult, countResult] = await Promise.all([
      db.query(photosQuery, [req.user.id, limitNum, offset]),
      db.query(countQuery, [req.user.id])
    ]);

    const photos = photosResult.rows.map(photo => ({
      ...photo,
      type: 'photo',
      urls: photo.urls || [photo.url],
    }));

    const total = parseInt(countResult.rows[0]?.total) || 0;

    console.log(`✅ [ABONNEMENT PHOTOS] ${photos.length} photos récupérées`);

    res.json({
      success: true,
      photos,
      total,
      hasMore: photos.length === limitNum,
    });

  } catch (error) {
    console.error('❌ [ABONNEMENT PHOTOS] Erreur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des photos des abonnements'
    });
  }
}));

module.exports = router;
