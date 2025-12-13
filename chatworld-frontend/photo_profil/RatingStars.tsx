import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface RatingStarsProps {
  photoId: string;
  currentRating: number; // Note moyenne actuelle (ex: 3.5)
  ratingCount: number; // Nombre total de votes
  userRating?: number; // Note de l'utilisateur actuel (si déjà voté)
  onRate: (photoId: string, rating: number) => Promise<void>;
  disabled?: boolean; // Pour désactiver si c'est la photo de l'utilisateur
}

const RatingStars: React.FC<RatingStarsProps> = ({
  photoId,
  currentRating,
  ratingCount,
  userRating,
  onRate,
  disabled = false,
}) => {
  const [isRating, setIsRating] = useState(false);

  const handleRating = async (rating: number) => {
    if (disabled || isRating) return;

    setIsRating(true);
    try {
      await onRate(photoId, rating);
    } catch (error) {
      console.error('Erreur lors de la notation:', error);
    } finally {
      setIsRating(false);
    }
  };

  const renderStar = (index: number) => {
    const starNumber = index + 1;
    const isUserRated = userRating !== undefined;

    // Si l'utilisateur a déjà noté, on affiche sa note
    // Sinon on affiche la moyenne
    const ratingToShow = isUserRated ? userRating : currentRating;

    let iconName = 'star-border';
    let color = '#666';

    if (ratingToShow >= starNumber) {
      iconName = 'star';
      color = isUserRated ? '#4CAF50' : '#FFD700'; // Vert si c'est la note de l'utilisateur, doré pour la moyenne
    } else if (ratingToShow > starNumber - 1) {
      iconName = 'star-half';
      color = isUserRated ? '#4CAF50' : '#FFD700';
    }

    return (
      <TouchableOpacity
        key={index}
        onPress={() => handleRating(starNumber)}
        disabled={disabled || isRating}
        style={styles.starButton}
      >
        <MaterialIcons
          name={iconName}
          size={20}
          color={color}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.starsContainer}>
        {[0, 1, 2, 3, 4].map(renderStar)}
      </View>
      <View style={styles.ratingInfo}>
        <Text style={styles.ratingText}>
          {currentRating > 0 ? currentRating.toFixed(1) : '0.0'}
        </Text>
        <Text style={styles.countText}>
          ({ratingCount})
        </Text>
      </View>
      {userRating !== undefined && (
        <Text style={styles.userRatingText}>
          Votre note: {userRating}★
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    marginRight: 8,
  },
  starButton: {
    paddingHorizontal: 2,
  },
  ratingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  ratingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 4,
  },
  countText: {
    color: '#888',
    fontSize: 12,
  },
  userRatingText: {
    color: '#4CAF50',
    fontSize: 12,
    fontStyle: 'italic',
  },
});

export default RatingStars;