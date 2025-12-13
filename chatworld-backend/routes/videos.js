const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadPhoto, uploadVideoMemory, uploadVideoWithThumbnailMemory } = require('../middleware/upload');
const { uploadToWasabi } = require('../services/wasabiService');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Upload video
// @route   POST /api/videos
// @access  Private
router.post('/', protect, uploadVideoWithThumbnailMemory.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }]), [
  body('description').optional().isLength({ max: 2000 }).withMessage('La description ne peut pas dépasser 2000 caractères'),
  body('co_author_id').optional().isUUID().withMessage('ID co-auteur invalide'),
  body('thumbnail_text').optional().isLength({ max: 100 }).withMessage('Le texte de miniature ne peut pas dépasser 100 caractères'),
  body('thumbnail_text_position').optional().isJSON().withMessage('Position du texte invalide')
], asyncHandler(async (req, res) => {
  console.log('🎥 [API] Début upload vidéo...');
  console.log('🎥 [API] Données reçues:', {
    user: req.user?.id,
    videoFile: req.files?.video ? `${req.files.video[0].originalname} (${req.files.video[0].size} bytes)` : 'Aucune vidéo',
    thumbnailFile: req.files?.thumbnail ? `${req.files.thumbnail[0].originalname} (${req.files.thumbnail[0].size} bytes)` : 'Aucune miniature',
    body: req.body
  });

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ [API] Erreurs de validation:', errors.array());
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  if (!req.files || !req.files.video || !req.files.video[0]) {
    console.log('❌ [API] Aucune vidéo fournie');
    return res.status(400).json({
      success: false,
      message: 'Aucune vidéo fournie'
    });
  }

  const { description, co_author_id, thumbnail_text, thumbnail_text_position } = req.body;
  console.log('🎥 [API] Paramètres traités:', { description, co_author_id, thumbnail_text, thumbnail_text_position });

  try {
    // Verify co-author exists if provided
    if (co_author_id) {
      const coAuthorExists = await db.query(
        'SELECT id FROM utilisateurs WHERE id = $1',
        [co_author_id]
      );
      if (coAuthorExists.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Co-auteur non trouvé'
        });
      }
    }

    // Parse thumbnail text position if provided
    let textPosition = null;
    if (thumbnail_text_position) {
      try {
        textPosition = JSON.parse(thumbnail_text_position);
      } catch (e) {
        return res.status(400).json({
          success: false,
          message: 'Position du texte invalide'
        });
      }
    }

    console.log('🚀 Upload vidéo et miniature vers Wasabi...');

    const videoFile = req.files.video[0];
    const thumbnailFile = req.files.thumbnail ? req.files.thumbnail[0] : null;
    
    let videoUrl;
    let thumbnailUrl = null;
    const timestamp = Date.now();
    const videoFileName = `videos/${req.user.id}/${timestamp}.mp4`;

    try {
      console.log('📹 Upload vidéo vers Wasabi...');
      const videoWasabiResult = await uploadToWasabi(
        videoFile.buffer,
        videoFileName,
        videoFile.mimetype,
        null // Utilise le bucket par défaut (filactualiter)
      );

      if (videoWasabiResult.success) {
        videoUrl = videoWasabiResult.url;
        console.log('✅ Vidéo uploadée vers Wasabi:', videoWasabiResult.url);
      } else {
        throw new Error('Upload Wasabi vidéo échoué');
      }

      // Upload miniature si fournie
      if (thumbnailFile) {
        console.log('🖼️ Upload miniature vers Wasabi...');
        const thumbnailFileName = `thumbnails/${req.user.id}/${timestamp}_thumbnail.jpg`;
        
        const thumbnailWasabiResult = await uploadToWasabi(
          thumbnailFile.buffer,
          thumbnailFileName,
          thumbnailFile.mimetype,
          null // Utilise le bucket par défaut (filactualiter)
        );

        if (thumbnailWasabiResult.success) {
          thumbnailUrl = thumbnailWasabiResult.url;
          console.log('✅ Miniature uploadée vers Wasabi:', thumbnailWasabiResult.url);
        } else {
          console.log('⚠️ Échec upload miniature, continuant sans miniature...');
        }
      } else {
        console.log('ℹ️ Aucune miniature fournie');
      }

    } catch (wasabiError) {
      console.error('❌ Erreur upload Wasabi vidéo:', wasabiError.message);
      // Fallback vers stockage local - sauvegarder le buffer sur disque
      const fs = require('fs');
      const path = require('path');
      const uploadDir = 'uploads/videos/';
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const filename = uniqueSuffix + '.mp4';
      const localFilePath = path.join(uploadDir, filename);

      try {
        fs.writeFileSync(localFilePath, videoFile.buffer);
        videoUrl = getFileUrl(req, localFilePath);
        console.log('🔄 Fallback vers stockage local:', videoUrl);
      } catch (localError) {
        console.error('❌ Erreur fallback local:', localError.message);
        // En dernière chance, utiliser une URL placeholder
        videoUrl = `/uploads/videos/placeholder_${Date.now()}.mp4`;
      }
    }

    console.log('💾 [API] Sauvegarde vidéo en base de données...');
    console.log('💾 [API] Paramètres d\'insertion:', {
      userId: req.user.id,
      videoUrl,
      description: cleanTextContent(description),
      co_author_id: co_author_id || null,
      thumbnail_text: thumbnail_text || null,
      textPosition
    });

    const result = await db.query(
      `INSERT INTO videos (utilisateur_id, url, description, co_author_id,
                          thumbnail_text, thumbnail_text_position, thumbnail_url, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        req.user.id,
        videoUrl,
        cleanTextContent(description),
        co_author_id || null,
        thumbnail_text || null,
        textPosition,
        thumbnailUrl, // URL de la miniature uploadée vers Wasabi
        null, // Width - can be extracted from video metadata
        null  // Height - can be extracted from video metadata
      ]
    );

    const video = result.rows[0];
    console.log('✅ [API] Vidéo sauvegardée avec succès:', {
      id: video.id,
      url: video.url,
      description: video.description,
      thumbnail_url: video.thumbnail_url
    });

    // Create collaboration request if co-author is specified
    if (co_author_id && co_author_id !== req.user.id) {
      await db.query(
        `INSERT INTO collaboration_requests (video_id, requester_id, requested_co_author_id)
         VALUES ($1, $2, $3)`,
        [video.id, req.user.id, co_author_id]
      );

      // Create notification for co-author
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'collaboration_request', 'Vous a invité à collaborer sur une vidéo', $3)`,
        [co_author_id, req.user.id, video.id]
      );
    }

    console.log('🎉 [API] Upload vidéo terminé avec succès');
    res.status(201).json({
      success: true,
      message: 'Vidéo uploadée avec succès',
      data: {
        video
      }
    });

  } catch (error) {
    console.error('❌ [API] Erreur upload vidéo:', error);
    console.error('❌ [API] Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de la vidéo',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}));

