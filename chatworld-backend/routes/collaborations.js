const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Test collaborations (NO AUTH) - FOR DEBUGGING ONLY
// @route   GET /api/collaborations/debug-test-data
// @access  Public
router.get('/debug-test-data', asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
              u.badge_verified, u.is_pro, u.categorie_pro
       FROM offres_collaboration oc
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       ORDER BY oc.date_creation DESC
       LIMIT 10`
    );

    res.json({
      success: true,
      data: result.rows,
      total: result.rows.length
    });

  } catch (error) {
    console.error('Erreur test collaborations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du test des collaborations'
    });
  }
}));

// @desc    Debug sexe values (NO AUTH) - FOR DEBUGGING ONLY
// @route   GET /api/collaborations/debug-sexe-values
// @access  Public
router.get('/debug-sexe-values', asyncHandler(async (req, res) => {
  try {
    console.log('🔍 DEBUG - Analyse des valeurs de sexe via API');

    // Récupérer les valeurs distinctes de sexe
    const distinctSexeResult = await db.query(`
      SELECT DISTINCT sexe, COUNT(*) as count
      FROM utilisateurs
      WHERE sexe IS NOT NULL
      GROUP BY sexe
      ORDER BY count DESC
    `);

    // Récupérer les sexes des utilisateurs intéressés
    const interestsWithSexeResult = await db.query(`
      SELECT DISTINCT u.sexe, COUNT(*) as count
      FROM interets_collaboration ic
      JOIN utilisateurs u ON ic.utilisateur_id = u.id
      WHERE u.sexe IS NOT NULL
      GROUP BY u.sexe
      ORDER BY count DESC
    `);

    res.json({
      success: true,
      data: {
        distinctSexeValues: distinctSexeResult.rows,
        interestedUsersSexe: interestsWithSexeResult.rows,
        debug: {
          message: 'Valeurs de sexe dans la base de données',
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('❌ Erreur debug sexe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du debug des valeurs de sexe'
    });
  }
}));

// @desc    Test interests (NO AUTH) - FOR DEBUGGING ONLY
// @route   GET /api/collaborations/debug-test-interests
// @access  Public
router.get('/debug-test-interests', asyncHandler(async (req, res) => {
  try {
    const userId = '058ae2ef-0943-4203-815e-d83ffc9e8d6d';
    console.log('🔍 [DEBUG] Récupération des intérêts pour:', userId);

    // Requête pour récupérer tous les intérêts avec détails
    const result = await db.query(
      `SELECT
        ic.id,
        ic.date_interet,
        ic.message_interet,
        ic.offre_id,
        ic.utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo,
        u.badge_verified,
        u.is_pro,
        u.pays,
        u.sexe,
        oc.titre as offre_titre,
        oc.description as offre_description,
        oc.image_url as offre_image_url,
        oc.date_creation as offre_date_creation,
        oc.utilisateur_id as offre_owner_id
       FROM interets_collaboration ic
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       JOIN offres_collaboration oc ON ic.offre_id = oc.id
       WHERE oc.utilisateur_id = $1
       ORDER BY ic.date_interet DESC`,
      [userId]
    );

    console.log('📊 [DEBUG] Intérêts trouvés:', result.rows.length);

    // Formater pour le frontend
    const formattedInterests = result.rows.map(row => ({
      id: row.id,
      date_interet: row.date_interet,
      message_interet: row.message_interet,
      utilisateur: {
        id: row.utilisateur_id,
        nom: row.nom,
        prenom: row.prenom,
        username: row.username,
        photo: row.photo,
        badge_verified: row.badge_verified,
        is_pro: row.is_pro,
        pays: row.pays,
        sexe: row.sexe
      },
      offre: {
        id: row.offre_id,
        titre: row.offre_titre,
        description: row.offre_description,
        image_url: row.offre_image_url,
        date_creation: row.offre_date_creation
      }
    }));

    res.json({
      success: true,
      data: formattedInterests,
      total: formattedInterests.length,
      debug: {
        userId: userId,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ [DEBUG] Erreur test intérêts:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du test des intérêts',
      error: error.message
    });
  }
}));

// @desc    Create collaboration offer
// @route   POST /api/collaborations
// @access  Private
router.post('/', protect, [
  body('titre').trim().isLength({ min: 1, max: 200 }).withMessage('Le titre doit contenir entre 1 et 200 caractères'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('La description doit contenir entre 10 et 2000 caractères'),
  body('image_url').optional().isURL().withMessage('URL de l\'image invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { titre, description, image_url } = req.body;

  try {
    // L'image a déjà été uploadée vers Wasabi par le frontend
    console.log('📤 Création collaboration avec image Wasabi:', image_url);

    const result = await db.query(
      `INSERT INTO offres_collaboration (titre, description, image_url, utilisateur_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        cleanTextContent(titre),
        cleanTextContent(description),
        image_url || null,
        req.user.id
      ]
    );

    const collaboration = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Offre de collaboration créée avec succès',
      data: {
        collaboration
      }
    });

  } catch (error) {
    console.error('Erreur création collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l\'offre de collaboration'
    });
  }
}));

