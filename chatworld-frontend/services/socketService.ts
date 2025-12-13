import io, { Socket } from 'socket.io-client';
import { API_BASE_URL, WEBSOCKET_URL } from '../config/apiConfig';
import { detectUniversalBackend } from '../utils/universalBackendDetection';

class SocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private currentUserId: string | null = null;

  // Initialiser la connexion Socket.IO avec détection universelle
  async initialize(token: string, userId: string) {
    if (this.socket?.connected) {
      return this.socket;
    }

    console.log('🔐 Initialisation Socket.IO avec token:', token ? 'PRÉSENT' : 'MANQUANT');
    console.log('👤 User ID:', userId);

    this.currentUserId = userId;

    try {
      // 🚀 Détection automatique de l'IP backend comme Supabase
      console.log('🔍 Détection universelle du backend pour Socket.IO...');
      const backendConfig = await detectUniversalBackend();

      console.log('🌐 Connexion Socket.IO à:', backendConfig.socketUrl);
      console.log('📡 IP détectée:', backendConfig.ip);

      this.token = token;

      this.socket = io(backendConfig.socketUrl, {
        auth: {
          token: token
        },
        transports: ['websocket'], // Utiliser uniquement WebSocket
        forceNew: true,
        timeout: 10000, // 10 secondes de timeout
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000
      });
    } catch (error) {
      console.error('❌ Erreur détection backend, fallback sur URL statique:', error);

      // Fallback sur l'URL statique en cas d'erreur
      console.log('🔄 Fallback Socket.IO à:', WEBSOCKET_URL);
      this.token = token;
      this.currentUserId = userId;

      this.socket = io(WEBSOCKET_URL, {
        auth: {
          token: token
        },
        transports: ['websocket'],
        forceNew: true,
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000
      });
    }

    this.socket.on('connect', () => {
      console.log('✅ Socket.IO connecté:', this.socket?.id);
    });

    this.socket.on('disconnect', () => {
      console.log('📵 Socket.IO déconnecté');
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Erreur connexion Socket.IO:', error);

      // Si erreur d'authentification, tenter de reconnecter sans token en mode fallback
      if (error.message.includes('Invalid namespace') || error.message.includes('Authentication failed')) {
        console.warn('⚠️ Tentative de connexion en mode fallback sans authentification...');
        setTimeout(() => {
          this.initializeFallback();
        }, 3000);
      }
    });

    return this.socket;
  }

  // Envoyer le statut typing
  sendTypingStatus(receiverId: string, isTyping: boolean) {
    if (this.socket?.connected) {
      console.log(`📝 Envoi typing ${isTyping ? 'ON' : 'OFF'} vers ${receiverId}`);
      this.socket.emit('typing_status', {
        receiver_id: receiverId,
        is_typing: isTyping
      });
    } else {
      console.warn('⚠️ Socket non connecté - impossible d\'envoyer typing status');
    }
  }

  // Écouter les événements typing (avec filtrage pour éviter l'auto-réception)
  onTypingStatus(callback: (data: { sender_id: string; is_typing: boolean }) => void) {
    if (this.socket) {
      this.socket.on('typing_status', (data) => {
        // Filtrer les événements venant de soi-même
        if (data.sender_id !== this.currentUserId) {
          console.log('🔄 Événement typing filtré - sender:', data.sender_id, 'moi:', this.currentUserId);
          callback(data);
        } else {
          console.log('🚫 Événement typing de soi-même ignoré - sender:', data.sender_id);
        }
      });
    }
  }

  // Écouter les nouveaux messages
  onNewMessage(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('new_message', callback);
    }
  }

  // Marquer les messages comme lus
  markMessagesAsRead(senderId: string) {
    if (this.socket?.connected) {
      console.log(`📖 Marquage messages de ${senderId} comme lus`);
      this.socket.emit('mark_messages_read', { senderId });
    } else {
      console.warn('⚠️ Socket non connecté - impossible de marquer les messages comme lus');
    }
  }

  // Écouter les accusés de lecture
  onMessagesRead(callback: (data: { readBy: string }) => void) {
    if (this.socket) {
      // Supprimer l'ancien écouteur avant d'en ajouter un nouveau
      this.socket.off('messages_read');
      this.socket.on('messages_read', (data) => {
        console.log('✅ [SOCKET] Accusé de lecture reçu:', data);
        callback(data);
      });
    }
  }

  // Retirer l'écouteur messages_read
  offMessagesRead() {
    if (this.socket) {
      this.socket.off('messages_read');
    }
  }

  // Déconnecter
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Récupérer l'instance socket
  getSocket() {
    return this.socket;
  }

  // Vérifier si connecté
  isConnected() {
    return this.socket?.connected ?? false;
  }

  // Mode fallback sans authentification (pour debug) avec détection universelle
  private async initializeFallback() {
    if (this.socket?.connected) {
      return;
    }

    console.log('🔄 Initialisation Socket.IO en mode fallback...');

    // Déconnecter l'ancienne socket
    if (this.socket) {
      this.socket.disconnect();
    }

    try {
      // 🚀 Tenter la détection universelle même en fallback
      console.log('🔍 Détection universelle en mode fallback...');
      const backendConfig = await detectUniversalBackend();

      console.log('🌐 Fallback Socket.IO vers:', backendConfig.socketUrl);

      this.socket = io(backendConfig.socketUrl, {
        transports: ['websocket'],
        forceNew: true,
        timeout: 5000,
        auth: {} // Auth vide pour contourner temporairement l'authentification
      });
    } catch (error) {
      console.error('❌ Fallback détection échouée, URL statique:', error);

      // Dernier recours : URL statique
      this.socket = io(WEBSOCKET_URL, {
        transports: ['websocket'],
        forceNew: true,
        timeout: 5000,
        auth: {} // Auth vide pour contourner temporairement l'authentification
      });
    }

    this.socket.on('connect', () => {
      console.log('✅ Socket.IO connecté en mode fallback:', this.socket?.id);
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Erreur connexion fallback Socket.IO:', error);
    });
  }
}

// Instance singleton
export const socketService = new SocketService();
export default socketService;