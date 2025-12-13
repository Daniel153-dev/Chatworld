// TestNotificationButton.tsx - Composant pour tester les notifications
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { sendLocalWelcomeNotification, sendRichWelcomeNotification } from '../services/notificationService';
import testNotificationSystem from '../utils/testNotifications';

interface Props {
  userName?: string;
}

const TestNotificationButton: React.FC<Props> = ({ userName = 'Testeur' }) => {
  
  const handleTestNotification = async () => {
    try {
      console.log('🧪 Test manuel des notifications');
      
      // Tester les notifications locales
      const result = await sendLocalWelcomeNotification(userName);
      
      if (result) {
        // Envoyer aussi la notification enrichie
        setTimeout(() => {
          sendRichWelcomeNotification(userName);
        }, 3000);
        
        Alert.alert(
          '✅ Test Réussi', 
          'Notifications programmées ! Vous devriez en recevoir 2 : une dans 2s et une enrichie dans 5s.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          '❌ Test Échoué', 
          'Impossible d\'envoyer la notification locale.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Erreur test notification:', error);
      Alert.alert(
        '❌ Erreur', 
        `Erreur lors du test: ${error}`,
        [{ text: 'OK' }]
      );
    }
  };
  
  const handleSystemTest = async () => {
    await testNotificationSystem();
    Alert.alert(
      '🧪 Test Système', 
      'Test du système lancé ! Consultez la console pour les détails.',
      [{ text: 'OK' }]
    );
  };

  return (
    <>
      <TouchableOpacity style={styles.button} onPress={handleTestNotification}>
        <Text style={styles.buttonText}>🧪 Tester Notifications ChatWorld</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.button} onPress={handleSystemTest}>
        <Text style={styles.buttonText}>🔍 Analyser Système</Text>
      </TouchableOpacity>
      
      <Text style={styles.infoText}>
        💡 Dans Expo Go, l'icône système reste Expo Go (normal).
        Pour voir l'icône ChatWorld, créez un Development Build.
      </Text>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    margin: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoText: {
    color: '#666666',
    fontSize: 12,
    textAlign: 'center',
    margin: 8,
    fontStyle: 'italic',
  },
});

export default TestNotificationButton;