import React from 'react';
import { View, StyleSheet, Text, SafeAreaView } from 'react-native';
import { UniversalNetworkDebug } from '../components/UniversalNetworkDebug';

const EcranDebugReseau: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔧 Debug Réseau Universel</Text>
        <Text style={styles.subtitle}>
          Système de détection automatique du backend sur n'importe quel réseau WiFi
        </Text>
      </View>
      
      <UniversalNetworkDebug />
      
      <View style={styles.info}>
        <Text style={styles.infoTitle}>ℹ️ Comment ça marche ?</Text>
        <Text style={styles.infoText}>
          • Détection automatique de l'IP du backend{'\n'}
          • Test de 192.168.x.x, 172.x.x.x, 10.x.x.x{'\n'}
          • Cache de 5 minutes pour les IPs trouvées{'\n'}
          • Auto-réparation en cas d'erreur réseau{'\n'}
          • Fonctionne sur n'importe quel WiFi comme Supabase
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f0f0',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  info: {
    margin: 15,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
});

export default EcranDebugReseau;