// @desc    Get collaboration offers
// @route   GET /api/collaborations
// @access  Public (temporairement pour debug)
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, user_id, search } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramCount = 0;

    // Filter by user if specified
    if (user_id && isValidUUID(user_id)) {
      paramCount++;
      whereClause += ` AND oc.utilisateur_id = $${paramCount}`;
      params.push(user_id);
    }

    // Search filter
    if (search) {
      paramCount++;
      whereClause += ` AND (oc.titre ILIKE $${paramCount} OR oc.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    // Filter out offers from blocked users (commented for debug)
    // whereClause += ` AND oc.utilisateur_id NOT IN (
    //   SELECT bloque_id FROM blocages WHERE bloqueur_id = $${paramCount + 1}
    //   UNION
    //   SELECT bloqueur_id FROM blocages WHERE bloque_id = $${paramCount + 1}
    // )`;
    // params.push(req.user.id);
    // paramCount++;

    const result = await db.query(
      `SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
              u.badge_verified, u.is_pro, u.categorie_pro,
              (SELECT COUNT(*) FROM interets_collaboration WHERE offre_id = oc.id) as interest_count,
              false as user_interested
       FROM offres_collaboration oc
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       ${whereClause}
       ORDER BY oc.date_creation DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...params, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM offres_collaboration oc
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const collaborations = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(collaborations, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération collaborations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des offres de collaboration'
    });
  }
}));

// === ROUTES PHOTO COLLABORATION (doivent être avant les routes avec paramètres) ===

// @desc    Send photo collaboration request
// @route   POST /api/collaborations/photo-collaboration-requests
// @access  Private
router.post('/photo-collaboration-requests', protect, [
  body('photo_id').isUUID().withMessage('ID photo invalide'),
  body('requested_co_author_id').isUUID().withMessage('ID utilisateur invalide')
], asyncHandler(async (req, res) => {
  console.log('📝 Demande collaboration photo - Données reçues:', req.body);
  console.log('📝 Utilisateur demandeur:', req.user.id);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreurs validation:', errors.array());
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { photo_id, requested_co_author_id } = req.body;
  const requester_id = req.user.id;

  try {
    // Vérifier que la photo existe et appartient au demandeur
    const photoCheck = await db.query(
      'SELECT utilisateur_id FROM photos WHERE id = $1',
      [photo_id]
    );

    console.log('📷 Vérification photo:', photoCheck.rows);

    if (photoCheck.rows.length === 0) {
      console.log('❌ Photo non trouvée');
      return res.status(404).json({
        success: false,
        message: 'Photo non trouvée'
      });
    }

    if (photoCheck.rows[0].utilisateur_id !== requester_id) {
      console.log('❌ Photo appartient à un autre utilisateur:', {
        photoOwner: photoCheck.rows[0].utilisateur_id,
        requester: requester_id
      });
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez demander de collaboration que pour vos propres photos'
      });
    }

    // Vérifier que l'utilisateur cible existe
    const userCheck = await db.query(
      'SELECT id FROM utilisateurs WHERE id = $1',
      [requested_co_author_id]
    );

    console.log('👤 Vérification utilisateur cible:', userCheck.rows);

    if (userCheck.rows.length === 0) {
      console.log('❌ Utilisateur cible non trouvé');
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier qu'on ne demande pas à soi-même
    if (requester_id === requested_co_author_id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas vous demander une collaboration à vous-même'
      });
    }

    // Vérifier que les utilisateurs ne sont pas bloqués
    const isBlocked = await checkUserBlocked(db, requester_id, requested_co_author_id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'envoyer une demande à cet utilisateur'
      });
    }

    // Vérifier qu'il n'y a pas déjà une demande en cours ou acceptée
    const existingRequest = await db.query(
      'SELECT id, status FROM photo_collaboration_requests WHERE photo_id = $1 AND requested_co_author_id = $2',
      [photo_id, requested_co_author_id]
    );

    console.log('🔍 Vérification demande existante:', existingRequest.rows);

    if (existingRequest.rows.length > 0) {
      const status = existingRequest.rows[0].status;
      console.log('❌ Demande existante trouvée avec statut:', status);
      if (status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Demande déjà envoyée.'
        });
      } else if (status === 'accepted') {
        return res.status(400).json({
          success: false,
          message: 'Collaboration déjà acceptée.'
        });
      } else if (status === 'rejected') {
        // Si la demande a été rejetée, on peut permettre de renvoyer une nouvelle demande
        console.log('🔄 Demande rejetée trouvée, mise à jour vers pending');
        await db.query(
          'UPDATE photo_collaboration_requests SET status = $1, created_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['pending', existingRequest.rows[0].id]
        );

        return res.status(201).json({
          success: true,
          message: 'Demande de collaboration renvoyée.',
          data: existingRequest.rows[0]
        });
      }
    }

    // Créer la demande de collaboration
    const result = await db.query(
      `INSERT INTO photo_collaboration_requests (photo_id, requester_id, requested_co_author_id, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [photo_id, requester_id, requested_co_author_id]
    );

    // Créer une notification pour l'utilisateur cible
    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'photo_collaboration_request', 'Vous invite à collaborer sur une photo', $3)`,
      [requested_co_author_id, requester_id, photo_id]
    );

    res.status(201).json({
      success: true,
      message: 'Demande de collaboration envoyée.',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Erreur demande collaboration photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi de la demande de collaboration'
    });
  }
}));

// @desc    Get photo collaboration requests for a user
// @route   GET /api/collaborations/photo-collaboration-requests
// @access  Private
router.get('/photo-collaboration-requests', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE pcr.requested_co_author_id = $1';
    const params = [req.user.id];

    // Si un statut spécifique est demandé, l'ajouter au filtre
    if (status && ['pending', 'accepted', 'rejected'].includes(status)) {
      whereClause += ' AND pcr.status = $2';
      params.push(status);
    }

    const result = await db.query(
      `SELECT pcr.*,
              p.url as photo_url, p.description as photo_description,
              u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified
       FROM photo_collaboration_requests pcr
       JOIN photos p ON pcr.photo_id = p.id
       JOIN utilisateurs u ON pcr.requester_id = u.id
       ${whereClause}
       ORDER BY pcr.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM photo_collaboration_requests pcr
       ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const requests = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(requests, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération demandes collaboration photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes de collaboration'
    });
  }
}));

