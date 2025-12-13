//components/VideoFullScreenModal.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    Modal,
    View,
    StyleSheet,
    TouchableOpacity,
    Text,
    ActivityIndicator,
    SafeAreaView,
    StatusBar,
    Platform,
    Dimensions,
    Alert,
    TouchableWithoutFeedback // Ajouté pour gérer les tapes sur la vidéo
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useVideoView } from '../hooks/useVideoView';

interface VideoFullScreenModalProps {
    visible: boolean;
    videoUrl: string | null;
    videoId: string | null;
    onClose: () => void;
    // MODIFIÉ: Renommée en onVideoWatchedForThreshold pour correspondre à CarteVideo
    onVideoWatchedForThreshold: (videoId: string) => Promise<void>; 
    // Ajouté pour les stories:
    onVideoEnd?: () => void; // Callback quand la vidéo se termine (pour passer à la story suivante)
    isStory?: boolean; // Pour adapter certains comportements (e.g., resizeMode, auto-play)
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Durée en secondes après laquelle la vidéo est considérée comme "vue"
const VIEW_THRESHOLD_SECONDS = 15;

const VideoFullScreenModal: React.FC<VideoFullScreenModalProps> = ({
    visible,
    videoUrl,
    videoId,
    onClose,
    // MODIFIÉ: Utilise le nouveau nom
    onVideoWatchedForThreshold,
    onVideoEnd, // Nouvelle prop
    isStory = false, // Nouvelle prop avec valeur par défaut
}) => {
    const videoRef = useRef<Video>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isBuffering, setIsBuffering] = useState(false);

    // Hook pour gérer les vues vidéo automatiques
    const { watchTime, viewRecorded } = useVideoView({
        videoId: videoId || '',
        isPlaying: isPlaying && !isBuffering && !isLoading,
        isVisible: visible,
        onViewRecorded: (data) => {
            console.log(`🎥 [VideoFullScreen] Vue enregistrée pour ${videoId}:`, data);
        },
        onError: (error) => {
            console.error(`❌ [VideoFullScreen] Erreur vue ${videoId}:`, error);
        }
    });
    const [error, setError] = useState<string | null>(null);
    // Supprimé: videoDimensions n'est plus nécessaire pour le style dynamique
    // const [videoDimensions, setVideoDimensions] = useState<{ width: number; height: number } | null>(null);
    const [viewCountThresholdReached, setViewCountThresholdReached] = useState(false);
    const [controlsVisible, setControlsVisible] = useState(true); // Pour masquer/afficher les contrôles

    // Effet pour gérer le montage, le déchargement et la réinitialisation
    useEffect(() => {
        if (visible) {
            setIsLoading(true);
            setError(null);
            setIsBuffering(false);
            setIsPlaying(false);
            // setVideoDimensions(null); // Plus nécessaire
            setViewCountThresholdReached(false);
            setControlsVisible(true); // Affiche les contrôles au début
            console.log("Video Modal: Opening. Video URL:", videoUrl);
            if (!videoUrl) {
                setError("URL de vidéo non valide fournie.");
                setIsLoading(false);
            } else {
                // Charger et jouer la vidéo immédiatement
                videoRef.current?.loadAsync({ uri: videoUrl }, {}, true)
                    .then(status => {
                        if (status.isLoaded) {
                            console.log("Video Modal: Video loaded successfully in useEffect.");
                            setIsLoading(false);
                            setIsPlaying(true); // Set to true as it should play automatically
                            // Masquer les contrôles après un court délai pour une immersion story
                            if (isStory) {
                                setTimeout(() => setControlsVisible(false), 2000); 
                            }
                        } else {
                            const msg = `La vidéo n'a pas pu être chargée. Erreur: ${status.error || 'inconnue'}`;
                            setError(msg);
                            console.error("Video Modal: Video load failed in useEffect:", status.error);
                            setIsLoading(false);
                            setIsPlaying(false);
                        }
                    })
                    .catch(e => {
                        console.error("Video Modal: Erreur inattendue lors du chargement/lecture dans useEffect:", e.message || e);
                        setError("Erreur de chargement: " + (e.message || 'Inconnue'));
                        setIsLoading(false);
                        setIsPlaying(false);
                    });
            }
        } else {
            const unloadVideo = async () => {
                if (videoRef.current) {
                    try {
                        const status = await videoRef.current.getStatusAsync();
                        if (status.isLoaded) {
                            await videoRef.current.unloadAsync();
                            console.log("Video Modal: Video unloaded on close.");
                        }
                    } catch (e) {
                        console.error("Video Modal: Erreur au déchargement vidéo à la fermeture:", e);
                    }
                }
            };
            unloadVideo();
        }
    }, [visible, videoUrl, isStory]); // Dépend de isStory pour le comportement d'auto-play/masquage des contrôles

