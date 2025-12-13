import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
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
  darkOverlay: 'rgba(0,0,0,0.85)',
};

const API_URL = API_BASE_URL.replace('/api', '');

interface ProductData {
  id: string;
  nom: string;
  description?: string;
  prix: number;
  stock: number;
  categorie: string;
  photoUri: string | null;
  pays: string;
  seller: {
    id: string;
    prenom: string;
    nom: string;
    username: string;
    pays: string;
  };
}

interface ProductMessageCardProps {
  productData: ProductData;
  onBuyPress: () => void;
  isOwnProduct: boolean;
}

const ProductMessageCard: React.FC<ProductMessageCardProps> = ({
  productData,
  onBuyPress,
  isOwnProduct
}) => {
  const getProductImageUrl = (imagePath: string | null): string => {
    if (!imagePath) {
      return `${API_URL}/images/default.png`;
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    return `${API_URL}/images/${imagePath}`;
  };

  const productImageUrl = getProductImageUrl(productData.photoUri);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MaterialIcons name="shopping-bag" size={20} color={Colors.accent} />
        <Text style={styles.headerText}>Produit</Text>
      </View>

      <View style={styles.productCard}>
        <Image
          source={{ uri: productImageUrl }}
          style={styles.productImage}
          onError={(e) => console.log('Erreur chargement image produit:', e.nativeEvent.error)}
        />

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {productData.nom}
          </Text>

          <Text style={styles.productPrice}>
            {productData.prix.toFixed(2)} €
          </Text>

          <View style={styles.badges}>
            <View style={styles.badge}>
              <MaterialIcons name="inventory" size={14} color={Colors.accent} />
              <Text style={styles.badgeText}>Stock: {productData.stock}</Text>
            </View>
            <View style={styles.badge}>
              <MaterialIcons name="category" size={14} color={Colors.accent} />
              <Text style={styles.badgeText} numberOfLines={1}>
                {productData.categorie}
              </Text>
            </View>
          </View>

          {productData.pays && (
            <View style={styles.locationRow}>
              <MaterialIcons name="location-on" size={14} color={Colors.secondaryText} />
              <Text style={styles.locationText}>{productData.pays}</Text>
            </View>
          )}

          <View style={styles.sellerInfo}>
            <Text style={styles.sellerLabel}>Vendeur:</Text>
            <Text style={styles.sellerName}>
              {productData.seller.prenom} {productData.seller.nom}
            </Text>
            {productData.seller.pays && (
              <Text style={styles.sellerLocation}>
                ({productData.seller.pays})
              </Text>
            )}
          </View>

          {!isOwnProduct && productData.stock > 0 ? (
            <TouchableOpacity
              style={styles.buyButton}
              onPress={onBuyPress}
              activeOpacity={0.8}
            >
              <MaterialIcons name="payment" size={20} color={Colors.primaryText} />
              <Text style={styles.buyButtonText}>Payer</Text>
            </TouchableOpacity>
          ) : isOwnProduct ? (
            <View style={styles.ownProductBadge}>
              <Text style={styles.ownProductText}>Votre produit</Text>
            </View>
          ) : (
            <View style={styles.outOfStockBadge}>
              <Text style={styles.outOfStockText}>Rupture de stock</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
    marginLeft: 6,
  },
  productCard: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: width * 0.75,
  },
  productImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
    backgroundColor: Colors.tertiaryBackground,
  },
  productInfo: {
    padding: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primaryText,
    marginBottom: 6,
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.success,
    marginBottom: 10,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: 6,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  badgeText: {
    fontSize: 11,
    color: Colors.accent,
    fontWeight: '600',
    marginLeft: 4,
    maxWidth: 100,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginLeft: 4,
  },
  sellerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sellerLabel: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginRight: 4,
  },
  sellerName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryText,
    marginRight: 4,
  },
  sellerLocation: {
    fontSize: 11,
    color: Colors.secondaryText,
  },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  buyButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.primaryText,
    marginLeft: 8,
  },
  ownProductBadge: {
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ownProductText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
  },
  outOfStockBadge: {
    backgroundColor: '#4d1a1a',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ff4d4d',
  },
  outOfStockText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ff4d4d',
  },
});

export default ProductMessageCard;
