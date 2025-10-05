const express = require('express');
const multer = require('multer');
const asyncHandler = require('express-async-handler');
const router = express.Router();

const { uploadToWasabi, generatePresignedUrl } = require('../services/wasabiService');
const { protect } = require('../middleware/auth');
const db = require('../config/database');
const AWS = require('aws-sdk');

// Configuration S3 pour regénération d'URLs
const s3 = new AWS.S3({
  accessKeyId: process.env.WASABI_ACCESS_KEY_ID,
  secretAccessKey: process.env.WASABI_SECRET_ACCESS_KEY,
  endpoint: process.env.WASABI_ENDPOINT,
  region: process.env.WASABI_REGION,
  s3ForcePathStyle: true,
  signatureVersion: 'v4'
});

// Configuration multer pour recevoir les fichiers
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max
  }
});

// @desc    Upload direct vers Wasabi
// @route   POST /api/wasabi/upload-wasabi
// @access  Public (pour compatibilité avec l'ancien système)
router.post('/upload-wasabi', upload.single('file'), asyncHandler(async (req, res) => {
  try {
    console.log('🚀 Début upload vers Wasabi...');

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Aucun fichier reçu'
      });
    }

    const { keyName, bucketType } = req.body;
    if (!keyName) {
      return res.status(400).json({
        success: false,
        error: 'keyName manquant'
      });
    }

    console.log('📁 Fichier reçu:', req.file.originalname, 'Taille:', req.file.size);
    console.log('🔑 KeyName:', keyName);
    console.log('🪣 BucketType:', bucketType);

    // Upload vers Wasabi
    const result = await uploadToWasabi(
      req.file.buffer,
      keyName,
      req.file.mimetype,
      bucketType
    );

    res.json({
      success: true,
      url: result.url,
      publicUrl: result.publicUrl,
      key: result.key,
      size: req.file.size,
      bucket: result.bucket
    });

  } catch (error) {
    console.error('❌ Erreur upload Wasabi:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}));

// @desc    Générer une presigned URL
// @route   POST /api/wasabi/get-presigned-url
// @access  Public
router.post('/get-presigned-url', asyncHandler(async (req, res) => {
  try {
    console.log('🔑 Génération presigned URL...');

    const { keyName, contentType, bucketType } = req.body;
    if (!keyName) {
      return res.status(400).json({
        success: false,
        error: 'keyName manquant'
      });
    }

    console.log('🔑 KeyName:', keyName);
    console.log('📋 ContentType:', contentType);
    console.log('🪣 BucketType:', bucketType);

    const result = await generatePresignedUrl(keyName, contentType, bucketType);

    res.json(result);

  } catch (error) {
    console.error('❌ Erreur presigned URL:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}));

// @desc    Regénérer les URLs signées pour les photos/vidéos
// @route   POST /api/wasabi/regenerate-urls
// @access  Private
router.post('/regenerate-urls', protect, asyncHandler(async (req, res) => {
  console.log('🔄 Début de la regénération des URLs signées...');
  
  const { type = 'all' } = req.body; // 'photos', 'videos', ou 'all'
  let updatedCount = 0;

  // Regénérer les URLs des photos
  if (type === 'photos' || type === 'all') {
    console.log('📸 Regénération des URLs photos...');
    
    const photos = await db.query(`
      SELECT id, url 
      FROM photos 
      WHERE url LIKE '%s3.eu-west-2.wasabisys.com%' 
      AND url NOT LIKE '%X-Amz-%'
    `);

    for (const photo of photos.rows) {
      try {
        // Extraire le nom de fichier de l'URL existante
        const urlParts = photo.url.split('/');
        const bucket = urlParts[3]; // filactualiter
        const keyPath = urlParts.slice(4).join('/'); // photos/user-id/filename

        // Générer une nouvelle URL signée
        const signedUrl = s3.getSignedUrl('getObject', {
          Bucket: bucket,
          Key: keyPath,
          Expires: 60 * 60 * 24 * 7 // 7 jours (maximum autorisé par S3)
        });

        // Mettre à jour en base
        await db.query(
          'UPDATE photos SET url = $1 WHERE id = $2',
          [signedUrl, photo.id]
        );

        console.log(`✅ Photo ${photo.id} mise à jour`);
        updatedCount++;
      } catch (error) {
        console.error(`❌ Erreur photo ${photo.id}:`, error.message);
      }
    }
  }

  // Regénérer les URLs des vidéos
  if (type === 'videos' || type === 'all') {
    console.log('🎥 Regénération des URLs vidéos...');
    
    const videos = await db.query(`
      SELECT id, url 
      FROM videos 
      WHERE url LIKE '%s3.eu-west-2.wasabisys.com%' 
      AND url NOT LIKE '%X-Amz-%'
    `);

    for (const video of videos.rows) {
      try {
        // Extraire le nom de fichier de l'URL existante
        const urlParts = video.url.split('/');
        const bucket = urlParts[3]; // filactualiter
        const keyPath = urlParts.slice(4).join('/'); // videos/user-id/filename

        // Générer une nouvelle URL signée
        const signedUrl = s3.getSignedUrl('getObject', {
          Bucket: bucket,
          Key: keyPath,
          Expires: 60 * 60 * 24 * 7 // 7 jours (maximum autorisé par S3)
        });

        // Mettre à jour en base
        await db.query(
          'UPDATE videos SET url = $1 WHERE id = $2',
          [signedUrl, video.id]
        );

        console.log(`✅ Vidéo ${video.id} mise à jour`);
        updatedCount++;
      } catch (error) {
        console.error(`❌ Erreur vidéo ${video.id}:`, error.message);
      }
    }
  }

  console.log(`🎉 Regénération terminée : ${updatedCount} URLs mises à jour`);

  res.json({
    success: true,
    message: `${updatedCount} URLs regénérées avec succès`,
    updatedCount
  });
}));

// @desc    Vérifier le statut des URLs
// @route   GET /api/wasabi/check-urls
// @access  Public (temporaire pour test)
router.get('/check-urls', asyncHandler(async (req, res) => {
  const photosStats = await db.query(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN url LIKE '%X-Amz-%' THEN 1 END) as signed_urls,
      COUNT(CASE WHEN url LIKE '%s3.eu-west-2.wasabisys.com%' AND url NOT LIKE '%X-Amz-%' THEN 1 END) as public_urls,
      COUNT(CASE WHEN url NOT LIKE '%s3.eu-west-2.wasabisys.com%' THEN 1 END) as local_urls
    FROM photos 
    WHERE url IS NOT NULL
  `);

  const videosStats = await db.query(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN url LIKE '%X-Amz-%' THEN 1 END) as signed_urls,
      COUNT(CASE WHEN url LIKE '%s3.eu-west-2.wasabisys.com%' AND url NOT LIKE '%X-Amz-%' THEN 1 END) as public_urls,
      COUNT(CASE WHEN url NOT LIKE '%s3.eu-west-2.wasabisys.com%' THEN 1 END) as local_urls
    FROM videos 
    WHERE url IS NOT NULL
  `);

  res.json({
    success: true,
    data: {
      photos: photosStats.rows[0],
      videos: videosStats.rows[0]
    }
  });
}));

// @desc    Test de santé du service Wasabi
// @route   GET /api/wasabi/health
// @access  Public
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Service Wasabi fonctionnel',
    buckets: {
      default: process.env.WASABI_BUCKET_NAME,
      stories: 'storie',
      marketplace: 'marketplacechatworld',
      collaboration: 'offrecollaboration',
      badge: 'badgebleu'
    }
  });
});

module.exports = router;