// Configuration de l'API pour Chatworld - Support local et production
// =============================================================================
// ⚠️ IMPORTANT: Utilise les variables d'environnement du .env
// =============================================================================

// Lire les variables d'environnement
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
const ENV_SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL;

// =============================================================================
// 🚀 URLs de PRODUCTION (AWS EC2) - Fallback si .env non disponible
// =============================================================================
const PRODUCTION_API_URL = 'http://51.21.127.231:3001/api';
const PRODUCTION_WS_URL = 'ws://51.21.127.231:3001';

// =============================================================================
// 🛠️ URLs de DÉVELOPPEMENT LOCAL - Fallback si .env non disponible
// =============================================================================
const LOCAL_API_URLS = [
  'http://172.20.10.3:3001/api',  // IP réseau actuelle
  'http://192.168.1.100:3001/api',
  'http://10.0.0.100:3001/api',
  'http://localhost:3001/api',
  'http://127.0.0.1:3001/api'
];

const LOCAL_WS_URLS = [
  'ws://172.20.10.3:3001',
  'ws://192.168.1.100:3001',
  'ws://10.0.0.100:3001',
  'ws://localhost:3001',
  'ws://127.0.0.1:3001'
];

// Fonction pour détecter la meilleure URL locale
const detectBestLocalUrl = (): string => {
  // En attendant une détection automatique, utilise la première URL
  return LOCAL_API_URLS[0];
};

// =============================================================================
// ✅ PRIORITÉ: Variables d'environnement > Flag __DEV__
// =============================================================================
// Si EXPO_PUBLIC_API_URL existe dans .env, on l'utilise TOUJOURS
// Sinon, on bascule selon __DEV__
export const API_BASE_URL = ENV_API_URL
  ? ENV_API_URL
  : (!__DEV__ ? PRODUCTION_API_URL : detectBestLocalUrl());

export const WEBSOCKET_URL = ENV_SOCKET_URL
  ? ENV_SOCKET_URL
  : (!__DEV__ ? PRODUCTION_WS_URL : LOCAL_WS_URLS[0]);

// URLs de fallback - uniquement pour le développement local
export const FALLBACK_URLS = ENV_API_URL ? [] : LOCAL_API_URLS;

