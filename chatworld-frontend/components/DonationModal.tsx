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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useStripe } from '@stripe/stripe-react-native';
import axios from 'axios';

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
  shadowColor: '#000000',
};

const API_URL = 'http://192.168.1.101:3002'; // Backend Stripe local

interface DonationModalProps {
  visible: boolean;
  onClose: () => void;
}

const DonationModal: React.FC<DonationModalProps> = ({ visible, onClose }) => {
  const [donationAmount, setDonationAmount] = useState(10);
  const [loading, setLoading] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const fetchPaymentSheetParams = async (amount: number) => {
    try {
      const response = await axios.post(`${API_URL}/create-payment-sheet-products`, {
        amount: amount * 100, // Convertir en cents
        currency: 'usd',
      });

      const { paymentIntent, ephemeralKey, customer, publishableKey } = response.data;
      return {
        paymentIntent,
        ephemeralKey,
        customer,
        publishableKey,
      };
    } catch (error) {
      console.error('Erreur récupération params paiement:', error);
      Alert.alert('Erreur', "Impossible d'initialiser le paiement. Veuillez réessayer.");
      return null;
    }
  };

  const initializePaymentSheet = async () => {
    setLoading(true);
    const params = await fetchPaymentSheetParams(donationAmount);

    if (!params) {
      setLoading(false);
      return;
    }

    const { paymentIntent, ephemeralKey, customer } = params;

    const { error } = await initPaymentSheet({
      merchantDisplayName: 'ChatWorld',
      customerId: customer,
      customerEphemeralKeySecret: ephemeralKey,
      paymentIntentClientSecret: paymentIntent,
      allowsDelayedPaymentMethods: true,
      returnURL: 'chatworld://stripe-redirect',
    });

    setLoading(false);

    if (error) {
      Alert.alert(`Erreur d'initialisation: ${error.code}`, error.message);
    } else {
      openPaymentSheet();
    }
  };

  const openPaymentSheet = async () => {
    const { error } = await presentPaymentSheet();
    if (error) {
      Alert.alert(`Erreur de paiement: ${error.code}`, error.message);
    } else {
      Alert.alert(
        '🎉 Merci pour votre don!',
        `Votre don de ${donationAmount}$ a été effectué avec succès.\n\nNous vous remercions sincèrement pour votre générosité et votre soutien!`,
        [
          {
            text: 'Fermer',
            onPress: () => {
              setDonationAmount(10);
              onClose();
            },
          },
        ]
      );
    }
  };

  const handleDonate = () => {
    Alert.alert(
      'Confirmer le don',
      `Vous êtes sur le point de faire un don de ${donationAmount}$.\n\nVoulez-vous continuer?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: () => initializePaymentSheet() },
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
            <Text style={styles.modalTitle}>💝 Faire un Don</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={28} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.modalContent}>
            <Text style={styles.descriptionText}>
              Soutenez ChatWorld et aidez-nous à continuer à offrir une expérience exceptionnelle!
            </Text>

            {/* Montant affiché */}
            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Montant du don</Text>
              <View style={styles.amountDisplay}>
                <Text style={styles.amountText}>{donationAmount}</Text>
                <Text style={styles.currencyText}>$</Text>
              </View>
            </View>

            {/* Slider */}
            <View style={styles.sliderContainer}>
              <View style={styles.sliderLabels}>
                <Text style={styles.sliderLabel}>1$</Text>
                <Text style={styles.sliderLabel}>999$</Text>
              </View>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={999}
                step={1}
                value={donationAmount}
                onValueChange={setDonationAmount}
                minimumTrackTintColor={Colors.accent}
                maximumTrackTintColor={Colors.border}
                thumbTintColor={Colors.accent}
              />
            </View>

            {/* Montants suggérés */}
            <Text style={styles.suggestedLabel}>Montants suggérés:</Text>
            <View style={styles.suggestedAmounts}>
              {[5, 10, 25, 50, 100].map((amount) => (
                <TouchableOpacity
                  key={amount}
                  style={[
                    styles.suggestedButton,
                    donationAmount === amount && styles.suggestedButtonActive,
                  ]}
                  onPress={() => setDonationAmount(amount)}
                >
                  <Text
                    style={[
                      styles.suggestedButtonText,
                      donationAmount === amount && styles.suggestedButtonTextActive,
                    ]}
                  >
                    ${amount}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Bouton de don */}
            <TouchableOpacity
              style={[styles.donateButton, loading && styles.donateButtonDisabled]}
              onPress={handleDonate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.primaryText} />
              ) : (
                <>
                  <Ionicons
                    name="heart"
                    size={24}
                    color={Colors.primaryText}
                    style={styles.donateIcon}
                  />
                  <Text style={styles.donateButtonText}>
                    Faire un don de {donationAmount}$
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Message de remerciement */}
            <Text style={styles.thankYouText}>
              Merci pour votre générosité! 🙏
            </Text>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: Colors.secondaryBackground,
    width: width * 0.9,
    maxWidth: 450,
    borderRadius: 20,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  closeButton: {
    padding: 5,
  },
  modalContent: {
    padding: 25,
  },
  descriptionText: {
    fontSize: 15,
    color: Colors.secondaryText,
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  amountContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  amountLabel: {
    fontSize: 16,
    color: Colors.secondaryText,
    marginBottom: 10,
    fontWeight: '500',
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: Colors.tertiaryBackground,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  amountText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  currencyText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.accent,
    marginLeft: 5,
  },
  sliderContainer: {
    marginBottom: 25,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  sliderLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  suggestedLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
    marginBottom: 10,
    fontWeight: '600',
  },
  suggestedAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  suggestedButton: {
    flex: 1,
    backgroundColor: Colors.tertiaryBackground,
    paddingVertical: 12,
    borderRadius: 10,
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  suggestedButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  suggestedButtonText: {
    color: Colors.secondaryText,
    fontSize: 14,
    fontWeight: '600',
  },
  suggestedButtonTextActive: {
    color: Colors.primaryText,
  },
  donateButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  donateButtonDisabled: {
    opacity: 0.6,
  },
  donateIcon: {
    marginRight: 10,
  },
  donateButtonText: {
    color: Colors.primaryText,
    fontSize: 18,
    fontWeight: 'bold',
  },
  thankYouText: {
    fontSize: 14,
    color: Colors.secondaryText,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default DonationModal;