// @desc    Get videos feed
// @route   GET /api/videos/feed
// @access  Private
router.get('/feed', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Show ALL videos from ALL users (removed following filter)
    const whereClause = `WHERE 1=1`;

    // Get videos from followed users and own videos, or all public videos if not following anyone
    const result = await db.query(
      `SELECT v.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE video_id = v.id) as comment_count
       FROM videos v
       JOIN utilisateurs u ON v.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON v.co_author_id = co_author.id
       ${whereClause}
       AND v.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY
         CASE WHEN v.is_sponsored AND v.sponsored_until > NOW() THEN 1 ELSE 2 END,
         v.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM videos v
       ${whereClause}
       AND v.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const videos = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(videos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération feed vidéos:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du feed'
    });
  }
}));

// @desc    Get all videos from all users (without following filter)
// @route   GET /api/videos/all
// @access  Private
router.get('/all', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Get ALL videos from ALL users (without following filter)
    const result = await db.query(
      `SELECT v.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE video_id = v.id) as comment_count
       FROM videos v
       JOIN utilisateurs u ON v.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON v.co_author_id = co_author.id
       WHERE v.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY
         CASE WHEN v.is_sponsored AND v.sponsored_until > NOW() THEN 1 ELSE 2 END,
         v.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM videos v
       WHERE v.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const videos = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(videos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération toutes les vidéos:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de toutes les vidéos'
    });
  }
}));

