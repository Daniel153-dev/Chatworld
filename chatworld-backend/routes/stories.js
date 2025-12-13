const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadStory } = require('../middleware/upload');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Create story with pre-uploaded media (Wasabi)
// @route   POST /api/stories/new
// @access  Public (temporary for testing)
router.post('/new', [
  body('user_id').notEmpty().withMessage('ID utilisateur requis'),
  body('media_url').isURL().withMessage('URL média invalide'),
  body('media_type').isIn(['image', 'video']).withMessage('Type de média invalide'),
  body('thumbnail_url').optional().isURL().withMessage('URL thumbnail invalide'),
  body('caption').optional().isLength({ max: 500 }).withMessage('La légende ne peut pas dépasser 500 caractères'),
  body('visibility').optional().isIn(['public', 'friends', 'private']).withMessage('Visibilité invalide'),
  body('width').optional().isInt({ min: 1 }).withMessage('Largeur invalide'),
  body('height').optional().isInt({ min: 1 }).withMessage('Hauteur invalide')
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
    user_id,
    media_url,
    media_type,
    thumbnail_url,
    caption = '',
    visibility = 'public',
    width,
    height
  } = req.body;

  try {
    console.log('💾 Création story en base de données');
    console.log('📋 Données reçues:', {
      user_id,
      media_url,
      media_type,
      thumbnail_url,
      caption,
      visibility,
      width,
      height
    });

    // Vérifier que l'utilisateur existe
    let userCheck = await db.query(
      'SELECT id FROM utilisateurs WHERE id = $1',
      [user_id]
    );

    // Si l'utilisateur n'existe pas et c'est l'UUID temporaire, le créer
    if (userCheck.rows.length === 0 && user_id === '00000000-0000-0000-0000-000000000000') {
      console.log('🔧 Création utilisateur temporaire pour tests');
      await db.query(
        `INSERT INTO utilisateurs (id, username, nom, prenom, email, mot_de_passe)
         VALUES ($1, 'testuser', 'Test', 'User', 'test@example.com', 'temp_hash')
         ON CONFLICT (id) DO NOTHING`,
        [user_id]
      );
      userCheck = { rows: [{ id: user_id }] };
    } else if (userCheck.rows.length === 0) {
      console.log('❌ Utilisateur non trouvé:', user_id);
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé. Assurez-vous d\'être connecté.'
      });
    }

    console.log('✅ Utilisateur trouvé:', userCheck.rows[0]);

    const result = await db.query(
      `INSERT INTO stories (user_id, media_url, media_type, thumbnail_url, caption, visibility, width, height, view_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0)
       RETURNING *`,
      [
        user_id,
        media_url,
        media_type,
        thumbnail_url,
        cleanTextContent(caption),
        visibility,
        width,
        height
      ]
    );

    const story = result.rows[0];

    console.log('✅ Story créée en base de données:', story.id, 'avec', story.view_count, 'vues');

    res.status(201).json({
      success: true,
      message: 'Story créée avec succès',
      data: {
        story
      }
    });

  } catch (error) {
    console.error('❌ Erreur création story en base:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la story'
    });
  }
}));

// @desc    Upload story
// @route   POST /api/stories
// @access  Private
router.post('/', protect, uploadStory.single('media'), [
  body('caption').optional().isLength({ max: 500 }).withMessage('La légende ne peut pas dépasser 500 caractères'),
  body('media_type').isIn(['image', 'video']).withMessage('Type de média invalide'),
  body('visibility').optional().isIn(['public', 'friends', 'private']).withMessage('Visibilité invalide')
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
      message: 'Aucun média fourni'
    });
  }

  const { caption, media_type, visibility = 'public' } = req.body;

  try {
    const mediaUrl = getFileUrl(req, req.file.path);

    const result = await db.query(
      `INSERT INTO stories (user_id, media_url, media_type, caption, visibility, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        mediaUrl,
        media_type,
        cleanTextContent(caption),
        visibility,
        null, // Width - can be extracted from media metadata
        null  // Height - can be extracted from media metadata
      ]
    );

    const story = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Story publiée avec succès',
      data: {
        story
      }
    });

  } catch (error) {
    console.error('Erreur upload story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de la story'
    });
  }
}));

// @desc    Get my stories
// @route   GET /api/stories/my-stories/:userId
// @access  Public (temporaire pour tests)
router.get('/my-stories/:userId', asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'nom', u.nom,
                'prenom', u.prenom,
                'photo', u.photo,
                'badge_verified', u.badge_verified
              ) as user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.user_id = $1
       AND s.created_at > NOW() - INTERVAL '24 hours'
       ORDER BY s.created_at DESC`,
      [userId]
    );

    const stories = result.rows;

    res.json(stories);

  } catch (error) {
    console.error('Erreur récupération mes stories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories'
    });
  }
}));

