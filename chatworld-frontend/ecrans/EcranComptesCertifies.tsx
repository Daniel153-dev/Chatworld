import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, Image, TouchableOpacity, Alert, StatusBar, Button, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { API_BASE_URL } from '../config/apiConfig';

// Import des assets locaux
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');
const CertifiedAccountsImage = require('../assets/compte_certifier.png');

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    darkOverlay: 'rgba(0,0,0,0.6)',
    followButtonBackground: '#bb33ff',
    followButtonText: '#ffffff',
    separator: '#660066',
    verifiedBadge: '#4CAF50',
};

interface UserProfile {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified: boolean;
    followers_count: number;
    is_following: boolean;
}

type Props = NativeStackScreenProps<TypeNavigation, 'EcranComptesCertifies'>;

const EcranComptesCertifies = ({ navigation }: Props) => {
    const { user, token, loading: authLoading } = useAuth();
    const [certifiedUsers, setCertifiedUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchCertifiedUsers = useCallback(async () => {
        setLoading(true);
        setError(null);

        if (authLoading) return;
        
        if (!user || !token) {
            Alert.alert("Session expirée", "Veuillez vous reconnecter.");
            setLoading(false);
            return;
        }

        try {
            console.log('🔍 Appel API:', `${API_BASE_URL}/users/verified`);
            const response = await fetch(`${API_BASE_URL}/users/verified`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });
            console.log('📡 Réponse API:', response.status);

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Impossible de charger les comptes certifiés.');
            }

            const data = await response.json();
            console.log('📊 Données reçues:', data);
            setCertifiedUsers(data.data || data);
        } catch (err: any) {
            console.error("Erreur de l'API :", err);
            setError(err.message || "Une erreur inattendue est survenue.");
        } finally {
            setLoading(false);
        }
    }, [user, token, authLoading]);

    useEffect(() => {
        fetchCertifiedUsers();
    }, [fetchCertifiedUsers]);

    const renderUserItem = useCallback(({ item: user }: { item: UserProfile }) => {
        // Logique améliorée pour la photo de profil par défaut
        const shouldUseDefaultPhoto = !user.photo || 
                                    user.photo === 'https://via.placeholder.com/100' || 
                                    user.photo === 'default_photo_url' ||
                                    user.photo.includes('default.png');
        
        const profileImageSource = shouldUseDefaultPhoto ? DefaultProfileImage : { uri: user.photo };

        return (
            <TouchableOpacity
                style={certifiedStyles.userItem}
                onPress={() => navigation.push('AutreProfilUtilisateur', { userId: user.id })}
            >
                <Image
                    source={profileImageSource}
                    defaultSource={DefaultProfileImage}
                    style={certifiedStyles.profilePhoto}
                    onError={(e) => console.log("ERREUR CHARGEMENT PHOTO PROFIL CERTIFIE:", user.id, user.photo, e.nativeEvent.error)}
                />
                <View style={certifiedStyles.userInfo}>
                    <View style={certifiedStyles.nameContainer}>
                        <Text style={certifiedStyles.userName}>{user.prenom} {user.nom}</Text>
                        {user.badge_verified && (
                            <Image
                                source={VerifiedBadgeImage}
                                style={certifiedStyles.verifiedBadge}
                            />
                        )}
                    </View>

                </View>
            </TouchableOpacity>
        );
    }, [navigation]);

    if (loading) {
        return (
            <View style={certifiedStyles.centered}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={certifiedStyles.loadingText}>Chargement des comptes certifiés...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={certifiedStyles.centered}>
                <Text style={certifiedStyles.errorText}>{error}</Text>
                <Button title="Réessayer" onPress={fetchCertifiedUsers} color={Colors.accent} />
            </View>
        );
    }

    return (
        <SafeAreaView style={certifiedStyles.safeArea}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />

            {/* Header avec bouton retour */}
            <View style={certifiedStyles.topHeader}>
                <TouchableOpacity style={certifiedStyles.backButton} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={certifiedStyles.topHeaderTitle}>Comptes Certifiés</Text>
                <View style={certifiedStyles.placeholder} />
            </View>

            <View style={certifiedStyles.container}>
                {/* Image en haut, bien visible */}
                <View style={certifiedStyles.headerContainer}>
                    <Image
                        source={CertifiedAccountsImage}
                        style={certifiedStyles.headerImage}
                        resizeMode="contain"
                    />
                    <Text style={certifiedStyles.title}>Comptes Certifiés</Text>
                <Text style={certifiedStyles.subtitle}>
                    Découvrez les comptes certifiés et célébrités de ChatWorld
                </Text>
            </View>
            
            {/* Liste des utilisateurs */}
            <View style={certifiedStyles.listContainer}>
                {certifiedUsers.length === 0 ? (
                    <View style={certifiedStyles.centered}>
                        <Text style={certifiedStyles.noUsersText}>Aucun compte certifié trouvé pour le moment.</Text>
                    </View>
                ) : (
                    <FlatList
                        data={certifiedUsers}
                        renderItem={renderUserItem}
                        keyExtractor={(item) => item.id}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={certifiedStyles.listContent}
                    />
                )}
            </View>
            </View>
        </SafeAreaView>
    );
};

const certifiedStyles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    topHeader: {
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
    topHeaderTitle: {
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
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: 20,
    },
    headerContainer: {
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    headerImage: {
        width: 200,
        height: 200,
        marginBottom: 15,
    },
    listContainer: {
        flex: 1,
        paddingHorizontal: 15,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 10,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginBottom: 20,
        fontStyle: 'italic',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    errorText: {
        color: Colors.danger,
        textAlign: 'center',
        marginBottom: 20,
        fontSize: 16,
    },
    noUsersText: {
        fontSize: 18,
        color: Colors.secondaryText,
        textAlign: 'center',
    },
    listContent: {
        paddingBottom: 20,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: Colors.darkOverlay,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    profilePhoto: {
        width: 65,
        height: 65,
        borderRadius: 32.5,
        marginRight: 18,
        borderWidth: 3,
        borderColor: Colors.accent,
    },
    userInfo: {
        flexDirection: 'column',
        alignItems: 'flex-start',
        flex: 1,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userName: {
        fontSize: 19,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginRight: 8,
    },
    verifiedBadge: {
        width: 24,
        height: 24,
        resizeMode: 'contain',
    },
});

export default EcranComptesCertifies;