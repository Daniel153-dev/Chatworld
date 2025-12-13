// Utilitaires pour la gestion des photos de profil

export const getProfilePhotoSource = (photo: string | null | undefined) => {
  if (!photo || photo === 'null' || photo === 'undefined' || photo.trim() === '') {
    return require('../assets/default.png');
  }
  // Si c'est une URL valide
  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return { uri: photo };
  }
  return require('../assets/default.png');
};

// Interface pour les données utilisateur simplifiées
export interface UserPhotoData {
  id?: string;
  photo?: string | null;
  prenom?: string;
  nom?: string;
  badge_verified?: boolean;
}

// Hook personnalisé pour récupérer la photo de profil de l'utilisateur connecté
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { useEffect } from 'react';

export const useCurrentUserPhoto = () => {
  const { user } = useAuth();

  return {
    photoSource: getProfilePhotoSource(user?.photo),
    photoUrl: user?.photo || null,
    user: user
  };
};

// Hook pour synchroniser la photo de profil dans les composants qui affichent la photo de l'utilisateur
export const useSyncUserPhoto = (setPhotoCallback?: (photo: string | null) => void) => {
  const { user } = useAuth();

  useEffect(() => {
    if (setPhotoCallback && user?.photo) {
      setPhotoCallback(user.photo);
    }
  }, [user?.photo, setPhotoCallback]);

  return {
    currentUserPhoto: user?.photo || null,
    photoSource: getProfilePhotoSource(user?.photo)
  };
};