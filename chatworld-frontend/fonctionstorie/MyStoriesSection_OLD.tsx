// components/stories/MyStoriesSection.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppStyles as styles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';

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

    // Filtrer les stories privées et publiques de la liste triée
    const personalStories = sortedStories.filter(s => s.visibility === 'personal');
    const publicStories = sortedStories.filter(s => s.visibility === 'public');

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
                        onPress={() => onOpenStoryViewer(myProfile, personalStories, 0)}
                    >
                        {personalStories[0].media_type === 'text' ? (
                            <View style={[styles.myStoryAvatar, { backgroundColor: personalStories[0].background_color || '#4B0082', justifyContent: 'center', alignItems: 'center' }]}>
                                <Ionicons name="text" size={30} color="#fff" />
                            </View>
                        ) : (
                            <Image
                                source={{ uri: personalStories[0].media_url || '' }}
                                style={styles.myStoryAvatar}
                            />
                        )}
                        <Text style={styles.myStoryText}>Privée</Text>
                    </TouchableOpacity>
                )}                {publicStories.length > 0 && (
                    <TouchableOpacity
                        style={styles.myStoryAvatarWrapper}
                        onPress={() => onOpenStoryViewer(myProfile, publicStories, 0)}
                    >
                        <Image
                            source={{ uri: publicStories[0].media_url }}
                            style={[styles.myStoryAvatar, { borderColor: '#FF4500' }]} 
                        />
                        <Text style={styles.myStoryText}>Publique</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>
        </View>
    );
};

export default MyStoriesSection;