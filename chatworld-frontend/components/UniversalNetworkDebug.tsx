import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import apiClient from '../src/apiClient';
import { refreshBackendDetection, validateCurrentBackend } from '../utils/universalBackendDetection';

export const UniversalNetworkDebug: React.FC = () => {
  const [status, setStatus] = useState<'detecting' | 'connected' | 'disconnected'>('detecting');
  const [currentURL, setCurrentURL] = useState<string>('');
  const [lastTest, setLastTest] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`${timestamp}: ${message}`, ...prev.slice(0, 9)]);
  };

  const testConnection = async () => {
    setStatus('detecting');
    addLog('🔍 Test de connexion...');
    
    try {
      // Tentative de connexion
      const response = await apiClient.get('/auth/test');
      
      // Même si erreur, si on a une réponse, c'est que ça marche
      setStatus('connected');
      setCurrentURL(apiClient.getCurrentBaseURL());
      setLastTest(Date.now());
      addLog(`✅ Connexion OK: ${apiClient.getCurrentBaseURL()}`);
      
    } catch (error: any) {
      if (error.message?.includes('Network Error')) {
        setStatus('disconnected');
        addLog('❌ Network Error - Backend inaccessible');
      } else {
        // Autre erreur = serveur répond mais erreur applicative
        setStatus('connected');
        setCurrentURL(apiClient.getCurrentBaseURL());
        setLastTest(Date.now());
        addLog(`✅ Backend répond (erreur app): ${error.response?.status || 'N/A'}`);
      }
    }
  };

  const forceRefresh = async () => {
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    addLog('🔄 Actualisation forcée...');
    
    try {
      await apiClient.refreshNetwork();
      await testConnection();
      addLog('✅ Actualisation terminée');
      
      Alert.alert(
        '✅ Réseau actualisé',
        `Nouveau backend détecté:\n${apiClient.getCurrentBaseURL()}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      addLog('❌ Erreur actualisation');
      Alert.alert('❌ Erreur', 'Impossible de détecter le backend');
    } finally {
      setIsRefreshing(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  useEffect(() => {
    // Test initial
    testConnection();
    
    // Test périodique toutes les 30 secondes
    const interval = setInterval(testConnection, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'connected': return '#4CAF50';
      case 'disconnected': return '#F44336';
      case 'detecting': return '#FF9800';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected': 
        const ip = currentURL.match(/http:\/\/(.*?):/)?.[1] || 'Unknown';
        return `✅ Connecté (${ip})`;
      case 'disconnected': return '❌ Déconnecté';
      case 'detecting': return '🔍 Détection...';
    }
  };

  const formatTime = (timestamp: number) => {
    if (!timestamp) return 'Jamais';
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🌐 Debug Réseau Universel</Text>
      
      <View style={[styles.statusCard, { backgroundColor: getStatusColor() }]}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
        <Text style={styles.urlText}>URL: {currentURL || 'N/A'}</Text>
        <Text style={styles.timeText}>Dernier test: {formatTime(lastTest)}</Text>
      </View>
      
      <View style={styles.buttonRow}>
        <TouchableOpacity 
          style={[styles.button, styles.testButton]} 
          onPress={testConnection}
        >
          <Text style={styles.buttonText}>🧪 Tester</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.refreshButton, isRefreshing && styles.buttonDisabled]} 
          onPress={forceRefresh}
          disabled={isRefreshing}
        >
          <Text style={styles.buttonText}>
            {isRefreshing ? '🔄 Actualisation...' : '🔄 Actualiser'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.logsContainer}>
        <View style={styles.logsHeader}>
          <Text style={styles.logsTitle}>📋 Logs ({logs.length})</Text>
          <TouchableOpacity onPress={clearLogs} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Vider</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.logsList} showsVerticalScrollIndicator={false}>
          {logs.map((log, index) => (
            <Text key={index} style={styles.logItem}>{log}</Text>
          ))}
          {logs.length === 0 && (
            <Text style={styles.noLogs}>Aucun log pour le moment</Text>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    margin: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#333',
  },
  statusCard: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  statusText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  urlText: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
  },
  timeText: {
    color: 'white',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 3,
    opacity: 0.9,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  testButton: {
    backgroundColor: '#2196F3',
  },
  refreshButton: {
    backgroundColor: '#FF9800',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  logsContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    maxHeight: 200,
  },
  logsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  logsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  clearButton: {
    backgroundColor: '#f44336',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  clearButtonText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  logsList: {
    maxHeight: 140,
  },
  logItem: {
    fontSize: 11,
    color: '#666',
    marginBottom: 3,
    fontFamily: 'monospace',
  },
  noLogs: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
});