// @desc    Get user videos
// @route   GET /api/videos/user/:userId
// @access  Public
router.get('/user/:userId', optionalAuth, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  console.log(`🎥 [API] Récupération des vidéos pour userId: ${userId}, page: ${page}, limit: ${limit}`);

  if (!isValidUUID(userId)) {
    console.log(`❌ [API] ID utilisateur invalide: ${userId}`);
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked (but not if viewing own profile)
    if (req.user && req.user.id !== userId) {
      const isBlocked = await checkUserBlocked(db, req.user.id, userId);
      if (isBlocked) {
        console.log(`🚫 [API] Utilisateur bloqué: ${req.user.id} -> ${userId}`);
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);
    console.log(`📊 [API] Pagination: limit=${limitNum}, offset=${offset}`);

    const result = await db.query(
      `SELECT v.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE video_id = v.id) as comment_count
       FROM videos v
       JOIN utilisateurs u ON v.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON v.co_author_id = co_author.id
       WHERE v.utilisateur_id = $1
       ORDER BY v.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [userId, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM videos WHERE utilisateur_id = $1',
      [userId]
    );

    const total = parseInt(countResult.rows[0].total);

    // Traiter les vidéos pour ajouter les URLs de thumbnails
    const videos = result.rows.map(video => {
      // Construire l'URL de la miniature basée sur l'URL de la vidéo
      const videoUrl = video.urls && video.urls.length > 0 ? video.urls[0] : video.url;
      let thumbnailUrl = video.thumbnail_url;

      if (!thumbnailUrl && videoUrl && videoUrl.includes('filactualiter')) {
        // Extraire le nom du fichier et créer l'URL de la miniature
        const fileName = videoUrl.split('/').pop();
        if (fileName) {
          const nameWithoutExtension = fileName.replace(/\.[^/.]+$/, "");
          thumbnailUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/thumbnails/${nameWithoutExtension}_thumbnail.jpg`;
        }
      }

      return {
        ...video,
        thumbnail_url: thumbnailUrl || null  // Pas de fallback, géré dans le frontend
      };
    });

    console.log(`✅ [API] Vidéos trouvées: ${videos.length}/${total} pour userId: ${userId}`);

    res.json({
      success: true,
      ...formatPaginationResponse(videos, total, page, limitNum)
    });

  } catch (error) {
    console.error('❌ [API] Erreur récupération vidéos utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des vidéos'
    });
  }
}));

