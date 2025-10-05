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
  const { query, type = 'all', page = 1, limit = 20 } = req.query;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'La recherche doit contenir au moins 2 caractères'
    });
  }

  try {
    console.log('Recherche pour:', query);
    const { limit: limitNum, offset } = calculatePagination(page, limit);
    const searchTerm = `%${query.trim()}%`;

    let results = {};

    if (type === 'all' || type === 'users') {
      console.log('Recherche d\'utilisateurs...');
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

      console.log('Utilisateurs trouvés:', userResult.rows.length);
      results.users = userResult.rows.map(user => formatUserResponse(user));
    }

    if (type === 'all' || type === 'photos') {
      console.log('Recherche de photos...');
      results.photos = []; // Temporairement vide pour déboguer
    }

    if (type === 'all' || type === 'videos') {
      console.log('Recherche de vidéos...');
      results.videos = []; // Temporairement vide pour déboguer
    }

    console.log('Résultats:', results);
    res.json({
      success: true,
      data: results,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        hasNextPage: false // Simplifié pour le débogage
      }
    });

  } catch (error) {
    console.error('Erreur lors de la recherche:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche',
      error: error.message
    });
  }
}));

module.exports = router;