/**
 * Script pour forcer la détection AWS et vider le cache
 * À exécuter depuis l'app mobile pour forcer AWS
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { refreshBackendDetection, detectUniversalBackend } from '../utils/universalBackendDetection';

export const forceAWSMode = async () => {
  console.log('🔄 Forçage du mode AWS...');
  
  try {
    // 1. Vider le cache de détection
    await AsyncStorage.removeItem('CHATWORLD_BACKEND_IP');
    await AsyncStorage.removeItem('CHATWORLD_BACKEND_IP_EXPIRY');
    console.log('✅ Cache vidé');
    
    // 2. Forcer la re-détection
    await refreshBackendDetection();
    console.log('✅ Re-détection effectuée');
    
    // 3. Vérifier la configuration
    const config = await detectUniversalBackend();
    console.log('📌 Configuration détectée:', config);
    
    return config;
    
  } catch (error) {
    console.error('❌ Erreur forçage AWS:', error);
    return null;
  }
};

export const checkCurrentConfig = async () => {
  const config = await detectUniversalBackend();
  
  console.log('🔍 Configuration actuelle:');
  console.log('📌 API URL:', config.apiUrl);
  console.log('📌 Socket URL:', config.socketUrl);
  console.log('📌 IP:', config.ip);
  
  return config;
};