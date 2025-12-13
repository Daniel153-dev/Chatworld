// components/VideophotonotePromotionSystem.tsx

interface BaseItem {
  id: string;
  view_count?: number;
  date_creation: string;
  comment_count?: number;
  vote_count?: number;
  utilisateur?: {
    badge_verified?: boolean;
  };
}

interface Video extends BaseItem {}
interface Photo extends BaseItem {}

interface PromotionLevel {
  name: string;
  minScore: number;
  maxDays: number;
  duration: number;
}

export class TikTokPromotionSystem {
  /**
   * Calcule le score TikTok basé sur les vues, votes et commentaires
   * Score = (vues/100) + (votes*5) + (commentaires*10)
   * + Bonus vérifié: x1.5 pour utilisateurs vérifiés
   */
  calculateTikTokScore(item: BaseItem): number {
    const views = item.view_count || 0;
    const votes = item.vote_count || 0;
    const comments = item.comment_count || 0;
    const isVerified = item.utilisateur?.badge_verified || false;

    // Formule TikTok: Score = (vues/100) + (votes*5) + (commentaires*10)
    let score = (views / 100) + (votes * 5) + (comments * 10);

    // Bonus utilisateur vérifié: x1.5
    if (isVerified) {
      score *= 1.5;
    }

    return Math.floor(score);
  }

  getPromotionLevel(item: BaseItem): PromotionLevel | null {
    const score = this.calculateTikTokScore(item);
    const uploadDate = new Date(item.date_creation);
    const currentDate = new Date();
    const daysSinceUpload = (currentDate.getTime() - uploadDate.getTime()) / (1000 * 60 * 60 * 24);

    // Niveaux basés sur l'algorithme TikTok
    const levels: PromotionLevel[] = [
      { name: 'Non classé', minScore: 0, maxDays: 2, duration: 0 },
      { name: 'Découverte', minScore: 25, maxDays: 3, duration: 2 },
      { name: 'Premiers pas', minScore: 150, maxDays: 15, duration: 3 },
      { name: 'En progression', minScore: 1650, maxDays: 25, duration: 7 },
      { name: 'Populaire', minScore: 10000, maxDays: 30, duration: 10 },
      { name: 'Super Populaire', minScore: 50000, maxDays: 40, duration: 12 },
      { name: 'Très Populaire', minScore: 100000, maxDays: 50, duration: 15 },
      { name: 'Virale', minScore: 300000, maxDays: 60, duration: 18 },
      { name: 'Méga Virale', minScore: 500000, maxDays: 75, duration: 20 },
      { name: 'Légende', minScore: 750000, maxDays: 85, duration: 25 },
      { name: 'Star du Mois', minScore: 1000000, maxDays: 90, duration: 30 }
    ];

    // Trouve le niveau approprié
    for (const level of levels.reverse()) {
      if (score >= level.minScore && daysSinceUpload <= level.maxDays) {
        return level;
      }
    }

    return null;
  }

  shouldRemoveItem(item: BaseItem): boolean {
    const uploadDate = new Date(item.date_creation);
    const currentDate = new Date();
    const daysSinceUpload = (currentDate.getTime() - uploadDate.getTime()) / (1000 * 60 * 60 * 24);

    // Suppression automatique après 90 jours comme TikTok
    if (daysSinceUpload > 90) {
      return true;
    }

    const level = this.getPromotionLevel(item);
    return !level;
  }

  filterItems(items: BaseItem[]): BaseItem[] {
    return items.filter(item => !this.shouldRemoveItem(item));
  }

  // Méthodes de compatibilité pour l'ancien système
  getPromotionLevelForVideo(video: Video): PromotionLevel | null {
    return this.getPromotionLevel(video);
  }

  getPromotionLevelForPhoto(photo: Photo): PromotionLevel | null {
    return this.getPromotionLevel(photo);
  }

  shouldRemoveVideo(video: Video): boolean {
    return this.shouldRemoveItem(video);
  }

  shouldRemovePhoto(photo: Photo): boolean {
    return this.shouldRemoveItem(photo);
  }

  filterVideos(videos: Video[]): Video[] {
    return this.filterItems(videos) as Video[];
  }

  filterPhotos(photos: Photo[]): Photo[] {
    return this.filterItems(photos) as Photo[];
  }

  // Méthode pour obtenir les détails du scoring (debug/analytics)
  getScoreBreakdown(item: BaseItem): {
    views: number;
    votes: number;
    comments: number;
    baseScore: number;
    verifiedBonus: boolean;
    finalScore: number;
    level: string | null;
  } {
    const views = item.view_count || 0;
    const votes = item.vote_count || 0;
    const comments = item.comment_count || 0;
    const isVerified = item.utilisateur?.badge_verified || false;

    const baseScore = (views / 100) + (votes * 5) + (comments * 10);
    const finalScore = isVerified ? baseScore * 1.5 : baseScore;
    const level = this.getPromotionLevel(item);

    return {
      views,
      votes,
      comments,
      baseScore: Math.floor(baseScore),
      verifiedBonus: isVerified,
      finalScore: Math.floor(finalScore),
      level: level?.name || null
    };
  }
}

// Export de l'ancienne classe pour compatibilité
export class VideoPromotionSystem extends TikTokPromotionSystem {}