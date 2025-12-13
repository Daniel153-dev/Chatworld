// fonctionstorie/StoryItemCard.tsx
import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';
import { LinearGradient } from 'expo-linear-gradient';

interface StoryItemCardProps {
  user: UserProfile;
  stories: StoryItem[];
  onPress: () => void;
  isViewed: boolean;
}

const StoryItemCard: React.FC<StoryItemCardProps> = ({
  user,
  stories,
  onPress,
  isViewed,
}) => {
  const latestStory = stories[0];

  return (
    <TouchableOpacity onPress={onPress} style={styles.storyCard}>
      <LinearGradient
        colors={isViewed ? ['#999999', '#AAAAAA'] : ['#833ab4', '#fd1d1d', '#fcb045']}
        start={[0, 0]}
        end={[1, 1]}
        style={styles.storyBorder}
      >
        <Image
          source={{ uri: user.photo }}
          style={styles.storyImage}
        />
      </LinearGradient>
      <Text style={styles.storyUsername} numberOfLines={1}>
        {user.username}
      </Text>
    </TouchableOpacity>
  );
};

export default StoryItemCard;