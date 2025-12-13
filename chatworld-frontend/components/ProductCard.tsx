// components/ProductCard.tsx
import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '../config/apiConfig';

const { width } = Dimensions.get('window');

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    success: '#4CAF50',
    border: '#660066',
};

// URL du serveur pour les images (sans /api)
const API_URL = API_BASE_URL.replace('/api', '');

interface ProductData {
    id: string;
    nom: string;
    description: string;
    prix: number;
    stock: number;
    categorie: string;
    photoUri: string;
    pays: string;
    seller: {
        id: string;
        prenom: string;
        nom: string;
        username: string;
        pays: string;
    };
}

interface ProductCardProps {
    productData: ProductData;
    onPurchase: (productId: string, price: number) => void;
    isSender: boolean;
}

const ProductCard: React.FC<ProductCardProps> = ({ productData, onPurchase, isSender }) => {
    // Construire l'URL de l'image
    const imageUrl = productData.photoUri 
        ? `${API_URL}${productData.photoUri}` 
        : null;

    return (
        <View style={styles.container}>
            {/* En-tête de la carte */}
            <View style={styles.header}>
                <MaterialIcons name="shopping-bag" size={20} color={Colors.accent} />
                <Text style={styles.headerText}>Produit</Text>
            </View>

            {/* Image du produit */}
            {imageUrl && (
                <Image 
                    source={{ uri: imageUrl }} 
                    style={styles.productImage}
                    resizeMode="cover"
                />
            )}

            {/* Informations du produit */}
            <View style={styles.infoContainer}>
                <Text style={styles.productName} numberOfLines={2}>
                    {productData.nom}
                </Text>

                <Text style={styles.productDescription} numberOfLines={3}>
                    {productData.description}
                </Text>

                {/* Prix et stock */}
                <View style={styles.priceRow}>
                    <View style={styles.priceContainer}>
                        <Text style={styles.priceLabel}>Prix</Text>
                        <Text style={styles.price}>{productData.prix.toFixed(2)}€</Text>
                    </View>
                    
                    <View style={styles.stockContainer}>
                        <Ionicons 
                            name="cube-outline" 
                            size={16} 
                            color={productData.stock > 0 ? Colors.success : Colors.secondaryText} 
                        />
                        <Text style={[
                            styles.stock,
                            { color: productData.stock > 0 ? Colors.success : Colors.secondaryText }
                        ]}>
                            Stock: {productData.stock}
                        </Text>
                    </View>
                </View>

                {/* Catégorie et pays */}
                <View style={styles.detailsRow}>
                    <View style={styles.badge}>
                        <MaterialIcons name="category" size={14} color={Colors.secondaryText} />
                        <Text style={styles.badgeText}>{productData.categorie}</Text>
                    </View>
                    
                    <View style={styles.badge}>
                        <Ionicons name="location-outline" size={14} color={Colors.secondaryText} />
                        <Text style={styles.badgeText}>{productData.pays}</Text>
                    </View>
                </View>

                {/* Infos vendeur */}
                <View style={styles.sellerContainer}>
                    <Ionicons name="person-circle-outline" size={16} color={Colors.accent} />
                    <Text style={styles.sellerText}>
                        Vendu par {productData.seller.prenom} {productData.seller.nom}
                    </Text>
                </View>

                {/* Bouton Payer - Uniquement si c'est l'acheteur et qu'il y a du stock */}
                {!isSender && productData.stock > 0 && (
                    <TouchableOpacity 
                        style={styles.payButton}
                        onPress={() => onPurchase(productData.id, productData.prix)}
                    >
                        <MaterialIcons name="payment" size={20} color={Colors.primaryText} />
                        <Text style={styles.payButtonText}>Payer maintenant</Text>
                    </TouchableOpacity>
                )}

                {/* Message si pas de stock */}
                {productData.stock === 0 && (
                    <View style={styles.outOfStockBanner}>
                        <Ionicons name="alert-circle-outline" size={16} color={Colors.secondaryText} />
                        <Text style={styles.outOfStockText}>Produit épuisé</Text>
                    </View>
                )}

                {/* Message si c'est le vendeur */}
                {isSender && (
                    <View style={styles.sellerBanner}>
                        <Ionicons name="information-circle-outline" size={16} color={Colors.accent} />
                        <Text style={styles.sellerBannerText}>Vous êtes le vendeur de ce produit</Text>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.accent,
        overflow: 'hidden',
        marginVertical: 8,
        maxWidth: width * 0.75,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: Colors.tertiaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerText: {
        color: Colors.accent,
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 8,
    },
    productImage: {
        width: '100%',
        height: 200,
        backgroundColor: Colors.primaryBackground,
    },
    infoContainer: {
        padding: 12,
    },
    productName: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    productDescription: {
        color: Colors.secondaryText,
        fontSize: 13,
        lineHeight: 18,
        marginBottom: 12,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    priceContainer: {
        flex: 1,
    },
    priceLabel: {
        color: Colors.secondaryText,
        fontSize: 12,
        marginBottom: 2,
    },
    price: {
        color: Colors.accent,
        fontSize: 24,
        fontWeight: 'bold',
    },
    stockContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    stock: {
        fontSize: 13,
        fontWeight: '600',
    },
    detailsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        gap: 4,
    },
    badgeText: {
        color: Colors.secondaryText,
        fontSize: 12,
    },
    sellerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 12,
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: Colors.primaryBackground,
        borderRadius: 6,
    },
    sellerText: {
        color: Colors.secondaryText,
        fontSize: 13,
    },
    payButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.accent,
        paddingVertical: 12,
        borderRadius: 8,
        gap: 8,
        marginTop: 4,
    },
    payButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    outOfStockBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primaryBackground,
        paddingVertical: 10,
        borderRadius: 6,
        gap: 6,
        marginTop: 4,
    },
    outOfStockText: {
        color: Colors.secondaryText,
        fontSize: 13,
    },
    sellerBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primaryBackground,
        paddingVertical: 10,
        borderRadius: 6,
        gap: 6,
        marginTop: 4,
    },
    sellerBannerText: {
        color: Colors.accent,
        fontSize: 13,
    },
});

export default ProductCard;