// @desc    Get videos from followed users only (for Abonnement tab)
// @route   GET /api/videos/following
// @access  Private
router.get('/following', protect, asyncHandler(async (req, res) => {
  console.log('🎥 [FOLLOWING] Route /videos/following appelée par user:', req.user?.id);
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Debug: Check followers first
    const followersCheck = await db.query(
      'SELECT following_id, u.username FROM followers f INNER JOIN utilisateurs u ON f.following_id = u.id WHERE follower_id = $1',
      [req.user.id]
    );
    console.log('🎥 [DEBUG] User following:', followersCheck.rows.length, 'utilisateurs:', 
      followersCheck.rows.map(r => `${r.username} (${r.following_id})`));

    // Get videos from users that the current user follows + extended collaborations
    const videosQuery = `
      SELECT DISTINCT
        v.id, v.url, v.description, v.date_creation, v.co_author_id,
        0 as like_count, v.comment_count, v.view_count,
        u.id as utilisateur_id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
        -- Co-author information
        ca.nom as co_author_nom, ca.prenom as co_author_prenom,
        ca.username as co_author_username, ca.photo as co_author_photo
      FROM videos v
      INNER JOIN utilisateurs u ON v.utilisateur_id = u.id
      LEFT JOIN utilisateurs ca ON v.co_author_id = ca.id
      WHERE (
        -- 1. Vidéos de mes abonnements (utilisateur principal)
        v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 2. Vidéos où mes abonnements sont co-auteurs
        v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 3. Vidéos où l'utilisateur principal collabore avec mes abonnements
        (v.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
        OR
        -- 4. Vidéos où le co-auteur collabore avec mes abonnements (utilisateur principal suivi)
        (v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IS NOT NULL)
      )
      ORDER BY v.date_creation DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(DISTINCT v.id) as total
      FROM videos v
      WHERE (
        v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        (v.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
        OR
        (v.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND v.co_author_id IS NOT NULL)
      )
    `;

    const [videosResult, countResult] = await Promise.all([
      db.query(videosQuery, [req.user.id, limitNum, offset]),
      db.query(countQuery, [req.user.id])
    ]);

    const videos = videosResult.rows.map(video => ({
      id: video.id,
      url: video.url, // Maintenant directement depuis la colonne url
      description: video.description,
      date_creation: video.date_creation,
      comment_count: parseInt(video.comment_count) || 0,
      view_count: parseInt(video.view_count) || 0,
      type: 'video',
      utilisateur_id: video.utilisateur_id,
      utilisateur: {
        id: video.utilisateur_id,
        nom: video.nom,
        prenom: video.prenom,
        username: video.username,
        photo: video.photo,
        badge_verified: video.badge_verified
      },
      // Informations de co-auteur
      co_author_id: video.co_author_id,
      co_author_nom: video.co_author_nom,
      co_author_prenom: video.co_author_prenom,
      co_author_username: video.co_author_username,
      co_author_photo: video.co_author_photo
    }));

    const total = parseInt(countResult.rows[0]?.total) || 0;

    console.log(`✅ Vidéos étendu feed récupéré: ${videos.length}/${total} pour utilisateur ${req.user.id}`);
    console.log(`📊 [EXTENDED FEED] Comprend:`);
    console.log(`   - Vidéos de mes abonnements (utilisateur principal)`);
    console.log(`   - Vidéos où mes abonnements sont co-auteurs`);
    console.log(`   - Vidéos où d'autres collaborent avec mes abonnements`);

    res.json({
      success: true,
      videos,
      ...formatPaginationResponse(videos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération vidéos des abonnements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des vidéos des abonnements'
    });
  }
}));

