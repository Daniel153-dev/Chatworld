const express = require('express');
const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const router = express.Router();

const db = require('../config/database');
const { protect } = require('../middleware/auth');
const PresenceService = require('../services/presenceService');
const {
  generateToken,
  hashPassword,
  comparePassword,
  generateVerificationCode,
  formatUserResponse,
  isValidEmail,
  isValidPhoneNumber,
  generateUniqueUsername
} = require('../utils/helpers');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', [
  body('nom').notEmpty().withMessage('Le nom est requis'),
  body('prenom').notEmpty().withMessage('Le prénom est requis'),
  body('email').isEmail().withMessage('Email invalide'),
  body('mot_de_passe').isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères'),
  // body('numero_de_telephone').optional().isMobilePhone('any').withMessage('Numéro de téléphone invalide'),
  body('pays').notEmpty().withMessage('Le pays est requis'),
  body('sexe').isIn(['homme', 'femme', 'autre']).withMessage('Sexe invalide'),
  body('date_de_naissance').isDate().withMessage('Date de naissance invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreur validation inscription:', {
      body: req.body,
      errors: errors.array()
    });
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const {
    nom,
    prenom,
    email,
    mot_de_passe,
    numero_de_telephone,
    pays,
    sexe,
    date_de_naissance,
    username
  } = req.body;

  try {
    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM utilisateurs WHERE email = $1 OR numero_de_telephone = $2',
      [email, numero_de_telephone]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email ou numéro de téléphone existe déjà'
      });
    }

    // Generate unique username if not provided
    let finalUsername = username;
    if (!finalUsername) {
      finalUsername = generateUniqueUsername(`${nom}${prenom}`);
    } else {
      // Check if username is taken
      const usernameCheck = await db.query(
        'SELECT id FROM utilisateurs WHERE username = $1',
        [finalUsername]
      );
      if (usernameCheck.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Ce nom d\'utilisateur est déjà pris'
        });
      }
    }

    // Hash password
    const hashedPassword = await hashPassword(mot_de_passe);

    // Generate verification code
    const verificationCode = generateVerificationCode();

    // Create user
    const result = await db.query(
      `INSERT INTO utilisateurs (
        nom, prenom, email, mot_de_passe, numero_de_telephone,
        pays, sexe, date_de_naissance, username, full_name,
        verification_code, verification_code_expires
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id, nom, prenom, email, username, photo, badge_verified, is_pro, pays, sexe, created_at`,
      [
        nom,
        prenom,
        email,
        hashedPassword,
        numero_de_telephone,
        pays,
        sexe,
        date_de_naissance,
        finalUsername,
        `${nom} ${prenom}`,
        verificationCode,
        new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      ]
    );

    const user = result.rows[0];
    console.log('👤 Utilisateur créé:', { id: user.id, email: user.email, username: user.username });

    // ✅ Marquer le nouvel utilisateur comme en ligne dans la table presence (en arrière-plan pour éviter timeout)
    if (user.id) {
      // Ne pas attendre la fin de cette opération pour éviter le timeout
      PresenceService.setUserOnline(user.id).catch(err =>
        console.error('⚠️  Erreur PresenceService (non bloquant):', err.message)
      );
    } else {
      console.error('❌ user.id est undefined!', user);
    }

    // Generate token
    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès',
      data: {
        user: formatUserResponse(user),
        token,
        verification_code: verificationCode // Remove in production
      }
    });

  } catch (error) {
    console.error('Erreur inscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription'
    });
  }
}));

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', [
  body('identifier').notEmpty().withMessage('Email ou nom d\'utilisateur requis'),
  body('mot_de_passe').notEmpty().withMessage('Mot de passe requis')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { identifier, mot_de_passe } = req.body;

  try {
    // Find user by email or username
    const result = await db.query(
      `SELECT id, nom, prenom, email, username, mot_de_passe, photo, badge_verified,
              is_pro, categorie_pro, pays, sexe, created_at, last_seen
       FROM utilisateurs
       WHERE email = $1 OR username = $1`,
      [identifier]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    const user = result.rows[0];

    // Check password
    const isPasswordValid = await comparePassword(mot_de_passe, user.mot_de_passe);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    // Update last seen (en arrière-plan pour éviter timeout)
    db.query(
      'UPDATE utilisateurs SET last_seen = NOW(), is_online = true WHERE id = $1',
      [user.id]
    ).catch(err => console.error('⚠️  Erreur update last_seen:', err.message));

    // ✅ Marquer l'utilisateur comme en ligne dans la table presence (en arrière-plan)
    PresenceService.setUserOnline(user.id).catch(err =>
      console.error('⚠️  Erreur PresenceService (non bloquant):', err.message)
    );

    // Generate token
    const token = generateToken(user.id);

    res.json({
      success: true,
      message: 'Connexion réussie',
      data: {
        user: formatUserResponse(user),
        token
      }
    });

  } catch (error) {
    console.error('Erreur connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la connexion'
    });
  }
}));

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, asyncHandler(async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.*,
              (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as followers_count,
              (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count,
              (SELECT COUNT(*) FROM photos WHERE utilisateur_id = u.id) as photos_count,
              (SELECT COUNT(*) FROM videos WHERE utilisateur_id = u.id) as videos_count
       FROM utilisateurs u
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      success: true,
      data: {
        user: formatUserResponse(result.rows[0])
      }
    });

  } catch (error) {
    console.error('Erreur récupération profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil'
    });
  }
}));