    const onPlaybackStatusUpdate = useCallback((playbackStatus: any) => {
        if (playbackStatus.isLoaded) {
            setIsLoading(false);
            setIsBuffering(playbackStatus.isBuffering);
            setIsPlaying(playbackStatus.isPlaying);
            setError(null);

            // Supprimé: videoDimensions n'est plus géré ici
            // if (!videoDimensions && playbackStatus.naturalSize) {
            //     setVideoDimensions({
            //         width: playbackStatus.naturalSize.width,
            //         height: playbackStatus.naturalSize.height
            //     });
            // }

            if (playbackStatus.didJustFinish && !playbackStatus.isLooping) {
                console.log("Video Modal: Video finished.");
                videoRef.current?.setPositionAsync(0); // Revient au début
                videoRef.current?.pauseAsync();      // Met en pause
                setIsPlaying(false);
                if (isStory && onVideoEnd) {
                    onVideoEnd(); // Déclenche le callback pour passer à la story suivante
                } 
            }

            // Vérifier le seuil de 15 secondes
            if (videoId && onVideoWatchedForThreshold && !viewCountThresholdReached &&
                playbackStatus.durationMillis && playbackStatus.positionMillis >= (VIEW_THRESHOLD_SECONDS * 1000)
            ) {
                console.log(`Video Modal: Threshold of ${VIEW_THRESHOLD_SECONDS}s reached for videoId: ${videoId}`);
                onVideoWatchedForThreshold(videoId);
                setViewCountThresholdReached(true);
            }

        } else if (playbackStatus.error) {
            setError(`Erreur de lecture: ${playbackStatus.error}`);
            console.error('Video Modal: Erreur expo-av (status update):', playbackStatus.error);
            setIsLoading(false);
            setIsPlaying(false);
            setIsBuffering(false);
            Alert.alert("Erreur de lecture vidéo", `Impossible de lire la vidéo: ${playbackStatus.error}`);
        } else {
            // Si pas loaded et pas d'erreur, c'est probablement en cours de chargement/buffering
            setIsLoading(true); // Indique que le chargement est en cours
            setIsBuffering(playbackStatus.isBuffering || true);
        }
    }, [videoId, onVideoWatchedForThreshold, viewCountThresholdReached, isStory, onVideoEnd]);

    const togglePlayPause = useCallback(async () => {
        if (!videoRef.current) {
            console.log("Video Modal: VideoRef non disponible.");
            return;
        }

        if (isLoading) {
            console.log("Video Modal: Vidéo en cours de chargement, impossible de basculer la lecture.");
            return;
        }

        if (error) {
            console.log("Video Modal: Retrying playback after error.");
            setError(null);
            setIsLoading(true);
            try {
                await videoRef.current.unloadAsync();
                if (videoUrl) {
                    await videoRef.current.loadAsync({ uri: videoUrl }, {}, true); // shouldPlay true
                    // setIsPlaying sera mis à jour par onPlaybackStatusUpdate
                } else {
                    setError("URL de vidéo manquante pour réessayer la lecture.");
                    setIsLoading(false);
                }
            } catch (e: any) {
                console.error("Video Modal: Retry failed:", e);
                setError("Échec de la nouvelle tentative: " + (e.message || 'Erreur inconnue'));
                setIsLoading(false);
                setIsPlaying(false);
            }
            return;
        }

        const status = await videoRef.current.getStatusAsync();
        if (status.isLoaded) {
            if (status.isPlaying) {
                await videoRef.current.pauseAsync();
                setIsPlaying(false);
                setControlsVisible(true); // Affiche les contrôles quand on met en pause manuellement
            } else {
                await videoRef.current.playAsync();
                setIsPlaying(true);
                // Masquer les contrôles après un court délai lors de la reprise de lecture
                if (isStory) {
                    setTimeout(() => setControlsVisible(false), 2000);
                }
            }
        }
    }, [isLoading, error, videoUrl, isStory]);

    // Nouvelle fonction pour gérer le tap sur la vidéo pour masquer/afficher les contrôles
    const handleVideoTap = useCallback(() => {
        // Affiche/masque les contrôles seulement si la vidéo est chargée et sans erreur
        if (!isLoading && !error) {
            setControlsVisible(prev => !prev);
        }
    }, [isLoading, error]);


