const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadProduct } = require('../middleware/upload');
const {
  formatPaginationResponse,
  calculatePagination,
  getFileUrl,
  isValidUUID,
  checkUserBlocked,
  cleanTextContent
} = require('../utils/helpers');

// @desc    Create product
// @route   POST /api/products
// @access  Private
router.post('/', protect, uploadProduct.single('photo'), [
  body('nom').trim().isLength({ min: 1, max: 200 }).withMessage('Le nom doit contenir entre 1 et 200 caractères'),
  body('prix').isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),
  body('stock').isInt({ min: 0 }).withMessage('Le stock doit être un nombre entier positif'),
  body('categorie').notEmpty().withMessage('La catégorie est requise'),
  body('pays').notEmpty().withMessage('Le pays est requis'),
  body('est_produit_payant').optional().isBoolean().withMessage('Le champ payant doit être un booléen'),
  body('date_expiration').optional().isISO8601().withMessage('Date d\'expiration invalide')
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
      message: 'Photo du produit requise'
    });
  }

  const {
    nom,
    prix,
    stock,
    categorie,
    pays,
    est_produit_payant = false,
    date_expiration
  } = req.body;

  try {
    const photoUrl = getFileUrl(req, req.file.path);

    const result = await db.query(
      `INSERT INTO products (
        user_id, nom, prix, stock, categorie, pays, photo_url,
        est_produit_payant, date_expiration
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        req.user.id,
        cleanTextContent(nom),
        parseFloat(prix),
        parseInt(stock),
        categorie,
        pays,
        photoUrl,
        est_produit_payant,
        date_expiration || null
      ]
    );

    const product = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: {
        product
      }
    });

  } catch (error) {
    console.error('Erreur création produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du produit'
    });
  }
}));

// @desc    Create product with pre-uploaded Wasabi URL
// @route   POST /api/products/wasabi
// @access  Private
router.post('/wasabi', protect, [
  body('nom').trim().isLength({ min: 1, max: 200 }).withMessage('Le nom doit contenir entre 1 et 200 caractères'),
  body('prix').isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),
  body('stock').isInt({ min: 0 }).withMessage('Le stock doit être un nombre entier positif'),
  body('categorie').notEmpty().withMessage('La catégorie est requise'),
  body('pays').notEmpty().withMessage('Le pays est requis'),
  body('photo_url').isURL().withMessage('URL de la photo requise'),
  body('est_produit_payant').optional().isBoolean().withMessage('Le champ payant doit être un booléen'),
  body('date_expiration').optional().isISO8601().withMessage('Date d\'expiration invalide')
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
    nom,
    prix,
    stock,
    categorie,
    pays,
    photo_url,
    est_produit_payant = false,
    date_expiration
  } = req.body;

  try {
    console.log('📦 [PRODUCTS] Création produit avec URL Wasabi:', {
      nom,
      prix,
      stock,
      categorie,
      pays,
      photo_url,
      user_id: req.user.id
    });

    const result = await db.query(
      `INSERT INTO products (
        user_id, nom, prix, stock, categorie, pays, photo_url,
        est_produit_payant, date_expiration
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        req.user.id,
        cleanTextContent(nom),
        parseFloat(prix),
        parseInt(stock),
        categorie,
        pays,
        photo_url, // URL Wasabi directement
        est_produit_payant,
        date_expiration || null
      ]
    );

    const product = result.rows[0];

    console.log('✅ [PRODUCTS] Produit créé avec succès:', product.id);

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès',
      data: {
        product
      }
    });

  } catch (error) {
    console.error('❌ [PRODUCTS] Erreur création produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du produit',
      error: error.message
    });
  }
}));

