const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const db = require('../config/database');
const { protect, proOnly } = require('../middleware/auth');
const {
  formatPaginationResponse,
  calculatePagination,
  formatUserResponse
} = require('../utils/helpers');

// @desc    Upgrade to pro account
// @route   POST /api/business/upgrade-pro
// @access  Private
router.post('/upgrade-pro', protect, [
  body('categorie_pro').isIn([
    'influenceur',
    'entreprise',
    'marque',
    'artiste',
    'createur_contenu',
    'professionnel',
    'autre'
  ]).withMessage('Catégorie professionnelle invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { categorie_pro } = req.body;

  try {
    // Check if user is already pro
    const userCheck = await db.query(
      'SELECT is_pro FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );

    if (userCheck.rows[0].is_pro) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà un compte professionnel'
      });
    }

    // TODO: Add payment processing logic here
    // For now, we'll directly upgrade the account

    // Update user to pro
    const result = await db.query(
      `UPDATE utilisateurs
       SET is_pro = true, categorie_pro = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, nom, prenom, username, is_pro, categorie_pro`,
      [categorie_pro, req.user.id]
    );

    res.json({
      success: true,
      message: 'Compte mis à niveau vers professionnel avec succès',
      data: {
        user: formatUserResponse(result.rows[0])
      }
    });

  } catch (error) {
    console.error('Erreur upgrade pro:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à niveau du compte'
    });
  }
}));

// @desc    Get business analytics
// @route   GET /api/business/analytics
// @access  Private/Pro
router.get('/analytics', protect, proOnly, asyncHandler(async (req, res) => {
  const { period = '30d' } = req.query;

  try {
    // Calculate date condition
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
      default:
        dateCondition = '';
        break;
    }

    // Get comprehensive business analytics
    const analytics = await db.query(
      `SELECT
         -- Audience metrics
         (SELECT COUNT(*) FROM followers WHERE following_id = $1) as total_followers,
         (SELECT COUNT(*) FROM followers WHERE following_id = $1 ${dateCondition.replace('created_at', 'date_creation')}) as new_followers,
         (SELECT COUNT(*) FROM profile_views WHERE viewed_profile_id = $1 ${dateCondition}) as profile_views,

         -- Content performance
         (SELECT COUNT(*) FROM photos WHERE utilisateur_id = $1) as total_photos,
         (SELECT COUNT(*) FROM videos WHERE utilisateur_id = $1) as total_videos,
         (SELECT COUNT(*) FROM stories WHERE user_id = $1) as total_stories,
         (SELECT COALESCE(SUM(view_count), 0) FROM photos WHERE utilisateur_id = $1) as total_photo_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM videos WHERE utilisateur_id = $1) as total_video_views,
         (SELECT COALESCE(SUM(view_count), 0) FROM stories WHERE user_id = $1) as total_story_views,

         -- Engagement metrics
         (SELECT COUNT(*) FROM commentaires c
          JOIN photos p ON c.photo_id = p.id
          WHERE p.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as photo_comments,
         (SELECT COUNT(*) FROM commentaires c
          JOIN videos v ON c.video_id = v.id
          WHERE v.utilisateur_id = $1 ${dateCondition.replace('created_at', 'c.date_creation')}) as video_comments,

         -- Business specific metrics
         (SELECT COUNT(*) FROM products WHERE user_id = $1) as total_products,
         (SELECT COUNT(*) FROM produit_interet pi
          JOIN products p ON pi.product_id = p.id
          WHERE p.user_id = $1 ${dateCondition.replace('created_at', 'pi.created_at')}) as product_interests,
         (SELECT COUNT(*) FROM offres_collaboration WHERE utilisateur_id = $1) as collaboration_offers,
         (SELECT COUNT(*) FROM interets_collaboration ic
          JOIN offres_collaboration oc ON ic.offre_id = oc.id
          WHERE oc.utilisateur_id = $1 ${dateCondition.replace('created_at', 'ic.date_interet')}) as collaboration_interests,

         -- Message and interaction metrics
         (SELECT COUNT(*) FROM messages WHERE receiver_id = $1 ${dateCondition}) as messages_received,
         (SELECT COUNT(*) FROM votes WHERE voted_for_id = $1 ${dateCondition}) as votes_received`,
      [req.user.id]
    );

    // Get audience demographics
    const demographics = await db.query(
      `SELECT
         pays,
         COUNT(*) as follower_count
       FROM followers f
       JOIN utilisateurs u ON f.follower_id = u.id
       WHERE f.following_id = $1
       GROUP BY pays
       ORDER BY follower_count DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Get top performing content
    const topContent = await db.query(
      `(SELECT 'photo' as type, id, description, view_count, date_creation as created_at
        FROM photos WHERE utilisateur_id = $1
        ORDER BY view_count DESC LIMIT 5)
       UNION ALL
       (SELECT 'video' as type, id, description, view_count, date_creation as created_at
        FROM videos WHERE utilisateur_id = $1
        ORDER BY view_count DESC LIMIT 5)
       ORDER BY view_count DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Get follower growth over time
    const followerGrowth = await db.query(
      `SELECT
         DATE(date_creation) as date,
         COUNT(*) as new_followers
       FROM followers
       WHERE following_id = $1
       AND date_creation > NOW() - INTERVAL '30 days'
       GROUP BY DATE(date_creation)
       ORDER BY date DESC`,
      [req.user.id]
    );

    // Format results
    const formattedAnalytics = {};
    Object.keys(analytics.rows[0]).forEach(key => {
      formattedAnalytics[key] = parseInt(analytics.rows[0][key]) || 0;
    });

    // Calculate additional metrics
    const totalViews = formattedAnalytics.total_photo_views + formattedAnalytics.total_video_views + formattedAnalytics.total_story_views;
    const totalComments = formattedAnalytics.photo_comments + formattedAnalytics.video_comments;
    const totalContent = formattedAnalytics.total_photos + formattedAnalytics.total_videos + formattedAnalytics.total_stories;

    const calculatedMetrics = {
      engagement_rate: totalViews > 0 ? ((totalComments / totalViews) * 100).toFixed(2) : 0,
      avg_views_per_content: totalContent > 0 ? Math.round(totalViews / totalContent) : 0,
      follower_to_view_ratio: formattedAnalytics.total_followers > 0 ? (totalViews / formattedAnalytics.total_followers).toFixed(2) : 0
    };

    res.json({
      success: true,
      data: {
        period,
        analytics: formattedAnalytics,
        calculated_metrics: calculatedMetrics,
        demographics: demographics.rows,
        top_content: topContent.rows,
        follower_growth: followerGrowth.rows.map(row => ({
          date: row.date,
          new_followers: parseInt(row.new_followers)
        }))
      }
    });

  } catch (error) {
    console.error('Erreur analytics business:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des analytics business'
    });
  }
}));

