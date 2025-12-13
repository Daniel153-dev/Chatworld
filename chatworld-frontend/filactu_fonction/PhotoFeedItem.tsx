import React, { memo, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import { VideoItem, UserProfile, DEFAULT_PROFILE_IMAGE, VERIFIED_BADGE_IMAGE } from './feedConstants';
import RatingStars from '../photo_profil/RatingStars';

interface PhotoFeedItemProps {
    item: PhotoItem;
    currentUserId: string | null;
    navigation: any; // Type navigation temporaire
    onPressProfile: (userId: string) => void;
    onCommentPhoto: (photoId: string) => void;
    onSharePhoto: (photoUrl: string) => void;
    onRatePhoto: (photoId: string, rating: number) => Promise<void>;
    userRating?: number;
}

interface PhotoItem {
    id: string;
    url: string;
    urls: string[] | null;
    description: string | null;
    date_creation: string;
    view_count: number;
    comment_count: number;
    rating_count: number;
    total_rating: number;
    utilisateur: UserProfile | null;
    utilisateur_id: string;
    co_author_id: UserProfile | null;
    type: 'photo';
    width?: number | null;
    height?: number | null;
    thumbnail_url?: string | null;
}

const { width: screenWidth } = Dimensions.get('window');
const PHOTO_HEIGHT = screenWidth * 1.2; // Hauteur fixe pour les photos

const PhotoFeedItem = memo(({
    item,
    currentUserId,
    navigation,
    onPressProfile,
    onCommentPhoto,
    onSharePhoto,
    onRatePhoto,
    userRating,
}: PhotoFeedItemProps) => {

    // ✅ Vérification ajoutée pour s'assurer que 'item' est bien défini
    if (!item) {
        return null;
    }

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const images = item.urls && item.urls.length > 0 ? item.urls : [item.url];
    const isMyPhoto = item.utilisateur?.id === currentUserId;

    const formatCount = (count: number) => {
        if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }
        return count.toString();
    };

    const handlePressProfile = () => {
        if (item.utilisateur) {
            onPressProfile(item.utilisateur.id);
        }
    };

    const handleCommentPress = () => {
        onCommentPhoto(item.id);
    };

    const handleSharePress = () => {
        onSharePhoto(item.url);
    };

    return (
        <View style={styles.container}>
            {/* En-tête avec photo de profil et nom d'utilisateur */}
            <View style={styles.header}>
                <TouchableOpacity 
                    style={styles.userInfo} 
                    onPress={handlePressProfile}
                    disabled={!item.utilisateur}
                >
                    <Image
                        source={item.utilisateur?.photo ? { uri: item.utilisateur.photo } : DEFAULT_PROFILE_IMAGE}
                        style={styles.profileImage}
                    />
                    <Text style={styles.username}>
                        {item.utilisateur?.prenom} {item.utilisateur?.nom}
                    </Text>
                    {item.utilisateur?.badge_verified && (
                        <Image source={VERIFIED_BADGE_IMAGE} style={styles.verifiedBadge} />
                    )}
                </TouchableOpacity>
            </View>

            {/* Photo principale */}
            <View style={styles.photoContainer}>
                <Image 
                    source={{ uri: images[currentImageIndex] }} 
                    style={styles.photo} 
                    resizeMode="contain"
                />
                
                {/* Indicateurs de diapositives si plusieurs images */}
                {images.length > 1 && (
                    <View style={styles.pagination}>
                        {images.map((_, index) => (
                            <View 
                                key={index} 
                                style={[
                                    styles.paginationDot,
                                    index === currentImageIndex && styles.paginationDotActive
                                ]} 
                            />
                        ))}
                    </View>
                )}
            </View>

            {/* Actions (commentaires, partage, etc.) */}
            <View style={styles.footer}>
                <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionButton} onPress={handleCommentPress}>
                        <Ionicons name="chatbubble-outline" size={24} color="black" />
                        <Text style={styles.actionText}>{formatCount(item.comment_count || 0)}</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity style={styles.actionButton} onPress={handleSharePress}>
                        <Ionicons name="share-social-outline" size={24} color="black" />
                    </TouchableOpacity>
                </View>

                {/* Système de notation avec étoiles */}
                <View style={styles.ratingContainer}>
                    <RatingStars
                        photoId={item.id}
                        currentRating={item.rating_count > 0 ? item.total_rating / item.rating_count : 0}
                        ratingCount={item.rating_count}
                        userRating={userRating}
                        onRate={onRatePhoto}
                        disabled={isMyPhoto}
                    />
                </View>

                {/* Description */}
                {item.description && (
                    <Text style={styles.description} numberOfLines={2}>
                        <Text style={styles.username}>
                            {item.utilisateur?.prenom} {item.utilisateur?.nom}
                        </Text>{' '}
                        {item.description}
                    </Text>
                )}

                {/* Date de publication */}
                <Text style={styles.date}>
                    {new Date(item.date_creation).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                    })}
                </Text>
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'white',
        marginBottom: 16,
        borderRadius: 8,
        overflow: 'hidden',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    profileImage: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 8,
    },
    username: {
        fontWeight: '600',
        marginRight: 4,
    },
    verifiedBadge: {
        width: 16,
        height: 16,
    },
    photoContainer: {
        width: '100%',
        height: PHOTO_HEIGHT,
        backgroundColor: '#f5f5f5',
        position: 'relative',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    pagination: {
        position: 'absolute',
        bottom: 16,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    paginationDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.4)',
        marginHorizontal: 3,
    },
    paginationDotActive: {
        backgroundColor: '#007AFF',
    },
    footer: {
        padding: 12,
    },
    actions: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 24,
    },
    actionText: {
        marginLeft: 4,
        fontSize: 12,
    },
    description: {
        marginBottom: 8,
        lineHeight: 18,
    },
    date: {
        color: '#8e8e8e',
        fontSize: 12,
    },
    ratingContainer: {
        padding: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#e0e0e0',
    },
});

export default PhotoFeedItem;