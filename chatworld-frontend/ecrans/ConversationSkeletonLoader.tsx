import React from 'react';
import { View } from 'react-native';
import styles from './MessageScreenStyles'; // Un nouveau fichier a été créé pour un composant React simple qui affiche des placeholders (formes grises simulant le contenu) au lieu d'un indicateur de chargement unique

const ConversationSkeletonLoader: React.FC = () => {
  // Simule 5 éléments de conversation en attente de chargement
  const numberOfSkeletons = 5;

  return (
    <View style={styles.conversationList}>
      {Array.from({ length: numberOfSkeletons }).map((_, index) => (
        <View key={index} style={styles.skeletonItem}>
          <View style={styles.skeletonAvatar} />
          <View style={styles.skeletonContent}>
            <View style={styles.skeletonLineLarge} />
            <View style={styles.skeletonLineSmall} />
          </View>
        </View>
      ))}
    </View>
  );
};

export default ConversationSkeletonLoader;