// @desc    Get following stories
// @route   GET /api/stories/following-stories/:userId
// @access  Public (temporaire pour tests)
router.get('/following-stories/:userId', asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Retourner seulement les stories des comptes que l'utilisateur suit
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              false as viewed_by_user,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'nom', u.nom,
                'prenom', u.prenom,
                'photo', u.photo,
                'badge_verified', u.badge_verified
              ) as user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       JOIN followers f ON f.following_id = s.user_id
       WHERE s.created_at > NOW() - INTERVAL '24 hours'
       AND s.visibility = 'public'
       AND f.follower_id = $1
       AND s.user_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY s.created_at DESC`,
      [userId]
    );

    const stories = result.rows;

    console.log(`📱 Stories d'abonnements pour ${userId}: ${stories.length} stories trouvées`);
    stories.forEach(story => {
      console.log(`  - Story de ${story.user.prenom} ${story.user.nom}: photo = ${story.user.photo ? 'OUI' : 'NON'}`);
    });

    res.json(stories);

  } catch (error) {
    console.error('Erreur récupération following stories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories'
    });
  }
}));

// @desc    Get promoted stories
// @route   GET /api/stories/promoted-stories
// @access  Public
router.get('/promoted-stories', asyncHandler(async (req, res) => {
  try {
    // Retourner seulement les stories avec au moins 2 vues pour qu'elles deviennent populaires
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              false as viewed_by_user,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'nom', u.nom,
                'prenom', u.prenom,
                'photo', u.photo,
                'badge_verified', u.badge_verified
              ) as user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.created_at > NOW() - INTERVAL '48 hours'
       AND s.visibility = 'public'
       AND s.view_count >= 2
       ORDER BY s.view_count DESC, s.created_at DESC`,
      []
    );

    const stories = result.rows;

    console.log(`🔥 Stories populaires (2+ vues) trouvées: ${stories.length}`);
    stories.forEach(story => {
      console.log(`  - Story ${story.id.substring(0, 8)} par ${story.prenom} ${story.nom}: ${story.view_count} vues`);
    });

    res.json(stories);

  } catch (error) {
    console.error('Erreur récupération promoted stories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories promues'
    });
  }
}));

// @desc    Get stories feed
// @route   GET /api/stories/feed
// @access  Private
router.get('/feed', protect, asyncHandler(async (req, res) => {
  try {
    // Get stories from followed users and own stories from last 24 hours
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              CASE WHEN $1 = ANY(s.viewer_ids) THEN true ELSE false END as viewed_by_user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.created_at > NOW() - INTERVAL '24 hours'
       AND (
         s.user_id = $1 OR
         s.user_id IN (
           SELECT following_id FROM followers WHERE follower_id = $1
         )
       )
       AND s.user_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       AND (s.visibility = 'public' OR s.user_id = $1)
       ORDER BY
         CASE WHEN s.user_id = $1 THEN 1 ELSE 2 END,
         CASE WHEN s.is_promoted THEN 1 ELSE 2 END,
         s.created_at DESC`,
      [req.user.id]
    );

    // Group stories by user
    const storiesByUser = {};
    result.rows.forEach(story => {
      const userId = story.user_id;
      if (!storiesByUser[userId]) {
        storiesByUser[userId] = {
          user: {
            id: story.user_id,
            nom: story.nom,
            prenom: story.prenom,
            username: story.username,
            photo: story.user_photo,
            badge_verified: story.badge_verified
          },
          stories: [],
          has_unviewed: false
        };
      }
      storiesByUser[userId].stories.push(story);
      if (!story.viewed_by_user) {
        storiesByUser[userId].has_unviewed = true;
      }
    });

    const feedData = Object.values(storiesByUser);

    res.json({
      success: true,
      data: {
        stories_feed: feedData
      }
    });

  } catch (error) {
    console.error('Erreur récupération feed stories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories'
    });
  }
}));