// @desc    Get single video
// @route   GET /api/videos/:videoId
// @access  Public
router.get('/:videoId', optionalAuth, asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT v.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE video_id = v.id) as comment_count
       FROM videos v
       JOIN utilisateurs u ON v.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON v.co_author_id = co_author.id
       WHERE v.id = $1`,
      [videoId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    const video = result.rows[0];

    // Check if users are blocked
    if (req.user) {
      const isBlocked = await checkUserBlocked(db, req.user.id, video.utilisateur_id);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    // Increment view count
    await db.query(
      'UPDATE videos SET view_count = view_count + 1 WHERE id = $1',
      [videoId]
    );

    res.json({
      success: true,
      data: {
        video: {
          ...video,
          view_count: video.view_count + 1
        }
      }
    });

  } catch (error) {
    console.error('Erreur récupération vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la vidéo'
    });
  }
}));

// @desc    Add comment to video
// @route   POST /api/videos/:videoId/comments
// @access  Private
router.post('/:videoId/comments', protect, [
  body('contenu').trim().isLength({ min: 1, max: 1000 }).withMessage('Le commentaire doit contenir entre 1 et 1000 caractères'),
  body('parent_id').optional().isUUID().withMessage('ID parent invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Commentaire invalide',
      errors: errors.array()
    });
  }

  const { videoId } = req.params;
  const { contenu, parent_id } = req.body;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    // Check if video exists
    const videoResult = await db.query(
      'SELECT utilisateur_id FROM videos WHERE id = $1',
      [videoId]
    );

    if (videoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    const videoOwnerId = videoResult.rows[0].utilisateur_id;

    // Check if parent_id exists (if provided)
    if (parent_id) {
      const parentResult = await db.query(
        'SELECT id FROM commentaires WHERE id = $1 AND video_id = $2',
        [parent_id, videoId]
      );
      
      if (parentResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Commentaire parent non trouvé'
        });
      }
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, videoOwnerId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Utilisateur bloqué'
      });
    }

    // Add comment
    const result = await db.query(
      `INSERT INTO commentaires (video_id, utilisateur_id, contenu, creator_id, parent_id)
       VALUES ($1, $2, $3, $2, $4)
       RETURNING *`,
      [videoId, req.user.id, cleanTextContent(contenu), parent_id || null]
    );

    // Update comment count
    await db.query(
      'UPDATE videos SET comment_count = comment_count + 1 WHERE id = $1',
      [videoId]
    );

    // Create notification for video owner (if not commenting on own video)
    if (videoOwnerId !== req.user.id) {
      // Créer le contenu avec un aperçu du commentaire
      const commentPreview = contenu.length > 50 ? contenu.substring(0, 50) + '...' : contenu;
      const notificationContent = `A commenté votre vidéo: "${commentPreview}"`;
      
      console.log('🔔 [NOTIFICATION] Creating notification for video comment:', {
        recipient_id: videoOwnerId,
        sender_id: req.user.id,
        sender_name: `${req.user.prenom} ${req.user.nom}`,
        type: 'comment',
        content: notificationContent,
        related_entity_id: videoId,
        comment_preview: commentPreview
      });
      
      const notificationResult = await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'comment', $3, $4)
         RETURNING *`,
        [videoOwnerId, req.user.id, notificationContent, videoId]
      );
      
      console.log('✅ [NOTIFICATION] Video comment notification created:', notificationResult.rows[0]);
    } else {
      console.log('🚫 [NOTIFICATION] Skipping notification - user commenting on own video');
    }

    // Create notification for parent comment author (if replying to a comment)
    if (parent_id) {
      console.log('🔍 [DEBUG] Checking parent comment for notification. parent_id:', parent_id);
      
      // Get the parent comment author
      const parentCommentResult = await db.query(
        'SELECT utilisateur_id FROM commentaires WHERE id = $1',
        [parent_id]
      );
      
      if (parentCommentResult.rows.length > 0) {
        const parentCommentAuthorId = parentCommentResult.rows[0].utilisateur_id;
        
        console.log('🔍 [DEBUG] Parent comment author ID:', parentCommentAuthorId);
        console.log('🔍 [DEBUG] Current user ID:', req.user.id);
        console.log('🔍 [DEBUG] Video owner ID:', videoOwnerId);
        console.log('🔍 [DEBUG] Conditions check:', {
          'not_own_comment': parentCommentAuthorId !== req.user.id,
          'not_video_owner': parentCommentAuthorId !== videoOwnerId
        });
        
        // Only notify if not replying to own comment and not the video owner (already notified)
        if (parentCommentAuthorId !== req.user.id && parentCommentAuthorId !== videoOwnerId) {
          const commentPreview = contenu.length > 50 ? contenu.substring(0, 50) + '...' : contenu;
          const replyNotificationContent = `A répondu à votre commentaire: "${commentPreview}"`;
          
          console.log('🔔 [NOTIFICATION] Creating notification for comment reply:', {
            recipient_id: parentCommentAuthorId,
            sender_id: req.user.id,
            sender_name: `${req.user.prenom} ${req.user.nom}`,
            type: 'comment_reply',
            content: replyNotificationContent,
            related_entity_id: videoId,
            parent_comment_id: parent_id,
            comment_preview: commentPreview
          });
          
          const replyNotificationResult = await db.query(
            `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
             VALUES ($1, $2, 'comment_reply', $3, $4)
             RETURNING *`,
            [parentCommentAuthorId, req.user.id, replyNotificationContent, videoId]
          );
          
          console.log('✅ [NOTIFICATION] Comment reply notification created:', replyNotificationResult.rows[0]);
        } else {
          if (parentCommentAuthorId === req.user.id) {
            console.log('🚫 [NOTIFICATION] Skipping reply notification - replying to own comment');
          } else if (parentCommentAuthorId === videoOwnerId) {
            console.log('🚫 [NOTIFICATION] Skipping reply notification - parent comment author is video owner (already notified or skipped)');
          }
        }
      } else {
        console.log('❌ [ERROR] Parent comment not found with id:', parent_id);
      }
    }

    const comment = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Commentaire ajouté avec succès',
      data: {
        comment: {
          ...comment,
          author: {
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
    console.error('Erreur ajout commentaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du commentaire'
    });
  }
}));

