/**
 * Détection automatique de l'adresse IP du serveur backend
 * Cette fonction teste plusieurs adresses IP possibles pour trouver le serveur
 */

import { Platform } from 'react-native';
import { createAdaptiveIPList, detectNetworkIP } from './smartNetworkDetection';

interface NetworkConfig {
  apiUrl: string;
  socketUrl: string;
}

/**
 * Teste la connectivité avec une adresse IP donnée
 */
const testConnection = async (ip: string): Promise<boolean> => {
  try {
    // Utiliser AbortController pour le timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`http://${ip}:3001/api/users`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    // Même un 404 ou 401 indique que le serveur répond
    return response.status !== undefined;
  } catch (error) {
    return false;
  }
};

/**
 * Obtient une liste d'IPs potentielles basées sur l'IP actuelle et réseaux courants
 */
const getPotentialIPs = (currentIP?: string): string[] => {
  // IPs prioritaires à tester en premier
  const priorityIPs = [
    'localhost',
    '127.0.0.1',
  ];

  // IPs communes des réseaux - test systématique des plages courantes
  const commonIPs = [
    // Plage 192.168.1.x (très courante)
    ...Array.from({length: 10}, (_, i) => `192.168.1.${i + 1}`), // .1 à .10
    '192.168.1.100', '192.168.1.101', '192.168.1.102', // IPs courantes
    
    // Plage 192.168.0.x
    ...Array.from({length: 10}, (_, i) => `192.168.0.${i + 1}`), // .1 à .10
    '192.168.0.100', '192.168.0.101', '192.168.0.102',
    
    // Plage 172.20.10.x (réseau actuel détecté)
    '172.20.10.1', '172.20.10.2', '172.20.10.3', '172.20.10.4', '172.20.10.5',
    
    // Autres plages 172.x.x.x courantes
    '172.16.0.1', '172.17.0.1', '172.18.0.1', 
    '172.31.0.1', '172.31.255.254',
    
    // Plage 10.x.x.x
    '10.0.0.1', '10.0.0.2', '10.0.0.100', '10.0.0.101',
    '10.1.1.1', '10.0.1.1',
  ];

  // Si on a une IP actuelle, générer son sous-réseau
  if (currentIP && currentIP !== 'localhost' && currentIP !== '127.0.0.1') {
    const parts = currentIP.split('.');
    if (parts.length === 4 && parts.every(part => !isNaN(parseInt(part)))) {
      const subnet = `${parts[0]}.${parts[1]}.${parts[2]}`;
      
      // Ajouter l'IP actuelle en priorité
      priorityIPs.push(currentIP);
      
      // Générer les IPs du sous-réseau (1-20 pour performance)
      for (let i = 1; i <= 20; i++) {
        const ip = `${subnet}.${i}`;
        if (ip !== currentIP && !commonIPs.includes(ip)) {
          commonIPs.unshift(ip); // Ajouter au début pour priorité
        }
      }
    }
  }

  return [...priorityIPs, ...commonIPs];
};

/**
 * Détecte automatiquement l'adresse IP du serveur backend
 */
