//fonctionstorie/FollowedStoriesSection.tsx

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserStoryGroup } from './interfaces';
// @ts-ignore
import defaultProfileImage from '../assets/default.png';

interface FollowedStoriesSectionProps {
    followedUserStories: UserStoryGroup[];
    onOpenStoryViewer: (user: UserStoryGroup['user'], stories: UserStoryGroup['stories'], startIndex: number) => void;
}

const FollowedStoriesSection: React.FC<FollowedStoriesSectionProps> = ({
    followedUserStories,
    onOpenStoryViewer,
}) => {
    return (
        <View>
            <Text style={styles.subHeaderText}>Abonnements</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.followedStoriesBubblesContainer}>
                {followedUserStories.map((group) => {
                    const profileImageSource = (group.user.photo && group.user.photo.trim().length > 0)
                        ? { uri: group.user.photo }
                        : defaultProfileImage;

                    const firstStory = group.stories[0];
                    const isTextStory = firstStory?.media_type === 'text';
                    const hasCaption = firstStory?.caption && firstStory.caption.trim().length > 0;

                    return (
                        <TouchableOpacity
                            key={group.user.id}
                            style={styles.storyBubbleWrapper}
                            onPress={() => onOpenStoryViewer(group.user, group.stories, 0)}
                        >
                            <View style={styles.storyBubbleContainer}>
                                {isTextStory ? (
                                    <View style={[styles.storyBubbleImage, { 
                                        backgroundColor: firstStory.background_color || '#4B0082',
                                        justifyContent: 'center',
                                        alignItems: 'center'
                                    }]}>
                                        <Ionicons name="text" size={24} color="#fff" />
                                    </View>
                                ) : (
                                    <View style={{position: 'relative'}}>
                                        <Image
                                            source={profileImageSource}
                                            style={styles.storyBubbleImage}
                                        />
                                        {hasCaption && (
                                            <View style={{
                                                position: 'absolute',
                                                top: 2,
                                                right: 2,
                                                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                                borderRadius: 10,
                                                width: 20,
                                                height: 20,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                            }}>
                                                <Text style={{color: '#fff', fontSize: 12, fontWeight: 'bold'}}>Aa</Text>
                                            </View>
                                        )}
                                    </View>
                                )}
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: 5 }}>
                                <Text style={styles.storyBubbleText} numberOfLines={1} ellipsizeMode="tail">
                                    {group.user.nom}
                                </Text>
                                {group.user.badge_verified && (
                                    <Ionicons name="checkmark-circle" size={12} color="#007AFF" style={{ marginLeft: 1, marginBottom: 1 }} />
                                )}
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};

export default FollowedStoriesSection;
