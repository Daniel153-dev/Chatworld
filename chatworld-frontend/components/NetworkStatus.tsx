import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import apiClient from '../src/apiClient';

interface NetworkStatusProps {
  onNetworkChange?: (status: 'connected' | 'disconnected' | 'detecting') => void;
}

export const NetworkStatus: React.FC<NetworkStatusProps> = ({ onNetworkChange }) => {
  const [networkStatus, setNetworkStatus] = useState<'connected' | 'disconnected' | 'detecting'>('detecting');
  const [currentIP, setCurrentIP] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const testConnection = async () => {
    setNetworkStatus('detecting');
    onNetworkChange?.('detecting');
    
    try {
      // Tenter une requête simple pour tester la connexion
      const response = await apiClient.get('/users');
      
      // Même si c'est une erreur d'auth, cela signifie que le serveur répond
      setNetworkStatus('connected');
      onNetworkChange?.('connected');
      
      // Extraire l'IP de l'URL de base de l'API
      const baseURL = apiClient.getCurrentBaseURL();
      const ipMatch = baseURL.match(/http:\/\/(.*?):/);
      if (ipMatch) {
        setCurrentIP(ipMatch[1]);
      } else {
        setCurrentIP('Auto-détecté');
      }
      
    } catch (error: any) {
      // Si c'est une erreur réseau (pas d'auth), marquer comme déconnecté
      if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
        setNetworkStatus('disconnected');
        onNetworkChange?.('disconnected');
        setCurrentIP('');
      } else {
        // Autres erreurs = serveur répond mais erreur applicative
        setNetworkStatus('connected');
        onNetworkChange?.('connected');
      }
    }
  };

  const refreshNetwork = async () => {
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    Alert.alert(
      '🔄 Actualisation réseau',
      'Redétection de l\'adresse IP du serveur...',
      [{ text: 'OK' }]
    );
    
    try {
      await apiClient.refreshNetwork();
      await testConnection();
      
      Alert.alert(
        '✅ Réseau actualisé',
        'La configuration réseau a été mise à jour avec succès !',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert(
        '❌ Erreur réseau',
        'Impossible de détecter le serveur. Vérifiez que le backend est démarré.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // Test initial de connexion
    testConnection();
    
    // Test périodique (toutes les 30 secondes)
    const interval = setInterval(testConnection, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    switch (networkStatus) {
      case 'connected': return '#4CAF50';
      case 'disconnected': return '#F44336';
      case 'detecting': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const getStatusText = () => {
    switch (networkStatus) {
      case 'connected': return `✅ Connecté ${currentIP ? `(${currentIP})` : ''}`;
      case 'disconnected': return '❌ Déconnecté';
      case 'detecting': return '🔍 Détection...';
      default: return '❓ Inconnu';
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
      
      <TouchableOpacity 
        style={[styles.refreshButton, isRefreshing && styles.refreshButtonDisabled]}
        onPress={refreshNetwork}
        disabled={isRefreshing}
      >
        <Text style={styles.refreshButtonText}>
          {isRefreshing ? '🔄 Actualisation...' : '🔄 Actualiser réseau'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
    marginVertical: 5,
  },
  statusIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flex: 1,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  refreshButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginLeft: 10,
  },
  refreshButtonDisabled: {
    backgroundColor: '#9E9E9E',
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
  },
});