// @desc    Get influencer marketplace
// @route   GET /api/business/influencers
// @access  Private/Pro
router.get('/influencers', protect, proOnly, asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    category,
    country,
    min_followers,
    max_followers,
    sort_by = 'followers'
  } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE u.is_pro = true AND u.categorie_pro IN ($1, $2, $3, $4)';
    let params = ['influenceur', 'artiste', 'createur_contenu', 'marque'];
    let paramCount = 4;

    if (category) {
      paramCount++;
      whereClause += ` AND u.categorie_pro = $${paramCount}`;
      params.push(category);
    }

    if (country) {
      paramCount++;
      whereClause += ` AND u.pays ILIKE $${paramCount}`;
      params.push(country);
    }

    // Add follower count filters
    if (min_followers) {
      paramCount++;
      whereClause += ` AND follower_count >= $${paramCount}`;
      params.push(parseInt(min_followers));
    }

    if (max_followers) {
      paramCount++;
      whereClause += ` AND follower_count <= $${paramCount}`;
      params.push(parseInt(max_followers));
    }

    // Exclude blocked users
    whereClause += ` AND u.id NOT IN (
      SELECT bloque_id FROM blocages WHERE bloqueur_id = $${paramCount + 1}
      UNION
      SELECT bloqueur_id FROM blocages WHERE bloque_id = $${paramCount + 1}
    )`;
    params.push(req.user.id);
    paramCount++;

    // Sort options
    let orderClause = '';
    switch (sort_by) {
      case 'followers':
        orderClause = 'ORDER BY follower_count DESC';
        break;
      case 'engagement':
        orderClause = 'ORDER BY engagement_rate DESC';
        break;
      case 'recent':
        orderClause = 'ORDER BY u.last_seen DESC';
        break;
      default:
        orderClause = 'ORDER BY follower_count DESC';
        break;
    }

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays, u.bio, u.last_seen,
              follower_stats.follower_count,
              content_stats.total_content,
              engagement_stats.avg_engagement,
              CASE
                WHEN content_stats.total_content > 0 AND follower_stats.follower_count > 0
                THEN (engagement_stats.avg_engagement / follower_stats.follower_count * 100)
                ELSE 0
              END as engagement_rate
       FROM utilisateurs u
       LEFT JOIN (
         SELECT following_id, COUNT(*) as follower_count
         FROM followers
         GROUP BY following_id
       ) follower_stats ON u.id = follower_stats.following_id
       LEFT JOIN (
         SELECT user_id,
                (SELECT COUNT(*) FROM photos WHERE utilisateur_id = user_id) +
                (SELECT COUNT(*) FROM videos WHERE utilisateur_id = user_id) +
                (SELECT COUNT(*) FROM stories WHERE user_id = user_id) as total_content
         FROM (SELECT DISTINCT id as user_id FROM utilisateurs) all_users
       ) content_stats ON u.id = content_stats.user_id
       LEFT JOIN (
         SELECT user_id,
                COALESCE(AVG(engagement), 0) as avg_engagement
         FROM (
           SELECT utilisateur_id as user_id, (view_count + comment_count) as engagement FROM photos
           UNION ALL
           SELECT utilisateur_id as user_id, (view_count + comment_count) as engagement FROM videos
         ) user_engagement
         GROUP BY user_id
       ) engagement_stats ON u.id = engagement_stats.user_id
       ${whereClause}
       ${orderClause}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...params, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM utilisateurs u
       LEFT JOIN (
         SELECT following_id, COUNT(*) as follower_count
         FROM followers
         GROUP BY following_id
       ) follower_stats ON u.id = follower_stats.following_id
       ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const influencers = result.rows.map(user => ({
      ...formatUserResponse(user),
      follower_count: parseInt(user.follower_count) || 0,
      total_content: parseInt(user.total_content) || 0,
      engagement_rate: parseFloat(user.engagement_rate) || 0
    }));

    res.json({
      success: true,
      ...formatPaginationResponse(influencers, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur marketplace influenceurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du marketplace d\'influenceurs'
    });
  }
}));

