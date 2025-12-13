import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Image,
    Alert,
    ScrollView,
    ActivityIndicator,
    Platform,
    StatusBar,
    Dimensions
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';
import { uploadCollaborationToWasabi } from '../services/wasabiService';
import { v4 as uuidv4 } from 'uuid';

// --- Import de l'image locale ---
const PostOfferImage = require('../assets/posteoffre.png');

const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
    shadowColor: '#000000',
};

const { width: screenWidth } = Dimensions.get('window');

const EcranPosterCollaboration = () => {
    const navigation = useNavigation();
    const { user } = useAuth();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert(
                'Permission refusée',
                'Nous avons besoin de la permission d\'accéder à vos photos pour ajouter une image à votre collaboration.'
            );
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setSelectedImage(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert(
                'Permission refusée',
                'Nous avons besoin de la permission d\'accéder à votre caméra pour prendre une photo.'
            );
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setSelectedImage(result.assets[0].uri);
        }
    };

    const showImagePicker = () => {
        Alert.alert(
            'Sélectionner une image',
            'Choisissez d\'où vous voulez sélectionner une image',
            [
                { text: 'Galerie', onPress: pickImage },
                { text: 'Appareil photo', onPress: takePhoto },
                { text: 'Annuler', style: 'cancel' }
            ]
        );
    };

    const validateForm = () => {
        if (!title.trim()) {
            Alert.alert('Erreur', 'Veuillez saisir un titre pour votre collaboration.');
            return false;
        }

        if (title.trim().length < 3) {
            Alert.alert('Erreur', 'Le titre doit contenir au moins 3 caractères.');
            return false;
        }

        if (title.trim().length > 200) {
            Alert.alert('Erreur', 'Le titre ne peut pas dépasser 200 caractères.');
            return false;
        }

        if (!description.trim()) {
            Alert.alert('Erreur', 'Veuillez saisir une description pour votre collaboration.');
            return false;
        }

        if (description.trim().length < 10) {
            Alert.alert('Erreur', 'La description doit contenir au moins 10 caractères.');
            return false;
        }

        if (description.trim().length > 2000) {
            Alert.alert('Erreur', 'La description ne peut pas dépasser 2000 caractères.');
            return false;
        }

        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            return;
        }

        if (!user?.id) {
            Alert.alert('Erreur', 'Vous devez être connecté pour créer une collaboration.');
            return;
        }

        setLoading(true);

        try {
            let imageUrl: string | null = null;

            // Upload vers Wasabi si une image est sélectionnée (même logique que les stories)
            if (selectedImage) {
                try {
                    const collaborationId = uuidv4();
                    console.log('🚀 Début upload collaboration vers Wasabi');
                    console.log('📋 Détails de la collaboration:');
                    console.log('  - Collaboration ID:', collaborationId);
                    console.log('  - Image URI:', selectedImage);
                    console.log('  - Image URI type:', typeof selectedImage);
                    console.log('  - Image URI valid:', selectedImage && selectedImage.length > 0);

                    // Détecter le type MIME de l'image
                    const filename = selectedImage.split('/').pop() || 'collaboration.jpg';
                    const extension = filename.toLowerCase().split('.').pop();
                    let mimeType = 'image/jpeg';

                    if (extension === 'png') mimeType = 'image/png';
                    else if (extension === 'gif') mimeType = 'image/gif';
                    else if (extension === 'webp') mimeType = 'image/webp';

                    console.log('  - MIME Type:', mimeType);

                    // Upload du média principal vers Wasabi dans le bucket offrecollaboration
                    console.log('📤 Upload de l\'image vers Wasabi...');
                    imageUrl = await uploadCollaborationToWasabi(selectedImage, collaborationId, mimeType);
                    console.log('✅ Image uploadée avec succès:', imageUrl);
                } catch (uploadError: any) {
                    console.error('❌ Erreur upload Wasabi:', uploadError);
                    Alert.alert('Erreur d\'upload', 'Impossible d\'uploader l\'image. Veuillez réessayer.');
                    setLoading(false);
                    return;
                }
            }

            // Créer la collaboration via l'API (en JSON, pas multipart)
            console.log('📤 Création de la collaboration via API...');
            const response = await apiClient.post('/collaborations', {
                titre: title.trim(),
                description: description.trim(),
                    image_url: imageUrl // URL Wasabi ou null
            });

            if (response.data?.success) {
                Alert.alert(
                    'Succès',
                    'Votre offre de collaboration a été créée avec succès !',
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                navigation.goBack();
                            }
                        }
                    ]
                );
            } else {
                throw new Error(response.data?.message || 'Erreur lors de la création de la collaboration');
            }

        } catch (error: any) {
            console.error('❌ Erreur création collaboration:', error);

            let errorMessage = 'Une erreur est survenue lors de la création de votre collaboration.';

            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.data?.errors?.length > 0) {
                errorMessage = error.response.data.errors[0].msg;
            } else if (error.message) {
                errorMessage = error.message;
            }

            Alert.alert('Erreur', errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleGoBack = () => {
        if (title.trim() || description.trim() || selectedImage) {
            Alert.alert(
                'Confirmer la sortie',
                'Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?',
                [
                    { text: 'Rester', style: 'cancel' },
                    { text: 'Quitter', onPress: () => navigation.goBack() }
                ]
            );
        } else {
            navigation.goBack();
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            <Text style={styles.pageTitle}>Poster une Offre de Collaboration</Text>

            <Image
                source={PostOfferImage}
                style={styles.headerImage}
            />
            <View style={styles.formGroup}>
                <Text style={styles.label}>Titre de l'offre</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Ex: Recherche influenceur pour campagne mode"
                    placeholderTextColor={COLORS.secondaryText}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={200}
                    editable={!loading}
                />
                <Text style={styles.characterCount}>
                    {title.length}/200 caractères
                </Text>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Description de la collaboration</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Décrivez en détail ce que vous recherchez, les objectifs, etc."
                    placeholderTextColor={COLORS.secondaryText}
                    multiline
                    numberOfLines={6}
                    value={description}
                    onChangeText={setDescription}
                    maxLength={2000}
                    editable={!loading}
                />
                <Text style={styles.characterCount}>
                    {description.length}/2000 caractères
                </Text>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Image (Optionnel)</Text>
                <TouchableOpacity style={styles.imagePickerButton} onPress={showImagePicker} disabled={loading}>
                    <Text style={styles.imagePickerButtonText}>
                        {selectedImage ? 'Modifier l\'image' : 'Choisir une image'}
                    </Text>
                </TouchableOpacity>
                {selectedImage && (
                    <View style={styles.previewImageContainer}>
                        <Image source={{ uri: selectedImage }} style={styles.previewImage} />
                        <TouchableOpacity
                            style={styles.removeImageButton}
                            onPress={() => setSelectedImage(null)}
                            disabled={loading}
                        >
                            <Ionicons name="close-circle" size={24} color={COLORS.danger} />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

                    <TouchableOpacity
                        style={[styles.postButton, (!title.trim() || !description.trim() || loading) && styles.postButtonDisabled]}
                        onPress={handleSubmit}
                        disabled={!title.trim() || !description.trim() || loading}
                    >
                        {loading ? (
                            <ActivityIndicator color={COLORS.primaryText} />
                        ) : (
                            <Text style={[styles.postButtonText, (!title.trim() || !description.trim()) && styles.postButtonTextDisabled]}>
                                Publier l'offre
                            </Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.tipsContainer}>
                        <Text style={styles.tipsTitle}>
                            <Ionicons name="bulb" size={16} color={COLORS.accent} />
                            {' '}Conseils pour une bonne collaboration
                        </Text>
                        <Text style={styles.tipText}>• Soyez précis sur vos attentes et besoins</Text>
                        <Text style={styles.tipText}>• Mentionnez si c'est rémunéré ou en échange</Text>
                        <Text style={styles.tipText}>• Indiquez la localisation si nécessaire</Text>
                        <Text style={styles.tipText}>• Ajoutez vos coordonnées de contact</Text>
                        <Text style={styles.tipText}>• Restez professionnel et respectueux</Text>
                    </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
    },
    contentContainer: {
        padding: 20,
        paddingBottom: 40,
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 20,
        textAlign: 'center',
    },
    headerImage: {
        width: '100%',
        height: 200,
        resizeMode: 'contain',
        marginBottom: 30,
        alignSelf: 'center',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        color: COLORS.primaryText,
        marginBottom: 8,
        fontWeight: 'bold',
    },
    input: {
        backgroundColor: COLORS.secondaryBackground,
        color: COLORS.primaryText,
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 12,
        fontSize: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    textArea: {
        minHeight: 120,
        textAlignVertical: 'top',
    },
    characterCount: {
        fontSize: 12,
        color: COLORS.secondaryText,
        textAlign: 'right',
        marginTop: 5,
    },
    imagePickerButton: {
        backgroundColor: COLORS.tertiaryBackground,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    imagePickerButtonText: {
        color: COLORS.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    previewImageContainer: {
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: 200,
        borderRadius: 8,
        marginTop: 10,
        resizeMode: 'cover',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    removeImageButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        backgroundColor: 'rgba(0,0,0,0.7)',
        borderRadius: 12,
        padding: 2,
    },
    postButton: {
        backgroundColor: COLORS.accent,
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 30,
        shadowColor: COLORS.shadowColor,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 5,
        elevation: 8,
    },
    postButtonDisabled: {
        backgroundColor: COLORS.tertiaryBackground,
    },
    postButtonText: {
        color: COLORS.primaryText,
        fontSize: 18,
        fontWeight: 'bold',
    },
    postButtonTextDisabled: {
        color: COLORS.secondaryText,
    },
    tipsContainer: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginTop: 10,
    },
    tipsTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.primaryText,
        marginBottom: 10,
    },
    tipText: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 5,
        lineHeight: 20,
    },
});

export default EcranPosterCollaboration;