// fonctionecranmessage/UserStatusManager.ts
// ⚠️ DEPRECATED: Ce fichier est remplacé par services/presenceService.ts
// Il utilise Firebase Realtime Database pour une meilleure gestion de la présence
// 
// Ce fichier sera supprimé dans une version future
// Utilisez presenceService.initializePresence() à la place

import { presenceService } from '../services/presenceService';

/**
 * @deprecated Utilisez presenceService.initializePresence() à la place
 */
export const startUserStatusTracking = (userId: string | null) => {
  if (!userId) {
    return () => {};
  }

  console.warn('[UserStatusManager] DEPRECATED: Use presenceService.initializePresence() instead');
  
  // Pour la compatibilité, on peut rediriger vers le nouveau service
  // Mais il est recommandé d'utiliser directement presenceService
  return () => {
    presenceService.cleanup();
  };
};