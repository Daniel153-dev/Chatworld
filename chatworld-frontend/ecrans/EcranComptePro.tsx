import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Alert, Modal, FlatList, SafeAreaView, Platform, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient'; // Utilisation de l'API client centralisé

// --- DÉFINITION DES COULEURS ---
const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    verifiedBadge: '#4CAF50',
    proBackground: '#5c005c',
    proText: '#e0b3ff',
    modalBackground: 'rgba(0, 0, 0, 0.7)',
    modalContent: '#330033',
    categoryItem: '#4d004d',
    selectedCategoryItem: '#bb33ff',
};

// --- LISTE COMPLÈTE DES CATÉGORIES PROFESSIONNELLES ---
const categoriesPro = [
    'Artiste', 'Artisan', 'Acteur', 'Écrivain', 'Poète', 'Président', 'Politicien',
    'Développeur', 'Programmeur', 'Ingénieur', 'Scientifique', 'Designer', 'Architecte',
    'Éducateur', 'Enseignant', 'Professeur', 'Entrepreneur', "Dirigeant d'entreprise",
    'Directeur général', 'Coach', 'Consultant', 'Photographe', 'Vidéaste', 'Cinéma et télévision',
    'Musicien', 'DJ', 'Compositeur', 'Cuisinier', 'Chef', 'Critique culinaire', 'Médecin',
    'Dentiste', 'Infirmier', 'Avocat', 'Juge', 'Juriste', 'Créateur numérique', 'Blogueur',
    'Influenceur', 'Influenceur de mode', 'Influenceur de voyage', 'Influenceur de fitness',
    'Modèle', 'Mannequin', 'Styliste', 'Journaliste', 'Chroniqueur', 'Journaliste sportif',
    'Humoriste', 'Comédien', 'Producteur de musique', 'Auteur-compositeur', 'Auteur',
    'Illustrateur', 'Dessinateur de BD', 'Athlète', 'Entraîneur personnel', 'Nutritionniste',
    'Diététicien', 'Barman', 'Boulanger', 'Pâtissier', 'Chef de projet', 'Gestionnaire de communauté',
    'Spécialiste en marketing', "Décorateur d'intérieur", 'Paysagiste', 'Fleuriste',
    'Coiffeur', 'Maquilleur', 'Esthéticien', 'Tatoueur', 'Perceur', 'Danseur', 'Chorégraphe',
    'Thérapeute', 'Psychologue', 'Masseur', "Organisateur d'événements", 'Animateur',
    'Guide touristique', 'Agent immobilier', 'Comptable', 'Financier', 'Conseiller en investissement',
    'Chercheur', 'Scientifique de données', 'Développeur de jeux vidéo', 'Streameur',
    'Commentateur de jeux', 'Autre',
];

type Props = NativeStackScreenProps<TypeNavigation, 'EcranComptePro'>;

