const AWS = require('aws-sdk');

// Configuration Wasabi S3 avec timeouts très augmentés pour mauvaise connectivité
const s3 = new AWS.S3({
  accessKeyId: process.env.WASABI_ACCESS_KEY_ID,
  secretAccessKey: process.env.WASABI_SECRET_ACCESS_KEY,
  endpoint: process.env.WASABI_ENDPOINT,
  region: process.env.WASABI_REGION,
  s3ForcePathStyle: true,
  signatureVersion: 'v4',
  httpOptions: {
    timeout: 600000, // 10 minutes timeout pour la mauvaise connectivité
    connectTimeout: 300000, // 5 minutes connection timeout
  },
  maxRetries: 10, // Plus de retries
  retryDelayOptions: {
    customBackoff: function(retryCount) {
      return Math.min(Math.pow(2, retryCount) * 1000, 30000); // Backoff jusqu'à 30 secondes max
    }
  }
});

// Variable globale pour suivre l'état de la connexion
let wasabiConnected = false;

// Test de connexion au démarrage
const testWasabiConnection = async () => {
  try {
    console.log('🧪 Test de connexion Wasabi...');
    console.log('🔑 Configuration:', {
      bucket: process.env.WASABI_BUCKET_NAME,
      endpoint: process.env.WASABI_ENDPOINT,
      region: process.env.WASABI_REGION,
      hasAccessKey: !!process.env.WASABI_ACCESS_KEY_ID,
      hasSecretKey: !!process.env.WASABI_SECRET_ACCESS_KEY
    });

    // Test avec timeout adapté pour mauvaise connectivité
    const testS3 = new AWS.S3({
      accessKeyId: process.env.WASABI_ACCESS_KEY_ID,
      secretAccessKey: process.env.WASABI_SECRET_ACCESS_KEY,
      endpoint: process.env.WASABI_ENDPOINT,
      region: process.env.WASABI_REGION,
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
      httpOptions: {
        timeout: 60000, // 1 minute pour le test
        connectTimeout: 30000, // 30 secondes de connexion
      },
      maxRetries: 3
    });

    console.log('🔄 Test de connexion avec timeout adapté à la connectivité...');
    // Test simple avec listObjects plus tolérant
    await testS3.listObjectsV2({
      Bucket: process.env.WASABI_BUCKET_NAME,
      MaxKeys: 1
    }).promise();

    console.log('✅ Connexion Wasabi réussie!');
    wasabiConnected = true;
    return true;
  } catch (error) {
    console.error('❌ Détails erreur Wasabi:', {
      name: error.name,
      message: error.message || 'Erreur inconnue',
      code: error.code || 'NO_CODE',
      statusCode: error.statusCode || 'NO_STATUS',
      region: error.region,
      requestId: error.requestId,
      stack: error.stack?.split('\n')[0] // Première ligne de la stack trace
    });
    console.log('🔄 Le service tentera de se reconnecter automatiquement...');
    wasabiConnected = false;
    return false;
  }
};

// Tester la connexion avec un délai, mais ne pas bloquer le démarrage
setTimeout(() => {
  testWasabiConnection();
}, 5000); // Attendre 5 secondes après le démarrage

/**
 * Détermine le bucket selon le type de média
 */
const getBucketName = (bucketType) => {
  switch (bucketType) {
    case 'stories':
    case 'storie':
      return 'storie';
    case 'marketplace':
    case 'marketplacechatworld':
      return 'marketplacechatworld';
    case 'collaboration':
    case 'offrecollaboration':
      return 'offrecollaboration';
    case 'badgebleu':
    case 'badge':
      return 'badgebleu';
    default:
      return process.env.WASABI_BUCKET_NAME || 'filactualiter';
  }
};

/**
 * Upload un fichier vers Wasabi avec retry automatique
 */
