const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// Hash password
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Compare password
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

// Generate random string
const generateRandomString = (length = 32) => {
  return crypto.randomBytes(length).toString('hex');
};

// Generate verification code
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Format user data for response
const formatUserResponse = (user) => {
  const {
    mot_de_passe,
    verification_code,
    verification_code_expires,
    reset_password_token,
    reset_password_expires,
    ...userWithoutSensitiveData
  } = user;
  
  // Format photo URL with Wasabi path if needed
  if (userWithoutSensitiveData.photo &&
      userWithoutSensitiveData.photo !== 'default_photo_url' &&
      userWithoutSensitiveData.photo !== 'null' &&
      !userWithoutSensitiveData.photo.includes('wasabisys.com')) {
    userWithoutSensitiveData.photo = `https://s3.eu-west-2.wasabisys.com/photoprofil/${userWithoutSensitiveData.photo}`;
  } else if (userWithoutSensitiveData.photo === 'default_photo_url' || userWithoutSensitiveData.photo === 'null') {
    userWithoutSensitiveData.photo = null;
  }
  
  return userWithoutSensitiveData;
};

// Calculate pagination
const calculatePagination = (page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  return {
    limit: parseInt(limit),
    offset: parseInt(offset),
    page: parseInt(page)
  };
};

// Format pagination response
const formatPaginationResponse = (data, total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    pagination: {
      current_page: parseInt(page),
      total_pages: totalPages,
      total_items: parseInt(total),
      items_per_page: parseInt(limit),
      has_next: page < totalPages,
      has_prev: page > 1
    }
  };
};

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate phone number format (international)
const isValidPhoneNumber = (phone) => {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
};

// Sanitize filename
const sanitizeFilename = (filename) => {
  return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
};

// Get file URL
const getFileUrl = (req, filePath) => {
  if (!filePath) return null;
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/${filePath}`;
};

// Calculate time ago
const timeAgo = (date) => {
  const now = new Date();
  const diffInSeconds = Math.floor((now - new Date(date)) / 1000);

  if (diffInSeconds < 60) {
    return 'À l\'instant';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `Il y a ${minutes} minute${minutes > 1 ? 's' : ''}`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `Il y a ${hours} heure${hours > 1 ? 's' : ''}`;
  } else if (diffInSeconds < 2592000) {
    const days = Math.floor(diffInSeconds / 86400);
    return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
  } else if (diffInSeconds < 31536000) {
    const months = Math.floor(diffInSeconds / 2592000);
    return `Il y a ${months} mois`;
  } else {
    const years = Math.floor(diffInSeconds / 31536000);
    return `Il y a ${years} an${years > 1 ? 's' : ''}`;
  }
};

// Validate UUID format
const isValidUUID = (uuid) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

// Generate unique username
const generateUniqueUsername = (baseName) => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `${baseName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${timestamp}_${random}`;
};

// Clean and format text content
const cleanTextContent = (text) => {
  if (!text) return '';
  return text.trim().replace(/\s+/g, ' ');
};

// Check if user is blocked
const checkUserBlocked = async (db, userId1, userId2) => {
  const result = await db.query(
    'SELECT EXISTS(SELECT 1 FROM blocages WHERE (bloqueur_id = $1 AND bloque_id = $2) OR (bloqueur_id = $2 AND bloque_id = $1))',
    [userId1, userId2]
  );
  return result.rows[0].exists;
};

// Get distance between two coordinates (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

module.exports = {
  generateToken,
  hashPassword,
  comparePassword,
  generateRandomString,
  generateVerificationCode,
  formatUserResponse,
  calculatePagination,
  formatPaginationResponse,
  isValidEmail,
  isValidPhoneNumber,
  sanitizeFilename,
  getFileUrl,
  timeAgo,
  isValidUUID,
  generateUniqueUsername,
  cleanTextContent,
  checkUserBlocked,
  calculateDistance
};