// Configuration des endpoints
export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
    VERIFY_PHONE: '/auth/verify-phone',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    CHANGE_PASSWORD: '/auth/change-password',
  },

  // Users
  USERS: {
    PROFILE: (userId: string) => `/users/${userId}`,
    UPDATE_PROFILE: '/users/profile',
    UPLOAD_AVATAR: '/users/avatar',
    SEARCH: (query: string) => `/users/search/${query}`,
    SUGGESTIONS: '/users/suggestions',
    BLOCK: (userId: string) => `/users/${userId}/block`,
    BLOCKED: '/users/blocked',
    STATS: (userId: string) => `/users/${userId}/stats`,
  },

  // Photos
  PHOTOS: {
    UPLOAD: '/photos',
    FEED: '/photos/feed',
    USER_PHOTOS: (userId: string) => `/photos/user/${userId}`,
    SINGLE: (photoId: string) => `/photos/${photoId}`,
    RATE: (photoId: string) => `/photos/${photoId}/rate`,
    COMMENTS: (photoId: string) => `/photos/${photoId}/comments`,
    REPORT: (photoId: string) => `/photos/${photoId}/report`,
  },

  // Videos
  VIDEOS: {
    UPLOAD: '/videos',
    FEED: '/videos/feed',
    USER_VIDEOS: (userId: string) => `/videos/user/${userId}`,
    SINGLE: (videoId: string) => `/videos/${videoId}`,
    COMMENTS: (videoId: string) => `/videos/${videoId}/comments`,
    SHARE: (videoId: string) => `/videos/${videoId}/share`,
    REPORT: (videoId: string) => `/videos/${videoId}/report`,
  },

  // Stories
  STORIES: {
    UPLOAD: '/stories',
    FEED: '/stories/feed',
    USER_STORIES: (userId: string) => `/stories/user/${userId}`,
    SINGLE: (storyId: string) => `/stories/${storyId}`,
    VIEW: (storyId: string) => `/stories/${storyId}/view`,
    VIEWERS: (storyId: string) => `/stories/${storyId}/viewers`,
    POPULAR: '/stories/popular',
  },

  // Messages
  MESSAGES: {
    SEND: '/messages',
    SEND_VIDEO: '/messages/video',
    REPLY: '/messages/reply',
    CONVERSATIONS: '/messages/conversations',
    CONVERSATION: (userId: string) => `/messages/conversation/${userId}`,
    MARK_READ: (userId: string) => `/messages/read/${userId}`,
    SEARCH: '/messages/search',
    UNREAD_COUNT: '/messages/unread-count',
  },

  // Notifications
  NOTIFICATIONS: {
    LIST: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    MARK_READ: (notificationId: string) => `/notifications/${notificationId}/read`,
    MARK_ALL_READ: '/notifications/read-all',
    DELETE: (notificationId: string) => `/notifications/${notificationId}`,
    SETTINGS: '/notifications/settings',
  },

  // Follows
  FOLLOWS: {
    TOGGLE: (userId: string) => `/follows/${userId}`,
    FOLLOWERS: (userId: string) => `/follows/${userId}/followers`,
    FOLLOWING: (userId: string) => `/follows/${userId}/following`,
    STATUS: (userId: string) => `/follows/${userId}/status`,
    MUTUAL: (userId: string) => `/follows/${userId}/mutual`,
    SUGGESTIONS: '/follows/suggestions',
  },

  // Products
  PRODUCTS: {
    CREATE: '/products',
    LIST: '/products',
    SINGLE: (productId: string) => `/products/${productId}`,
    UPDATE: (productId: string) => `/products/${productId}`,
    DELETE: (productId: string) => `/products/${productId}`,
    INTEREST: (productId: string) => `/products/${productId}/interest`,
    INTERESTED_USERS: (productId: string) => `/products/${productId}/interested`,
    CATEGORIES: '/products/categories',
    USER_PRODUCTS: (userId: string) => `/products/user/${userId}`,
  },

  // Collaborations
  COLLABORATIONS: {
    CREATE: '/collaborations',
    LIST: '/collaborations',
    SINGLE: (collabId: string) => `/collaborations/${collabId}`,
    UPDATE: (collabId: string) => `/collaborations/${collabId}`,
    DELETE: (collabId: string) => `/collaborations/${collabId}`,
    INTEREST: (collabId: string) => `/collaborations/${collabId}/interest`,
    INTERESTED_USERS: (collabId: string) => `/collaborations/${collabId}/interested`,
    USER_COLLABS: (userId: string) => `/collaborations/user/${userId}`,
    MY_INTERESTS: '/collaborations/my-interests',
  },

  // Votes
  VOTES: {
    VOTE: (userId: string) => `/votes/${userId}`,
    TOP30: '/votes/top30',
    TOP_BY_MONTH: (year: string, month: string) => `/votes/top/${year}/${month}`,
    STATUS: '/votes/status',
    USER_VOTERS: (userId: string) => `/votes/user/${userId}/voters`,
    STATS: '/votes/stats',
    MONTHS: '/votes/months',
  },

  // Search
  SEARCH: {
    ALL: '/search/all',  // Recherche globale pour utilisateurs, vidéos et photos
    GLOBAL: '/search',
    SUGGESTIONS: '/search/suggestions',
    TRENDING: '/search/trending',
    LOCATION: '/search/location',
    HISTORY: '/search/history',
  },

  // Stats
  STATS: {
    USER: (userId: string) => `/stats/user/${userId}`,
    PLATFORM: '/stats/platform',
    CONTENT: (type: string, contentId: string) => `/stats/content/${type}/${contentId}`,
    ANALYTICS: '/stats/analytics',
    COLLABORATIONS: '/stats/collaborations',
    INFLUENCERS: '/stats/influencers',
  },

  // Business
  BUSINESS: {
    UPGRADE_PRO: '/business/upgrade-pro',
    ANALYTICS: '/business/analytics',
    INFLUENCERS: '/business/influencers',
    INSIGHTS: '/business/insights',
    CATEGORIES: '/business/categories',
    DIRECTORY: '/business/directory',
  },

  // Verification
  VERIFICATION: {
    REQUEST: '/verification/request',
    MY_STATUS: '/verification/my-status',
    REQUESTS: '/verification/requests',
    SINGLE_REQUEST: (requestId: string) => `/verification/requests/${requestId}`,
    STATS: '/verification/stats',
  },

  // Reports
  REPORTS: {
    USER: (userId: string) => `/reports/user/${userId}`,
    LIST: '/reports',
    UPDATE: (type: string, reportId: string) => `/reports/${type}/${reportId}`,
    STATS: '/reports/stats',
    BULK_UPDATE: '/reports/bulk',
    MY_REPORTS: '/reports/my-reports',
  },
};

// Configuration des headers par défaut
export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
};

// Types d'erreurs API
export enum API_ERROR_TYPES {
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

// Configuration de timeout
export const API_TIMEOUT = 30000; // 30 secondes

// Configuration WebSocket
export const WEBSOCKET_CONFIG = {
  timeout: 5000,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
};

// Events WebSocket
export const WEBSOCKET_EVENTS = {
  // Connection
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  ERROR: 'error',

  // Messages
  SEND_MESSAGE: 'send_message',
  NEW_MESSAGE: 'new_message',
  MESSAGE_SENT: 'message_sent',
  MESSAGE_ERROR: 'message_error',
  MESSAGES_READ: 'messages_read',

  // Typing
  TYPING_START: 'typing_start',
  TYPING_STOP: 'typing_stop',
  USER_TYPING: 'user_typing',
  USER_STOPPED_TYPING: 'user_stopped_typing',

  // Stories
  VIEW_STORY: 'view_story',
  STORY_VIEWED: 'story_viewed',

  // Notifications
  NEW_NOTIFICATION: 'new_notification',
  MARK_NOTIFICATION_READ: 'mark_notification_read',

  // Presence
  UPDATE_PRESENCE: 'update_presence',
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
};

// Helper pour construire l'URL complète
export const buildApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

// Helper pour construire l'URL WebSocket
export const buildWebSocketUrl = (): string => {
  return WEBSOCKET_URL;
};

export default {
  API_BASE_URL,
  WEBSOCKET_URL,
  FALLBACK_URLS,
  API_ENDPOINTS,
  DEFAULT_HEADERS,
  API_ERROR_TYPES,
  API_TIMEOUT,
  WEBSOCKET_CONFIG,
  WEBSOCKET_EVENTS,
  buildApiUrl,
  buildWebSocketUrl,
};