const uploadToWasabi = async (fileBuffer, keyName, contentType, bucketType = null, retryCount = 0) => {
  const maxRetries = 1; // Réduire les retries pour un fallback plus rapide

  try {
    const bucket = getBucketName(bucketType);

    console.log(`🚀 Upload vers Wasabi (tentative ${retryCount + 1}):`, {
      bucket,
      keyName,
      contentType,
      size: fileBuffer.length
    });

    const uploadParams = {
      Bucket: bucket,
      Key: keyName,
      Body: fileBuffer,
      ContentType: contentType || 'application/octet-stream',
      ServerSideEncryption: 'AES256' // Chiffrement côté serveur
      // Retirer ACL: 'public-read' car le compte ne l'autorise pas
    };

    // Utiliser multipart upload pour les gros fichiers
    const result = await s3.upload(uploadParams, {
      partSize: 10 * 1024 * 1024, // 10MB par partie
      queueSize: 1, // Upload séquentiel pour éviter les timeouts
    }).promise();

    // Générer une URL signée avec une durée de 7 jours (maximum autorisé)
    const signedUrl = s3.getSignedUrl('getObject', {
      Bucket: bucket,
      Key: keyName,
      Expires: 60 * 60 * 24 * 7 // 7 jours (maximum autorisé par S3)
    });

    console.log('✅ Upload Wasabi réussi:', result.Location);
    console.log('🌐 URL signée générée:', signedUrl);

    return {
      success: true,
      url: signedUrl, // URL signée pour l'accès
      publicUrl: signedUrl,
      key: keyName,
      bucket: bucket,
      etag: result.ETag
    };

  } catch (error) {
    console.error(`❌ Erreur upload Wasabi (tentative ${retryCount + 1}):`, error.message);

    // Retry automatique en cas d'erreur réseau
    if (retryCount < maxRetries && (
      error.code === 'NetworkingError' ||
      error.code === 'TimeoutError' ||
      error.code === 'ConnectionResetError' ||
      error.statusCode >= 500
    )) {
      console.log(`🔄 Nouvelle tentative dans ${(retryCount + 1) * 1000}ms...`);
      await new Promise(resolve => setTimeout(resolve, (retryCount + 1) * 1000));
      return uploadToWasabi(fileBuffer, keyName, contentType, bucketType, retryCount + 1);
    }

    throw error;
  }
};

/**
 * Génère une presigned URL pour upload direct
 */
const generatePresignedUrl = async (keyName, contentType, bucketType = null) => {
  try {
    const bucket = getBucketName(bucketType);

    const params = {
      Bucket: bucket,
      Key: keyName,
      Expires: 60 * 5, // 5 minutes
      ContentType: contentType || 'application/octet-stream'
      // Retirer ACL: 'public-read' car le compte ne l'autorise pas
    };

    const presignedUrl = s3.getSignedUrl('putObject', params);
    const finalUrl = s3.getSignedUrl('getObject', {
      Bucket: bucket,
      Key: keyName,
      Expires: 60 * 60 * 24 * 7 // 7 jours (maximum autorisé par S3)
    });

    return {
      success: true,
      presignedUrl,
      finalUrl,
      keyName,
      bucket
    };

  } catch (error) {
    console.error('❌ Erreur presigned URL:', error);
    throw error;
  }
};

/**
 * Maintient la connexion Wasabi vivante et tente de reconnecter
 */
const keepConnectionAlive = () => {
  setInterval(async () => {
    try {
      // Test simple de connexion avec timeout plus long
      const testS3 = new AWS.S3({
        accessKeyId: process.env.WASABI_ACCESS_KEY_ID,
        secretAccessKey: process.env.WASABI_SECRET_ACCESS_KEY,
        endpoint: process.env.WASABI_ENDPOINT,
        region: process.env.WASABI_REGION,
        s3ForcePathStyle: true,
        signatureVersion: 'v4',
        httpOptions: {
          timeout: 45000, // 45 secondes pour keep-alive
          connectTimeout: 20000, // 20 secondes de connexion
        },
        maxRetries: 2
      });

      await testS3.listObjectsV2({
        Bucket: process.env.WASABI_BUCKET_NAME,
        MaxKeys: 1
      }).promise();

      if (!wasabiConnected) {
        console.log('✅ Reconnexion Wasabi réussie!');
        wasabiConnected = true;
      }
    } catch (error) {
      if (wasabiConnected) {
        console.warn('⚠️ Connexion Wasabi perdue, tentative de reconnexion...', {
          code: error.code,
          message: error.message?.substring(0, 50)
        });
        wasabiConnected = false;
      }
    }
  }, 5 * 60 * 1000); // Toutes les 5 minutes (plus espacé)
};

// Démarrer le keep-alive
keepConnectionAlive();

module.exports = {
  uploadToWasabi,
  generatePresignedUrl,
  getBucketName,
  testWasabiConnection
};