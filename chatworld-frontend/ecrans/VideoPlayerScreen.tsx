// screens/VideoPlayerScreen.tsx
import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Video } from 'expo-av';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App'; // Ajustez le chemin si nécessaire

type Props = NativeStackScreenProps<TypeNavigation, 'VideoPlayerScreen'>;

const VideoPlayerScreen: React.FC<Props> = ({ route }) => {
  const { videoUrl, videoDescription } = route.params;

  return (
    <View style={styles.container}>
      <Video
        source={{ uri: videoUrl }}
        style={styles.videoPlayer}
        useNativeControls
        resizeMode="contain"
        isLooping
      />
      {videoDescription && (
        <Text style={styles.descriptionText}>{videoDescription}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlayer: {
    width: '100%',
    height: 300, // Ou ajustez selon vos besoins
  },
  descriptionText: {
    color: '#fff',
    marginTop: 20,
    paddingHorizontal: 20,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default VideoPlayerScreen;