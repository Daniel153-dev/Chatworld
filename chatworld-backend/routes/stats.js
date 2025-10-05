const express = require('express');
const asyncHandler = require('express-async-handler');

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const { isValidUUID } = require('../utils/helpers');

const router = express.Router();

/**
 * @desc   Répartition démographique des visiteurs du profil (sexe, pays, âge)
 * @route  GET /api/stats/user/:userId/profile-views-demographics
 * @access Private
 */
router.get('/user/:userId/profile-views-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM profile_views pv
      JOIN utilisateurs u ON pv.viewer_id = u.id
      WHERE pv.viewed_profile_id = $1
      GROUP BY u.sexe
    `, [userId]);
    // Pays
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM profile_views pv
      JOIN utilisateurs u ON pv.viewer_id = u.id
      WHERE pv.viewed_profile_id = $1
      GROUP BY u.pays
    `, [userId]);
    // Âge (par tranche)
    const ageRes = await db.query(`
      SELECT
        CASE
          WHEN date_de_naissance IS NULL THEN 'Inconnu'
          ELSE
            CASE
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) < 18 THEN '-18'
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 18 AND 24 THEN '18-24'
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 25 AND 34 THEN '25-34'
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 35 AND 44 THEN '35-44'
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 45 AND 54 THEN '45-54'
              WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) >= 55 THEN '55+'
              ELSE 'Inconnu'
            END
        END as age_range,
        COUNT(*) as count
      FROM profile_views pv
      JOIN utilisateurs u ON pv.viewer_id = u.id
      WHERE pv.viewed_profile_id = $1
      GROUP BY age_range
      ORDER BY age_range
    `, [userId]);
    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows,
        age: ageRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics profile views:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

// @desc    Get user statistics
// @route   GET /api/stats/user/:userId
// @access  Private
router.get('/user/:userId', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { period = '30d' } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({
      success: false,
      message: 'ID utilisateur invalide'
    });
  }

  // Only allow users to see their own detailed stats
  if (userId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Accès refusé'
    });
  }

  try {
    // Calculate date range based on period
    let dateCondition = '';
    switch (period) {
      case '7d':
        dateCondition = "AND created_at > NOW() - INTERVAL '7 days'";
        break;
      case '30d':
        dateCondition = "AND created_at > NOW() - INTERVAL '30 days'";
        break;
      case '90d':
        dateCondition = "AND created_at > NOW() - INTERVAL '90 days'";
        break;
      case '1y':
        dateCondition = "AND created_at > NOW() - INTERVAL '1 year'";
        break;
      case 'all':
      default:
        dateCondition = '';
        break;
    }

    // Get comprehensive user statistics
    const stats = await db.query(
      `SELECT
         -- Content stats
         (SELECT COUNT(*) FROM photos WHERE utilisateur_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as photos_count,
         (SELECT COUNT(*) FROM videos WHERE utilisateur_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as videos_count,
         (SELECT COUNT(*) FROM stories WHERE user_id = $1 ${dateCondition}) as stories_count,

         -- Engagement stats
         (SELECT COALESCE(SUM(view_count), 0) FROM photos WHERE utilisateur_id = $1) as total_photo_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM videos WHERE utilisateur_id = $1) as total_video_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM stories WHERE user_id = $1) as total_story_views,

         -- Comments received
         (SELECT COUNT(*) FROM commentaires c
          JOIN photos p ON c.photo_id = p.id
          WHERE p.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as photo_comments,
         (SELECT COUNT(*) FROM commentaires c
          JOIN videos v ON c.video_id = v.id
          WHERE v.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as video_comments,

         -- Social stats
         (SELECT COUNT(*) FROM followers WHERE following_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as new_followers,
         (SELECT COUNT(*) FROM followers WHERE follower_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as new_following,

         -- Profile views
         (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 ${dateCondition}) as profile_views,

         -- Business stats
         (SELECT COUNT(*) FROM products WHERE user_id = $1 ${dateCondition}) as products_created,
         (SELECT COUNT(*) FROM produit_interet pi
          JOIN products p ON pi.product_id = p.id
          WHERE p.user_id = $1 ${dateCondition.replace('created_at', 'pi.created_at')}) as product_interests,

         -- Collaboration stats
         (SELECT COUNT(*) FROM offres_collaboration WHERE utilisateur_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as collaboration_offers,
         (SELECT COUNT(*) FROM interets_collaboration ic
          JOIN offres_collaboration oc ON ic.offre_id = oc.id
          WHERE oc.utilisateur_id = $1 ${dateCondition.replace('created_at', 'ic.date_interet')}) as collaboration_interests,

         -- Message stats
         (SELECT COUNT(*) FROM messages WHERE sender_id = $1 ${dateCondition}) as messages_sent,
         (SELECT COUNT(*) FROM messages WHERE receiver_id = $1 ${dateCondition}) as messages_received,

         -- Voting stats
         (SELECT COUNT(*) FROM votes WHERE voted_for_id = $1 ${dateCondition}) as votes_received,
         (SELECT COUNT(*) FROM votes WHERE voter_id = $1 ${dateCondition}) as votes_given`,
      [userId]
    );

    // Get growth data (compare with previous period)
    let previousPeriodCondition = '';
    switch (period) {
      case '7d':
        previousPeriodCondition = "AND created_at BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days'";
        break;
      case '30d':
        previousPeriodCondition = "AND created_at BETWEEN NOW() - INTERVAL '60 days' AND NOW() - INTERVAL '30 days'";
        break;
      case '90d':
        previousPeriodCondition = "AND created_at BETWEEN NOW() - INTERVAL '180 days' AND NOW() - INTERVAL '90 days'";
        break;
      case '1y':
        previousPeriodCondition = "AND created_at BETWEEN NOW() - INTERVAL '2 years' AND NOW() - INTERVAL '1 year'";
        break;
    }

    let growth = null;
    if (previousPeriodCondition) {
      const previousStats = await db.query(
        `SELECT
           (SELECT COUNT(*) FROM followers WHERE following_id = $1 ${previousPeriodCondition.replace('created_at', 'date_creation')}) as prev_followers,
           (SELECT COUNT(*) FROM photos WHERE utilisateur_id = $1 ${previousPeriodCondition.replace('created_at', 'date_creation')}) as prev_photos,
           (SELECT COUNT(*) FROM videos WHERE utilisateur_id = $1 ${previousPeriodCondition.replace('created_at', 'date_creation')}) as prev_videos`,
        [userId]
      );

      const current = stats.rows[0];
      const previous = previousStats.rows[0];

      growth = {
        followers: {
          current: parseInt(current.new_followers),
          previous: parseInt(previous.prev_followers),
          change: parseInt(current.new_followers) - parseInt(previous.prev_followers)
        },
        photos: {
          current: parseInt(current.photos_count),
          previous: parseInt(previous.prev_photos),
          change: parseInt(current.photos_count) - parseInt(previous.prev_photos)
        },
        videos: {
          current: parseInt(current.videos_count),
          previous: parseInt(previous.prev_videos),
          change: parseInt(current.videos_count) - parseInt(previous.prev_videos)
        }
      };
    }

    // Convert string numbers to integers
    const formattedStats = {};
    Object.keys(stats.rows[0]).forEach(key => {
      formattedStats[key] = parseInt(stats.rows[0][key]) || 0;
    });

    res.json({
      success: true,
      data: {
        period,
        stats: formattedStats,
        growth,
        calculated_metrics: {
          total_content: formattedStats.photos_count + formattedStats.videos_count + formattedStats.stories_count,
          total_views: formattedStats.total_photo_views + formattedStats.total_video_views + formattedStats.total_story_views,
          total_comments: formattedStats.photo_comments + formattedStats.video_comments,
          engagement_rate: formattedStats.total_photo_views + formattedStats.total_video_views > 0
            ? ((formattedStats.photo_comments + formattedStats.video_comments) / (formattedStats.total_photo_views + formattedStats.total_video_views) * 100).toFixed(2)
            : 0
        }
      }
    });

  } catch (error) {
    console.error('Erreur statistiques utilisateur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques',
      error: error && error.message ? error.message : error
    });
  }
}));

