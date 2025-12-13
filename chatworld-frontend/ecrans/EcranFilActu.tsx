import apiClient from '../src/apiClient';
moment.locale('fr');
import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator,
    Button, Dimensions, Platform, StatusBar, RefreshControl, Modal,
    TextInput, KeyboardAvoidingView, Image, ScrollView, NativeScrollEvent, NativeSyntheticEvent,
    Alert
} from 'react-native';
import { NativeStackScreenProps, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { TypeNavigation } from '../App';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import 'moment/locale/fr';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { useFeedData } from '../filactu_fonction/useFeedData';
import { useNotifications } from '../filactu_fonction/useNotifications';
import FeedItem from '../filactu_fonction/FeedItem';
import { TikTokPromotionSystem } from '../components/VideophotonotePromotionSystem';
import SuggestedUsersList from '../filactu_fonction/SuggestedUsersList';
import ReportVideoModal from '../filactu_fonction/ReportVideoModal';
import ReportPhotoModal from '../filactu_fonction/ReportPhotoModal';
import SponsorVideoModal from '../filactu_fonction/SponsorVideoModal';
import VideoFullScreenModal from '../components/VideoFullScreenModal';
import ShareVideoModal from '../components/ShareVideoModal';
import FeedSkeleton from '../components/FeedSkeleton';
import CollaborationPhotoModal from '../photo_profil/CollaborationPhotoModal';
import UniversalCommentsModal from '../components/UniversalCommentsModal';
import RatingStars from '../photo_profil/RatingStars';
import { ViewTracker } from '../components/ViewTracker';
import styles, { Colors } from './EcranFilActu.styles';
import { DEFAULT_INITIAL_NUM_TO_RENDER, MAX_VIDEO_HEIGHT_RATIO, VideoItem, PhotoItem, FeedItem as CombinedFeedItem } from '../filactu_fonction/feedConstants';


moment.locale('fr');
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

const tikTokPromotionSystem = new TikTokPromotionSystem();

const formatCount = (count: number) => {
    if (count >= 1000) {
        return (count / 1000).toFixed(1) + 'K';
    }
    return count;
};

// Photo Post Component (Memoized) - Version corrigée avec signalement
const PhotoPostItem = React.memo(({
    item,
    navigation,
    openCommentsModal,
    openCollaborationModal,
    isMyPhoto,
    currentUserId,
    onReportPhoto,
    onPhotoViewIncremented,
    userRating,
    onRatePhoto,
    isSponsored,
    onSponsorPhoto
}: {
    item: PhotoItem,
    navigation: any,
    openCommentsModal: (photoId: string) => void,
    openCollaborationModal: (photoId: string) => void,
    isMyPhoto: boolean,
    currentUserId: string | null,
    onReportPhoto: (photoId: string, creatorId: string | undefined) => void,
    onPhotoViewIncremented: (photoId: string) => void,
    userRating: number | undefined,
    onRatePhoto: (photoId: string, rating: number) => Promise<void>,
    isSponsored?: boolean,
    onSponsorPhoto?: (photoId: string) => void
}) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [imageLoadErrors, setImageLoadErrors] = useState<{ [key: string]: boolean }>({});
    const { width } = Dimensions.get('window');

    const images = React.useMemo(() => {
        const result = (item as any).urls && (item as any).urls.length > 0 ? (item as any).urls : [(item as any).url];
        return result.filter((url: string) => url && url.trim() !== '');
    }, [item.images, (item as any).urls, (item as any).url]);

    const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            setCurrentImageIndex(viewableItems[0].index);
        }
    }, []);

    const viewabilityConfig = {
        itemVisiblePercentThreshold: 50,
    };

    const userProfile = item.utilisateur;
    const coAuthor = (item as any).co_author_id ? {
        id: (item as any).co_author_id,
        nom: (item as any).co_author_nom || '',
        prenom: (item as any).co_author_prenom || '',
        username: (item as any).co_author_username || '',
        photo: (item as any).co_author_photo || null,
        badge_verified: (item as any).co_author_badge_verified !== undefined ? Boolean((item as any).co_author_badge_verified) : true
    } : null;

    // Debug temporaire pour voir les données du co-auteur
    if (coAuthor) {
        console.log('🔍 DEBUG Co-Author:', {
            nom: coAuthor.nom,
            prenom: coAuthor.prenom,
            badge_verified: coAuthor.badge_verified,
            raw_co_author_badge_verified: (item as any).co_author_badge_verified,
            all_co_author_fields: Object.keys(item as any).filter(key => key.startsWith('co_author'))
        });
    }



    // Obtenir le niveau de promotion TikTok
    const promotionLevel = tikTokPromotionSystem.getPromotionLevel(item);
    const scoreBreakdown = tikTokPromotionSystem.getScoreBreakdown(item);

    return (
        <ViewTracker
            itemId={item.id}
            itemType="photo"
            userId={currentUserId}
            onViewIncremented={onPhotoViewIncremented}
            style={styles.photoContainer}
        >
            <View style={styles.photoPost}>
                {/* Header du post avec profil utilisateur et co-auteur */}
                <View style={styles.photoHeader}>
                    <View style={[styles.authorsContainer, {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        paddingLeft: 0,
                        paddingRight: 20
                    }]}>
                        {/* Auteur principal */}
                        <TouchableOpacity
                            style={[styles.profileSection, {
                                flexDirection: 'row',
                                alignItems: 'center',
                                marginRight: 2
                            }]}
                            onPress={() => {
                                if (userProfile?.id) {
                                    navigation.navigate('AutreProfilUtilisateur', { userId: userProfile.id });
                                }
                            }}
                        >
                            <Image
                                source={userProfile?.photo ? { uri: userProfile.photo } : DEFAULT_PROFILE_PHOTO}
                                style={styles.profilePhoto}
                            />
                            <View style={styles.profileInfo}>
                                <View style={styles.nameContainer}>
                                    <Text style={styles.userName}>
                                        {userProfile?.prenom} {userProfile?.nom}
                                    </Text>
                                    {userProfile?.badge_verified && (
                                        <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                                    )}
                                </View>
                                <Text style={styles.postDate}>
                                    {moment(item.date_creation).fromNow()}
                                </Text>
                            </View>
                        </TouchableOpacity>

                        {/* Co-auteur s'il existe */}
                        {coAuthor && (
                            <>
                                <Text style={[styles.collaborationText, { marginHorizontal: 2 }]}>ft.</Text>
                                <TouchableOpacity
                                    style={[styles.coAuthorSection, {
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        marginLeft: -2
                                    }]}
                                    onPress={() => {
                                        if (coAuthor?.id) {
                                            navigation.navigate('AutreProfilUtilisateur', { userId: coAuthor.id });
                                        }
                                    }}
                                >
                                    <Image
                                        source={coAuthor?.photo ? { uri: coAuthor.photo } : DEFAULT_PROFILE_PHOTO}
                                        style={styles.coAuthorPhoto}
                                    />
                                    <Text
                                        style={[styles.coAuthorName, { flexShrink: 1 }]}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        {coAuthor?.prenom} {coAuthor?.nom}
                                    </Text>
                                    {coAuthor?.badge_verified && (
                                        <Image
                                            source={VERIFIED_BADGE}
                                            style={{
                                                width: 16,
                                                height: 16,
                                                marginLeft: 4,
                                                flexShrink: 0
                                            }}
                                        />
                                    )}
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>

                {/* Badge Sponsorisé pour les photos */}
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

                {/* Photos - Carrousel ou image unique */}
                <View style={styles.photoContainer}>
                    {images.length > 1 ? (
                        <ScrollView
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={(event) => {
                                const slideWidth = event.nativeEvent.layoutMeasurement.width;
                                const index = Math.floor(event.nativeEvent.contentOffset.x / slideWidth);
                                setCurrentImageIndex(index);
                            }}
                            style={styles.photoScrollView}
                        >
                            {images.map((imageUrl: string, index: number) => (
                                <Image
                                    key={index}
                                    source={{ uri: imageUrl }}
                                    style={styles.photoImage}
                                    resizeMode="contain"
                                />
                            ))}
                        </ScrollView>
                    ) : (
                        <Image
                            source={{ uri: images[0] }}
                            style={styles.photoImage}
                            resizeMode="contain"
                        />
                    )}

                    {/* Indicateurs de diapositives si plusieurs images */}
                    {images.length > 1 && (
                        <View style={styles.pagination}>
                            {images.map((_: string, index: number) => (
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

                {/* Système de notation avec étoiles (remplacé par RatingStars) */}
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

                {/* Actions (commentaires, partage, etc.) - Style EcranDetailPhoto */}
                <View style={styles.footer}>
                    <View style={styles.actions}>
                        <View style={styles.actionItem}>
                            <Ionicons name="eye-outline" size={24} color="#fff" />
                            <Text style={styles.actionCount}>{formatCount(item.view_count || 0)}</Text>
                        </View>

                        <TouchableOpacity
                            style={styles.actionItem}
                            onPress={() => openCommentsModal(item.id)}
                        >
                            <Ionicons name="chatbox-outline" size={24} color="#fff" />
                            <Text style={styles.actionCount}>{formatCount(item.comment_count || 0)}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionItem}
                            onPress={() => onReportPhoto(item.id, userProfile?.id)}
                        >
                            <Ionicons name="flag-outline" size={24} color="#fff" />
                            <Text style={styles.actionCount}>Signaler</Text>
                        </TouchableOpacity>

                        {isMyPhoto && (
                            <TouchableOpacity
                                style={styles.actionItem}
                                onPress={() => openCollaborationModal(item.id)}
                            >
                                <Ionicons name="people-outline" size={24} color="#fff" />
                            </TouchableOpacity>
                        )}
                        
                        {/* Bouton sponsoriser */}
                        {isMyPhoto && !isSponsored && onSponsorPhoto && (
                            <TouchableOpacity
                                style={styles.actionItem}
                                onPress={() => onSponsorPhoto(item.id)}
                            >
                                <Ionicons name="star-outline" size={24} color="#FFD700" />
                                <Text style={styles.actionCount}>Sponsoriser</Text>
                            </TouchableOpacity>
                        )}
                        
                        {isMyPhoto && isSponsored && (
                            <View style={styles.actionItem}>
                                <Ionicons name="star" size={24} color="#FFD700" />
                                <Text style={[styles.actionCount, { color: '#FFD700' }]}>Sponsorisée</Text>
                            </View>
                        )}
                    </View>

                    {/* Description */}
                    {item.description && (
                        <Text style={styles.description} numberOfLines={2}>
                            <Text style={styles.usernameInDesc}>
                                {userProfile?.prenom} {userProfile?.nom}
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
        </ViewTracker>
    );
});

const EcranFilActu = ({ navigation }: NativeStackScreenProps<TypeNavigation, any>) => {
    // Remplacé 'session' par 'user' et 'token' du hook useAuth
    const { user, token, logout } = useAuth();
    const {
        feedItems,
        loadingInitial,
        loadingMoreItems,
        refreshing,
        error,
        currentUserId,
        hasMoreItems,
        suggestedUsers,
        loadingSuggestions,
        fetchMoreItems,
        onRefresh,
        handleFollow,
        handleItemViewed,
        setFeedItems,
    } = useFeedData();
    const { hasUnreadNotifications, unreadCount, handleNotificationsPress } = useNotifications(currentUserId);
    const flatListRef = useRef<FlatList<CombinedFeedItem>>(null);
    const [showFullScreenVideo, setShowFullScreenVideo] = useState(false);
    const [fullScreenVideoUrl, setFullScreenVideoUrl] = useState<string | null>(null);
    const [fullScreenVideoId, setFullScreenVideoId] = useState<string | null>(null);
    const [fullScreenVideoOnWatchedFunc, setFullScreenVideoOnWatchedFunc] = useState<((id: string) => Promise<void>) | null>(null);
    const [showShareModal, setShowShareModal] = useState(false);
    const [videoUrlToShare, setVideoUrlToShare] = useState<string | null>(null);
    const [showReportOptions, setShowReportOptions] = useState(false);
    const [videoToReportId, setVideoToReportId] = useState<string | null>(null);
    const [videoToReportCreatorId, setVideoToReportCreatorId] = useState<string | null>(null);
    const [showReportPhotoModal, setShowReportPhotoModal] = useState(false);
    const [photoToReportId, setPhotoToReportId] = useState<string | null>(null);
    const [photoToReportCreatorId, setPhotoToReportCreatorId] = useState<string | null>(null);
    const [showSponsorModal, setShowSponsorModal] = useState(false);
    const [videoToSponsorId, setVideoToSponsorId] = useState<string | null>(null);
    const [sponsorItemType, setSponsorItemType] = useState<'video' | 'photo'>('video');
    const [showCollaborationModal, setShowCollaborationModal] = useState(false);
    const [selectedPhotoForCollab, setSelectedPhotoForCollab] = useState('');
    const [activeVideoIdOnScreen, setActiveVideoIdOnScreen] = useState<string | null>(null);
    const [isScrolling, setIsScrolling] = useState(false);
    const [activeItemIndex, setActiveItemIndex] = useState(0);
    const scrollTimeout = useRef<NodeJS.Timeout | null>(null);

    // UniversalCommentsModal states
    const [showUniversalCommentsModal, setShowUniversalCommentsModal] = useState(false);
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
    const [selectedItemType, setSelectedItemType] = useState<'photo' | 'video'>('photo');
    const [selectedItemAuthorId, setSelectedItemAuthorId] = useState<string | undefined>(undefined);


        // Notation utilisateur locale persistante
        const [userRatings, setUserRatings] = useState<{ [photoId: string]: number }>({});
        // Charger la note utilisateur pour chaque photo du feed
        const loadUserRatings = useCallback(async (photos: PhotoItem[]) => {
            if (!currentUserId) return;
            const ratings: { [photoId: string]: number } = {};
            await Promise.all(photos.map(async (photo) => {
                try {
                    const res = await apiClient.get(`/photos/${photo.id}/user-rating?userId=${currentUserId}`);
                    if (res.data && typeof res.data.rating === 'number') {
                        ratings[photo.id] = res.data.rating;
                    }
                } catch {}
            }));
            setUserRatings(ratings);
        }, [currentUserId]);

        // Fonction de vote persistante
    const onRatePhoto = useCallback(async (photoId: string, rating: number): Promise<void> => {
            if (userRatings[photoId] !== undefined) {
                Alert.alert('Déjà noté', 'Vous avez déjà noté cette photo.');
                return;
            }
            try {
                await apiClient.post(`/photos/${photoId}/rate`, { rating, userId: currentUserId });
                setUserRatings(prev => ({ ...prev, [photoId]: rating }));
                setFeedItems(prevItems => prevItems.map(item => {
                    if (item.id === photoId && item.type === 'photo') {
                        // Incrémente localement la note et le nombre de votes
                        const prevTotal = Number(item.total_rating) || 0;
                        const prevCount = Number(item.rating_count) || 0;
                        return {
                            ...item,
                            total_rating: prevTotal + rating,
                            rating_count: prevCount + 1,
                        };
                    }
                    return item;
                }));
            } catch (e) {
                Alert.alert('Erreur', "Impossible d'enregistrer la note");
            }
        }, [currentUserId, setFeedItems]);

        // Charger les notes utilisateur à chaque chargement du feed
        useEffect(() => {
            const photos = feedItems.filter(item => item.type === 'photo') as PhotoItem[];
            if (photos.length > 0) {
                loadUserRatings(photos);
            }
        }, [feedItems, loadUserRatings]);

    const handleNavigateToProfile = useCallback((userId: string, username?: string | null) => {
        if (!userId) return;
        navigation.navigate('AutreProfilUtilisateur', { userId: userId, username: username ?? undefined });
    }, [navigation]);

    const handlePressVideoFullScreen = useCallback((videoUrl: string, videoId: string, onVideoWatchedForThresholdCallback: (id: string) => Promise<void>) => {
        setFullScreenVideoUrl(videoUrl);
        setFullScreenVideoId(videoId);
        setFullScreenVideoOnWatchedFunc(() => onVideoWatchedForThresholdCallback);
        setShowFullScreenVideo(true);
        setActiveVideoIdOnScreen(null);
    }, []);

    const handleCloseFullScreenVideo = useCallback(() => {
        setShowFullScreenVideo(false);
        setFullScreenVideoUrl(null);
        setFullScreenVideoId(null);
        setFullScreenVideoOnWatchedFunc(null);
    }, []);

    const handleShareVideo = useCallback((videoUrl: string) => {
        setVideoUrlToShare(videoUrl);
        setShowShareModal(true);
    }, []);

    const handleCloseShareModal = useCallback(() => {
        setShowShareModal(false);
        setVideoUrlToShare(null);
    }, []);

    const handleReportVideo = useCallback((videoId: string, creatorId: string | undefined) => {
        setVideoToReportId(videoId);
        setVideoToReportCreatorId(creatorId || null);
        setShowReportOptions(true);
    }, []);

    const handleCloseReportModal = useCallback(() => {
        setShowReportOptions(false);
        setVideoToReportId(null);
        setVideoToReportCreatorId(null);
    }, []);

    const handleReportPhoto = useCallback((photoId: string, creatorId: string | undefined) => {
        setPhotoToReportId(photoId);
        setPhotoToReportCreatorId(creatorId || null);
        setShowReportPhotoModal(true);
    }, []);

    const handleCloseReportPhotoModal = useCallback(() => {
        setShowReportPhotoModal(false);
        setPhotoToReportId(null);
        setPhotoToReportCreatorId(null);
    }, []);

    const onPhotoViewIncremented = useCallback((photoId: string) => {
        setFeedItems(prevItems =>
            prevItems.map(item =>
                item.id === photoId && item.type === 'photo'
                    ? { ...item, view_count: (item.view_count || 0) + 1 } as PhotoItem
                    : item
            )
        );
    }, [setFeedItems]);

    const handleSponsorVideo = useCallback((videoId: string) => {
        setVideoToSponsorId(videoId);
        setSponsorItemType('video');
        setShowSponsorModal(true);
    }, []);

    const handleSponsorPhoto = useCallback((photoId: string) => {
        // Utiliser la même modal pour les photos
        setVideoToSponsorId(photoId); // On réutilise la même variable
        setSponsorItemType('photo');
        setShowSponsorModal(true);
    }, []);

    const handleCloseSponsorModal = useCallback(() => {
        setShowSponsorModal(false);
        setVideoToSponsorId(null);
    }, []);

    const handleSponsorSuccess = useCallback((sponsoredItemId: string) => {
        setFeedItems(prevItems => prevItems.map(item =>
            item.id === sponsoredItemId ? { ...item, is_sponsored: true } : item
        ));
        Alert.alert("Succès", "Votre contenu a été sponsorisé avec succès ! Il sera bientôt visible comme sponsorisé.");
    }, [setFeedItems]);

    const handleCommentsVideo = useCallback((videoId: string) => {
        const videoItem = feedItems.find(item => item.id === videoId && item.type === 'video') as VideoItem;
        setSelectedItemId(videoId);
        setSelectedItemType('video');
        setSelectedItemAuthorId(videoItem?.utilisateur_id);
        setShowUniversalCommentsModal(true);
    }, [feedItems]);


    const onVideoCommentAdded = useCallback((videoId: string) => {
        setFeedItems(prevItems => prevItems.map(item => {
            if (item.id === videoId && 'comment_count' in item) {
                const currentCount = Number(item.comment_count) || 0;
                return { ...item, comment_count: currentCount + 1 };
            }
            return item;
        }));
    }, [setFeedItems]);

    const onVideoCommentDeleted = useCallback((videoId: string) => {
        setFeedItems(prevItems => prevItems.map(item => {
            if (item.id === videoId && 'comment_count' in item) {
                const currentCount = Number(item.comment_count) || 0;
                return { ...item, comment_count: Math.max(0, currentCount - 1) };
            }
            return item;
        }));
    }, [setFeedItems]);

    const openCommentsPhotoModal = (photoId: string) => {
        console.log('🚀 Opening comments modal for photo:', photoId);
        const photoItem = feedItems.find(item => item.id === photoId && item.type === 'photo') as PhotoItem;
        console.log('📷 Found photo item:', photoItem ? 'Yes' : 'No', photoItem?.utilisateur_id);
        setSelectedItemId(photoId);
        setSelectedItemType('photo');
        setSelectedItemAuthorId(photoItem?.utilisateur_id);
        setShowUniversalCommentsModal(true);
        console.log('✅ Modal state updated');
    };

    const closeCommentsPhotoModal = () => {
        setShowUniversalCommentsModal(false);
        setSelectedItemId(null);
        setSelectedItemAuthorId(undefined);
    };

    const openCollaborationModal = useCallback((photoId: string) => {
        setSelectedPhotoForCollab(photoId);
        setShowCollaborationModal(true);
    }, []);


    const onUniversalCommentAdded = useCallback((itemId: string, itemType: 'photo' | 'video') => {
        console.log('📈 onUniversalCommentAdded called for itemId:', itemId, 'itemType:', itemType);
        // ✅ CORRECTION INTELLIGENTE: Incrément local pour UI réactive
        setFeedItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId && 'comment_count' in item) {
                    const currentCount = Number(item.comment_count) || 0;
                    const newCount = currentCount + 1;
                    console.log('📊 Updating comment count for item:', itemId, 'from', item.comment_count, 'to', newCount);
                    return { ...item, comment_count: newCount };
                }
                return item;
            })
        );
    }, [setFeedItems]);

    const onUniversalCommentDeleted = useCallback((itemId: string, itemType: 'photo' | 'video') => {
        setFeedItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId && 'comment_count' in item) {
                    const currentCount = Number(item.comment_count) || 0;
                    const newCount = Math.max(0, currentCount - 1);
                    return { ...item, comment_count: newCount };
                }
                return item;
            })
        );
    }, [setFeedItems]);

    const handleScrollEnd = useCallback(() => {
        if (scrollTimeout.current) {
            clearTimeout(scrollTimeout.current);
        }
        scrollTimeout.current = setTimeout(() => {
            setIsScrolling(false);
        }, 100);
    }, []);

    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {
        if (showFullScreenVideo || isScrolling) {
            setActiveVideoIdOnScreen(null);
            return;
        }
        if (viewableItems.length > 0) {
            const firstVisibleItem = viewableItems[0];
            if (firstVisibleItem.item.type === 'video') {
                setActiveVideoIdOnScreen(firstVisibleItem.item.id);
            } else {
                setActiveVideoIdOnScreen(null);
            }
            setActiveItemIndex(firstVisibleItem.index);
        }
    }).current;

    const handleNavigateToNotifications = useCallback(() => {
        handleNotificationsPress();
        navigation.navigate('Notifications');
    }, [navigation, handleNotificationsPress]);

    // Arrêter toutes les vidéos quand on quitte la page
    useFocusEffect(
        useCallback(() => {
            // Quand la page est focus, ne rien faire de spécial
            return () => {
                // Cleanup: Quand on quitte la page, arrêter toutes les vidéos
                setActiveVideoIdOnScreen(null);
            };
        }, [])
    );

    const MemoizedListHeader = memo(() => {
        return (
            <>
                <View style={styles.topSection}>
                    <Text style={styles.title}>Fil d'actualité</Text>
                    <Text style={styles.subtitle}>Découvrez les dernières publications !</Text>
                    <View style={styles.topButtonContainer}>
                        <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('Abonnement')}>
                            <Ionicons name="people-outline" size={20} color={styles.topButtonText.color} />
                            <Text style={styles.topButtonText}>abonnée à</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('VotreECommerce')}>
                            <Ionicons name="cart-outline" size={20} color={styles.topButtonText.color} />
                            <Text style={styles.topButtonText}>E-commerce</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('Stories')}>
                            <Ionicons name="bookmarks-outline" size={20} color={styles.topButtonText.color} />
                            <Text style={styles.topButtonText}>Stories</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.topButton} onPress={handleNavigateToNotifications}>
                            <View>
                                <Ionicons name="notifications-outline" size={20} color={styles.topButtonText.color} />
                                {unreadCount > 0 && (
                                    <View style={styles.notificationBadge}>
                                        <Text style={styles.notificationBadgeText}>
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </Text>
                                    </View>
                                )}
                            </View>
                            <Text style={styles.topButtonText}>Notifications</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                <SuggestedUsersList
                    suggestedUsers={suggestedUsers}
                    loadingSuggestions={loadingSuggestions}
                    onFollowUser={handleFollow}
                    navigation={navigation}
                />
            </>
        );
    });

    const renderListFooter = () => {
        if (!loadingMoreItems && !hasMoreItems) return null;
        return (
            <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color="#0095F6" />
                <Text style={styles.loadingText}>Chargement de plus de contenu...</Text>
            </View>
        );
    };

    if (loadingInitial && feedItems.length === 0) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
                <View style={styles.listContainer}>
                    <MemoizedListHeader />
                    <FeedSkeleton />
                </View>
            </View>
        );
    }

    if (error && feedItems.length === 0 && !loadingInitial) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>{error}</Text>
                <Button title="Réessayer" onPress={onRefresh} color="#0095F6" />
            </View>
        );
    }

    const renderItem = ({ item, index }: { item: CombinedFeedItem, index: number }) => {
        if (item.type === 'video') {
            const videoItem = item as VideoItem;
            return (
                <FeedItem
                    item={videoItem}
                    currentUserId={currentUserId}
                    navigation={navigation as any}
                    activeItemIdOnScreen={activeVideoIdOnScreen}
                    handleItemViewed={handleItemViewed}
                    onCommentAdded={onVideoCommentAdded}
                    onCommentDeleted={onVideoCommentDeleted}
                    onShareItem={handleShareVideo}
                    onReportItem={handleReportVideo}
                    onPressFullScreenVideo={handlePressVideoFullScreen}
                    isSponsored={!!videoItem.is_sponsored}
                    onSponsorItem={handleSponsorVideo}
                    preload={Math.abs(index - activeItemIndex) <= 2}
                    onCommentItem={() => handleCommentsVideo(videoItem.id)}
                    onPressProfile={handleNavigateToProfile}
                />
            );
        } else if (item.type === 'photo') {
            const photoItem = item as PhotoItem;
            return (
                <PhotoPostItem
                    item={photoItem}
                    navigation={navigation as any}
                    openCommentsModal={openCommentsPhotoModal}
                    openCollaborationModal={openCollaborationModal}
                    isMyPhoto={photoItem.utilisateur_id === user?.id}
                    currentUserId={user?.id || null}
                    onReportPhoto={handleReportPhoto}
                    onPhotoViewIncremented={onPhotoViewIncremented}
                    userRating={userRatings[photoItem.id]}
                    onRatePhoto={onRatePhoto}
                    isSponsored={!!photoItem.is_sponsored}
                    onSponsorPhoto={handleSponsorPhoto}
                />
            );
        }
        return null;
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#F5F5F5" />
            {feedItems.length > 0 ? (
                <View style={styles.listContainer}>
                    <FlatList
                        ref={flatListRef}
                        data={feedItems}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        showsVerticalScrollIndicator={false}
                        ListHeaderComponent={<MemoizedListHeader />}
                        ListEmptyComponent={null}
                        onEndReached={() => {
                            if (!loadingMoreItems && hasMoreItems && !refreshing) {
                                fetchMoreItems();
                            }
                        }}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={renderListFooter}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={onRefresh}
                                tintColor="#0095F6"
                                title="Rafraîchissement..."
                                titleColor="#0095F6"
                            />
                        }
                        initialNumToRender={DEFAULT_INITIAL_NUM_TO_RENDER}
                        maxToRenderPerBatch={5}
                        windowSize={10}
                        removeClippedSubviews={true}
                        updateCellsBatchingPeriod={50}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={{
                            itemVisiblePercentThreshold: 50
                        }}
                        onScrollBeginDrag={() => setIsScrolling(true)}
                        onScrollEndDrag={handleScrollEnd}
                        onMomentumScrollBegin={() => setIsScrolling(true)}
                        onMomentumScrollEnd={handleScrollEnd}
                    />
                </View>
            ) : (
                <View style={styles.listContainer}>
                    <MemoizedListHeader />
                    <FeedSkeleton />
                </View>
            )}

            <UniversalCommentsModal
                visible={showUniversalCommentsModal}
                onClose={closeCommentsPhotoModal}
                itemId={selectedItemId}
                itemType={selectedItemType}
                itemAuthorId={selectedItemAuthorId}
                onCommentAdded={onUniversalCommentAdded}
                onCommentDeleted={onUniversalCommentDeleted}
                    navigation={navigation as any}
            />
            <CollaborationPhotoModal
                visible={showCollaborationModal}
                photoId={selectedPhotoForCollab}
                currentUserId={user?.id || null}
                onClose={() => setShowCollaborationModal(false)}
            />
            <ReportVideoModal
                visible={showReportOptions}
                videoId={videoToReportId}
                creatorId={videoToReportCreatorId}
                currentUserId={currentUserId}
                onClose={handleCloseReportModal}
            />

            <ReportPhotoModal
                visible={showReportPhotoModal}
                photoId={photoToReportId}
                creatorId={photoToReportCreatorId}
                currentUserId={currentUserId}
                onClose={handleCloseReportPhotoModal}
            />

            <VideoFullScreenModal
                visible={showFullScreenVideo}
                videoUrl={fullScreenVideoUrl}
                videoId={fullScreenVideoId}
                onClose={handleCloseFullScreenVideo}
                onVideoWatchedForThreshold={fullScreenVideoOnWatchedFunc || handleItemViewed}
            />
            <ShareVideoModal
                visible={showShareModal}
                onClose={handleCloseShareModal}
                videoUrl={videoUrlToShare}
                currentUserId={currentUserId}
            />
            <SponsorVideoModal
                visible={showSponsorModal}
                onClose={handleCloseSponsorModal}
                videoId={videoToSponsorId}
                onSponsorSuccess={handleSponsorSuccess}
                itemType={sponsorItemType}
            />
        </View>
    );
};

export default EcranFilActu;