// @desc    Respond to photo collaboration request
// @route   PUT /api/collaborations/photo-collaboration-requests/:requestId
// @access  Private
router.put('/photo-collaboration-requests/:requestId', protect, [
  body('action').isIn(['accept', 'reject']).withMessage('Action invalide (accept ou reject)')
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
  const { action } = req.body;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID demande invalide'
    });
  }

  try {
    // Vérifier que la demande existe et nous appartient
    const requestCheck = await db.query(
      'SELECT * FROM photo_collaboration_requests WHERE id = $1 AND requested_co_author_id = $2',
      [requestId, req.user.id]
    );

    if (requestCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de collaboration non trouvée'
      });
    }

    const request = requestCheck.rows[0];

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cette demande a déjà été traitée'
      });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';

    // Mettre à jour le statut de la demande
    const result = await db.query(
      'UPDATE photo_collaboration_requests SET status = $1 WHERE id = $2 RETURNING *',
      [newStatus, requestId]
    );

    // Si accepté, ajouter l'utilisateur comme co-auteur de la photo
    if (action === 'accept') {
      // Vérifier que la photo n'a pas déjà un co-auteur
      const photoCheck = await db.query(
        'SELECT co_author_id FROM photos WHERE id = $1',
        [request.photo_id]
      );

      if (photoCheck.rows.length > 0 && photoCheck.rows[0].co_author_id) {
        return res.status(400).json({
          success: false,
          message: 'Cette photo a déjà un co-auteur'
        });
      }

      // Mettre à jour directement le champ co_author_id dans la table photos
      await db.query(
        'UPDATE photos SET co_author_id = $1 WHERE id = $2',
        [req.user.id, request.photo_id]
      );
    }

    // Créer une notification pour le demandeur
    const notificationContent = action === 'accept'
      ? 'A accepté votre demande de collaboration'
      : 'A refusé votre demande de collaboration';

    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'photo_collaboration_response', $3, $4)`,
      [request.requester_id, req.user.id, notificationContent, request.photo_id]
    );

    res.json({
      success: true,
      message: action === 'accept' ? 'Collaboration acceptée' : 'Collaboration refusée',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Erreur réponse demande collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réponse à la demande de collaboration'
    });
  }
}));

// === FIN ROUTES PHOTO COLLABORATION ===

// === ROUTES VIDEO COLLABORATION ===

// @desc    Send video collaboration request
// @route   POST /api/collaborations/video-collaboration-requests
// @access  Private
router.post('/video-collaboration-requests', protect, [
  body('video_id').isUUID().withMessage('ID vidéo invalide'),
  body('requested_co_author_id').isUUID().withMessage('ID utilisateur invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { video_id, requested_co_author_id } = req.body;
  const requester_id = req.user.id;

  try {
    // Vérifier que la vidéo existe et appartient au demandeur
    const videoCheck = await db.query(
      'SELECT utilisateur_id FROM videos WHERE id = $1',
      [video_id]
    );

    if (videoCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vidéo non trouvée'
      });
    }

    if (videoCheck.rows[0].utilisateur_id !== requester_id) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez demander de collaboration que pour vos propres vidéos'
      });
    }

    // Vérifier que l'utilisateur cible existe
    const userCheck = await db.query(
      'SELECT id FROM utilisateurs WHERE id = $1',
      [requested_co_author_id]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier qu'on ne demande pas à soi-même
    if (requester_id === requested_co_author_id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas vous demander une collaboration à vous-même'
      });
    }

    // Vérifier que les utilisateurs ne sont pas bloqués
    const isBlocked = await checkUserBlocked(db, requester_id, requested_co_author_id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'envoyer une demande à cet utilisateur'
      });
    }

    // Vérifier qu'il n'y a pas déjà une demande en cours ou acceptée
    const existingRequest = await db.query(
      'SELECT id, status FROM video_collaboration_requests WHERE video_id = $1 AND requested_co_author_id = $2',
      [video_id, requested_co_author_id]
    );

    if (existingRequest.rows.length > 0) {
      const status = existingRequest.rows[0].status;
      if (status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Demande déjà envoyée.'
        });
      } else if (status === 'accepted') {
        return res.status(400).json({
          success: false,
          message: 'Collaboration déjà acceptée.'
        });
      } else if (status === 'rejected') {
        // Si la demande a été rejetée, on peut permettre de renvoyer une nouvelle demande
        await db.query(
          'UPDATE video_collaboration_requests SET status = $1, created_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['pending', existingRequest.rows[0].id]
        );

        return res.status(201).json({
          success: true,
          message: 'Demande de collaboration renvoyée.',
          data: existingRequest.rows[0]
        });
      }
    }

    // Créer la demande de collaboration
    const result = await db.query(
      `INSERT INTO video_collaboration_requests (video_id, requester_id, requested_co_author_id, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [video_id, requester_id, requested_co_author_id]
    );

    // Créer une notification pour l'utilisateur cible
    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'video_collaboration_request', 'Vous invite à collaborer sur une vidéo', $3)`,
      [requested_co_author_id, requester_id, video_id]
    );

    res.status(201).json({
      success: true,
      message: 'Demande de collaboration envoyée.',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Erreur demande collaboration vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi de la demande de collaboration'
    });
  }
}));

// @desc    Get video collaboration requests for a user
// @route   GET /api/collaborations/video-collaboration-requests
// @access  Private
router.get('/video-collaboration-requests', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE vcr.requested_co_author_id = $1';
    const params = [req.user.id];

    // Si un statut spécifique est demandé, l'ajouter au filtre
    if (status && ['pending', 'accepted', 'rejected'].includes(status)) {
      whereClause += ' AND vcr.status = $2';
      params.push(status);
    }

    const result = await db.query(
      `SELECT vcr.*,
              v.url as video_url, v.description as video_description,
              u.nom, u.prenom, u.username, u.photo as user_photo, u.badge_verified
       FROM video_collaboration_requests vcr
       JOIN videos v ON vcr.video_id = v.id
       JOIN utilisateurs u ON vcr.requester_id = u.id
       ${whereClause}
       ORDER BY vcr.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM video_collaboration_requests vcr
       ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const requests = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(requests, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération demandes collaboration vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes de collaboration vidéo'
    });
  }
}));