// @desc    Get products
// @route   GET /api/products
// @access  Public
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    category,
    country,
    min_price,
    max_price,
    search,
    user_id,
    sort_by = 'created_at',
    sort_order = 'desc'
  } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramCount = 0;

    // Add filters
    if (category) {
      paramCount++;
      whereClause += ` AND p.categorie = $${paramCount}`;
      params.push(category);
    }

    if (country) {
      paramCount++;
      whereClause += ` AND p.pays = $${paramCount}`;
      params.push(country);
    }

    if (min_price) {
      paramCount++;
      whereClause += ` AND p.prix >= $${paramCount}`;
      params.push(parseFloat(min_price));
    }

    if (max_price) {
      paramCount++;
      whereClause += ` AND p.prix <= $${paramCount}`;
      params.push(parseFloat(max_price));
    }

    if (search) {
      paramCount++;
      whereClause += ` AND p.nom ILIKE $${paramCount}`;
      params.push(`%${search}%`);
    }

    if (user_id && isValidUUID(user_id)) {
      paramCount++;
      whereClause += ` AND p.user_id = $${paramCount}`;
      params.push(user_id);
    }

    // Filter out expired products
    whereClause += ' AND (p.date_expiration IS NULL OR p.date_expiration > NOW())';

    // Filter out products older than 30 days
    whereClause += ' AND p.created_at > NOW() - INTERVAL \'30 days\'';

    // Filter out products from blocked users (if authenticated)
    if (req.user) {
      whereClause += ` AND p.user_id NOT IN (
        SELECT bloque_id FROM blocages WHERE bloqueur_id = $${paramCount + 1}
        UNION
        SELECT bloqueur_id FROM blocages WHERE bloque_id = $${paramCount + 1}
      )`;
      params.push(req.user.id);
      paramCount++;
    }

    // Sort options
    const validSortFields = ['created_at', 'prix', 'nom'];
    const validSortOrders = ['asc', 'desc'];

    const sortField = validSortFields.includes(sort_by) ? sort_by : 'created_at';
    const sortOrder = validSortOrders.includes(sort_order.toLowerCase()) ? sort_order.toUpperCase() : 'DESC';

    const result = await db.query(
      `SELECT p.*, u.nom as user_nom, u.prenom as user_prenom,
              u.username, u.photo as user_photo, u.badge_verified, u.pays as user_pays,
              (SELECT COUNT(*) FROM produit_interet WHERE product_id = p.id) as interest_count,
              CASE
                WHEN $${paramCount + 3}::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) FROM produit_interet
                  WHERE product_id = p.id AND user_id = $${paramCount + 3}
                ) > 0
                ELSE false
              END as user_interested
       FROM products p
       JOIN utilisateurs u ON p.user_id = u.id
       ${whereClause}
       ORDER BY p.${sortField} ${sortOrder}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...params, limitNum, offset, req.user?.id || null]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM products p
       JOIN utilisateurs u ON p.user_id = u.id
       ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const products = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(products, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération produits:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits'
    });
  }
}));

// @desc    Get single product
// @route   GET /api/products/:productId
// @access  Public
router.get('/:productId', optionalAuth, asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!isValidUUID(productId)) {
    return res.status(400).json({
      success: false,
      message: 'ID produit invalide'
    });
  }

  try {
    const result = await db.query(
      `SELECT p.*, u.nom as user_nom, u.prenom as user_prenom,
              u.username, u.photo as user_photo, u.badge_verified, u.pays as user_pays,
              (SELECT COUNT(*) FROM produit_interet WHERE product_id = p.id) as interest_count,
              CASE
                WHEN $2::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) FROM produit_interet
                  WHERE product_id = p.id AND user_id = $2
                ) > 0
                ELSE false
              END as user_interested
       FROM products p
       JOIN utilisateurs u ON p.user_id = u.id
       WHERE p.id = $1`,
      [productId, req.user?.id || null]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    const product = result.rows[0];

    // Check if users are blocked
    if (req.user) {
      const isBlocked = await checkUserBlocked(db, req.user.id, product.user_id);
      if (isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Produit non accessible'
        });
      }
    }

    res.json({
      success: true,
      data: {
        product
      }
    });

  } catch (error) {
    console.error('Erreur récupération produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du produit'
    });
  }
}));

// @desc    Update product
// @route   PUT /api/products/:productId
// @access  Private
router.put('/:productId', protect, uploadProduct.single('photo'), [
  body('nom').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Le nom doit contenir entre 1 et 200 caractères'),
  body('prix').optional().isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Le stock doit être un nombre entier positif'),
  body('categorie').optional().notEmpty().withMessage('La catégorie ne peut pas être vide'),
  body('pays').optional().notEmpty().withMessage('Le pays ne peut pas être vide'),
  body('est_produit_payant').optional().isBoolean().withMessage('Le champ payant doit être un booléen'),
  body('date_expiration').optional().isISO8601().withMessage('Date d\'expiration invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { productId } = req.params;

  if (!isValidUUID(productId)) {
    return res.status(400).json({
      success: false,
      message: 'ID produit invalide'
    });
  }

  try {
    // Check if product exists and belongs to user
    const productCheck = await db.query(
      'SELECT user_id FROM products WHERE id = $1',
      [productId]
    );

    if (productCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    if (productCheck.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à modifier ce produit'
      });
    }

    const {
      nom,
      prix,
      stock,
      categorie,
      pays,
      est_produit_payant,
      date_expiration
    } = req.body;

    // Build update query dynamically
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (nom !== undefined) {
      updateFields.push(`nom = $${paramCount}`);
      values.push(cleanTextContent(nom));
      paramCount++;
    }

    if (prix !== undefined) {
      updateFields.push(`prix = $${paramCount}`);
      values.push(parseFloat(prix));
      paramCount++;
    }

    if (stock !== undefined) {
      updateFields.push(`stock = $${paramCount}`);
      values.push(parseInt(stock));
      paramCount++;
    }

    if (categorie !== undefined) {
      updateFields.push(`categorie = $${paramCount}`);
      values.push(categorie);
      paramCount++;
    }

    if (pays !== undefined) {
      updateFields.push(`pays = $${paramCount}`);
      values.push(pays);
      paramCount++;
    }

    if (est_produit_payant !== undefined) {
      updateFields.push(`est_produit_payant = $${paramCount}`);
      values.push(est_produit_payant);
      paramCount++;
    }

    if (date_expiration !== undefined) {
      updateFields.push(`date_expiration = $${paramCount}`);
      values.push(date_expiration);
      paramCount++;
    }

    if (req.file) {
      const photoUrl = getFileUrl(req, req.file.path);
      updateFields.push(`photo_url = $${paramCount}`);
      values.push(photoUrl);
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune donnée à mettre à jour'
      });
    }

    values.push(productId);

    const result = await db.query(
      `UPDATE products
       SET ${updateFields.join(', ')}, updated_at = NOW()
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    res.json({
      success: true,
      message: 'Produit mis à jour avec succès',
      data: {
        product: result.rows[0]
      }
    });

  } catch (error) {
    console.error('Erreur mise à jour produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du produit'
    });
  }
}));

