import React, { useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, SafeAreaView, Platform, ActivityIndicator, Alert, Image } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import * as VideoThumbnails from 'expo-video-thumbnails';

const { width } = Dimensions.get('window');
const VIDEO_WIDTH = width - 40;
const SLIDER_SIZE = 60;

type Props = {
    videoUri: string;
    onThumbnailSelected: (uri: string) => void;
    onCancel: () => void;
};

const EcranChoixMiniature = ({ videoUri, onThumbnailSelected, onCancel }: Props) => {
    const videoRef = useRef<Video>(null);
    const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleVideoScroll = useCallback(async (event: any) => {
        const xOffset = event.nativeEvent.contentOffset.x;
        const totalVideoWidth = VIDEO_WIDTH;
        const progress = xOffset / totalVideoWidth;
        
        if (videoRef.current) {
            const status = await videoRef.current.getStatusAsync();
            if (status.isLoaded && status.durationMillis) {
                const positionMillis = status.durationMillis * progress;
                try {
                    const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
                        time: positionMillis,
                    });
                    setThumbnailUri(uri);
                } catch (e) {
                    console.error("Erreur de génération de miniature:", e);
                }
            }
        }
    }, [videoUri]);

    const handleDone = useCallback(async () => {
        if (!videoRef.current) return;
        setIsGenerating(true);
        try {
            const status = await videoRef.current.getStatusAsync();
            if (status.isLoaded) {
                const currentPosition = status.positionMillis;
                const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
                    time: currentPosition,
                });
                onThumbnailSelected(uri);
            }
        } catch (e) {
            console.error("Erreur lors de la sélection de la miniature:", e);
            Alert.alert("Erreur", "Impossible de générer la miniature. Veuillez réessayer.");
            setIsGenerating(false);
        }
    }, [videoUri, onThumbnailSelected]);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onCancel} style={styles.button}>
                    <Text style={styles.buttonText}>Annuler</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Choisir la miniature</Text>
                <TouchableOpacity onPress={handleDone} style={styles.button} disabled={isGenerating}>
                    {isGenerating ? (
                        <ActivityIndicator color="#FFF" />
                    ) : (
                        <Text style={styles.buttonText}>Terminé</Text>
                    )}
                </TouchableOpacity>
            </View>
            <View style={styles.videoContainer}>
                <Video
                    ref={videoRef}
                    source={{ uri: videoUri }}
                    style={styles.video}
                    resizeMode={ResizeMode.COVER}
                    shouldPlay
                    isLooping
                    onLoad={(status) => {
                        if (status.isLoaded && videoRef.current) {
                            videoRef.current.playFromPositionAsync(1); // Commence à 1ms pour générer une première miniature
                        }
                    }}
                />
            </View>
            <View style={styles.thumbnailPreviewContainer}>
                {thumbnailUri ? (
                    <Image source={{ uri: thumbnailUri }} style={styles.thumbnailPreview} />
                ) : (
                    <View style={styles.thumbnailPreview} />
                )}
                <View style={styles.selector} />
            </View>
            <Text style={styles.instructionText}>Faites glisser pour choisir votre miniature.</Text>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        paddingTop: Platform.OS === 'ios' ? 0 : 30,
    },
    headerTitle: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    button: {
        padding: 10,
    },
    buttonText: {
        color: '#FFF',
        fontSize: 16,
    },
    videoContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
    },
    video: {
        width: VIDEO_WIDTH,
        height: VIDEO_WIDTH * 1.5,
    },
    thumbnailPreviewContainer: {
        position: 'relative',
        width: VIDEO_WIDTH,
        height: SLIDER_SIZE * 1.5,
        justifyContent: 'center',
        alignSelf: 'center',
        marginTop: 20,
    },
    thumbnailPreview: {
        width: '100%',
        height: '100%',
        borderRadius: 5,
    },
    selector: {
        position: 'absolute',
        width: 4,
        height: '100%',
        backgroundColor: 'red',
        alignSelf: 'center',
    },
    instructionText: {
        color: '#FFF',
        textAlign: 'center',
        marginTop: 10,
    },
});

export default EcranChoixMiniature;