// @desc    Respond to video collaboration request
// @route   PUT /api/collaborations/video-collaboration-requests/:requestId
// @access  Private
router.put('/video-collaboration-requests/:requestId', protect, [
  body('action').isIn(['accept', 'reject']).withMessage('Action invalide (accept ou reject)')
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
  const { action } = req.body;

  if (!isValidUUID(requestId)) {
    return res.status(400).json({
      success: false,
      message: 'ID demande invalide'
    });
  }

  try {
    // Vérifier que la demande existe et nous appartient
    const requestCheck = await db.query(
      'SELECT * FROM video_collaboration_requests WHERE id = $1 AND requested_co_author_id = $2',
      [requestId, req.user.id]
    );

    if (requestCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Demande de collaboration non trouvée'
      });
    }

    const request = requestCheck.rows[0];

    if (request.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cette demande a déjà été traitée'
      });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';

    // Mettre à jour le statut de la demande
    const result = await db.query(
      'UPDATE video_collaboration_requests SET status = $1 WHERE id = $2 RETURNING *',
      [newStatus, requestId]
    );

    // Si accepté, mettre à jour le co_author_id dans la table videos
    if (action === 'accept') {
      // Vérifier que la vidéo n'a pas déjà un co-auteur
      const videoCheck = await db.query(
        'SELECT co_author_id FROM videos WHERE id = $1',
        [request.video_id]
      );

      if (videoCheck.rows.length > 0 && videoCheck.rows[0].co_author_id) {
        return res.status(400).json({
          success: false,
          message: 'Cette vidéo a déjà un co-auteur'
        });
      }

      // Mettre à jour la vidéo avec le nouveau co-auteur
      await db.query(
        'UPDATE videos SET co_author_id = $1 WHERE id = $2',
        [req.user.id, request.video_id]
      );
    }

    // Créer une notification pour le demandeur
    const notificationContent = action === 'accept'
      ? 'A accepté votre demande de collaboration sur une vidéo'
      : 'A refusé votre demande de collaboration sur une vidéo';

    await db.query(
      `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
       VALUES ($1, $2, 'video_collaboration_response', $3, $4)`,
      [request.requester_id, req.user.id, notificationContent, request.video_id]
    );

    res.json({
      success: true,
      message: action === 'accept' ? 'Collaboration vidéo acceptée' : 'Collaboration vidéo refusée',
      data: result.rows[0]
    });

  } catch (error) {
    console.error('Erreur réponse demande collaboration vidéo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réponse à la demande de collaboration vidéo'
    });
  }
}));

