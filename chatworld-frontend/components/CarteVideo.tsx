import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, Image, Alert, Dimensions } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';

interface CarteVideoProps {
  videoId: string;
  videoUrl: string;
  videoDescription?: string | null;
  thumbnailUrl?: string | null;
  style?: object;
  thumbnailText?: string | null;
  thumbnailTextPosition?: { top: number; left: number } | null;
  onPressFullScreen: (videoUrl: string, videoId: string, onVideoWatchedForThreshold: (id: string) => Promise<void>) => void;
  onVideoWatchedForThreshold: (videoId: string) => Promise<void>;
  viewsCount?: number;
  commentsCount?: number;
  height?: number;
  width?: number;
  showDeleteOption?: boolean;
  onDelete?: (videoId: string) => void;
}

const CarteVideo = ({
  videoId,
  videoUrl,
  videoDescription,
  thumbnailUrl,
  style,
  onPressFullScreen,
  onVideoWatchedForThreshold,
  viewsCount = 0,
  commentsCount = 0,
  thumbnailText,
  thumbnailTextPosition,
  height = Dimensions.get('window').height * 0.35,
  width = Dimensions.get('window').width,
  showDeleteOption = false,
  onDelete,
}: CarteVideoProps) => {
  const [isLoadingThumbnail, setIsLoadingThumbnail] = useState(true);
  const [errorThumbnail, setErrorThumbnail] = useState<string | null>(null);

  useEffect(() => {
    console.log('🎥 CarteVideo - thumbnailUrl reçu:', thumbnailUrl);
    // FORCER l'affichage immediate sans loading
    setIsLoadingThumbnail(false);
    setErrorThumbnail(null);
  }, [thumbnailUrl]);

  const handleThumbnailLoad = useCallback(() => {
    console.log('✅ CarteVideo - Thumbnail chargée avec succès:', thumbnailUrl);
    setIsLoadingThumbnail(false);
    setErrorThumbnail(null);
  }, [thumbnailUrl]);

  const handleThumbnailError = useCallback((error: any) => {
    console.error("❌ CarteVideo - Erreur de chargement miniature:", thumbnailUrl, error.nativeEvent.error);
    setErrorThumbnail("Miniature non disponible");
    setIsLoadingThumbnail(false);
  }, [thumbnailUrl]);

  const handleLongPress = useCallback(() => {
    if (showDeleteOption && onDelete) {
      Alert.alert(
        "Supprimer la vidéo",
        "Êtes-vous sûr de vouloir supprimer cette vidéo ?",
        [
          { text: "Annuler", style: "cancel" },
          { text: "Supprimer", style: "destructive", onPress: () => onDelete(videoId) },
        ]
      );
    }
  }, [showDeleteOption, onDelete, videoId]);

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { height, width },
        style,
      ]}
      onPress={() => onPressFullScreen(videoUrl, videoId, onVideoWatchedForThreshold)}
      onLongPress={handleLongPress}
      activeOpacity={0.7}
    >
      {thumbnailUrl ? (
        <Image
          source={{ uri: thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
          onLoad={handleThumbnailLoad}
          onError={handleThumbnailError}
        />
      ) : (
        <View style={styles.noThumbnailPlaceholder}>
          <Text style={styles.errorTextSmall}>VIDÉO</Text>
        </View>
      )}

      {/* Texte superposé sur la miniature */}
      {thumbnailText && (
        <View 
          style={[
            styles.textOverlayContainer,
            thumbnailTextPosition ? {
              left: thumbnailTextPosition.left || 10,
              top: thumbnailTextPosition.top || 10,
            } : {
              top: 10,
              left: 10,
            }
          ]}
        >
          <Text style={styles.textOverlay}>
            {thumbnailText}
          </Text>
        </View>
      )}

    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    borderRadius: 8,
    marginBottom: 10,
  },
  thumbnail: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  noThumbnailPlaceholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 8,
    zIndex: 4,
  },
  descriptionText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'left',
    marginBottom: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  statText: {
    color: 'white',
    fontSize: 12,
    marginLeft: 3,
    fontWeight: 'bold',
  },
  errorTextSmall: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
  },
  placeholderContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlaceholderIcon: {
    marginBottom: 10,
  },
  videoPlaceholderText: {
    fontSize: 40,
    opacity: 0.7,
  },
  textOverlayContainer: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    maxWidth: '90%',
    zIndex: 3,
  },
  textOverlay: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    flexWrap: 'wrap',
  },
});

export default CarteVideo;
