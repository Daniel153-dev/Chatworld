
const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');

// @desc    Incrémente une vue unique sur une photo si l'utilisateur ne l'a pas déjà vue
// @route   POST /api/photos/:photoId/view
// @access  Private
router.post('/:photoId/view', protect, asyncHandler(async (req, res) => {
  const { photoId } = req.params;
  const userId = req.user.id;

  // Vérifier que l'ID est bien un UUID (adapter si besoin)
  if (!photoId || !userId) {
    return res.status(400).json({ success: false, message: 'Paramètres manquants' });
  }

  // Vérifier si la vue existe déjà
  const existing = await db.query(
    'SELECT 1 FROM photo_views WHERE photo_id = $1 AND user_id = $2',
    [photoId, userId]
  );
  if (existing.rows.length > 0) {
    return res.status(200).json({ success: true, message: 'Déjà vue' });
  }

  // Insérer la vue unique
  await db.query(
    'INSERT INTO photo_views (photo_id, user_id) VALUES ($1, $2)',
    [photoId, userId]
  );
  // Incrémenter le compteur sur la table photos
  await db.query(
    'UPDATE photos SET view_count = view_count + 1 WHERE id = $1',
    [photoId]
  );

  res.status(201).json({ success: true, message: 'Vue enregistrée' });
}));
// (déjà importé plus haut)
const { uploadPhoto, uploadPhotoMemory } = require('../middleware/upload');
const { uploadToWasabi } = require('../services/wasabiService');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Upload photo(s)
// @route   POST /api/photos
// @access  Private
router.post('/', protect, uploadPhotoMemory.array('photos', 5), [
  body('description').optional().isLength({ max: 2000 }).withMessage('La description ne peut pas dépasser 2000 caractères'),
  body('co_author_id').optional().isUUID().withMessage('ID co-auteur invalide')
], asyncHandler(async (req, res) => {
  console.log('📸 ===== DÉBUT UPLOAD PHOTOS =====');
  console.log('📸 Utilisateur ID:', req.user?.id);
  console.log('📸 Fichiers reçus:', req.files?.length || 0);
  console.log('📸 Body reçu:', JSON.stringify(req.body, null, 2));
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreurs de validation:', errors.array());
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  if (!req.files || req.files.length === 0) {
    console.log('❌ Aucun fichier photo fourni');
    return res.status(400).json({
      success: false,
      message: 'Aucune photo fournie'
    });
  }

  const { description, co_author_id } = req.body;
  console.log('📸 Description:', description || 'Aucune');
  console.log('📸 Co-auteur ID:', co_author_id || 'Aucun');
  
  // Log des détails de chaque fichier
  req.files.forEach((file, index) => {
    console.log(`📸 Fichier ${index + 1}:`, {
      fieldname: file.fieldname,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      bufferLength: file.buffer?.length
    });
  });

  // --- NOUVEAUTÉ : Démarrer une transaction pour l'atomicité des opérations
  const client = await db.getClient();
  try {
    console.log('📸 Début de la transaction base de données');
    await client.query('BEGIN');

    // Vérifier si le co-auteur existe s'il est fourni
    if (co_author_id) {
      console.log('📸 Vérification du co-auteur:', co_author_id);
      const coAuthorExists = await client.query(
        'SELECT id FROM utilisateurs WHERE id = $1',
        [co_author_id]
      );
      if (coAuthorExists.rows.length === 0) {
        console.log('❌ Co-auteur non trouvé:', co_author_id);
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Co-auteur non trouvé'
        });
      }
      console.log('✅ Co-auteur trouvé et validé');
    }

    const wasabiUrls = [];
    console.log('🚀 Démarrage de l\'upload de', req.files.length, 'photo(s) vers Wasabi...');

    // --- NOUVEAUTÉ : Upload de toutes les photos en parallèle pour une meilleure performance
    const uploadPromises = req.files.map((file, index) => {
      const fileName = `photos/${req.user.id}/${Date.now()}_${index}.jpg`;
      console.log(`📸 Upload photo ${index + 1} vers:`, fileName);
      
      return uploadToWasabi(file.buffer, fileName, file.mimetype, null)
        .then(wasabiResult => {
          if (wasabiResult.success) {
            console.log(`✅ Photo ${index + 1} uploadée vers Wasabi:`, wasabiResult.url);
            return wasabiResult.url;
          } else {
            console.error(`❌ Échec de l'upload Wasabi photo ${index + 1}:`, wasabiResult.message);
            // Fallback vers le stockage local en cas d'échec
            const fs = require('fs');
            const path = require('path');
            const uploadDir = 'uploads/photos/';
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            const filename = uniqueSuffix + '.jpg';
            const localFilePath = path.join(uploadDir, filename);
            // Route pour envoyer une demande de collaboration sur une photo existante

            try {
              if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
              }
              fs.writeFileSync(localFilePath, file.buffer);
              const localUrl = getFileUrl(req, localFilePath);
              console.log(`🔄 Fallback vers stockage local:`, localUrl);
              return localUrl;
            } catch (localError) {
              console.error(`❌ Échec du fallback local:`, localError.message);
              // En dernier recours, utiliser une URL de remplacement
              return `/uploads/photos/placeholder_${index}.jpg`;
            }
          }
        })
        .catch(err => {
          console.error(`❌ Erreur inattendue lors de l'upload de la photo ${index + 1}:`, err);
          return `/uploads/photos/placeholder_${index}.jpg`;
        });
    });

    console.log('📸 Attente de tous les uploads en parallèle...');
    const urls = await Promise.all(uploadPromises);
    console.log('📸 Tous les uploads terminés. URLs obtenues:', urls);

    // --- CORRECTION : Créer une seule entrée pour toutes les photos du carrousel
    console.log('📸 Début de l\'insertion en base de données...');
    console.log(`📸 Insertion d'une seule entrée pour ${urls.length} photo(s):`, {
      utilisateur_id: req.user.id,
      url: urls[0], // URL principale (première photo)
      description: cleanTextContent(description),
      co_author_id: co_author_id || null,
      urls: urls // Toutes les URLs des photos du carrousel
    });
    
    const result = await client.query(
      `INSERT INTO photos (utilisateur_id, url, description, co_author_id, urls, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        urls[0], // URL principale (première photo)
        cleanTextContent(description),
        co_author_id || null,
        urls, // Toutes les URLs des photos uploadées
        null,
        null
      ]
    );
    
    console.log(`✅ Photo carrousel insérée avec ID:`, result.rows[0].id);
    const uploadedPhotos = [result.rows[0]];
    
    console.log('📸 Toutes les photos insérées. Total:', uploadedPhotos.length);

    // Création de la demande de collaboration et des notifications
    if (co_author_id && co_author_id !== req.user.id) {
      console.log('📸 Création des demandes de collaboration pour co-auteur:', co_author_id);
      for (const photo of uploadedPhotos) {
        console.log(`📸 Création collaboration pour photo ID:`, photo.id);
        await client.query(
          `INSERT INTO photo_collaboration_requests (photo_id, requester_id, requested_co_author_id)
           VALUES ($1, $2, $3)`,
          [photo.id, req.user.id, co_author_id]
        );
        await client.query(
          `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
           VALUES ($1, $2, 'collaboration_request', 'Vous a invité à collaborer sur une photo', $3)`,
          [co_author_id, req.user.id, photo.id]
        );
        console.log(`✅ Collaboration et notification créées pour photo:`, photo.id);
      }
    }

    console.log('📸 Commit de la transaction...');
    await client.query('COMMIT');
    console.log('✅ Transaction committée avec succès');

    console.log('📸 ===== UPLOAD PHOTOS TERMINÉ AVEC SUCCÈS =====');
    res.status(201).json({
      success: true,
      message: `${uploadedPhotos.length} photo(s) uploadée(s) avec succès`,
      data: {
        photos: uploadedPhotos
      }
    });

  } catch (error) {
    console.log('❌ ===== ERREUR LORS DE L\'UPLOAD PHOTOS =====');
    console.error('📸 Erreur détaillée:', error);
    await client.query('ROLLBACK');
    console.log('📸 Transaction rollback effectué');
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de la photo'
    });
  } finally {
    client.release();
    console.log('📸 Client base de données libéré');
  }
}));

// @desc    Get photos feed
// @route   GET /api/photos/feed
// @access  Private
router.get('/feed', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Show ALL photos from ALL users (removed following filter)
    const whereClause = `WHERE 1=1`;

    // Get photos from followed users and own photos, or all public photos if not following anyone
    const result = await db.query(
      `SELECT p.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE photo_id = p.id) as comment_count,
              (SELECT COUNT(*) FROM photo_ratings WHERE photo_id = p.id AND user_id = $1) > 0 as user_has_rated
       FROM photos p
       JOIN utilisateurs u ON p.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON p.co_author_id = co_author.id
       ${whereClause}
       AND p.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY p.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM photos p
       ${whereClause}
       AND p.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const photos = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(photos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération feed photos:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du feed'
    });
  }
}));