export const detectServerIP = async (currentIP?: string): Promise<NetworkConfig> => {
  console.log('🔍 Détection automatique de l\'IP du serveur...');
  console.log('📡 IP actuelle Metro/Expo:', currentIP);
  
  const potentialIPs = getPotentialIPs(currentIP);
  console.log(`🎯 ${potentialIPs.length} adresses IP à tester`);
  
  // Tester d'abord les IPs prioritaires (localhost + IP actuelle)
  const priorityCount = currentIP ? 3 : 2;
  const priorityIPs = potentialIPs.slice(0, priorityCount);
  
  console.log('🔝 Test des IPs prioritaires:', priorityIPs);
  for (const ip of priorityIPs) {
    console.log(`🧪 Test prioritaire vers ${ip}...`);
    if (await testConnection(ip)) {
      console.log(`✅ Serveur trouvé sur ${ip}`);
      return {
        apiUrl: `http://${ip}:3001/api`,
        socketUrl: `http://${ip}:3001`,
      };
    }
    console.log(`❌ Échec sur ${ip}`);
  }
  
  // Test systématique des autres IPs par groupes plus petits
  console.log('🔄 Test systématique des autres adresses IP...');
  const remainingIPs = potentialIPs.slice(priorityCount);
  
  // Tester par groupes de 5 pour plus de rapidité
  for (let i = 0; i < remainingIPs.length; i += 5) {
    const batch = remainingIPs.slice(i, i + 5);
    console.log(`🧪 Test du groupe ${Math.floor(i/5) + 1}: ${batch.join(', ')}`);
    
    // Tester chaque IP du groupe
    for (const ip of batch) {
      console.log(`   🔍 Test ${ip}...`);
      if (await testConnection(ip)) {
        console.log(`✅ Serveur trouvé sur ${ip}!`);
        return {
          apiUrl: `http://${ip}:3001/api`,
          socketUrl: `http://${ip}:3001`,
        };
      }
    }
    
    // Petite pause entre les groupes
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  // Dernier recours : tester l'IP exacte détectée par le système
  if (currentIP && !priorityIPs.includes(currentIP)) {
    console.log(`🎯 Test final avec l'IP système: ${currentIP}`);
    if (await testConnection(currentIP)) {
      console.log(`✅ Serveur trouvé sur IP système ${currentIP}!`);
      return {
        apiUrl: `http://${currentIP}:3001/api`,
        socketUrl: `http://${currentIP}:3001`,
      };
    }
  }
  
  // Fallback intelligent
  console.warn('⚠️ Aucun serveur détecté automatiquement');
  console.warn('💡 Utilisation de l\'IP Metro comme fallback:', currentIP || 'localhost');
  
  const fallbackIP = currentIP || 'localhost';
  return {
    apiUrl: `http://${fallbackIP}:3001/api`,
    socketUrl: `http://${fallbackIP}:3001`,
  };
};

/**
 * Configuration réseau mise en cache
 */
let cachedConfig: NetworkConfig | null = null;

/**
 * Obtient la configuration réseau (avec cache)
 */
export const getNetworkConfig = async (forceRefresh = false, currentIP?: string): Promise<NetworkConfig> => {
  if (!forceRefresh && cachedConfig) {
    return cachedConfig;
  }
  
  try {
    // Utiliser l'IP fournie ou détecter automatiquement
    let detectedIP = currentIP;
    
    if (!detectedIP) {
      if (Platform.OS === 'android' || Platform.OS === 'ios') {
        // Sur mobile, utiliser l'IP courante du réseau Metro/Expo
        // Metro nous indique qu'il tourne sur 172.20.10.3, donc le serveur aussi
        detectedIP = '172.20.10.3';
      } else if (typeof window !== 'undefined' && window.location) {
        // En mode web
        detectedIP = window.location.hostname;
      }
    }
    
    console.log('🎯 IP utilisée pour la détection:', detectedIP);
    const config = await detectServerIP(detectedIP);
    cachedConfig = config;
    
    return config;
  } catch (error) {
    console.error('❌ Erreur lors de la détection réseau:', error);
    
    // Fallback intelligent avec l'IP courante connue
    const fallbackIP = currentIP || '172.20.10.3'; // IP courante du réseau
    const fallbackConfig = {
      apiUrl: `http://${fallbackIP}:3001/api`,
      socketUrl: `http://${fallbackIP}:3001`,
    };
    
    console.log('🆘 Utilisation du fallback:', fallbackConfig);
    cachedConfig = fallbackConfig;
    return fallbackConfig;
  }
};

/**
 * Force la reconfiguration du réseau
 */
export const refreshNetworkConfig = async (): Promise<NetworkConfig> => {
  cachedConfig = null;
  return getNetworkConfig(true);
};