import React, { useEffect, useRef } from 'react';
import { StyleSheet, Animated, Easing, View } from 'react-native';

const VideoLoadingAnimation = () => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Boucle d'animation pour la barre de chargement
    Animated.loop(
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 1500, // Durée de l'animation en millisecondes
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      { iterations: -1 } // Répète l'animation indéfiniment
    ).start();

    return () => {
      animatedValue.stopAnimation();
    };
  }, [animatedValue]);

  // Interpole la valeur animée pour le mouvement de la barre
  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 200],
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.bar, { transform: [{ translateX }] }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  bar: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fff',
    position: 'absolute',
  },
});

export default VideoLoadingAnimation;
