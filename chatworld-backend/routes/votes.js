// Tous les imports en haut
const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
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

// GET /api/votes/check?voter_id=...&vote_month=...
router.get('/check', asyncHandler(async (req, res) => {
  const { voter_id, vote_month } = req.query;
  if (!voter_id || !vote_month) {
    return res.status(400).json({ success: false, message: 'Paramètres manquants' });
  }
  try {
    const check = await db.query(
      'SELECT 1 FROM votes WHERE voter_id = $1 AND vote_month = $2',
      [voter_id, vote_month]
    );
    res.json({ success: true, hasVoted: check.rowCount > 0 });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur lors de la vérification', error: err.message });
  }
}));

// POST /api/votes : voter pour un utilisateur (1 fois/mois)
router.post('/', protect, asyncHandler(async (req, res) => {
  const voterId = req.user.id;
  const { voted_for_id } = req.body;
  if (!voted_for_id) return res.status(400).json({ success: false, message: 'ID cible manquant' });
  if (voterId === voted_for_id) return res.status(400).json({ success: false, message: 'Impossible de voter pour soi-même' });
  // Vérifier si déjà voté ce mois
  const month = new Date().toISOString().slice(0, 7) + '-01';
  const check = await db.query(
    'SELECT 1 FROM votes WHERE voter_id = $1 AND voted_for_id = $2 AND vote_month = $3',
    [voterId, voted_for_id, month]
  );
  if (check.rowCount > 0) {
    return res.status(409).json({ success: false, message: 'Vous avez déjà voté pour cet utilisateur ce mois-ci.' });
  }
  // Insérer le vote
  await db.query(
    'INSERT INTO votes (voter_id, voted_for_id, vote_month) VALUES ($1, $2, $3)',
    [voterId, voted_for_id, month]
  );
  // Créer une notification pour l'utilisateur voté
  await db.query(
    `INSERT INTO notifications (recipient_id, sender_id, type, content, created_at) VALUES ($1, $2, $3, $4, NOW())`,
    [voted_for_id, voterId, 'vote', 'a voté pour vous ce mois-ci']
  );
  res.json({ success: true, message: 'Vote enregistré et notification envoyée.' });
}));

// GET /api/votes/top30 : top 30 utilisateurs du mois
router.get('/top30', protect, asyncHandler(async (req, res) => {
  const month = new Date().toISOString().slice(0, 7) + '-01';
  const result = await db.query(`
    SELECT
      u.id,
      u.nom,
      u.prenom,
      u.username,
      u.photo,
      u.badge_verified,
      u.pays,
      u.is_pro,
      COUNT(v.id) as votes,
      (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
      (SELECT COALESCE(SUM(view_count), 0) FROM photos WHERE utilisateur_id = u.id) +
      (SELECT COALESCE(SUM(view_count), 0) FROM videos WHERE utilisateur_id = u.id) +
      (SELECT COALESCE(SUM(view_count), 0) FROM stories WHERE user_id = u.id) as views_count,
      (SELECT COUNT(*) FROM commentaires c
       JOIN photos p ON c.photo_id = p.id WHERE p.utilisateur_id = u.id) +
      (SELECT COUNT(*) FROM commentaires c
       JOIN videos v ON c.video_id = v.id WHERE v.utilisateur_id = u.id) as comment_count
    FROM votes v
    JOIN utilisateurs u ON v.voted_for_id = u.id
    WHERE v.vote_month = $1
    GROUP BY u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified, u.pays, u.is_pro
    ORDER BY votes DESC, u.nom ASC
    LIMIT 30
  `, [month]);
  res.json({ success: true, data: result.rows });
}));

// (Optionnel) autres routes personnalisées ici...

