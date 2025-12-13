import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    Image,
    ScrollView,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { useStripe } from '@stripe/stripe-react-native';
import axios from 'axios';
import apiClient from '../src/apiClient';

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    white: '#ffffff',
    border: '#660066',
    shadowColor: '#000000',
};

interface DonationToUserModalProps {
    visible: boolean;
    onClose: () => void;
    recipientUser: {
        id: string;
        nom_utilisateur: string;
        nom?: string;
        prenom?: string;
        profile_photo_url?: string;
    };
    currentUserId: string;
}

// Mode LOCAL pour développement - utilisez votre IP locale
const API_URL = 'http://192.168.1.101:3002';
// Mode PRODUCTION - décommentez la ligne ci-dessous pour la production
// const API_URL = 'https://chatworld-stripe-backend.onrender.com';

const DonationToUserModal: React.FC<DonationToUserModalProps> = ({
    visible,
    onClose,
    recipientUser,
    currentUserId,
}) => {
    const [donationAmount, setDonationAmount] = useState<number>(10);
    const [loading, setLoading] = useState(false);
    const [paymentIntentId, setPaymentIntentId] = useState<string>('');
    const { initPaymentSheet, presentPaymentSheet } = useStripe();

    // Créer le nom d'affichage
    const displayName = recipientUser.prenom && recipientUser.nom
        ? `${recipientUser.prenom} ${recipientUser.nom}`
        : recipientUser.nom_utilisateur;

    const fetchPaymentSheetParams = async (amount: number) => {
        try {
            // Utiliser l'endpoint existant pour les produits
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
            console.error('Erreur lors de la récupération des paramètres de paiement:', error);
            throw error;
        }
    };

    const initializePaymentSheet = async () => {
        try {
            setLoading(true);

            const { paymentIntent, ephemeralKey, customer } = await fetchPaymentSheetParams(donationAmount);

            // Extraire l'ID du payment intent depuis le client secret
            const piId = paymentIntent.split('_secret_')[0];
            setPaymentIntentId(piId);
            console.log('Payment Intent ID:', piId);

            const { error } = await initPaymentSheet({
                merchantDisplayName: 'ChatWorld',
                customerId: customer,
                customerEphemeralKeySecret: ephemeralKey,
                paymentIntentClientSecret: paymentIntent,
                allowsDelayedPaymentMethods: false,
                defaultBillingDetails: {
                    name: 'Utilisateur ChatWorld',
                },
            });

            if (error) {
                console.error('Erreur initialisation payment sheet:', error);
                Alert.alert('Erreur', 'Une erreur est survenue lors de l\'initialisation du paiement.');
                setLoading(false);
                return false;
            }

            console.log('Payment sheet initialized successfully');
            setLoading(false);
            return true;
        } catch (error) {
            console.error('Erreur lors de l\'initialisation:', error);
            Alert.alert('Erreur', 'Impossible de se connecter au serveur de paiement.');
            setLoading(false);
            return false;
        }
    };

    const openPaymentSheet = async () => {
        const initialized = await initializePaymentSheet();
        if (!initialized) return;

        const { error } = await presentPaymentSheet();

        if (error) {
            if (error.code === 'Canceled') {
                Alert.alert('Annulé', 'Paiement annulé.');
            } else {
                Alert.alert('Erreur', error.message);
            }
        } else {
            // Paiement réussi - enregistrer dans le backend
            await recordDonation();
        }
    };

    const recordDonation = async () => {
        try {
            setLoading(true);

            console.log('Enregistrement donation avec Payment Intent ID:', paymentIntentId);

            // Appeler l'API backend pour enregistrer la donation
            const response = await apiClient.post('/wallet/donations/create', {
                toUserId: recipientUser.id,
                amount: donationAmount,
                currency: 'USD',
                stripePaymentIntentId: paymentIntentId,
                message: `Don de ${donationAmount}$ à ${displayName}`,
            });

            setLoading(false);

            Alert.alert(
                '🎉 Don envoyé !',
                `Merci d'avoir fait un don de ${donationAmount}$ à ${displayName}!\n\nVotre générosité est grandement appréciée. 💝`,
                [
                    {
                        text: 'Fermer',
                        onPress: () => onClose(),
                    },
                ]
            );
        } catch (error) {
            console.error('Erreur lors de l\'enregistrement de la donation:', error);
            setLoading(false);
            Alert.alert(
                'Erreur',
                'Le paiement a été effectué mais une erreur s\'est produite lors de l\'enregistrement. Veuillez contacter le support.'
            );
        }
    };

    const handleDonate = () => {
        Alert.alert(
            'Confirmer le don',
            `Êtes-vous sûr de vouloir faire un don de ${donationAmount}$ à ${displayName} ?`,
            [
                {
                    text: 'Annuler',
                    style: 'cancel',
                },
                {
                    text: 'Confirmer',
                    onPress: openPaymentSheet,
                },
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Faire un don 💝</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={28} color={Colors.primaryText} />
                        </TouchableOpacity>
                    </View>

                    {/* Recipient Info */}
                    <View style={styles.recipientContainer}>
                        {recipientUser.profile_photo_url ? (
                            <Image
                                source={{ uri: recipientUser.profile_photo_url }}
                                style={styles.recipientPhoto}
                            />
                        ) : (
                            <View style={[styles.recipientPhoto, styles.recipientPhotoPlaceholder]}>
                                <Ionicons name="person" size={40} color={Colors.secondaryText} />
                            </View>
                        )}
                        <View style={styles.recipientInfo}>
                            <Text style={styles.recipientLabel}>Don à</Text>
                            <Text style={styles.recipientName}>{displayName}</Text>
                        </View>
                    </View>

                    {/* Amount Display */}
                    <View style={styles.amountContainer}>
                        <Text style={styles.amountText}>${donationAmount}</Text>
                        <Text style={styles.amountLabel}>Montant du don</Text>
                    </View>

                    {/* Slider */}
                    <View style={styles.sliderContainer}>
                        <Text style={styles.sliderLabel}>Ajustez le montant (1$ - 999$)</Text>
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
                        <View style={styles.sliderLabels}>
                            <Text style={styles.sliderLabelText}>$1</Text>
                            <Text style={styles.sliderLabelText}>$999</Text>
                        </View>
                    </View>

                    {/* Donate Button */}
                    <TouchableOpacity
                        style={[styles.donateButton, loading && styles.donateButtonDisabled]}
                        onPress={handleDonate}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color={Colors.white} size="small" />
                        ) : (
                            <>
                                <Ionicons name="heart" size={24} color={Colors.white} style={styles.donateButtonIcon} />
                                <Text style={styles.donateButtonText}>Faire un don de ${donationAmount}</Text>
                            </>
                        )}
                    </TouchableOpacity>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 20,
        padding: 20,
        width: '100%',
        maxWidth: 500,
        maxHeight: '90%',
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    },
    scrollContent: {
        flexGrow: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    closeButton: {
        padding: 5,
    },
    recipientContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        padding: 15,
        borderRadius: 12,
        marginBottom: 25,
    },
    recipientPhoto: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: 15,
    },
    recipientPhotoPlaceholder: {
        backgroundColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    recipientInfo: {
        flex: 1,
    },
    recipientLabel: {
        fontSize: 12,
        color: Colors.secondaryText,
        marginBottom: 4,
    },
    recipientName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.accent,
    },
    amountContainer: {
        alignItems: 'center',
        marginBottom: 25,
    },
    amountText: {
        fontSize: 48,
        fontWeight: 'bold',
        color: Colors.accent,
    },
    amountLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginTop: 5,
    },
    sliderContainer: {
        marginBottom: 25,
    },
    sliderLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 10,
        textAlign: 'center',
    },
    slider: {
        width: '100%',
        height: 40,
    },
    sliderLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 5,
    },
    sliderLabelText: {
        fontSize: 12,
        color: Colors.secondaryText,
    },
    suggestedContainer: {
        marginBottom: 25,
    },
    suggestedLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 10,
        textAlign: 'center',
    },
    suggestedButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
    },
    suggestedButton: {
        backgroundColor: Colors.tertiaryBackground,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: Colors.border,
        marginBottom: 10,
        minWidth: '18%',
        alignItems: 'center',
    },
    suggestedButtonActive: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    suggestedButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
    },
    suggestedButtonTextActive: {
        color: Colors.white,
    },
    donateButton: {
        backgroundColor: Colors.accent,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        marginBottom: 15,
    },
    donateButtonDisabled: {
        opacity: 0.6,
    },
    donateButtonIcon: {
        marginRight: 10,
    },
    donateButtonText: {
        color: Colors.white,
        fontSize: 18,
        fontWeight: 'bold',
    },
    infoText: {
        fontSize: 12,
        color: Colors.secondaryText,
        textAlign: 'center',
        fontStyle: 'italic',
    },
    commissionContainer: {
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    commissionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    commissionLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        flex: 1,
    },
    commissionValue: {
        fontSize: 16,
        color: '#4ade80', // Vert pour le montant destinataire
        fontWeight: '600',
    },
    commissionValuePlatform: {
        fontSize: 16,
        color: Colors.accent,
        fontWeight: '600',
    },
    commissionDivider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 8,
    },
    commissionLabelTotal: {
        fontSize: 16,
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    commissionValueTotal: {
        fontSize: 18,
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    infoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(187, 51, 255, 0.1)',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(187, 51, 255, 0.3)',
    },
    infoBannerText: {
        fontSize: 13,
        color: Colors.primaryText,
        marginLeft: 10,
        flex: 1,
        lineHeight: 18,
    },
});

export default DonationToUserModal;
