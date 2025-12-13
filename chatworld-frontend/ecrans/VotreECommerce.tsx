// ecrans/EcranVotreECommerce.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, FlatList, ActivityIndicator, Dimensions, Modal, Alert, SafeAreaView, StatusBar } from 'react-native';
import { useProducts, Produit } from '../components/ProductContext';
import { MaterialIcons, MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient';
import ProductDetailsModal from '../components/ProductDetailsModal';
import { API_BASE_URL } from '../config/apiConfig';

const { width, height } = Dimensions.get('window');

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
    lightOverlay: 'rgba(255,255,255,0.25)',
};

// URL du serveur pour les images (sans /api)
const API_URL = API_BASE_URL.replace('/api', '');

const EcranVotreECommerce = () => {
    const { products, loading, error, fetchProducts, fetchMyProducts } = useProducts();
    const [selectedCategory, setSelectedCategory] = useState<string | null>('Toutes');
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [showMyProductsOnly, setShowMyProductsOnly] = useState<boolean>(false);
    const [showProductModal, setShowProductModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Produit | null>(null);
    const [selectedCountry, setSelectedCountry] = useState<string | null>('Tous');
    const [priceRange, setPriceRange] = useState<string | null>('Tous');
    const [showFiltersModal, setShowFiltersModal] = useState(false);

    const navigation = useNavigation<NavigationProp<TypeNavigation>>();

    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const authResponse = await apiClient.verifyToken();
                if (authResponse.error || !authResponse.data?.valid) {
                    setCurrentUserId(null);
                } else {
                    setCurrentUserId(authResponse.data.user.id);
                }
            } catch (error) {
                console.error('Erreur lors de la vérification de l\'authentification:', error);
                setCurrentUserId(null);
            }
        };
        fetchCurrentUser();
    }, []);

    useEffect(() => {
        if (showMyProductsOnly) {
            fetchMyProducts();
        } else {
            fetchProducts();
        }
        setSelectedCategory('Toutes');
    }, [showMyProductsOnly, fetchProducts, fetchMyProducts]);

    const categories = [
        { name: 'Toutes', iconName: 'apps' },
        { name: 'Mode et accessoires', iconName: 'tshirt-crew' },
        { name: 'Électronique et tech', iconName: 'laptop' },
        { name: 'Maison et déco', iconName: 'sofa' },
        { name: 'Beauté et soins', iconName: 'face-mask' },
        { name: 'Santé et bien-être', iconName: 'heart-pulse' },
        { name: 'Enfant et bébé', iconName: 'baby-carriage' },
        { name: 'Alimentation et boisson', iconName: 'food-apple' },
        { name: 'Livre et éducation', iconName: 'book-open-outline' },
        { name: 'Divertissement', iconName: 'gamepad-variant-outline' },
    ];

    /**
     * Vérifie si un produit est expiré en fonction de son abonnement.
     * Un produit en forfait gratuit expire après 7 jours, un produit payant après 30 jours.
     * @param product Le produit à vérifier.
     * @returns true si le produit est expiré, false sinon.
     */
    const isProductExpired = (product: Produit): boolean => {
        if (!product.created_at || !product.abonnement_type) {
            return false;
        }

        const productCreatedAt = new Date(product.created_at);
        const now = new Date();
        const diffInDays = (now.getTime() - productCreatedAt.getTime()) / (1000 * 60 * 60 * 24);

        if (product.abonnement_type === 'Gratuit') {
            return diffInDays > 7;
        } else if (product.abonnement_type === 'Payant') {
            return diffInDays > 30;
        }

        return false;
    };

    const pays = [
        'Afghanistan', 'Afrique du Sud', 'Albanie', 'Algérie', 'Allemagne', 'Andorre', 'Angola',
        'Antigua-et-Barbuda', 'Arabie saoudite', 'Argentine', 'Arménie', 'Australie', 'Autriche',
        'Azerbaïdjan', 'Bahamas', 'Bahreïn', 'Bangladesh', 'Barbade', 'Belgique', 'Belize',
        'Bénin', 'Bhoutan', 'Biélorussie', 'Birmanie', 'Bolivie', 'Bosnie-Herzégovine', 'Botswana',
        'Brésil', 'Brunei', 'Bulgarie', 'Burkina Faso', 'Burundi', 'Cambodge', 'Cameroun',
        'Canada', 'Cap-Vert', 'Centrafrique', 'Chili', 'Chine', 'Chypre', 'Colombie', 'Comores',
        'Congo', 'Corée du Nord', 'Corée du Sud', 'Costa Rica', "Côte d'Ivoire", 'Croatie',
        'Cuba', 'Danemark', 'Djibouti', 'Dominique', 'Égypte', 'Émirats arabes unis', 'Équateur',
        'Érythrée', 'Espagne', 'Estonie', 'Eswatini', 'États-Unis', 'Éthiopie', 'Fidji',
        'Finlande', 'France', 'Gabon', 'Gambie', 'Géorgie', 'Ghana', 'Grèce', 'Grenade',
        'Guatemala', 'Guinée', 'Guinée-Bissau', 'Guinée équatoriale', 'Guyana', 'Haïti', 'Honduras',
        'Hongrie', 'Inde', 'Indonésie', 'Irak', 'Iran', 'Irlande', 'Islande', 'Israël', 'Italie',
        'Jamaïque', 'Japon', 'Jordanie', 'Kazakhstan', 'Kenya', 'Kirghizistan', 'Kiribati',
        'Kosovo', 'Koweït', 'Laos', 'Lesotho', 'Lettonie', 'Liban', 'Libéria', 'Libye',
        'Liechtenstein', 'Lituanie', 'Luxembourg', 'Macédoine du Nord', 'Madagascar', 'Malaisie',
        'Malawi', 'Maldives', 'Mali', 'Malte', 'Maroc', 'Marshall', 'Maurice', 'Mauritanie',
        'Mexique', 'Micronésie', 'Moldavie', 'Monaco', 'Mongolie', 'Monténégro', 'Mozambique',
        'Namibie', 'Nauru', 'Népal', 'Nicaragua', 'Niger', 'Nigéria', 'Norvège', 'Nouvelle-Zélande',
        'Oman', 'Ouganda', 'Ouzbékistan', 'Pakistan', 'Palaos', 'Palestine', 'Panama',
        'Papouasie-Nouvelle-Guinée', 'Paraguay', 'Pays-Bas', 'Pérou', 'Philippines', 'Pologne',
        'Portugal', 'Qatar', 'République démocratique du Congo', 'République dominicaine',
        'République tchèque', 'Roumanie', 'Royaume-Uni', 'Russie', 'Rwanda', 'Saint-Christophe-et-Niévès',
        'Saint-Marin', 'Saint-Vincent-et-les-Grenadines', 'Sainte-Lucie', 'Salomon', 'Salvador',
        'Samoa', 'São Tomé-et-Príncipe', 'Sénégal', 'Serbie', 'Seychelles', 'Sierra Leone',
        'Singapour', 'Slovaquie', 'Slovénie', 'Somalie', 'Soudan', 'Soudan du Sud', 'Sri Lanka',
        'Suède', 'Suisse', 'Suriname', 'Syrie', 'Tadjikistan', 'Tanzanie', 'Tchad', 'Thaïlande',
        'Timor oriental', 'Togo', 'Tonga', 'Trinité-et-Tobago', 'Tunisie', 'Turkménistan',
        'Turquie', 'Tuvalu', 'Ukraine', 'Uruguay', 'Vanuatu', 'Vatican', 'Venezuela', 'Vietnam',
        'Yémen', 'Zambie', 'Zimbabwe'
    ];

    const priceRanges = [
        'Tous',
        'Moins de 10 €',
        '10 € - 50 €',
        '50 € - 100 €',
        '100 € - 500 €',
        'Plus de 500 €'
    ];

    const filteredProducts = products
        .filter(product => !isProductExpired(product))
        .filter(product =>
            selectedCategory === 'Toutes' || selectedCategory === null || product.categorie === selectedCategory
        )
        .filter(product => {
            if (selectedCountry === 'Tous' || !selectedCountry) return true;
            return product.pays === selectedCountry;
        })
        .filter(product => {
            if (priceRange === 'Tous' || !priceRange) return true;
            const price = product.prix;
            switch (priceRange) {
                case 'Moins de 10 €':
                    return price < 10;
                case '10 € - 50 €':
                    return price >= 10 && price <= 50;
                case '50 € - 100 €':
                    return price >= 50 && price <= 100;
                case '100 € - 500 €':
                    return price >= 100 && price <= 500;
                case 'Plus de 500 €':
                    return price > 500;
                default:
                    return true;
            }
        });

    /**
    * Génère une URL publique pour une image.
    * Cette fonction peut être utilisée pour les images de profil ou de produit.
    * @param imagePath Le chemin de l'image.
    * @returns L'URL publique de l'image ou une URL par défaut si le chemin est nul.
    */
    const getPublicImageUrl = useCallback((imagePath: string | null): string => {
        
        if (!imagePath) {
            // URL générique ou chemin vers une ressource locale
            return `${API_URL}/images/default.png`;
        }
        // Si c'est déjà une URL complète (par ex., une URL Wasabi), la retourner directement
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        // Pour les chemins d'image provenant de votre backend, construisez l'URL complète
        return `${API_URL}/images/${imagePath}`;
    }, []);

    const handleImagePress = (imageUri: string) => {
        setSelectedImageUri(getPublicImageUrl(imageUri));
        setModalVisible(true);
    };

    const handleCloseModal = () => {
        setModalVisible(false);
        setSelectedImageUri(null);
    };

    const handleInterestPress = async (productId: string) => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                Alert.alert("Connexion requise", "Vous devez être connecté pour marquer un produit comme 'intéressé'.");
                return;
            }

            const userId = authResponse.data.user.id;
            const product = products.find(p => p.id === productId);
            if (product && product.user_id === userId) {
                Alert.alert("Action impossible", "Vous ne pouvez pas marquer votre propre produit comme 'intéressé'.");
                return;
            }

            try {
                console.log('🔍 [INTEREST] Début enregistrement intérêt:', {
                    productId,
                    userId,
                    url: `/products/${productId}/interest`,
                    timestamp: new Date().toISOString()
                });

                // Enregistrer l'intérêt directement - le backend gère les doublons
                const response = await apiClient.post(`/products/${productId}/interest`);

                console.log('🌟 [INTEREST] Réponse serveur:', response);

                if (response && (response.status === 200 || response.status === 201)) {
                    // Rediriger vers la conversation avec le vendeur
                    if (product) {
                        console.log('🔄 Redirection vers conversation avec vendeur:', product.utilisateur);
                        (navigation as any).navigate('MainTabs', {
                            screen: 'MessagesStack',
                            params: {
                                screen: 'EcranMessage',
                                params: {
                                    otherUserId: product.user_id,
                                    otherUserPrenom: product.utilisateur.prenom,
                                    otherUserNom: product.utilisateur.nom,
                                    otherUserPhoto: product.utilisateur.photo,
                                    otherUserVerified: product.utilisateur.badge_verified || false,
                                }
                            }
                        });
                    }
                } else {
                    // Si c'est une erreur de doublon, rediriger quand même
                    if (product) {
                        (navigation as any).navigate('MainTabs', {
                            screen: 'MessagesStack',
                            params: {
                                screen: 'EcranMessage',
                                params: {
                                    otherUserId: product.user_id,
                                    otherUserPrenom: product.utilisateur.prenom,
                                    otherUserNom: product.utilisateur.nom,
                                    otherUserPhoto: product.utilisateur.photo,
                                    otherUserVerified: product.utilisateur.badge_verified || false,
                                }
                            }
                        });
                    }
                }

            } catch (apiError: any) {
                console.error('🔥 [INTEREST ERROR] Détails complets de l\'erreur:', {
                    message: apiError.message,
                    response: apiError.response,
                    status: apiError.response?.status,
                    data: apiError.response?.data,
                    url: `/products/${productId}/interest`,
                    method: 'POST'
                });
                
                // Gestion spéciale pour les doublons (erreur 400 avec message spécifique)
                if (apiError.response?.status === 400 && apiError.response?.data?.data?.alreadyInterested) {
                    console.log('ℹ️ Déjà intéressé, redirection vers conversation quand même');
                    // Rediriger vers la conversation même si déjà intéressé
                    if (product) {
                        (navigation as any).navigate('MainTabs', {
                            screen: 'MessagesStack',
                            params: {
                                screen: 'EcranMessage',
                                params: {
                                    otherUserId: product.user_id,
                                    otherUserPrenom: product.utilisateur.prenom,
                                    otherUserNom: product.utilisateur.nom,
                                    otherUserPhoto: product.utilisateur.photo,
                                    otherUserVerified: product.utilisateur.badge_verified || false,
                                }
                            }
                        });
                    }
                } else {
                    const errorMessage = apiError.response?.data?.message || apiError.message || 'Erreur inconnue';
                    const statusCode = apiError.response?.status ? ` (Code: ${apiError.response.status})` : '';
                    Alert.alert("Erreur", `Impossible d'enregistrer votre intérêt: ${errorMessage}${statusCode}`);
                }
            }
        } catch (error: any) {
            console.error('Erreur lors de la vérification de l\'authentification:', error);
            Alert.alert("Erreur", "Impossible de vérifier votre authentification.");
        }
    };

    const handleProductPress = (product: Produit) => {
        setSelectedProduct(product);
        setShowProductModal(true);
    };

    const handleDeleteProduct = async (productId: string, productName: string) => {
        Alert.alert(
            "Supprimer le produit",
            `Êtes-vous sûr de vouloir supprimer "${productName}" ?\n\nCette action est irréversible.`,
            [
                {
                    text: "Annuler",
                    style: "cancel"
                },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            console.log('🗑️ Suppression du produit:', productId);
                            const response = await apiClient.delete(`/products/${productId}`);

                            if (response.status === 200 || response.status === 204) {
                                Alert.alert("Succès", "Produit supprimé avec succès");
                                // Recharger les produits
                                if (showMyProductsOnly) {
                                    fetchMyProducts();
                                } else {
                                    fetchProducts();
                                }
                            }
                        } catch (error: any) {
                            console.error('❌ Erreur lors de la suppression du produit:', error);
                            console.error('Status:', error.response?.status);
                            console.error('Data:', error.response?.data);

                            let errorMessage = 'Erreur inconnue';

                            if (error.response?.status === 404) {
                                errorMessage = 'Ce produit n\'existe plus ou a déjà été supprimé.';
                            } else if (error.response?.status === 403) {
                                errorMessage = 'Vous n\'êtes pas autorisé à supprimer ce produit.';
                            } else if (error.response?.status === 500) {
                                errorMessage = error.response?.data?.message || 'Erreur serveur lors de la suppression. Veuillez réessayer.';
                            } else {
                                errorMessage = error.response?.data?.message || error.message || 'Erreur inconnue';
                            }

                            Alert.alert("Erreur de suppression", errorMessage);

                            // Recharger la liste dans tous les cas pour synchroniser
                            if (showMyProductsOnly) {
                                fetchMyProducts();
                            } else {
                                fetchProducts();
                            }
                        }
                    }
                }
            ]
        );
    };

    const renderProductItem = ({ item }: { item: Produit }) => {
        const handleSellerPress = () => {
            navigation.navigate('AutreProfilUtilisateur', { userId: item.utilisateur.id });
        };

        const isCurrentUserSeller = currentUserId === item.user_id;
        const productImageUrl = getPublicImageUrl(item.photoUri);

        return (
            <View style={styles.productCard}>
                <TouchableOpacity
                    style={styles.imageContainer}
                    onPress={() => handleProductPress(item)}
                >
                    <Image
                        source={{ uri: productImageUrl }}
                        style={styles.productImage}
                        onError={(e) => console.log('Erreur de chargement image produit:', e.nativeEvent.error)}
                    />
                </TouchableOpacity>

                <View style={styles.productDetails}>
                    <Text style={styles.productName} numberOfLines={1}>{item.nom}</Text>
                    <Text style={styles.productPrice}>{item.prix.toFixed(2)} €</Text>

                    <View style={styles.infoRow}>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>Stock: {item.stock}</Text>
                        </View>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText} numberOfLines={1}>{item.categorie}</Text>
                        </View>
                        {item.pays && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText} numberOfLines={1}>Origine: {item.pays}</Text>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity style={styles.sellerButton} onPress={handleSellerPress}>
                        <View style={styles.sellerInfoContent}>
                            <View style={styles.sellerNameRow}>
                                <Text style={styles.sellerName} numberOfLines={1}>
                                    Vendeur: {item.utilisateur.prenom} {item.utilisateur.nom}
                                </Text>
                                {item.utilisateur.badge_verified && (
                                    <Image
                                        source={require('../assets/badge_bleu.png')}
                                        style={styles.verifiedBadgeImage}
                                    />
                                )}
                            </View>
                            <Text style={styles.sellerLocation} numberOfLines={1}>({item.utilisateur.pays})</Text>
                        </View>
                        <MaterialIcons name="arrow-forward-ios" size={16} color={Colors.secondaryText} />
                    </TouchableOpacity>

                    {!isCurrentUserSeller ? (
                        <TouchableOpacity
                            style={[
                                styles.interestButton, 
                                item.user_interested && styles.interestButtonDisabled
                            ]}
                            onPress={() => handleInterestPress(item.id)}
                            disabled={item.user_interested}
                        >
                            <MaterialIcons 
                                name={item.user_interested ? "star" : "star-border"} 
                                size={20} 
                                color={item.user_interested ? Colors.accent : Colors.primaryText} 
                            />
                            <Text style={[
                                styles.interestButtonText,
                                item.user_interested && styles.interestButtonTextDisabled
                            ]}>
                                {item.user_interested ? "Déjà intéressé" : "Intéressé"}
                            </Text>
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.ownerButtonsContainer}>
                            <TouchableOpacity
                                style={styles.viewInterestedButton}
                                onPress={() => navigation.navigate('InteressedUsersScreen', { productId: item.id, productName: item.nom })}
                            >
                                <MaterialIcons name="people" size={20} color={Colors.primaryText} />
                                <Text style={styles.viewInterestedButtonText}>Voir les intéressés</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.deleteButton}
                                onPress={() => handleDeleteProduct(item.id, item.nom)}
                            >
                                <MaterialIcons name="delete-outline" size={20} color={Colors.primaryText} />
                                <Text style={styles.deleteButtonText}>Supprimer</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />

            {/* Header avec bouton retour */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>E-Commerce</Text>
                <View style={styles.placeholder} />
            </View>

            <View style={styles.container}>
                <Text style={styles.title}>Explorer les Produits</Text>
            <Text style={styles.subtitle}>Découvrez tous les produits disponibles ou filtrez les vôtres.</Text>

            <View style={styles.filterButtonsContainer}>
                <TouchableOpacity
                    style={[
                        styles.filterButton,
                        !showMyProductsOnly && styles.selectedFilterButton,
                    ]}
                    onPress={() => setShowMyProductsOnly(false)}
                >
                    <Text style={[
                        styles.filterButtonText,
                        !showMyProductsOnly && styles.selectedFilterButtonText,
                    ]}>Tous les Produits</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[
                        styles.filterButton,
                        showMyProductsOnly && styles.selectedFilterButton,
                    ]}
                    onPress={() => setShowMyProductsOnly(true)}
                >
                    <Text style={[
                        styles.filterButtonText,
                        showMyProductsOnly && styles.selectedFilterButtonText,
                    ]}>Mes Produits</Text>
                </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                {categories.map((category) => (
                    <TouchableOpacity
                        key={category.name}
                        style={[
                            styles.categoryButton,
                            selectedCategory === category.name && styles.selectedCategoryButton,
                        ]}
                        onPress={() => setSelectedCategory(category.name)}
                    >
                        <MaterialCommunityIcons
                            name={category.iconName as any}
                            size={20}
                            color={selectedCategory === category.name ? Colors.primaryText : Colors.secondaryText}
                            style={styles.categoryIcon}
                        />
                        <Text
                            style={[
                                styles.categoryButtonText,
                                selectedCategory === category.name && styles.selectedCategoryButtonText,
                            ]}
                        >
                            {category.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Bouton pour ouvrir les filtres */}
            <TouchableOpacity
                style={styles.filtersButton}
                onPress={() => setShowFiltersModal(true)}
            >
                <Ionicons name="filter" size={20} color={Colors.primaryText} />
                <Text style={styles.filtersButtonText}>
                    Filtres {(selectedCountry !== 'Tous' || priceRange !== 'Tous') && '✓'}
                </Text>
            </TouchableOpacity>

            {loading ? (
                <View style={styles.feedbackContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                    <Text style={styles.feedbackText}>Chargement des produits...</Text>
                </View>
            ) : error ? (
                <View style={styles.feedbackContainer}>
                    <MaterialIcons name="error-outline" size={30} color={Colors.danger} />
                    <Text style={styles.errorText}>{error}</Text>
                    <TouchableOpacity style={styles.retryButton} onPress={() => {
                        if (showMyProductsOnly) {
                            fetchMyProducts();
                        } else {
                            fetchProducts();
                        }
                    }}>
                        <Text style={styles.retryButtonText}>Réessayer</Text>
                    </TouchableOpacity>
                </View>
            ) : filteredProducts.length === 0 ? (
                <Text style={styles.noProductsText}>
                    {showMyProductsOnly && selectedCategory === 'Toutes'
                        ? "Vous n'avez pas encore de produits à vendre. Ajoutez-en un !"
                        : showMyProductsOnly && selectedCategory !== 'Toutes'
                            ? `Vous n'avez aucun produit dans la catégorie "${selectedCategory}".`
                            : `Aucun produit trouvé dans la catégorie "${selectedCategory}".`}
                </Text>
            ) : (
                <FlatList
                    key={selectedCategory + (showMyProductsOnly ? 'my' : 'all')}
                    data={filteredProducts}
                    renderItem={renderProductItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.productList}
                    numColumns={2}
                    columnWrapperStyle={styles.row}
                />
            )}

            {/* Modal des filtres */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={showFiltersModal}
                onRequestClose={() => setShowFiltersModal(false)}
            >
                <View style={styles.filtersModalOverlay}>
                    <View style={styles.filtersModalContent}>
                        <View style={styles.filtersModalHeader}>
                            <Text style={styles.filtersModalTitle}>Filtres</Text>
                            <TouchableOpacity onPress={() => setShowFiltersModal(false)}>
                                <Ionicons name="close" size={28} color={Colors.primaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.filtersScrollView}>
                            {/* Filtre par prix */}
                            <Text style={styles.filterSectionTitle}>Prix</Text>
                            <View style={styles.filterOptionsContainer}>
                                {priceRanges.map((range) => (
                                    <TouchableOpacity
                                        key={range}
                                        style={[
                                            styles.filterOption,
                                            priceRange === range && styles.filterOptionSelected,
                                        ]}
                                        onPress={() => setPriceRange(range)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterOptionText,
                                                priceRange === range && styles.filterOptionTextSelected,
                                            ]}
                                        >
                                            {range}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Filtre par pays */}
                            <Text style={styles.filterSectionTitle}>Pays</Text>
                            <ScrollView style={styles.countryFilterScrollContainer}>
                                <TouchableOpacity
                                    style={[
                                        styles.filterOption,
                                        selectedCountry === 'Tous' && styles.filterOptionSelected,
                                    ]}
                                    onPress={() => setSelectedCountry('Tous')}
                                >
                                    <Text
                                        style={[
                                            styles.filterOptionText,
                                            selectedCountry === 'Tous' && styles.filterOptionTextSelected,
                                        ]}
                                    >
                                        Tous les pays
                                    </Text>
                                </TouchableOpacity>
                                {pays.map((country) => (
                                    <TouchableOpacity
                                        key={country}
                                        style={[
                                            styles.filterOption,
                                            selectedCountry === country && styles.filterOptionSelected,
                                        ]}
                                        onPress={() => setSelectedCountry(country)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterOptionText,
                                                selectedCountry === country && styles.filterOptionTextSelected,
                                            ]}
                                        >
                                            {country}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </ScrollView>

                        <View style={styles.filtersModalFooter}>
                            <TouchableOpacity
                                style={styles.resetFiltersButton}
                                onPress={() => {
                                    setPriceRange('Tous');
                                    setSelectedCountry('Tous');
                                }}
                            >
                                <Text style={styles.resetFiltersButtonText}>Réinitialiser</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.applyFiltersButton}
                                onPress={() => setShowFiltersModal(false)}
                            >
                                <Text style={styles.applyFiltersButtonText}>Appliquer</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                animationType="fade"
                transparent={true}
                visible={modalVisible}
                onRequestClose={handleCloseModal}
            >
                <View style={styles.centeredView}>
                    <View style={styles.modalView}>
                        {selectedImageUri && (
                            <Image
                                source={{ uri: selectedImageUri }}
                                style={styles.fullScreenImage}
                                resizeMode="contain"
                            />
                        )}
                        <TouchableOpacity style={styles.closeButton} onPress={handleCloseModal}>
                            <MaterialIcons name="close" size={28} color={Colors.primaryText} />
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <ProductDetailsModal
                visible={showProductModal}
                product={selectedProduct}
                onClose={() => setShowProductModal(false)}
                onInterested={handleInterestPress}
                getPublicImageUrl={getPublicImageUrl}
                isCurrentUserSeller={currentUserId === selectedProduct?.user_id}
            />
        </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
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
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 5,
        textAlign: 'center',
        color: Colors.primaryText,
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 20,
        textAlign: 'center',
        color: Colors.secondaryText,
        paddingHorizontal: 20,
    },
    filterButtonsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 20,
        paddingHorizontal: 10,
    },
    filterButton: {
        flex: 1,
        paddingVertical: 10,
        marginHorizontal: 5,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: Colors.secondaryBackground,
        alignItems: 'center',
    },
    selectedFilterButton: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    filterButtonText: {
        color: Colors.secondaryText,
        fontWeight: '600',
        fontSize: 14,
    },
    selectedFilterButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    categoryScroll: {
        paddingHorizontal: 10,
        marginBottom: 20,
        height: 50,
    },
    categoryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
        backgroundColor: Colors.tertiaryBackground,
        marginRight: 10,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    selectedCategoryButton: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    categoryIcon: {
        marginRight: 6,
    },
    categoryButtonText: {
        color: Colors.primaryText,
        fontWeight: '500',
    },
    selectedCategoryButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    productList: {
        paddingHorizontal: 10,
        paddingBottom: 20,
    },
    row: {
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    productCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        width: (width / 2) - 15,
        marginBottom: 0,
        shadowColor: Colors.darkOverlay,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    imageContainer: {
        width: '100%',
        height: 150,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        overflow: 'hidden',
    },
    productImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    productDetails: {
        flex: 1,
        padding: 10,
        justifyContent: 'space-between',
    },
    productName: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
        color: Colors.primaryText,
    },
    productPrice: {
        fontSize: 15,
        fontWeight: 'bold',
        color: Colors.success,
        marginBottom: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        flexWrap: 'wrap',
    },
    badge: {
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 5,
        paddingVertical: 3,
        paddingHorizontal: 6,
        marginRight: 6,
        marginBottom: 4,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    badgeText: {
        fontSize: 11,
        color: Colors.accent,
        fontWeight: '600',
    },
    sellerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        paddingTop: 8,
        paddingBottom: 8,
        justifyContent: 'space-between',
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 8,
        paddingHorizontal: 8,
        minHeight: 40,
    },
    sellerInfoContent: {
        flex: 1,
        flexDirection: 'column',
    },
    sellerNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'nowrap',
    },
    sellerName: {
        fontSize: 13,
        color: Colors.primaryText,
        fontWeight: '600',
    },
    verifiedBadgeImage: {
        width: 16,
        height: 16,
        marginLeft: 4,
    },
    sellerLocation: {
        fontSize: 12,
        color: Colors.secondaryText,
        marginTop: 2,
    },
    sellerProfileImage: {
        width: 30,
        height: 30,
        borderRadius: 15,
        marginRight: 8,
        backgroundColor: Colors.tertiaryBackground,
    },
    noProductsText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    feedbackContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.darkOverlay,
    },
    modalView: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 20,
        alignItems: 'center',
        shadowColor: Colors.darkOverlay,
        shadowOffset: {
            width: 0,
            height: 8,
        },
        shadowOpacity: 0.6,
        shadowRadius: 15,
        elevation: 10,
        width: width * 0.9,
        height: height * 0.75,
        position: 'relative',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    fullScreenImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    closeButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 1,
        backgroundColor: Colors.lightOverlay,
        borderRadius: 20,
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.darkOverlay,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 3,
    },
    interestButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.accent,
        borderRadius: 8,
        paddingVertical: 10,
        marginTop: 10,
        width: '100%',
    },
    interestButtonText: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    interestButtonDisabled: {
        backgroundColor: Colors.secondaryBackground,
        opacity: 0.6,
    },
    interestButtonTextDisabled: {
        color: Colors.secondaryText,
        opacity: 0.8,
    },
    ownerButtonsContainer: {
        flexDirection: 'column',
        width: '100%',
        gap: 8,
    },
    viewInterestedButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.success,
        borderRadius: 8,
        paddingVertical: 10,
        marginTop: 10,
        width: '100%',
    },
    viewInterestedButtonText: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.danger,
        borderRadius: 8,
        paddingVertical: 10,
        width: '100%',
    },
    deleteButtonText: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    filtersButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.accent,
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 20,
        marginVertical: 15,
        alignSelf: 'center',
    },
    filtersButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    filtersModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    filtersModalContent: {
        backgroundColor: Colors.secondaryBackground,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 30,
        maxHeight: '80%',
    },
    filtersModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    filtersModalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    filtersScrollView: {
        paddingHorizontal: 20,
    },
    filterSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
        marginTop: 20,
        marginBottom: 10,
    },
    filterOptionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 10,
    },
    filterOption: {
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 20,
        paddingVertical: 8,
        paddingHorizontal: 15,
        marginRight: 10,
        marginBottom: 10,
        backgroundColor: Colors.tertiaryBackground,
    },
    filterOptionSelected: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    filterOptionText: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    filterOptionTextSelected: {
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    countryFilterScrollContainer: {
        maxHeight: 200,
        marginBottom: 10,
    },
    filtersModalFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    resetFiltersButton: {
        flex: 1,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 8,
        paddingVertical: 12,
        marginRight: 10,
        alignItems: 'center',
    },
    resetFiltersButtonText: {
        color: Colors.secondaryText,
        fontSize: 16,
        fontWeight: '600',
    },
    applyFiltersButton: {
        flex: 1,
        backgroundColor: Colors.accent,
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    applyFiltersButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default EcranVotreECommerce;