// @desc    Get user's voting status for current month
// @route   GET /api/votes/status
// @access  Private
router.get('/status', protect, asyncHandler(async (req, res) => {
  try {
    const currentMonth = new Date();
    currentMonth.setDate(1);
    const voteMonth = currentMonth.toISOString().split('T')[0];

    // Check if user has voted this month
    const voteResult = await db.query(
      `SELECT v.*, u.nom, u.prenom, u.username, u.photo
       FROM votes v
       JOIN utilisateurs u ON v.voted_for_id = u.id
       WHERE v.voter_id = $1 AND v.vote_month = $2`,
      [req.user.id, voteMonth]
    );

    const hasVoted = voteResult.rows.length > 0;
    const votedFor = hasVoted ? voteResult.rows[0] : null;

    // Get user's current rank this month
    const rankResult = await db.query(
      `SELECT rank FROM (
         SELECT voted_for_id, COUNT(*) as vote_count,
                RANK() OVER (ORDER BY COUNT(*) DESC) as rank
         FROM votes
         WHERE vote_month = $1
         GROUP BY voted_for_id
       ) ranked
       WHERE voted_for_id = $2`,
      [voteMonth, req.user.id]
    );

    const currentRank = rankResult.rows.length > 0 ? parseInt(rankResult.rows[0].rank) : null;

    // Get total votes received this month
    const votesReceivedResult = await db.query(
      'SELECT COUNT(*) as votes_received FROM votes WHERE voted_for_id = $1 AND vote_month = $2',
      [req.user.id, voteMonth]
    );

    const votesReceived = parseInt(votesReceivedResult.rows[0].votes_received);

    res.json({
      success: true,
      data: {
        has_voted: hasVoted,
        voted_for: votedFor ? {
          id: votedFor.voted_for_id,
          nom: votedFor.nom,
          prenom: votedFor.prenom,
          username: votedFor.username,
          photo: votedFor.photo
        } : null,
        current_rank: currentRank,
        votes_received: votesReceived,
        month: new Date().toISOString().slice(0, 7)
      }
    });

  } catch (error) {
    console.error('Erreur statut vote:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du statut'
    });
  }
}));

// @desc    Get users who voted for a specific user
// @route   GET /api/votes/user/:userId/voters
// @access  Private
router.get('/user/:userId/voters', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page = 1, limit = 20, month } = req.query;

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

    let voteMonth;
    if (month) {
      // Validate month format (YYYY-MM)
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          message: 'Format de mois invalide (utilisez YYYY-MM)'
        });
      }
      voteMonth = `${month}-01`;
    } else {
      // Current month
      const currentMonth = new Date();
      currentMonth.setDate(1);
      voteMonth = currentMonth.toISOString().split('T')[0];
    }

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, v.created_at as vote_date
       FROM votes v
       JOIN utilisateurs u ON v.voter_id = u.id
       WHERE v.voted_for_id = $1 AND v.vote_month = $2
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $3
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $3
       )
       ORDER BY v.created_at DESC
       LIMIT $4 OFFSET $5`,
      [userId, voteMonth, req.user.id, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM votes v
       JOIN utilisateurs u ON v.voter_id = u.id
       WHERE v.voted_for_id = $1 AND v.vote_month = $2
       AND u.id NOT IN (
         SELECT bloque_id FROM blocages WHERE bloqueur_id = $3
         UNION
         SELECT bloqueur_id FROM blocages WHERE bloque_id = $3
       )`,
      [userId, voteMonth, req.user.id]
    );

    const total = parseInt(countResult.rows[0].total);
    const voters = result.rows.map(user => formatUserResponse(user));

    res.json({
      success: true,
      ...formatPaginationResponse(voters, total, page, limitNum),
      month: voteMonth.slice(0, 7)
    });

  } catch (error) {
    console.error('Erreur récupération voteurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des voteurs'
    });
  }
}));