// @desc    Get user stories
// @route   GET /api/stories/user/:userId
// @access  Public
router.get('/user/:userId', optionalAuth, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  try {
    // Check if users are blocked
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
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              CASE
                WHEN $2::uuid IS NOT NULL AND $2 = ANY(s.viewer_ids) THEN true
                ELSE false
              END as viewed_by_user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.user_id = $1
       AND s.created_at > NOW() - INTERVAL '24 hours'
       AND (s.visibility = 'public' OR s.user_id = $2)
       ORDER BY s.created_at DESC`,
      [userId, req.user?.id || null]
    );

    const stories = result.rows;

    res.json({
      success: true,
      data: {
        stories
      }
    });

  } catch (error) {
    console.error('Erreur récupération stories utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories'
    });
  }
}));

// @desc    Get single story
// @route   GET /api/stories/:storyId
// @access  Public
router.get('/:storyId', optionalAuth, asyncHandler(async (req, res) => {
  const { storyId } = req.params;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              CASE
                WHEN $2::uuid IS NOT NULL AND $2 = ANY(s.viewer_ids) THEN true
                ELSE false
              END as viewed_by_user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.id = $1`,
      [storyId, req.user?.id || null]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    const story = result.rows[0];

    // Check if story is expired (older than 24 hours)
    const storyAge = Date.now() - new Date(story.created_at).getTime();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (storyAge > twentyFourHours && story.user_id !== req.user?.id) {
      return res.status(404).json({
        success: false,
        message: 'Story expirée'
      });
    }

    // Check if users are blocked
    if (req.user) {
      const isBlocked = await checkUserBlocked(db, req.user.id, story.user_id);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    res.json({
      success: true,
      data: {
        story
      }
    });

  } catch (error) {
    console.error('Erreur récupération story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la story'
    });
  }
}));