// @desc    Get video comments
// @route   GET /api/videos/:videoId/comments
// @access  Public
router.get('/:videoId/comments', optionalAuth, asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT c.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified
       FROM commentaires c
       JOIN utilisateurs u ON c.utilisateur_id = u.id
       WHERE c.video_id = $1
       ORDER BY 
         CASE WHEN c.parent_id IS NULL THEN c.date_creation END DESC,
         CASE WHEN c.parent_id IS NOT NULL THEN c.date_creation END ASC
       LIMIT $2 OFFSET $3`,
      [videoId, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM commentaires WHERE video_id = $1',
      [videoId]
    );

    const total = parseInt(countResult.rows[0].total);
    const comments = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(comments, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération commentaires:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des commentaires'
    });
  }
}));

// @desc    Share video
// @route   POST /api/videos/:videoId/share
// @access  Private
router.post('/:videoId/share', protect, [
  body('shared_via').optional().isIn(['link', 'message', 'social']).withMessage('Type de partage invalide')
], asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { shared_via = 'link' } = req.body;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    // Check if video exists
    const videoResult = await db.query(
      'SELECT utilisateur_id FROM videos WHERE id = $1',
      [videoId]
    );

    if (videoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    const videoOwnerId = videoResult.rows[0].utilisateur_id;

    // Check if users are blocked
    if (req.user.id !== videoOwnerId) {
      const isBlocked = await checkUserBlocked(db, req.user.id, videoOwnerId);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    // Record share
    await db.query(
      'INSERT INTO video_shares (video_id, user_id, shared_via) VALUES ($1, $2, $3)',
      [videoId, req.user.id, shared_via]
    );

    // Create notification for video owner (if not sharing own video)
    if (videoOwnerId !== req.user.id) {
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'video_share', 'A partagé votre vidéo', $3)`,
        [videoOwnerId, req.user.id, videoId]
      );
    }

    res.json({
      success: true,
      message: 'Vidéo partagée avec succès'
    });

  } catch (error) {
    console.error('Erreur partage vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du partage'
    });
  }
}));

// @desc    Delete video
// @route   DELETE /api/videos/:videoId
// @access  Private
router.delete('/:videoId', protect, asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT utilisateur_id FROM videos WHERE id = $1',
      [videoId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    const video = result.rows[0];

    // Only video owner can delete
    if (video.utilisateur_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer cette vidéo'
      });
    }

    // Delete video and related data (CASCADE will handle related records)
    await db.query('DELETE FROM videos WHERE id = $1', [videoId]);

    res.json({
      success: true,
      message: 'Vidéo supprimée avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la vidéo'
    });
  }
}));

