// utils/feedConstants.ts


export interface UserProfile {
  id: string;
  prenom: string;
  nom: string;
  username?: string;
  photo: string | null;
  badge_verified: boolean;
}

export interface CommentItem {
  id: string;
  contenu: string;
  date_creation: string;
  utilisateur_id: string;
  post_id: string; // Renommé pour s'adapter à la fois aux vidéos et aux photos
}

export interface VideoItem {
  id: string;
  url: string;
  description: string | null;
  date_creation: string;
  utilisateur_id: string;
  utilisateur: UserProfile;
  co_author_id: string | null;
  width?: number;
  height?: number;
  thumbnail_url?: string;
  view_count?: number;
  comment_count?: number;
  is_sponsored?: boolean;
  sponsored_until?: string;
  type: 'video'; // Ajouté pour la discrimination des types
}

export interface PhotoItem {
  id: string;
  description: string | null;
  date_creation: string;
  utilisateur_id: string;
  utilisateur: UserProfile;
  images: string[];
  view_count: number;
  comment_count: number;
  total_rating: number;
  rating_count: number;
  is_sponsored?: boolean;
  type: 'photo'; // Ajouté pour la discrimination des types
}

// Type d'union pour le fil d'actualité
export type FeedItem = VideoItem | PhotoItem;

export const URL_API_VIDEOS = 'https://kjglsjusnicutiusarrw.supabase.co/rest/v1/videos';
export const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqZ2xzanVzbmljdXRpdXNhcnJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg3OTA3OTAsImV4cCI6MjA2NDM2Njc5MH0.zmH8NZgLgdMqQoxBxhN0D8QynRSztfZOAyJPeLSx6L4';

export const ITEMS_PER_PAGE = 10; // Renommé pour s'adapter à tous les types de contenu
export const DEFAULT_INITIAL_NUM_TO_RENDER = 3;
export const MAX_VIDEO_HEIGHT_RATIO = 1.4; // Format plus proche d'Instagram

export const DEFAULT_PROFILE_IMAGE = require('../assets/default.png');
export const VERIFIED_BADGE_IMAGE = require('../assets/badge_bleu.png');