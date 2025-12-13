import React from 'react';
import { View, StyleSheet, Animated, ScrollView } from 'react-native';

const SuggestedUsersSkeleton = () => {
  const shimmerAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnim]);

  const shimmerOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  const SkeletonBox = ({ style }: { style: any }) => (
    <Animated.View style={[styles.skeletonBox, style, { opacity: shimmerOpacity }]} />
  );

  const UserSkeleton = () => (
    <View style={styles.userContainer}>
      <SkeletonBox style={styles.avatar} />
      <View style={styles.userInfo}>
        <SkeletonBox style={styles.username} />
        <SkeletonBox style={styles.badge} />
      </View>
      <SkeletonBox style={styles.followButton} />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <SkeletonBox style={styles.title} />
      </View>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        <UserSkeleton />
        <UserSkeleton />
        <UserSkeleton />
        <UserSkeleton />
        <UserSkeleton />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF',
    marginBottom: 15,
    paddingVertical: 15,
  },
  header: {
    paddingHorizontal: 15,
    marginBottom: 12,
  },
  title: {
    width: 180,
    height: 18,
    borderRadius: 9,
  },
  scrollContainer: {
    paddingHorizontal: 15,
    gap: 12,
  },
  userContainer: {
    alignItems: 'center',
    width: 130,
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 10,
  },
  username: {
    width: 90,
    height: 14,
    borderRadius: 7,
    marginBottom: 4,
  },
  badge: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  followButton: {
    width: 100,
    height: 32,
    borderRadius: 16,
  },
  skeletonBox: {
    backgroundColor: '#E1E9EE',
  },
});

export default SuggestedUsersSkeleton;
