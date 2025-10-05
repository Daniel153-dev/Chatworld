const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();
const db = require('../config/database');
const { protect } = require('../middleware/auth');

// @desc    Enregistre une visite de profil
// @route   POST /api/profile-views
// @access  Private
router.post('/', protect, asyncHandler(async (req, res) => {
  const viewerId = req.user.id;
  const { viewedProfileId } = req.body;

  if (!viewedProfileId || viewedProfileId === viewerId) {
    return res.status(400).json({ success: false, message: 'ID du profil à visiter invalide.' });
  }

  // Vérifie s'il y a déjà une visite dans les 24 dernières heures
  const { rows } = await db.query(
    `SELECT 1 FROM profile_views
      WHERE viewer_id = $1
        AND viewed_profile_id = $2
        AND created_at > NOW() - INTERVAL '24 hours'`,
    [viewerId, viewedProfileId]
  );

  if (rows.length > 0) {
    return res.json({ success: true, message: 'Déjà visité dans les 24h.' });
  }

  await db.query(
    `INSERT INTO profile_views (viewer_id, viewed_profile_id, created_at)
     VALUES ($1, $2, NOW())`,
    [viewerId, viewedProfileId]
  );

  res.json({ success: true, message: 'Visite enregistrée.' });
}));

module.exports = router;
