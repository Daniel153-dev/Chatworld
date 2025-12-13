import React, { useState, useCallback, useRef, useEffect, memo } from 'react';
import { View, Text, TouchableOpacity, Image, Dimensions, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import NetInfo from '@react-native-community/netinfo';
import VideoLoadingAnimation from './VideoLoadingAnimation';
import styles, { Colors } from './VideoFeedItem.styles';
import VideoCommentsModal from './VideoCommentsModal';
import { VideoItem, UserProfile, DEFAULT_PROFILE_IMAGE, VERIFIED_BADGE_IMAGE, MAX_VIDEO_HEIGHT_RATIO } from './feedConstants';
import apiClient from '../src/apiClient'; // Importez votre client d'API Express

interface UpdatedVideoItem extends VideoItem {
    utilisateur: UserProfile | null;
    co_author_id?: string | null;
}

interface VideoFeedItemProps {
    item: UpdatedVideoItem;
    currentUserId: string | null;
    navigation: StackNavigationProp<TypeNavigation, 'FilActu'>;
    activeVideoIdOnScreen: string | null;
    handleVideoViewed: (videoId: string) => Promise<void>;
    onVideoCommentAdded: (videoId: string) => void;
    onVideoCommentDeleted: (videoId: string) => void;
    onShareVideo: (videoUrl: string) => void;
    onReportVideo: (videoId: string, creatorId: string | undefined) => void;
    onPressFullScreenVideo: (videoUrl: string, videoId: string, onVideoWatchedForThresholdCallback: (id: string) => Promise<void>) => void;
    isSponsored: boolean;
    onSponsorVideo: (videoId: string) => void;
    preload: boolean;
    onCommentVideo: () => void;
    onPressProfile: (userId: string, username?: string | null) => void;
}

const VideoFeedItem = memo(({
    item,
    currentUserId,
    navigation,
    activeVideoIdOnScreen,
    handleVideoViewed,
    onVideoCommentAdded,
    onVideoCommentDeleted,
    onShareVideo,
    onReportVideo,
    onPressFullScreenVideo,
    isSponsored,
    onSponsorVideo,
    preload,
    onCommentVideo,
    onPressProfile,
}: VideoFeedItemProps) => {
    const [isCommentsModalVisible, setIsCommentsModalVisible] = useState<boolean>(false);
    const [descriptionExpanded, setDescriptionExpanded] = useState<boolean>(false);
    const [coAuthor, setCoAuthor] = useState<UserProfile | null>(null);
    const videoRef = useRef<Video>(null);
    const isWatchedRef = useRef(false);
    const [isBuffering, setIsBuffering] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [networkState, setNetworkState] = useState<'online' | 'offline'>('online');
    const [videoLoaded, setVideoLoaded] = useState(false);
    const [viewCount, setViewCount] = useState(item.view_count || 0);

    const isPlaying = activeVideoIdOnScreen === item.id;

    // Mise en cache des URLs Cloudinary
    const getOptimizedVideoUrl = useCallback((videoUrl: string) => {
        if (videoUrl.includes('cloudinary')) {
            return videoUrl;
        }
        const urlParts = videoUrl.split('/');
        const filePath = urlParts.slice(urlParts.indexOf('storage') + 2).join('/');
        return videoUrl;
    }, []);

    const videoUrl = getOptimizedVideoUrl(item.url);

    // ✅ Logique de lecture/pause automatique
    useEffect(() => {
        if (!videoRef.current) return;

        if (isPlaying) {
            videoRef.current.playAsync().catch(e => console.error("Erreur de lecture vidéo:", e));
        } else {
            videoRef.current.pauseAsync().catch(e => console.error("Erreur de pause vidéo:", e));
        }
    }, [isPlaying]);

    // ✅ Optimisation de la mémoire et du préchargement
    useEffect(() => {
        if (!videoRef.current) return;

        if (preload) {
            videoRef.current.loadAsync({ uri: videoUrl }, {}, false).catch(e => console.error("Erreur de préchargement:", e));
        } else {
            videoRef.current.unloadAsync().catch(e => console.error("Erreur de déchargement:", e));
        }
    }, [preload, videoUrl]);

    const fetchCoAuthor = useCallback(async (coAuthorId: string) => {
        try {
            const response = await apiClient.api.get(`/utilisateurs/${coAuthorId}`);
            if (response.status !== 200 || !response.data) throw new Error("Co-author not found");
            setCoAuthor(response.data as UserProfile);
        } catch (err) {
            console.error("Erreur lors de la récupération des informations du co-auteur:", err);
            setCoAuthor(null);
        }
    }, []);

    useEffect(() => {
        if (item.co_author_id) {
            fetchCoAuthor(item.co_author_id);
        } else {
            setCoAuthor(null);
        }
    }, [item.co_author_id, fetchCoAuthor]);

    const handlePress = useCallback(() => {
        if (item.url) {
            onPressFullScreenVideo(item.url, item.id, onVideoWatchedForThreshold);
        }
    }, [item.url, item.id, onPressFullScreenVideo]);

    const screenWidth = Dimensions.get('window').width;
    let videoCalculatedHeight = screenWidth * MAX_VIDEO_HEIGHT_RATIO;

    if (item.width && item.height && item.height > 0 && item.width > 0) {
        const aspectRatioHeight = screenWidth * (item.height / item.width);
        videoCalculatedHeight = Math.min(aspectRatioHeight, screenWidth * MAX_VIDEO_HEIGHT_RATIO);
    }

    const commentsCount = item.comment_count || 0;

    const openCommentsModal = useCallback(() => {
        setIsCommentsModalVisible(true);
        onCommentVideo();
    }, [onCommentVideo]);

    const closeCommentsModal = useCallback(() => {
        setIsCommentsModalVisible(false);
    }, []);

    const toggleDescriptionExpansion = useCallback(() => {
        setDescriptionExpanded(prevState => !prevState);
    }, []);

    const onVideoWatched = useCallback(async () => {
        try {
            const response = await apiClient.api.post(`/videos/view/${item.id}`, { userId: currentUserId });
            if (response.status !== 200) throw new Error("Failed to increment view count");
            setViewCount(prev => prev + 1);
        } catch (err) {
            console.error("Erreur lors de l'incrémentation du compteur de vues:", err);
        }
        await handleVideoViewed(item.id);
    }, [item.id, handleVideoViewed, currentUserId]);

    const onVideoWatchedForThreshold = useCallback(async () => {
        await onVideoWatched();
    }, [onVideoWatched]);

    const handlePlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
        if (!status.isLoaded) {
            setVideoLoaded(false);
            setHasError(status.error ? true : false);
            setIsBuffering(false);
            return;
        }

        setVideoLoaded(true);
        setIsBuffering(status.isBuffering);
        setHasError(false);

        if (status.isLoaded && !status.isBuffering && status.isPlaying && !isWatchedRef.current) {
            if (status.positionMillis / status.durationMillis >= 0.5) {
                if (currentUserId) {
                    handleVideoViewed(item.id);
                }
                isWatchedRef.current = true;
            }
        }
    }, [handleVideoViewed, item.id, currentUserId]);

    const handleError = useCallback((error: any) => {
        console.log("Erreur de lecture vidéo:", error);
        setHasError(true);
        setIsBuffering(false);
        setVideoLoaded(false);
    }, []);

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener(state => {
            if (state.isConnected !== null) {
                setNetworkState(state.isConnected ? 'online' : 'offline');
            }
        });
        return () => unsubscribe();
    }, []);

    const renderUserChip = useCallback((user: UserProfile, isCoAuthor: boolean = false) => {
        const profilePhotoSource = (user.photo && user.photo !== 'https://via.placeholder.com/100') ? { uri: user.photo } : DEFAULT_PROFILE_IMAGE;
        const badgeVerifiedSource = VERIFIED_BADGE_IMAGE;

        return (
            <TouchableOpacity
                style={styles.userChip}
                onPress={() => onPressProfile(user.id, user.username)}
            >
                <Image
                    source={profilePhotoSource}
                    style={styles.profilePhotoChip}
                    onError={(e) => console.log("ERREUR CHARGEMENT IMAGE CHIP:", user.id, profilePhotoSource, e.nativeEvent.error)}
                />
                <View style={styles.usernameContainerChip}>
                    <Text style={isCoAuthor ? styles.coAuthorNameChip : styles.userNameChip}>
                        {user.prenom} {user.nom}
                        {isCoAuthor && <Text style={styles.collaboratorLabelInsideChip}> (Collab)</Text>}
                    </Text>
                    {user.badge_verified && (
                        <Image
                            source={badgeVerifiedSource}
                            style={styles.verifiedBadgeChip}
                            onError={(e) => console.log("ERREUR CHARGEMENT BADGE:", e.nativeEvent.error)}
                        />
                    )}
                </View>
            </TouchableOpacity>
        );
    }, [onPressProfile]);

    const isMyVideo = currentUserId && item.utilisateur && currentUserId === item.utilisateur.id;

    return (
        <View style={styles.videoCard}>
            <View style={[styles.videoPlayerContainer, { height: videoCalculatedHeight }]}>
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    onPress={handlePress}
                    activeOpacity={1}
                >
                    {networkState === 'online' ? (
                        <Video
                            ref={videoRef}
                            source={{ uri: videoUrl }}
                            style={styles.video}
                            resizeMode={ResizeMode.COVER}
                            isLooping
                            shouldPlay={isPlaying}
                            useNativeControls={false}
                            posterSource={{ uri: item.thumbnail_url }}
                            onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
                            onError={handleError}
                            posterStyle={{ resizeMode: 'cover' }}
                        />
                    ) : (
                        <View style={styles.messageOverlay}>
                            <Ionicons name="wifi-outline" size={50} color="#fff" />
                            <Text style={styles.messageText}>Aucune connexion internet</Text>
                        </View>
                    )}

                    {(!videoLoaded || isBuffering) && isPlaying && !hasError && (
                         <>
                            <Image source={{ uri: item.thumbnail_url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                            <View style={styles.overlay} />
                            <VideoLoadingAnimation />
                         </>
                    )}

                    {hasError && (
                        <View style={styles.messageOverlay}>
                            <Ionicons name="alert-circle-outline" size={50} color="#fff" />
                            <Text style={styles.messageText}>Erreur de chargement de la vidéo.</Text>
                        </View>
                    )}

                    {!isPlaying && videoLoaded && !hasError && (
                        <View style={styles.playOverlay}>
                            <Ionicons name="play" size={50} color="rgba(255,255,255,0.7)" />
                        </View>
                    )}

                </TouchableOpacity>

                {isSponsored && (
                    <View style={styles.sponsoredBadge}>
                        <Ionicons name="sparkles" size={16} color="#FFD700" />
                        <Text style={styles.sponsoredBadgeText}>Sponsorisé</Text>
                    </View>
                )}

                {item.utilisateur && (
                    <View style={styles.userInfoOverlay}>
                        <View style={styles.userChipsContainer}>
                            {renderUserChip(item.utilisateur)}
                            {coAuthor && renderUserChip(coAuthor, true)}
                        </View>
                    </View>
                )}

                <View style={styles.videoActionsOverlay}>
                    <View style={styles.videoActionsLeft}>
                        <TouchableOpacity style={styles.videoActionButton} onPress={openCommentsModal}>
                            <Ionicons name="chatbox-outline" size={26} color="#fff" style={styles.videoActionIcon} />
                            <Text style={styles.videoActionText}>{commentsCount}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.videoActionButton} onPress={() => onShareVideo(item.url)}>
                            <Ionicons name="share-outline" size={26} color="#fff" style={styles.videoActionIcon} />
                            <Text style={styles.videoActionText}>Partager</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.videoActionButton} onPress={() => onReportVideo(item.id, item.utilisateur?.id)}>
                            <Ionicons name="flag-outline" size={26} color="#ff6b6b" style={styles.videoActionIcon} />
                            <Text style={styles.videoActionText}>Signaler</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <View style={styles.contentSection}>
                <View style={styles.actionsContainer}>
                    {isMyVideo && !isSponsored ? (
                        <TouchableOpacity
                            style={styles.sponsorButton}
                            onPress={() => onSponsorVideo(item.id)}
                        >
                            <Text style={styles.sponsorButtonText}>Sponsoriser</Text>
                        </TouchableOpacity>
                    ) : (
                        isMyVideo && (
                            <TouchableOpacity style={styles.collaborateButton} onPress={() => navigation.navigate('Collaborer', { videoId: item.id })}>
                                <Text style={styles.collaborateButtonText}>Collaborer</Text>
                            </TouchableOpacity>
                        )
                    )}
                </View>
                <View style={styles.descriptionContainer}>
                    <TouchableOpacity onPress={toggleDescriptionExpansion}>
                        <Text style={styles.videoDescription} numberOfLines={descriptionExpanded ? undefined : 4}>
                            {item.utilisateur && <Text style={styles.usernameDescription}>{item.utilisateur.prenom} {item.utilisateur.nom}</Text>}
                            {item.description || ''}
                        </Text>
                        {!descriptionExpanded && item.description && item.description.length > 100 && <Text style={styles.readMoreText}>Voir plus</Text>}
                    </TouchableOpacity>
                </View>
                <View style={styles.metaInfoContainer}>
                    <Text style={styles.viewsText}>{viewCount || 0} vues</Text>
                    <Text style={styles.videoTimestamp}>{new Date(item.date_creation).toLocaleDateString('fr-FR')} à {new Date(item.date_creation).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
            </View>
            <VideoCommentsModal
                visible={isCommentsModalVisible}
                videoId={item.id}
                currentUserId={currentUserId}
                onClose={closeCommentsModal}
                onCommentAdded={onVideoCommentAdded}
                onCommentDeleted={onVideoCommentDeleted}
            />
        </View>
    );
});

export default VideoFeedItem;