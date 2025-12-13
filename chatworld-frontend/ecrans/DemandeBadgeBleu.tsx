import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Button, Alert, ActivityIndicator, Image, ScrollView, TouchableOpacity, Platform, StatusBar, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient';
import { v4 as uuidv4 } from 'uuid';
import { uploadBadgeBleuToWasabi } from '../services/wasabiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

type Props = NativeStackScreenProps<TypeNavigation, 'DemandeBadgeBleu'>;

// --- Import de l'image locale pour l'en-tête ---
const BadgeBlueHeaderImage = require('../assets/demande_badge_bleu.png'); 

// --- Palette de couleurs violet sombre ---
const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
    inputBackground: '#400040',
    placeholderText: '#999999',
    buttonDisabled: '#7733cc',
};

const EcranDemandeBadgeBleu = ({ navigation }: Props) => {
    const { user, token, loading: authLoading } = useAuth();
    const [cniPhoto, setCniPhoto] = useState<string | null>(null);
    const [selfieCni, setSelfieCni] = useState<string | null>(null);
    const [chatworldPhoto, setChatworldPhoto] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [enteredFullName, setEnteredFullName] = useState<string>('');

    useEffect(() => {
        const fetchUserProfile = async () => {
            if (authLoading) return;
            if (!user) {
                Alert.alert("Erreur", "Vous devez être connecté pour faire une demande de badge.");
                navigation.goBack();
                return;
            }

            try {
                const profileResponse = await apiClient.getUserProfile();
                if (profileResponse.error) {
                    console.error('Erreur lors du chargement du profil:', profileResponse.error);
                } else if (profileResponse.data && profileResponse.data.full_name) {
                    setEnteredFullName(profileResponse.data.full_name);
                }
            } catch (error) {
                console.error('Erreur lors du chargement du profil:', error);
            }
        };

        fetchUserProfile();
    }, [user, authLoading, navigation]);

    const pickImage = async (setImage: React.Dispatch<React.SetStateAction<string | null>>) => {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permissionResult.granted) {
            Alert.alert("Permission refusée", "Vous devez autoriser l'accès à la galerie pour choisir une image.");
            return;
        }

        const pickerResult = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
            base64: false,
        });

        if (!pickerResult.canceled && pickerResult.assets.length > 0) {
            setImage(pickerResult.assets[0].uri);
        }
    };

    const uploadImageToWasabi = async (uri: string, folder: string) => {
        try {
            const fileId = uuidv4();
            const mimeType = 'image/jpeg';
            console.log('🏅 Upload badge bleu vers Wasabi:', { fileId, folder, uri, mimeType });

            const result = await uploadBadgeBleuToWasabi(uri, fileId, folder, mimeType);
            console.log('✅ Badge bleu uploadé:', result);

            if (!result) {
                throw new Error('Aucune URL retournée par Wasabi');
            }

            return result;
        } catch (error: any) {
            console.error('❌ Erreur upload Wasabi badge bleu:', error);
            throw new Error(`Erreur upload ${folder}: ${error.message || error}`);
        }
    };

    const handleSubmitRequest = async () => {
        if (!user?.id || !token) {
            Alert.alert("Erreur", "ID utilisateur ou token non disponible. Veuillez vous reconnecter.");
            return;
        }
        if (!enteredFullName.trim() || !cniPhoto || !selfieCni || !chatworldPhoto) {
            Alert.alert("Champs manquants", "Veuillez remplir tous les champs et ajouter toutes les photos requises.");
            return;
        }

        setLoading(true);
        try {
            console.log('🏅 Début upload images badge bleu...');

            console.log('📷 Upload photo CNI...');
            const cniPhotoUrl = await uploadImageToWasabi(cniPhoto, 'cni_photos');
            console.log('✅ Photo CNI uploadée:', cniPhotoUrl);

            console.log('🤳 Upload selfie CNI...');
            const selfieCniUrl = await uploadImageToWasabi(selfieCni, 'selfie_photos');
            console.log('✅ Selfie CNI uploadé:', selfieCniUrl);

            console.log('📱 Upload photo ChatWorld...');
            const chatworldPhotoUrl = await uploadImageToWasabi(chatworldPhoto, 'chatworld_photos');
            console.log('✅ Photo ChatWorld uploadée:', chatworldPhotoUrl);

            console.log('💾 Envoi vers l\'API...');
            const requestData = {
                full_name: enteredFullName.trim(),
                cni_photo_url: cniPhotoUrl,
                selfie_cni_url: selfieCniUrl,
                chatworld_photo_url: chatworldPhotoUrl,
            };
            console.log('📋 Données à envoyer:', requestData);

            const response = await apiClient.post('/verification-requests', requestData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.status !== 200 && response.status !== 201) {
                throw new Error('Erreur lors de l\'envoi de la demande');
            }

            console.log('✅ Envoi réussi:', response.data);

            Alert.alert("Demande envoyée", "Votre demande de badge bleu a été envoyée avec succès.");
            navigation.goBack();

        } catch (e: any) {
            console.error('❌ Erreur détaillée demande badge bleu:', e);
            const errorMessage = e?.message || e?.error || 'Erreur inconnue';
            Alert.alert("Erreur", `Impossible d'envoyer votre demande. Veuillez réessayer. Détails: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    const isButtonDisabled = loading || authLoading || !user || !enteredFullName.trim() || !cniPhoto || !selfieCni || !chatworldPhoto;

    return (
        // 1. Utilisation de SafeAreaView comme conteneur principal
        <SafeAreaView style={styles.safeAreaContainer}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />

            {/* Header avec bouton retour */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Badge Bleu</Text>
                <View style={styles.placeholder} />
            </View>

            {/* 2. ScrollView pour le contenu défilant */}
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Demander un badge bleu</Text>
                <Text style={styles.description}>
                    Soumettez votre demande de vérification de profil pour obtenir un badge bleu.
                    Cela nous aide à maintenir une communauté authentique.
                </Text>

                {/* Nouvelle image d'en-tête */}
                <Image
                    source={BadgeBlueHeaderImage}
                    style={styles.headerImage}
                />

                <Text style={styles.label}>Votre Nom Complet :</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Ex: Jean Dupont"
                    placeholderTextColor={Colors.placeholderText}
                    value={enteredFullName}
                    onChangeText={setEnteredFullName}
                    editable={!loading && !authLoading}
                />

                <Text style={styles.label}>Photo de votre pièce d'identité :</Text>
                <TouchableOpacity
                    style={[styles.imagePickerButton, (loading || authLoading) && styles.imagePickerButtonDisabled]}
                    onPress={() => pickImage(setCniPhoto)}
                    disabled={loading || authLoading}
                >
                    <Text style={styles.imagePickerButtonText}>
                        {cniPhoto ? "Changer la photo pièce d'identité" : "Choisir photo pièce d'identité"}
                    </Text>
                </TouchableOpacity>
                {cniPhoto && <Image source={{ uri: cniPhoto }} style={styles.imagePreview} />}

                <Text style={styles.label}>Selfie avec votre pièce d'identité :</Text>
                <TouchableOpacity
                    style={[styles.imagePickerButton, (loading || authLoading) && styles.imagePickerButtonDisabled]}
                    onPress={() => pickImage(setSelfieCni)}
                    disabled={loading || authLoading}
                >
                    <Text style={styles.imagePickerButtonText}>
                        {selfieCni ? "Changer le selfie pièce d'identité" : "Choisir selfie pièce d'identité"}
                    </Text>
                </TouchableOpacity>
                {selfieCni && <Image source={{ uri: selfieCni }} style={styles.imagePreview} />}

                <Text style={styles.label}>Capture d'écran de votre profil ChatWorld :</Text>
                <TouchableOpacity
                    style={[styles.imagePickerButton, (loading || authLoading) && styles.imagePickerButtonDisabled]}
                    onPress={() => pickImage(setChatworldPhoto)}
                    disabled={loading || authLoading}
                >
                    <Text style={styles.imagePickerButtonText}>
                        {chatworldPhoto ? "Changer la capture" : "Choisir capture d'écran"}
                    </Text>
                </TouchableOpacity>
                {chatworldPhoto && <Image source={{ uri: chatworldPhoto }} style={styles.imagePreview} />}

                <TouchableOpacity
                    style={[styles.submitButton, isButtonDisabled && styles.submitButtonDisabled]}
                    onPress={handleSubmitRequest}
                    disabled={isButtonDisabled}
                >
                    {loading ? (
                        <ActivityIndicator size="small" color={Colors.primaryText} />
                    ) : (
                        <Text style={styles.submitButtonText}>Envoyer la demande</Text>
                    )}
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
};

// --------------------------------------------------------------------------------------------------

const styles = StyleSheet.create({
    // NOUVEAU: Le conteneur principal utilise flex: 1 et prend la couleur de fond
    safeAreaContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 12,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 10,
    },
    placeholder: {
        width: 34,
    },
    // NOUVEAU: Le contenu défilant reçoit le padding horizontal et vertical
    scrollContent: {
        padding: 20,
        alignItems: 'center',
        // Ajoute un padding supplémentaire en haut sur Android pour le statut bar (si SafeAreaView ne le gère pas parfaitement)
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 20) : 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center',
        color: Colors.primaryText,
    },
    description: {
        fontSize: 15,
        textAlign: 'center',
        marginBottom: 20,
        color: Colors.secondaryText,
    },
    headerImage: {
        width: '100%',
        height: 180, 
        resizeMode: 'contain',
        marginBottom: 30, 
        alignSelf: 'center',
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginTop: 20,
        marginBottom: 8,
        alignSelf: 'flex-start',
        color: Colors.primaryText,
    },
    input: {
        height: 50,
        borderColor: Colors.border,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        marginBottom: 20,
        fontSize: 16,
        color: Colors.primaryText,
        backgroundColor: Colors.inputBackground,
        width: '100%',
    },
    imagePickerButton: {
        backgroundColor: Colors.tertiaryBackground,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        width: '100%',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    imagePickerButtonDisabled: {
        backgroundColor: Colors.buttonDisabled,
        borderColor: Colors.border,
    },
    imagePickerButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    imagePreview: {
        width: '100%',
        height: 200,
        resizeMode: 'contain',
        marginBottom: 20,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.secondaryBackground,
    },
    submitButton: {
        backgroundColor: Colors.accent,
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        width: '100%',
        marginTop: 20,
    },
    submitButtonDisabled: {
        backgroundColor: Colors.buttonDisabled,
    },
    submitButtonText: {
        color: Colors.primaryText,
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default EcranDemandeBadgeBleu;