// @desc    Get vote statistics
// @route   GET /api/votes/stats
// @access  Public
router.get('/stats', asyncHandler(async (req, res) => {
  try {
    // Current month stats
    const currentMonth = new Date();
    currentMonth.setDate(1);
    const voteMonth = currentMonth.toISOString().split('T')[0];

    const currentMonthStats = await db.query(
      `SELECT
         COUNT(DISTINCT voter_id) as total_voters,
         COUNT(DISTINCT voted_for_id) as total_voted_for,
         COUNT(*) as total_votes
       FROM votes
       WHERE vote_month = $1`,
      [voteMonth]
    );

    // All time stats
    const allTimeStats = await db.query(
      `SELECT
         COUNT(DISTINCT voter_id) as total_voters,
         COUNT(DISTINCT voted_for_id) as total_voted_for,
         COUNT(*) as total_votes,
         COUNT(DISTINCT vote_month) as total_months
       FROM votes`
    );

    // Top voted user of current month
    const topUserResult = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              COUNT(v.voted_for_id) as vote_count
       FROM votes v
       JOIN utilisateurs u ON v.voted_for_id = u.id
       WHERE v.vote_month = $1
       GROUP BY u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified
       ORDER BY COUNT(v.voted_for_id) DESC
       LIMIT 1`,
      [voteMonth]
    );

    const stats = {
      current_month: {
        ...currentMonthStats.rows[0],
        month: voteMonth.slice(0, 7),
        top_user: topUserResult.rows.length > 0 ? {
          ...formatUserResponse(topUserResult.rows[0]),
          vote_count: parseInt(topUserResult.rows[0].vote_count)
        } : null
      },
      all_time: allTimeStats.rows[0]
    };

    // Convert string numbers to integers
    Object.keys(stats.current_month).forEach(key => {
      if (typeof stats.current_month[key] === 'string' && !isNaN(stats.current_month[key])) {
        stats.current_month[key] = parseInt(stats.current_month[key]);
      }
    });

    Object.keys(stats.all_time).forEach(key => {
      if (typeof stats.all_time[key] === 'string' && !isNaN(stats.all_time[key])) {
        stats.all_time[key] = parseInt(stats.all_time[key]);
      }
    });

    res.json({
      success: true,
      data: {
        stats
      }
    });

  } catch (error) {
    console.error('Erreur statistiques votes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
}));

// @desc    Get available voting months
// @route   GET /api/votes/months
// @access  Public
router.get('/months', asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT DISTINCT vote_month,
              COUNT(*) as total_votes,
              COUNT(DISTINCT voted_for_id) as unique_recipients
       FROM votes
       GROUP BY vote_month
       ORDER BY vote_month DESC`
    );

    const months = result.rows.map(row => ({
      month: row.vote_month.slice(0, 7), // YYYY-MM format
      total_votes: parseInt(row.total_votes),
      unique_recipients: parseInt(row.unique_recipients)
    }));

    res.json({
      success: true,
      data: {
        months
      }
    });

  } catch (error) {
    console.error('Erreur récupération mois votes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des mois'
    });
  }
}));

// @desc    Create test votes (development only)
// @route   POST /api/votes/create-test-data
// @access  Public (for testing)
router.post('/create-test-data', asyncHandler(async (req, res) => {
  try {
    const month = new Date().toISOString().slice(0, 7) + '-01';

    // Get some users to create test votes
    const usersResult = await db.query(
      'SELECT id FROM utilisateurs LIMIT 10'
    );

    if (usersResult.rows.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Besoin d\'au moins 2 utilisateurs pour créer des votes test'
      });
    }

    const users = usersResult.rows;
    let createdVotes = 0;

    // Create test votes between users
    for (let i = 0; i < users.length; i++) {
      for (let j = 0; j < users.length; j++) {
        if (i !== j && Math.random() > 0.5) { // Random votes
          try {
            await db.query(
              'INSERT INTO votes (voter_id, voted_for_id, vote_month) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
              [users[i].id, users[j].id, month]
            );
            createdVotes++;
          } catch (err) {
            // Ignore conflicts
          }
        }
      }
    }

    res.json({
      success: true,
      message: `${createdVotes} votes test créés pour le mois ${month.slice(0, 7)}`,
      data: { votes_created: createdVotes, month: month.slice(0, 7) }
    });

  } catch (error) {
    console.error('Erreur création votes test:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création des votes test'
    });
  }
}));

module.exports = router;