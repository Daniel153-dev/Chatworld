import React, { useState, useCallback, useRef, useEffect, memo } from 'react';
import { View, Text, TouchableOpacity, Image, Dimensions, StyleSheet, FlatList, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import NetInfo from '@react-native-community/netinfo';
import VideoLoadingAnimation from './VideoLoadingAnimation';
import styles, { Colors } from '../ecrans/EcranFilActu.styles';
import VideoCommentsModal from './VideoCommentsModal';
import RatingGauge from '../photo_profil/RatingGauge';
import { VideoItem, UserProfile, MAX_VIDEO_HEIGHT_RATIO, PhotoItem, DEFAULT_PROFILE_IMAGE, VERIFIED_BADGE_IMAGE } from './feedConstants';
import { ViewTracker } from '../components/ViewTracker';
import { useVideoViewTracking } from '../hooks/useVideoViewTracking';

export type FeedItem = VideoItem | PhotoItem;

interface FeedItemProps {
    item: FeedItem;
    currentUserId: string | null;
    navigation: StackNavigationProp<TypeNavigation, 'FilActu'>;
    activeItemIdOnScreen: string | null;
    handleItemViewed: (itemId: string) => Promise<void>;
    onCommentAdded: (itemId: string) => void;
    onCommentDeleted: (itemId: string) => void;
    onShareItem?: (url: string) => void;
    onReportItem?: (itemId: string, creatorId: string | undefined) => void;
    onPressFullScreenVideo: (videoUrl: string, videoId: string, onVideoWatchedForThresholdCallback: (id: string) => Promise<void>) => void;
    isSponsored: boolean;
    onSponsorItem: (itemId: string) => void;
    preload: boolean;
    onCommentItem?: () => void;
    onPressProfile: (userId: string, username?: string | null) => void;
}

const FeedItem = memo(({
    item,
    currentUserId,
    navigation,
    activeItemIdOnScreen,
    handleItemViewed,
    onCommentAdded,
    onCommentDeleted,
    onShareItem,
    onReportItem,
    onPressFullScreenVideo,
    isSponsored,
    onSponsorItem,
    preload,
    onCommentItem,
    onPressProfile,
}: FeedItemProps) => {
    const [isCommentsModalVisible, setIsCommentsModalVisible] = useState<boolean>(false);
    const [descriptionExpanded, setDescriptionExpanded] = useState<boolean>(false);
    const [coAuthor, setCoAuthor] = useState<UserProfile | null>(null);
    const videoRef = useRef<Video>(null);
    const isWatchedRef = useRef(false);
    const [isBuffering, setIsBuffering] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [networkState, setNetworkState] = useState<'online' | 'offline'>('online');
    const [videoLoaded, setVideoLoaded] = useState(false);
    const [viewCount, setViewCount] = useState(('view_count' in item) ? item.view_count || 0 : 0);
    const [carouselIndex, setCarouselIndex] = useState(0);

    const isPlaying = activeItemIdOnScreen === item.id && item.type === 'video';

    // Hook spécialisé pour le tracking des vues vidéo
    useVideoViewTracking({
        videoId: item.type === 'video' ? item.id : '',
        userId: currentUserId,
        isPlaying: isPlaying && item.type === 'video',
        onViewIncremented: (videoId) => {
            console.log(`🎬 Vue vidéo incrémentée dans FeedItem: ${videoId}`);
            setViewCount(prevCount => prevCount + 1);
        }
    });

    const getOptimizedVideoUrl = useCallback((videoUrl?: string) => {
        if (!videoUrl) {
            console.warn('⚠️ videoUrl is undefined in getOptimizedVideoUrl');
            return '';
        }
        if (videoUrl.includes('cloudinary')) {
            return videoUrl;
        }
        // Pour Wasabi ou autres URLs, retourner telle quelle
        return videoUrl;
    }, []);

    useEffect(() => {
        const fetchAndSetCoAuthor = async () => {
            // Chercher co_auteur d'abord (format structuré)
            let coAuthorInfo = ('co_auteur' in item) ? item.co_auteur : null;

            // Si pas trouvé, créer à partir des données plates de l'API
            if (!coAuthorInfo && (item as any).co_author_id) {
                coAuthorInfo = {
                    id: (item as any).co_author_id,
                    nom: (item as any).co_author_nom || '',
                    prenom: (item as any).co_author_prenom || '',
                    username: (item as any).co_author_username || '',
                    photo: (item as any).co_author_photo || null,
                    badge_verified: (item as any).co_author_badge_verified !== undefined ? Boolean((item as any).co_author_badge_verified) : true
                };
            }

            if (coAuthorInfo) {
                setCoAuthor(coAuthorInfo as UserProfile);
            } else {
                setCoAuthor(null);
            }
        };

        fetchAndSetCoAuthor();
    }, [item]);

    useEffect(() => {
        if (item.type !== 'video' || !videoRef.current) return;
        if (isPlaying) {
            videoRef.current.playAsync().catch(e => console.error("Erreur de lecture vidéo:", e));
        } else {
            videoRef.current.pauseAsync().catch(e => console.error("Erreur de pause vidéo:", e));
        }
    }, [isPlaying, item.type]);

    useEffect(() => {
        if (item.type !== 'video' || !videoRef.current) return;
        console.log('🎬 FeedItem video URL debug:', { itemUrl: item.url, itemType: item.type, itemId: item.id });
        const videoUrl = getOptimizedVideoUrl(item.url);
        if (preload) {
            videoRef.current.loadAsync({ uri: videoUrl }, {}, false).catch(e => console.error("Erreur de préchargement:", e));
        } else {
            videoRef.current.unloadAsync().catch(e => console.error("Erreur de déchargement:", e));
        }
    }, [preload, item.type, getOptimizedVideoUrl, item]);

    const screenWidth = Dimensions.get('window').width;
    let itemCalculatedHeight = screenWidth;

    if (item.type === 'video') {
        if (item.width && item.height && item.height > 0 && item.width > 0) {
            const aspectRatioHeight = screenWidth * (item.height / item.width);
            itemCalculatedHeight = Math.min(aspectRatioHeight, screenWidth * MAX_VIDEO_HEIGHT_RATIO);
        } else {
            itemCalculatedHeight = screenWidth * MAX_VIDEO_HEIGHT_RATIO;
        }
    }

    const commentsCount = ('comment_count' in item) ? item.comment_count || 0 : 0;

    const openCommentsModal = useCallback(() => {
        if (onCommentItem) {
            onCommentItem();
        } else {
            setIsCommentsModalVisible(true);
        }
    }, [onCommentItem]);

    const closeCommentsModal = useCallback(() => {
        setIsCommentsModalVisible(false);
    }, []);

    const toggleDescriptionExpansion = useCallback(() => {
        setDescriptionExpanded(prevState => !prevState);
    }, []);

    const onVideoWatched = useCallback(async () => {
        // Cette fonction est maintenant gérée par useVideoViewTracking
        // On garde juste pour la compatibilité mais elle ne fait rien
        console.log(`📝 onVideoWatched appelé pour ${item.id} (géré par useVideoViewTracking maintenant)`);
        await handleItemViewed(item.id);
    }, [item, handleItemViewed]);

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
                    handleItemViewed(item.id);
                }
                isWatchedRef.current = true;
            }
        }
    }, [handleItemViewed, item.id, currentUserId]);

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

    const isMyItem = currentUserId && item.utilisateur && currentUserId === item.utilisateur.id;

    const onCarouselScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const newIndex = Math.floor(event.nativeEvent.contentOffset.x / screenWidth);
        if (newIndex !== carouselIndex) {
            setCarouselIndex(newIndex);
        }
    }, [carouselIndex]);

    return (
        <View style={styles.postItemContainer}>
            <View style={styles.authorsContainer}>
                {item.utilisateur && (
                    <>
                        {/* Utilisateur principal */}
                        <TouchableOpacity
                            style={styles.profileSection}
                            onPress={() => onPressProfile(item.utilisateur.id, item.utilisateur.username)}
                        >
                            <Image
                                source={item.utilisateur.photo ? { uri: item.utilisateur.photo } : DEFAULT_PROFILE_IMAGE}
                                style={styles.profilePhoto}
                            />
                            <View style={styles.profileInfo}>
                                <View style={styles.nameContainer}>
                                    <Text style={styles.userName}>{item.utilisateur.prenom} {item.utilisateur.nom}</Text>
                                    {item.utilisateur.badge_verified && (
                                        <Image
                                            source={VERIFIED_BADGE_IMAGE}
                                            style={styles.verifiedBadge}
                                        />
                                    )}
                                </View>
                                <Text style={styles.postDate}>
                                    {new Date(item.date_creation).toLocaleDateString('fr-FR')} à {new Date(item.date_creation).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {/* Co-auteur s'il existe */}
                        {coAuthor && (
                            <>
                                <Text style={styles.collaborationText}>ft.</Text>
                                <TouchableOpacity
                                    style={styles.coAuthorSection}
                                    onPress={() => onPressProfile(coAuthor.id, coAuthor.username)}
                                >
                                    <Image
                                        source={coAuthor.photo ? { uri: coAuthor.photo } : DEFAULT_PROFILE_IMAGE}
                                        style={styles.coAuthorPhoto}
                                    />
                                    <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
                                        <Text style={[styles.coAuthorName, { flexShrink: 1 }]} numberOfLines={1} ellipsizeMode="tail">
                                            {coAuthor.prenom} {coAuthor.nom}
                                        </Text>
                                        {coAuthor.badge_verified && (
                                            <Image
                                                source={VERIFIED_BADGE_IMAGE}
                                                style={{
                                                    width: 16,
                                                    height: 16,
                                                    marginLeft: 4,
                                                    flexShrink: 0
                                                }}
                                            />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            </>
                        )}
                    </>
                )}
            </View>

            {/* Badge Sponsorisé */}
            {isSponsored && (
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: 'rgba(255, 215, 0, 0.15)',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 6,
                    marginHorizontal: 15,
                    marginTop: 8,
                    marginBottom: 8,
                    alignSelf: 'flex-start',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 215, 0, 0.3)',
                }}>
                    <Ionicons name="star" size={14} color="#FFD700" />
                    <Text style={styles.sponsoredText}>Sponsorisé</Text>
                </View>
            )}

            {item.type === 'video' ? (
                <View style={[styles.videoPlayerContainer, { height: itemCalculatedHeight }]}>
                        {networkState === 'online' ? (
                            <Video
                                ref={videoRef}
                                source={{ uri: getOptimizedVideoUrl(item.url) }}
                                style={StyleSheet.absoluteFill}
                                resizeMode={ResizeMode.COVER}
                                isLooping
                                shouldPlay={isPlaying}
                                isMuted={false}
                                volume={isPlaying ? 1.0 : 0.0}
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
                                <View style={styles.darkOverlay} />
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
                </View>
            ) : (
                <ViewTracker
                    itemId={item.id}
                    itemType="photo"
                    userId={currentUserId}
                    onViewIncremented={(photoId) => {
                        // Mettre à jour le compteur de vues dans l'UI
                        console.log(`Vue incrémentée pour la photo ${photoId}`);
                        setViewCount(prevCount => prevCount + 1);
                    }}
                    style={styles.carouselContainer}
                >
                    <FlatList
                        data={item.images || []}
                        renderItem={({ item: imageUri }) => (
                            <View style={styles.imageWrapper}>
                                <Image
                                    source={{ uri: imageUri }}
                                    style={styles.postImage}
                                />
                            </View>
                        )}
                        keyExtractor={(_, index) => index.toString()}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onScroll={onCarouselScroll}
                        scrollEventThrottle={16}
                    />
                    {item.images && item.images.length > 1 && (
                        <View style={styles.paginationContainer}>
                            {(item.images || []).map((_, index) => (
                                <View
                                    key={index}
                                    style={[
                                        styles.paginationDot,
                                        { backgroundColor: index === carouselIndex ? '#fff' : 'rgba(255,255,255,0.5)' }
                                    ]}
                                />
                            ))}
                        </View>
                    )}
                </ViewTracker>
            )}

            <View style={styles.postDetailsContainer}>
                <View style={styles.actionRow}>
                    <View style={styles.actionGroup}>
                        <View style={styles.actionItem}>
                            <Ionicons name="eye-outline" size={24} color={Colors.primaryText} />
                            <Text style={styles.actionCount}>{viewCount || 0}</Text>
                        </View>
                        <TouchableOpacity style={styles.actionItem} onPress={openCommentsModal}>
                            <Ionicons name="chatbox-outline" size={24} color={Colors.primaryText} />
                            <Text style={styles.actionCount}>{commentsCount}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionItem} onPress={() => onShareItem && onShareItem(item.type === 'video' ? item.url : (item.type === 'photo' && item.images && item.images[0]) || '')}>
                            <Ionicons name="share-outline" size={24} color={Colors.primaryText} />
                            <Text style={styles.actionCount}>Partager</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionItem} onPress={() => onReportItem && onReportItem(item.id, item.utilisateur?.id)}>
                            <Ionicons name="flag-outline" size={24} color="#ff6b6b" />
                            <Text style={styles.actionCount}>Signaler</Text>
                        </TouchableOpacity>
                    </View>
                    {item.type === 'photo' && (
                        <RatingGauge
                            photoId={item.id}
                            initialTotalRating={('total_rating' in item) ? item.total_rating || 0 : 0}
                            initialRatingCount={('rating_count' in item) ? item.rating_count || 0 : 0}
                        />
                    )}
                </View>
                <Text style={styles.description} numberOfLines={descriptionExpanded ? undefined : 3}>
                    {item.description || ''}
                </Text>
                {item.description && item.description.length > 100 && (
                    <TouchableOpacity onPress={toggleDescriptionExpansion}>
                        <Text style={styles.readMoreText}>{descriptionExpanded ? 'Voir moins' : 'Voir plus'}</Text>
                    </TouchableOpacity>
                )}
                <View style={styles.metaInfoContainer}>
                    <Text style={styles.dateText}>{new Date(item.date_creation).toLocaleDateString('fr-FR')} à {new Date(item.date_creation).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
            </View>
            {!onCommentItem && (
                <VideoCommentsModal
                    visible={isCommentsModalVisible}
                    videoId={item.id}
                    currentUserId={currentUserId}
                    videoAuthorId={item.utilisateur_id}
                    onClose={closeCommentsModal}
                    onCommentAdded={onCommentAdded}
                    onCommentDeleted={onCommentDeleted}
                />
            )}
        </View>
    );
});

export default FeedItem;