// @desc    Report video
// @route   POST /api/videos/:videoId/report
// @access  Private
router.post('/:videoId/report', protect, [
  body('reason').notEmpty().withMessage('Raison requise')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { videoId } = req.params;
  const { reason } = req.body;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    // Check if video exists
    const videoResult = await db.query(
      'SELECT utilisateur_id FROM videos WHERE id = $1',
      [videoId]
    );

    if (videoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    const videoOwnerId = videoResult.rows[0].utilisateur_id;

    // Can't report own video
    if (videoOwnerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas signaler votre propre vidéo'
      });
    }

    // Check if already reported
    const existingReport = await db.query(
      'SELECT id FROM video_reports WHERE video_id = $1 AND reporter_id = $2',
      [videoId, req.user.id]
    );

    if (existingReport.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà signalé cette vidéo'
      });
    }

    // Create report
    await db.query(
      'INSERT INTO video_reports (video_id, reporter_id, reason) VALUES ($1, $2, $3)',
      [videoId, req.user.id, reason]
    );

    res.status(201).json({
      success: true,
      message: 'Vidéo signalée avec succès'
    });

  } catch (error) {
    console.error('Erreur signalement vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du signalement'
    });
  }
}));

// @desc    Accept collaboration request
// @route   POST /api/videos/collaboration/:requestId/accept
// @access  Private
router.post('/collaboration/:requestId/accept', protect, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID de demande invalide'
    });
  }

  try {
    // Get collaboration request
    const requestResult = await db.query(
      `SELECT cr.*, v.utilisateur_id as video_owner_id
       FROM collaboration_requests cr
       JOIN videos v ON cr.video_id = v.id
       WHERE cr.id = $1 AND cr.requested_co_author_id = $2 AND cr.status = 'pending'`,
      [requestId, req.user.id]
    );

    if (requestResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de collaboration non trouvée'
      });
    }

    const request = requestResult.rows[0];

    // Update collaboration request status
    await db.query(
      'UPDATE collaboration_requests SET status = $1 WHERE id = $2',
      ['accepted', requestId]
    );

    // Update video with co-author
    await db.query(
      'UPDATE videos SET co_author_id = $1 WHERE id = $2',
      [req.user.id, request.video_id]
    );

    // Create notification for requester
    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'collaboration_accepted', 'A accepté votre demande de collaboration', $3)`,
      [request.requester_id, req.user.id, request.video_id]
    );

    res.json({
      success: true,
      message: 'Demande de collaboration acceptée'
    });

  } catch (error) {
    console.error('Erreur acceptation collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'acceptation de la collaboration'
    });
  }
}));

// @desc    Reject collaboration request
// @route   POST /api/videos/collaboration/:requestId/reject
// @access  Private
router.post('/collaboration/:requestId/reject', protect, asyncHandler(async (req, res) => {
  const { requestId } = req.params;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID de demande invalide'
    });
  }

  try {
    // Get collaboration request
    const requestResult = await db.query(
      'SELECT * FROM collaboration_requests WHERE id = $1 AND requested_co_author_id = $2 AND status = $3',
      [requestId, req.user.id, 'pending']
    );

    if (requestResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de collaboration non trouvée'
      });
    }

    const request = requestResult.rows[0];

    // Update collaboration request status
    await db.query(
      'UPDATE collaboration_requests SET status = $1 WHERE id = $2',
      ['rejected', requestId]
    );

    // Create notification for requester
    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'collaboration_rejected', 'A refusé votre demande de collaboration', $3)`,
      [request.requester_id, req.user.id, request.video_id]
    );

    res.json({
      success: true,
      message: 'Demande de collaboration refusée'
    });

  } catch (error) {
    console.error('Erreur refus collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du refus de la collaboration'
    });
  }
}));

