import React, { useState, useCallback, useMemo } from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useStripe } from '@stripe/stripe-react-native';
import { Ionicons } from '@expo/vector-icons';
import styles, { Colors } from '../ecrans/EcranFilActu.styles';
import apiClient from '../src/apiClient';

interface SponsorVideoModalProps {
  visible: boolean;
  onClose: () => void;
  videoId: string | null;
  onSponsorSuccess: (videoId: string) => void;
  itemType?: 'video' | 'photo'; // Type d'item à sponsoriser
}

const SponsorVideoModal: React.FC<SponsorVideoModalProps> = ({ visible, onClose, videoId, onSponsorSuccess, itemType = 'video' }) => {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  // Le prix est maintenant une constante, non modifiable
  const FIXED_AMOUNT = 10.00; // Prix fixe en dollars
  const FIXED_CURRENCY = 'usd'; // Devise fixe en dollars américains

  const fetchPaymentSheetParams = useCallback(async () => {
    const backendUrl = 'http://192.168.1.101:3002/create-payment-sheet';
    console.log("LOG APP: Tentative de récupération des paramètres de paiement depuis:", backendUrl);
    console.log("LOG APP: Données envoyées:", { amount: FIXED_AMOUNT, currency: FIXED_CURRENCY, videoId });

    try {
      const response = await fetch(backendUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: FIXED_AMOUNT,
          currency: FIXED_CURRENCY,
          videoId: videoId,
        }),
      });

      console.log("LOG APP: Réponse reçue du backend. Statut:", response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error("LOG APP: Erreur HTTP de la réponse:", response.status, errorData);
        throw new Error(errorData.error || "Erreur serveur lors de la récupération des paramètres de paiement.");
      }

      const responseJson = await response.json();
      console.log("LOG APP: Données JSON de la réponse:", responseJson);

      const { paymentIntent, ephemeralKey, customer, publishableKey } = responseJson;

      if (!paymentIntent || !ephemeralKey || !customer || !publishableKey) {
        console.error("LOG APP: Données de paiement manquantes dans la réponse JSON:", { paymentIntent, ephemeralKey, customer, publishableKey });
        Alert.alert("Erreur", "Données de paiement manquantes de la part du serveur. Veuillez contacter le support.");
        return null;
      }

      console.log("LOG APP: Paramètres de paiement récupérés avec succès.");
      return {
        paymentIntent,
        ephemeralKey,
        customer,
        publishableKey,
      };
    } catch (e: any) {
      console.error("LOG APP: Erreur lors de la récupération des paramètres de Payment Sheet (catch block):", e.message || e);
      Alert.alert("Erreur de paiement", e.message || "Impossible de contacter le serveur de paiement. Veuillez réessayer.");
      return null;
    }
  }, [videoId]);

  const initializeAndPresentPaymentSheet = useCallback(async () => {
    setLoading(true);
    
    try {
      console.log("LOG APP: Appel de fetchPaymentSheetParams...");
      const params = await fetchPaymentSheetParams();

      if (!params) {
        console.log("LOG APP: fetchPaymentSheetParams n'a pas renvoyé de paramètres. Arrêt.");
        setLoading(false);
        return;
      }

      console.log("LOG APP: Paramètres reçus, initialisation de Payment Sheet...");
      const { paymentIntent, ephemeralKey, customer, publishableKey } = params;

      // 🔧 FIX: Réinitialiser complètement avant chaque initialisation
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: "ChatWorld",
        customerId: customer,
        customerEphemeralKeySecret: ephemeralKey,
        paymentIntentClientSecret: paymentIntent,
        allowsDelayedPaymentMethods: true,
        returnURL: 'chatworld://payment-success', // URL de retour pour l'app
        defaultBillingDetails: {
          name: 'Client ChatWorld',
        },
      });

      if (initError) {
        console.error("LOG APP: Erreur d'initialisation de Payment Sheet:", initError.code, initError.message);
        Alert.alert(`Erreur: ${initError.code}`, initError.message);
        setLoading(false);
        return;
      }

      console.log("LOG APP: Payment Sheet initialisée, présentation...");
      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        console.error("LOG APP: Erreur lors de la présentation de Payment Sheet:", presentError.code, presentError.message);
        if (presentError.code === 'Canceled') {
          Alert.alert('Paiement annulé', 'Vous avez annulé le processus de paiement.');
        } else {
          Alert.alert(`Erreur de paiement: ${presentError.code}`, presentError.message);
        }
      } else {
        console.log("LOG APP: Paiement réussi, confirmation avec le backend...");

        // Confirmer le paiement avec le backend et activer la sponsorisation
        try {
          const endpoint = itemType === 'photo' 
            ? `/photos/${videoId}/sponsor/confirm-payment`
            : `/videos/${videoId}/sponsor/confirm-payment`;
            
          const response = await apiClient.post(endpoint, {
            amount: FIXED_AMOUNT
          });

          if (response.data?.success) {
            const itemLabel = itemType === 'photo' ? 'photo' : 'vidéo';
            Alert.alert(
              `${itemType === 'photo' ? 'Photo' : 'Vidéo'} sponsorisée!`,
              `Votre ${itemLabel} est maintenant sponsorisée et restera en haut du fil d'actualité pendant 7 jours!`,
              [{ text: 'OK', onPress: () => {
                if (videoId) {
                  onSponsorSuccess(videoId);
                }
                onClose();
              }}]
            );
          } else {
            Alert.alert('Erreur', 'Le paiement a été effectué mais la sponsorisation n\'a pas pu être activée. Contactez le support.');
          }
        } catch (confirmError) {
          console.error('Erreur confirmation sponsorisation:', confirmError);
          Alert.alert('Erreur', 'Le paiement a été effectué mais la sponsorisation n\'a pas pu être activée. Contactez le support.');
        }
      }
    } catch (error: any) {
      console.error("LOG APP: Erreur globale dans initializeAndPresentPaymentSheet:", error);
      Alert.alert("Erreur", error.message || "Une erreur s'est produite lors du paiement.");
    } finally {
      setLoading(false);
    }
  }, [videoId, fetchPaymentSheetParams, initPaymentSheet, presentPaymentSheet, onSponsorSuccess, onClose, FIXED_AMOUNT]);

  const handleSponsorPayment = async () => {
    if (!videoId) {
      Alert.alert("Erreur", "Aucune vidéo sélectionnée pour le sponsoring.");
      return;
    }
    console.log("LOG APP: Tentative de déclenchement du paiement...");
    await initializeAndPresentPaymentSheet();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.reportModalOverlay}>
        <View style={styles.reportModalContent}>
          <TouchableOpacity style={{ position: 'absolute', top: 10, right: 10, zIndex: 1 }} onPress={onClose}>
            <Ionicons name="close-circle" size={30} color={Colors.primaryText} />
          </TouchableOpacity>

          <Text style={styles.reportModalTitle}>Sponsoriser cette Vidéo</Text>
          <Text style={[styles.subtitle, { textAlign: 'center', marginBottom: 20 }]}>
            Sponsorisez votre vidéo pour 10$ et elle restera en haut du fil d'actualité pendant 7 jours!
          </Text>

          <View style={{ width: '100%', marginBottom: 15 }}>
            <Text style={[styles.actionButtonText, { marginBottom: 5, textAlign: 'center' }]}>Montant: 10 $</Text>
            <Text style={[styles.subtitle, { textAlign: 'center', fontSize: 12 }]}>Durée: 7 jours</Text>
          </View>

          <TouchableOpacity
            style={[styles.reportOptionButton, { backgroundColor: Colors.accent }]}
            onPress={handleSponsorPayment}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.followButtonText} />
            ) : (
              <Text style={styles.reportOptionButtonText}>Payer 10,00 $</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={[styles.reportOptionButton, { marginTop: 10 }]} onPress={onClose}>
            <Text style={styles.reportOptionButtonText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default SponsorVideoModal;
