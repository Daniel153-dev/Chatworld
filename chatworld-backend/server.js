const profileViewsRoutes = require('./routes/profileViews');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const db = require('./config/database');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const authMiddleware = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const photoRoutes = require('./routes/photos');
const videoRoutes = require('./routes/videos');
const storyRoutes = require('./routes/stories');
const messageRoutes = require('./routes/messages');
const notificationRoutes = require('./routes/notifications');
const followRoutes = require('./routes/follows');
const productRoutes = require('./routes/products');
const collaborationRoutes = require('./routes/collaborations');
const voteRoutes = require('./routes/votes');
const reportRoutes = require('./routes/reports');
const searchRoutes = require('./routes/search');
const statsRoutes = require('./routes/stats');
const businessRoutes = require('./routes/business');
const verificationRoutes = require('./routes/verification');
const wasabiRoutes = require('./routes/wasabi');
const commentairesRoutes = require('./routes/commentaires');
const testRoutes = require('./routes/test');
const abonnementRoutes = require('./routes/abonnement'); // <-- Ajout de la route abonnement
const typingRoutes = require('./routes/typing'); // <-- Ajout de la route typing
const presenceRoutes = require('./routes/presence'); // <-- Ajout de la route presence
const pushNotificationRoutes = require('./routes/pushNotifications'); // <-- Ajout de la route push notifications

// Import cleanup utilities
const { scheduleAutomaticCleanup } = require('./cleanup_expired_products');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      // En développement, accepter toutes les origines
      if (process.env.NODE_ENV === 'development') {
        console.log(`🌐 Socket.IO CORS Request from: ${origin || 'null'}`);
        return callback(null, true);
      }

      // En production, vérification plus fine
      if (!origin) {
        return callback(null, true); // Requêtes sans origin (mobile apps)
      }

      // Vérifier les IP privées (192.168.x.x, 172.x.x.x, 10.x.x.x)
      const isPrivateIP = /^https?:\/\/(192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|10\.)\d+\.\d+:\d+/.test(origin);
      if (isPrivateIP) {
        console.log(`🌐 Socket.IO: IP privée autorisée: ${origin}`);
        return callback(null, true);
      }

      // Vérifier localhost et 127.0.0.1
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1):\d+/.test(origin);
      if (isLocal) {
        console.log(`🌐 Socket.IO: Localhost autorisé: ${origin}`);
        return callback(null, true);
      }

      // Vérifier la liste des origines autorisées
      const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ["http://localhost:3000"];
      if (allowedOrigins.includes(origin)) {
        console.log(`🌐 Socket.IO: Origin autorisée: ${origin}`);
        callback(null, true);
      } else {
        console.log(`❌ Socket.IO: Origin refusée: ${origin}`);
        callback(new Error('Non autorisé par CORS'));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Trop de requêtes depuis cette IP, réessayez plus tard.'
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
// app.use(limiter); // Désactivé temporairement pour les tests
app.use(cors({
  origin: (origin, callback) => {
    // En développement, accepter toutes les origines
    if (process.env.NODE_ENV === 'development') {
      console.log(`🌐 CORS Request from: ${origin || 'null'}`);
      return callback(null, true);
    }

    // En production, vérification plus fine
    if (!origin) {
      return callback(null, true); // Requêtes sans origin (mobile apps)
    }

    // Vérifier les IP privées (192.168.x.x, 172.x.x.x, 10.x.x.x)
    const isPrivateIP = /^https?:\/\/(192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|10\.)\d+\.\d+:\d+/.test(origin);
    if (isPrivateIP) {
      console.log(`🌐 CORS: IP privée autorisée: ${origin}`);
      return callback(null, true);
    }

    // Vérifier localhost et 127.0.0.1
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1):\d+/.test(origin);
    if (isLocal) {
      console.log(`🌐 CORS: Localhost autorisé: ${origin}`);
      return callback(null, true);
    }

    // Vérifier la liste des origines autorisées
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ["http://localhost:3000"];
    if (allowedOrigins.includes(origin)) {
      console.log(`🌐 CORS: Origin autorisée: ${origin}`);
      callback(null, true);
    } else {
      console.log(`❌ CORS: Origin refusée: ${origin}`);
      callback(new Error('Non autorisé par CORS'));
    }
  },
  credentials: true
}));
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Static files for uploads
app.use('/uploads', express.static('uploads'));

// Socket.io setup
require('./socket/socketHandlers')(io);

// Make io available in routes
app.set('io', io);

// Root route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: "ChatWorld API Server",
    version: "2.0.0",
    environment: process.env.CURRENT_ENV || process.env.NODE_ENV,
    database: process.env.CURRENT_ENV === 'production' ? 'defaultdb (production)' : 'chatworld_dev (development)',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      api: '/api/*'
    }
  });
});

// Health check route
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/typing', typingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/products', productRoutes);
app.use('/api/collaborations', collaborationRoutes);
app.use('/api/profile-views', profileViewsRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/wasabi', wasabiRoutes);
app.use('/api/commentaires', commentairesRoutes);
app.use('/api/test', testRoutes);
app.use('/api/abonnement', abonnementRoutes); // <-- Ajout de la route abonnement
app.use('/api/presence', presenceRoutes); // <-- Ajout de la route presence
app.use('/api/push-notifications', pushNotificationRoutes); // <-- Ajout de la route push notifications

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 8080;
server.listen(PORT, '0.0.0.0', () => {
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  const localIPs = [];

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        localIPs.push(net.address);
      }
    }
  }

  console.log(`🚀 Serveur Chatworld démarré sur le port ${PORT}`);
  console.log(`📊 Environnement: ${process.env.NODE_ENV}`);
  console.log(`🔗 API disponible sur toutes les interfaces: http://0.0.0.0:${PORT}`);
  console.log(`📱 Accessible depuis:`);
  console.log(`   - http://localhost:${PORT}`);
  console.log(`   - http://127.0.0.1:${PORT}`);
  localIPs.forEach(ip => {
    console.log(`   - http://${ip}:${PORT}`);
  });

  // Forcer l'affichage de l'IP courante connue
  console.log(`   - http://172.20.10.3:${PORT} (IP réseau actuelle)`);

  console.log(`🔗 API endpoints:`);
  console.log(`   - Auth: http://localhost:${PORT}/api/auth`);
  console.log(`   - Users: http://localhost:${PORT}/api/users`);
  console.log(`   - Photos: http://localhost:${PORT}/api/photos`);
  console.log(`   - Abonnements: http://localhost:${PORT}/api/abonnement`); // <-- Ajout de la route abonnement
  if (process.env.NODE_ENV === 'development') {
    console.log(`🌐 CORS: Toutes origines acceptées (mode développement)`);
  }

  // Activer le nettoyage automatique des produits expirés
  console.log(`🧹 Activation du nettoyage automatique des produits (30 jours)`);
  scheduleAutomaticCleanup();
});

// Timeout de 15 minutes pour les uploads
server.timeout = 900000; // 15 minutes
server.keepAliveTimeout = 900000; // 15 minutes
server.headersTimeout = 900000; // 15 minutes

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM reçu, arrêt gracieux...');
  server.close(() => {
    console.log('Serveur fermé');
    db.end();
    process.exit(0);
  });
});

module.exports = app;