// === FIN ROUTES VIDEO COLLABORATION ===

// @desc    Get single collaboration offer
// @route   GET /api/collaborations/:collaborationId
// @access  Private
router.get('/:collaborationId', protect, asyncHandler(async (req, res) => {
  const { collaborationId } = req.params;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
              u.badge_verified, u.is_pro, u.categorie_pro,
              (SELECT COUNT(*) FROM interets_collaboration WHERE offre_id = oc.id) as interest_count,
              (SELECT COUNT(*) FROM interets_collaboration
               WHERE offre_id = oc.id AND utilisateur_id = $2) > 0 as user_interested
       FROM offres_collaboration oc
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       WHERE oc.id = $1`,
      [collaborationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Offre de collaboration non trouvée'
      });
    }

    const collaboration = result.rows[0];

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, collaboration.utilisateur_id);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Offre de collaboration non accessible'
      });
    }

    res.json({
      success: true,
      data: {
        collaboration
      }
    });

  } catch (error) {
    console.error('Erreur récupération collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'offre de collaboration'
    });
  }
}));

// @desc    Update collaboration offer
// @route   PUT /api/collaborations/:collaborationId
// @access  Private
router.put('/:collaborationId', protect, [
  body('titre').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Le titre doit contenir entre 1 et 200 caractères'),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }).withMessage('La description doit contenir entre 10 et 2000 caractères'),
  body('image_url').optional().isURL().withMessage('URL de l\'image invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { collaborationId } = req.params;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    // Check if collaboration exists and belongs to user
    const collaborationCheck = await db.query(
      'SELECT utilisateur_id FROM offres_collaboration WHERE id = $1',
      [collaborationId]
    );

    if (collaborationCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Offre de collaboration non trouvée'
      });
    }

    if (collaborationCheck.rows[0].utilisateur_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à modifier cette offre de collaboration'
      });
    }

    const { titre, description, image_url } = req.body;

    // Build update query dynamically
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (titre !== undefined) {
      updateFields.push(`titre = $${paramCount}`);
      values.push(cleanTextContent(titre));
      paramCount++;
    }

    if (description !== undefined) {
      updateFields.push(`description = $${paramCount}`);
      values.push(cleanTextContent(description));
      paramCount++;
    }

    // L'image a déjà été uploadée vers Wasabi par le frontend
    if (image_url !== undefined) {
      console.log('📤 Mise à jour collaboration avec nouvelle image Wasabi:', image_url);
      updateFields.push(`image_url = $${paramCount}`);
      values.push(image_url);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune donnée à mettre à jour'
      });
    }

    values.push(collaborationId);

    const result = await db.query(
      `UPDATE offres_collaboration
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    res.json({
      success: true,
      message: 'Offre de collaboration mise à jour avec succès',
      data: {
        collaboration: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l\'offre de collaboration'
    });
  }
}));

// @desc    Delete collaboration offer
// @route   DELETE /api/collaborations/:collaborationId
// @access  Private
router.delete('/:collaborationId', protect, asyncHandler(async (req, res) => {
  const { collaborationId } = req.params;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT utilisateur_id FROM offres_collaboration WHERE id = $1',
      [collaborationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Offre de collaboration non trouvée'
      });
    }

    if (result.rows[0].utilisateur_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer cette offre de collaboration'
      });
    }

    await db.query('DELETE FROM offres_collaboration WHERE id = $1', [collaborationId]);

    res.json({
      success: true,
      message: 'Offre de collaboration supprimée avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'offre de collaboration'
    });
  }
}));

