const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();

const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  formatUserResponse
} = require('../utils/helpers');

// @desc    Global search - Version simplifiée pour débogage
// @route   GET /api/search
// @access  Public
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  console.log('🔍 Route de recherche appelée avec:', req.query);
  
  const { query, type = 'all', page = 1, limit = 20 } = req.query;

  if (!query || query.trim().length < 1) {
    console.log('❌ Requête vide');
    return res.status(400).json({
      success: false,
      message: 'La recherche ne peut pas être vide'
    });
  }

  try {
    console.log('✅ Début de la recherche pour:', query);
    const { limit: limitNum, offset } = calculatePagination(page, limit);
    const searchTerm = `%${query.trim()}%`;
    console.log('🔧 Paramètres:', { searchTerm, limitNum, offset });

    let results = {};

    if (type === 'all' || type === 'users') {
      console.log('👥 Recherche d\'utilisateurs...');
      
      try {
        const userResult = await db.query(
          `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
                  u.is_pro, u.categorie_pro, u.pays
           FROM utilisateurs u
           WHERE (u.nom ILIKE $1 OR u.prenom ILIKE $1 OR u.username ILIKE $1)
           ORDER BY
             CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
             CASE WHEN u.is_pro THEN 1 ELSE 2 END,
             u.nom, u.prenom
           LIMIT $2 OFFSET $3`,
          [searchTerm, limitNum, offset]
        );

        console.log('📊 Utilisateurs trouvés:', userResult.rows.length);
        results.users = userResult.rows.map(user => formatUserResponse(user));
      } catch (userError) {
        console.error('❌ Erreur recherche utilisateurs:', userError);
        results.users = [];
      }
    }

    if (type === 'all' || type === 'photos') {
      console.log('📸 Recherche de photos...');
      results.photos = []; // Temporairement vide pour déboguer
    }

    if (type === 'all' || type === 'videos') {
      console.log('🎥 Recherche de vidéos...');
      results.videos = []; // Temporairement vide pour déboguer
    }

    console.log('📋 Résultats finaux:', Object.keys(results).map(key => `${key}: ${results[key].length}`));
    
    const response = {
      success: true,
      data: results,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        hasNextPage: false // Simplifié pour le débogage
      }
    };
    
    console.log('📤 Envoi de la réponse...');
    res.json(response);

  } catch (error) {
    console.error('💥 Erreur lors de la recherche:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche',
      error: error.message
    });
  }
}));

