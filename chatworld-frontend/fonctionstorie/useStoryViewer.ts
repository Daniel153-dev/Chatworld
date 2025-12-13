import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, Image, TouchableWithoutFeedback, Animated } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av'; // Import AVPlaybackStatus
import { LinearGradient } from 'expo-linear-gradient';
import { useStories } from './StoriesContext';
import { StoryItem, UserProfile } from './interfaces';

const { width, height } = Dimensions.get('window');

interface RouteParams {
  initialUser: UserProfile;
  initialStories: StoryItem[];
  initialIndex: number;
}

const StoryViewer: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { initialUser, initialStories, initialIndex } = route.params as RouteParams;
  const [activeStoryIndex, setActiveStoryIndex] = useState(initialIndex);
  const [isPaused, setIsPaused] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const { fetchInitialData } = useStories();
  const videoRef = useRef<Video | null>(null);

  useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  // Handle the progress bar and timer for the current story
  useEffect(() => {
    // Reset progress bar on story change
    progressAnim.setValue(0);

    const currentStory = initialStories[activeStoryIndex];

    if (currentStory.media_type === 'image') {
      const timer = setTimeout(() => {
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 5000,
          useNativeDriver: false,
        }).start(() => {
          if (!isPaused) {
            handleNextStory();
          }
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [activeStoryIndex, isPaused]);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded && (status as any).didJustFinish) {
      handleNextStory();
    }
    if (status.isLoaded && status.positionMillis) {
      const newProgress = status.positionMillis / (status.durationMillis || 1);
      progressAnim.setValue(newProgress);
    }
  };

  const handleNextStory = () => {
    if (activeStoryIndex < initialStories.length - 1) {
      setActiveStoryIndex(activeStoryIndex + 1);
      flatListRef.current?.scrollToIndex({ index: activeStoryIndex + 1, animated: true });
    } else {
      fetchInitialData();
      navigation.goBack();
    }
  };

  const handlePreviousStory = () => {
    if (activeStoryIndex > 0) {
      setActiveStoryIndex(activeStoryIndex - 1);
      flatListRef.current?.scrollToIndex({ index: activeStoryIndex - 1, animated: true });
    }
  };

  const handlePress = (e: any) => {
    const pressX = e.nativeEvent.locationX;
    setIsPaused(true);
    if (pressX < width / 2) {
      handlePreviousStory();
    } else {
      handleNextStory();
    }
    setTimeout(() => setIsPaused(false), 200);
  };
  
  // Rendu de chaque élément de la FlatList
  const renderStory = ({ item, index }: { item: StoryItem, index: number }) => {
    const isCurrent = index === activeStoryIndex;
    const isVideo = item.media_type === 'video';

    return (
      <View style={styles.storyContainer}>
        <TouchableWithoutFeedback
          onPressIn={() => setIsPaused(true)}
          onPressOut={() => setIsPaused(false)}
          onPress={handlePress}
        >
          <View style={StyleSheet.absoluteFill}>
            {isCurrent ? (
              isVideo ? (
                <Video
                  key={item.id} // <-- Ajout de la clé unique
                  ref={videoRef}
                  source={{ uri: item.media_url }}
                  style={styles.media}
                  resizeMode={ResizeMode.COVER}
                  shouldPlay={!isPaused}
                  isLooping={false}
                  onPlaybackStatusUpdate={onPlaybackStatusUpdate}
                />
              ) : (
                <Image
                  key={item.id} // <-- Ajout de la clé unique
                  source={{ uri: item.media_url }}
                  style={styles.media}
                />
              )
            ) : null}
            
            <LinearGradient
              colors={['rgba(0,0,0,0.8)', 'transparent']}
              style={styles.gradientHeader}
            />
            <View style={styles.storyHeader}>
              <View style={styles.progressBarContainer}>
                {initialStories.map((_, pIndex) => (
                  <View key={pIndex} style={styles.progressBarBG}>
                    {pIndex === activeStoryIndex && (
                      <Animated.View style={[
                        styles.progressBar,
                        {
                          width: progressAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%'],
                          }),
                        },
                      ]} />
                    )}
                  </View>
                ))}
              </View>
              <View style={styles.userInfo}>
                <Image source={{ uri: initialUser.photo }} style={styles.userAvatar} />
                <View style={styles.usernameContainer}>
                  <Text style={styles.username}>{`${initialUser.prenom} ${initialUser.nom}`}</Text>
                  {initialUser.badge_verified && (
                    <Image source={require('./verified.png')} style={styles.verifiedBadge} />
                  )}
                </View>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </View>
    );
  };

  return (
    <FlatList
      ref={flatListRef}
      data={initialStories}
      renderItem={renderStory}
      keyExtractor={(item) => item.id}
      horizontal
      pagingEnabled
      initialScrollIndex={initialIndex}
      getItemLayout={(data, index) => ({ length: width, offset: width * index, index })}
      showsHorizontalScrollIndicator={false}
      onMomentumScrollEnd={event => {
        const index = Math.round(event.nativeEvent.contentOffset.x / width);
        if (index !== activeStoryIndex) {
          setActiveStoryIndex(index);
        }
      }}
    />
  );
};

const styles = StyleSheet.create({
  storyContainer: {
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    ...StyleSheet.absoluteFillObject,
  },
  gradientHeader: {
    position: 'absolute',
    top: 0,
    width: '100%',
    height: 120,
  },
  storyHeader: {
    position: 'absolute',
    top: 50,
    width: '90%',
    alignSelf: 'center',
  },
  progressBarContainer: {
    flexDirection: 'row',
    height: 3,
    width: '100%',
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  progressBarBG: {
    flex: 1,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 2,
    borderRadius: 5,
  },
  progressBar: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 5,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  usernameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    color: 'white',
    fontWeight: 'bold',
  },
  verifiedBadge: {
    width: 16,
    height: 16,
    marginLeft: 5,
  },
});

export default StoryViewer;