// @desc    Express interest in collaboration
// @route   POST /api/collaborations/:collaborationId/interest
// @access  Private
router.post('/:collaborationId/interest', protect, [
  body('message_interet').optional().isLength({ max: 500 }).withMessage('Le message ne peut pas dépasser 500 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { collaborationId } = req.params;
  const { message_interet } = req.body;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    // Check if collaboration exists
    const collaborationResult = await db.query(
      'SELECT utilisateur_id FROM offres_collaboration WHERE id = $1',
      [collaborationId]
    );

    if (collaborationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Offre de collaboration non trouvée'
      });
    }

    const collaborationOwnerId = collaborationResult.rows[0].utilisateur_id;

    // Can't be interested in own collaboration
    if (collaborationOwnerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas être intéressé par votre propre offre de collaboration'
      });
    }

    // Check if users are blocked
    const isBlocked = await checkUserBlocked(db, req.user.id, collaborationOwnerId);
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'exprimer un intérêt pour cette collaboration'
      });
    }

    // Check if already interested
    const existingInterest = await db.query(
      'SELECT id FROM interets_collaboration WHERE utilisateur_id = $1 AND offre_id = $2',
      [req.user.id, collaborationId]
    );

    if (existingInterest.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà exprimé votre intérêt pour cette collaboration'
      });
    }

    // Add interest
    console.log('🔄 [COLLABORATION] Ajout de l\'intérêt...');
    const result = await db.query(
      `INSERT INTO interets_collaboration (offre_id, utilisateur_id, message_interet)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [collaborationId, req.user.id, cleanTextContent(message_interet)]
    );
    console.log('✅ [COLLABORATION] Intérêt ajouté avec succès:', result.rows[0].id);

    // Create notification for collaboration owner
    console.log('🔄 [COLLABORATION] Création de la notification...');
    try {
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, 'collaboration_interest', $3, $4)`,
        [collaborationOwnerId, req.user.id, 'S\'intéresse à votre offre de collaboration', collaborationId]
      );
      console.log('✅ [COLLABORATION] Notification créée avec succès');
    } catch (notificationError) {
      console.error('❌ [COLLABORATION] Erreur lors de la création de la notification:', notificationError);
      // On continue malgré l'erreur de notification car l'intérêt a été enregistré
    }

    res.status(201).json({
      success: true,
      message: 'Intérêt exprimé avec succès',
      data: {
        interest: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur intérêt collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'expression de l\'intérêt'
    });
  }
}));

// @desc    Get users interested in collaboration
// @route   GET /api/collaborations/:collaborationId/interested
// @access  Private
router.get('/:collaborationId/interested', protect, asyncHandler(async (req, res) => {
  const { collaborationId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    // Check if collaboration belongs to user
    const collaborationResult = await db.query(
      'SELECT utilisateur_id FROM offres_collaboration WHERE id = $1',
      [collaborationId]
    );

    if (collaborationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Offre de collaboration non trouvée'
      });
    }

    if (collaborationResult.rows[0].utilisateur_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à voir les intéressés de cette collaboration'
      });
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays, u.sexe,
              ic.date_interet, ic.message_interet,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count
       FROM interets_collaboration ic
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE ic.offre_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )
       ORDER BY ic.date_interet DESC
       LIMIT $3 OFFSET $4`,
      [collaborationId, req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM interets_collaboration ic
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE ic.offre_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )`,
      [collaborationId, req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const interestedUsers = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(interestedUsers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération intéressés collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs intéressés'
    });
  }
}));

// @desc    Get user's collaboration offers
// @route   GET /api/collaborations/user/:userId
// @access  Private
router.get('/user/:userId', protect, asyncHandler(async (req, res) => {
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
      `SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
              u.badge_verified, u.is_pro, u.categorie_pro,
              (SELECT COUNT(*) FROM interets_collaboration WHERE offre_id = oc.id) as interest_count,
              (SELECT COUNT(*) FROM interets_collaboration
               WHERE offre_id = oc.id AND utilisateur_id = $3) > 0 as user_interested
       FROM offres_collaboration oc
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1
       ORDER BY oc.date_creation DESC
       LIMIT $2 OFFSET $4`,
      [userId, limitNum, req.user.id, offset]
    );

    const countResult = await db.query(
      'SELECT COUNT(*) as total FROM offres_collaboration WHERE utilisateur_id = $1',
      [userId]
    );

    const total = parseInt(countResult.rows[0].total);
    const collaborations = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(collaborations, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération collaborations utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des collaborations'
    });
  }
}));

// @desc    Get user's collaboration interests
// @route   GET /api/collaborations/my-interests
// @access  Public (temporairement pour debug)
router.get('/my-interests', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    // Temporaire: retourner une liste vide pour debug sans authentification
    if (!req.user) {
      return res.json({
        success: true,
        data: [],
        totalPages: 0,
        currentPage: parseInt(page),
        totalItems: 0
      });
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT oc.*, u.nom, u.prenom, u.username, u.photo as user_photo,
              u.badge_verified, u.is_pro, u.categorie_pro,
              ic.date_interet, ic.message_interet,
              (SELECT COUNT(*) FROM interets_collaboration WHERE offre_id = oc.id) as interest_count
       FROM interets_collaboration ic
       JOIN offres_collaboration oc ON ic.offre_id = oc.id
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       WHERE ic.utilisateur_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY ic.date_interet DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM interets_collaboration ic
       JOIN offres_collaboration oc ON ic.offre_id = oc.id
       JOIN utilisateurs u ON oc.utilisateur_id = u.id
       WHERE ic.utilisateur_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const interests = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(interests, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération intérêts collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des intérêts'
    });
  }
}));

