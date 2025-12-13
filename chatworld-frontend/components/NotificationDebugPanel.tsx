import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NotificationUtils } from '../utils/NotificationUtils';

interface NotificationDebugPanelProps {
  visible: boolean;
  onClose: () => void;
}

export const NotificationDebugPanel: React.FC<NotificationDebugPanelProps> = ({
  visible,
  onClose,
}) => {
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [capabilities, setCapabilities] = useState<any>(null);

  const loadDebugInfo = () => {
    const info = NotificationUtils.getEnvironmentInfo();
    const caps = NotificationUtils.getCapabilities();
    setDebugInfo(info);
    setCapabilities(caps);
  };

  React.useEffect(() => {
    if (visible) {
      loadDebugInfo();
    }
  }, [visible]);

  const renderInfoItem = (label: string, value: any) => (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>{label}:</Text>
      <Text style={styles.infoValue}>
        {typeof value === 'boolean' ? (value ? '✅' : '❌') : String(value)}
      </Text>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Debug Notifications</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#007AFF" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏗️ Environnement</Text>
            {debugInfo && (
              <>
                {renderInfoItem('Type', debugInfo.environment)}
                {renderInfoItem('Execution Environment', debugInfo.executionEnvironment)}
                {renderInfoItem('App Ownership', debugInfo.appOwnership)}
                {renderInfoItem('Has EAS Project ID', debugInfo.hasEASProjectId)}
                {renderInfoItem('Platform', debugInfo.platform)}
              </>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚡ Capacités</Text>
            {capabilities && (
              <>
                {renderInfoItem('Push Notifications', capabilities.pushNotifications)}
                {renderInfoItem('Local Notifications', capabilities.localNotifications)}
                {renderInfoItem('Real Time Updates', capabilities.realTimeUpdates)}
                {renderInfoItem('Background Notifications', capabilities.backgroundNotifications)}
              </>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📋 Guide d'utilisation</Text>

            <View style={styles.guideItem}>
              <Text style={styles.guideTitle}>🟢 Expo Go</Text>
              <Text style={styles.guideText}>
                • Notifications dans l'app uniquement{'\n'}
                • Base de données complète{'\n'}
                • Interface complète{'\n'}
                • Pas de notifications push natives
              </Text>
            </View>

            <View style={styles.guideItem}>
              <Text style={styles.guideTitle}>🚀 Development Build</Text>
              <Text style={styles.guideText}>
                • Toutes les fonctionnalités{'\n'}
                • Notifications push natives{'\n'}
                • Notifications même app fermée{'\n'}
                • Tokens Firebase/Expo
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={loadDebugInfo}
          >
            <Ionicons name="refresh" size={20} color="#FFFFFF" />
            <Text style={styles.refreshText}>Actualiser</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  infoLabel: {
    fontSize: 15,
    color: '#3C3C43',
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#007AFF',
    textAlign: 'right',
  },
  guideItem: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
  },
  guideTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 6,
  },
  guideText: {
    fontSize: 14,
    color: '#3C3C43',
    lineHeight: 20,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginTop: 20,
    marginBottom: 40,
  },
  refreshText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});