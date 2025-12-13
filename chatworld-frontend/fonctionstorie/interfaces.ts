export interface UserProfile {
  id: string;
  username: string;
  nom: string;
  prenom: string;
  photo: string;
  badge_verified: boolean;
  is_verified?: boolean; // Alias pour badge_verified
}

export interface StoryItem {
  id: string;
  user_id: string;
  media_url: string | null;
  media_type: 'image' | 'video' | 'text';
  thumbnail_url?: string;
  caption?: string;
  created_at: string;
  user: UserProfile;
  is_popular?: boolean; // Remplace is_promoted
  is_sponsored?: boolean; // Story sponsorisée par paiement
  sponsorship_end_date?: string; // Date de fin de sponsorisation
  view_count: number; // Compteur de vues
  background_color?: string; // Pour les stories texte
}

export interface UserStoryGroup {
  user: UserProfile;
  stories: StoryItem[];
}