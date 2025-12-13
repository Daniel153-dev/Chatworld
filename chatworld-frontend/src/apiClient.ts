import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';
import { detectUniversalBackend, refreshBackendDetection, validateCurrentBackend, type BackendConfig } from '../utils/universalBackendDetection';

interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

class ApiClient {
  /**
   * Récupère les profils des utilisateurs en ligne
   */
  async getOnlineUsers(userIds: string[]): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.post('/utilisateurs/online', { userIds });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la récupération des utilisateurs en ligne' };
    }
  }
  // Statistiques universelles via /stats/user/:userId
  async getUserStatistics(userId: string, period: string = '30d'): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.get(`/stats/user/${userId}?period=${period}`);
      return { data: response.data?.data || response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors du chargement des statistiques utilisateur' };
    }
  }
  /**
   * Méthode POST générique pour les appels simples (ex: demandes de collaboration)
   */
  /**
   * Récupère la répartition démographique des visiteurs du profil (sexe, pays, âge)
   */
  async getProfileViewsDemographics(userId: string): Promise<{ sexe: any[]; pays: any[]; age: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/profile-views-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics profile views:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des commentaires vidéos (sexe, pays)
   */
  async getVideoCommentsDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/video-comments-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics commentaires vidéos:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des commentaires photos (sexe, pays)
   */
  async getPhotoCommentsDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/photo-comments-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics commentaires photos:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des vues stories (sexe, pays)
   */
  async getStoryViewsDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/story-views-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics vues stories:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des votes (sexe, pays)
   */
  async getVotesDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/votes-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics votes:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des vues vidéos (sexe, pays)
   */
  async getVideoViewsDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/video-views-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics vues vidéos:', e);
      return null;
    }
  }

  /**
   * Récupère la répartition démographique des followers (sexe, pays)
   */
  async getFollowersDemographics(userId: string): Promise<{ sexe: any[]; pays: any[] } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/followers-demographics`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération demographics followers:', e);
      return null;
    }
  }

  /**
   * Récupère les statistiques temporelles des vues stories (par heure/jour)
   */
  async getStoryViewsTimeline(userId: string, period: '24h' | '7d' | '30d' = '24h'): Promise<{ timeline: any[]; demographics: { sexe: any[]; pays: any[] } } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/story-views-timeline?period=${period}`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération timeline vues stories:', e);
      return null;
    }
  }
  /**
   * Enregistre une visite de profil (appel POST /profile-views)
   */
  async trackProfileView(viewedProfileId: string): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.post('/profile-views', { viewedProfileId });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || "Erreur lors de l'enregistrement de la visite de profil" };
    }
  }

  /**
   * Récupère le top 30 des utilisateurs les plus votés du mois
   */
  async getTop30Users(): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.get('/votes/top30');
      return { data: response.data?.data || response.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || "Erreur lors de la récupération du Top 30" };
    }
  }

  /**
   * Récupère le nombre de visites du profil pour aujourd'hui, cette semaine et ce mois
   */
  async getProfileViewsBreakdown(userId: string): Promise<{ today: number; week: number; month: number } | null> {
    await this.validateAndRepairConnection();
    try {
      const res = await this.api.get(`/stats/user/${userId}/profile-views-breakdown`);
      return res.data?.data || null;
    } catch (e) {
      console.error('Erreur récupération breakdown profile views:', e);
      return null;
    }
  }
