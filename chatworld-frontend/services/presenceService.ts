// services/presenceService.ts
import apiClient from '../src/apiClient';
import { AppState, AppStateStatus } from 'react-native';

interface PresenceCallbacks {
  onUserOnline: (userId: string) => void;
  onUserOffline: (userId: string) => void;
  onPresenceUpdate: (onlineUsers: { [userId: string]: boolean }) => void;
}

export class PresenceService {
  private currentUserId: string | null = null;
  private callbacks: PresenceCallbacks | null = null;
  private onlineUsers: Set<string> = new Set();
  private appStateListener: any = null;

  /**
   * Initialise le service de présence pour un utilisateur
   */
  async initializePresence(userId: string, callbacks: PresenceCallbacks) {
    this.currentUserId = userId;
    this.callbacks = callbacks;

    // Se connecter au WebSocket
    apiClient.connectSocket();

    // Marquer l'utilisateur comme en ligne
    this.setUserOnline();

    // Configurer les événements WebSocket
    this.setupSocketListeners();

    // Écouter les changements d'état de l'application
    this.setupAppStateListener();
  }

  /**
   * Configure les écouteurs d'événements WebSocket
   */
  private setupSocketListeners() {
    // Écouter les changements de statut des utilisateurs
    apiClient.onSocketEvent('user_status_changed', (data: { userId: string; online: boolean }) => {
      if (data.userId !== this.currentUserId) {
        if (data.online) {
          this.onlineUsers.add(data.userId);
          this.callbacks?.onUserOnline(data.userId);
        } else {
          this.onlineUsers.delete(data.userId);
          this.callbacks?.onUserOffline(data.userId);
        }

        // Convertir le Set en objet pour la callback
        const onlineUsersObj: { [userId: string]: boolean } = {};
        this.onlineUsers.forEach(userId => {
          onlineUsersObj[userId] = true;
        });

        this.callbacks?.onPresenceUpdate(onlineUsersObj);
      }
    });

    // Écouter les nouveaux messages
    apiClient.onSocketEvent('new_message', (message: any) => {
      // Gérer les nouveaux messages reçus
      console.log('Nouveau message reçu:', message);
    });

    // Écouter les likes en temps réel
    apiClient.onSocketEvent('post_likes_updated', (data: any) => {
      // Gérer les mises à jour de likes
      console.log('Likes mis à jour:', data);
    });
  }

  /**
   * Marque l'utilisateur comme en ligne
   */
  private setUserOnline() {
    if (!this.currentUserId) return;

    apiClient.emitSocketEvent('user_online', {
      userId: this.currentUserId
    });
  }

  /**
   * Marque l'utilisateur comme hors ligne
   */
  private setUserOffline() {
    if (!this.currentUserId) return;

    apiClient.emitSocketEvent('user_offline', {
      userId: this.currentUserId
    });
  }

  /**
   * Configure l'écoute des changements d'état de l'application
   */
  private setupAppStateListener() {
    this.appStateListener = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        this.setUserOnline();
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        this.setUserOffline();
      }
    });
  }

  /**
   * Écoute la présence d'utilisateurs spécifiques
   */
  listenToUsersPresence(userIds: string[]) {
    // Cette méthode est conservée pour la compatibilité
    // Dans la nouvelle implémentation, les utilisateurs en ligne sont gérés automatiquement
    console.log('Écoute de la présence des utilisateurs:', userIds);
  }

  /**
   * Obtient la liste actuelle des utilisateurs en ligne
   */
  async getCurrentOnlineUsers(): Promise<string[]> {
    return Array.from(this.onlineUsers);
  }

  /**
   * Envoie un message via WebSocket
   */
  sendMessage(receiverId: string, message: string, messageType: string = 'text') {
    apiClient.emitSocketEvent('send_message', {
      receiverId,
      message,
      messageType
    });
  }

  /**
   * Like/Unlike un post via WebSocket
   */
  togglePostLike(postId: string) {
    apiClient.emitSocketEvent('like_post', {
      postId
    });
  }

  /**
   * Nettoie tous les listeners et marque l'utilisateur comme hors ligne
   */
  async cleanup() {
    if (this.currentUserId) {
      this.setUserOffline();
    }

    // Supprimer tous les écouteurs d'événements
    apiClient.offSocketEvent('user_status_changed');
    apiClient.offSocketEvent('new_message');
    apiClient.offSocketEvent('post_likes_updated');

    // Supprimer l'écoute de l'état de l'application
    if (this.appStateListener) {
      this.appStateListener.remove();
      this.appStateListener = null;
    }

    // Déconnecter le WebSocket
    apiClient.disconnectSocket();

    // Réinitialiser les références
    this.currentUserId = null;
    this.callbacks = null;
    this.onlineUsers.clear();
  }

  /**
   * Vérifie si un utilisateur est en ligne
   */
  isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId);
  }

  /**
   * Obtient le nombre d'utilisateurs en ligne
   */
  getOnlineUsersCount(): number {
    return this.onlineUsers.size;
  }

  /**
   * Ajoute un écouteur d'événement personnalisé
   */
  addEventListener(event: string, callback: (data: any) => void) {
    apiClient.onSocketEvent(event, callback);
  }

  /**
   * Supprime un écouteur d'événement personnalisé
   */
  removeEventListener(event: string, callback?: (data: any) => void) {
    apiClient.offSocketEvent(event, callback);
  }

  /**
   * Émet un événement personnalisé
   */
  emitEvent(event: string, data: any) {
    apiClient.emitSocketEvent(event, data);
  }

  /**
   * Obtient le statut de présence d'un utilisateur (pour compatibilité)
   */
  async getUserPresence(userId: string): Promise<{ online: boolean; lastSeen: number } | null> {
    return {
      online: this.isUserOnline(userId),
      lastSeen: Date.now()
    };
  }
}

// Instance singleton
export const presenceService = new PresenceService();