/**
 * Système de détection automatique d'IP en TEMPS RÉEL
 * Solution universelle pour se connecter sur N'IMPORTE QUEL WiFi
 * Inspiré du fonctionnement de Supabase
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEY = 'CHATWORLD_BACKEND_IP';
const CACHE_EXPIRY_KEY = 'CHATWORLD_BACKEND_IP_EXPIRY';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export interface BackendConfig {
  apiUrl: string;
  socketUrl: string;
  ip: string;
  lastTested: number;
}

/**
 * Génère une liste d'IPs UNIVERSELLE qui couvre TOUTES les plages réseau possibles
 */
const generateSmartIPList = (): string[] => {
  const ips: string[] = [];

  // IP réseau actuelle en priorité
  ips.push('172.20.10.3');

  // Localhost en fallback
  ips.push('localhost', '127.0.0.1');

  // === SCAN COMPLET DES PLAGES RÉSEAU COURANTES ===

  // 192.168.x.x - Réseaux domestiques et entreprise
  for (let subnet = 0; subnet <= 255; subnet++) {
    for (let host = 1; host <= 254; host++) {
      // Priorité aux IPs courantes
      if (subnet <= 10 || (subnet >= 100 && subnet <= 200)) {
        ips.push(`192.168.${subnet}.${host}`);
      }
    }
  }

  // 172.16.x.x à 172.31.x.x - Réseaux privés classe B
  for (let subnet = 16; subnet <= 31; subnet++) {
    for (let subsub = 0; subsub <= 255; subsub++) {
      for (let host = 1; host <= 254; host++) {
        // Limiter pour éviter trop d'IPs, focus sur les courantes
        if (subsub <= 50 && host <= 50) {
          ips.push(`172.${subnet}.${subsub}.${host}`);
        }
      }
    }
  }

  // 10.x.x.x - Réseaux privés classe A (entreprises)
  for (let subnet = 0; subnet <= 255; subnet++) {
    for (let subsub = 0; subsub <= 255; subsub++) {
      for (let host = 1; host <= 254; host++) {
        // Limiter pour performance, focus sur les courantes
        if (subnet <= 10 && subsub <= 10 && host <= 50) {
          ips.push(`10.${subnet}.${subsub}.${host}`);
        }
      }
    }
  }

  // Hotspots mobiles spécifiques (iPhone, Android)
  const mobilePrefixes = ['172.20.10', '192.168.43', '192.168.137', '10.0.2'];
  mobilePrefixes.forEach(prefix => {
    for (let i = 1; i <= 254; i++) {
      ips.push(`${prefix}.${i}`);
    }
  });

  console.log(`🌐 Générée ${ips.length} IPs pour scan universel`);
  return ips;
};

/**
 * Teste une IP spécifique avec timeout rapide
 */
const testSingleIP = async (ip: string): Promise<boolean> => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout
    
    const response = await fetch(`http://${ip}:3001/api/auth/me`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      }
    });
    
    clearTimeout(timeoutId);
    
    // Si on a une réponse (même 404), le serveur existe
    return response.status !== undefined;
  } catch (error) {
    return false;
  }
};

/**
 * Détection INTELLIGENTE et ULTRA-RAPIDE avec priorités
 */
