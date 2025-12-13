import React from 'react';
import { View, StyleSheet, Dimensions, Animated } from 'react-native';

const { width } = Dimensions.get('window');

const FeedSkeleton = () => {
  const shimmerAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnim]);

  const shimmerOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const SkeletonBox = ({ style }: { style: any }) => (
    <Animated.View style={[styles.skeletonBox, style, { opacity: shimmerOpacity }]} />
  );

  return (
    <View style={styles.container}>
      {/* Skeleton pour une vidéo */}
      <View style={styles.videoSkeleton}>
        {/* Thumbnail vidéo */}
        <SkeletonBox style={styles.videoThumbnail} />
        
        {/* Informations utilisateur */}
        <View style={styles.userInfo}>
          <SkeletonBox style={styles.avatar} />
          <View style={styles.userDetails}>
            <SkeletonBox style={styles.username} />
            <SkeletonBox style={styles.description} />
          </View>
        </View>
        
        {/* Boutons d'action */}
        <View style={styles.actionButtons}>
          <SkeletonBox style={styles.actionButton} />
          <SkeletonBox style={styles.actionButton} />
          <SkeletonBox style={styles.actionButton} />
        </View>
      </View>
      
      {/* Répéter pour plusieurs vidéos */}
      <View style={styles.videoSkeleton}>
        <SkeletonBox style={styles.videoThumbnail} />
        <View style={styles.userInfo}>
          <SkeletonBox style={styles.avatar} />
          <View style={styles.userDetails}>
            <SkeletonBox style={styles.username} />
            <SkeletonBox style={styles.description} />
          </View>
        </View>
        <View style={styles.actionButtons}>
          <SkeletonBox style={styles.actionButton} />
          <SkeletonBox style={styles.actionButton} />
          <SkeletonBox style={styles.actionButton} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  videoSkeleton: {
    backgroundColor: '#FFF',
    marginBottom: 15,
    borderRadius: 12,
    padding: 15,
    marginHorizontal: 10,
  },
  videoThumbnail: {
    width: '100%',
    height: width * 0.75,
    borderRadius: 12,
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  username: {
    width: '60%',
    height: 16,
    borderRadius: 8,
    marginBottom: 6,
  },
  description: {
    width: '80%',
    height: 14,
    borderRadius: 7,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
  },
  actionButton: {
    width: 60,
    height: 30,
    borderRadius: 15,
  },
  skeletonBox: {
    backgroundColor: '#E1E9EE',
  },
});

export default FeedSkeleton;