// @desc    View story
// @route   POST /api/stories/:storyId/view
// @access  Public (temporaire pour tests)
router.post('/:storyId/view', asyncHandler(async (req, res) => {
  const { storyId } = req.params;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    // Check if story exists
    const storyResult = await db.query(
      'SELECT user_id, viewer_ids FROM stories WHERE id = $1',
      [storyId]
    );

    if (storyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    const story = storyResult.rows[0];

    // Pour les tests, permettre les vues même sans authentification
    const userId = req.user?.id || req.body.user_id || '00000000-0000-0000-0000-000000000000';

    // Check if users are blocked (seulement si utilisateur authentifié)
    if (req.user && story.user_id !== req.user.id) {
      const isBlocked = await checkUserBlocked(db, req.user.id, story.user_id);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Utilisateur bloqué'
        });
      }
    }

    // Check if user already viewed the story
    const hasViewed = story.viewer_ids && story.viewer_ids.includes(userId);

    // Ne pas incrémenter les vues si c'est le propriétaire de la story qui la regarde
    if (story.user_id === userId) {
      console.log('👤 Propriétaire regarde sa propre story - pas d\'incrémentation de vue');
      return res.json({
        success: true,
        message: 'Story vue (propriétaire)',
        data: {
          already_viewed: true,
          is_owner: true
        }
      });
    }

    if (!hasViewed) {
      console.log('📊 Incrémentation vue pour story:', storyId, 'par utilisateur:', userId);

      // S'assurer que la table story_views existe
      await db.query(`
        CREATE TABLE IF NOT EXISTS story_views (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
          viewer_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
          viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(story_id, viewer_id)
        )
      `);

      // Créer les index si ils n'existent pas
      await db.query(`CREATE INDEX IF NOT EXISTS idx_story_views_story_id ON story_views(story_id)`);
      await db.query(`CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON story_views(viewer_id)`);
      await db.query(`CREATE INDEX IF NOT EXISTS idx_story_views_viewed_at ON story_views(viewed_at)`);

      // Migration one-time: Migrer les vues existantes depuis viewer_ids vers story_views
      const migrationCheck = await db.query(`
        SELECT COUNT(*) as count FROM story_views LIMIT 1
      `);

      if (parseInt(migrationCheck.rows[0].count) === 0) {
        console.log('🔄 Migration des vues stories existantes...');

        try {
          await db.query(`
            INSERT INTO story_views (story_id, viewer_id, viewed_at)
            SELECT
              s.id as story_id,
              viewer_id::UUID as viewer_id,
              s.created_at + INTERVAL '1 hour' as viewed_at
            FROM stories s
            CROSS JOIN LATERAL unnest(s.viewer_ids) as viewer_id
            WHERE s.viewer_ids IS NOT NULL
              AND array_length(s.viewer_ids, 1) > 0
              AND viewer_id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            ON CONFLICT (story_id, viewer_id) DO NOTHING
          `);

          const migratedCount = await db.query(`SELECT COUNT(*) as count FROM story_views`);
          console.log(`✅ Migration terminée: ${migratedCount.rows[0].count} vues migrées`);
        } catch (migrationError) {
          console.log('⚠️ Erreur migration (non critique):', migrationError.message);
        }
      }

      // Insérer la vue dans la table story_views (avec l'heure exacte)
      await db.query(
        `INSERT INTO story_views (story_id, viewer_id, viewed_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (story_id, viewer_id) DO NOTHING`,
        [storyId, userId]
      );

      // Add user to viewers and increment view count (pour compatibilité)
      await db.query(
        `UPDATE stories
         SET view_count = view_count + 1,
             viewer_ids = array_append(viewer_ids, $1)
         WHERE id = $2`,
        [userId, storyId]
      );

      console.log('✅ Vue enregistrée avec succès:', {
        storyId: storyId.substring(0, 8),
        userId: userId.substring(0, 8),
        timestamp: new Date().toISOString()
      });

      // Create notification for story owner (if user is authenticated)
      if (req.user) {
        await db.query(
          `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
           VALUES ($1, $2, 'story_view', 'A vu votre story', $3)`,
          [story.user_id, req.user.id, storyId]
        );
      }
    }

    res.json({
      success: true,
      message: 'Story vue',
      data: {
        already_viewed: hasViewed
      }
    });

  } catch (error) {
    console.error('Erreur vue story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vue de la story'
    });
  }
}));

// @desc    Get story viewers
// @route   GET /api/stories/:storyId/viewers
// @access  Private
router.get('/:storyId/viewers', protect, asyncHandler(async (req, res) => {
  const { storyId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    // Check if story belongs to user
    const storyResult = await db.query(
      'SELECT user_id, viewer_ids FROM stories WHERE id = $1',
      [storyId]
    );

    if (storyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    const story = storyResult.rows[0];

    if (story.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à voir les viewers de cette story'
      });
    }

    if (!story.viewer_ids || story.viewer_ids.length === 0) {
      return res.json({
        success: true,
        data: [],
        pagination: {
          current_page: 1,
          total_pages: 0,
          total_items: 0,
          items_per_page: parseInt(limit)
        }
      });
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Get viewer details
    const placeholders = story.viewer_ids.map((_, i) => `$${i + 1}`).join(', ');
    const result = await db.query(
      `SELECT id, nom, prenom, username, photo, badge_verified
       FROM utilisateurs
       WHERE id IN (${placeholders})
       ORDER BY nom, prenom
       LIMIT $${story.viewer_ids.length + 1} OFFSET $${story.viewer_ids.length + 2}`,
      [...story.viewer_ids, limitNum, offset]
    );

    const total = story.viewer_ids.length;
    const viewers = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(viewers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération viewers story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des viewers'
    });
  }
}));