// @desc    Delete product
// @route   DELETE /api/products/:productId
// @access  Private
router.delete('/:productId', protect, asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!isValidUUID(productId)) {
    return res.status(400).json({
      success: false,
      message: 'ID produit invalide'
    });
  }

  try {
    const result = await db.query(
      'SELECT user_id FROM products WHERE id = $1',
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    if (result.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer ce produit'
      });
    }

    await db.query('DELETE FROM products WHERE id = $1', [productId]);

    res.json({
      success: true,
      message: 'Produit supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du produit'
    });
  }
}));

// @desc    Express interest in product
// @route   POST /api/products/:productId/interest
// @access  Private
router.post('/:productId/interest', protect, asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!isValidUUID(productId)) {
    return res.status(400).json({
      success: false,
      message: 'ID produit invalide'
    });
  }

  try {
    console.log('🔍 [INTEREST DEBUG] Début traitement intérêt:', {
      productId,
      userId: req.user.id,
      timestamp: new Date().toISOString()
    });

    // Check if product exists
    console.log('🔍 [INTEREST DEBUG] 1. Vérification existence produit...');
    const productResult = await db.query(
      'SELECT user_id FROM products WHERE id = $1',
      [productId]
    );
    console.log('🔍 [INTEREST DEBUG] Résultat produit:', productResult.rows);

    if (productResult.rows.length === 0) {
      console.log('❌ [INTEREST DEBUG] Produit non trouvé');
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    const productOwnerId = productResult.rows[0].user_id;
    console.log('🔍 [INTEREST DEBUG] 2. Propriétaire produit:', productOwnerId);

    // Can't be interested in own product
    if (productOwnerId === req.user.id) {
      console.log('❌ [INTEREST DEBUG] Propre produit détecté');
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas être intéressé par votre propre produit'
      });
    }

    // Check if users are blocked
    console.log('🔍 [INTEREST DEBUG] 3. Vérification blocages...');
    const isBlocked = await checkUserBlocked(db, req.user.id, productOwnerId);
    console.log('🔍 [INTEREST DEBUG] Résultat blocage:', isBlocked);
    if (isBlocked) {
      console.log('❌ [INTEREST DEBUG] Utilisateurs bloqués');
      return res.status(403).json({
        success: false,
        message: 'Impossible d\'exprimer un intérêt pour ce produit'
      });
    }

    // Check if already interested - PREVENT MULTIPLE CLICKS
    console.log('🔍 [INTEREST DEBUG] 4. Vérification intérêt existant...');
    const existingInterest = await db.query(
      'SELECT id FROM produit_interet WHERE user_id = $1 AND product_id = $2',
      [req.user.id, productId]
    );
    console.log('🔍 [INTEREST DEBUG] Intérêt existant:', existingInterest.rows);

    if (existingInterest.rows.length > 0) {
      console.log('❌ [INTEREST DEBUG] Utilisateur déjà intéressé - spam prevention');
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà exprimé votre intérêt pour ce produit',
        data: {
          interested: true,
          alreadyInterested: true
        }
      });
    } else {
      console.log('🔍 [INTEREST DEBUG] 5. Ajout nouvel intérêt...');
      // Add interest
      await db.query(
        'INSERT INTO produit_interet (user_id, product_id) VALUES ($1, $2)',
        [req.user.id, productId]
      );
      console.log('🔍 [INTEREST DEBUG] Intérêt ajouté, création notification...');

      // Create notification for product owner
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [productOwnerId, req.user.id, 'product_interest', 'S\'intéresse à votre produit', productId]
      );
      console.log('✅ [INTEREST DEBUG] Intérêt et notification créés avec succès');

      res.json({
        success: true,
        message: 'Intérêt exprimé',
        data: {
          interested: true
        }
      });
    }

  } catch (error) {
    console.error('❌ [INTEREST DEBUG] Erreur intérêt produit:', {
      error: error.message,
      stack: error.stack,
      productId,
      userId: req.user.id
    });
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'expression de l\'intérêt'
    });
  }
}));

