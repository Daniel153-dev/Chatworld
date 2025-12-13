// components/stories/MyStoryDetailCard.tsx
import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';

dayjs.extend(relativeTime);

interface MyStoryDetailCardProps {
  story: StoryItem;
  storyViewsCount: Map<string, number>;
  onDeleteStory: (storyId: string) => void;
}

const MyStoryDetailCard: React.FC<MyStoryDetailCardProps> = ({ story, storyViewsCount, onDeleteStory }) => {
  const views = storyViewsCount.get(story.id) || 0;

  return (
    <View style={styles.myStoryDetailCard}>
      <Image
        source={{ uri: story.media_url }}
        style={styles.myStoryDetailMedia}
        resizeMode="cover"
      />
      <View style={styles.myStoryDetailContent}>
        <Text style={styles.myStoryDetailCaption}>{story.caption || 'Pas de légende'}</Text>
        <Text style={styles.myStoryDetailInfo}>
          Type: {story.media_type === 'image' ? 'Image' : 'Vidéo'} |
          Vues: {views}
        </Text>
        <Text style={styles.myStoryDetailInfo}>
          Visibilité: {story.visibility === 'public' ? 'Publique' : 'Privée'}
          {story.visibility === 'public' && !story.is_public_ready && ' (En attente de 1 vue pour la promotion publique)'}
        </Text>
        <Text style={styles.myStoryDetailInfo}>
          Publié: {dayjs(story.created_at).fromNow()} |
          Expire: {dayjs(story.expires_at).fromNow()}
        </Text>
        <TouchableOpacity
          style={styles.deleteStoryButton}
          onPress={() => onDeleteStory(story.id)}
        >
          <Ionicons name="trash-bin" size={20} color="white" />
          <Text style={styles.deleteStoryButtonText}>Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MyStoryDetailCard;