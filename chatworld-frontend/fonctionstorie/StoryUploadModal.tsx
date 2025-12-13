import React, { useState, useEffect } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, Image, Alert, ActivityIndicator, Dimensions, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { uploadStoryToWasabi, uploadStoryThumbnailToWasabi } from '../services/wasabiService';
import { UserProfile, StoryItem } from './interfaces';
import { useStories } from './StoriesContext';
import { Ionicons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import { API_BASE_URL } from '../config/apiConfig';

interface StoryUploadModalProps {
    isVisible: boolean;
    onClose: () => void;
    myProfile: UserProfile;
    onStoryUploaded: () => void;
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(26, 0, 26, 0.85)',
    },
    modalContent: {
        width: '100%',
        backgroundColor: '#330033',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '65%',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#ffffff',
    },
    selectMediaButton: {
        backgroundColor: '#bb33ff',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 25,
        marginBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    selectMediaButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    mediaPreviewContainer: {
        width: '100%',
        height: height * 0.4,
        marginBottom: 20,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#4d004d',
        position: 'relative',
    },
    mediaPreviewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    uploadButton: {
        backgroundColor: '#bb33ff',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 25,
        marginBottom: 10,
        width: '80%',
        alignItems: 'center',
    },
    uploadButtonDisabled: {
        backgroundColor: '#666666',
    },
    uploadButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    closeButton: {
        backgroundColor: '#4d004d',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 25,
        width: '80%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#bb33ff',
    },
    closeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    textPreviewContainer: {
        width: '100%',
        height: height * 0.4,
        marginBottom: 20,
        borderRadius: 15,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    textInput: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        width: '100%',
        minHeight: 100,
    },
    characterCount: {
        fontSize: 14,
        color: '#bb33ff',
        marginBottom: 10,
        alignSelf: 'flex-end',
        marginRight: 20,
    },
    colorLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 10,
        alignSelf: 'flex-start',
        marginLeft: 20,
    },
    colorPicker: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: 20,
        paddingHorizontal: 10,
        flexWrap: 'wrap',
    },
    colorOption: {
        width: 40,
        height: 40,
        borderRadius: 20,
        margin: 5,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    selectedColor: {
        borderColor: '#bb33ff',
        borderWidth: 3,
    },
    backButton: {
        backgroundColor: '#4d004d',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 25,
        marginBottom: 10,
        width: '80%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#666666',
    },
    captionOverlay: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        padding: 15,
        borderRadius: 10,
    },
    captionOverlayText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    captionInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#4d004d',
        borderRadius: 25,
        paddingHorizontal: 15,
        paddingVertical: 10,
        marginTop: 15,
        width: '90%',
        borderWidth: 1,
        borderColor: '#bb33ff',
    },
    captionInput: {
        flex: 1,
        fontSize: 16,
        color: '#ffffff',
    },
    captionCharCount: {
        fontSize: 12,
        color: '#bb33ff',
        alignSelf: 'flex-end',
        marginRight: 25,
        marginTop: 5,
        marginBottom: 10,
    },
});

// URL depuis la configuration centralisée
const API_URL = API_BASE_URL;