// ...le reste de la classe ApiClient...
  private api: AxiosInstance;
  private socket: Socket | null = null;
  private token: string | null = null;
  private backendConfig: BackendConfig | null = null;
  private isDetecting: boolean = false;
  private tokenLoaded: boolean = false;
  private tokenLoadPromise: Promise<void> | null = null;

  constructor() {
    // Importer l'URL depuis la configuration centralisée
    const { API_BASE_URL } = require('../config/apiConfig');

    console.log('🌐 API Client - Initialisation avec configuration centralisée');
    console.log('📌 Base URL:', API_BASE_URL);

    // Vérifier si la détection automatique est désactivée (mode tunnel)
    const disableAutoDetection = process.env.EXPO_PUBLIC_DISABLE_AUTO_DETECTION === 'true';
    const mode = process.env.EXPO_PUBLIC_MODE;

    if (disableAutoDetection || mode === 'tunnel') {
      console.log('🌍 Mode tunnel détecté - Détection automatique désactivée');
      console.log('⚡ Utilisation directe du .env pour performance optimale');
    }

    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 120000, // 120 secondes pour serveur AWS plus lent
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
    // Charger le token de manière asynchrone mais garder la promesse
    this.tokenLoadPromise = this.loadToken();

    // Lancer la détection automatique universelle SEULEMENT si pas désactivée
    if (!disableAutoDetection && mode !== 'tunnel') {
      console.log('🔍 Mode détection automatique activé');
      this.initializeUniversalBackend();
    } else {
      console.log('✅ Mode fixe activé - Connexion directe sans détection');
    }
  }

  /**
   * Initialise la détection universelle du backend (comme Supabase)
   */
  private async initializeUniversalBackend() {
    if (this.isDetecting) return;
    
    this.isDetecting = true;
    try {
      console.log('🌐 Initialisation backend universel (mode Supabase)...');
      
      const config = await detectUniversalBackend();
      await this.applyBackendConfig(config);
      
    } catch (error) {
      console.error('❌ Erreur détection universelle:', error);
      // Continuer avec localhost en fallback
    } finally {
      this.isDetecting = false;
    }
  }

  /**
   * Applique la configuration backend détectée
   */
  private async applyBackendConfig(config: BackendConfig) {
    this.backendConfig = config;
    
    // Mettre à jour l'instance axios
    this.api.defaults.baseURL = config.apiUrl;
    
    // Reconnecter le socket si nécessaire
    if (this.socket && this.socket.connected) {
      this.socket.disconnect();
      this.connectSocket();
    }
    
    console.log('✅ Configuration backend appliquée:', {
      api: config.apiUrl,
      socket: config.socketUrl,
      ip: config.ip
    });
  }

  /**
   * Force la redétection (après changement de WiFi)
   */
  public async refreshNetwork(): Promise<void> {
    try {
      console.log('🔄 Actualisation universelle du backend...');
      const config = await refreshBackendDetection();
      await this.applyBackendConfig(config);
    } catch (error) {
      console.error('❌ Erreur lors de l\'actualisation:', error);
      throw error;
    }
  }

  /**
   * Obtient l'URL de base actuelle
   */
  public getCurrentBaseURL(): string {
    return this.backendConfig?.apiUrl || this.api.defaults.baseURL || '';
  }

  /**
   * Obtient l'URL du socket actuelle
   */
  public getCurrentSocketURL(): string {
    const { WEBSOCKET_URL } = require('../config/apiConfig');
    return this.backendConfig?.socketUrl || WEBSOCKET_URL;
  }

  /**
   * Vérifie et auto-répare la connexion si nécessaire
   */
  private async validateAndRepairConnection(): Promise<boolean> {
    // Si mode tunnel/fixe activé, pas de détection automatique
    const disableAutoDetection = process.env.EXPO_PUBLIC_DISABLE_AUTO_DETECTION === 'true';
    const mode = process.env.EXPO_PUBLIC_MODE;

    if (disableAutoDetection || mode === 'tunnel') {
      console.log('🌍 Mode tunnel actif - Validation automatique désactivée');
      return true; // Toujours valide en mode tunnel
    }

    if (!this.backendConfig) {
      await this.initializeUniversalBackend();
      return !!this.backendConfig;
    }
    
    const isValid = await validateCurrentBackend(this.backendConfig);
    if (!isValid) {
      console.log('🔧 Connexion perdue, auto-réparation...');
      await this.refreshNetwork();
      return !!this.backendConfig;
    }
    
    return true;
  }

  /**
   * Essaie rapidement les IPs les plus courantes en cas d'erreur
   */
  private async tryFallbackIPs(_originalError: any): Promise<boolean> {
    const fallbackIPs = [
      '192.168.1.100',
      '192.168.0.100',
      '10.0.0.100',
      '172.20.10.2',
      '172.20.10.4',
      'localhost',
      '127.0.0.1'
    ];

    console.log('🔄 Essai des IPs de fallback...');

    for (const ip of fallbackIPs) {
      try {
        const testURL = `http://${ip}:3001/api`;
        console.log(`🧪 Test: ${testURL}`);

        // Test rapide avec timeout court
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const testResponse = await fetch(`${testURL}/auth/me`, {
          method: 'GET',
          signal: controller.signal,
          headers: { 'Accept': 'application/json' }
        });

        clearTimeout(timeoutId);

        if (testResponse.status !== undefined) {
          console.log(`✅ IP fonctionnelle trouvée: ${ip}`);
          // Mettre à jour la baseURL de l'instance axios
          this.api.defaults.baseURL = testURL;
          return true;
        }
      } catch (error) {
        console.log(`❌ IP ${ip} non accessible`);
        continue;
      }
    }

    console.log('❌ Aucune IP de fallback trouvée');
    return false;
  }

  private setupInterceptors() {
    // Request interceptor pour ajouter le token
    this.api.interceptors.request.use(
      async (config) => {
        // Attendre que le token soit chargé si ce n'est pas encore fait
        if (this.tokenLoadPromise && !this.tokenLoaded) {
          await this.tokenLoadPromise;
        }

        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
          console.log('🔑 Token ajouté à la requête:', config.url);
        } else {
          console.log('⚠️  Pas de token disponible pour la requête:', config.url);
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor pour gérer les erreurs ET auto-réparation
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Token expiré, déconnecter l'utilisateur
          await this.logout();
        } 
        // Auto-réparation en cas d'erreur réseau (comme Supabase)
        else if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error') || error.code === 'ECONNREFUSED') {
          // Vérifier si le mode tunnel est activé
          const disableAutoDetection = process.env.EXPO_PUBLIC_DISABLE_AUTO_DETECTION === 'true';
          const mode = process.env.EXPO_PUBLIC_MODE;

          if (disableAutoDetection || mode === 'tunnel') {
            console.log('🌍 Network Error en mode tunnel - Pas d\'auto-réparation');
            console.log('� Vérifiez que le backend est accessible sur:', this.api.defaults.baseURL);
          } else {
            console.log('�🔧 Network Error détecté, tentative d\'auto-réparation...');

            try {
              const repaired = await this.tryFallbackIPs(error);
              if (repaired && error.config) {
                console.log('✅ Connexion réparée, retry de la requête...');
                // Retry la requête avec la nouvelle configuration
                return this.api.request(error.config);
              }
            } catch (repairError) {
              console.error('❌ Auto-réparation échouée:', repairError);
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private async loadToken() {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        this.token = token;
        console.log('✅ Token chargé depuis AsyncStorage');
      } else {
        console.log('ℹ️ Aucun token trouvé dans AsyncStorage');
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement du token:', error);
    } finally {
      this.tokenLoaded = true;
    }
  }

  private async saveToken(token: string) {
    try {
      await AsyncStorage.setItem('auth_token', token);
      this.token = token;
      this.tokenLoaded = true; // Marquer le token comme chargé
      console.log('✅ saveToken: Token sauvegardé dans AsyncStorage');
    } catch (error) {
      console.error('❌ Erreur lors de la sauvegarde du token:', error);
    }
  }

  private async removeToken() {
    try {
      await AsyncStorage.removeItem('auth_token');
      this.token = null;
    } catch (error) {
      console.error('Erreur lors de la suppression du token:', error);
    }
  }

  // Méthodes d'authentification
  async register(email: string, password: string, username: string, nom?: string, prenom?: string, phone?: string, pays?: string, sexe?: string, date_de_naissance?: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/auth/register', {
        nom,
        prenom,
        email,
        mot_de_passe: password,
        numero_de_telephone: phone,
        username,
        pays,
        sexe: sexe?.toLowerCase() || 'homme',
        date_de_naissance
      });

      // Vérifier à la fois token et access_token pour compatibilité
      const token = response.data.data?.token || response.data.data?.access_token;
      if (token) {
        await this.saveToken(token);
        this.connectSocket();
      }

      return { data: response.data };
    } catch (error: any) {
      console.error('Register API error:', error.response?.data || error.message);
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de l\'inscription' };
    }
  }

  async login(email: string, password: string): Promise<ApiResponse> {
    try {
      console.log('🚀 ApiClient.login - Envoi requête avec:', { identifier: email, hasPassword: !!password });
      
      const response = await this.api.post('/auth/login', {
        identifier: email,
        mot_de_passe: password,
      });

      console.log('✅ ApiClient.login - Réponse reçue:', JSON.stringify(response.data, null, 2));

      // Vérifier à la fois token et access_token pour compatibilité
      const token = response.data.token || response.data.access_token;
      console.log('🎫 ApiClient.login - Token trouvé:', token ? 'Oui' : 'Non');
      
      if (token) {
        await this.saveToken(token);
        this.connectSocket();
        console.log('💾 ApiClient.login - Token sauvegardé et socket connecté');
      }

      return { data: response.data };
    } catch (error: any) {
      console.error('❌ ApiClient.login - Erreur:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.error || error.response?.data?.message || 'Erreur lors de la connexion' };
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.token) {
        await this.api.post('/auth/logout');
      }
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    } finally {
      await this.removeToken();
      this.disconnectSocket();
    }
  }

  async verifyToken(): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/auth/me');
      if (response.data && response.data.data && response.data.data.user) {
        return { data: { valid: true, user: response.data.data.user } };
      } else {
        return { data: { valid: false } };
      }
    } catch (error: any) {
      return { data: { valid: false }, error: error.response?.data?.message || error.response?.data?.error || 'Token invalide' };
    }
  }

  // Méthodes SMS/OTP
  async sendSMSVerification(phoneNumber: string, userData: any): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/auth/send-sms-verification', {
        phoneNumber,
        ...userData
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'envoi du SMS' };
    }
  }

  async verifySMSCode(phoneNumber: string, code: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/auth/verify-sms-code', {
        phoneNumber,
        code
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Code de vérification invalide' };
    }
  }

  async completeRegistration(phoneNumber: string, code: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/auth/complete-registration', {
        phoneNumber,
        code
      });

      // Vérifier à la fois token et access_token pour compatibilité
      const token = response.data.token || response.data.access_token;
      if (token) {
        await this.saveToken(token);
        this.connectSocket();
      }

      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la finalisation de l\'inscription' };
    }
  }

  // Méthodes utilisateur
  async getUserProfile(): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/auth/me');
      return { data: response.data.data.user };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de l\'obtention du profil' };
    }
  }

  async updateUserProfile(data: any): Promise<ApiResponse> {
    try {
      const response = await this.api.put('/users/profile', data);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la mise à jour du profil' };
    }
  }

  async getUserById(userId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/users/${userId}`);
      return { data: response.data.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Utilisateur non trouvé' };
    }
  }

  async searchUsers(query: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/search', {
        params: { query, type: 'users', limit, offset },
      });
      // Certains backends renvoient { data: { users: [...] } }
      if (response.data?.data?.users) {
        return { data: response.data.data.users };
      }
      // Fallback si la structure est différente
      return { data: response.data.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la recherche' };
    }
  }

  // Méthodes vidéos

  /**
   * Transforme les données vidéo brutes du backend pour créer les objets auteur et coAuteur structurés
   * @private
   */
  private transformVideoData(video: any): any {
    const transformed: any = {
      ...video,
      auteur: {
        id: video.utilisateur_id,
        prenom: video.prenom || '',
        nom: video.nom || '',
        username: video.username || null,
        photo: video.user_photo || video.photo || null,
        badge_verified: video.badge_verified || false
      }
    };

    // Si un co-auteur existe, créer l'objet coAuteur structuré
    if (video.co_author_id && (video.co_author_nom || video.co_author_prenom)) {
      transformed.coAuteur = {
        id: video.co_author_id,
        prenom: video.co_author_prenom || '',
        nom: video.co_author_nom || '',
        username: video.co_author_username || null,
        photo: video.co_author_photo || null,
        badge_verified: video.co_author_badge_verified || false
      };
    }

    return transformed;
  }

  async getVideosFeed(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/videos/feed', {
        params: { limit, offset },
      });

      // Transformer les données vidéo si elles existent
      const rawData = response.data?.data || response.data || [];
      const transformedData = Array.isArray(rawData)
        ? rawData.map((video: any) => this.transformVideoData(video))
        : rawData;

      return {
        data: response.data?.data
          ? { ...response.data, data: transformedData }
          : transformedData
      };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention du feed vidéos' };
    }
  }

  async getVideosFromFollowing(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/videos/following', {
        params: { limit, offset },
      });

      // Transformer les données vidéo si elles existent
      const rawData = response.data?.videos || response.data?.data || response.data || [];
      const transformedData = Array.isArray(rawData)
        ? rawData.map((video: any) => this.transformVideoData(video))
        : rawData;

      return {
        data: response.data?.videos
          ? { ...response.data, videos: transformedData }
          : (response.data?.data
            ? { ...response.data, data: transformedData }
            : transformedData)
      };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des vidéos des abonnements' };
    }
  }

  async getAllVideos(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/videos/all', {
        params: { limit, offset },
      });

      // Transformer les données vidéo si elles existent
      const rawData = response.data?.data || response.data || [];
      const transformedData = Array.isArray(rawData)
        ? rawData.map((video: any) => this.transformVideoData(video))
        : rawData;

      return {
        data: response.data?.data
          ? { ...response.data, data: transformedData }
          : transformedData
      };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention de toutes les vidéos' };
    }
  }

  async createVideo(data: any): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/videos', data);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la création de la vidéo' };
    }
  }

  async getUserVideos(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/videos/user/${userId}`, {
        params: { limit, offset },
      });
      console.log('🔍 getUserVideos raw response:', response.data);

      // L'API retourne {success: true, data: [...]} donc on prend response.data.data
      const rawVideos = response.data?.data || [];

      // Transformer les données avec la fonction helper
      const transformedVideos = rawVideos.map((video: any) => this.transformVideoData(video));

      console.log('🔄 Vidéos transformées:', transformedVideos.length);
      return { data: transformedVideos };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des vidéos' };
    }
  }

  async deleteVideo(videoId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.delete(`/videos/${videoId}`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la suppression de la vidéo' };
    }
  }

  async deleteVideosWithoutThumbnails(userId: string): Promise<ApiResponse> {
    try {
      // D'abord, récupérer toutes les vidéos de l'utilisateur
      const videosResponse = await this.getUserVideos(userId);
      
      if (videosResponse.error) {
        return videosResponse;
      }

      const videos = videosResponse.data || [];
      
      // Identifier les vidéos sans miniatures valides
      const videosWithoutThumbnails = videos.filter((video: any) => 
        !video.thumbnail_url || 
        video.thumbnail_url === null || 
        video.thumbnail_url === '' || 
        video.thumbnail_url.trim() === ''
      );

      console.log(`🗑️ Trouvé ${videosWithoutThumbnails.length} vidéos sans miniatures à supprimer`);

      // Supprimer chaque vidéo sans miniature
      let deletedCount = 0;
      let errors = [];

      for (const video of videosWithoutThumbnails) {
        try {
          const deleteResult = await this.deleteVideo(video.id);
          if (!deleteResult.error) {
            deletedCount++;
            console.log(`✅ Vidéo ${video.id} supprimée (pas de miniature)`);
          } else {
            errors.push(`Erreur suppression vidéo ${video.id}: ${deleteResult.error}`);
          }
        } catch (error) {
          errors.push(`Erreur suppression vidéo ${video.id}: ${error}`);
        }
      }

      return { 
        data: { 
          deletedCount, 
          totalFound: videosWithoutThumbnails.length,
          errors: errors.length > 0 ? errors : null 
        } 
      };

    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la suppression des vidéos sans miniatures' };
    }
  }

  async recordVideoView(videoId: string, viewDuration?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/videos/${videoId}/view`, { view_duration: viewDuration });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'enregistrement de la vue' };
    }
  }

  // Méthodes photos
  async getPhotosFeed(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/photos/feed', {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention du feed photos' };
    }
  }

  async getPhotosFromFollowing(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/photos/following', {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des photos des abonnements' };
    }
  }

  async getAllPhotos(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/photos/all', {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention de toutes les photos' };
    }
  }

  async createPhoto(data: any): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/photos', data);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la création de la photo' };
    }
  }

  async getUserPhotos(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/photos/user/${userId}`, {
        params: { limit, offset },
      });
      console.log('🔍 getUserPhotos raw response:', response.data);
      // L'API retourne {success: true, data: [...]} donc on prend response.data.data
      return { data: response.data?.data || [] };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des photos' };
    }
  }

  async deletePhoto(photoId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.delete(`/photos/${photoId}`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la suppression de la photo' };
    }
  }

  async ratePhoto(photoId: string, rating: number): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/photos/${photoId}/rate`, { rating });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la notation de la photo' };
    }
  }

  async getUserPhotoRating(photoId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/photos/${photoId}/rating`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la récupération de la note' };
    }
  }

  async recordPhotoView(photoId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/photos/${photoId}/view`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'enregistrement de la vue' };
    }
  }

  // Nouvelle méthode de recherche globale
  async searchAll(query: string): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/search/all', {
        params: { query },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la recherche globale' };
    }
  }

  // Méthodes likes
  async togglePostLike(postId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/likes/post/${postId}`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors du like' };
    }
  }

  // Méthodes follows
  async followUser(userId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/follows/${userId}`);
      return { data: response.data };
    } catch (error: any) {
      const message = error.response?.data?.message || error.response?.data?.error || 'Erreur lors du suivi';
      return { error: message };
    }
  }

  async unfollowUser(userId: string): Promise<ApiResponse> {
    try {
      // Utilise la même route POST car elle gère follow/unfollow automatiquement
      const response = await this.api.post(`/follows/${userId}`);
      return { data: response.data };
    } catch (error: any) {
      const message = error.response?.data?.message || error.response?.data?.error || 'Erreur lors de l\'arrêt du suivi';
      return { error: message };
    }
  }

  async checkIfFollowing(userId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/follows/check/${userId}`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la vérification' };
    }
  }

  async getUserFollowers(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      await this.validateAndRepairConnection();
      console.log('🔍 API: Récupération followers pour userId:', userId);
      const response = await this.api.get(`/follows/${userId}/followers`, {
        params: { limit, offset },
      });
      console.log('✅ API: Followers récupérés avec succès');
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ API: Erreur getUserFollowers:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
        url: `/follows/${userId}/followers`
      });
      return { error: error.response?.data?.message || error.response?.data?.error || `Erreur lors de l'obtention des abonnés (${error.response?.status || 'inconnue'})` };
    }
  }

  async getUserFollowing(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/follows/${userId}/following`, {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des abonnements' };
    }
  }

  async getSuggestedUsers(limit: number = 5): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/users/suggested', {
        params: { limit },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des suggestions' };
    }
  }

  async getMutualFollowers(userId: string, limit?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/follows/${userId}/mutual`, {
        params: { limit },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des abonnés mutuels' };
    }
  }

  async getFollowersFeed(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/follows/feed', {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention du feed des abonnements' };
    }
  }

  async getFollowSuggestions(limit?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/follows/suggestions', {
        params: { limit },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des suggestions' };
    }
  }

  // Méthodes stories
  async getStoriesFeed(): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/stories/feed');
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des stories' };
    }
  }

  async createStory(data: any): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/stories', data);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la création de la story' };
    }
  }

  async markStoryAsViewed(storyId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post(`/stories/${storyId}/view`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors du marquage de la story' };
    }
  }

  // Méthodes pour la gestion de la visibilité des stories
  async saveStoryVisibilitySettings(mode: string, hiddenUsers: string[], allowedUsers: string[]): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.post('/stories/visibility-settings', {
        mode,
        hidden_users: hiddenUsers,
        allowed_users: allowedUsers,
      });
      console.log('✅ Paramètres de visibilité sauvegardés:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ Erreur sauvegarde paramètres visibilité:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la sauvegarde des paramètres de visibilité' };
    }
  }

  async getStoryVisibilitySettings(): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.get('/stories/visibility-settings');
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ Erreur récupération paramètres visibilité:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la récupération des paramètres de visibilité' };
    }
  }

  // Méthodes commentaires
  async getVideoComments(videoId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      console.log('📡 [API] Fetching video comments for:', videoId);
      const response = await this.api.get(`/videos/${videoId}/comments`, {
        params: { limit, offset },
      });
      console.log('✅ [API] Video comments fetched successfully:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ [API] Error fetching video comments:', error);
      console.error('❌ [API] Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      // Si erreur 500, essayer une approche alternative pour éviter le crash
      if (error.response?.status === 500) {
        console.log('🔄 [API] Erreur 500 détectée, retour de liste vide comme fallback');
        return { 
          data: { 
            success: true, 
            data: [], 
            pagination: { 
              current_page: 1, 
              total_pages: 0, 
              total_items: 0, 
              items_per_page: limit || 20 
            } 
          } 
        };
      }
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Erreur lors de l\'obtention des commentaires';
      
      return { error: errorMessage };
    }
  }

  async getPhotoComments(photoId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      console.log('📡 [API] Fetching photo comments for:', photoId);
      const response = await this.api.get(`/photos/${photoId}/comments`, {
        params: { limit, offset },
      });
      console.log('✅ [API] Photo comments fetched successfully:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ [API] Error fetching photo comments:', error);
      console.error('❌ [API] Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      // Si erreur 500, essayer une approche alternative pour éviter le crash
      if (error.response?.status === 500) {
        console.log('🔄 [API] Erreur 500 détectée, retour de liste vide comme fallback');
        return { 
          data: { 
            success: true, 
            data: [], 
            pagination: { 
              current_page: 1, 
              total_pages: 0, 
              total_items: 0, 
              items_per_page: limit || 20 
            } 
          } 
        };
      }
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Erreur lors de l\'obtention des commentaires';
      
      return { error: errorMessage };
    }
  }

  async createVideoComment(videoId: string, content: string, parentId?: string): Promise<ApiResponse> {
    try {
      const payload: any = { contenu: content };
      if (parentId) {
        payload.parent_id = parentId;
      }
      
      console.log('📝 [API] Creating video comment:', { videoId, payload });
      const response = await this.api.post(`/videos/${videoId}/comments`, payload);
      console.log('✅ [API] Video comment created:', response.data);
      
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ [API] Error creating video comment:', error);
      console.error('❌ [API] Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Erreur lors de la création du commentaire';
      
      return { error: errorMessage };
    }
  }

  async createPhotoComment(photoId: string, content: string, parentId?: string): Promise<ApiResponse> {
    try {
      const payload: any = { contenu: content };
      if (parentId) {
        payload.parent_id = parentId;
      }
      
      console.log('📝 [API] Creating photo comment:', { photoId, payload });
      const response = await this.api.post(`/photos/${photoId}/comments`, payload);
      console.log('✅ [API] Photo comment created:', response.data);
      
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ [API] Error creating photo comment:', error);
      console.error('❌ [API] Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          error.message || 
                          'Erreur lors de la création du commentaire';
      
      return { error: errorMessage };
    }
  }

  async updateComment(commentId: string, content: string): Promise<ApiResponse> {
    try {
      const response = await this.api.put(`/commentaires/${commentId}`, { contenu: content });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la mise à jour du commentaire' };
    }
  }

  async deleteComment(commentId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.delete(`/commentaires/${commentId}`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la suppression du commentaire' };
    }
  }

  async getUserComments(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/commentaires/user/${userId}`, {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des commentaires utilisateur' };
    }
  }

  // Méthodes notifications
  async getNotifications(limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/notifications', {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des notifications' };
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse> {
    try {
      const response = await this.api.put(`/notifications/${notificationId}/read`);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors du marquage de la notification' };
    }
  }

  async registerPushToken(token: string, platform?: string): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/push-tokens', { token, platform });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'enregistrement du token' };
    }
  }

  // Méthodes messages
  async getConversations(): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/messages/conversations');
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des conversations' };
    }
  }

  async getMessages(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/messages/conversation/${userId}`, {
        params: { limit, offset },
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des messages' };
    }
  }

  async sendMessage(receiverId: string, content: string, messageType: string = 'text'): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/messages/send', {
        receiver_id: receiverId,
        content,
        message_type: messageType,
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'envoi du message' };
    }
  }

  // Méthodes média
  async uploadFile(file: any, folder: string = 'general'): Promise<ApiResponse> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const response = await this.api.post('/media/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 900000, // 15 minutes pour l'upload de fichiers
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'upload' };
    }
  }

  // WebSocket methods
  connectSocket() {
    if (!this.token) return;

    // Utiliser l'URL détectée universellement
    const socketURL = this.getCurrentSocketURL();
    
    console.log('🔌 Connexion WebSocket vers:', socketURL);
    this.socket = io(socketURL, {
      auth: {
        token: this.token,
      },
    });

    this.socket.on('connect', () => {
      console.log('Connecté au WebSocket');
    });

    this.socket.on('disconnect', () => {
      console.log('Déconnecté du WebSocket');
    });
  }

  disconnectSocket() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onSocketEvent(event: string, callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  offSocketEvent(event: string, callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  emitSocketEvent(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  isConnected(): boolean {
    return !!this.token;
  }

  // Méthodes HTTP publiques pour usage général
  async get(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.api.get(url, config);
  }

  async post(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.api.post(url, data, config);
  }

  async put(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.api.put(url, data, config);
  }

  async delete(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.api.delete(url, config);
  }

  async loadAuthToken(): Promise<string | null> {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      return token;
    } catch (error) {
      console.error('Erreur lors du chargement du token:', error);
      return null;
    }
  }

  setAuthToken(token: string | null): void {
    this.token = token;
    this.tokenLoaded = true; // Marquer le token comme chargé
    if (token) {
      console.log('✅ setAuthToken: Token défini et sauvegardé');
      AsyncStorage.setItem('auth_token', token);
    } else {
      console.log('ℹ️  setAuthToken: Token supprimé');
      AsyncStorage.removeItem('auth_token');
    }
  }

  // Méthodes d'upload de médias
  async uploadVideo(formData: FormData): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/videos', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 900000, // 15 minutes pour les vidéos
      });
      return { data: response.data };
    } catch (error: any) {
      console.error('Erreur upload vidéo:', error);
      return {
        error: error.response?.data?.message || error.message || 'Erreur lors de l\'upload de la vidéo'
      };
    }
  }

  async uploadPhotos(formData: FormData): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/photos', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 900000, // 15 minutes pour les photos (multiple fichiers)
      });
      return { data: response.data };
    } catch (error: any) {
      console.error('Erreur upload photos:', error);
      return {
        error: error.response?.data?.message || error.message || 'Erreur lors de l\'upload des photos'
      };
    }
  }

  // Alias pour les méthodes de commentaires (compatibilité)
  async addVideoComment(videoId: string, content: string, parentId?: string): Promise<ApiResponse> {
    return this.createVideoComment(videoId, content, parentId);
  }

  async addPhotoComment(photoId: string, content: string, parentId?: string): Promise<ApiResponse> {
    return this.createPhotoComment(photoId, content, parentId);
  }

  // Méthode pour créer des notifications
  async createNotification(notificationData: {
    utilisateur_id: string;
    type: string;
    contenu: string;
    data?: any;
  }): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/notifications', notificationData);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de la création de la notification' };
    }
  }

  // Méthodes produits pour MettreProduitEnAvant
  async checkProductDuplicate(nom: string, user_id: string, prix: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get('/products/check-duplicate', {
        params: { nom, user_id, prix }
      });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la vérification des doublons' };
    }
  }

  async createProductWithWasabi(productData: any): Promise<ApiResponse> {
    try {
      const response = await this.api.post('/products/wasabi', productData);
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la création du produit' };
    }
  }

  async getUserProducts(userId: string, limit?: number, offset?: number): Promise<ApiResponse> {
    try {
      const response = await this.api.get(`/products/user/${userId}`, {
        params: { limit, offset },
      });
      console.log('🔍 getUserProducts raw response:', response.data);
      // L'API retourne {success: true, data: [...], total: X} donc on retourne tout
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data?.error || 'Erreur lors de l\'obtention des produits' };
    }
  }

  // Méthode pour envoyer une demande de collaboration photo
  async sendPhotoCollaborationRequest(photoId: string, requestedCoAuthorId: string): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      console.log('📤 sendPhotoCollaborationRequest - Envoi:', {
        photo_id: photoId,
        requested_co_author_id: requestedCoAuthorId,
        photoId_type: typeof photoId,
        photoId_valid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(photoId)
      });

      const response = await this.api.post('/collaborations/photo-collaboration-requests', {
        photo_id: photoId,
        requested_co_author_id: requestedCoAuthorId,
      });
      console.log('✅ sendPhotoCollaborationRequest raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ sendPhotoCollaborationRequest error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de l\'envoi de la demande de collaboration' };
    }
  }

  // Méthodes de collaboration photo
  async getPhotoCollaborationRequests(status: string = 'pending', limit?: number, page?: number): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.get('/collaborations/photo-collaboration-requests', {
        params: { status, limit, page },
      });
      console.log('🤝 getPhotoCollaborationRequests raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ getPhotoCollaborationRequests error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la récupération des demandes de collaboration' };
    }
  }

  async respondToPhotoCollaborationRequest(requestId: string, action: 'accept' | 'reject'): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.put(`/collaborations/photo-collaboration-requests/${requestId}`, {
        action
      });
      console.log('🤝 respondToPhotoCollaborationRequest raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ respondToPhotoCollaborationRequest error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || `Erreur lors de la réponse à la demande de collaboration` };
    }
  }

  // Méthodes de collaboration vidéo
  async getVideoCollaborationRequests(status: string = 'pending', limit?: number, page?: number): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.get('/collaborations/video-collaboration-requests', {
        params: { status, limit, page },
      });
      console.log('🎥 getVideoCollaborationRequests raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ getVideoCollaborationRequests error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors de la récupération des demandes de collaboration vidéo' };
    }
  }

  async respondToVideoCollaborationRequest(requestId: string, action: 'accept' | 'reject'): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.put(`/collaborations/video-collaboration-requests/${requestId}`, {
        action
      });
      console.log('🎥 respondToVideoCollaborationRequest raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ respondToVideoCollaborationRequest error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || `Erreur lors de la réponse à la demande de collaboration vidéo` };
    }
  }

  // Méthode de signalement de photo
  async reportPhoto(photoId: string, reason: string, description?: string): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.post(`/reports/photo/${photoId}`, {
        reason,
        description
      });
      console.log('🚨 reportPhoto raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ reportPhoto error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors du signalement de la photo' };
    }
  }

  // Méthode de signalement de vidéo
  async reportVideo(videoId: string, reason: string, description?: string): Promise<ApiResponse> {
    await this.validateAndRepairConnection();
    try {
      const response = await this.api.post(`/reports/video/${videoId}`, {
        reason,
        description
      });
      console.log('🚨 reportVideo raw response:', response.data);
      return { data: response.data };
    } catch (error: any) {
      console.error('❌ reportVideo error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      return { error: error.response?.data?.message || error.response?.data?.error || 'Erreur lors du signalement de la vidéo' };
    }
  }
}

export const apiClient = new ApiClient();
export default apiClient;