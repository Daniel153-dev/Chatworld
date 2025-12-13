import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    Image,
    TouchableOpacity,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Dimensions,
    TouchableWithoutFeedback,
    Animated,
    StyleSheet,
    Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Video, ResizeMode, AVPlaybackStatus, AVPlaybackStatusSuccess } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { AppStyles } from '../ecrans/StoriesStyles';
import { UserProfile, StoryItem } from './interfaces';
import { useNavigation } from '@react-navigation/native';
import { useStoryActions } from './useStoryActions';
import { useStripe } from '@stripe/stripe-react-native';
import badgeBleu from '../assets/badge_bleu.png'; 
import defaultProfileImage from '../assets/default.png';

dayjs.extend(relativeTime);

const { width, height } = Dimensions.get('window');
const STORY_DURATION = 5000;

interface StoryViewerModalProps {
    isVisible: boolean;
    onClose: () => void;
    myProfile: UserProfile | null;
    recordStoryView: (storyId: string) => Promise<void>;
    storyViewsCount: Map<string, number>;
    initialUser: UserProfile | null;
    initialStories: StoryItem[];
    initialIndex: number;
}

interface StoryContentProps {
    story: StoryItem;
    isPaused: boolean;
    onMediaLoad: (duration: number) => void;
    onPlaybackStatusUpdate: (status: AVPlaybackStatus) => void;
}

const StoryContent: React.FC<StoryContentProps> = ({
    story,
    isPaused,
    onMediaLoad,
    onPlaybackStatusUpdate,
}) => {
    const isVideo = story.media_type === 'video';
    const isTextStory = story.media_type === 'text';
    const videoRef = useRef<Video>(null);

    console.log('🎬 StoryContent render:', {
        id: story.id,
        media_type: story.media_type,
        isVideo,
        isTextStory,
        media_url: story.media_url?.substring(0, 50),
        caption: story.caption?.substring(0, 30),
        background_color: story.background_color
    });

    // Contrôle de la lecture/pause de la vidéo
    useEffect(() => {
        if (!videoRef.current || !isVideo) return;

        if (isPaused) {
            videoRef.current.pauseAsync();
        } else {
            videoRef.current.playAsync();
        }
    }, [isPaused, isVideo]);

    const handleVideoLoad = useCallback((status: AVPlaybackStatus) => {
        console.log('📹 Video loaded');
        if (status.isLoaded && 'durationMillis' in status) {
            onMediaLoad(status.durationMillis || STORY_DURATION);
        }
    }, [onMediaLoad]);

    const handleImageLoad = useCallback(() => {
        console.log('🖼️ Image loaded');
        onMediaLoad(STORY_DURATION);
    }, [onMediaLoad]);

    // Pour les stories texte, charger immédiatement
    useEffect(() => {
        if (isTextStory) {
            onMediaLoad(STORY_DURATION);
        }
    }, [isTextStory, onMediaLoad]);

    return (
        <View style={StyleSheet.absoluteFill}>
            {isTextStory ? (
                <View style={[
                    AppStyles.textStoryContainer,
                    { backgroundColor: story.background_color || '#4B0082' }
                ]}>
                    <Text style={AppStyles.textStoryContent}>
                        {story.caption}
                    </Text>
                </View>
            ) : isVideo ? (
                <Video
                    ref={videoRef}
                    key={story.id}
                    source={{ uri: story.media_url || '' }}
                    style={AppStyles.fullSizeMedia}
                    resizeMode={ResizeMode.COVER}
                    shouldPlay={!isPaused}
                    isLooping={false}
                    onPlaybackStatusUpdate={onPlaybackStatusUpdate}
                    onLoad={handleVideoLoad}
                    onError={(error) => {
                        console.error('❌ Video error:', error);
                    }}
                    useNativeControls={false}
                />
            ) : (
                <Image
                    key={story.id}
                    source={{ uri: story.media_url || '' }}
                    style={AppStyles.fullSizeMedia}
                    onLoadEnd={handleImageLoad}
                    onError={(error) => {
                        console.error('❌ Image error:', error.nativeEvent.error);
                    }}
                    resizeMode="cover"
                />
            )}
        </View>
    );
};

