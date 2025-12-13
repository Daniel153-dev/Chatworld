export interface VideoUserDetail {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
  username: string | null;
}

export interface VideoItem {
  id: string;
  url: string;
  description: string | null;
  thumbnailUrl?: string | null;
  thumbnail_url?: string | null;
  utilisateur_id: string;
  co_author_id?: string | null;
  auteur: VideoUserDetail; // Pour l'auteur principal
  coAuteur?: VideoUserDetail | null; // Pour le co-auteur
  comment_count?: number;
  view_count?: number;
  date_creation?: string;
  is_sponsored?: boolean;
  thumbnail_text?: string | null;
  thumbnail_text_position?: { top: number; left: number } | null;
}

// Alias pour UserProfile pour compatibilité
export type UserProfile = VideoUserDetail;

export interface Comment {
  id: string;
  contenu: string;
  date_creation: string;
  utilisateur_id: string;
  utilisateur: VideoUserDetail;
}

// Assurez-vous que ce type correspond à votre configuration de navigation
// Si 'TypeNavigation' vient d'un fichier App.tsx ou ailleurs, assurez-vous que le chemin est correct.
// Exemple simplifié si vous n'avez pas de TypeNavigation global défini ailleurs :
export type TypeNavigation = {
  EcranDetailVideoProfil: {
    videos: VideoItem[];
    initialVideoId: string;
    userId?: string;
    highlightComment?: string;
  };
  AutreProfilUtilisateur: { userId: string };
  Collaborer: { videoId: string };
  // ... ajoutez d'autres écrans si nécessaire
};