const EcranComptePro = ({ navigation }: Props) => {
    const { user, token, loading: authLoading, logout } = useAuth();
    const [loading, setLoading] = useState(true);
    const [isPro, setIsPro] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [modalVisible, setModalVisible] = useState(false);

    const handleAuthenticationError = useCallback(() => {
        Alert.alert("Session expirée", "Veuillez vous reconnecter.");
        logout();
    }, [logout]);

    useEffect(() => {
        const getProfile = async () => {
            if (authLoading) return;
            if (!user || !token) {
                handleAuthenticationError();
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                // Utilisation de la méthode getUserProfile qui gère déjà l'authentification
                const response = await apiClient.getUserProfile();

                if (response.error) {
                    throw new Error(response.error);
                }

                const data = response.data;
                setIsPro(data.is_pro);
                setSelectedCategory(data.categorie_pro);
            } catch (err: any) {
                console.error("Erreur API:", err);
                Alert.alert("Erreur", "Impossible de charger les informations du compte professionnel.");
            } finally {
                setLoading(false);
            }
        };

        getProfile();
    }, [user, token, authLoading, handleAuthenticationError]);

    const handleSaveProStatus = async () => {
        if (!user || !token) {
            handleAuthenticationError();
            return;
        }

        if (isPro && !selectedCategory) {
            Alert.alert('Erreur', 'Veuillez sélectionner une catégorie professionnelle.');
            return;
        }

        setLoading(true);
        try {
            const updates = {
                is_pro: isPro,
                categorie_pro: isPro ? selectedCategory : null,
            };

            const response = await apiClient.updateUserProfile(updates);

            if (response.error) {
                throw new Error(response.error);
            }

            Alert.alert("Succès", "Votre statut professionnel a été mis à jour avec succès !");
            navigation.goBack();
        } catch (err: any) {
            console.error("Erreur lors de la sauvegarde:", err);
            Alert.alert("Erreur", err.message);
        } finally {
            setLoading(false);
        }
    };

    const renderCategoryModal = () => (
        <Modal
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Sélectionnez une catégorie</Text>
                    <FlatList
                        data={categoriesPro}
                        keyExtractor={item => item}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[
                                    styles.categoryItem,
                                    selectedCategory === item && styles.categoryItemSelected,
                                ]}
                                onPress={() => {
                                    setSelectedCategory(item);
                                    setModalVisible(false);
                                }}
                            >
                                <Text style={styles.categoryItemText}>{item}</Text>
                            </TouchableOpacity>
                        )}
                    />
                    <TouchableOpacity
                        style={styles.modalCloseButton}
                        onPress={() => setModalVisible(false)}
                    >
                        <Text style={styles.modalCloseButtonText}>Fermer</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    if (loading || authLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingText}>Chargement des informations...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mon Compte Professionnel</Text>
            </View>
            <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
                <View style={styles.card}>
                    <View style={styles.row}>
                        <Ionicons name="briefcase-outline" size={24} color={COLORS.primaryText} style={styles.icon} />
                        <Text style={styles.label}>Statut du compte :</Text>
                        <Text style={isPro ? styles.statusPro : styles.statusPerso}>
                            {isPro ? 'Professionnel' : 'Personnel'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.toggleButton, { backgroundColor: isPro ? COLORS.danger : COLORS.accent }]}
                        onPress={() => setIsPro(prev => !prev)}
                        disabled={loading}
                    >
                        <Text style={styles.toggleButtonText}>
                            {isPro ? 'Passer en compte personnel' : 'Passer en compte professionnel'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {isPro && (
                    <View style={styles.card}>
                        <View style={styles.row}>
                            <Ionicons name="pricetag-outline" size={24} color={COLORS.primaryText} style={styles.icon} />
                            <Text style={styles.label}>Catégorie professionnelle :</Text>
                        </View>
                        <TouchableOpacity style={styles.categoryInput} onPress={() => setModalVisible(true)}>
                            <Text style={styles.categoryInputText}>
                                {selectedCategory ? selectedCategory : 'Sélectionnez une catégorie...'}
                            </Text>
                            <Ionicons name="chevron-down-outline" size={20} color={COLORS.secondaryText} />
                        </TouchableOpacity>
                    </View>
                )}

                <View style={styles.infoSection}>
                    <Text style={styles.infoTitle}>Informations sur le compte professionnel :</Text>
                    <Text style={styles.infoText}>
                        Un compte professionnel vous permet de mettre en avant vos services, produits ou œuvres.
                        Vous pouvez spécifier votre catégorie professionnelle pour être trouvé plus facilement par des clients ou des collaborateurs potentiels.
                    </Text>
                    <Text style={styles.infoText}>
                        Vous aurez accès à des fonctionnalités supplémentaires comme les statistiques avancées, la mise en avant de produits/services et la collaboration avec d'autres professionnels.
                    </Text>
                    {!isPro && (
                        <Text style={styles.infoWarning}>
                            Si vous passez en compte personnel, votre catégorie professionnelle sera effacée et vous perdrez l'accès aux fonctionnalités dédiées aux professionnels.
                        </Text>
                    )}
                </View>

                <TouchableOpacity style={styles.saveButton} onPress={handleSaveProStatus} disabled={loading || authLoading}>
                    <Text style={styles.saveButtonText}>Enregistrer les modifications</Text>
                </TouchableOpacity>

                {renderCategoryModal()}
            </ScrollView>
        </SafeAreaView>
    );
};

// --- STYLESHEET POUR LE COMPOSANT ---
const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: COLORS.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
    },
    container: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
    },
    contentContainer: {
        padding: 20,
        alignItems: 'center',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        color: COLORS.secondaryText,
        fontSize: 16,
    },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 30,
        textAlign: 'center',
    },
    card: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: COLORS.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    icon: {
        marginRight: 10,
    },
    label: {
        fontSize: 18,
        color: COLORS.secondaryText,
        fontWeight: '600',
    },
    statusPro: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.accent,
        marginLeft: 10,
    },
    statusPerso: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.secondaryText,
        marginLeft: 10,
    },
    toggleButton: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        width: '100%',
    },
    toggleButtonText: {
        color: COLORS.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    categoryInput: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 15,
        marginTop: 10,
    },
    categoryInputText: {
        color: COLORS.primaryText,
        fontSize: 16,
    },
    infoSection: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 15,
        padding: 20,
        width: '100%',
        maxWidth: 400,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginTop: 20,
    },
    infoTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 10,
    },
    infoText: {
        fontSize: 14,
        color: COLORS.secondaryText,
        lineHeight: 20,
        marginBottom: 8,
    },
    infoWarning: {
        fontSize: 14,
        color: COLORS.danger,
        lineHeight: 20,
        marginTop: 10,
        fontWeight: 'bold',
    },
    saveButton: {
        backgroundColor: COLORS.accent,
        paddingVertical: 15,
        paddingHorizontal: 30,
        borderRadius: 25,
        marginTop: 30,
        width: '100%',
        maxWidth: 300,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    saveButtonText: {
        color: COLORS.primaryText,
        fontSize: 18,
        fontWeight: 'bold',
    },
    // --- STYLES DU MODAL ---
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.modalBackground,
    },
    modalContent: {
        width: '85%',
        maxHeight: '70%',
        backgroundColor: COLORS.modalContent,
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 20,
        textAlign: 'center',
    },
    categoryItem: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        width: '100%',
        backgroundColor: COLORS.categoryItem,
        borderRadius: 10,
        marginBottom: 10,
        alignItems: 'center',
    },
    categoryItemSelected: {
        backgroundColor: COLORS.selectedCategoryItem,
    },
    categoryItemText: {
        color: COLORS.primaryText,
        fontSize: 16,
        fontWeight: '600',
    },
    modalCloseButton: {
        marginTop: 20,
        padding: 12,
        backgroundColor: COLORS.border,
        borderRadius: 20,
        width: '100%',
        alignItems: 'center',
    },
    modalCloseButtonText: {
        color: COLORS.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default EcranComptePro;