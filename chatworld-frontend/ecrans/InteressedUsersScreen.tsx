import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    Image,
    TouchableOpacity,
    Alert,
    SafeAreaView,
    Platform,
    StatusBar
} from 'react-native';
import { useRoute, useNavigation, NavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../src/apiClient';

// --- Import de l'image par défaut ---
const DefaultProfileImage = require('../assets/default.png');

// Définir les types pour les données utilisateur
interface InterestedUser {
    id: string; // ID de l'utilisateur
    email: string;
    prenom?: string;
    nom?: string;
    photo?: string;
}

// Palette de couleurs (pour la cohérence)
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
    darkOverlay: 'rgba(0,0,0,0.85)',
};

const InteressedUsersScreen = () => {
    const route = useRoute();
    const navigation = useNavigation<NavigationProp<any>>();
    const { productId, productName } = route.params as { productId: string, productName: string };

    const [interestedUsers, setInterestedUsers] = useState<InterestedUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [productData, setProductData] = useState<any>(null);

    const getCurrentUserId = async () => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                return null;
            }
            return authResponse.data.user.id;
        } catch (error) {
            console.error('Erreur lors de la vérification de l\'authentification:', error);
            return null;
        }
    };

    const fetchInterestedUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const currentUserId = await getCurrentUserId();
            if (!currentUserId) {
                Alert.alert("Connexion requise", "Vous devez être connecté pour voir les utilisateurs intéressés.");
                navigation.goBack();
                return;
            }

            // Vérifier que l'utilisateur est bien le vendeur du produit
            const productResponse = await apiClient.get(`/products/${productId}`);
            if (!productResponse || !productResponse.data) {
                throw new Error("Produit introuvable.");
            }
            const productDataResponse = productResponse.data.data || productResponse.data;

            // Stocker les données du produit pour afficher l'image
            setProductData(productDataResponse);

            if (productDataResponse.product && productDataResponse.product.user_id !== currentUserId) {
                Alert.alert("Accès non autorisé", "Vous n'êtes pas le vendeur de ce produit.");
                navigation.goBack();
                return;
            } else if (productDataResponse.user_id && productDataResponse.user_id !== currentUserId) {
                Alert.alert("Accès non autorisé", "Vous n'êtes pas le vendeur de ce produit.");
                navigation.goBack();
                return;
            }

            // Récupérer les utilisateurs intéressés via l'API Express
            console.log('🔍 [INTERESTED USERS] Récupération pour productId:', productId);
            const interestResponse = await apiClient.get(`/products/${productId}/interested`);
            
            if (!interestResponse || interestResponse.status !== 200) {
                throw new Error("Impossible de charger les utilisateurs intéressés.");
            }

            const responseData = interestResponse.data;
            console.log('🔍 [INTERESTED USERS] Réponse API:', responseData);
            
            const data = responseData?.data || responseData;
            
            if (data) {
                const users: InterestedUser[] = data.map((item: any) => ({
                    id: item.id,
                    prenom: item.prenom || 'Utilisateur',
                    nom: item.nom || 'Inconnu',
                    photo: item.photo || null,
                    email: item.username || 'N/A'
                }));
                setInterestedUsers(users);
            }
        } catch (err: any) {
            console.error("Erreur de chargement:", err.message);
            setError(`Erreur de chargement: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, [productId, navigation]);

    useEffect(() => {
        fetchInterestedUsers();
    }, [fetchInterestedUsers]);

    const getProfileImageSource = (photoUrl: string | undefined | null) => {
        let finalPhotoUrl = photoUrl && typeof photoUrl === 'string' && photoUrl.trim() !== '' && photoUrl !== 'default_photo_url'
            ? photoUrl : null;
        if (finalPhotoUrl && !finalPhotoUrl.startsWith('http')) {
            finalPhotoUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${finalPhotoUrl}`;
        }
        return finalPhotoUrl ? { uri: finalPhotoUrl } : DefaultProfileImage;
    };

    const getProductImageSource = () => {
        // Essayer différentes structures de données possibles pour l'image du produit
        const product = productData?.product || productData;
        let imageUrl = null;

        console.log('🖼️ [PRODUCT IMAGE] Données produit:', product);

        // Essayer différentes propriétés possibles - EN PRIORITÉ photo_url qui est le bon champ
        if (product?.photo_url) {
            imageUrl = product.photo_url;
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans photo_url:', imageUrl);
        } else if (product?.images && Array.isArray(product.images) && product.images.length > 0) {
            imageUrl = product.images[0];
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans images[]:', imageUrl);
        } else if (product?.image) {
            imageUrl = product.image;
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans image:', imageUrl);
        } else if (product?.image_url) {
            imageUrl = product.image_url;
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans image_url:', imageUrl);
        } else if (product?.photo) {
            imageUrl = product.photo;
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans photo:', imageUrl);
        } else if (product?.photos && Array.isArray(product.photos) && product.photos.length > 0) {
            imageUrl = product.photos[0];
            console.log('🖼️ [PRODUCT IMAGE] Trouvé dans photos[]:', imageUrl);
        }

        // Construire l'URL complète si nécessaire
        if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim() !== '') {
            if (!imageUrl.startsWith('http')) {
                // Pour les produits, utiliser le bon bucket Wasabi
                const fullUrl = `https://s3.eu-west-2.wasabisys.com/filactualiter/${imageUrl}`;
                console.log('🖼️ [PRODUCT IMAGE] URL complète construite:', fullUrl);
                return { uri: fullUrl };
            } else {
                console.log('🖼️ [PRODUCT IMAGE] URL déjà complète:', imageUrl);
                return { uri: imageUrl };
            }
        }

        console.log('❌ [PRODUCT IMAGE] Aucune image trouvée, utilisation du placeholder');
        return { uri: "https://via.placeholder.com/60x60/bb33ff/ffffff?text=PROD" };
    };

    const renderInterestedUser = ({ item }: { item: InterestedUser }) => (
        <View style={styles.interestCard}>
            <TouchableOpacity
                style={styles.userHeader}
                onPress={() => navigation.navigate('AutreProfilUtilisateur', { userId: item.id })}
            >
                <Image
                    source={getProfileImageSource(item.photo)}
                    style={styles.profileImage}
                    onError={(e) => console.log('❌ ERREUR CHARGEMENT PHOTO UTILISATEUR INTÉRESSÉ:', item.prenom, item.photo, e.nativeEvent.error)}
                />
                <View style={styles.userHeaderInfo}>
                    <View style={styles.userNameRow}>
                        <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
                        <Text style={styles.proBadge}>✓ PRO</Text>
                    </View>
                    <Text style={styles.interestDate}>Intéressé le 28/09/2025</Text>
                </View>
            </TouchableOpacity>
            
            <View style={styles.divider} />
            
            <View style={styles.offerSection}>
                <Text style={styles.offerTitle}>🛍️ Produit d'intérêt :</Text>
                <View style={styles.offerContent}>
                    <Image
                        source={getProductImageSource()}
                        style={styles.offerImage}
                    />
                    <View style={styles.offerDetails}>
                        <Text style={styles.offerName}>{productName}</Text>
                        <Text style={styles.offerDescription}>Produit qui intéresse cet utilisateur</Text>
                    </View>
                </View>
                <Text style={styles.messageText}>💬 Message : "Je suis intéressé par ce produit"</Text>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.feedbackContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.feedbackText}>Chargement des utilisateurs intéressés...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.feedbackContainer}>
                <Ionicons name="alert-circle-outline" size={30} color={Colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={fetchInterestedUsers}>
                    <Text style={styles.retryButtonText}>Réessayer</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>Intérêts pour le produit</Text>
                    <Text style={styles.productNameHeader}>{productName}</Text>
                </View>
            </View>

            <View style={styles.container}>
                {interestedUsers.length === 0 ? (
                    <Text style={styles.noUsersText}>Aucun utilisateur n'a manifesté d'intérêt pour ce produit pour le moment.</Text>
                ) : (
                    <FlatList
                        data={interestedUsers}
                        renderItem={renderInterestedUser}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.listContent}
                    />
                )}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitleContainer: {
        alignItems: 'center',
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
        padding: 5,
    },
    container: {
        flex: 1,
        paddingHorizontal: 15,
        paddingTop: 20,
    },
    productNameHeader: {
        fontSize: 16,
        fontWeight: '600',
        marginTop: 5,
        color: Colors.accent,
        textAlign: 'center',
    },
    listContent: {
        paddingBottom: 20,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: Colors.darkOverlay,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 3,
    },
    interestCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
        shadowColor: Colors.darkOverlay,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 3,
    },
    userHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    userHeaderInfo: {
        flex: 1,
        marginLeft: 10,
    },
    userNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    proBadge: {
        fontSize: 12,
        color: Colors.success,
        fontWeight: 'bold',
        marginLeft: 8,
        backgroundColor: Colors.tertiaryBackground,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    userHandle: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 2,
    },
    interestDate: {
        fontSize: 12,
        color: Colors.accent,
        fontStyle: 'italic',
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 10,
    },
    offerSection: {
        flex: 1,
    },
    offerTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 8,
    },
    offerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    offerImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
        marginRight: 10,
        backgroundColor: Colors.tertiaryBackground,
    },
    offerDetails: {
        flex: 1,
    },
    offerName: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primaryText,
        marginBottom: 2,
    },
    offerDescription: {
        fontSize: 12,
        color: Colors.secondaryText,
    },
    messageText: {
        fontSize: 13,
        color: Colors.primaryText,
        fontStyle: 'italic',
        backgroundColor: Colors.tertiaryBackground,
        padding: 8,
        borderRadius: 6,
        marginTop: 5,
    },
    profileImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        backgroundColor: Colors.tertiaryBackground,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    userInfo: {
        flex: 1,
    },
    userEmail: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginTop: 2,
    },
    noUsersText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    feedbackContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
        padding: 20,
    },
    feedbackText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    errorText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.danger,
        textAlign: 'center',
    },
    retryButton: {
        backgroundColor: Colors.accent,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
        marginTop: 20,
    },
    retryButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default InteressedUsersScreen;