const StoryUploadModal: React.FC<StoryUploadModalProps> = ({ isVisible, onClose, myProfile, onStoryUploaded }) => {
    const [media, setMedia] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const [isTextMode, setIsTextMode] = useState(false);
    const [textContent, setTextContent] = useState('');
    const [selectedBgColor, setSelectedBgColor] = useState('#4B0082');
    const [mediaCaption, setMediaCaption] = useState(''); // Légende pour les médias

    const { updateMyStories } = useStories();

    const bgColors = ['#4B0082', '#FF1493', '#00CED1', '#32CD32', '#FF4500', '#8A2BE2', '#FFD700', '#000000'];

    useEffect(() => {
        (async () => {
            console.log('🌐 API URL pour stories:', API_URL);

            // Demander les permissions de galerie
            const { status: mediaLibraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (mediaLibraryStatus !== 'granted') {
                Alert.alert('Permission refusée', 'Désolé, nous avons besoin des permissions de la galerie pour que cela fonctionne !');
            }
        })();
    }, []);

    const pickMedia = async () => {
        try {
            console.log('🎬 Ouverture de la galerie pour sélectionner un média...');

            // Vérifier les permissions avant d'ouvrir la galerie
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            console.log('📱 Statut des permissions:', permissionResult.status);

            if (permissionResult.status !== 'granted') {
                Alert.alert(
                    'Permission requise',
                    'Nous avons besoin d\'accéder à votre galerie pour sélectionner des photos et vidéos.',
                    [
                        { text: 'OK', style: 'default' }
                    ]
                );
                return;
            }

            console.log('🚀 Permissions accordées, ouverture de la galerie...');

            // Ouverture de la galerie pour images et vidéos
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images', 'videos'],
                allowsEditing: false,
                quality: 1,
            });

            console.log('📸 Résultat de la sélection:', result);

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const selectedMedia = result.assets[0];
                console.log('✅ Média sélectionné:', {
                    type: selectedMedia.type,
                    uri: selectedMedia.uri,
                    width: selectedMedia.width,
                    height: selectedMedia.height
                });

                setMedia(selectedMedia);
                setDimensions({ width: selectedMedia.width, height: selectedMedia.height });

                // Gérer l'aperçu du média sélectionné
                if (selectedMedia.type === 'video') {
                    console.log('🎥 Génération de miniature pour vidéo...');
                    try {
                        const { uri: thumbnailUri } = await VideoThumbnails.getThumbnailAsync(selectedMedia.uri, {
                            time: 1000,
                        });
                        console.log('✅ Miniature générée:', thumbnailUri);
                        setMediaPreview(thumbnailUri);
                    } catch (thumbnailError) {
                        console.error('❌ Erreur génération miniature:', thumbnailError);
                        setMediaPreview(selectedMedia.uri);
                    }
                } else {
                    // Pour les images, utiliser l'URI directe
                    console.log('🖼️ Image sélectionnée, utilisation directe');
                    setMediaPreview(selectedMedia.uri);
                }
            } else {
                console.log('❌ Sélection annulée par l\'utilisateur');
            }
        } catch (error) {
            console.error('❌ Erreur lors de la sélection du média:', error);
            const errorMessage = error instanceof Error ? error.message : String(error);
            Alert.alert('Erreur', `Impossible de sélectionner le média: ${errorMessage}`);
        }
    };

    const uploadTextStory = async () => {
        if (!textContent.trim() || !myProfile) {
            Alert.alert('Erreur', 'Veuillez entrer du texte pour votre story.');
            return;
        }

        setUploading(true);

        try {
            const storyData: any = {
                user_id: myProfile.id,
                media_type: 'text',
                caption: textContent,
                visibility: 'public',
                background_color: selectedBgColor,
            };

            console.log('💾 Sauvegarde story texte en base de données...');
            console.log('📋 Story Data:', storyData);

            const response = await fetch(`${API_URL}/stories/new`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(storyData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('❌ Erreur backend:', JSON.stringify(errorData, null, 2));
                throw new Error(errorData.message || 'Erreur lors de la création de la story texte.');
            }

            const newStory = await response.json();
            updateMyStories(newStory as StoryItem);
            onStoryUploaded();

            Alert.alert('Succès', 'Votre story texte a été partagée !');
            setTextContent('');
            setIsTextMode(false);

        } catch (error: any) {
            console.error('Erreur lors de l\'upload de la story texte:', error);
            Alert.alert('Erreur', `Impossible de partager la story : ${error.message}`);
        } finally {
            setUploading(false);
        }
    };

    const uploadStory = async () => {
        if (!media || !myProfile) {
            Alert.alert('Erreur', 'Aucun média sélectionné ou profil non chargé.');
            return;
        }

        setUploading(true);

        try {
            const storyId = uuidv4();
            console.log('🚀 Début upload story vers Wasabi');
            console.log('📋 Détails de la story:');
            console.log('  - Story ID:', storyId);
            console.log('  - Media URI:', media.uri);
            console.log('  - Media Type:', media.type);
            console.log('  - MIME Type:', media.mimeType);
            console.log('  - Dimensions:', dimensions);

            // Upload du média principal vers Wasabi dans le dossier storie/strorie
            console.log('📤 Upload du média principal vers Wasabi...');
            const mediaPublicUrl = await uploadStoryToWasabi(
                media.uri,
                storyId,
                media.type || 'image',
                media.mimeType
            );
            console.log('✅ Média principal uploadé avec succès:', mediaPublicUrl);

            let thumbnailUrl = mediaPublicUrl;

            // Pour les vidéos, générer et uploader une miniature
            if (media.type === 'video') {
                try {
                    console.log('🎥 Génération miniature pour vidéo...');
                    const { uri: thumbnailUri } = await VideoThumbnails.getThumbnailAsync(media.uri, {
                        time: 1000,
                    });
                    console.log('📤 Upload miniature vers Wasabi...');
                    thumbnailUrl = await uploadStoryThumbnailToWasabi(thumbnailUri, storyId);
                    console.log('✅ Miniature uploadée avec succès:', thumbnailUrl);
                } catch (thumbnailError) {
                    console.warn('⚠️ Erreur génération miniature, utilisation média principal:', thumbnailError);
                    // En cas d'erreur, on utilise l'URL du média principal
                }
            }

            const storyData = {
                user_id: myProfile.id,
                media_url: mediaPublicUrl,
                media_type: media.type || 'image',
                thumbnail_url: thumbnailUrl,
                caption: mediaCaption, // Utiliser la légende saisie
                visibility: 'public',
                width: dimensions.width,
                height: dimensions.height,
            };

            // Envoi des données de la story à l'API pour l'insertion en BDD
            console.log('💾 Sauvegarde des métadonnées en base de données...');
            console.log('🔗 API URL:', API_URL);
            console.log('📋 Story Data:', storyData);

            const response = await fetch(`${API_URL}/stories/new`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // Inclure un token d'authentification si nécessaire
                },
                body: JSON.stringify(storyData),
            });

            console.log('📊 Réponse API stories:', response.status);

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Une erreur est survenue lors de l\'enregistrement de la story.');
            }

            const newStory = await response.json();

            updateMyStories(newStory as StoryItem);
            onStoryUploaded();

            Alert.alert('Succès', 'Votre story a été partagée !');
            setMedia(null);
            setMediaPreview(null);
            setDimensions({ width: 0, height: 0 });
            setMediaCaption(''); // Reset caption

        } catch (error: any) {
            console.error('Erreur lors de l\'upload de la story:', error);
            Alert.alert('Erreur', `Impossible de partager la story : ${error.message || 'Une erreur inattendue est survenue.'}`);
        } finally {
            setUploading(false);
        }
    };

    const onModalClose = () => {
        setMedia(null);
        setMediaPreview(null);
        setDimensions({ width: 0, height: 0 });
        setIsTextMode(false);
        setTextContent('');
        setSelectedBgColor('#4B0082');
        setMediaCaption(''); // Reset caption
        onClose();
    };

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={onModalClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalContainer}
            >
                <View style={styles.modalContent}>
                    <ScrollView 
                        showsVerticalScrollIndicator={false}
                        style={{width: '100%'}}
                        contentContainerStyle={{alignItems: 'center', paddingBottom: 20}}
                    >
                        <Text style={styles.modalTitle}>Créer une Story</Text>

                    {!isTextMode && !mediaPreview && (
                        <>
                            <TouchableOpacity style={styles.selectMediaButton} onPress={pickMedia}>
                                <Ionicons name="image-outline" size={20} color="#fff" style={{marginRight: 10}} />
                                <Text style={styles.selectMediaButtonText}>Sélectionner un Média</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.selectMediaButton, {backgroundColor: '#8A2BE2'}]} onPress={() => setIsTextMode(true)}>
                                <Ionicons name="text-outline" size={20} color="#fff" style={{marginRight: 10}} />
                                <Text style={styles.selectMediaButtonText}>Créer Story Texte</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {isTextMode && (
                        <>
                            <View style={[styles.textPreviewContainer, {backgroundColor: selectedBgColor}]}>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Écrivez votre texte..."
                                    placeholderTextColor="rgba(255,255,255,0.6)"
                                    value={textContent}
                                    onChangeText={setTextContent}
                                    multiline
                                    maxLength={200}
                                    textAlign="center"
                                />
                            </View>
                            <Text style={styles.characterCount}>{textContent.length}/200</Text>

                            <Text style={styles.colorLabel}>Couleur de fond:</Text>
                            <View style={styles.colorPicker}>
                                {bgColors.map((color) => (
                                    <TouchableOpacity
                                        key={color}
                                        style={[
                                            styles.colorOption,
                                            {backgroundColor: color},
                                            selectedBgColor === color && styles.selectedColor
                                        ]}
                                        onPress={() => setSelectedBgColor(color)}
                                    />
                                ))}
                            </View>

                            <TouchableOpacity
                                style={[styles.uploadButton, (uploading || !textContent.trim()) && styles.uploadButtonDisabled]}
                                onPress={uploadTextStory}
                                disabled={uploading || !textContent.trim()}
                            >
                                {uploading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.uploadButtonText}>Partager</Text>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.backButton} onPress={() => setIsTextMode(false)}>
                                <Text style={styles.closeButtonText}>Retour</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {mediaPreview && !isTextMode && (
                        <>
                            <View style={[styles.mediaPreviewContainer, { aspectRatio: dimensions.width / dimensions.height }]}>
                                <Image
                                    source={{ uri: mediaPreview }}
                                    style={styles.mediaPreviewImage}
                                    resizeMode="contain"
                                />
                                {/* Overlay pour le texte sur l'image */}
                                {mediaCaption && (
                                    <View style={styles.captionOverlay}>
                                        <Text style={styles.captionOverlayText}>{mediaCaption}</Text>
                                    </View>
                                )}
                            </View>
                            
                            {/* Champ de saisie du texte */}
                            <View style={styles.captionInputContainer}>
                                <Ionicons name="text" size={20} color="#bb33ff" style={{marginRight: 10}} />
                                <TextInput
                                    style={styles.captionInput}
                                    placeholder="Ajouter du texte sur la story..."
                                    placeholderTextColor="rgba(255,255,255,0.5)"
                                    value={mediaCaption}
                                    onChangeText={setMediaCaption}
                                    maxLength={150}
                                />
                            </View>
                            <Text style={styles.captionCharCount}>{mediaCaption.length}/150</Text>

                            <TouchableOpacity
                                style={[styles.uploadButton, uploading && styles.uploadButtonDisabled]}
                                onPress={uploadStory}
                                disabled={uploading}
                            >
                                {uploading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.uploadButtonText}>Partager</Text>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.backButton} onPress={() => {
                                setMedia(null);
                                setMediaPreview(null);
                                setMediaCaption('');
                            }}>
                                <Text style={styles.closeButtonText}>Retour</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    <TouchableOpacity style={styles.closeButton} onPress={onModalClose}>
                        <Text style={styles.closeButtonText}>Annuler</Text>
                    </TouchableOpacity>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default StoryUploadModal;