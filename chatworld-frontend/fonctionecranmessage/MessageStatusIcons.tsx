import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { MessageStatusIconsProps } from './messageTypes';

const MessageStatusIcons: React.FC<MessageStatusIconsProps> = ({ status, isMyMessage }) => {
  if (!isMyMessage) {
    return null;
  }

  // DEBUG: Log pour voir le statut reçu
  console.log('🔍 MessageStatusIcons - statut reçu:', status, 'isMyMessage:', isMyMessage);

  const renderStatusIcon = () => {
    switch (status) {
      case 'sending':
        return <ActivityIndicator size="small" color="#999" />;

      case 'sent':
        // Une seule coche grise (message livré mais pas lu)
        return (
          <Ionicons name="checkmark" size={16} color="#999" />
        );

      case 'read':
        // Deux coches violettes (message lu)
        return (
          <View style={styles.doubleCheckContainer}>
            <Ionicons name="checkmark" size={16} color="#bb33ff" />
            <Ionicons name="checkmark" size={16} color="#bb33ff" style={styles.secondCheck} />
          </View>
        );

      case 'failed':
        return <Ionicons name="alert-circle" size={16} color="#ff4444" />;

      default:
        return <Ionicons name="checkmark" size={16} color="#999" />;
    }
  };

  return (
    <View style={styles.statusIconContainer}>
      {renderStatusIcon()}
    </View>
  );
};

const styles = StyleSheet.create({
  statusIconContainer: {
    marginLeft: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doubleCheckContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondCheck: {
    marginLeft: -8, // Superpose légèrement la deuxième coche
  },
});

export default MessageStatusIcons;