// @desc    Get users interested in product
// @route   GET /api/products/:productId/interested
// @access  Private
router.get('/:productId/interested', protect, asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  if (!isValidUUID(productId)) {
    return res.status(400).json({
      success: false,
      message: 'ID produit invalide'
    });
  }

  try {
    // Check if product belongs to user
    const productResult = await db.query(
      'SELECT user_id FROM products WHERE id = $1',
      [productId]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé'
      });
    }

    if (productResult.rows[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à voir les intéressés de ce produit'
      });
    }

    const { limit: limitNum, offset } = calculatePagination(page, limit);

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.pays, pi.created_at as interest_date
       FROM produit_interet pi
       JOIN utilisateurs u ON pi.user_id = u.id
       WHERE pi.product_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )
       ORDER BY pi.created_at DESC
       LIMIT $3 OFFSET $4`,
      [productId, req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM produit_interet pi
       JOIN utilisateurs u ON pi.user_id = u.id
       WHERE pi.product_id = $1
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $2
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $2
       )`,
      [productId, req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const interestedUsers = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(interestedUsers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération intéressés produit:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs intéressés'
    });
  }
}));

// @desc    Get product categories
// @route   GET /api/products/categories
// @access  Public
router.get('/categories', asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT DISTINCT categorie, COUNT(*) as count
       FROM products
       WHERE (date_expiration IS NULL OR date_expiration > NOW())
       GROUP BY categorie
       ORDER BY count DESC, categorie ASC`
    );

    const categories = result.rows;

    res.json({
      success: true,
      data: {
        categories
      }
    });

  } catch (error) {
    console.error('Erreur récupération catégories:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories'
    });
  }
}));

// @desc    Get user's products
// @route   GET /api/products/user/:userId
// @access  Public
router.get('/user/:userId', optionalAuth, asyncHandler(async (req, res) => {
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
    if (req.user && userId !== req.user.id) {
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
      `SELECT p.*, u.nom as user_nom, u.prenom as user_prenom,
              u.username, u.photo as user_photo, u.badge_verified, u.pays as user_pays,
              (SELECT COUNT(*) FROM produit_interet WHERE product_id = p.id) as interest_count,
              CASE
                WHEN $3::uuid IS NOT NULL THEN (
                  SELECT COUNT(*) FROM produit_interet
                  WHERE product_id = p.id AND user_id = $3
                ) > 0
                ELSE false
              END as user_interested
       FROM products p
       JOIN utilisateurs u ON p.user_id = u.id
       WHERE p.user_id = $1
       AND (p.date_expiration IS NULL OR p.date_expiration > NOW())
       AND p.created_at > NOW() - INTERVAL '30 days'
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $4`,
      [userId, limitNum, req.user?.id || null, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM products
       WHERE user_id = $1
       AND (date_expiration IS NULL OR date_expiration > NOW())
       AND created_at > NOW() - INTERVAL '30 days'`,
      [userId]
    );

    const total = parseInt(countResult.rows[0].total);
    const products = result.rows;

    res.json({
      success: true,
      ...formatPaginationResponse(products, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur récupération produits utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits'
    });
  }
}));

module.exports = router;