// @desc    Get platform statistics (Admin only)
// @route   GET /api/stats/platform
// @access  Private/Admin
router.get('/platform', protect, asyncHandler(async (req, res) => {
  // For this demo, we'll allow all authenticated users to see basic platform stats
  // In production, you'd want to restrict this to admins only

  try {
    const stats = await db.query(
      `SELECT
         -- User stats
         (SELECT COUNT(*) FROM utilisateurs) as total_users,
         (SELECT COUNT(*) FROM utilisateurs WHERE created_at > NOW() - INTERVAL '7 days') as users_this_week,
         (SELECT COUNT(*) FROM utilisateurs WHERE created_at > NOW() - INTERVAL '30 days') as users_this_month,
         (SELECT COUNT(*) FROM utilisateurs WHERE is_online = true) as users_online,
         (SELECT COUNT(*) FROM utilisateurs WHERE badge_verified = true) as verified_users,
         (SELECT COUNT(*) FROM utilisateurs WHERE is_pro = true) as pro_users,

         -- Content stats
         (SELECT COUNT(*) FROM photos) as total_photos,
         (SELECT COUNT(*) FROM videos) as total_videos,
         (SELECT COUNT(*) FROM stories) as total_stories,
         (SELECT COUNT(*) FROM photos WHERE date_creation > NOW() - INTERVAL '24 hours') as photos_today,
         (SELECT COUNT(*) FROM videos WHERE date_creation > NOW() - INTERVAL '24 hours') as videos_today,
         (SELECT COUNT(*) FROM stories WHERE created_at > NOW() - INTERVAL '24 hours') as stories_today,

         -- Engagement stats
         (SELECT COALESCE(SUM(view_count), 0) FROM photos) as total_photo_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM videos) as total_video_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM stories) as total_story_views,
         (SELECT COUNT(*) FROM commentaires) as total_comments,
         (SELECT COUNT(*) FROM followers) as total_follows,

         -- Message stats
         (SELECT COUNT(*) FROM messages) as total_messages,
         (SELECT COUNT(*) FROM messages WHERE created_at > NOW() - INTERVAL '24 hours') as messages_today,
         (SELECT COUNT(*) FROM conversations) as total_conversations,

         -- Business stats
         (SELECT COUNT(*) FROM products) as total_products,
         (SELECT COUNT(*) FROM offres_collaboration) as total_collaborations,
         (SELECT COUNT(*) FROM votes) as total_votes,

         -- Activity stats
         (SELECT COUNT(*) FROM notifications WHERE created_at > NOW() - INTERVAL '24 hours') as notifications_today`
    );

    // Get top countries
    const topCountries = await db.query(
      `SELECT pays, COUNT(*) as user_count
       FROM utilisateurs
       WHERE pays IS NOT NULL
       GROUP BY pays
       ORDER BY user_count DESC
       LIMIT 10`
    );

    // Get growth trends (last 7 days)
    const growthTrends = await db.query(
      `SELECT
         DATE(created_at) as date,
         COUNT(*) as new_users
       FROM utilisateurs
       WHERE created_at > NOW() - INTERVAL '7 days'
       GROUP BY DATE(created_at)
       ORDER BY date DESC`
    );

    // Convert string numbers to integers
    const formattedStats = {};
    Object.keys(stats.rows[0]).forEach(key => {
      formattedStats[key] = parseInt(stats.rows[0][key]) || 0;
    });

    res.json({
      success: true,
      data: {
        stats: formattedStats,
        top_countries: topCountries.rows.map(row => ({
          country: row.pays,
          user_count: parseInt(row.user_count)
        })),
        growth_trends: growthTrends.rows.map(row => ({
          date: row.date,
          new_users: parseInt(row.new_users)
        })),
        calculated_metrics: {
          total_content: formattedStats.total_photos + formattedStats.total_videos + formattedStats.total_stories,
          total_views: formattedStats.total_photo_views + formattedStats.total_video_views + formattedStats.total_story_views,
          average_content_per_user: formattedStats.total_users > 0
            ? Math.round((formattedStats.total_photos + formattedStats.total_videos + formattedStats.total_stories) / formattedStats.total_users * 100) / 100
            : 0,
          user_activity_rate: formattedStats.total_users > 0
            ? Math.round((formattedStats.users_online / formattedStats.total_users) * 100 * 100) / 100
            : 0
        }
      }
    });

  } catch (error) {
    console.error('Erreur statistiques plateforme:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques de la plateforme'
    });
  }
}));

// @desc    Get content performance statistics
// @route   GET /api/stats/content/:contentType/:contentId
// @access  Private
router.get('/content/:contentType/:contentId', protect, asyncHandler(async (req, res) => {
  const { contentType, contentId } = req.params;
  const { period = '30d' } = req.query;

  if (!isValidUUID(contentId)) {
    return res.status(400).json({
      success: false,
      message: 'ID contenu invalide'
    });
  }

  const validTypes = ['photo', 'video', 'story'];
  if (!validTypes.includes(contentType)) {
    return res.status(400).json({
      success: false,
      message: 'Type de contenu invalide'
    });
  }

  try {
    let table = '';
    let userIdField = '';
    let createdAtField = '';

    switch (contentType) {
      case 'photo':
        table = 'photos';
        userIdField = 'utilisateur_id';
        createdAtField = 'date_creation';
        break;
      case 'video':
        table = 'videos';
        userIdField = 'utilisateur_id';
        createdAtField = 'date_creation';
        break;
      case 'story':
        table = 'stories';
        userIdField = 'user_id';
        createdAtField = 'created_at';
        break;
    }

    // Check if content belongs to user
    const contentCheck = await db.query(
      `SELECT ${userIdField} as owner_id FROM ${table} WHERE id = $1`,
      [contentId]
    );

    if (contentCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Contenu non trouvé'
      });
    }

    if (contentCheck.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à voir les statistiques de ce contenu'
      });
    }

    // Get content statistics
    let stats = {};

    if (contentType === 'photo') {
      const photoStats = await db.query(
        `SELECT
           view_count,
           comment_count,
           total_rating,
           rating_count,
           (SELECT COUNT(*) FROM photo_reports WHERE photo_id = $1) as report_count
         FROM photos WHERE id = $1`,
        [contentId]
      );
      stats = photoStats.rows[0];
    } else if (contentType === 'video') {
      const videoStats = await db.query(
        `SELECT
           view_count,
           comment_count,
           (SELECT COUNT(*) FROM video_shares WHERE video_id = $1) as share_count,
           (SELECT COUNT(*) FROM video_reports WHERE video_id = $1) as report_count
         FROM videos WHERE id = $1`,
        [contentId]
      );
      stats = videoStats.rows[0];
    } else if (contentType === 'story') {
      const storyStats = await db.query(
        `SELECT
           view_count,
           array_length(viewer_ids, 1) as unique_viewers
         FROM stories WHERE id = $1`,
        [contentId]
      );
      stats = storyStats.rows[0];
    }

    // Convert string numbers to integers
    const formattedStats = {};
    Object.keys(stats).forEach(key => {
      formattedStats[key] = parseInt(stats[key]) || 0;
    });

    res.json({
      success: true,
      data: {
        content_type: contentType,
        content_id: contentId,
        period,
        stats: formattedStats
      }
    });

  } catch (error) {
    console.error('Erreur statistiques contenu:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques du contenu'
    });
  }
}));