const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
    isVisible,
    onClose,
    myProfile,
    recordStoryView,
    storyViewsCount,
    initialUser,
    initialStories,
    initialIndex,
}) => {
    const navigation = useNavigation<any>();
    const { initPaymentSheet, presentPaymentSheet } = useStripe();
    const [activeStoryIndex, setActiveStoryIndex] = useState(initialIndex ?? 0);
    const [isPaused, setIsPaused] = useState(false);
    const [isMediaReady, setIsMediaReady] = useState(false);
    const progressAnim = useRef(new Animated.Value(0)).current;
    const [storyDuration, setStoryDuration] = useState(STORY_DURATION);
    const [replyMessage, setReplyMessage] = useState('');
    const [isReplying, setIsReplying] = useState(false);
    const [isDeletingStory, setIsDeletingStory] = useState(false);
    const [isSponsoringStory, setIsSponsoringStory] = useState(false);
    const [showSponsorModal, setShowSponsorModal] = useState(false);
    const [isLoadingPayment, setIsLoadingPayment] = useState(false);
    const recordedStories = useRef<Set<string>>(new Set());

    // Définir currentStory ici pour qu'il soit accessible dans toutes les fonctions
    const currentStory = initialStories[activeStoryIndex];

    const { sendStoryReply } = useStoryActions({ myProfile, fetchInitialData: async () => {} } as any, navigation);
    
    const handleSponsorStory = () => {
        console.log('🎯 handleSponsorStory appelé');
        console.log('currentStory:', currentStory?.id);
        console.log('myProfile:', myProfile?.id);
        console.log('currentStory.user_id:', currentStory?.user_id);
        
        if (!currentStory || !myProfile || currentStory.user_id !== myProfile.id) {
            console.log('❌ Conditions non remplies pour sponsoriser');
            return;
        }
        
        console.log('✅ Affichage du modal de sponsorisation');
        setIsPaused(true); // Mettre la story en pause
        setShowSponsorModal(true); // Afficher le modal immédiatement
    };

    const confirmSponsorStory = async () => {
        setShowSponsorModal(false);
        
        if (!currentStory || !myProfile) {
            setIsPaused(false); // Reprendre la story si erreur
            return;
        }

        setIsSponsoringStory(true);
        setIsLoadingPayment(true); // Démarrer l'indicateur de chargement

        try {
            // 1. Créer le PaymentIntent sur le serveur Stripe
            console.log('📱 Création PaymentIntent pour story:', currentStory.id);
            
            const response = await fetch('http://192.168.1.101:3002/create-payment-sheet-story-sponsorship', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    storyId: currentStory.id,
                    userId: myProfile.id
                }),
            });

            if (!response.ok) {
                throw new Error('Erreur lors de la création du paiement');
            }

            const { paymentIntent, ephemeralKey, customer, publishableKey, paymentIntentId } = await response.json();

            // 2. Initialiser le Payment Sheet
            const { error: initError } = await initPaymentSheet({
                merchantDisplayName: 'ChatWorld',
                customerId: customer,
                customerEphemeralKeySecret: ephemeralKey,
                paymentIntentClientSecret: paymentIntent,
                defaultBillingDetails: {
                    name: `${myProfile.prenom} ${myProfile.nom}`,
                },
                allowsDelayedPaymentMethods: false,
            });

            if (initError) {
                console.error('❌ Erreur init Payment Sheet:', initError);
                Alert.alert('Erreur', 'Impossible d\'initialiser le paiement');
                setIsSponsoringStory(false);
                return;
            }

            // 3. Présenter le Payment Sheet
            const { error: paymentError } = await presentPaymentSheet();

            if (paymentError) {
                console.log('❌ Paiement annulé ou échoué:', paymentError);
                Alert.alert('Paiement annulé', paymentError.message);
                setIsSponsoringStory(false);
                return;
            }

            // 4. Paiement réussi - Enregistrer la sponsorisation dans la DB
            console.log('✅ Paiement réussi! Enregistrement sponsorisation...');
            
            // Récupérer le token JWT depuis AsyncStorage
            const token = await AsyncStorage.getItem('auth_token');
            console.log('🔑 Token récupéré pour sponsoring:', token ? 'Oui' : 'Non');
            
            const sponsorResponse = await fetch('http://192.168.1.101:3001/api/stories/sponsor', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    story_id: currentStory.id,
                    user_id: myProfile.id,
                    payment_intent_id: paymentIntentId
                }),
            });

            const errorData = await sponsorResponse.json();
            
            if (!sponsorResponse.ok) {
                console.error('❌ Erreur backend:', errorData);
                
                // Cas spécial: story déjà sponsorisée
                if (errorData.message && errorData.message.includes('déjà sponsorisée')) {
                    Alert.alert(
                        'Déjà sponsorisée',
                        'Cette story est déjà sponsorisée. Le paiement n\'a pas été effectué.',
                        [{ text: 'OK', onPress: () => setIsPaused(false) }]
                    );
                    return;
                }
                
                throw new Error(errorData.message || errorData.error || 'Erreur lors de l\'enregistrement de la sponsorisation');
            }

            console.log('✅ Sponsorisation enregistrée:', errorData);

            Alert.alert(
                'Succès ! 🎉',
                `Votre story est maintenant sponsorisée pendant 7 jours !\n\nElle apparaîtra en priorité dans "Stories Populaires".`,
                [{ 
                    text: 'Super !', 
                    style: 'default',
                    onPress: () => setIsPaused(false) // Reprendre la story
                }]
            );

        } catch (error) {
            console.error('❌ Erreur sponsorisation:', error);
            Alert.alert('Erreur', 'Une erreur est survenue. Veuillez réessayer.', [
                { text: 'OK', onPress: () => setIsPaused(false) } // Reprendre la story
            ]);
        } finally {
            setIsSponsoringStory(false);
            setIsLoadingPayment(false); // Arrêter l'indicateur de chargement
        }
    };
    
    const handleDeleteStory = async () => {
        console.log('🗑️ handleDeleteStory appelé');
        console.log('currentStory:', currentStory?.id);
        console.log('myProfile:', myProfile?.id);
        console.log('initialUser:', initialUser?.id);
        console.log('isDeletingStory:', isDeletingStory);
        
        if (isDeletingStory || !currentStory || !myProfile || initialUser?.id !== myProfile.id) {
            console.log('❌ Conditions non remplies pour supprimer');
            return;
        }

        Alert.alert(
            'Supprimer la story',
            'Voulez-vous vraiment supprimer cette story ?',
            [
                {
                    text: 'Annuler',
                    style: 'cancel'
                },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        console.log('🗑️ Suppression confirmée, envoi requête...');
                        setIsDeletingStory(true);
                        try {
                            // Récupérer le token JWT depuis AsyncStorage
                            const token = await AsyncStorage.getItem('auth_token');
                            console.log('🔑 Token récupéré:', token ? 'Oui' : 'Non');
                            
                            const response = await fetch(`http://192.168.1.101:3001/api/stories/${currentStory.id}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${token}`,
                                    'Content-Type': 'application/json',
                                },
                            });

                            console.log('📡 Réponse suppression:', response.status);

                            if (response.ok) {
                                console.log('✅ Story supprimée avec succès');
                                // Si c'est la dernière story, fermer le viewer
                                if (initialStories.length === 1) {
                                    onClose();
                                } else {
                                    // Passer à la story suivante ou précédente
                                    handleNextStory();
                                }
                            } else {
                                const errorData = await response.json();
                                console.error('❌ Erreur lors de la suppression:', errorData);
                                Alert.alert('Erreur', errorData.message || 'Impossible de supprimer la story');
                            }
                        } catch (error) {
                            console.error('❌ Erreur:', error);
                            Alert.alert('Erreur', 'Impossible de supprimer la story');
                        } finally {
                            setIsDeletingStory(false);
                        }
                    }
                }
            ]
        );
    };
    
    // Réinitialise l'état lors de l'ouverture ou du changement de story
    useEffect(() => {
        if (!isVisible || !initialStories || initialStories.length === 0) return;
        
        const currentStory = initialStories[activeStoryIndex];
        if (!currentStory) {
            console.error('❌ Story invalide à l\'index:', activeStoryIndex);
            onClose();
            return;
        }
        
        setIsMediaReady(false);
        progressAnim.stopAnimation();
        progressAnim.setValue(0);
        
        // Enregistrer la vue uniquement si pas déjà enregistrée
        if (!recordedStories.current.has(currentStory.id)) {
            recordedStories.current.add(currentStory.id);
            recordStoryView(currentStory.id);
        }
    }, [isVisible, activeStoryIndex, initialStories]);

    const handleNextStory = useCallback(() => {
        if (activeStoryIndex < initialStories.length - 1) {
            setActiveStoryIndex(prevIndex => prevIndex + 1);
        } else {
            onClose();
        }
    }, [activeStoryIndex, initialStories.length, onClose]);

    const handlePreviousStory = useCallback(() => {
        if (activeStoryIndex > 0) {
            setActiveStoryIndex(prevIndex => prevIndex - 1);
        }
    }, [activeStoryIndex]);

    // Réinitialiser le tracking des vues quand le modal se ferme
    useEffect(() => {
        if (!isVisible) {
            recordedStories.current.clear();
        }
    }, [isVisible]);

    const onMediaLoad = useCallback((duration: number = STORY_DURATION) => {
        setIsMediaReady(true);
        setStoryDuration(duration);
    }, []);

    // Déclenche l'animation une fois que le média est prêt
    useEffect(() => {
        if (isMediaReady && !isPaused) {
            Animated.timing(progressAnim, {
                toValue: 1,
                duration: storyDuration,
                useNativeDriver: false,
            }).start(({ finished }) => {
                if (finished) {
                    handleNextStory();
                }
            });
        } else if (isPaused) {
            progressAnim.stopAnimation();
        }
    }, [isMediaReady, isPaused, storyDuration, progressAnim, handleNextStory]);

    const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
        if (!status.isLoaded || !status.durationMillis || !isMediaReady) return;

        if (!isPaused) {
            const progress = status.positionMillis / status.durationMillis;
            progressAnim.setValue(progress);
        }
    
        if ((status as AVPlaybackStatusSuccess).didJustFinish) {
            handleNextStory();
        }
    }, [isPaused, progressAnim, isMediaReady, handleNextStory]);
    
    const handleTouchPress = (e: any) => {
        const pressX = e.nativeEvent.locationX;
        if (pressX < width / 2) {
            handlePreviousStory();
        } else {
            handleNextStory();
        }
    };

    const handleSendReply = async () => {
        const currentStory = initialStories[activeStoryIndex];
        if (!replyMessage.trim() || !myProfile || !currentStory || isReplying) {
            return;
        }

        setIsReplying(true);
        try {
            await sendStoryReply(
                currentStory.id,            // storyId
                initialUser?.id || '',      // userId du propriétaire de la story
                initialUser?.nom || '',     // nom du propriétaire de la story
                currentStory.media_url || '',     // URL du media de la story
                currentStory.caption,       // caption de la story
                replyMessage.trim()         // message text
            );
            setReplyMessage('');
        } finally {
            setIsReplying(false);
        }
    };

    // currentStory est maintenant défini en haut, après les états
    if (!isVisible || !initialUser || initialStories.length === 0 || !currentStory) {
        return null;
    }

    const isCurrentStoryText = currentStory.media_type === 'text';

    const progressBars = initialStories.map((story, index) => (
        <View
            key={story.id}
            style={AppStyles.progressBarSegment}
        >
            {index < activeStoryIndex && (
                <View style={AppStyles.progressBarSegmentFilled} />
            )}
            {index === activeStoryIndex && (
                <Animated.View
                    style={[
                        AppStyles.progressBarSegmentFilled,
                        {
                            width: progressAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['0%', '100%'],
                            }),
                        },
                    ]}
                />
            )}
        </View>
    ));

    const getViewsCountForViewerStory = storyViewsCount.get(currentStory.id) || 0;

    return (
        <>
        <Modal
            visible={isVisible}
            animationType="fade"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={AppStyles.storyViewerContainer}>
                {!isMediaReady && !isCurrentStoryText && (
                    <View style={AppStyles.loadingContainer}>
                        <ActivityIndicator size="large" color="#fff" />
                    </View>
                )}

                <TouchableWithoutFeedback
                    onPressIn={() => setIsPaused(true)}
                    onPressOut={() => setIsPaused(false)}
                    onPress={handleTouchPress}
                >
                    <View style={AppStyles.mediaViewerWrapper}>
                        <StoryContent
                            key={currentStory.id}
                            story={currentStory}
                            isPaused={isPaused}
                            onMediaLoad={onMediaLoad}
                            onPlaybackStatusUpdate={onPlaybackStatusUpdate}
                        />
                        
                        <View style={AppStyles.storyNavigationButtons}>
                            <TouchableOpacity style={AppStyles.navButtonLeft} onPress={handlePreviousStory} />
                            <TouchableOpacity style={AppStyles.navButtonRight} onPress={handleNextStory} />
                        </View>
                    </View>
                </TouchableWithoutFeedback>

                <View style={AppStyles.progressBarContainer}>{progressBars}</View>
                <View style={AppStyles.storyUserHeader}>
                    <TouchableOpacity 
                        style={AppStyles.profileContainer}
                        onPress={() => {
                            if (initialUser?.id) {
                                onClose();
                                navigation.navigate('AutreProfilUtilisateur', { 
                                    userId: initialUser.id 
                                });
                            }
                        }}
                    >
                        <Image
                            source={initialUser?.photo ? { uri: initialUser.photo } : defaultProfileImage}
                            style={AppStyles.storyViewerAvatar}
                        />
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={AppStyles.storyUserHeaderTextContainer}
                        onPress={() => {
                            if (initialUser?.id) {
                                onClose();
                                navigation.navigate('AutreProfilUtilisateur', { 
                                    userId: initialUser.id 
                                });
                            }
                        }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
                            <Text style={AppStyles.storyViewerUsername}>
                                {initialUser?.prenom} {initialUser?.nom || 'Utilisateur Supprimé'}
                            </Text>
                            {initialUser?.badge_verified && (
                                <Image 
                                    source={badgeBleu} 
                                    style={{ 
                                        width: 14, 
                                        height: 14, 
                                        marginLeft: 1,
                                        marginBottom: 1
                                    }} 
                                    resizeMode="contain"
                                />
                            )}
                            {currentStory.is_sponsored && (
                                <View style={{
                                    backgroundColor: '#FFD700',
                                    paddingHorizontal: 6,
                                    paddingVertical: 2,
                                    borderRadius: 4,
                                    marginLeft: 6,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}>
                                    <Ionicons name="megaphone" size={10} color="#1a001a" />
                                    <Text style={{
                                        color: '#1a001a',
                                        fontSize: 10,
                                        fontWeight: 'bold',
                                        marginLeft: 3,
                                    }}>SPONSORISÉ</Text>
                                </View>
                            )}
                        </View>
                        <Text style={AppStyles.storyTimeAgo}>{dayjs(currentStory.created_at).fromNow()}</Text>
                    </TouchableOpacity>
                    {(() => {
                        const isMyStory = currentStory.user_id === myProfile?.id;
                        return isMyStory ? (
                            <View style={AppStyles.storyViewsCountContainer}>
                                <Ionicons name="eye" size={16} color="#fff" style={{ marginRight: 4 }} />
                                <Text style={AppStyles.storyViewsCountText}>{getViewsCountForViewerStory}</Text>
                            </View>
                        ) : null;
                    })()}
                    {(() => {
                        const isMyStory = currentStory.user_id === myProfile?.id;
                        return isMyStory ? (
                            <TouchableOpacity 
                                style={{ marginRight: 10 }} 
                                onPress={handleSponsorStory}
                                disabled={isSponsoringStory}
                            >
                                {isSponsoringStory ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Ionicons name="megaphone-outline" size={22} color="#FFD700" />
                                )}
                            </TouchableOpacity>
                        ) : null;
                    })()}
                    {(() => {
                        const isMyStory = currentStory.user_id === myProfile?.id;
                        return isMyStory ? (
                            <TouchableOpacity 
                                style={{ marginRight: 10 }} 
                                onPress={handleDeleteStory}
                                disabled={isDeletingStory}
                            >
                                {isDeletingStory ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Ionicons name="trash-outline" size={22} color="#ff4444" />
                                )}
                            </TouchableOpacity>
                        ) : null;
                    })()}
                    <TouchableOpacity style={AppStyles.storyViewerCloseButton} onPress={onClose}>
                        <Ionicons name="close" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>
                
                {/* Affichage du caption */}
                {(() => {
                    const hasCaption = currentStory.caption && currentStory.caption.trim().length > 0;
                    
                    if (hasCaption) {
                        return (
                            <View style={{
                                position: 'absolute',
                                bottom: 150,
                                left: 20,
                                right: 20,
                                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                                borderRadius: 15,
                                padding: 15,
                                zIndex: 1000,
                            }}>
                                <Text style={{
                                    color: '#fff',
                                    fontSize: 18,
                                    fontWeight: '600',
                                    textAlign: 'center',
                                }}>{currentStory.caption}</Text>
                            </View>
                        );
                    }
                    return null;
                })()}
                
                {initialUser?.id !== myProfile?.id && (
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={AppStyles.replyInputContainer}
                    >
                        <TextInput
                            style={AppStyles.replyTextInput}
                            placeholder="Envoyer un message..."
                            placeholderTextColor="#AAA"
                            value={replyMessage}
                            onChangeText={setReplyMessage}
                            editable={!isReplying}
                            onFocus={() => setIsPaused(true)}
                            onBlur={() => setIsPaused(false)}
                        />
                        <TouchableOpacity
                            style={[AppStyles.sendReplyButton, isReplying || !replyMessage.trim() ? AppStyles.sendReplyButtonDisabled : {}]}
                            onPress={handleSendReply}
                            disabled={isReplying || !replyMessage.trim()}
                        >
                            {isReplying ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Ionicons name="send" size={20} color="#fff" />
                            )}
                        </TouchableOpacity>
                    </KeyboardAvoidingView>
                )}
                
                {/* Overlay de sponsorisation - À L'INTÉRIEUR DU MODAL PRINCIPAL */}
                {showSponsorModal && (
                    <View style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.95)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: 20,
                        zIndex: 9999,
                    }}>
                        <View style={{
                            backgroundColor: '#1a001a',
                            borderRadius: 20,
                            padding: 25,
                            width: '90%',
                            maxWidth: 400,
                            borderWidth: 2,
                            borderColor: '#FFD700',
                        }}>
                            {/* Icône */}
                            <View style={{ alignItems: 'center', marginBottom: 20 }}>
                                <View style={{
                                    backgroundColor: '#FFD700',
                                    width: 70,
                                    height: 70,
                                    borderRadius: 35,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                }}>
                                    <Ionicons name="megaphone" size={35} color="#1a001a" />
                                </View>
                            </View>

                            {/* Titre */}
                            <Text style={{
                                fontSize: 24,
                                fontWeight: 'bold',
                                color: '#FFD700',
                                textAlign: 'center',
                                marginBottom: 15,
                            }}>
                                Sponsoriser votre Story
                            </Text>

                            {/* Description */}
                            <Text style={{
                                fontSize: 16,
                                color: '#ffffff',
                                textAlign: 'center',
                                marginBottom: 10,
                                lineHeight: 24,
                            }}>
                                Boostez la visibilité de votre story en la sponsorisant !
                            </Text>

                            {/* Avantages */}
                            <View style={{ marginVertical: 15 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                    <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                                    <Text style={{ color: '#ffffff', fontSize: 14, marginLeft: 10 }}>
                                        Apparaît dans "Stories Populaires"
                                    </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                    <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                                    <Text style={{ color: '#ffffff', fontSize: 14, marginLeft: 10 }}>
                                        Durée: 7 jours de promotion
                                    </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                                    <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                                    <Text style={{ color: '#ffffff', fontSize: 14, marginLeft: 10 }}>
                                        Augmente considérablement vos vues
                                    </Text>
                                </View>
                            </View>

                            {/* Prix */}
                            <View style={{
                                backgroundColor: '#330033',
                                padding: 15,
                                borderRadius: 10,
                                marginVertical: 15,
                                alignItems: 'center',
                            }}>
                                <Text style={{ color: '#cccccc', fontSize: 14, marginBottom: 5 }}>
                                    Prix de la sponsorisation
                                </Text>
                                <Text style={{
                                    fontSize: 32,
                                    fontWeight: 'bold',
                                    color: '#FFD700',
                                }}>
                                    $10.00
                                </Text>
                            </View>

                            {/* Boutons */}
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                                <TouchableOpacity
                                    style={{
                                        flex: 1,
                                        backgroundColor: '#660066',
                                        padding: 15,
                                        borderRadius: 10,
                                        marginRight: 10,
                                    }}
                                    onPress={() => {
                                        console.log('❌ Annulation de la sponsorisation');
                                        setShowSponsorModal(false);
                                        setIsPaused(false); // Reprendre la story
                                    }}
                                >
                                    <Text style={{
                                        color: '#ffffff',
                                        fontSize: 16,
                                        fontWeight: 'bold',
                                        textAlign: 'center',
                                    }}>
                                        Annuler
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={{
                                        flex: 1,
                                        backgroundColor: '#FFD700',
                                        padding: 15,
                                        borderRadius: 10,
                                        marginLeft: 10,
                                    }}
                                    onPress={confirmSponsorStory}
                                    disabled={isLoadingPayment}
                                >
                                    {isLoadingPayment ? (
                                        <ActivityIndicator color="#1a001a" />
                                    ) : (
                                        <Text style={{
                                            color: '#1a001a',
                                            fontSize: 16,
                                            fontWeight: 'bold',
                                            textAlign: 'center',
                                        }}>
                                            Payer $10
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
            </View>
        </Modal>

        {/* Overlay de chargement pour l'initialisation du paiement */}
        {isLoadingPayment && (
            <Modal
                visible={true}
                animationType="fade"
                transparent={true}
            >
                <View style={AppStyles.loadingPaymentOverlay}>
                    <View style={AppStyles.loadingPaymentContent}>
                        <ActivityIndicator size="large" color="#FFD700" />
                        <Text style={AppStyles.loadingPaymentText}>
                            Ouverture du paiement Stripe...
                        </Text>
                    </View>
                </View>
            </Modal>
        )}
        </>
    );
};

export default StoryViewerModal;