// @desc    Get all photos from all users (without following filter)
// @route   GET /api/photos/all
// @access  Private
router.get('/all', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Get ALL photos from ALL users (without following filter)
    const result = await db.query(
      `SELECT p.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE photo_id = p.id) as comment_count,
              (SELECT COUNT(*) FROM photo_ratings WHERE photo_id = p.id AND user_id = $1) > 0 as user_has_rated
       FROM photos p
       JOIN utilisateurs u ON p.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON p.co_author_id = co_author.id
       WHERE p.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY p.date_creation DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM photos p
       WHERE p.utilisateur_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const photos = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(photos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération toutes les photos:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de toutes les photos'
    });
  }
}));

// @desc    Get photos from followed users only (for Abonnement tab)
// @route   GET /api/photos/following
// @access  Private
router.get('/following', protect, asyncHandler(async (req, res) => {
  console.log('📸 [FOLLOWING] Route /photos/following appelée par user:', req.user?.id);
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Debug: Check followers first
    const followersCheck = await db.query(
      'SELECT following_id, u.username FROM followers f INNER JOIN utilisateurs u ON f.following_id = u.id WHERE follower_id = $1',
      [req.user.id]
    );
    console.log('📸 [DEBUG] User following:', followersCheck.rows.length, 'utilisateurs:', 
      followersCheck.rows.map(r => `${r.username} (${r.following_id})`));

    // Get photos from users that the current user follows + extended collaborations
    const photosQuery = `
      SELECT DISTINCT
        p.id, p.url, p.description, p.date_creation, p.co_author_id,
        p.total_rating as like_count, p.comment_count,
        u.id as utilisateur_id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
        -- Co-author information
        ca.nom as co_author_nom, ca.prenom as co_author_prenom,
        ca.username as co_author_username, ca.photo as co_author_photo
      FROM photos p
      INNER JOIN utilisateurs u ON p.utilisateur_id = u.id
      LEFT JOIN utilisateurs ca ON p.co_author_id = ca.id
      WHERE (
        -- 1. Photos de mes abonnements (utilisateur principal)
        p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 2. Photos où mes abonnements sont co-auteurs
        p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        -- 3. Photos où l'utilisateur principal collabore avec mes abonnements
        (p.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
        OR
        -- 4. Photos où le co-auteur collabore avec mes abonnements (utilisateur principal suivi)
        (p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IS NOT NULL)
      )
      ORDER BY p.date_creation DESC
      LIMIT $2 OFFSET $3
    `;

    const countQuery = `
      SELECT COUNT(DISTINCT p.id) as total
      FROM photos p
      WHERE (
        p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
        OR
        (p.utilisateur_id NOT IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
        OR
        (p.utilisateur_id IN (SELECT following_id FROM followers WHERE follower_id = $1)
         AND p.co_author_id IS NOT NULL)
      )
    `;

    const [photosResult, countResult] = await Promise.all([
      db.query(photosQuery, [req.user.id, limitNum, offset]),
      db.query(countQuery, [req.user.id])
    ]);

    const photos = photosResult.rows.map(photo => ({
      id: photo.id,
      url: photo.url, // URL principale pour compatibilité
      url_photo: photo.url, // Aussi disponible sous l'ancien nom
      description: photo.description,
      date_creation: photo.date_creation,
      like_count: parseInt(photo.like_count) || 0,
      comment_count: parseInt(photo.comment_count) || 0,
      view_count: 0,
      total_rating: parseInt(photo.like_count) || 0,
      rating_count: 0,
      images: [photo.url], // Transformer en tableau pour compatibilité frontend
      type: 'photo',
      utilisateur_id: photo.utilisateur_id,
      utilisateur: {
        id: photo.utilisateur_id,
        nom: photo.nom,
        prenom: photo.prenom,
        username: photo.username,
        photo: photo.photo,
        badge_verified: photo.badge_verified
      },
      // Informations de co-auteur
      co_author_id: photo.co_author_id,
      co_author_nom: photo.co_author_nom,
      co_author_prenom: photo.co_author_prenom,
      co_author_username: photo.co_author_username,
      co_author_photo: photo.co_author_photo
    }));

    const total = parseInt(countResult.rows[0]?.total) || 0;

    console.log(`✅ Photos étendu feed récupéré: ${photos.length}/${total} pour utilisateur ${req.user.id}`);
    console.log(`📊 [EXTENDED FEED] Comprend:`);
    console.log(`   - Photos de mes abonnements (utilisateur principal)`);
    console.log(`   - Photos où mes abonnements sont co-auteurs`);
    console.log(`   - Photos où d'autres collaborent avec mes abonnements`);

    res.json({
      success: true,
      photos,
      ...formatPaginationResponse(photos, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération photos des abonnements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des photos des abonnements'
    });
  }
}));

// @desc    Get user photos
// @route   GET /api/photos/user/:userId
// @access  Public
router.get('/user/:userId', optionalAuth, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  console.log(`📸 [API] Récupération des photos pour userId: ${userId}, page: ${page}, limit: ${limit}`);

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
      `SELECT p.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE photo_id = p.id) as comment_count,
              CASE
                WHEN $3::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) FROM photo_ratings WHERE photo_id = p.id AND user_id = $3
                ) > 0
                ELSE false
              END as user_has_rated
       FROM photos p
       JOIN utilisateurs u ON p.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON p.co_author_id = co_author.id
       WHERE p.utilisateur_id = $1
       ORDER BY p.date_creation DESC
       LIMIT $2 OFFSET $4`,
      [userId, limitNum, req.user?.id || null, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM photos WHERE utilisateur_id = $1',
      [userId]
    );

    const total = parseInt(countResult.rows[0].total);

    // Traiter les photos pour corriger les URLs
    const photos = result.rows.map(photo => {
      // Utiliser la première URL dans le tableau urls, ou l'URL principale
      let photoUrl = photo.url;
      if (photo.urls && Array.isArray(photo.urls) && photo.urls.length > 0) {
        photoUrl = photo.urls[0];
      }

      // S'assurer que l'URL utilise le domaine Wasabi correct
      if (photoUrl && !photoUrl.includes('wasabisys.com')) {
        if (!photoUrl.startsWith('http://') && !photoUrl.startsWith('https://')) {
          photoUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/photos/${photoUrl}`;
        }
      }

      return {
        ...photo,
        url: photoUrl
      };
    });

    console.log(`✅ [API] Photos trouvées: ${photos.length}/${total} pour userId: ${userId}`);

    res.json({
      success: true,
      ...formatPaginationResponse(photos, total, page, limitNum)
    });

  } catch (error) {
    console.error('❌ [API] Erreur récupération photos utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des photos'
    });
  }
}));

// @desc    Get single photo
// @route   GET /api/photos/:photoId
// @access  Public
router.get('/:photoId', optionalAuth, asyncHandler(async (req, res) => {
  const { photoId } = req.params;

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT p.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              co_author.nom as co_author_nom, co_author.prenom as co_author_prenom,
              co_author.username as co_author_username, co_author.photo as co_author_photo,
              (SELECT COUNT(*) FROM commentaires WHERE photo_id = p.id) as comment_count,
              CASE
                WHEN $2::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) FROM photo_ratings WHERE photo_id = p.id AND user_id = $2
                ) > 0
                ELSE false
              END as user_has_rated
       FROM photos p
       JOIN utilisateurs u ON p.utilisateur_id = u.id
       LEFT JOIN utilisateurs co_author ON p.co_author_id = co_author.id
       WHERE p.id = $1`,
      [photoId, req.user?.id || null]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    const photo = result.rows[0];

    // Check if users are blocked
    if (req.user) {
      const isBlocked = await checkUserBlocked(db, req.user.id, photo.utilisateur_id);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    // Increment view count
    await db.query(
      'UPDATE photos SET view_count = view_count + 1 WHERE id = $1',
      [photoId]
    );

    res.json({
      success: true,
      data: {
        photo: {
          ...photo,
          view_count: photo.view_count + 1
        }
      }
    });

  } catch (error) {
    console.error('Erreur récupération photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la photo'
    });
  }
}));

// @desc    Rate photo
// @route   POST /api/photos/:photoId/rate
// @access  Private
router.post('/:photoId/rate', protect, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('La note doit être entre 1 et 5')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Note invalide',
      errors: errors.array()
    });
  }

  const { photoId } = req.params;
  const { rating } = req.body;

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    // Check if photo exists
    const photoResult = await db.query(
      'SELECT utilisateur_id FROM photos WHERE id = $1',
      [photoId]
    );

    if (photoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    const photoOwnerId = photoResult.rows[0].utilisateur_id;

    // Can't rate own photo
    if (photoOwnerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas noter votre propre photo'
      });
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, photoOwnerId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Utilisateur bloqué'
      });
    }

    // Insert or update rating
    await db.query(
      `INSERT INTO photo_ratings (photo_id, user_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (photo_id, user_id)
       DO UPDATE SET rating = $3, created_at = NOW()`,
      [photoId, req.user.id, rating]
    );

    // Update photo's total rating and count
    const ratingResult = await db.query(
      `SELECT COUNT(*) as rating_count, COALESCE(SUM(rating), 0) as total_rating
       FROM photo_ratings WHERE photo_id = $1`,
      [photoId]
    );

    const { rating_count, total_rating } = ratingResult.rows[0];

    await db.query(
      'UPDATE photos SET rating_count = $1, total_rating = $2 WHERE id = $3',
      [rating_count, total_rating, photoId]
    );

    // Create notification for photo owner
    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'photo_rating', 'A noté votre photo', $3)`,
      [photoOwnerId, req.user.id, photoId]
    );

    const averageRating = rating_count > 0 ? (total_rating / rating_count).toFixed(1) : 0;

    res.json({
      success: true,
      message: 'Photo notée avec succès',
      data: {
        rating,
        average_rating: parseFloat(averageRating),
        rating_count: parseInt(rating_count)
      }
    });

  } catch (error) {
    console.error('Erreur notation photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la notation'
    });
  }
}));

// @desc    Add comment to photo
// @route   POST /api/photos/:photoId/comments
// @access  Private
router.post('/:photoId/comments', protect, [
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

  const { photoId } = req.params;
  const { contenu, parent_id } = req.body;
  
  console.log('📝 [PHOTO COMMENT] Received data:', {
    photoId,
    contenu,
    parent_id,
    user: req.user?.id
  });

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    // Check if photo exists
    const photoResult = await db.query(
      'SELECT utilisateur_id FROM photos WHERE id = $1',
      [photoId]
    );

    if (photoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    const photoOwnerId = photoResult.rows[0].utilisateur_id;

    // Check if parent_id exists (if provided)
    if (parent_id) {
      const parentResult = await db.query(
        'SELECT id FROM commentaires WHERE id = $1 AND photo_id = $2',
        [parent_id, photoId]
      );
      
      if (parentResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Commentaire parent non trouvé'
        });
      }
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, photoOwnerId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Utilisateur bloqué'
      });
    }

    // Add comment
    console.log('💾 [PHOTO COMMENT] About to insert with values:', [photoId, req.user.id, cleanTextContent(contenu), parent_id || null]);
    const result = await db.query(
      `INSERT INTO commentaires (photo_id, utilisateur_id, contenu, creator_id, parent_id)
       VALUES ($1, $2, $3, $2, $4)
       RETURNING *`,
      [photoId, req.user.id, cleanTextContent(contenu), parent_id || null]
    );
    console.log('✅ [PHOTO COMMENT] Inserted comment:', result.rows[0]);

    // Update comment count
    await db.query(
      'UPDATE photos SET comment_count = comment_count + 1 WHERE id = $1',
      [photoId]
    );

    // Create notification for photo owner (if not commenting on own photo)
    if (photoOwnerId !== req.user.id) {
      // Créer le contenu avec un aperçu du commentaire
      const commentPreview = contenu.length > 50 ? contenu.substring(0, 50) + '...' : contenu;
      const notificationContent = `A commenté votre photo: "${commentPreview}"`;
      
      console.log('🔔 [NOTIFICATION] Creating notification for photo comment:', {
        recipient_id: photoOwnerId,
        sender_id: req.user.id,
        sender_name: `${req.user.prenom} ${req.user.nom}`,
        type: 'comment',
        content: notificationContent,
        related_entity_id: photoId,
        comment_preview: commentPreview
      });
      
      const notificationResult = await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'comment', $3, $4)
         RETURNING *`,
        [photoOwnerId, req.user.id, notificationContent, photoId]
      );
      
      console.log('✅ [NOTIFICATION] Photo comment notification created:', notificationResult.rows[0]);
    } else {
      console.log('🚫 [NOTIFICATION] Skipping notification - user commenting on own photo');
    }

    console.log('🔍 [DEBUG] About to check for parent comment reply notification...');
    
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
        console.log('🔍 [DEBUG] Photo owner ID:', photoOwnerId);
        console.log('🔍 [DEBUG] Conditions check:', {
          'not_own_comment': parentCommentAuthorId !== req.user.id,
          'not_photo_owner': parentCommentAuthorId !== photoOwnerId
        });
        
        // Only notify if not replying to own comment and not the photo owner (already notified)
        if (parentCommentAuthorId !== req.user.id && parentCommentAuthorId !== photoOwnerId) {
          const commentPreview = contenu.length > 50 ? contenu.substring(0, 50) + '...' : contenu;
          const replyNotificationContent = `A répondu à votre commentaire: "${commentPreview}"`;
          
          console.log('🔔 [NOTIFICATION] Creating notification for comment reply:', {
            recipient_id: parentCommentAuthorId,
            sender_id: req.user.id,
            sender_name: `${req.user.prenom} ${req.user.nom}`,
            type: 'comment_reply',
            content: replyNotificationContent,
            related_entity_id: photoId,
            parent_comment_id: parent_id,
            comment_preview: commentPreview
          });
          
          const replyNotificationResult = await db.query(
            `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
             VALUES ($1, $2, 'comment_reply', $3, $4)
             RETURNING *`,
            [parentCommentAuthorId, req.user.id, replyNotificationContent, photoId]
          );
          
          console.log('✅ [NOTIFICATION] Comment reply notification created:', replyNotificationResult.rows[0]);
        } else {
          if (parentCommentAuthorId === req.user.id) {
            console.log('🚫 [NOTIFICATION] Skipping reply notification - replying to own comment');
          } else if (parentCommentAuthorId === photoOwnerId) {
            console.log('🚫 [NOTIFICATION] Skipping reply notification - parent comment author is photo owner (already notified or skipped)');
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

// @desc    Get photo comments
// @route   GET /api/photos/:photoId/comments
// @access  Public
router.get('/:photoId/comments', optionalAuth, asyncHandler(async (req, res) => {
  const { photoId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT c.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified
       FROM commentaires c
       JOIN utilisateurs u ON c.utilisateur_id = u.id
       WHERE c.photo_id = $1
       ORDER BY 
         CASE WHEN c.parent_id IS NULL THEN c.date_creation END DESC,
         CASE WHEN c.parent_id IS NOT NULL THEN c.date_creation END ASC
       LIMIT $2 OFFSET $3`,
      [photoId, limitNum, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM commentaires WHERE photo_id = $1',
      [photoId]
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

// @desc    Delete photo
// @route   DELETE /api/photos/:photoId
// @access  Private
router.delete('/:photoId', protect, asyncHandler(async (req, res) => {
  const { photoId } = req.params;

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT utilisateur_id FROM photos WHERE id = $1',
      [photoId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    const photo = result.rows[0];

    // Only photo owner can delete
    if (photo.utilisateur_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer cette photo'
      });
    }

    // Delete photo and related data (CASCADE will handle related records)
    await db.query('DELETE FROM photos WHERE id = $1', [photoId]);

    res.json({
      success: true,
      message: 'Photo supprimée avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la photo'
    });
  }
}));

// @desc    Report photo
// @route   POST /api/photos/:photoId/report
// @access  Private
router.post('/:photoId/report', protect, [
  body('reason').isIn([
    'contenu_inapproprie',
    'spam',
    'harcelement',
    'fausses_informations',
    'violation_droits_auteur',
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

  const { photoId } = req.params;
  const { reason, description } = req.body;

  if (!isValidUUID(photoId)) {
    return res.status(400).json({
      success: false,
      message: 'ID photo invalide'
    });
  }

  try {
    // Check if photo exists
    const photoResult = await db.query(
      'SELECT utilisateur_id FROM photos WHERE id = $1',
      [photoId]
    );

    if (photoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    const reportedUserId = photoResult.rows[0].utilisateur_id;

    // Can't report own photo
    if (reportedUserId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas signaler votre propre photo'
      });
    }

    // Check if already reported
    const existingReport = await db.query(
      'SELECT id FROM photo_reports WHERE photo_id = $1 AND reporter_id = $2',
      [photoId, req.user.id]
    );

    if (existingReport.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà signalé cette photo'
      });
    }

    // Create report
    await db.query(
      `INSERT INTO photo_reports (photo_id, reporter_id, reported_user_id, reason, description)
       VALUES ($1, $2, $3, $4, $5)`,
      [photoId, req.user.id, reportedUserId, reason, description]
    );

    res.status(201).json({
      success: true,
      message: 'Photo signalée avec succès'
    });

  } catch (error) {
    console.error('Erreur signalement photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du signalement'
    });
  }
}));

module.exports = router;