// @desc    Get analytics summary
// @route   GET /api/stats/analytics
// @access  Private
router.get('/analytics', protect, asyncHandler(async (req, res) => {
  const { period = '30d' } = req.query;

  try {
    // Calculate date condition
    let dateCondition = '';
    switch (period) {
      case '7d':
        dateCondition = "WHERE created_at > NOW() - INTERVAL '7 days'";
        break;
      case '30d':
        dateCondition = "WHERE created_at > NOW() - INTERVAL '30 days'";
        break;
      case '90d':
        dateCondition = "WHERE created_at > NOW() - INTERVAL '90 days'";
        break;
      case '1y':
        dateCondition = "WHERE created_at > NOW() - INTERVAL '1 year'";
        break;
      default:
        dateCondition = '';
        break;
    }

    // Get user's analytics summary
    const analytics = await db.query(
      `SELECT
         -- Profile analytics
         (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 ${dateCondition}) as profile_views,
         (SELECT COUNT(*) FROM followers WHERE following_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as new_followers,

         -- Content performance
         (SELECT COALESCE(AVG(view_count), 0) FROM photos WHERE utilisateur_id = $1) as avg_photo_views,
         (SELECT COALESCE(AVG(view_count), 0) FROM videos WHERE utilisateur_id = $1) as avg_video_views,
         (SELECT COALESCE(AVG(view_count), 0) FROM stories WHERE user_id = $1) as avg_story_views,

         -- Engagement metrics
         (SELECT COUNT(*) FROM commentaires c
          JOIN photos p ON c.photo_id = p.id
          WHERE p.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as photo_comments,
         (SELECT COUNT(*) FROM commentaires c
          JOIN videos v ON c.video_id = v.id
          WHERE v.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as video_comments,

         -- Business metrics
         (SELECT COUNT(*) FROM produit_interet pi
          JOIN products p ON pi.product_id = p.id
          WHERE p.user_id = $1 ${dateCondition.replace('created_at', 'pi.created_at')}) as product_interests`,
      [req.user.id]
    );

    // Get top performing content
    const topContent = await db.query(
      `(SELECT 'photo' as type, id, view_count as performance_metric, date_creation as created_at
        FROM photos WHERE utilisateur_id = $1
        ORDER BY view_count DESC LIMIT 5)
       UNION ALL
       (SELECT 'video' as type, id, view_count as performance_metric, date_creation as created_at
        FROM videos WHERE utilisateur_id = $1
        ORDER BY view_count DESC LIMIT 5)
       ORDER BY performance_metric DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Format results
    const formattedAnalytics = {};
    Object.keys(analytics.rows[0]).forEach(key => {
      formattedAnalytics[key] = parseFloat(analytics.rows[0][key]) || 0;
    });

    res.json({
      success: true,
      data: {
        period,
        analytics: formattedAnalytics,
        top_content: topContent.rows.map(content => ({
          type: content.type,
          id: content.id,
          performance_metric: parseInt(content.performance_metric),
          created_at: content.created_at
        }))
      }
    });

  } catch (error) {
    console.error('Erreur analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des analytics'
    });
  }
}));

// @desc    Get product interest statistics
// @route   GET /api/stats/product-interests
// @access  Private (Business users)
router.get('/product-interests', protect, asyncHandler(async (req, res) => {
  const { period = 'day', startDate, endDate } = req.query;
  const userId = req.user.id;
  
  let dateFilter = '';
  let groupBy = '';
  let dateFormat = '';
  
  // Configuration selon la période
  switch (period) {
    case 'day':
      dateFormat = "DATE(pi.date_interet) as periode";
      groupBy = "DATE(pi.date_interet)";
      break;
    case 'week':
      dateFormat = "DATE_TRUNC('week', pi.date_interet) as periode";
      groupBy = "DATE_TRUNC('week', pi.date_interet)";
      break;
    case 'month':
      dateFormat = "DATE_TRUNC('month', pi.date_interet) as periode";
      groupBy = "DATE_TRUNC('month', pi.date_interet)";
      break;
    default:
      dateFormat = "DATE(pi.date_interet) as periode";
      groupBy = "DATE(pi.date_interet)";
  }
  
  // Filtres de dates
  if (startDate && endDate) {
    dateFilter = `AND pi.date_interet BETWEEN '${startDate}' AND '${endDate}'`;
  } else {
    // Par défaut, derniers 30 jours
    dateFilter = `AND pi.date_interet >= CURRENT_DATE - INTERVAL '30 days'`;
  }
  
  try {
    // Requête principale pour les statistiques globales
    const statsQuery = `
      SELECT 
        ${dateFormat},
        COUNT(*) as total_interests,
        COUNT(DISTINCT pi.user_id) as unique_users,
        COUNT(DISTINCT pi.product_id) as unique_products,
        COUNT(CASE WHEN u.sexe = 'M' THEN 1 END) as male_users,
        COUNT(CASE WHEN u.sexe = 'F' THEN 1 END) as female_users,
        COUNT(CASE WHEN u.sexe IS NULL OR u.sexe = '' THEN 1 END) as other_users
      FROM produit_interet pi
      JOIN utilisateurs u ON pi.user_id = u.id
      JOIN produits p ON pi.product_id = p.id
      WHERE p.user_id = $1 ${dateFilter}
      GROUP BY ${groupBy}
      ORDER BY periode DESC
    `;
    
    // Requête pour les statistiques par pays
    const countryStatsQuery = `
      SELECT 
        COALESCE(u.pays, 'Non spécifié') as pays,
        COUNT(*) as total_interests,
        COUNT(DISTINCT pi.user_id) as unique_users
      FROM produit_interet pi
      JOIN utilisateurs u ON pi.user_id = u.id
      JOIN produits p ON pi.product_id = p.id
      WHERE p.user_id = $1 ${dateFilter}
      GROUP BY u.pays
      ORDER BY total_interests DESC
      LIMIT 10
    `;
    
    // Requête pour les produits les plus populaires
    const topProductsQuery = `
      SELECT 
        p.id,
        p.nom,
        p.prix,
        p.image_urls,
        COUNT(pi.id) as total_interests,
        COUNT(DISTINCT pi.user_id) as unique_users
      FROM produits p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id ${dateFilter.replace('pi.date_interet', 'pi.date_interet')}
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix, p.image_urls
      ORDER BY total_interests DESC
      LIMIT 10
    `;
    
    // Exécution des requêtes
    const [globalStats, countryStats, topProducts] = await Promise.all([
      db.query(statsQuery, [userId]),
      db.query(countryStatsQuery, [userId]),
      db.query(topProductsQuery, [userId])
    ]);
    
    // Requête pour le résumé général
    const summaryQuery = `
      SELECT 
        COUNT(DISTINCT pi.id) as total_all_time_interests,
        COUNT(DISTINCT pi.user_id) as total_unique_users,
        COUNT(DISTINCT p.id) as total_products,
        COALESCE(AVG(interests_per_product.count), 0) as avg_interests_per_product
      FROM produits p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id
      LEFT JOIN (
        SELECT product_id, COUNT(*) as count
        FROM produit_interet pi2
        JOIN produits p2 ON pi2.product_id = p2.id
        WHERE p2.user_id = $1
        GROUP BY product_id
      ) interests_per_product ON p.id = interests_per_product.product_id
      WHERE p.user_id = $1
    `;
    
    const summary = await db.query(summaryQuery, [userId]);
    
    res.json({
      success: true,
      data: {
        period,
        dateFilter: { startDate, endDate },
        globalStats: globalStats.rows,
        countryStats: countryStats.rows,
        topProducts: topProducts.rows,
        summary: summary.rows[0] || {}
      }
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: error.message
    });
  }
}));

// @desc    Get demographics statistics
// @route   GET /api/stats/demographics
// @access  Private (Business users)
router.get('/demographics', protect, asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { period = 'month' } = req.query;
  
  let dateFilter = "AND pi.date_interet >= CURRENT_DATE - INTERVAL '30 days'";
  
  try {
    // Statistiques par sexe et pays combinées
    const demographicsQuery = `
      SELECT 
        COALESCE(u.sexe, 'Non spécifié') as sexe,
        COALESCE(u.pays, 'Non spécifié') as pays,
        COUNT(*) as total_interests,
        COUNT(DISTINCT pi.user_id) as unique_users,
        COUNT(DISTINCT pi.product_id) as products_interested,
        COALESCE(AVG(EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance)), 0) as avg_age
      FROM produit_interet pi
      JOIN utilisateurs u ON pi.user_id = u.id
      JOIN produits p ON pi.product_id = p.id
      WHERE p.user_id = $1 ${dateFilter}
      GROUP BY u.sexe, u.pays
      ORDER BY total_interests DESC
    `;
    
    const demographics = await db.query(demographicsQuery, [userId]);
    
    // Statistiques par tranche d'âge
    const ageStatsQuery = `
      SELECT 
        CASE 
          WHEN u.date_naissance IS NULL THEN 'Non spécifié'
          WHEN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance) < 18 THEN '<18'
          WHEN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance) BETWEEN 18 AND 24 THEN '18-24'
          WHEN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance) BETWEEN 25 AND 34 THEN '25-34'
          WHEN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance) BETWEEN 35 AND 44 THEN '35-44'
          WHEN EXTRACT(YEAR FROM CURRENT_DATE) - EXTRACT(YEAR FROM u.date_naissance) BETWEEN 45 AND 54 THEN '45-54'
          ELSE '55+'
        END as age_group,
        COUNT(*) as total_interests,
        COUNT(DISTINCT pi.user_id) as unique_users
      FROM produit_interet pi
      JOIN utilisateurs u ON pi.user_id = u.id
      JOIN produits p ON pi.product_id = p.id
      WHERE p.user_id = $1 ${dateFilter}
      GROUP BY age_group
      ORDER BY total_interests DESC
    `;
    
    const ageStats = await db.query(ageStatsQuery, [userId]);
    
    res.json({
      success: true,
      data: {
        demographics: demographics.rows,
        ageGroups: ageStats.rows
      }
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des données démographiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: error.message
    });
  }
}));

// @desc    Get product details with interested users
// @route   GET /api/stats/product-details/:productId
// @access  Private (Business users)
router.get('/product-details/:productId', protect, asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const userId = req.user.id;
  
  try {
    // Vérifier que le produit appartient à l'utilisateur
    const productCheck = await db.query(
      'SELECT * FROM produits WHERE id = $1 AND user_id = $2',
      [productId, userId]
    );
    
    if (productCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit non trouvé ou non autorisé'
      });
    }
    
    // Détails des utilisateurs intéressés
    const interestedUsersQuery = `
      SELECT 
        u.id,
        u.nom,
        u.prenom,
        COALESCE(u.sexe, 'Non spécifié') as sexe,
        COALESCE(u.pays, 'Non spécifié') as pays,
        u.photo_profil,
        pi.date_interet
      FROM produit_interet pi
      JOIN utilisateurs u ON pi.user_id = u.id
      WHERE pi.product_id = $1
      ORDER BY pi.date_interet DESC
    `;
    
    const interestedUsers = await db.query(interestedUsersQuery, [productId]);
    
    res.json({
      success: true,
      data: {
        product: productCheck.rows[0],
        interestedUsers: interestedUsers.rows
      }
    });
    
  } catch (error) {
    console.error('Erreur lors de la récupération des détails:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: error.message
    });
  }
}));

// =================== STATISTIQUES PRODUITS ===================

// Statistiques générales des intérêts produits par période
router.get('/produits/interets/:period', protect, asyncHandler(async (req, res) => {
  try {
    const { period } = req.params; // 'day', 'week', 'month'
    const userId = req.user.id;

    let dateCondition = '';
    let groupBy = '';
    
    switch (period) {
      case 'day':
        dateCondition = "pi.created_at >= CURRENT_DATE";
        groupBy = "DATE(pi.created_at)";
        break;
      case 'week':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        groupBy = "DATE_TRUNC('day', pi.created_at)";
        break;
      case 'month':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '30 days'";
        groupBy = "DATE_TRUNC('day', pi.created_at)";
        break;
      default:
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        groupBy = "DATE_TRUNC('day', pi.created_at)";
    }

    const query = `
      SELECT 
        ${groupBy} as date,
        COUNT(*) as total_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques,
        COUNT(DISTINCT pi.product_id) as produits_avec_interets
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1 AND ${dateCondition}
      GROUP BY ${groupBy}
      ORDER BY date DESC
    `;

    const result = await db.query(query, [userId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur statistiques produits:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
}));

// Statistiques démographiques des intérêts (sexe et pays)
router.get('/produits/demographiques/:period', protect, asyncHandler(async (req, res) => {
  try {
    const { period } = req.params;
    const userId = req.user.id;

    let dateCondition = '';
    switch (period) {
      case 'day':
        dateCondition = "pi.created_at >= CURRENT_DATE";
        break;
      case 'week':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        break;
      case 'month':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '30 days'";
        break;
      default:
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
    }

    // Statistiques par sexe
    const sexeQuery = `
      SELECT 
        u.sexe,
        COUNT(*) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      JOIN utilisateurs u ON pi.user_id = u.id
      WHERE p.user_id = $1 AND ${dateCondition}
      GROUP BY u.sexe
      ORDER BY nombre_interets DESC
    `;

    // Statistiques par pays
    const paysQuery = `
      SELECT 
        u.pays,
        COUNT(*) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      JOIN utilisateurs u ON pi.user_id = u.id
      WHERE p.user_id = $1 AND ${dateCondition}
      GROUP BY u.pays
      ORDER BY nombre_interets DESC
      LIMIT 10
    `;

    const [sexeResult, paysResult] = await Promise.all([
      db.query(sexeQuery, [userId]),
      db.query(paysQuery, [userId])
    ]);

    res.json({
      par_sexe: sexeResult.rows,
      par_pays: paysResult.rows
    });
  } catch (error) {
    console.error('Erreur statistiques démographiques:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
}));

// Top produits avec le plus d'intérêts par période
router.get('/produits/top/:period', protect, asyncHandler(async (req, res) => {
  try {
    const { period } = req.params;
    const userId = req.user.id;

    let dateCondition = '';
    switch (period) {
      case 'day':
        dateCondition = "pi.created_at >= CURRENT_DATE";
        break;
      case 'week':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        break;
      case 'month':
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '30 days'";
        break;
      default:
        dateCondition = "pi.created_at >= CURRENT_DATE - INTERVAL '7 days'";
    }

    const query = `
      SELECT 
        p.id,
        p.nom,
        p.prix,
        p.photo_url,
        COUNT(pi.id) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques,
        u.nom as user_nom,
        u.prenom as user_prenom,
        u.photo as user_photo
      FROM products p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id AND ${dateCondition}
      JOIN utilisateurs u ON p.user_id = u.id
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix, p.photo_url, u.nom, u.prenom, u.photo
      ORDER BY nombre_interets DESC, p.created_at DESC
    `;

    const result = await db.query(query, [userId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Erreur top produits:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
}));

// Résumé global des statistiques
router.get('/produits/resume', protect, asyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;

    // Total des produits de l'utilisateur
    const totalProduitsQuery = `
      SELECT COUNT(*) as total 
      FROM products 
      WHERE user_id = $1
    `;

    // Total des intérêts reçus
    const totalInteretsQuery = `
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1
    `;

    // Intérêts aujourd'hui
    const interetsAujourdhuiQuery = `
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE
    `;

    // Intérêts cette semaine
    const interetsSemaineQuery = `
      SELECT COUNT(*) as total 
      FROM produit_interet pi
      JOIN products p ON pi.product_id = p.id
      WHERE p.user_id = $1 AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
    `;

    const [totalProduits, totalInterets, interetsAujourdhui, interetsSemaine] = await Promise.all([
      db.query(totalProduitsQuery, [userId]),
      db.query(totalInteretsQuery, [userId]),
      db.query(interetsAujourdhuiQuery, [userId]),
      db.query(interetsSemaineQuery, [userId])
    ]);

    res.json({
      total_produits: parseInt(totalProduits.rows[0].total),
      total_interets: parseInt(totalInterets.rows[0].total),
      interets_aujourdhui: parseInt(interetsAujourdhui.rows[0].total),
      interets_semaine: parseInt(interetsSemaine.rows[0].total)
    });
  } catch (error) {
    console.error('Erreur résumé statistiques:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
}));

// Meilleurs produits par période (jour, semaine, mois)
router.get('/produits/meilleurs', protect, asyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;

    // Meilleur produit du jour
    const jourQuery = `
      SELECT 
        p.id,
        p.nom,
        p.prix,
        p.photo_url,
        COUNT(pi.id) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques,
        u.nom as user_nom,
        u.prenom as user_prenom,
        u.photo as user_photo
      FROM products p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id 
        AND pi.created_at >= CURRENT_DATE
      JOIN utilisateurs u ON p.user_id = u.id
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix, p.photo_url, u.nom, u.prenom, u.photo
      HAVING COUNT(pi.id) > 0
      ORDER BY nombre_interets DESC, p.created_at DESC
      LIMIT 1
    `;

    // Meilleur produit de la semaine
    const semaineQuery = `
      SELECT 
        p.id,
        p.nom,
        p.prix,
        p.photo_url,
        COUNT(pi.id) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques,
        u.nom as user_nom,
        u.prenom as user_prenom,
        u.photo as user_photo
      FROM products p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id 
        AND pi.created_at >= CURRENT_DATE - INTERVAL '7 days'
      JOIN utilisateurs u ON p.user_id = u.id
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix, p.photo_url, u.nom, u.prenom, u.photo
      HAVING COUNT(pi.id) > 0
      ORDER BY nombre_interets DESC, p.created_at DESC
      LIMIT 1
    `;

    // Meilleur produit du mois
    const moisQuery = `
      SELECT 
        p.id,
        p.nom,
        p.prix,
        p.photo_url,
        COUNT(pi.id) as nombre_interets,
        COUNT(DISTINCT pi.user_id) as utilisateurs_uniques,
        u.nom as user_nom,
        u.prenom as user_prenom,
        u.photo as user_photo
      FROM products p
      LEFT JOIN produit_interet pi ON p.id = pi.product_id 
        AND pi.created_at >= CURRENT_DATE - INTERVAL '30 days'
      JOIN utilisateurs u ON p.user_id = u.id
      WHERE p.user_id = $1
      GROUP BY p.id, p.nom, p.prix, p.photo_url, u.nom, u.prenom, u.photo
      HAVING COUNT(pi.id) > 0
      ORDER BY nombre_interets DESC, p.created_at DESC
      LIMIT 1
    `;

    const [jourResult, semaineResult, moisResult] = await Promise.all([
      db.query(jourQuery, [userId]),
      db.query(semaineQuery, [userId]),
      db.query(moisQuery, [userId])
    ]);

    res.json({
      meilleur_jour: jourResult.rows[0] || null,
      meilleur_semaine: semaineResult.rows[0] || null,
      meilleur_mois: moisResult.rows[0] || null
    });

  } catch (error) {
    console.error('Erreur meilleurs produits:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Nombre de visites du profil par période (jour, semaine, mois)
 * @route  GET /api/stats/user/:userId/profile-views-breakdown
 * @access Private
 */
router.get('/user/:userId/profile-views-breakdown', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }

  try {
    // Visites aujourd'hui
    const todayResult = await db.query(
      `SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 AND created_at >= CURRENT_DATE`,
      [userId]
    );
    // Visites cette semaine (depuis lundi)
    const weekResult = await db.query(
      `SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 AND created_at >= date_trunc('week', CURRENT_DATE)`,
      [userId]
    );
    // Visites ce mois
    const monthResult = await db.query(
      `SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 AND created_at >= date_trunc('month', CURRENT_DATE)`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        today: parseInt(todayResult.rows[0].count, 10),
        week: parseInt(weekResult.rows[0].count, 10),
        month: parseInt(monthResult.rows[0].count, 10)
      }
    });
  } catch (error) {
    console.error('Erreur breakdown profile views:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

// =================== DONNÉES DÉMOGRAPHIQUES SPÉCIFIQUES PAR ACTION ===================

/**
 * @desc   Répartition démographique des commentaires vidéos (sexe, pays)
 * @route  GET /api/stats/user/:userId/video-comments-demographics
 * @access Private
 */
router.get('/user/:userId/video-comments-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des utilisateurs qui ont commenté les vidéos
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM commentaires c
      JOIN videos v ON c.video_id = v.id
      JOIN utilisateurs u ON c.utilisateur_id = u.id
      WHERE v.utilisateur_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des utilisateurs qui ont commenté les vidéos
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM commentaires c
      JOIN videos v ON c.video_id = v.id
      JOIN utilisateurs u ON c.utilisateur_id = u.id
      WHERE v.utilisateur_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics commentaires vidéos:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Répartition démographique des commentaires photos (sexe, pays)
 * @route  GET /api/stats/user/:userId/photo-comments-demographics
 * @access Private
 */
router.get('/user/:userId/photo-comments-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des utilisateurs qui ont commenté les photos
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM commentaires c
      JOIN photos p ON c.photo_id = p.id
      JOIN utilisateurs u ON c.utilisateur_id = u.id
      WHERE p.utilisateur_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des utilisateurs qui ont commenté les photos
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM commentaires c
      JOIN photos p ON c.photo_id = p.id
      JOIN utilisateurs u ON c.utilisateur_id = u.id
      WHERE p.utilisateur_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics commentaires photos:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Répartition démographique des vues stories (sexe, pays)
 * @route  GET /api/stats/user/:userId/story-views-demographics
 * @access Private
 */
router.get('/user/:userId/story-views-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des utilisateurs qui ont vu les stories
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM story_views sv
      JOIN stories s ON sv.story_id = s.id
      JOIN utilisateurs u ON sv.viewer_id = u.id
      WHERE s.user_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des utilisateurs qui ont vu les stories
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM story_views sv
      JOIN stories s ON sv.story_id = s.id
      JOIN utilisateurs u ON sv.viewer_id = u.id
      WHERE s.user_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics vues stories:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Répartition démographique des votes (sexe, pays)
 * @route  GET /api/stats/user/:userId/votes-demographics
 * @access Private
 */
router.get('/user/:userId/votes-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des utilisateurs qui ont voté
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM votes v
      JOIN utilisateurs u ON v.voter_id = u.id
      WHERE v.voted_for_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des utilisateurs qui ont voté
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM votes v
      JOIN utilisateurs u ON v.voter_id = u.id
      WHERE v.voted_for_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics votes:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Répartition démographique des vues vidéos (sexe, pays)
 * @route  GET /api/stats/user/:userId/video-views-demographics
 * @access Private
 */
router.get('/user/:userId/video-views-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des utilisateurs qui ont vu les vidéos
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM video_views vv
      JOIN videos v ON vv.video_id = v.id
      JOIN utilisateurs u ON vv.viewer_id = u.id
      WHERE v.utilisateur_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des utilisateurs qui ont vu les vidéos
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM video_views vv
      JOIN videos v ON vv.video_id = v.id
      JOIN utilisateurs u ON vv.viewer_id = u.id
      WHERE v.utilisateur_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics vues vidéos:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Répartition démographique des followers (sexe, pays)
 * @route  GET /api/stats/user/:userId/followers-demographics
 * @access Private
 */
router.get('/user/:userId/followers-demographics', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    // Sexe des followers
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM followers f
      JOIN utilisateurs u ON f.follower_id = u.id
      WHERE f.following_id = $1
      GROUP BY u.sexe
    `, [userId]);

    // Pays des followers
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM followers f
      JOIN utilisateurs u ON f.follower_id = u.id
      WHERE f.following_id = $1
      GROUP BY u.pays
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        sexe: sexeRes.rows,
        pays: paysRes.rows
      }
    });
  } catch (error) {
    console.error('Erreur demographics followers:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Statistiques temporelles des vues stories (par heure)
 * @route  GET /api/stats/user/:userId/story-views-timeline
 * @access Private
 */
router.get('/user/:userId/story-views-timeline', protect, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { period = '24h' } = req.query;

  if (!isValidUUID(userId)) {
    return res.status(400).json({ success: false, message: 'ID utilisateur invalide' });
  }
  if (userId !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    let timeFilter = '';
    let timeFormat = '';

    switch (period) {
      case '24h':
        timeFilter = "sv.viewed_at >= NOW() - INTERVAL '24 hours'";
        timeFormat = "date_trunc('hour', sv.viewed_at)";
        break;
      case '7d':
        timeFilter = "sv.viewed_at >= NOW() - INTERVAL '7 days'";
        timeFormat = "date_trunc('day', sv.viewed_at)";
        break;
      case '30d':
        timeFilter = "sv.viewed_at >= NOW() - INTERVAL '30 days'";
        timeFormat = "date_trunc('day', sv.viewed_at)";
        break;
      default:
        timeFilter = "sv.viewed_at >= NOW() - INTERVAL '24 hours'";
        timeFormat = "date_trunc('hour', sv.viewed_at)";
    }

    // Vues par période temporelle
    const timelineRes = await db.query(`
      SELECT
        ${timeFormat} as time_period,
        COUNT(*) as view_count,
        COUNT(DISTINCT sv.viewer_id) as unique_viewers,
        COUNT(DISTINCT sv.story_id) as stories_viewed
      FROM story_views sv
      JOIN stories s ON sv.story_id = s.id
      WHERE s.user_id = $1 AND ${timeFilter}
      GROUP BY time_period
      ORDER BY time_period DESC
    `, [userId]);

    // Statistiques par sexe pour la période
    const sexeRes = await db.query(`
      SELECT u.sexe, COUNT(*) as count
      FROM story_views sv
      JOIN stories s ON sv.story_id = s.id
      JOIN utilisateurs u ON sv.viewer_id = u.id
      WHERE s.user_id = $1 AND ${timeFilter}
      GROUP BY u.sexe
    `, [userId]);

    // Top pays pour la période
    const paysRes = await db.query(`
      SELECT u.pays, COUNT(*) as count
      FROM story_views sv
      JOIN stories s ON sv.story_id = s.id
      JOIN utilisateurs u ON sv.viewer_id = u.id
      WHERE s.user_id = $1 AND ${timeFilter}
      GROUP BY u.pays
      ORDER BY count DESC
      LIMIT 10
    `, [userId]);

    res.json({
      success: true,
      data: {
        period,
        timeline: timelineRes.rows,
        demographics: {
          sexe: sexeRes.rows,
          pays: paysRes.rows
        }
      }
    });
  } catch (error) {
    console.error('Erreur timeline vues stories:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
}));

/**
 * @desc   Récupérer les statistiques avancées des collaborations
 * @route  GET /api/stats/collaborations
 * @access Public
 */
router.get('/collaborations', asyncHandler(async (req, res) => {
  const { timeframe = 'semaine' } = req.query;
  console.log('📊 Récupération des statistiques avancées des collaborations, période:', timeframe);

  try {
    // Calculer la période en jours
    let periodDays;
    let dateFormat;
    let groupByFormat;

    switch(timeframe) {
      case 'jour':
        periodDays = 1;
        dateFormat = "DATE(ic.date_interet)";
        groupByFormat = "DATE(ic.date_interet)";
        break;
      case 'semaine':
        periodDays = 7;
        dateFormat = "DATE(ic.date_interet)";
        groupByFormat = "DATE(ic.date_interet)";
        break;
      case 'mois':
        periodDays = 30;
        dateFormat = "DATE_TRUNC('week', ic.date_interet)";
        groupByFormat = "DATE_TRUNC('week', ic.date_interet)";
        break;
      default:
        periodDays = 7;
        dateFormat = "DATE(ic.date_interet)";
        groupByFormat = "DATE(ic.date_interet)";
    }

    // 1. Statistiques globales des collaborations
    const totalInterestsQuery = `
      SELECT COUNT(*) as total_interests
      FROM interets_collaboration ic
      JOIN offres_collaboration oc ON ic.offre_id = oc.id
      WHERE ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
    `;

    // 2. Répartition par sexe des utilisateurs intéressés
    const genderStatsQuery = `
      SELECT
        COALESCE(u.sexe, 'Non spécifié') as sexe,
        COUNT(*) as count
      FROM interets_collaboration ic
      JOIN offres_collaboration oc ON ic.offre_id = oc.id
      JOIN utilisateurs u ON ic.utilisateur_id = u.id
      WHERE ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      GROUP BY u.sexe
    `;

    // 3. Répartition par pays des utilisateurs intéressés
    const countryStatsQuery = `
      SELECT
        COALESCE(u.pays, 'Non spécifié') as country,
        COUNT(*) as count
      FROM interets_collaboration ic
      JOIN offres_collaboration oc ON ic.offre_id = oc.id
      JOIN utilisateurs u ON ic.utilisateur_id = u.id
      WHERE ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      GROUP BY u.pays
      ORDER BY count DESC
      LIMIT 10
    `;

    // 4. TOP 10 des offres les plus intéressantes par période
    const topOffersQuery = `
      SELECT
        oc.id,
        oc.titre,
        oc.description,
        oc.image_url,
        oc.date_creation,
        u.nom as creator_nom,
        u.prenom as creator_prenom,
        u.username as creator_username,
        u.photo as creator_photo,
        u.badge_verified as creator_verified,
        COUNT(ic.id) as total_interests,
        COUNT(DISTINCT ic.utilisateur_id) as unique_users_interested
      FROM offres_collaboration oc
      LEFT JOIN interets_collaboration ic ON oc.id = ic.offre_id
        AND ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      JOIN utilisateurs u ON oc.utilisateur_id = u.id
      WHERE oc.date_creation >= NOW() - INTERVAL '90 days'
      GROUP BY oc.id, oc.titre, oc.description, oc.image_url, oc.date_creation,
               u.nom, u.prenom, u.username, u.photo, u.badge_verified
      HAVING COUNT(ic.id) > 0
      ORDER BY total_interests DESC, unique_users_interested DESC
      LIMIT 10
    `;

    // 5. Évolution temporelle des intérêts par jour/semaine
    const timelineQuery = `
      SELECT
        ${dateFormat} as period,
        COUNT(*) as interests_count,
        COUNT(DISTINCT ic.utilisateur_id) as unique_users,
        COUNT(DISTINCT ic.offre_id) as offers_with_interests
      FROM interets_collaboration ic
      WHERE ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      GROUP BY ${groupByFormat}
      ORDER BY period DESC
      LIMIT 30
    `;

    // 6. Statistiques par tranche d'âge
    const ageStatsQuery = `
      SELECT
        CASE
          WHEN u.date_de_naissance IS NULL THEN 'Non spécifié'
          WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) < 18 THEN '< 18 ans'
          WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 18 AND 24 THEN '18-24 ans'
          WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 25 AND 34 THEN '25-34 ans'
          WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 35 AND 44 THEN '35-44 ans'
          WHEN EXTRACT(YEAR FROM AGE(NOW(), u.date_de_naissance)) BETWEEN 45 AND 54 THEN '45-54 ans'
          ELSE '55+ ans'
        END as age_group,
        COUNT(*) as count
      FROM interets_collaboration ic
      JOIN utilisateurs u ON ic.utilisateur_id = u.id
      WHERE ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      GROUP BY age_group
      ORDER BY count DESC
    `;

    // 7. Top créateurs d'offres les plus populaires
    const topCreatorsQuery = `
      SELECT
        u.id,
        u.nom,
        u.prenom,
        u.username,
        u.photo,
        u.badge_verified,
        u.is_pro,
        u.categorie_pro,
        u.pays,
        COUNT(DISTINCT oc.id) as total_offers,
        COUNT(ic.id) as total_interests_received,
        COUNT(DISTINCT ic.utilisateur_id) as unique_users_interested,
        ROUND(AVG(interests_per_offer.count), 2) as avg_interests_per_offer
      FROM utilisateurs u
      JOIN offres_collaboration oc ON u.id = oc.utilisateur_id
      LEFT JOIN interets_collaboration ic ON oc.id = ic.offre_id
        AND ic.date_interet >= NOW() - INTERVAL '${periodDays} days'
      LEFT JOIN (
        SELECT
          oc2.utilisateur_id,
          COUNT(ic2.id) as count
        FROM offres_collaboration oc2
        LEFT JOIN interets_collaboration ic2 ON oc2.id = ic2.offre_id
          AND ic2.date_interet >= NOW() - INTERVAL '${periodDays} days'
        GROUP BY oc2.id, oc2.utilisateur_id
      ) interests_per_offer ON u.id = interests_per_offer.utilisateur_id
      WHERE oc.date_creation >= NOW() - INTERVAL '90 days'
      GROUP BY u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
               u.is_pro, u.categorie_pro, u.pays
      HAVING COUNT(ic.id) > 0
      ORDER BY total_interests_received DESC, unique_users_interested DESC
      LIMIT 10
    `;

    const [totalResult, genderResult, countryResult, topOffersResult, timelineResult, ageStatsResult, topCreatorsResult] = await Promise.all([
      db.query(totalInterestsQuery),
      db.query(genderStatsQuery),
      db.query(countryStatsQuery),
      db.query(topOffersQuery),
      db.query(timelineQuery),
      db.query(ageStatsQuery),
      db.query(topCreatorsQuery)
    ]);

    // Transformer les données pour correspondre au format attendu par le frontend
    const genderStats = {
      male: 0,
      female: 0,
      other: 0
    };

    genderResult.rows.forEach(row => {
      if (row.sexe === 'M' || row.sexe === 'homme' || row.sexe === 'Homme') {
        genderStats.male += parseInt(row.count);
      } else if (row.sexe === 'F' || row.sexe === 'femme' || row.sexe === 'Femme') {
        genderStats.female += parseInt(row.count);
      } else {
        genderStats.other += parseInt(row.count);
      }
    });

    const countryStats = countryResult.rows.map(row => ({
      country: row.country || 'Non spécifié',
      count: parseInt(row.count)
    }));

    // Formater les résultats des top offres
    const topOffers = topOffersResult.rows.map(row => ({
      id: row.id,
      titre: row.titre,
      description: row.description,
      image_url: row.image_url,
      date_creation: row.date_creation,
      creator: {
        nom: row.creator_nom,
        prenom: row.creator_prenom,
        username: row.creator_username,
        photo: row.creator_photo,
        verified: row.creator_verified
      },
      total_interests: parseInt(row.total_interests),
      unique_users_interested: parseInt(row.unique_users_interested)
    }));

    // Formater l'évolution temporelle
    const timeline = timelineResult.rows.map(row => ({
      period: row.period,
      interests_count: parseInt(row.interests_count),
      unique_users: parseInt(row.unique_users),
      offers_with_interests: parseInt(row.offers_with_interests)
    }));

    // Formater les statistiques par âge
    const ageStats = ageStatsResult.rows.map(row => ({
      age_group: row.age_group,
      count: parseInt(row.count)
    }));

    // Formater les top créateurs
    const topCreators = topCreatorsResult.rows.map(row => ({
      id: row.id,
      nom: row.nom,
      prenom: row.prenom,
      username: row.username,
      photo: row.photo,
      badge_verified: row.badge_verified,
      is_pro: row.is_pro,
      categorie_pro: row.categorie_pro,
      pays: row.pays,
      total_offers: parseInt(row.total_offers),
      total_interests_received: parseInt(row.total_interests_received),
      unique_users_interested: parseInt(row.unique_users_interested),
      avg_interests_per_offer: parseFloat(row.avg_interests_per_offer) || 0
    }));

    const responseData = {
      totalInterests: parseInt(totalResult.rows[0]?.total_interests || 0),
      genderStats,
      countryStats,
      topOffers,
      timeline,
      ageStats,
      topCreators,
      period: timeframe,
      periodDays
    };

    console.log(`✅ Statistiques avancées collaborations récupérées pour ${timeframe}:`, {
      totalInterests: responseData.totalInterests,
      topOffersCount: responseData.topOffers.length,
      timelinePoints: responseData.timeline.length,
      topCreatorsCount: responseData.topCreators.length
    });

    res.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('❌ Erreur récupération statistiques avancées collaborations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques',
      error: error.message
    });
  }
}));

/**
 * @desc   Récupérer les statistiques des influenceurs
 * @route  GET /api/stats/influencers
 * @access Public
 */
router.get('/influencers', asyncHandler(async (req, res) => {
  const { period = 'weekly' } = req.query;
  console.log('📊 Récupération des statistiques des influenceurs, période:', period);

  try {
    // Calculer la période en jours
    let periodDays;
    switch(period) {
      case 'daily':
        periodDays = 1;
        break;
      case 'weekly':
        periodDays = 7;
        break;
      case 'monthly':
        periodDays = 30;
        break;
      default:
        periodDays = 7;
    }

    // Requête pour récupérer les utilisateurs avec leurs statistiques
    const query = `
      SELECT
        u.id,
        u.nom,
        u.prenom,
        u.email,
        u.username,
        u.photo AS photo_profil,
        u.badge_verified,
        u.is_pro,
        u.bio,
        u.pays,
        COALESCE(story_stats.story_views, 0) AS story_views,
        COALESCE(photo_stats.photo_comments, 0) AS photo_comments,
        COALESCE(video_stats.video_comments, 0) AS video_comments,
        COALESCE(photo_stats.photo_views, 0) AS photo_views,
        COALESCE(video_stats.video_views, 0) AS video_views,
        COALESCE(follow_stats.followers_gained, 0) AS followers_gained
      FROM utilisateurs u
      LEFT JOIN (
        SELECT
          s.user_id,
          SUM(s.view_count) AS story_views
        FROM stories s
        WHERE s.created_at >= NOW() - INTERVAL '${periodDays} days'
        GROUP BY s.user_id
      ) story_stats ON u.id = story_stats.user_id
      LEFT JOIN (
        SELECT
          p.utilisateur_id,
          COUNT(DISTINCT c.id) AS photo_comments,
          SUM(p.view_count) AS photo_views
        FROM photos p
        LEFT JOIN commentaires c ON p.id = c.photo_id
        WHERE p.date_creation >= NOW() - INTERVAL '${periodDays} days'
        GROUP BY p.utilisateur_id
      ) photo_stats ON u.id = photo_stats.utilisateur_id
      LEFT JOIN (
        SELECT
          v.utilisateur_id,
          COUNT(DISTINCT c.id) AS video_comments,
          SUM(v.view_count) AS video_views
        FROM videos v
        LEFT JOIN commentaires c ON v.id = c.video_id
        WHERE v.date_creation >= NOW() - INTERVAL '${periodDays} days'
        GROUP BY v.utilisateur_id
      ) video_stats ON u.id = video_stats.utilisateur_id
      LEFT JOIN (
        SELECT
          following_id AS user_id,
          COUNT(*) AS followers_gained
        FROM followers
        WHERE date_creation >= NOW() - INTERVAL '${periodDays} days'
        GROUP BY following_id
      ) follow_stats ON u.id = follow_stats.user_id
      WHERE u.id IS NOT NULL
      ORDER BY (
        COALESCE(story_stats.story_views, 0) +
        COALESCE(photo_stats.photo_comments, 0) +
        COALESCE(video_stats.video_comments, 0) +
        COALESCE(photo_stats.photo_views, 0) +
        COALESCE(video_stats.video_views, 0) +
        COALESCE(follow_stats.followers_gained, 0)
      ) DESC
      LIMIT 20
    `;

    const result = await db.query(query);

    if (result.rows && result.rows.length > 0) {
      // Transformer les données pour inclure un pseudo avec les vraies données uniquement
      const influencersWithStats = result.rows.map(user => {
        return {
          ...user,
          pseudo: user.username || `${user.prenom || 'User'}_${user.nom || user.id}`,
          // Convertir en entiers pour s'assurer du bon format
          story_views: parseInt(user.story_views) || 0,
          photo_comments: parseInt(user.photo_comments) || 0,
          video_comments: parseInt(user.video_comments) || 0,
          photo_views: parseInt(user.photo_views) || 0,
          video_views: parseInt(user.video_views) || 0,
          followers_gained: parseInt(user.followers_gained) || 0,
        };
      });

      console.log(`✅ ${influencersWithStats.length} influenceurs trouvés avec des vraies données`);
      res.json({
        success: true,
        data: influencersWithStats
      });
    } else {
      console.log('⚠️ Aucun utilisateur trouvé');
      res.json({
        success: true,
        data: []
      });
    }

  } catch (error) {
    console.error('❌ Erreur récupération statistiques influenceurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques',
      error: error.message
    });
  }
}));

module.exports = router;