// @desc    Remove interest from collaboration
// @route   DELETE /api/collaborations/:collaborationId/interest
// @access  Private
router.delete('/:collaborationId/interest', protect, asyncHandler(async (req, res) => {
  const { collaborationId } = req.params;

  if (!isValidUUID(collaborationId)) {
    return res.status(400).json({
      success: false,
      message: 'ID collaboration invalide'
    });
  }

  try {
    const result = await db.query(
      'DELETE FROM interets_collaboration WHERE offre_id = $1 AND utilisateur_id = $2 RETURNING id',
      [collaborationId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Intérêt non trouvé'
      });
    }

    res.json({
      success: true,
      message: 'Intérêt retiré avec succès'
    });

  } catch (error) {
    console.error('Erreur retrait intérêt collaboration:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du retrait de l\'intérêt'
    });
  }
}));

// @desc    Get interests for my collaboration offers
// @route   GET /api/collaborations/interests-in-my-offers
// @access  Private
router.get('/interests-in-my-offers', protect, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Récupérer toutes les offres de collaboration de l'utilisateur avec les intérêts
    const result = await db.query(
      `SELECT
        oc.id as offre_id,
        oc.titre as offre_titre,
        oc.description as offre_description,
        oc.image_url as offre_image_url,
        oc.date_creation as offre_date_creation,
        ic.id as interet_id,
        ic.date_interet,
        ic.message_interet,
        u.id as utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo as user_photo,
        u.badge_verified,
        u.is_pro,
        u.categorie_pro,
        u.pays
       FROM offres_collaboration oc
       JOIN interets_collaboration ic ON oc.id = ic.offre_id
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )
       ORDER BY ic.date_interet DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limitNum, offset]
    );

    // Grouper par offre et ses intérêts
    const offresWithInterests = {};

    result.rows.forEach(row => {
      const offreId = row.offre_id;

      if (!offresWithInterests[offreId]) {
        offresWithInterests[offreId] = {
          id: offreId,
          titre: row.offre_titre,
          description: row.offre_description,
          image_url: row.offre_image_url,
          date_creation: row.offre_date_creation,
          interests: []
        };
      }

      offresWithInterests[offreId].interests.push({
        id: row.interet_id,
        date_interet: row.date_interet,
        message_interet: row.message_interet,
        utilisateur: {
          id: row.utilisateur_id,
          nom: row.nom,
          prenom: row.prenom,
          username: row.username,
          photo: row.user_photo,
          badge_verified: row.badge_verified,
          is_pro: row.is_pro,
          categorie_pro: row.categorie_pro,
          pays: row.pays
        }
      });
    });

    // Convertir en array
    const offresArray = Object.values(offresWithInterests);

    // Count total pour pagination
    const countResult = await db.query(
      `SELECT COUNT(DISTINCT oc.id) as total
       FROM offres_collaboration oc
       JOIN interets_collaboration ic ON oc.id = ic.offre_id
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $1
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $1
       )`,
      [req.user.id]
    );

    res.status(200).json({
      success: true,
      data: offresArray,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(parseInt(countResult.rows[0].total) / limitNum)
      }
    });

  } catch (error) {
    console.error('Erreur récupération intérêts mes offres:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des intérêts'
    });
  }
}));

// @desc    Get interests for my collaboration offers (detailed format)
// @route   GET /api/collaborations/interests-in-my-offers-detailed
// @access  Public (temporairement pour debug)
router.get('/interests-in-my-offers-detailed', asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;

  try {
    // Pour le debug, utiliser un user_id passé en paramètre ou un ID par défaut
    const userId = req.query.user_id || '058ae2ef-0943-4203-815e-d83ffc9e8d6d'; // ID par défaut du user dans les logs

    console.log('🔍 [BACKEND] Récupération des intérêts détaillés pour l\'utilisateur:', userId);

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    // Récupérer tous les intérêts pour mes offres de collaboration avec toutes les données
    const result = await db.query(
      `SELECT
        ic.id,
        ic.date_interet,
        ic.message_interet,
        u.id as utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo,
        u.badge_verified,
        u.is_pro,
        u.categorie_pro,
        u.pays,
        u.sexe,
        oc.id as offre_id,
        oc.titre as offre_titre,
        oc.description as offre_description,
        oc.image_url as offre_image_url,
        oc.date_creation as offre_date_creation
       FROM offres_collaboration oc
       JOIN interets_collaboration ic ON oc.id = ic.offre_id
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1
       ORDER BY ic.date_interet DESC
       LIMIT $2 OFFSET $3`,
      [userId, limitNum, offset]
    );

    console.log('📊 [BACKEND] Nombre d\'intérêts trouvés:', result.rows.length);

    // Formater les données pour correspondre au format attendu par le frontend
    const formattedInterests = result.rows.map(row => ({
      id: row.id,
      date_interet: row.date_interet,
      message_interet: row.message_interet,
      utilisateur: {
        id: row.utilisateur_id,
        nom: row.nom,
        prenom: row.prenom,
        username: row.username,
        photo: row.photo,
        badge_verified: row.badge_verified,
        is_pro: row.is_pro,
        categorie_pro: row.categorie_pro,
        pays: row.pays,
        sexe: row.sexe
      },
      offre: {
        id: row.offre_id,
        titre: row.offre_titre,
        description: row.offre_description,
        image_url: row.offre_image_url,
        date_creation: row.offre_date_creation
      }
    }));

    console.log('✅ [BACKEND] Données formatées pour le frontend:', formattedInterests.length, 'intérêts');

    // Count total pour pagination
    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM offres_collaboration oc
       JOIN interets_collaboration ic ON oc.id = ic.offre_id
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1`,
      [userId]
    );

    const total = parseInt(countResult.rows[0].total);

    res.status(200).json({
      success: true,
      data: formattedInterests,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total: total,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    console.error('❌ [BACKEND] Erreur récupération intérêts détaillés:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des intérêts détaillés'
    });
  }
}));

