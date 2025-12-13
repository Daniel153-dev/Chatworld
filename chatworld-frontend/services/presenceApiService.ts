import { detectUniversalBackend } from '../utils/universalBackendDetection';

export interface UserPresence {
  id: string;
  username: string;
  nom: string;
  prenom: string;
  photo: string | null;
  badge_verified: boolean;
  last_seen: string;
  updated_at: string;
}

export interface UserStatus {
  is_online: boolean;
  last_seen: string | null;
  updated_at: string | null;
}

class PresenceApiService {
  private static token: string | null = null;

  // Configurer le token d'authentification
  static setToken(token: string) {
    this.token = token;
  }

  // Obtenir les headers avec authentification
  private static getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.token}`,
    };
  }

  // Récupérer la liste des utilisateurs en ligne avec détection universelle
  static async getOnlineUsers(): Promise<UserPresence[]> {
    try {
      console.log('🔍 Récupération utilisateurs en ligne...');

      // Détecter l'IP backend automatiquement
      const backendConfig = await detectUniversalBackend();

      const response = await fetch(`${backendConfig.apiUrl}/presence/online`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        console.log('✅ Utilisateurs en ligne récupérés:', data.count, 'utilisateurs');
        return data.data;
      } else {
        console.error('❌ Erreur API utilisateurs en ligne:', data.message);
        return [];
      }
    } catch (error) {
      console.error('❌ Erreur réseau utilisateurs en ligne:', error);
      return [];
    }
  }

  // Obtenir le statut d'un utilisateur spécifique
  static async getUserStatus(userId: string): Promise<UserStatus> {
    try {
      console.log(`🔍 Vérification statut utilisateur: ${userId}`);

      // Détecter l'IP backend automatiquement
      const backendConfig = await detectUniversalBackend();

      const response = await fetch(`${backendConfig.apiUrl}/presence/status/${userId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        console.log(`✅ Statut utilisateur ${userId}:`, data.data.is_online ? 'EN LIGNE' : 'HORS LIGNE');
        return data.data;
      } else {
        console.error('❌ Erreur API statut utilisateur:', data.message);
        return { is_online: false, last_seen: null, updated_at: null };
      }
    } catch (error) {
      console.error('❌ Erreur réseau statut utilisateur:', error);
      return { is_online: false, last_seen: null, updated_at: null };
    }
  }

  // Marquer manuellement l'utilisateur comme en ligne (pour debug)
  static async setOnlineStatus(): Promise<boolean> {
    try {
      console.log('📱 Marquage manuel en ligne...');

      // Détecter l'IP backend automatiquement
      const backendConfig = await detectUniversalBackend();

      const response = await fetch(`${backendConfig.apiUrl}/presence/set-online`, {
        method: 'POST',
        headers: this.getHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        console.log('✅ Statut en ligne mis à jour');
        return true;
      } else {
        console.error('❌ Erreur mise à jour statut:', data.message);
        return false;
      }
    } catch (error) {
      console.error('❌ Erreur réseau mise à jour statut:', error);
      return false;
    }
  }

  // Formater le temps depuis la dernière activité
  static formatLastSeen(lastSeen: string | null): string {
    if (!lastSeen) return 'Jamais vu';

    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffMs = now.getTime() - lastSeenDate.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'À l\'instant';
    if (diffMinutes < 60) return `Il y a ${diffMinutes}min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return lastSeenDate.toLocaleDateString('fr-FR');
  }

  // Récupérer les followers mutuels qui sont en ligne
  static async getMutualFollowersOnline(): Promise<UserPresence[]> {
    try {
      console.log('🔍 Récupération followers mutuels en ligne...');

      // Détecter l'IP backend automatiquement
      const backendConfig = await detectUniversalBackend();

      const response = await fetch(`${backendConfig.apiUrl}/presence/mutual-followers`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        console.log('✅ Followers mutuels en ligne récupérés:', data.count, 'utilisateurs');
        return data.data;
      } else {
        console.error('❌ Erreur API followers mutuels en ligne:', data.message);
        return [];
      }
    } catch (error) {
      console.error('❌ Erreur réseau followers mutuels en ligne:', error);
      return [];
    }
  }

  // Vérifier si un utilisateur est considéré comme en ligne (actif dans les 5 dernières minutes)
  static isRecentlyActive(lastSeen: string | null): boolean {
    if (!lastSeen) return false;

    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffMs = now.getTime() - lastSeenDate.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    return diffMinutes <= 5;
  }
}

export default PresenceApiService;