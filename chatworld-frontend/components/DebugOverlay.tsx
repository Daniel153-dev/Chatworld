import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { UniversalNetworkDebug } from './UniversalNetworkDebug';

const { width, height } = Dimensions.get('window');

export const DebugOverlay: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  // Longue pression sur le coin supérieur droit pour activer le debug
  const toggleDebug = () => {
    setIsVisible(!isVisible);
  };

  if (!isVisible) {
    return (
      <TouchableOpacity 
        style={styles.debugTrigger} 
        onLongPress={toggleDebug}
        activeOpacity={0.8}
      >
        <Text style={styles.debugTriggerText}>🔧</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.debugContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>🌐 Debug Réseau Universel</Text>
          <TouchableOpacity onPress={toggleDebug} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
        
        <UniversalNetworkDebug />
        
        <Text style={styles.hint}>
          💡 Ce système remplace les IP fixes et fonctionne sur n'importe quel WiFi comme Supabase !
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  debugTrigger: {
    position: 'absolute',
    top: 50,
    right: 15,
    width: 40,
    height: 40,
    backgroundColor: 'rgba(33, 150, 243, 0.8)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  debugTriggerText: {
    fontSize: 20,
    color: 'white',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debugContainer: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    backgroundColor: '#f5f5f5',
    borderRadius: 15,
    padding: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#2196F3',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  hint: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    padding: 15,
    fontStyle: 'italic',
  },
});