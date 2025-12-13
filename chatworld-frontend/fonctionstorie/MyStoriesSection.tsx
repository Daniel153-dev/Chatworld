// components/stories/MyStoriesSection.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';

// @ts-ignore
import defaultProfileImage from '../assets/default.png';

interface MyStoriesSectionProps {
    myProfile: UserProfile | null;
    myStories: StoryItem[];
    onOpenUploadModal: () => void;
    onOpenStoryViewer: (user: UserProfile, stories: StoryItem[], startIndex: number) => void;
}

const MyStoriesSection: React.FC<MyStoriesSectionProps> = ({
    myProfile,
    myStories,
    onOpenUploadModal,
    onOpenStoryViewer,
}) => {
    if (!myProfile) {
        return <Text style={styles.noStoriesText}>Chargement de votre profil...</Text>;
    }

    // Trier les stories pour que la plus récente soit en premier
    const sortedStories = [...myStories].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Filtrer les stories privées et publiques de la liste triée (utiliser 'public' comme défaut)
    const personalStories = sortedStories.filter(s => (s as any).visibility === 'personal');
    const publicStories = sortedStories.filter(s => (s as any).visibility !== 'personal');

    // Debug logs
    console.log('📊 MyStoriesSection - Total stories:', myStories.length);
    if (myStories.length > 0) {
        console.log('📋 First story:', {
            id: myStories[0].id,
            media_type: myStories[0].media_type,
            caption: myStories[0].caption,
            background_color: myStories[0].background_color,
            media_url: myStories[0].media_url
        });
    }

    const isMyProfilePhotoValid = myProfile.photo && myProfile.photo.length > 0;
    const myProfileImageSource = isMyProfilePhotoValid ? { uri: myProfile.photo } : defaultProfileImage;

    return (
        <View>
            <Text style={styles.subHeaderText}>Mes Stories</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.myStoriesBubblesContainer}>
                <TouchableOpacity style={styles.addStoryMainButton} onPress={onOpenUploadModal}>
                    <Image
                        source={myProfileImageSource}
                        style={styles.addStoryMainAvatar}
                    />
                    <View style={styles.addStoryButton}>
                        <Ionicons name="add" size={20} color="#fff" />
                    </View>
                    <Text style={styles.myStoryText}>Ajouter</Text>
                </TouchableOpacity>

                {personalStories.length > 0 && (
                    <TouchableOpacity
                        style={styles.myStoryAvatarWrapper}
                        onPress={() => {
                            console.log('📱 Opening personal stories:', personalStories.length);
                            if (personalStories.length > 0) {
                                onOpenStoryViewer(myProfile, personalStories, 0);
                            }
                        }}
                    >
                        {personalStories[0].media_type === 'text' ? (
                            <View style={[styles.myStoryAvatar, { backgroundColor: personalStories[0].background_color || '#4B0082', justifyContent: 'center', alignItems: 'center' }]}>
                                <Ionicons name="text" size={30} color="#fff" />
                            </View>
                        ) : (
                            <View style={{position: 'relative'}}>
                                <Image
                                    source={{ uri: personalStories[0].thumbnail_url || personalStories[0].media_url || '' }}
                                    style={styles.myStoryAvatar}
                                />
                                {/* Badge si la story a du texte/caption */}
                                {(() => {
                                    const hasCaption = personalStories[0].caption && personalStories[0].caption.trim().length > 0;
                                    console.log('🔔 PERSONAL STORY BADGE CHECK:', {
                                        caption: personalStories[0].caption,
                                        hasCaption: hasCaption
                                    });
                                    if (hasCaption) {
                                        return (
                                            <View style={{
                                                position: 'absolute',
                                                top: 5,
                                                right: 5,
                                                backgroundColor: 'rgba(255, 0, 0, 0.9)',
                                                borderRadius: 12,
                                                width: 24,
                                                height: 24,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                zIndex: 999,
                                            }}>
                                                <Text style={{color: '#fff', fontSize: 14, fontWeight: 'bold'}}>Aa</Text>
                                            </View>
                                        );
                                    }
                                    return null;
                                })()}
                            </View>
                        )}
                        <Text style={styles.myStoryText}>Privée</Text>
                    </TouchableOpacity>
                )}

                {publicStories.length > 0 && (
                    <TouchableOpacity
                        style={styles.myStoryAvatarWrapper}
                        onPress={() => {
                            console.log('📱 Opening public stories:', publicStories.length);
                            if (publicStories.length > 0) {
                                onOpenStoryViewer(myProfile, publicStories, 0);
                            }
                        }}
                    >
                        {(() => {
                            const firstStory = publicStories[0];
                            console.log('🎨 Rendering public story bubble:', {
                                id: firstStory.id,
                                media_type: firstStory.media_type,
                                caption: firstStory.caption,
                                hasCaption: !!(firstStory.caption && firstStory.caption.trim().length > 0),
                                background_color: firstStory.background_color
                            });
                            return null;
                        })()}
                        {publicStories[0].media_type === 'text' ? (
                            <View style={[styles.myStoryAvatar, { backgroundColor: publicStories[0].background_color || '#4B0082', justifyContent: 'center', alignItems: 'center', borderColor: '#FF4500', borderWidth: 3 }]}>
                                <Ionicons name="text" size={30} color="#fff" />
                            </View>
                        ) : (
                            <View style={{position: 'relative'}}>
                                <Image
                                    source={{ uri: publicStories[0].thumbnail_url || publicStories[0].media_url || '' }}
                                    style={[styles.myStoryAvatar, { borderColor: '#FF4500' }]} 
                                />
                                {/* Badge si la story a du texte/caption */}
                                {(() => {
                                    const hasCaption = publicStories[0].caption && publicStories[0].caption.trim().length > 0;
                                    console.log('🔔 PUBLIC STORY BADGE CHECK:', {
                                        caption: publicStories[0].caption,
                                        hasCaption: hasCaption,
                                        shouldShowBadge: hasCaption
                                    });
                                    if (hasCaption) {
                                        return (
                                            <View style={{
                                                position: 'absolute',
                                                top: 5,
                                                right: 5,
                                                backgroundColor: 'rgba(255, 0, 0, 0.9)', // Rouge plus visible pour debug
                                                borderRadius: 12,
                                                width: 24,
                                                height: 24,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                zIndex: 999,
                                            }}>
                                                <Text style={{color: '#fff', fontSize: 14, fontWeight: 'bold'}}>Aa</Text>
                                            </View>
                                        );
                                    }
                                    return null;
                                })()}
                            </View>
                        )}
                        <Text style={styles.myStoryText}>Publique</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>
        </View>
    );
};

export default MyStoriesSection;