// @desc    Verify phone number
// @route   POST /api/auth/verify-phone
// @access  Private
router.post('/verify-phone', protect, [
  body('verification_code').isLength({ min: 6, max: 6 }).withMessage('Code de vérification invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Code de vérification invalide',
      errors: errors.array()
    });
  }

  const { verification_code } = req.body;

  try {
    const result = await db.query(
      `SELECT verification_code, verification_code_expires
       FROM utilisateurs
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = result.rows[0];

    if (user.verification_code !== verification_code) {
      return res.status(400).json({
        success: false,
        message: 'Code de vérification incorrect'
      });
    }

    if (new Date() > user.verification_code_expires) {
      return res.status(400).json({
        success: false,
        message: 'Code de vérification expiré'
      });
    }

    // Update user as verified
    await db.query(
      `UPDATE utilisateurs
       SET phone_verified = true, verification_code = NULL, verification_code_expires = NULL
       WHERE id = $1`,
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Numéro de téléphone vérifié avec succès'
    });

  } catch (error) {
    console.error('Erreur vérification téléphone:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification'
    });
  }
}));

// @desc    Resend verification code
// @route   POST /api/auth/resend-verification
// @access  Private
router.post('/resend-verification', protect, asyncHandler(async (req, res) => {
  try {
    const verificationCode = generateVerificationCode();

    await db.query(
      `UPDATE utilisateurs
       SET verification_code = $1, verification_code_expires = $2
       WHERE id = $3`,
      [
        verificationCode,
        new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
        req.user.id
      ]
    );

    // TODO: Send SMS with verification code
    console.log(`Code de vérification pour ${req.user.id}: ${verificationCode}`);

    res.json({
      success: true,
      message: 'Code de vérification renvoyé',
      verification_code: verificationCode // Remove in production
    });

  } catch (error) {
    console.error('Erreur renvoi code:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du renvoi du code'
    });
  }
}));

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Email invalide')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Email invalide',
      errors: errors.array()
    });
  }

  const { email } = req.body;

  try {
    const result = await db.query(
      'SELECT id, nom, prenom FROM utilisateurs WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Aucun utilisateur trouvé avec cet email'
      });
    }

    const user = result.rows[0];
    const resetCode = generateVerificationCode();

    await db.query(
      `UPDATE utilisateurs
       SET reset_password_token = $1, reset_password_expires = $2
       WHERE id = $3`,
      [
        resetCode,
        new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        user.id
      ]
    );

    // TODO: Send email with reset code
    console.log(`Code de réinitialisation pour ${email}: ${resetCode}`);

    res.json({
      success: true,
      message: 'Code de réinitialisation envoyé par email',
      reset_code: resetCode // Remove in production
    });

  } catch (error) {
    console.error('Erreur mot de passe oublié:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du code'
    });
  }
}));

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
router.post('/reset-password', [
  body('email').isEmail().withMessage('Email invalide'),
  body('reset_code').isLength({ min: 6, max: 6 }).withMessage('Code invalide'),
  body('new_password').isLength({ min: 6 }).withMessage('Le nouveau mot de passe doit contenir au moins 6 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { email, reset_code, new_password } = req.body;

  try {
    const result = await db.query(
      `SELECT id, reset_password_token, reset_password_expires
       FROM utilisateurs
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = result.rows[0];

    if (user.reset_password_token !== reset_code) {
      return res.status(400).json({
        success: false,
        message: 'Code de réinitialisation incorrect'
      });
    }

    if (new Date() > user.reset_password_expires) {
      return res.status(400).json({
        success: false,
        message: 'Code de réinitialisation expiré'
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(new_password);

    // Update password
    await db.query(
      `UPDATE utilisateurs
       SET mot_de_passe = $1, reset_password_token = NULL, reset_password_expires = NULL
       WHERE id = $2`,
      [hashedPassword, user.id]
    );

    res.json({
      success: true,
      message: 'Mot de passe réinitialisé avec succès'
    });

  } catch (error) {
    console.error('Erreur réinitialisation mot de passe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réinitialisation'
    });
  }
}));

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', protect, [
  body('current_password').notEmpty().withMessage('Mot de passe actuel requis'),
  body('new_password').isLength({ min: 6 }).withMessage('Le nouveau mot de passe doit contenir au moins 6 caractères')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: errors.array()
    });
  }

  const { current_password, new_password } = req.body;

  try {
    const result = await db.query(
      'SELECT mot_de_passe FROM utilisateurs WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = result.rows[0];

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(current_password, user.mot_de_passe);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe actuel incorrect'
      });
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(new_password);

    // Update password
    await db.query(
      'UPDATE utilisateurs SET mot_de_passe = $1 WHERE id = $2',
      [hashedNewPassword, req.user.id]
    );

    res.json({
      success: true,
      message: 'Mot de passe modifié avec succès'
    });

  } catch (error) {
    console.error('Erreur changement mot de passe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de mot de passe'
    });
  }
}));

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', protect, asyncHandler(async (req, res) => {
  try {
    // Update user online status
    await db.query(
      'UPDATE utilisateurs SET is_online = false, last_seen = NOW() WHERE id = $1',
      [req.user.id]
    );

    // ✅ Marquer l'utilisateur comme hors ligne dans la table presence
    await PresenceService.setUserOffline(req.user.id);

    res.json({
      success: true,
      message: 'Déconnexion réussie'
    });

  } catch (error) {
    console.error('Erreur déconnexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la déconnexion'
    });
  }
}));

module.exports = router;