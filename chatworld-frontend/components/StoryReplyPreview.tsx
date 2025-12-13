import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StoryReplyPreviewProps {
  storyMediaUrl: string;
  storyMediaType: 'image' | 'video';
  storyCaption?: string;
  replyMessage?: string;
  onPress?: () => void;
}

const StoryReplyPreview: React.FC<StoryReplyPreviewProps> = ({
  storyMediaUrl,
  storyMediaType,
  storyCaption,
  replyMessage,
  onPress
}) => {
  console.log('🔍 StoryReplyPreview props:', {
    storyMediaUrl: storyMediaUrl ? '✅' : '❌',
    storyMediaType,
    storyCaption,
    replyMessage: replyMessage || 'VIDE/NULL',
    replyMessageLength: replyMessage?.length || 0
  });

  return (
    <View style={styles.container}>
      <View style={styles.column}>
        {/* Miniature de la story en haut */}
        <View style={styles.storyThumbnailContainer}>
          <Image
            source={{ uri: storyMediaUrl }}
            style={styles.storyThumbnail}
            resizeMode="cover"
          />
          {storyMediaType === 'video' && (
            <View style={styles.videoIndicator}>
              <Ionicons name="play" size={12} color="#fff" />
            </View>
          )}
        </View>

        {/* Texte "A répondu à votre story" */}
        <Text style={styles.storyStatusText}>
          A répondu à votre story
        </Text>

        {/* Message text en dessous */}
        <Text style={styles.messageText}>
          {replyMessage}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start', // Pour que la bulle ne prenne que l'espace nécessaire
  },
  column: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 12,
    maxWidth: 400, // Bulle encore plus large
    minWidth: 140, // Largeur minimum plus grande
  },
  storyThumbnailContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  storyThumbnail: {
    width: 120, // Miniature encore plus grande en largeur
    height: 180, // Plus haute aussi
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  videoIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyStatusText: {
    fontSize: 14,
    color: '#cccccc', // Gris clair pour le texte d'info
    lineHeight: 18,
    textAlign: 'left',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  messageText: {
    fontSize: 18, // Texte plus gros
    color: '#ffffff', // Blanc pour le thème sombre
    lineHeight: 24,
    textAlign: 'left',
    fontWeight: '500',
  },
});

export default StoryReplyPreview;
