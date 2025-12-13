/**
 * Détection intelligente de l'IP réseau basée sur Metro/Expo et les patterns courants
 */

import { Platform } from 'react-native';

/**
 * Détecte l'IP du réseau en analysant l'environnement Metro/Expo
 */
export const detectNetworkIP = (): string | null => {
  try {
    // 1. En mode web, utiliser l'hostname du navigateur
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;
      console.log('🌐 IP Web détectée:', hostname);
      return hostname !== 'localhost' ? hostname : null;
    }

    // 2. Pour React Native, essayer de détecter via les constantes Expo
    // @ts-ignore - Expo peut exposer des constantes globales
    if (typeof global !== 'undefined' && global.__expo) {
      // @ts-ignore
      const manifest = global.__expo.manifest || global.__expo.manifestURL;
      if (manifest && typeof manifest === 'string') {
        const ipMatch = manifest.match(/http:\/\/([\d.]+):/);
        if (ipMatch) {
          console.log('📱 IP Expo manifest détectée:', ipMatch[1]);
          return ipMatch[1];
        }
      }
    }

    // 3. Analyser les URLs de dev server communes
    // En développement, Metro/Expo utilisent souvent des patterns prévisibles
    
    // Metro bundler utilise généralement l'IP locale
    // On peut essayer de détecter via les variables d'environnement
    
    return null;
  } catch (error) {
    console.log('ℹ️ Détection IP échouée:', error);
    return null;
  }
};

/**
 * Génère une liste intelligente d'IPs à tester basée sur l'environnement
 */
export const getSmartIPList = (): string[] => {
  const detectedIP = detectNetworkIP();
  
  // IPs de base à toujours tester
  const baseIPs = ['localhost', '127.0.0.1'];
  
  // IPs courantes par pattern de réseau
  const commonNetworks = [
    // Pattern 192.168.1.x (très courant)
    '192.168.1.1', '192.168.1.2', '192.168.1.100', '192.168.1.101',
    
    // Pattern 192.168.0.x
    '192.168.0.1', '192.168.0.2', '192.168.0.100', '192.168.0.101',
    
    // Pattern 10.0.x.x
    '10.0.0.1', '10.0.0.2', '10.0.1.1',
    
    // Pattern 172.x.x.x (entreprise/hotspot mobile)
    '172.20.10.1', '172.20.10.2', '172.20.10.3', '172.20.10.4',
    '172.16.0.1', '172.17.0.1', '172.18.0.1',
  ];
  
  // Si on a détecté une IP, la mettre en priorité et générer son sous-réseau
  if (detectedIP && detectedIP !== 'localhost' && detectedIP !== '127.0.0.1') {
    const parts = detectedIP.split('.');
    if (parts.length === 4 && parts.every(p => !isNaN(parseInt(p)))) {
      // Ajouter l'IP détectée en priorité
      baseIPs.push(detectedIP);
      
      // Générer le sous-réseau de l'IP détectée
      const subnet = `${parts[0]}.${parts[1]}.${parts[2]}`;
      const subnetIPs = [];
      
      // Générer les 10 premières IPs du sous-réseau
      for (let i = 1; i <= 10; i++) {
        const ip = `${subnet}.${i}`;
        if (ip !== detectedIP && !commonNetworks.includes(ip)) {
          subnetIPs.push(ip);
        }
      }
      
      // Ajouter les IPs du sous-réseau après l'IP détectée
      return [...baseIPs, ...subnetIPs, ...commonNetworks];
    }
  }
  
  return [...baseIPs, ...commonNetworks];
};

/**
 * Crée une liste d'IPs adaptative selon le contexte réseau
 */
export const createAdaptiveIPList = (): string[] => {
  const smartList = getSmartIPList();
  
  console.log('🧠 Liste intelligente d\'IPs générée:', {
    total: smartList.length,
    priority: smartList.slice(0, 5),
    detected: detectNetworkIP()
  });
  
  return smartList;
};