// @desc    Record video view (after 30 seconds of watching)
// @route   POST /api/videos/:id/view
// @access  Private
router.post('/:id/view', protect, [
  body('duree_visionnage').isInt({ min: 30 }).withMessage('Durée de visionnage minimum de 30 secondes requise')
], asyncHandler(async (req, res) => {
  console.log(`🎥 [VIEW] Enregistrement vue vidéo ${req.params.id} par user ${req.user.id}`);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Durée de visionnage invalide',
      errors: errors.array()
    });
  }

  const { id: videoId } = req.params;
  const { duree_visionnage } = req.body;
  const utilisateurId = req.user.id;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    // Vérifier que la vidéo existe
    const videoCheck = await db.query(
      'SELECT id, view_count FROM videos WHERE id = $1',
      [videoId]
    );

    if (videoCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    // Vérifier si l'utilisateur a déjà vu cette vidéo
    const existingView = await db.query(
      'SELECT id FROM video_views WHERE video_id = $1 AND utilisateur_id = $2',
      [videoId, utilisateurId]
    );

    if (existingView.rows.length > 0) {
      // L'utilisateur a déjà vu cette vidéo, on met juste à jour la durée si elle est plus longue
      await db.query(
        'UPDATE video_views SET duree_visionnage = GREATEST(duree_visionnage, $1), date_vue = NOW() WHERE video_id = $2 AND utilisateur_id = $3',
        [duree_visionnage, videoId, utilisateurId]
      );

      console.log(`🎥 [VIEW] Vue mise à jour pour vidéo ${videoId} par user ${utilisateurId}`);
      return res.json({
        success: true,
        message: 'Durée de visionnage mise à jour',
        data: {
          video_id: videoId,
          duree_visionnage,
          already_viewed: true
        }
      });
    }

    // Nouvelle vue - insérer dans video_views (le trigger va auto-incrémenter view_count)
    await db.query(
      'INSERT INTO video_views (video_id, utilisateur_id, duree_visionnage) VALUES ($1, $2, $3)',
      [videoId, utilisateurId, duree_visionnage]
    );

    // Récupérer le nouveau view_count
    const updatedVideo = await db.query(
      'SELECT view_count FROM videos WHERE id = $1',
      [videoId]
    );

    console.log(`🎥 [VIEW] Nouvelle vue enregistrée pour vidéo ${videoId} par user ${utilisateurId}`);

    res.json({
      success: true,
      message: 'Vue vidéo enregistrée',
      data: {
        video_id: videoId,
        duree_visionnage,
        new_view_count: updatedVideo.rows[0].view_count,
        already_viewed: false
      }
    });

  } catch (error) {
    console.error('❌ [VIEW] Erreur lors de l\'enregistrement de la vue:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'enregistrement de la vue'
    });
  }
}));

// @desc    Get video view stats
// @route   GET /api/videos/:id/views
// @access  Private
router.get('/:id/views', protect, asyncHandler(async (req, res) => {
  const { id: videoId } = req.params;

  if (!isValidUUID(videoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID vidéo invalide'
    });
  }

  try {
    // Récupérer les stats de vues
    const viewStats = await db.query(`
      SELECT
        v.view_count,
        COUNT(vv.id) as unique_viewers,
        AVG(vv.duree_visionnage) as average_watch_duration,
        MAX(vv.duree_visionnage) as max_watch_duration
      FROM videos v
      LEFT JOIN video_views vv ON v.id = vv.video_id
      WHERE v.id = $1
      GROUP BY v.id, v.view_count
    `, [videoId]);

    if (viewStats.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    res.json({
      success: true,
      data: {
        video_id: videoId,
        total_views: parseInt(viewStats.rows[0].view_count) || 0,
        unique_viewers: parseInt(viewStats.rows[0].unique_viewers) || 0,
        average_watch_duration: Math.round(parseFloat(viewStats.rows[0].average_watch_duration) || 0),
        max_watch_duration: parseInt(viewStats.rows[0].max_watch_duration) || 0
      }
    });

  } catch (error) {
    console.error('❌ [VIEW-STATS] Erreur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques'
    });
  }
}));

module.exports = router;