// @desc    Recherche globale pour l'autocomplétion Instagram-like
// @route   GET /api/search/all
// @access  Public
router.get('/all', optionalAuth, asyncHandler(async (req, res) => {
  console.log('🔍 Route de recherche /all appelée avec:', req.query);

  const { q: query } = req.query; // Changé de 'query' à 'q'

  if (!query || query.trim().length < 1) {
    console.log('❌ Requête vide');
    return res.json({
      success: true,
      data: {
        users: [],
        videos: [],
        photos: []
      }
    });
  }

  try {
    console.log('✅ Début de la recherche autocomplétion pour:', query);
    const searchTerm = `%${query.trim()}%`;
    console.log('🔧 Terme de recherche:', searchTerm);

    let results = {
      users: [],
      videos: [],
      photos: []
    };

    // Recherche d'utilisateurs (limité à 8)
    console.log('👥 Recherche d\'utilisateurs...');
    console.log('🔍 Terme de recherche utilisé:', searchTerm);
    try {
      const userResult = await db.query(
        `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
                u.is_pro, u.categorie_pro, u.pays, u.bio, u.sexe, u.email,
                -- Score de pertinence pour le tri
                CASE
                  WHEN LOWER(u.nom) = LOWER($2) OR LOWER(u.prenom) = LOWER($2) OR LOWER(u.username) = LOWER($2) THEN 10
                  WHEN LOWER(u.nom) LIKE LOWER($3) OR LOWER(u.prenom) LIKE LOWER($3) OR LOWER(u.username) LIKE LOWER($3) THEN 5
                  ELSE 1
                END as relevance_score
         FROM utilisateurs u
         WHERE (
           u.nom ILIKE $1 OR u.prenom ILIKE $1 OR u.username ILIKE $1 OR
           CONCAT(u.prenom, ' ', u.nom) ILIKE $1 OR
           CONCAT(u.nom, ' ', u.prenom) ILIKE $1
         )
         ORDER BY
           relevance_score DESC,
           CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
           CASE WHEN u.is_pro THEN 1 ELSE 2 END,
           u.nom, u.prenom
         LIMIT 8`,
        [searchTerm, query.trim(), `${query.trim()}%`]
      );

      console.log('📊 Utilisateurs trouvés:', userResult.rows.length);
      console.log('📋 Données brutes utilisateurs:', userResult.rows);
      results.users = userResult.rows.map(user => formatUserResponse(user));
      console.log('📋 Utilisateurs formatés:', results.users);
    } catch (userError) {
      console.error('❌ Erreur recherche utilisateurs:', userError);
    }

    // Recherche de vidéos (limité à 3)
    console.log('🎥 Recherche de vidéos...');
    try {
      const videoResult = await db.query(
        `SELECT v.id, v.url, v.urls, v.description, v.date_creation, v.utilisateur_id,
                v.width, v.height, v.view_count, v.comment_count, v.thumbnail_url,
                u.id as user_id, u.nom, u.prenom, u.photo as user_photo, u.badge_verified
         FROM videos v
         JOIN utilisateurs u ON v.utilisateur_id = u.id
         WHERE v.description ILIKE $1
         ORDER BY v.date_creation DESC
         LIMIT 3`,
        [searchTerm]
      );

      console.log('📊 Vidéos trouvées:', videoResult.rows.length);
      results.videos = videoResult.rows.map(video => {
        // Construire l'URL de la miniature basée sur l'URL de la vidéo
        const videoUrl = video.urls && video.urls.length > 0 ? video.urls[0] : video.url;
        let thumbnailUrl = video.thumbnail_url; // Utiliser d'abord la miniature de la DB

        console.log('🎥 [SEARCH THUMBNAIL] Vidéo:', {
          id: video.id,
          description: video.description,
          videoUrl: videoUrl,
          thumbnail_url_db: video.thumbnail_url
        });

        // Si pas de thumbnail en DB, essayer de construire à partir de l'URL vidéo
        if (!thumbnailUrl && videoUrl && videoUrl.includes('filactualiter')) {
          // Extraire le nom du fichier et créer l'URL de la miniature
          const fileName = videoUrl.split('/').pop();
          if (fileName) {
            const nameWithoutExtension = fileName.replace(/\.[^/.]+$/, "");
            thumbnailUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/thumbnails/${nameWithoutExtension}_thumbnail.jpg`;
            console.log('📝 [SEARCH THUMBNAIL] URL construite:', thumbnailUrl);
          }
        } else if (thumbnailUrl) {
          console.log('✅ [SEARCH THUMBNAIL] Utilisation thumbnail DB:', thumbnailUrl);
        } else {
          console.log('❌ [SEARCH THUMBNAIL] Aucune miniature disponible');
        }
        
        return {
          id: video.id,
          url: videoUrl,
          urls: video.urls,
          description: video.description,
          date_creation: video.date_creation,
          utilisateur_id: video.utilisateur_id,
          thumbnail_url: thumbnailUrl || null,  // Pas de fallback, géré dans le frontend
          width: video.width,
          height: video.height,
          view_count: video.view_count || 0,
          comment_count: video.comment_count || 0,
          utilisateurs: {
            id: video.user_id,
            prenom: video.prenom,
            nom: video.nom,
            photo: video.user_photo && video.user_photo !== 'default_photo_url' ? `https://s3.eu-west-2.wasabisys.com/photoprofil/${video.user_photo}` : null,
            badge_verified: video.badge_verified
          }
        };
      });
    } catch (videoError) {
      console.error('❌ Erreur recherche vidéos:', videoError);
    }

    // Recherche de photos (limité à 3)
    console.log('📸 Recherche de photos...');
    try {
      const photoResult = await db.query(
        `SELECT p.id, p.url, p.urls, p.description, p.date_creation, p.utilisateur_id,
                p.width, p.height, p.view_count, p.comment_count,
                u.id as user_id, u.nom, u.prenom, u.photo as user_photo, u.badge_verified
         FROM photos p
         JOIN utilisateurs u ON p.utilisateur_id = u.id
         WHERE p.description ILIKE $1
         ORDER BY p.date_creation DESC
         LIMIT 3`,
        [searchTerm]
      );

      console.log('📊 Photos trouvées:', photoResult.rows.length);
      results.photos = photoResult.rows.map(photo => {
        // Utiliser la première URL dans le tableau urls, ou l'URL principale
        let photoUrl = photo.url;
        if (photo.urls && Array.isArray(photo.urls) && photo.urls.length > 0) {
          photoUrl = photo.urls[0];
        }
        
        // S'assurer que l'URL utilise le domaine Wasabi correct
        if (photoUrl && !photoUrl.includes('wasabisys.com')) {
          photoUrl = `https://filactualiter.s3.eu-west-2.wasabisys.com/photos/${photoUrl}`;
        }
        
        return {
          id: photo.id,
          url: photoUrl,
          urls: photo.urls,
          description: photo.description,
          date_creation: photo.date_creation,
          utilisateur_id: photo.utilisateur_id,
          width: photo.width,
          height: photo.height,
          view_count: photo.view_count || 0,
          comment_count: photo.comment_count || 0,
          utilisateurs: {
            id: photo.user_id,
            prenom: photo.prenom,
            nom: photo.nom,
            photo: photo.user_photo && photo.user_photo !== 'default_photo_url' ? `https://s3.eu-west-2.wasabisys.com/photoprofil/${photo.user_photo}` : null,
            badge_verified: photo.badge_verified
          }
        };
      });
    } catch (photoError) {
      console.error('❌ Erreur recherche photos:', photoError);
    }

    console.log('📋 Résultats finaux:', {
      users: results.users.length,
      videos: results.videos.length,
      photos: results.photos.length
    });

    const response = {
      success: true,
      data: results
    };

    console.log('📤 Envoi de la réponse autocomplétion...');
    res.json(response);

  } catch (error) {
    console.error('💥 Erreur lors de la recherche autocomplétion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche',
      error: error.message
    });
  }
}));

module.exports = router;