// @desc    Get all interests (for debugging/fallback)
// @route   GET /api/collaborations/all-interests
// @access  Public (temporairement pour debug)
router.get('/all-interests', asyncHandler(async (req, res) => {
  try {
    console.log('🔍 [BACKEND] Récupération de tous les intérêts pour debug');

    const result = await db.query(
      `SELECT
        ic.id,
        ic.offre_id,
        ic.utilisateur_id,
        ic.date_interet,
        ic.message_interet,
        u.nom,
        u.prenom,
        u.username,
        u.photo,
        u.badge_verified,
        u.is_pro,
        u.pays,
        u.sexe,
        oc.titre as offre_titre,
        oc.utilisateur_id as offre_owner_id
       FROM interets_collaboration ic
       LEFT JOIN utilisateurs u ON ic.utilisateur_id = u.id
       LEFT JOIN offres_collaboration oc ON ic.offre_id = oc.id
       ORDER BY ic.date_interet DESC
       LIMIT 100`
    );

    console.log('📊 [BACKEND] Total intérêts dans la base:', result.rows.length);

    res.status(200).json({
      success: true,
      data: result.rows,
      total: result.rows.length
    });

  } catch (error) {
    console.error('❌ [BACKEND] Erreur récupération tous les intérêts:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de tous les intérêts'
    });
  }
}));

// @desc    DEBUG: Test endpoint sans authentification
// @route   GET /api/collaborations/debug-interests
// @access  Public
router.get('/debug-interests', asyncHandler(async (req, res) => {
  try {
    const userId = '058ae2ef-0943-4203-815e-d83ffc9e8d6d'; // ID par défaut du user dans les logs

    console.log('🔍 [DEBUG] Récupération des intérêts pour l\'utilisateur:', userId);

    // Requête simple pour récupérer tous les intérêts
    const result = await db.query(
      `SELECT
        ic.id,
        ic.date_interet,
        ic.message_interet,
        u.id as utilisateur_id,
        u.nom,
        u.prenom,
        u.username,
        u.photo,
        u.badge_verified,
        u.is_pro,
        u.categorie_pro,
        u.pays,
        u.sexe,
        oc.id as offre_id,
        oc.titre as offre_titre,
        oc.description as offre_description,
        oc.image_url as offre_image_url,
        oc.date_creation as offre_date_creation,
        oc.utilisateur_id as offre_owner_id
       FROM offres_collaboration oc
       JOIN interets_collaboration ic ON oc.id = ic.offre_id
       JOIN utilisateurs u ON ic.utilisateur_id = u.id
       WHERE oc.utilisateur_id = $1
       ORDER BY ic.date_interet DESC`,
      [userId]
    );

    console.log('📊 [DEBUG] Résultats trouvés:', result.rows.length);

    // Formater les données
    const formattedInterests = result.rows.map(row => ({
      id: row.id,
      date_interet: row.date_interet,
      message_interet: row.message_interet,
      utilisateur: {
        id: row.utilisateur_id,
        nom: row.nom,
        prenom: row.prenom,
        username: row.username,
        photo: row.photo,
        badge_verified: row.badge_verified,
        is_pro: row.is_pro,
        categorie_pro: row.categorie_pro,
        pays: row.pays,
        sexe: row.sexe
      },
      offre: {
        id: row.offre_id,
        titre: row.offre_titre,
        description: row.offre_description,
        image_url: row.offre_image_url,
        date_creation: row.offre_date_creation
      }
    }));

    res.status(200).json({
      success: true,
      data: formattedInterests,
      total: formattedInterests.length,
      debug: {
        userId: userId,
        query: 'Récupération des intérêts pour mes collaborations',
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ [DEBUG] Erreur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des intérêts',
      error: error.message
    });
  }
}));

module.exports = router;