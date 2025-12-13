import React from 'react';
import {
    View,
    Text,
    Image,
    Modal,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Produit } from './ProductContext';

// Interface étendue pour gérer les produits des statistiques
interface ProduitStats extends Produit {
  user_nom?: string;
  user_prenom?: string;
  user_photo?: string;
  user_pays?: string;
  user_badge_verified?: boolean;
  photo_url?: string;
}

const { width, height } = Dimensions.get('window');

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    success: '#4CAF50',
    border: '#660066',
    darkOverlay: 'rgba(0,0,0,0.85)',
};

interface ProductDetailsModalProps {
    visible: boolean;
    product: ProduitStats | null;
    onClose: () => void;
    onInterested: (productId: string) => void;
    getPublicImageUrl: (imagePath: string | null) => string;
    isCurrentUserSeller: boolean;
}

const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
    visible,
    product,
    onClose,
    onInterested,
    getPublicImageUrl,
    isCurrentUserSeller,
}) => {
    if (!product) return null;

    const productImageUrl = getPublicImageUrl(product.photo_url || product.photoUri);

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <MaterialIcons name="close" size={28} color={Colors.primaryText} />
                        </TouchableOpacity>

                        <View style={styles.imageContainer}>
                            <Image
                                source={{ uri: productImageUrl }}
                                style={styles.productImage}
                                onError={(e) => console.log('Erreur de chargement image produit:', e.nativeEvent.error)}
                            />
                        </View>

                        <View style={styles.productInfoContainer}>
                            <Text style={styles.productName}>{product.nom}</Text>
                            <Text style={styles.productPrice}>{product.prix.toFixed(2)} €</Text>

                            <View style={styles.infoRow}>
                                <View style={styles.infoItem}>
                                    <Text style={styles.infoLabel}>Catégorie:</Text>
                                    <Text style={styles.infoValue}>{product.categorie}</Text>
                                </View>
                            </View>

                            <View style={styles.infoRow}>
                                <View style={styles.infoItem}>
                                    <Text style={styles.infoLabel}>Pays:</Text>
                                    <Text style={styles.infoValue}>
                                        {(product.utilisateur && product.utilisateur.pays)
                                            ? product.utilisateur.pays
                                            : (product.user_pays || product.pays || 'N/A')
                                        }
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.infoRow}>
                                <View style={styles.infoItem}>
                                    <Text style={styles.infoLabel}>Stock:</Text>
                                    <Text style={styles.infoValue}>{product.stock} disponibles</Text>
                                </View>
                            </View>

                            <View style={styles.sellerContainer}>
                                <Text style={styles.sellerTitle}>Vendeur</Text>
                                <View style={styles.sellerInfo}>
                                    <Text style={styles.sellerName}>
                                        {(product.utilisateur && product.utilisateur.prenom && product.utilisateur.nom)
                                            ? `${product.utilisateur.prenom} ${product.utilisateur.nom}`
                                            : (product.user_prenom && product.user_nom)
                                                ? `${product.user_prenom} ${product.user_nom}`
                                                : 'Utilisateur inconnu'
                                        }
                                    </Text>
                                    {((product.utilisateur && product.utilisateur.badge_verified) ||
                                      (product.user_badge_verified)) && (
                                        <Image
                                            source={require('../assets/badge_bleu.png')}
                                            style={styles.verifiedBadge}
                                        />
                                    )}
                                </View>
                                <Text style={styles.sellerCountry}>
                                    ({(product.utilisateur && product.utilisateur.pays)
                                        ? product.utilisateur.pays
                                        : (product.user_pays || product.pays || 'N/A')
                                    })
                                </Text>
                            </View>

                        </View>
                    </ScrollView>

                    {!isCurrentUserSeller && (
                        <TouchableOpacity
                            style={styles.interestedButton}
                            onPress={() => onInterested(product.id)}
                        >
                            <MaterialIcons name="star" size={20} color={Colors.primaryText} />
                            <Text style={styles.interestedButtonText}>Intéressé</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: Colors.darkOverlay,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 20,
        width: width * 0.9,
        maxHeight: height * 0.85,
        borderWidth: 1,
        borderColor: Colors.border,
        overflow: 'hidden',
    },
    closeButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 1,
        backgroundColor: Colors.darkOverlay,
        borderRadius: 20,
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageContainer: {
        width: '100%',
        height: 250,
        backgroundColor: Colors.tertiaryBackground,
        justifyContent: 'center',
        alignItems: 'center',
    },
    productImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    productInfoContainer: {
        padding: 20,
    },
    productName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 8,
    },
    productPrice: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.success,
        marginBottom: 20,
    },
    infoRow: {
        marginBottom: 12,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoLabel: {
        fontSize: 16,
        color: Colors.secondaryText,
        fontWeight: '600',
        minWidth: 80,
    },
    infoValue: {
        fontSize: 16,
        color: Colors.primaryText,
        fontWeight: '500',
        marginLeft: 10,
    },
    sellerContainer: {
        marginTop: 20,
        padding: 15,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    sellerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.accent,
        marginBottom: 8,
    },
    sellerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    sellerName: {
        fontSize: 16,
        color: Colors.primaryText,
        fontWeight: '600',
    },
    verifiedBadge: {
        width: 18,
        height: 18,
        marginLeft: 8,
    },
    sellerCountry: {
        fontSize: 14,
        color: Colors.secondaryText,
        fontStyle: 'italic',
    },
    descriptionContainer: {
        marginTop: 20,
    },
    descriptionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.accent,
        marginBottom: 8,
    },
    descriptionText: {
        fontSize: 15,
        color: Colors.primaryText,
        lineHeight: 22,
    },
    interestedButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.accent,
        paddingVertical: 15,
        margin: 20,
        borderRadius: 12,
    },
    interestedButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 8,
    },
});

export default ProductDetailsModal;