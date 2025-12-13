const notFound = (req, res, next) => {
  const error = new Error(`Non trouvé - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message;

  // PostgreSQL errors
  if (err.code === '23505') {
    statusCode = 400;
    message = 'Ressource déjà existante';
  }

  if (err.code === '23503') {
    statusCode = 400;
    message = 'Référence invalide';
  }

  if (err.code === '23514') {
    statusCode = 400;
    message = 'Contrainte de validation violée';
  }

  if (err.code === '42P01') {
    statusCode = 500;
    message = 'Table non trouvée';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token invalide';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expiré';
  }

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Fichier trop volumineux';
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = 'Type de fichier non autorisé';
  }

  console.error('Erreur:', {
    message: err.message,
    stack: err.stack,
    code: err.code,
    statusCode
  });

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = {
  notFound,
  errorHandler
};