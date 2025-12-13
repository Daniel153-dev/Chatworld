import React from 'react';
import { View, Text, FlatList, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';

// @ts-ignore
import defaultProfileImage from '../assets/default.png';

interface UserStoryGroup {
    user: UserProfile;
    stories: StoryItem[];
}

interface PublicStoriesSectionProps {
    publicUserStories: UserStoryGroup[];
    onOpenStoryViewer: (user: UserProfile, stories: StoryItem[], startIndex: number) => void;
}

const PublicStoriesSection: React.FC<PublicStoriesSectionProps> = ({
    publicUserStories,
    onOpenStoryViewer,
}) => {
    const renderStoryItem = ({ item }: { item: UserStoryGroup }) => {
        const imageSource = item.user.photo && item.user.photo.length > 0
            ? { uri: item.user.photo }
            : defaultProfileImage;

        // Vérifier si la première story a du texte ou est une story texte
        const firstStory = item.stories[0];
        const isTextStory = firstStory?.media_type === 'text';
        const hasCaption = firstStory?.caption && firstStory.caption.trim().length > 0;

        return (
            <TouchableOpacity
                style={styles.storyBubble}
                onPress={() => onOpenStoryViewer(item.user, item.stories, 0)}
            >
                <View style={styles.storyAvatarContainer}>
                    {isTextStory ? (
                        // Story texte : afficher fond coloré avec icône texte
                        <View style={[styles.storyAvatar, { 
                            backgroundColor: firstStory.background_color || '#4B0082',
                            justifyContent: 'center',
                            alignItems: 'center'
                        }]}>
                            <Ionicons name="text" size={20} color="#fff" />
                        </View>
                    ) : (
                        // Story image/vidéo : afficher photo de profil avec badge si texte
                        <View style={{position: 'relative'}}>
                            <Image source={imageSource} style={styles.storyAvatar} />
                            {(() => {
                                console.log('🔔 PUBLIC SECTION BADGE CHECK:', {
                                    userId: item.user.id,
                                    userName: item.user.nom,
                                    caption: firstStory.caption,
                                    hasCaption: hasCaption
                                });
                                if (hasCaption) {
                                    return (
                                        <View style={{
                                            position: 'absolute',
                                            top: 2,
                                            right: 2,
                                            backgroundColor: 'rgba(255, 0, 0, 0.9)', // Rouge vif pour debug
                                            borderRadius: 8,
                                            width: 16,
                                            height: 16,
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            zIndex: 999,
                                        }}>
                                            <Text style={{color: '#fff', fontSize: 10, fontWeight: 'bold'}}>Aa</Text>
                                        </View>
                                    );
                                }
                                return null;
                            })()}
                        </View>
                    )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: 5 }}>
                    <Text style={styles.storyUsername} numberOfLines={1} ellipsizeMode="tail">
                        {item.user.nom}
                    </Text>
                    {item.user.badge_verified && (
                        <Ionicons name="checkmark-circle" size={12} color="#007AFF" style={{ marginLeft: 1, marginBottom: 1 }} />
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View>
            <Text style={styles.subHeaderText}>Stories Publiques</Text>
            {publicUserStories.length === 0 ? (
                <Text style={styles.noStoriesText}>Aucune story publique générale pour le moment.</Text>
            ) : (
                <FlatList
                    data={publicUserStories}
                    renderItem={renderStoryItem}
                    keyExtractor={(item) => item.user.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.storyBubblesContainer}
                />
            )}
        </View>
    );
};

export default PublicStoriesSection;