// @desc    Get business insights
// @route   GET /api/business/insights
// @access  Private/Pro
router.get('/insights', protect, proOnly, asyncHandler(async (req, res) => {
  try {
    // Get competitor analysis (users in same category and country)
    const competitorAnalysis = await db.query(
      `SELECT
         AVG(follower_count) as avg_followers,
         AVG(content_count) as avg_content,
         COUNT(*) as competitor_count
       FROM (
         SELECT u.id,
                (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
                (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) +
                (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as content_count
         FROM utilisateurs u
         WHERE u.categorie_pro = $1
         AND u.pays = $2
         AND u.is_pro = true
         AND u.id != $3
       ) competitors`,
      [req.user.categorie_pro, req.user.pays, req.user.id]
    );

    // Get trending hashtags in user's content
    const trendingHashtags = await db.query(
      `SELECT hashtag, COUNT(*) as usage_count
       FROM (
         SELECT unnest(
           regexp_split_to_array(
             regexp_replace(description, '#([a-zA-Z0-9_]+)', '\\1,', 'g'),
             ','
           )
         ) as hashtag
         FROM photos
         WHERE utilisateur_id = $1
         AND description ~ '#[a-zA-Z0-9_]+'
         UNION ALL
         SELECT unnest(
           regexp_split_to_array(
             regexp_replace(description, '#([a-zA-Z0-9_]+)', '\\1,', 'g'),
             ','
           )
         ) as hashtag
         FROM videos
         WHERE utilisateur_id = $1
         AND description ~ '#[a-zA-Z0-9_]+'
       ) user_hashtags
       WHERE hashtag != '' AND LENGTH(hashtag) > 2
       GROUP BY hashtag
       ORDER BY usage_count DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Get optimal posting times (based on when user gets most engagement)
    const optimalTimes = await db.query(
      `SELECT
         EXTRACT(hour FROM date_creation) as hour,
         AVG(view_count + comment_count) as avg_engagement
       FROM (
         SELECT date_creation, view_count, comment_count FROM photos WHERE utilisateur_id = $1
         UNION ALL
         SELECT date_creation, view_count, comment_count FROM videos WHERE utilisateur_id = $1
       ) user_content
       WHERE date_creation > NOW() - INTERVAL '30 days'
       GROUP BY EXTRACT(hour FROM date_creation)
       ORDER BY avg_engagement DESC
       LIMIT 5`,
      [req.user.id]
    );

    // Get audience interests (based on what followers interact with)
    const audienceInterests = await db.query(
      `SELECT
         p.categorie,
         COUNT(*) as interest_count
       FROM followers f
       JOIN produit_interet pi ON f.follower_id = pi.user_id
       JOIN products p ON pi.product_id = p.id
       WHERE f.following_id = $1
       GROUP BY p.categorie
       ORDER BY interest_count DESC
       LIMIT 10`,
      [req.user.id]
    );

    // Get growth opportunities
    const growthOpportunities = await db.query(
      `SELECT
         'untapped_market' as opportunity_type,
         pays as market,
         COUNT(*) as potential_audience
       FROM utilisateurs
       WHERE pays != $1
       AND id IN (
         SELECT follower_id FROM followers
         WHERE following_id IN (
           SELECT following_id FROM followers WHERE follower_id = $2
         )
       )
       GROUP BY pays
       ORDER BY potential_audience DESC
       LIMIT 5`,
      [req.user.pays, req.user.id]
    );

    const insights = {
      competitor_analysis: {
        avg_followers: Math.round(parseFloat(competitorAnalysis.rows[0]?.avg_followers) || 0),
        avg_content: Math.round(parseFloat(competitorAnalysis.rows[0]?.avg_content) || 0),
        competitor_count: parseInt(competitorAnalysis.rows[0]?.competitor_count) || 0
      },
      trending_hashtags: trendingHashtags.rows,
      optimal_posting_times: optimalTimes.rows.map(row => ({
        hour: parseInt(row.hour),
        avg_engagement: Math.round(parseFloat(row.avg_engagement))
      })),
      audience_interests: audienceInterests.rows,
      growth_opportunities: growthOpportunities.rows
    };

    res.json({
      success: true,
      data: {
        insights
      }
    });

  } catch (error) {
    console.error('Erreur insights business:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des insights business'
    });
  }
}));

// @desc    Get business categories
// @route   GET /api/business/categories
// @access  Public
router.get('/categories', asyncHandler(async (req, res) => {
  try {
    const categories = await db.query(
      `SELECT
         categorie_pro,
         COUNT(*) as user_count
       FROM utilisateurs
       WHERE is_pro = true AND categorie_pro IS NOT NULL
       GROUP BY categorie_pro
       ORDER BY user_count DESC`
    );

    res.json({
      success: true,
      data: {
        categories: categories.rows.map(row => ({
          category: row.categorie_pro,
          user_count: parseInt(row.user_count)
        }))
      }
    });

  } catch (error) {
    console.error('Erreur catégories business:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des catégories'
    });
  }
}));

// @desc    Get business directory
// @route   GET /api/business/directory
// @access  Public
router.get('/directory', asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    category,
    country,
    verified_only = false
  } = req.query;

  try {
    const { limit: limitNum, offset } = calculatePagination(page, limit);

    let whereClause = 'WHERE u.is_pro = true';
    const params = [];
    let paramCount = 0;

    if (category) {
      paramCount++;
      whereClause += ` AND u.categorie_pro = $${paramCount}`;
      params.push(category);
    }

    if (country) {
      paramCount++;
      whereClause += ` AND u.pays ILIKE $${paramCount}`;
      params.push(country);
    }

    if (verified_only === 'true') {
      whereClause += ' AND u.badge_verified = true';
    }

    const result = await db.query(
      `SELECT u.id, u.nom, u.prenom, u.username, u.photo, u.badge_verified,
              u.is_pro, u.categorie_pro, u.pays, u.bio,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
              (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) +
              (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as content_count
       FROM utilisateurs u
       ${whereClause}
       ORDER BY
         CASE WHEN u.badge_verified THEN 1 ELSE 2 END,
         follower_count DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...params, limitNum, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM utilisateurs u ${whereClause}`,
      params
    );

    const total = parseInt(countResult.rows[0].total);
    const businesses = result.rows.map(user => ({
      ...formatUserResponse(user),
      follower_count: parseInt(user.follower_count) || 0,
      content_count: parseInt(user.content_count) || 0
    }));

    res.json({
      success: true,
      ...formatPaginationResponse(businesses, total, page, limitNum)
    });

  } catch (error) {
    console.error('Erreur répertoire business:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du répertoire business'
    });
  }
}));

module.exports = router;