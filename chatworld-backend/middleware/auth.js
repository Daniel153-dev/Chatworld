const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const db = require('../config/database');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const result = await db.query(
        'SELECT id, nom, prenom, email, username, photo, badge_verified, is_pro, categorie_pro FROM utilisateurs WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        res.status(401);
        throw new Error('Utilisateur non trouvé');
      }

      req.user = result.rows[0];
      next();
    } catch (error) {
      console.error(error);
      res.status(401);
      throw new Error('Non autorisé, token invalide');
    }
  }

  if (!token) {
    res.status(401);
    throw new Error('Non autorisé, pas de token');
  }
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const result = await db.query(
        'SELECT id, nom, prenom, email, username, photo, badge_verified, is_pro, categorie_pro FROM utilisateurs WHERE id = $1',
        [decoded.id]
      );

      if (result.rows.length > 0) {
        req.user = result.rows[0];
      }
    } catch (error) {
      console.error('Token invalide dans optionalAuth:', error.message);
    }
  }

  next();
});

const adminOnly = asyncHandler(async (req, res, next) => {
  if (req.user && req.user.is_admin) {
    next();
  } else {
    res.status(403);
    throw new Error('Accès refusé - Administrateur requis');
  }
});

const proOnly = asyncHandler(async (req, res, next) => {
  if (req.user && req.user.is_pro) {
    next();
  } else {
    res.status(403);
    throw new Error('Accès refusé - Compte professionnel requis');
  }
});

module.exports = {
  protect,
  optionalAuth,
  adminOnly,
  proOnly
};