    // Pour les stories, le resizeMode est généralement COVER pour remplir l'écran
    // Pour les autres vidéos, CONTAIN est plus approprié.
    const videoResizeMode = isStory ? ResizeMode.COVER : ResizeMode.CONTAIN;

    // Le style de la vidéo doit maintenant s'assurer qu'elle remplit la vue parent
    // pour le mode COVER, ou s'adapte avec CONTAIN comme avant.
    // Simplification: le style du VideoPlayer prend tout l'espace disponible
    // et resizeMode gère l'ajustement du contenu.
    const videoPlayerStyle = StyleSheet.flatten([
        styles.videoPlayer,
        // Ces propriétés garantissent que la vidéo prend toute la place disponible
        // dans son conteneur, et `resizeMode` gère comment le contenu s'adapte.
        { width: '100%', height: '100%' }
    ]);

    return (
        <Modal
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
            statusBarTranslucent={true}
        >
            <SafeAreaView style={styles.container}>
                <View style={styles.videoWrapper}>
                    {visible && videoUrl ? (
                        <TouchableWithoutFeedback onPress={handleVideoTap}>
                            {/* Le style 'videoWrapper' est crucial pour 'isStory' pour que le remplissage fonctionne */}
                            <View style={{ flex: 1, width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}>
                                <Video
                                    ref={videoRef}
                                    source={{ uri: videoUrl }}
                                    style={videoPlayerStyle} // Utilise le style simplifié
                                    useNativeControls={false}
                                    resizeMode={videoResizeMode} // Utilise le mode adapté aux stories ou fil
                                    isLooping={false} // Les stories ne loopent généralement pas, sauf si explicitement voulu
                                    shouldPlay={true} // Commence la lecture automatiquement
                                    onPlaybackStatusUpdate={onPlaybackStatusUpdate}
                                    onError={(e: any) => {
                                        console.error("Video Modal: Direct Video Error:", e);
                                        setError(`Erreur Video: ${e.error || 'Inconnue'}`);
                                        setIsLoading(false);
                                        setIsPlaying(false);
                                        setIsBuffering(false);
                                        Alert.alert("Erreur Vidéo", `Problème de lecture: ${e.error || e.message || 'Inconnue'}`);
                                    }}
                                    key={videoId || videoUrl || 'default-video-key'} // CLÉ CRUCIALE: Force le remount du lecteur vidéo
                                />
                            </View>
                        </TouchableWithoutFeedback>
                    ) : (
                        visible && !videoUrl && (
                            <Text style={styles.errorText}>URL de vidéo non valide.</Text>
                        )
                    )}

                    {/* L'overlay pour les contrôles n'apparaît que si controlsVisible est true, ou en cas d'erreur/chargement */}
                    {visible && (isLoading || isBuffering || error || (!isPlaying && controlsVisible)) && (
                        <TouchableOpacity
                            style={styles.overlay}
                            onPress={togglePlayPause} // La lecture/pause se fait via cet overlay
                            activeOpacity={1}
                        >
                            {isLoading || isBuffering ? (
                                <ActivityIndicator size="large" color="#FFF" />
                            ) : error ? (
                                <Text style={styles.errorText}>{error}</Text>
                            ) : (
                                // Affiche le bouton play/pause seulement si la vidéo est chargée et sans erreur
                                !isLoading && !error && (
                                    <Ionicons
                                        name={isPlaying ? "pause" : "play"}
                                        size={70}
                                        color="rgba(255,255,255,0.8)"
                                    />
                                )
                            )}
                        </TouchableOpacity>
                    )}

                    {/* Le bouton de fermeture est toujours visible s'il n'y a pas d'erreur, et que les contrôles sont visibles, ou que ce n'est pas une story*/}
                    {visible && controlsVisible && ( // Ajout de controlsVisible pour le bouton de fermeture
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Ionicons name="close-circle" size={40} color="rgba(255,255,255,0.7)" />
                        </TouchableOpacity>
                    )}
                </View>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: Platform.OS === 'ios' ? 0 : (StatusBar.currentHeight || 0),
    },
    videoWrapper: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    videoPlayer: {
        // Ces propriétés sont dynamiquement définies dans le composant basé sur resizeMode et videoDimensions
        // Elles doivent être ici pour être fusionnées
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    closeButton: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 40 : (StatusBar.currentHeight || 0) + 10,
        left: 20,
        zIndex: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        padding: 2,
    },
    errorText: {
        color: 'red',
        fontSize: 16,
        textAlign: 'center',
        padding: 20,
    }
});

export default VideoFullScreenModal;