const detectBackendIP = async (): Promise<string | null> => {
  console.log('🚀 Détection universelle du backend en cours...');

  // PHASE 1: Test des IPs prioritaires (cache + courantes)
  const priorityIPs = [
    '172.20.10.3', // IP actuelle prioritaire
    '172.20.10.3', // Double vérification pour cette IP
    'localhost', '127.0.0.1',
    '192.168.1.1', '192.168.0.1', '10.0.0.1'
  ];

  console.log('⚡ Phase 1: Test des IPs prioritaires...');
  for (const ip of priorityIPs) {
    if (await testSingleIP(ip)) {
      console.log(`✅ Backend trouvé rapidement: ${ip}`);
      return ip;
    }
  }

  // PHASE 2: Scan intelligent par plages avec tests parallèles massifs
  console.log('🔍 Phase 2: Scan universel intelligent...');

  const smartRanges = [
    // Hotspots mobiles (priorité max)
    { base: '172.20.10', start: 1, end: 254 },
    { base: '192.168.43', start: 1, end: 254 },

    // Réseaux domestiques courants
    { base: '192.168.1', start: 1, end: 254 },
    { base: '192.168.0', start: 1, end: 254 },

    // Entreprises
    { base: '10.0.0', start: 1, end: 254 },
    { base: '172.16.0', start: 1, end: 254 },
  ];

  // Test massivement parallèle par plages
  for (const range of smartRanges) {
    console.log(`🔄 Scan plage ${range.base}.x...`);

    // Créer toutes les IPs de la plage
    const rangeIPs = [];
    for (let i = range.start; i <= range.end; i++) {
      rangeIPs.push(`${range.base}.${i}`);
    }

    // Test par groupes de 20 en parallèle (très rapide)
    for (let i = 0; i < rangeIPs.length; i += 20) {
      const batch = rangeIPs.slice(i, i + 20);

      const promises = batch.map(async (ip) => {
        try {
          const success = await testSingleIP(ip);
          return success ? ip : null;
        } catch {
          return null;
        }
      });

      try {
        const results = await Promise.all(promises);
        const foundIP = results.find(ip => ip !== null);

        if (foundIP) {
          console.log(`✅ Backend trouvé sur ${foundIP}!`);
          return foundIP;
        }
      } catch (error) {
        console.log(`⚠️ Erreur dans le groupe: ${error}`);
      }
    
      // Petite pause entre groupes
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  console.log('❌ Aucun backend détecté automatiquement');
  return null;
};

/**
 * Cache intelligent avec expiration
 */
const getCachedIP = async (): Promise<string | null> => {
  try {
    const [cachedIP, expiryStr] = await Promise.all([
      AsyncStorage.getItem(CACHE_KEY),
      AsyncStorage.getItem(CACHE_EXPIRY_KEY)
    ]);
    
    if (!cachedIP || !expiryStr) return null;
    
    const expiry = parseInt(expiryStr);
    if (Date.now() > expiry) {
      // Cache expiré
      await Promise.all([
        AsyncStorage.removeItem(CACHE_KEY),
        AsyncStorage.removeItem(CACHE_EXPIRY_KEY)
      ]);
      return null;
    }
    
    console.log(`💾 IP en cache: ${cachedIP}`);
    
    // Vérifier que l'IP en cache fonctionne encore
    const isValid = await testSingleIP(cachedIP);
    if (isValid) {
      console.log(`✅ Cache valide: ${cachedIP}`);
      return cachedIP;
    } else {
      console.log(`❌ Cache invalide, nouvelle détection nécessaire`);
      await Promise.all([
        AsyncStorage.removeItem(CACHE_KEY),
        AsyncStorage.removeItem(CACHE_EXPIRY_KEY)
      ]);
      return null;
    }
  } catch (error) {
    console.error('Erreur cache:', error);
    return null;
  }
};

/**
 * Sauvegarde l'IP trouvée en cache
 */
const cacheIP = async (ip: string): Promise<void> => {
  try {
    const expiry = Date.now() + CACHE_DURATION;
    await Promise.all([
      AsyncStorage.setItem(CACHE_KEY, ip),
      AsyncStorage.setItem(CACHE_EXPIRY_KEY, expiry.toString())
    ]);
    console.log(`💾 IP mise en cache: ${ip}`);
  } catch (error) {
    console.error('Erreur sauvegarde cache:', error);
  }
};

/**
 * FONCTION PRINCIPALE : Détecte automatiquement le backend
 * Équivalent à l'URL fixe de Supabase mais pour un backend local
 *
 * ⚠️ PRIORITÉ: Variables d'environnement > Détection automatique
 */
export const detectUniversalBackend = async (): Promise<BackendConfig> => {
  console.log('🌐 DÉTECTION UNIVERSELLE DU BACKEND (comme Supabase)');

  // ✅ PRIORITÉ 1: Vérifier les variables d'environnement
  const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
  const ENV_SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL;

  if (ENV_API_URL && ENV_SOCKET_URL) {
    // Variables d'environnement définies → Les utiliser sans détection
    console.log('✅ Variables d\'environnement détectées - Mode PRODUCTION ou CONFIGURATION FIXE');
    console.log('📌 API URL:', ENV_API_URL);
    console.log('📌 Socket URL:', ENV_SOCKET_URL);

    // Extraire l'IP/host de l'URL pour le champ ip
    const urlMatch = ENV_API_URL.match(/https?:\/\/([^:/]+)/);
    const host = urlMatch ? urlMatch[1] : 'unknown';

    const config: BackendConfig = {
      apiUrl: ENV_API_URL,
      socketUrl: ENV_SOCKET_URL,
      ip: host,
      lastTested: Date.now()
    };

    console.log('✅ Configuration depuis .env:', config);
    return config;
  }

  // ✅ PRIORITÉ 2: Pas de variables d'environnement → Détection automatique
  console.log('🔍 Pas de variables d\'environnement → Détection automatique activée');

  // 1. Essayer le cache d'abord
  let foundIP = await getCachedIP();

  // 2. Si pas de cache ou cache invalide, détecter
  if (!foundIP) {
    foundIP = await detectBackendIP();

    if (foundIP) {
      await cacheIP(foundIP);
    } else {
      // Fallback vers IP réseau connue si rien trouvé
      console.warn('⚠️ Utilisation de l\'IP réseau 172.20.10.3 en fallback');
      foundIP = '172.20.10.3';
    }
  }

  const config: BackendConfig = {
    apiUrl: `http://${foundIP}:3001/api`,
    socketUrl: `http://${foundIP}:3001`,
    ip: foundIP,
    lastTested: Date.now()
  };

  console.log('✅ Configuration backend universelle:', config);
  return config;
};

/**
 * Force une nouvelle détection (après changement de WiFi)
 */
export const refreshBackendDetection = async (): Promise<BackendConfig> => {
  console.log('🔄 Actualisation forcée de la détection...');
  
  // Vider le cache
  await Promise.all([
    AsyncStorage.removeItem(CACHE_KEY),
    AsyncStorage.removeItem(CACHE_EXPIRY_KEY)
  ]);
  
  // Nouvelle détection
  return detectUniversalBackend();
};

/**
 * Teste si le backend actuel fonctionne encore
 */
export const validateCurrentBackend = async (config: BackendConfig): Promise<boolean> => {
  const isValid = await testSingleIP(config.ip);
  if (!isValid) {
    console.log(`❌ Backend ${config.ip} ne répond plus`);
    // Vider le cache si invalide
    await Promise.all([
      AsyncStorage.removeItem(CACHE_KEY),
      AsyncStorage.removeItem(CACHE_EXPIRY_KEY)
    ]);
  }
  return isValid;
};