// Test du système de notifications hybride
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { sendLocalWelcomeNotification } from '../services/notificationService';

export const testNotificationSystem = async () => {
  console.log('🧪 Test du système de notifications hybride');
  
  // Informations sur l'environnement
  const isExpoGo = Constants.executionEnvironment === 'storeClient';
  const platform = Platform.OS;
  
  console.log('🔍 Environnement détecté:', {
    isExpoGo,
    platform,
    executionEnvironment: Constants.executionEnvironment
  });
  
  // Test des notifications locales
  try {
    console.log('📱 Test de notification locale...');
    const result = await sendLocalWelcomeNotification('Testeur');
    
    if (result) {
      console.log('✅ Notification locale envoyée avec succès !');
      console.log('📲 Vous devriez recevoir une notification dans 2 secondes');
    } else {
      console.log('❌ Échec de l\'envoi de la notification locale');
    }
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
};

export default testNotificationSystem;