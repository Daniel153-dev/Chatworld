// Service Wasabi - Upload direct vers Wasabi avec presigned URLs
// Configuration centralisée depuis apiConfig
import { API_BASE_URL } from '../config/apiConfig';

// Backend URL depuis la configuration centralisée - supporte local ET production
const WASABI_BACKEND_URL = API_BASE_URL.replace('/api', '');

console.log('✅ [Wasabi] URL backend configurée:', WASABI_BACKEND_URL);

const getMimeType = (filename: string): string => {
  const extension = filename.toLowerCase().split('.').pop();
  switch (extension) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'gif':
      return 'image/gif';
    case 'webp':
      return 'image/webp';
    case 'mp4':
      return 'video/mp4';
    case 'mov':
      return 'video/quicktime';
    case 'avi':
      return 'video/x-msvideo';
    default:
      return 'application/octet-stream';
  }
};

export const uploadMediaToWasabi = async (fileUri: string, keyName: string, mimeType?: string, bucketType?: string, retryAttempt: number = 0): Promise<string> => {
  // Plus de retries pour marketplace produits qui sont plus critiques
  const maxRetries = bucketType === 'marketplacechatworld' ? 5 : 3;
  
  try {
    console.log(`🚀 Upload vers Wasabi via backend (tentative ${retryAttempt + 1}/${maxRetries + 1}):`, keyName);

    // Validation des paramètres
    if (!fileUri || fileUri.trim() === '') {
      throw new Error('URI du fichier manquante ou vide');
    }
    
    if (!keyName || keyName.trim() === '') {
      throw new Error('Nom de clé (keyName) manquant ou vide');
    }

    const fileName = keyName.split('/').pop() || 'file';
    const detectedMimeType = mimeType || getMimeType(fileName);

    // Utiliser FormData avec la bonne méthode React Native
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      type: detectedMimeType,
      name: fileName,
    } as any);
    formData.append('keyName', keyName);
    if (bucketType) {
      formData.append('bucketType', bucketType);
    }

    console.log('📁 Fichier préparé:', fileName);
    console.log('📋 Type MIME:', detectedMimeType);
    console.log('🪣 Bucket type:', bucketType || 'default');
    console.log('📦 FormData créée avec:', {
      fileUri: fileUri,
      fileName: fileName,
      keyName: keyName,
      bucketType: bucketType
    });

    console.log('🔗 Backend URL:', WASABI_BACKEND_URL);
    console.log('🔗 URL complète d\'upload:', `${WASABI_BACKEND_URL}/api/wasabi/upload-wasabi`);

    // Upload via backend avec timeout optimisé
    console.log('📤 Envoi vers backend...');
    
    // Créer un contrôleur d'AbortSignal pour timeout personnalisé
    const controller = new AbortController();
    // Timeout plus long pour vidéos et produits marketplace, plus court pour miniatures
    const isVideo = mimeType?.includes('video') || keyName.includes('.mp4');
    const isMarketplace = bucketType === 'marketplacechatworld' || keyName.includes('products/');
    const timeoutMs = isVideo ? 300000 : (isMarketplace ? 180000 : 120000); // 5min vidéos, 3min marketplace, 2min autres
    const timeoutId = setTimeout(() => {
      console.log(`⏰ Timeout atteint (${timeoutMs/1000}s) pour:`, keyName);
      controller.abort();
    }, timeoutMs);
    
    const uploadResponse = await fetch(`${WASABI_BACKEND_URL}/api/wasabi/upload-wasabi`, {
      method: 'POST',
      body: formData,
      headers: {
        // Laisser le navigateur définir Content-Type pour FormData
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    console.log('📊 Réponse backend:', uploadResponse.status);

    if (uploadResponse.ok) {
      const result = await uploadResponse.json();

      if (result.success) {
        console.log('✅ Upload réussi vers Wasabi!');
        console.log('🔗 URL finale:', result.url);
        console.log('📦 Taille:', result.size, 'bytes');
        return result.url;
      } else {
        throw new Error(result.error || 'Erreur backend');
      }
    } else {
      const errorText = await uploadResponse.text();
      console.error('❌ Erreur backend:', {
        status: uploadResponse.status,
        statusText: uploadResponse.statusText,
        url: uploadResponse.url,
        errorText: errorText
      });
      throw new Error(`Backend error: ${uploadResponse.status} - ${errorText}`);
    }

  } catch (error) {
    console.error(`❌ Erreur upload Wasabi (tentative ${retryAttempt + 1}):`, error);
    console.error('📄 Détails:', {
      keyName,
      mimeType,
      bucketType,
      retryAttempt: retryAttempt + 1,
      maxRetries: maxRetries + 1,
      errorType: error instanceof Error ? error.constructor.name : typeof error,
      errorMessage: error instanceof Error ? error.message : String(error)
    });

    // Retry pour les erreurs de timeout ou réseau
    const isRetryableError = error instanceof Error && (
      error.message.includes('timeout') ||
      error.message.includes('network') ||
      error.message.includes('fetch') ||
      error.message.includes('Request timed out') ||
      error.name === 'AbortError' ||
      error.name === 'TypeError' ||
      error.name === 'NetworkError'
    );

    if (isRetryableError && retryAttempt < maxRetries) {
      // Délai plus long pour marketplace et dernières tentatives
      const isMarketplace = bucketType === 'marketplacechatworld';
      const baseDelay = isMarketplace ? 3000 : 1000;
      const delay = Math.min(baseDelay * Math.pow(2, retryAttempt), 10000); // Backoff exponentiel, max 10s
      console.log(`🔄 Retry dans ${delay}ms (tentative ${retryAttempt + 2}/${maxRetries + 1})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return uploadMediaToWasabi(fileUri, keyName, mimeType, bucketType, retryAttempt + 1);
    }

    // Pour les produits marketplace, stories, profile photos et thumbnails, ne pas faire de fallback - remonter l'erreur
    if (bucketType === 'marketplacechatworld' || bucketType === 'storie' || bucketType === 'stories' || bucketType === 'photoprofil' || keyName.includes('thumbnail') || keyName.includes('photo_profil')) {
      throw new Error(`Erreur upload vers Wasabi "${keyName}": ${error instanceof Error ? error.message : String(error)}`);
    }

    // Fallback vers stockage local temporaire pour les autres types de média (photos, vidéos)
    console.log('🔄 Fallback: stockage local temporaire');
    return fileUri;
  }
};

export const uploadPhotoProfilToWasabi = async (imageUri: string, userId: string): Promise<string> => {
  const keyName = `photoprofil/photo_profil_${userId}.jpg`;
  console.log('👤 Upload photo de profil vers Wasabi pour:', userId);
  return await uploadMediaToWasabi(imageUri, keyName, 'image/jpeg', 'photoprofil');
};

export const uploadPhotoToWasabi = async (imageUri: string, photoId: string, mimeType?: string): Promise<string> => {
  const keyName = `photos/${photoId}.jpg`;
  console.log('📷 Upload photo vers Wasabi, ID:', photoId);
  
  // Optimisation: utiliser une qualité réduite pour les photos pour accélérer l'upload
  const optimizedMimeType = 'image/jpeg'; // Forcer JPEG pour compression
  return await uploadMediaToWasabi(imageUri, keyName, optimizedMimeType);
};

export const uploadVideoToWasabi = async (videoUri: string, videoId: string): Promise<string> => {
  const keyName = `videos/${videoId}.mp4`;
  console.log('🎥 Upload vidéo vers Wasabi, ID:', videoId);
  return await uploadMediaToWasabi(videoUri, keyName);
};

export const uploadThumbnailToWasabi = async (thumbnailUri: string, videoId: string): Promise<string> => {
  const keyName = `thumbnails/${videoId}_thumbnail.jpg`;
  console.log('🖼️ Upload miniature vers Wasabi pour vidéo:', videoId);
  return await uploadMediaToWasabi(thumbnailUri, keyName);
};

// Fonctions spécifiques aux stories
export const uploadStoryToWasabi = async (mediaUri: string, storyId: string, mediaType: string, mimeType?: string): Promise<string> => {
  const extension = mediaType === 'video' ? 'mp4' : 'jpg';
  const keyName = `storie/strorie/${storyId}.${extension}`;
  console.log('📖 Upload story vers Wasabi bucket "storie" dans le dossier "storie/strorie"');
  console.log('  - Story ID:', storyId);
  console.log('  - Media Type:', mediaType);
  console.log('  - Key Name:', keyName);
  console.log('  - MIME Type:', mimeType);

  try {
    const result = await uploadMediaToWasabi(mediaUri, keyName, mimeType, 'storie');
    console.log('✅ Story uploadée avec succès:', result);
    return result;
  } catch (error) {
    console.error('❌ Erreur upload story:', error);
    throw error;
  }
};

export const uploadStoryThumbnailToWasabi = async (thumbnailUri: string, storyId: string): Promise<string> => {
  const keyName = `storie/strorie/thumbnails/${storyId}.jpg`;
  console.log('🖼️ Upload miniature story vers Wasabi bucket "storie" dans le dossier "storie/strorie/thumbnails", ID:', storyId);
  return await uploadMediaToWasabi(thumbnailUri, keyName, 'image/jpeg', 'storie');
};

// Fonctions spécifiques au marketplace
export const uploadMarketplaceProductToWasabi = async (imageUri: string, productId: string, mimeType?: string): Promise<string> => {
  // Nettoyer l'ID du produit pour éviter les caractères problématiques
  const cleanProductId = productId?.replace(/[^a-zA-Z0-9\-_]/g, '_') || `product_${Date.now()}`;
  const extension = mimeType?.includes('jpeg') || mimeType?.includes('jpg') ? 'jpg' : 'png';
  const keyName = `products/${cleanProductId}.${extension}`;
  
  console.log('🛒 Upload produit marketplace vers Wasabi bucket "marketplacechatworld"');
  console.log('  - Product ID (original):', productId);
  console.log('  - Product ID (clean):', cleanProductId);
  console.log('  - Key Name:', keyName);
  console.log('  - MIME Type:', mimeType);
  console.log('  - Image URI:', imageUri);

  if (!imageUri || imageUri.trim() === '') {
    throw new Error('URI de l\'image manquante ou vide');
  }

  try {
    const result = await uploadMediaToWasabi(imageUri, keyName, mimeType, 'marketplacechatworld');
    console.log('✅ Produit marketplace uploadé avec succès:', result);
    return result;
  } catch (error: any) {
    console.error('❌ Erreur upload produit marketplace:', error);
    console.error('📋 Détails erreur:', {
      productId: productId,
      cleanProductId: cleanProductId,
      keyName: keyName,
      imageUri: imageUri,
      errorMessage: error?.message || 'Erreur inconnue'
    });
    throw error;
  }
};

export const uploadMarketplaceThumbnailToWasabi = async (thumbnailUri: string, productId: string): Promise<string> => {
  const keyName = `thumbnails/${productId}.jpg`;
  console.log('🖼️ Upload miniature produit marketplace vers Wasabi bucket "marketplacechatworld", ID:', productId);
  return await uploadMediaToWasabi(thumbnailUri, keyName, 'image/jpeg', 'marketplacechatworld');
};

// Fonctions spécifiques aux collaborations
export const uploadCollaborationToWasabi = async (imageUri: string, collaborationId: string, mimeType?: string): Promise<string> => {
  const extension = mimeType?.includes('jpeg') || mimeType?.includes('jpg') ? 'jpg' : 'png';
  const keyName = `collaborations/${collaborationId}.${extension}`;
  console.log('🤝 Upload collaboration vers Wasabi bucket "offrecollaboration"');
  console.log('  - Collaboration ID:', collaborationId);
  console.log('  - Key Name:', keyName);
  console.log('  - MIME Type:', mimeType);

  try {
    const result = await uploadMediaToWasabi(imageUri, keyName, mimeType, 'offrecollaboration');
    console.log('✅ Collaboration uploadée avec succès:', result);
    return result;
  } catch (error) {
    console.error('❌ Erreur upload collaboration:', error);
    throw error;
  }
};

// Fonctions spécifiques aux demandes de badge bleu
export const uploadBadgeBleuToWasabi = async (imageUri: string, fileId: string, folder: string, mimeType?: string): Promise<string> => {
  const extension = mimeType?.includes('jpeg') || mimeType?.includes('jpg') ? 'jpg' : 'png';
  const keyName = `${folder}/${fileId}.${extension}`;
  console.log('🏅 Upload badge bleu vers Wasabi bucket "badgebleu"');
  console.log('  - File ID:', fileId);
  console.log('  - Folder:', folder);
  console.log('  - Key Name:', keyName);
  console.log('  - MIME Type:', mimeType);

  try {
    const result = await uploadMediaToWasabi(imageUri, keyName, mimeType, 'badgebleu');
    console.log('✅ Badge bleu uploadé avec succès:', result);
    return result;
  } catch (error) {
    console.error('❌ Erreur upload badge bleu:', error);
    throw error;
  }
};