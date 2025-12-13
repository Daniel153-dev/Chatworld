import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, StatusBar, Alert, Switch, Modal, ActivityIndicator } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStripe } from '@stripe/stripe-react-native';
import axios from 'axios';
import apiClient from '../src/apiClient';
import DonationModal from '../components/DonationModal';

type Props = NativeStackScreenProps<TypeNavigation, 'Parametres'>;

// URL de votre serveur backend Stripe (local)
const STRIPE_API_URL = 'http://192.168.1.101:3002';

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
    verifiedBadge: '#4CAF50',
    darkOverlay: 'rgba(0,0,0,0.7)',
    shadowColor: '#000000',
};

const EcranParametres = ({ navigation }: Props) => {
    const { initPaymentSheet, presentPaymentSheet } = useStripe();
    const [loading, setLoading] = useState(false);
    const [trialStatus, setTrialStatus] = useState<any>(null);
    const [checkingTrial, setCheckingTrial] = useState(false);
    const [educationTrialStatus, setEducationTrialStatus] = useState<any>(null);
    const [checkingEducationTrial, setCheckingEducationTrial] = useState(false);
    const [promotionTrialStatus, setPromotionTrialStatus] = useState<any>(null);
    const [checkingPromotionTrial, setCheckingPromotionTrial] = useState(false);
    const [isOnlineStatusEnabled, setIsOnlineStatusEnabled] = useState(true);
    const [donationModalVisible, setDonationModalVisible] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [walletBalance, setWalletBalance] = useState<number | null>(null);

    const fetchPaymentSheetParams = async () => {
        try {
            console.log('🔵 Envoi requête vers:', `${STRIPE_API_URL}/create-payment-sheet-products`);
            const response = await axios.post(`${STRIPE_API_URL}/create-payment-sheet-products`, {
                amount: 3700, // 37 dollars en cents
                currency: 'usd',
            });

            console.log('✅ Réponse reçue du serveur Stripe');
            const { paymentIntent, ephemeralKey, customer, publishableKey } = response.data;
            console.log('📦 Données:', {
                paymentIntent: paymentIntent?.substring(0, 20) + '...',
                customer,
                hasEphemeralKey: !!ephemeralKey,
                hasPublishableKey: !!publishableKey
            });

            return {
                paymentIntent,
                ephemeralKey,
                customer,
                publishableKey,
            };
        } catch (error: any) {
            console.error('❌ Erreur fetchPaymentSheetParams:', error);
            console.error('❌ Détails:', error.response?.data || error.message);
            Alert.alert("Erreur", `Impossible d'initialiser le paiement: ${error.message}\n\nVérifiez que le serveur Stripe est accessible.`);
            return null;
        }
    };

    const initializePaymentSheet = async () => {
        console.log('🚀 Début initializePaymentSheet');
        setLoading(true);

        try {
            console.log('📞 Appel fetchPaymentSheetParams...');
            const params = await fetchPaymentSheetParams();

            if (!params) {
                console.log('❌ Pas de params reçus');
                setLoading(false);
                return;
            }

            console.log('✅ Params reçus, initialisation Payment Sheet...');
            const { paymentIntent, ephemeralKey, customer } = params;

            const { error } = await initPaymentSheet({
                merchantDisplayName: "ChatWorld",
                customerId: customer,
                customerEphemeralKeySecret: ephemeralKey,
                paymentIntentClientSecret: paymentIntent,
                allowsDelayedPaymentMethods: true,
                returnURL: 'chatworld://payment-success',
                defaultBillingDetails: {
                    name: 'Client ChatWorld',
                },
            });

            if (error) {
                console.error('❌ Erreur initPaymentSheet:', error);
                setLoading(false);
                Alert.alert(`Erreur d'initialisation: ${error.code}`, error.message);
                return;
            }

            console.log('✅ Payment Sheet initialisé avec succès, présentation immédiate...');

            // Présenter le Payment Sheet IMMÉDIATEMENT (comme dans SponsorVideoModal.tsx)
            const { error: presentError } = await presentPaymentSheet();

            // Fermer le loading APRÈS la présentation
            setLoading(false);

            if (presentError) {
                console.log('⚠️ Erreur/Annulation présentation:', presentError.code);
                if (presentError.code === 'Canceled') {
                    // L'utilisateur a annulé, ne rien faire
                    console.log('🚫 Paiement annulé par l\'utilisateur');
                } else {
                    console.error('❌ Erreur présentation:', presentError);
                    Alert.alert(`Erreur de paiement: ${presentError.code}`, presentError.message);
                }
                return;
            }

            console.log('💳 Paiement réussi! Confirmation backend...');

            // Paiement réussi - confirmer avec le backend
            try {
                const response = await apiClient.post('/business/space/confirm-payment', {
                    amount: 37
                });

                console.log('✅ Confirmation backend:', response.data);

                if (response.data?.success) {
                    Alert.alert(
                        'Succès!',
                        'Paiement effectué avec succès.\n\nVotre abonnement mensuel de 37$ est actif pour 30 jours.\n\nVous avez maintenant accès à l\'Espace Entreprise.',
                        [{ text: 'Continuer', onPress: () => navigation.navigate('EspaceEntreprise') }]
                    );
                } else {
                    Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
                }
            } catch (confirmError) {
                console.error('❌ Erreur confirmation paiement:', confirmError);
                Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
            }
        } catch (error: any) {
            setLoading(false);
            console.error('❌ Erreur globale paiement:', error);
            Alert.alert('Erreur', error.message || 'Une erreur est survenue lors du paiement.');
        }
    };

    const checkBusinessSpaceTrial = async () => {
        try {
            setCheckingTrial(true);
            const response = await apiClient.get('/business/space/trial-status');

            if (response.data?.success) {
                const status = response.data.data;
                setTrialStatus(status);
                return status;
            }
            return null;
        } catch (error) {
            console.error('Erreur vérification trial:', error);
            // Si l'endpoint n'existe pas (404), permettre l'accès avec trial par défaut
            if (error.response?.status === 404) {
                return {
                    can_access: false,
                    requires_payment: true,
                    status: 'trial_not_started',
                    message: 'Période d\'essai disponible'
                };
            }
            Alert.alert('Erreur', 'Impossible de vérifier le statut d\'accès');
            return null;
        } finally {
            setCheckingTrial(false);
        }
    };

    const checkEducationSpaceTrial = async () => {
        try {
            setCheckingEducationTrial(true);
            const response = await apiClient.get('/education/space/trial-status');

            if (response.data?.success) {
                const status = response.data.data;
                setEducationTrialStatus(status);
                return status;
            }
            return null;
        } catch (error: any) {
            console.error('Erreur vérification trial éducatif:', error);
            // Si l'endpoint n'existe pas (404), permettre l'accès avec trial par défaut
            if (error.response?.status === 404) {
                return {
                    can_access: false,
                    requires_payment: true,
                    status: 'trial_not_started',
                    message: 'Période d\'essai disponible'
                };
            }
            Alert.alert('Erreur', 'Impossible de vérifier le statut d\'accès');
            return null;
        } finally {
            setCheckingEducationTrial(false);
        }
    };

    const handleEducationSpacePress = async () => {
        const status = await checkEducationSpaceTrial();

        if (!status) return;

        if (status.can_access) {
            // User can access (trial active or subscription active)
            if (status.status === 'trial' && status.days_remaining) {
                Alert.alert(
                    'Période d\'essai gratuite',
                    `${status.message}\n\nVous avez ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''} restant${status.days_remaining > 1 ? 's' : ''} dans votre période d'essai gratuite.\n\nAprès l'essai, l'abonnement coûte 37$/mois.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('EcranEspaceEducatif') }]
                );
            } else if (status.status === 'active' && status.days_remaining) {
                Alert.alert(
                    'Abonnement actif',
                    `${status.message}\n\nVotre abonnement mensuel de 37$ est actif.\nRenouvellement requis dans ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''}.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('EcranEspaceEducatif') }]
                );
            } else {
                navigation.navigate('EcranEspaceEducatif');
            }
        } else if (status.requires_payment) {
            // Trial expired or subscription expired, need payment
            const isRenewal = status.status === 'expired' && status.subscription_end_date;
            const title = isRenewal ? 'Abonnement expiré' : 'Période d\'essai expirée';
            const message = isRenewal
                ? `Votre abonnement mensuel a expiré.\n\nPour continuer à utiliser l'Espace Éducatif, renouvelez votre abonnement pour 37$/mois (30 jours).`
                : `Votre période d'essai gratuite de 14 jours est terminée.\n\nPour continuer à utiliser l'Espace Éducatif, souscrivez pour 37$/mois (30 jours).`;

            Alert.alert(
                title,
                message,
                [
                    { text: 'Annuler', style: 'cancel' },
                    { text: `${isRenewal ? 'Renouveler' : 'S\'abonner'} - 37$`, onPress: () => initializeEducationPaymentSheet() }
                ]
            );
        }
    };

    const initializeEducationPaymentSheet = async () => {
        console.log('🚀 Début initializeEducationPaymentSheet');
        setLoading(true);

        try {
            console.log('📞 Appel fetchPaymentSheetParams...');
            const params = await fetchPaymentSheetParams();

            if (!params) {
                console.log('❌ Pas de params reçus');
                setLoading(false);
                return;
            }

            console.log('✅ Params reçus, initialisation Payment Sheet Education...');
            const { paymentIntent, ephemeralKey, customer } = params;

            const { error } = await initPaymentSheet({
                merchantDisplayName: "ChatWorld",
                customerId: customer,
                customerEphemeralKeySecret: ephemeralKey,
                paymentIntentClientSecret: paymentIntent,
                allowsDelayedPaymentMethods: true,
                returnURL: 'chatworld://payment-success',
                defaultBillingDetails: {
                    name: 'Client ChatWorld',
                },
            });

            if (error) {
                setLoading(false);
                Alert.alert(`Erreur d'initialisation: ${error.code}`, error.message);
                return;
            }

            console.log('✅ Payment Sheet initialisé avec succès');

            // Présenter le Payment Sheet IMMÉDIATEMENT
            const { error: presentError } = await presentPaymentSheet();

            // Fermer le loading APRÈS la présentation
            setLoading(false);

            if (presentError) {
                if (presentError.code === 'Canceled') {
                    // L'utilisateur a annulé, ne rien faire
                    console.log('Paiement éducatif annulé par l\'utilisateur');
                } else {
                    Alert.alert(`Erreur de paiement: ${presentError.code}`, presentError.message);
                }
                return;
            }

            // Paiement réussi - confirmer avec le backend
            try {
                const response = await apiClient.post('/education/space/confirm-payment', {
                    amount: 37
                });

                if (response.data?.success) {
                    Alert.alert(
                        'Succès!',
                        'Paiement effectué avec succès.\n\nVotre abonnement mensuel de 37$ est actif pour 30 jours.\n\nVous avez maintenant accès à l\'Espace Éducatif.',
                        [{ text: 'Continuer', onPress: () => navigation.navigate('EcranEspaceEducatif') }]
                    );
                } else {
                    Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
                }
            } catch (confirmError) {
                console.error('Erreur confirmation paiement éducatif:', confirmError);
                Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
            }
        } catch (error: any) {
            setLoading(false);
            console.error('Erreur globale paiement éducatif:', error);
            Alert.alert('Erreur', error.message || 'Une erreur est survenue lors du paiement.');
        }
    };

    const checkPromotionTrial = async () => {
        try {
            setCheckingPromotionTrial(true);
            const response = await apiClient.get('/products/promotion/trial-status');

            if (response.data?.success) {
                const status = response.data.data;
                setPromotionTrialStatus(status);
                return status;
            }
            return null;
        } catch (error: any) {
            console.error('Erreur vérification trial promotion:', error);
            // Si l'endpoint n'existe pas (404), permettre l'accès avec trial par défaut
            if (error.response?.status === 404) {
                return {
                    can_access: false,
                    requires_payment: true,
                    status: 'trial_not_started',
                    message: 'Période d\'essai disponible'
                };
            }
            Alert.alert('Erreur', 'Impossible de vérifier le statut d\'accès');
            return null;
        } finally {
            setCheckingPromotionTrial(false);
        }
    };

    const handlePromotionPress = async () => {
        const status = await checkPromotionTrial();

        if (!status) return;

        if (status.can_access) {
            // User can access (trial active or subscription active)
            if (status.status === 'trial' && status.days_remaining) {
                Alert.alert(
                    'Période d\'essai gratuite',
                    `${status.message}\n\nVous avez ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''} restant${status.days_remaining > 1 ? 's' : ''} dans votre période d'essai gratuite.\n\nAprès l'essai, l'abonnement coûte 37$/mois.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('MettreProduitEnAvant') }]
                );
            } else if (status.status === 'active' && status.days_remaining) {
                Alert.alert(
                    'Abonnement actif',
                    `${status.message}\n\nVotre abonnement mensuel de 37$ est actif.\nRenouvellement requis dans ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''}.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('MettreProduitEnAvant') }]
                );
            } else {
                navigation.navigate('MettreProduitEnAvant');
            }
        } else if (status.requires_payment) {
            // Trial expired or subscription expired, need payment
            const isRenewal = status.status === 'expired' && status.subscription_end_date;
            const title = isRenewal ? 'Abonnement expiré' : 'Période d\'essai expirée';
            const message = isRenewal
                ? `Votre abonnement mensuel a expiré.\n\nPour continuer à mettre vos produits en avant, renouvelez votre abonnement pour 37$/mois (30 jours).`
                : `Votre période d'essai gratuite de 14 jours est terminée.\n\nPour continuer à mettre vos produits en avant, souscrivez pour 37$/mois (30 jours).`;

            Alert.alert(
                title,
                message,
                [
                    { text: 'Annuler', style: 'cancel' },
                    { text: `${isRenewal ? 'Renouveler' : 'S\'abonner'} - 37$`, onPress: () => initializePromotionPaymentSheet() }
                ]
            );
        }
    };

    const initializePromotionPaymentSheet = async () => {
        console.log('🚀 Début initializePromotionPaymentSheet');
        setLoading(true);

        try {
            console.log('📞 Appel fetchPaymentSheetParams...');
            const params = await fetchPaymentSheetParams();

            if (!params) {
                console.log('❌ Pas de params reçus');
                setLoading(false);
                return;
            }

            console.log('✅ Params reçus, initialisation Payment Sheet Promotion...');
            const { paymentIntent, ephemeralKey, customer } = params;

            const { error } = await initPaymentSheet({
                merchantDisplayName: "ChatWorld",
                customerId: customer,
                customerEphemeralKeySecret: ephemeralKey,
                paymentIntentClientSecret: paymentIntent,
                allowsDelayedPaymentMethods: true,
                returnURL: 'chatworld://payment-success',
                defaultBillingDetails: {
                    name: 'Client ChatWorld',
                },
            });

            if (error) {
                setLoading(false);
                Alert.alert(`Erreur d'initialisation: ${error.code}`, error.message);
                return;
            }

            console.log('✅ Payment Sheet initialisé avec succès');

            // Présenter le Payment Sheet IMMÉDIATEMENT
            const { error: presentError } = await presentPaymentSheet();

            // Fermer le loading APRÈS la présentation
            setLoading(false);

            if (presentError) {
                if (presentError.code === 'Canceled') {
                    // L'utilisateur a annulé, ne rien faire
                    console.log('Paiement promotion annulé par l\'utilisateur');
                } else {
                    Alert.alert(`Erreur de paiement: ${presentError.code}`, presentError.message);
                }
                return;
            }

            // Paiement réussi - confirmer avec le backend
            try {
                const response = await apiClient.post('/products/promotion/confirm-payment', {
                    amount: 37
                });

                if (response.data?.success) {
                    Alert.alert(
                        'Succès!',
                        'Paiement effectué avec succès.\n\nVotre abonnement mensuel de 37$ est actif pour 30 jours.\n\nVous pouvez maintenant mettre vos produits en avant.',
                        [{ text: 'Continuer', onPress: () => navigation.navigate('MettreProduitEnAvant') }]
                    );
                } else {
                    Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
                }
            } catch (confirmError) {
                console.error('Erreur confirmation paiement promotion:', confirmError);
                Alert.alert('Erreur', 'Impossible de confirmer le paiement. Veuillez contacter le support.');
            }
        } catch (error: any) {
            setLoading(false);
            console.error('Erreur globale paiement promotion:', error);
            Alert.alert('Erreur', error.message || 'Une erreur est survenue lors du paiement.');
        }
    };

    // Charger le statut en ligne au démarrage
    useEffect(() => {
        loadOnlineStatus();
        checkAdminStatus();
        loadWalletBalance();
    }, []);

    const checkAdminStatus = async () => {
        try {
            const response = await apiClient.get('/auth/me');
            if (response.data && response.data.data && response.data.data.user && response.data.data.user.is_admin) {
                setIsAdmin(true);
            }
        } catch (error) {
            console.error('Erreur vérification statut admin:', error);
        }
    };

    const loadWalletBalance = async () => {
        try {
            const response = await apiClient.get('/wallet');
            console.log('📊 Wallet response:', response.data);
            if (response.data && response.data.balance !== undefined) {
                // Convertir en nombre pour être sûr
                const balance = parseFloat(response.data.balance);
                console.log('💰 Wallet balance parsed:', balance);
                setWalletBalance(isNaN(balance) ? 0 : balance);
            }
        } catch (error) {
            console.error('Erreur chargement portefeuille:', error);
        }
    };

    const loadOnlineStatus = async () => {
        try {
            const status = await AsyncStorage.getItem('onlineStatusEnabled');
            if (status !== null) {
                setIsOnlineStatusEnabled(status === 'true');
            }
        } catch (error) {
            console.error('Erreur lors du chargement du statut en ligne:', error);
        }
    };

    const toggleOnlineStatus = async (value: boolean) => {
        try {
            setIsOnlineStatusEnabled(value);
            await AsyncStorage.setItem('onlineStatusEnabled', value.toString());

            // Envoyer la mise à jour au backend
            await apiClient.updateUserProfile({ show_online_status: value });

            Alert.alert(
                'Statut mis à jour',
                value
                    ? 'Votre statut "en ligne" sera maintenant visible dans les conversations.'
                    : 'Votre statut "en ligne" ne sera plus visible dans les conversations.'
            );
        } catch (error) {
            console.error('Erreur lors de la mise à jour du statut en ligne:', error);
            Alert.alert('Erreur', 'Impossible de mettre à jour le statut en ligne.');
            // Revenir à l'état précédent en cas d'erreur
            setIsOnlineStatusEnabled(!value);
        }
    };

    const handleBusinessSpacePress = async () => {
        const status = await checkBusinessSpaceTrial();

        if (!status) return;

        if (status.can_access) {
            // User can access (trial active or subscription active)
            if (status.status === 'trial' && status.days_remaining) {
                Alert.alert(
                    'Période d\'essai gratuite',
                    `${status.message}\n\nVous avez ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''} restant${status.days_remaining > 1 ? 's' : ''} dans votre période d'essai gratuite.\n\nAprès l'essai, l'abonnement coûte 37$/mois.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('EspaceEntreprise') }]
                );
            } else if (status.status === 'active' && status.days_remaining) {
                Alert.alert(
                    'Abonnement actif',
                    `${status.message}\n\nVotre abonnement mensuel de 37$ est actif.\nRenouvellement requis dans ${status.days_remaining} jour${status.days_remaining > 1 ? 's' : ''}.`,
                    [{ text: 'Continuer', onPress: () => navigation.navigate('EspaceEntreprise') }]
                );
            } else {
                navigation.navigate('EspaceEntreprise');
            }
        } else if (status.requires_payment) {
            // Trial expired or subscription expired, need payment
            const isRenewal = status.status === 'expired' && status.subscription_end_date;
            const title = isRenewal ? 'Abonnement expiré' : 'Période d\'essai expirée';
            const message = isRenewal
                ? `Votre abonnement mensuel a expiré.\n\nPour continuer à utiliser l'Espace Entreprise, renouvelez votre abonnement pour 37$/mois (30 jours).`
                : `Votre période d'essai gratuite de 14 jours est terminée.\n\nPour continuer à utiliser l'Espace Entreprise, souscrivez pour 37$/mois (30 jours).`;

            Alert.alert(
                title,
                message,
                [
                    { text: 'Annuler', style: 'cancel' },
                    { text: `${isRenewal ? 'Renouveler' : 'S\'abonner'} - 37$`, onPress: () => initializePaymentSheet() }
                ]
            );
        }
    };

    return (
        <View style={styles.fullScreenContainer}>
            <SafeAreaView style={styles.safeAreaHeader}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Paramètres</Text>
                </View>
            </SafeAreaView>

            <ScrollView contentContainerStyle={styles.container}>
                {/* Section Confidentialité */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Confidentialité</Text>
                </View>

                {/* Toggle Statut en ligne */}
                <View style={styles.optionButton}>
                    <View style={styles.buttonContent}>
                        <Ionicons name="radio-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Statut en ligne</Text>
                            <Text style={styles.descriptionText}>
                                Afficher votre statut "en ligne" dans les conversations
                            </Text>
                        </View>
                        <Switch
                            trackColor={{ false: '#767577', true: Colors.accent }}
                            thumbColor={isOnlineStatusEnabled ? '#f4f3f4' : '#f4f3f4'}
                            ios_backgroundColor="#3e3e3e"
                            onValueChange={toggleOnlineStatus}
                            value={isOnlineStatusEnabled}
                        />
                    </View>
                </View>

                {/* Gérer la visibilité des stories */}
                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('GestionVisibiliteStories')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="eye-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Visibilité des stories</Text>
                            <Text style={styles.descriptionText}>
                                Choisir qui peut voir vos stories
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section Espaces Premium */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Espaces Premium</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={handleBusinessSpacePress}
                    disabled={loading || checkingTrial}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="business-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Espace Entreprise</Text>
                            <Text style={styles.labelSmall}>Essai 14j - 37$/mois</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={handleEducationSpacePress}
                    disabled={loading || checkingEducationTrial}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="school-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Espace Éducatif</Text>
                            <Text style={styles.labelSmall}>Essai 14j - 37$/mois</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section E-Commerce */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>E-Commerce</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('VotreECommerce')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="heart-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Voir les Intérêts de mes Produits</Text>
                            <Text style={styles.descriptionText}>
                                Consultez qui s'intéresse à vos produits
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={handlePromotionPress}
                    disabled={loading || checkingPromotionTrial}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="sparkles-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Mettre son produit en avant</Text>
                            <Text style={styles.labelSmall}>Essai 14j - 37$/mois</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section Collaborations */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Collaborations</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('Collaborer')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="people-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Collaborer</Text>
                            <Text style={styles.descriptionText}>
                                Gérez vos demandes de collaboration
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section Compte */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Compte</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('EcranComptePro')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="briefcase-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Compte Professionnel</Text>
                            <Text style={styles.descriptionText}>
                                Basculer vers un compte professionnel
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('DemandeBadgeBleu')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="checkmark-circle-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Demander un badge bleu</Text>
                            <Text style={styles.descriptionText}>
                                Obtenez la certification de votre compte
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section Communauté */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Communauté</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('VoterUtilisateur')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="star-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Voter pour votre meilleur utilisateur</Text>
                            <Text style={styles.descriptionText}>
                                Participez au classement mensuel
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('MesStatistiques')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="stats-chart-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Voir mes statistiques journalières</Text>
                            <Text style={styles.descriptionText}>
                                Consultez vos performances quotidiennes
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <View style={styles.sectionDivider} />

                {/* Section Support */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Support</Text>
                </View>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('PolitiqueConfidentialite')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="document-text-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Politique de confidentialité</Text>
                            <Text style={styles.descriptionText}>
                                Consultez nos conditions d'utilisation
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('ServiceClient')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="call-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>Service client</Text>
                            <Text style={styles.descriptionText}>
                                Contactez notre équipe d'assistance
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.optionButton, styles.donationButton]}
                    onPress={() => setDonationModalVisible(true)}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="heart" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>💝 Faire un don</Text>
                            <Text style={styles.descriptionText}>
                                Soutenez ChatWorld et aidez-nous à grandir
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.optionButton}
                    onPress={() => navigation.navigate('Portefeuille')}
                >
                    <View style={styles.buttonContent}>
                        <Ionicons name="wallet-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                        <View style={styles.textContainer}>
                            <Text style={styles.optionText}>💰 Mon Portefeuille</Text>
                            <Text style={styles.descriptionText}>
                                {walletBalance !== null && walletBalance !== undefined ? `Solde: ${walletBalance.toFixed(2)}$` : 'Gérez vos dons et retraits'}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                    </View>
                </TouchableOpacity>

                {isAdmin && (
                    <>
                        <TouchableOpacity
                            style={[styles.optionButton, styles.adminButton]}
                            onPress={() => navigation.navigate('AdminRetraits')}
                        >
                            <View style={styles.buttonContent}>
                                <Ionicons name="clipboard-outline" size={24} color={Colors.primaryText} style={styles.icon} />
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionText}>🔐 Demandes de retrait</Text>
                                    <Text style={styles.descriptionText}>
                                        Gérer les demandes de retrait (Admin)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.optionButton, styles.adminButton]}
                            onPress={() => navigation.navigate('AdminRevenus')}
                        >
                            <View style={styles.buttonContent}>
                                <Ionicons name="stats-chart" size={24} color={Colors.primaryText} style={styles.icon} />
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionText}>📊 Revenus Plateforme</Text>
                                    <Text style={styles.descriptionText}>
                                        Voir les statistiques et revenus (Admin)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.optionButton, styles.adminButton]}
                            onPress={() => navigation.navigate('AdminBadgeRequests')}
                        >
                            <View style={styles.buttonContent}>
                                <Ionicons name="checkmark-circle" size={24} color={Colors.primaryText} style={styles.icon} />
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionText}>🔵 Demandes de Badge Bleu</Text>
                                    <Text style={styles.descriptionText}>
                                        Gérer les demandes de vérification (Admin)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.optionButton, styles.adminButton]}
                            onPress={() => navigation.navigate('AdminDemandesVerificationProfesseur')}
                        >
                            <View style={styles.buttonContent}>
                                <Ionicons name="school" size={24} color={Colors.primaryText} style={styles.icon} />
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionText}>👨‍🏫 Vérification Professeur</Text>
                                    <Text style={styles.descriptionText}>
                                        Gérer les demandes de vérification professeur (Admin)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.optionButton, styles.adminButton]}
                            onPress={() => navigation.navigate('AdminAchats')}
                        >
                            <View style={styles.buttonContent}>
                                <Ionicons name="cart" size={24} color={Colors.primaryText} style={styles.icon} />
                                <View style={styles.textContainer}>
                                    <Text style={styles.optionText}>🛒 Achats de Produits</Text>
                                    <Text style={styles.descriptionText}>
                                        Voir tous les achats de produits (Admin)
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
                            </View>
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>

            {/* Modal de don */}
            <DonationModal
                visible={donationModalVisible}
                onClose={() => setDonationModalVisible(false)}
            />

            {/* Modal de chargement pour le paiement */}
            <Modal
                visible={loading}
                transparent={true}
                animationType="fade"
            >
                <View style={styles.loadingOverlay}>
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={Colors.accent} />
                        <Text style={styles.loadingText}>Préparation du paiement...</Text>
                        <Text style={styles.loadingSubtext}>Veuillez patienter</Text>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    safeAreaHeader: {
        backgroundColor: Colors.secondaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        flex: 1,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
    },
    container: {
        padding: 20,
        alignItems: 'center',
    },
    optionButton: {
        backgroundColor: Colors.tertiaryBackground,
        width: '100%',
        padding: 18,
        borderRadius: 10,
        marginBottom: 15,
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3.84,
        elevation: 5,
        alignItems: 'flex-start',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
        flexDirection: 'column',
    },
    optionText: {
        fontSize: 18,
        color: Colors.primaryText,
        fontWeight: '500',
    },
    label: {
        fontSize: 14,
        color: Colors.accent,
        fontWeight: 'bold',
        marginLeft: 10,
    },
    labelSmall: {
        fontSize: 11,
        color: Colors.accent,
        fontWeight: '600',
        marginTop: 2,
    },
    sectionHeader: {
        width: '100%',
        marginTop: 10,
        marginBottom: 10,
        paddingHorizontal: 5,
    },
    sectionTitle: {
        fontSize: 16,
        color: Colors.secondaryText,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    sectionDivider: {
        width: '100%',
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 20,
    },
    descriptionText: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginTop: 3,
    },
    donationButton: {
        borderColor: Colors.accent,
        borderWidth: 2,
        backgroundColor: Colors.tertiaryBackground,
    },
    adminButton: {
        borderColor: '#ff9800',
        borderWidth: 2,
        backgroundColor: Colors.tertiaryBackground,
    },
    loadingOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingContainer: {
        backgroundColor: Colors.secondaryBackground,
        padding: 30,
        borderRadius: 15,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.accent,
        minWidth: 250,
    },
    loadingText: {
        color: Colors.primaryText,
        fontSize: 18,
        fontWeight: '600',
        marginTop: 15,
        textAlign: 'center',
    },
    loadingSubtext: {
        color: Colors.secondaryText,
        fontSize: 14,
        marginTop: 5,
        textAlign: 'center',
    },
});

export default EcranParametres;
