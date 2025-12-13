import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useStripe } from '@stripe/stripe-react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/apiConfig';
import apiClient from '../src/apiClient';

const { width } = Dimensions.get('window');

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

const STRIPE_API_URL = 'http://192.168.1.101:3002'; // Backend Stripe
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
  };
}

interface ProductPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  productData: ProductData;
  conversationId: string;
  onPurchaseSuccess: () => void;
}

const ProductPurchaseModal: React.FC<ProductPurchaseModalProps> = ({
  visible,
  onClose,
  productData,
  conversationId,
  onPurchaseSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const getProductImageUrl = (imagePath: string | null): string => {
    if (!imagePath) {
      return `${API_URL}/images/default.png`;
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    return `${API_URL}/images/${imagePath}`;
  };

  const fetchPaymentSheetParams = async (amount: number) => {
    try {
      console.log('📡 [PURCHASE] Création PaymentIntent:', {
        amount: amount * 100,
        currency: 'eur',
      });

      const response = await axios.post(`${STRIPE_API_URL}/create-payment-sheet-products`, {
        amount: Math.round(amount * 100), // Convertir en cents
        currency: 'eur',
      });

      const { paymentIntent, ephemeralKey, customer, publishableKey } = response.data;

      console.log('✅ [PURCHASE] PaymentIntent créé:', paymentIntent.substring(0, 20) + '...');

      return {
        paymentIntent,
        ephemeralKey,
        customer,
        publishableKey,
      };
    } catch (error) {
      console.error('❌ [PURCHASE] Erreur création PaymentIntent:', error);
      Alert.alert('Erreur', "Impossible d'initialiser le paiement. Veuillez réessayer.");
      return null;
    }
  };

  const confirmPurchaseOnBackend = async (paymentIntentId: string) => {
    try {
      console.log('📡 [PURCHASE] Confirmation achat backend:', {
        productId: productData.id,
        paymentIntentId: paymentIntentId.substring(0, 20) + '...',
        conversationId,
      });

      const response = await apiClient.post(`/products/${productData.id}/purchase`, {
        paymentIntentId,
        conversationId,
      });

      console.log('✅ [PURCHASE] Achat confirmé:', response);
      return response;
    } catch (error: any) {
      console.error('❌ [PURCHASE] Erreur confirmation backend:', {
        message: error.message,
        stack: error.stack,
        success: error.success
      });
      throw error;
    }
  };

  const initializePaymentSheet = async () => {
    setLoading(true);
    const params = await fetchPaymentSheetParams(productData.prix);

    if (!params) {
      setLoading(false);
      return;
    }

    const { paymentIntent, ephemeralKey, customer } = params;

    const { error } = await initPaymentSheet({
      merchantDisplayName: 'ChatWorld - E-Commerce',
      customerId: customer,
      customerEphemeralKeySecret: ephemeralKey,
      paymentIntentClientSecret: paymentIntent,
      allowsDelayedPaymentMethods: false,
      returnURL: 'chatworld://stripe-redirect',
    });

    setLoading(false);

    if (error) {
      console.error('❌ [PURCHASE] Erreur init PaymentSheet:', error);
      Alert.alert(`Erreur d'initialisation: ${error.code}`, error.message);
    } else {
      openPaymentSheet(paymentIntent);
    }
  };

  const openPaymentSheet = async (paymentIntentClientSecret: string) => {
    setLoading(true);
    const { error } = await presentPaymentSheet();

    if (error) {
      setLoading(false);
      console.error('❌ [PURCHASE] Erreur paiement:', error);
      Alert.alert(`Erreur de paiement: ${error.code}`, error.message);
    } else {
      // Paiement réussi, confirmer l'achat sur le backend
      try {
        // Extraire le payment_intent_id depuis le client secret
        const paymentIntentId = paymentIntentClientSecret.split('_secret_')[0];

        const result = await confirmPurchaseOnBackend(paymentIntentId);

        setLoading(false);

        Alert.alert(
          '🎉 Achat réussi!',
          `Vous avez acheté "${productData.nom}" pour ${productData.prix.toFixed(2)}€.\n\nLe vendeur recevra ${(productData.prix * 0.80).toFixed(2)}€ (80%) dans son portefeuille.\n\nUn message de confirmation a été envoyé dans la conversation.`,
          [
            {
              text: 'OK',
              onPress: () => {
                onClose();
                onPurchaseSuccess();
              },
            },
          ]
        );
      } catch (backendError: any) {
        setLoading(false);
        const errorMessage = backendError.response?.data?.message || 'Erreur lors de la confirmation de l\'achat';
        Alert.alert('Erreur', errorMessage);
      }
    }
  };

  const handlePurchase = () => {
    Alert.alert(
      'Confirmer l\'achat',
      `Vous allez acheter:\n\n"${productData.nom}"\n\nPrix: ${productData.prix.toFixed(2)}€\n\nVendeur: ${productData.seller.prenom} ${productData.seller.nom}\n\nVoulez-vous continuer?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Acheter', onPress: () => initializePaymentSheet() },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>🛒 Acheter le produit</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.modalContent}>
            <Image
              source={{ uri: getProductImageUrl(productData.photoUri) }}
              style={styles.productImage}
              resizeMode="cover"
            />

            <Text style={styles.productName}>{productData.nom}</Text>

            {productData.description && (
              <Text style={styles.productDescription} numberOfLines={3}>
                {productData.description}
              </Text>
            )}

            <View style={styles.infoRow}>
              <View style={styles.infoBadge}>
                <MaterialIcons name="inventory" size={16} color={Colors.accent} />
                <Text style={styles.infoBadgeText}>Stock: {productData.stock}</Text>
              </View>
              <View style={styles.infoBadge}>
                <MaterialIcons name="category" size={16} color={Colors.accent} />
                <Text style={styles.infoBadgeText}>{productData.categorie}</Text>
              </View>
            </View>

            <View style={styles.sellerSection}>
              <Text style={styles.sellerLabel}>Vendeur</Text>
              <Text style={styles.sellerName}>
                {productData.seller.prenom} {productData.seller.nom}
              </Text>
            </View>

            <View style={styles.priceSection}>
              <Text style={styles.priceLabel}>Prix total</Text>
              <Text style={styles.priceValue}>{productData.prix.toFixed(2)} €</Text>
            </View>

            <View style={styles.commissionInfo}>
              <MaterialIcons name="info-outline" size={16} color={Colors.secondaryText} />
              <Text style={styles.commissionText}>
                Le vendeur recevra {(productData.prix * 0.80).toFixed(2)}€ (80%)
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.purchaseButton, loading && styles.purchaseButtonDisabled]}
              onPress={handlePurchase}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.primaryText} />
              ) : (
                <>
                  <MaterialIcons name="shopping-cart" size={24} color={Colors.primaryText} />
                  <Text style={styles.purchaseButtonText}>
                    Acheter pour {productData.prix.toFixed(2)} €
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.darkOverlay,
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.primaryBackground,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  productImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: Colors.tertiaryBackground,
    marginBottom: 16,
  },
  productName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primaryText,
    marginBottom: 8,
  },
  productDescription: {
    fontSize: 14,
    color: Colors.secondaryText,
    marginBottom: 16,
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  infoBadgeText: {
    fontSize: 13,
    color: Colors.accent,
    fontWeight: '600',
    marginLeft: 6,
  },
  sellerSection: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sellerLabel: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginBottom: 4,
  },
  sellerName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryText,
  },
  priceSection: {
    backgroundColor: Colors.secondaryBackground,
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.success,
  },
  commissionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  commissionText: {
    fontSize: 12,
    color: Colors.secondaryText,
    marginLeft: 6,
  },
  purchaseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 16,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  purchaseButtonDisabled: {
    opacity: 0.6,
  },
  purchaseButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primaryText,
    marginLeft: 12,
  },
});

export default ProductPurchaseModal;