// @desc    Delete story
// @route   DELETE /api/stories/:storyId
// @access  Private
router.delete('/:storyId', protect, asyncHandler(async (req, res) => {
  const { storyId } = req.params;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT user_id FROM stories WHERE id = $1',
      [storyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    const story = result.rows[0];

    // Only story owner can delete
    if (story.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer cette story'
      });
    }

    // Delete story
    await db.query('DELETE FROM stories WHERE id = $1', [storyId]);

    res.json({
      success: true,
      message: 'Story supprimée avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la story'
    });
  }
}));

// @desc    Get popular stories
// @route   GET /api/stories/popular
// @access  Public
router.get('/popular', optionalAuth, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Get popular stories (high view count, recent)
    const result = await db.query(
      `SELECT s.*, u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified,
              CASE
                WHEN $3::uuid IS NOT NULL AND $3 = ANY(s.viewer_ids) THEN true
                ELSE false
              END as viewed_by_user
       FROM stories s
       JOIN utilisateurs u ON s.user_id = u.id
       WHERE s.created_at > NOW() - INTERVAL '48 hours'
       AND s.visibility = 'public'
       AND s.view_count > 10
       AND ($3::uuid IS NULL OR s.user_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $3
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $3
       ))
       ORDER BY s.view_count DESC, s.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limitNum, offset, req.user?.id || null]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM stories s
       WHERE s.created_at > NOW() - INTERVAL '48 hours'
       AND s.visibility = 'public'
       AND s.view_count > 10
       AND ($1::uuid IS NULL OR s.user_id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       ))`,
      [req.user?.id || null]
    );

    const total = parseInt(countResult.rows[0].total);
    const stories = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(stories, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération stories populaires:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des stories populaires'
    });
  }
}));

// @desc    Promote story
// @route   POST /api/stories/:storyId/promote
// @access  Private
router.post('/:storyId/promote', protect, asyncHandler(async (req, res) => {
  const { storyId } = req.params;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT user_id, is_promoted FROM stories WHERE id = $1',
      [storyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    const story = result.rows[0];

    // Only story owner can promote
    if (story.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à promouvoir cette story'
      });
    }

    if (story.is_promoted) {
      return res.status(400).json({
        success: false,
        message: 'Story déjà promue'
      });
    }

    // TODO: Check if user has sufficient credits or payment

    // Promote story
    await db.query(
      'UPDATE stories SET is_promoted = true WHERE id = $1',
      [storyId]
    );

    res.json({
      success: true,
      message: 'Story promue avec succès'
    });

  } catch (error) {
    console.error('Erreur promotion story:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la promotion de la story'
    });
  }
}));

// @desc    Test endpoint - Simulate story views for testing popular stories
// @route   POST /api/stories/test-views/:storyId
// @access  Public (dev only)
router.post('/test-views/:storyId', asyncHandler(async (req, res) => {
  const { storyId } = req.params;
  const { viewCount = 1 } = req.body;

  if (!isValidUUID(storyId)) {
    return res.status(400).json({
      success: false,
      message: 'ID story invalide'
    });
  }

  try {
    console.log(`🧪 Test: Ajout de ${viewCount} vues pour story ${storyId}`);

    // Vérifier que la story existe
    const storyCheck = await db.query('SELECT id FROM stories WHERE id = $1', [storyId]);
    if (storyCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Story non trouvée'
      });
    }

    // Ajouter les vues simulées
    await db.query(
      'UPDATE stories SET view_count = view_count + $1 WHERE id = $2',
      [viewCount, storyId]
    );

    // Retourner le nouveau nombre de vues
    const updatedStory = await db.query(
      'SELECT view_count FROM stories WHERE id = $1',
      [storyId]
    );

    res.json({
      success: true,
      message: `${viewCount} vues ajoutées`,
      data: {
        story_id: storyId,
        new_view_count: updatedStory.rows[0].view_count
      }
    });

  } catch (error) {
    console.error('Erreur simulation vues:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la simulation des vues'
    });
  }
}));

module.exports = router;