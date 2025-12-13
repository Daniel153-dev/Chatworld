// EcranMettreProduitEnAvant.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    Alert,
    SafeAreaView,
    Modal,
    ActivityIndicator
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ShimmerPlaceholder from 'react-native-shimmer-placeholder';
import { LinearGradient } from 'expo-linear-gradient';
import { useStripe } from '@stripe/stripe-react-native';
import apiClient from '../src/apiClient';
import { useProducts, Produit } from '../components/ProductContext';
import { uploadMarketplaceProductToWasabi } from '../services/wasabiService';
import { styles, Colors } from '../ecrans/EcranMettreProduitEnAvantStyles';

interface ProduitEnApercu extends Produit {
    isSelected: boolean;
}

const ProduitSquelette = () => (
    <View style={styles.previewCard}>
        <View style={styles.previewCardContent}>
            <ShimmerPlaceholder
                LinearGradient={LinearGradient}
                style={styles.previewImage}
                shimmerColors={[Colors.inputBackground, Colors.tertiaryBackground, Colors.inputBackground]}
            />
            <View style={styles.previewDetails}>
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={{ height: 16, width: '80%', marginBottom: 8, borderRadius: 4 }}
                    shimmerColors={[Colors.inputBackground, Colors.tertiaryBackground, Colors.inputBackground]}
                />
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={{ height: 14, width: '60%', marginBottom: 6, borderRadius: 4 }}
                    shimmerColors={[Colors.inputBackground, Colors.tertiaryBackground, Colors.inputBackground]}
                />
                <ShimmerPlaceholder
                    LinearGradient={LinearGradient}
                    style={{ height: 14, width: '70%', borderRadius: 4 }}
                    shimmerColors={[Colors.inputBackground, Colors.tertiaryBackground, Colors.inputBackground]}
                />
            </View>
        </View>
    </View>
);

const SkeletonScreen = () => (
    <View style={styles.scrollContent}>
        <ShimmerPlaceholder
            LinearGradient={LinearGradient}
            style={{ height: 24, width: '80%', alignSelf: 'center', marginBottom: 20, borderRadius: 4 }}
            shimmerColors={[Colors.secondaryBackground, Colors.tertiaryBackground, Colors.secondaryBackground]}
        />
        <View style={styles.section}>
            <ShimmerPlaceholder
                LinearGradient={LinearGradient}
                style={{ height: 20, width: '70%', marginBottom: 15, borderRadius: 4 }}
                shimmerColors={[Colors.cardBackground, Colors.secondaryBackground, Colors.cardBackground]}
            />
            {[...Array(6)].map((_, i) => (
                <ShimmerPlaceholder
                    key={i}
                    LinearGradient={LinearGradient}
                    style={{ height: 48, width: '100%', marginBottom: 10, borderRadius: 8 }}
                    shimmerColors={[Colors.cardBackground, Colors.secondaryBackground, Colors.cardBackground]}
                />
            ))}
            <ShimmerPlaceholder
                LinearGradient={LinearGradient}
                style={{ height: 48, width: '100%', marginTop: 20, borderRadius: 8 }}
                shimmerColors={[Colors.accent, Colors.tertiaryBackground, Colors.accent]}
            />
        </View>
        <View style={styles.section}>
            <ShimmerPlaceholder
                LinearGradient={LinearGradient}
                style={{ height: 20, width: '70%', marginBottom: 15, borderRadius: 4 }}
                shimmerColors={[Colors.cardBackground, Colors.secondaryBackground, Colors.cardBackground]}
            />
            <ProduitSquelette />
            <ProduitSquelette />
            <ProduitSquelette />
            <ShimmerPlaceholder
                LinearGradient={LinearGradient}
                style={{ height: 48, width: '100%', marginTop: 15, borderRadius: 8 }}
                shimmerColors={[Colors.success, Colors.tertiaryBackground, Colors.success]}
            />
        </View>
    </View>
);

interface PaymentModalProps {
    visible: boolean;
    onClose: () => void;
    onPaymentSuccess: () => void;
}

const FIXED_AMOUNT_USD = 32.00; // Montant fixe en dollars (corrigé)

const PaymentModal: React.FC<PaymentModalProps> = ({ visible, onClose, onPaymentSuccess }) => {
    const { initPaymentSheet, presentPaymentSheet } = useStripe();
    const [loading, setLoading] = useState(false);

    const fetchPaymentSheetParams = useCallback(async () => {
        const backendUrl = 'https://chatworld-stripe-backend.onrender.com/create-payment-sheet-products';
        
        console.log("LOG APP: Données envoyées:", { amount: Math.round(FIXED_AMOUNT_USD * 100), currency: 'usd' });

        try {
            const response = await fetch(backendUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: Math.round(FIXED_AMOUNT_USD * 100), // 3200 cents = 32.00$
                    currency: 'usd',
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                
                throw new Error(errorData.error || "Erreur serveur lors de la récupération des paramètres de paiement.");
            }

            const responseJson = await response.json();
            
            const { paymentIntent, ephemeralKey, customer, publishableKey } = responseJson;

            if (!paymentIntent || !ephemeralKey || !customer || !publishableKey) {
                
                Alert.alert("Erreur", "Données de paiement manquantes de la part du serveur. Veuillez contacter le support.");
                return null;
            }

            return { paymentIntent, ephemeralKey, customer, publishableKey };
        } catch (e: any) {
            
            Alert.alert("Erreur de paiement", e.message || "Impossible de contacter le serveur de paiement. Veuillez réessayer.");
            return null;
        }
    }, []);

    const initializeAndPresentPaymentSheet = useCallback(async () => {
        setLoading(true);
        
        const params = await fetchPaymentSheetParams();

        if (!params) {
            
            setLoading(false);
            return;
        }

        const { paymentIntent, ephemeralKey, customer, publishableKey } = params;

        const { error: initError } = await initPaymentSheet({
            merchantDisplayName: "ChatWorld",
            customerId: customer,
            customerEphemeralKeySecret: ephemeralKey,
            paymentIntentClientSecret: paymentIntent,
            allowsDelayedPaymentMethods: true,
            publishableKey: publishableKey,
        });

        if (initError) {
            
            Alert.alert(`Erreur: ${initError.code}`, initError.message);
            setLoading(false);
            return;
        }

        const { error: presentError } = await presentPaymentSheet();

        if (presentError) {
            
            if (presentError.code === 'Canceled') {
                Alert.alert('Paiement annulé', 'Vous avez annulé le processus de paiement.');
            } else {
                Alert.alert(`Erreur de paiement: ${presentError.code}`, presentError.message);
            }
        } else {
            
            Alert.alert('Paiement réussi', 'Votre paiement a été traité avec succès!');
            onPaymentSuccess();
            onClose();
        }

        setLoading(false);
    }, [fetchPaymentSheetParams, initPaymentSheet, presentPaymentSheet, onPaymentSuccess, onClose]);

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
                        <Ionicons name="close-circle" size={30} color={Colors.primaryText} />
                    </TouchableOpacity>
                    <Text style={styles.modalTitle}>Renouveler la Publication</Text>
                    <Text style={styles.modalDescription}>
                        Vos 7 jours de publication gratuite sont écoulés. Payez 32 $ pour publier votre produit pendant un mois.
                    </Text>
                    <TouchableOpacity
                        style={[styles.modalButton, styles.modalPayButton]}
                        onPress={initializeAndPresentPaymentSheet}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color={Colors.primaryText} />
                        ) : (
                            <Text style={styles.modalButtonText}>Payer {FIXED_AMOUNT_USD.toFixed(2)} $</Text>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.modalButton} onPress={onClose}>
                        <Text style={styles.modalButtonText}>Annuler</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const EcranMettreProduitEnAvant = () => {
    const navigation = useNavigation();
    const { addProduct } = useProducts();
    const [nomProduit, setNomProduit] = useState('');
    const [prixProduit, setPrixProduit] = useState('');
    const [paysProduit, setPaysProduit] = useState('');
    const [photoProduitUri, setPhotoProduitUri] = useState<string | null>(null);
    const [nombreStock, setNombreStock] = useState('');
    const [categorieProduit, setCategorieProduit] = useState('');
    const [produitsEnAttente, setProduitsEnAttente] = useState<ProduitEnApercu[]>([]);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [currentUserInfo, setCurrentUserInfo] = useState<{ prenom: string; nom: string; a_paye_produit: boolean; pays: string; } | null>(null);
    const [loading, setLoading] = useState(true);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [hasFreeProduct, setHasFreeProduct] = useState(false);
    const [remainingDays, setRemainingDays] = useState<number | null>(null);
    const [totalPublishedProducts, setTotalPublishedProducts] = useState(0);

    const categories = [
        'Mode et accessoires',
        'Électronique et tech',
        'Maison et déco',
        'Beauté et soins',
        'Santé et bien-être',
        'Enfant et bébé',
        'Alimentation et boisson',
        'Livre et éducation',
        'Divertissement',
    ];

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

    const fetchUserAndProducts = useCallback(async () => {
        setLoading(true);
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.error || !authResponse.data?.valid) {
                setCurrentUserId(null);
                setCurrentUserInfo(null);
                setTotalPublishedProducts(0);
                return;
            }

            const userId = authResponse.data.user.id;
            setCurrentUserId(userId);

            // Récupérer le profil utilisateur
            const profileResponse = await apiClient.getUserProfile();

            if (profileResponse.error) {
                console.error('Erreur lors du chargement du profil:', profileResponse.error);
                setCurrentUserInfo(null);
            } else if (profileResponse.data) {
                setCurrentUserInfo({
                    prenom: profileResponse.data.prenom,
                    nom: profileResponse.data.nom,
                    a_paye_produit: profileResponse.data.a_paye_produit || false,
                    pays: profileResponse.data.pays
                });
            }

            // Récupérer tous les produits de l'utilisateur
            try {
                const productsResponse = await apiClient.getUserProducts(userId);
                console.log('🛒 [PRODUITS] Réponse API pour compteur:', productsResponse);

                if (productsResponse.error) {
                    throw new Error(productsResponse.error);
                }

                // La réponse est paginée : { success: true, data: [...], total: X, ... }
                const productsData = productsResponse.data;
                const products = productsData?.data || [];
                const totalFromAPI = productsData?.total || products.length;

                console.log('🛒 [PRODUITS] Produits trouvés:', products.length, 'Total API:', totalFromAPI);
                setTotalPublishedProducts(totalFromAPI);

                const freeProducts = products.filter((p: any) => !p.est_produit_payant);
                const paidProducts = products.filter((p: any) => p.est_produit_payant);

                // Vérifier s'il y a des produits gratuits
                if (freeProducts.length > 0) {
                    setHasFreeProduct(true);
                    const latestFreeProduct = freeProducts[freeProducts.length - 1];
                    if (latestFreeProduct.date_expiration) {
                        const expirationDate = new Date(latestFreeProduct.date_expiration);
                        const now = new Date();
                        const diffTime = expirationDate.getTime() - now.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        setRemainingDays(diffDays);
                    }
                } else {
                    setHasFreeProduct(false);
                }

                // Vérifier les produits payants
                if (paidProducts.length > 0) {
                    const latestPaidProduct = paidProducts[paidProducts.length - 1];
                    if (latestPaidProduct.date_expiration) {
                        const expirationDate = new Date(latestPaidProduct.date_expiration);
                        const now = new Date();
                        const diffTime = expirationDate.getTime() - now.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                        if (diffDays <= 7 && diffDays >= 0) {
                            Alert.alert(
                                "Renouvellement nécessaire",
                                `Il ne vous reste que ${diffDays} jour(s) pour renouveler la publication de vos produits.`,
                                [{ text: "OK" }]
                            );
                        }
                    }
                }
            } catch (productsError) {
                console.error('Erreur lors du chargement des produits:', productsError);
                setTotalPublishedProducts(0);
            }
        } catch (error) {
            console.error('Erreur lors de la vérification de l\'authentification:', error);
            setCurrentUserId(null);
            setCurrentUserInfo(null);
            setTotalPublishedProducts(0);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUserAndProducts();
    }, [fetchUserAndProducts]);

    const handlePaymentSuccess = async () => {
        if (!currentUserId) return;
        try {
            const response = await apiClient.updateUserProfile({ a_paye_produit: true });
            if (response.error) {
                console.error('Erreur lors de la mise à jour du statut de paiement:', response.error);
                Alert.alert("Erreur", "Une erreur s'est produite lors de la mise à jour de votre statut de paiement.");
            } else {
                console.log('Statut de paiement mis à jour avec succès');
                fetchUserAndProducts();
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour du statut de paiement:', error);
            Alert.alert("Erreur", "Une erreur s'est produite lors de la mise à jour de votre statut de paiement.");
        }
    };

    const choisirImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission requise", "Nous avons besoin de la permission pour accéder à votre galerie de photos.");
            return;
        }
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });
        if (!result.canceled) {
            setPhotoProduitUri(result.assets[0].uri);
        }
    };

    const enregistrerProduitEnAttente = () => {
        if (!currentUserId || !currentUserInfo) {
            Alert.alert('Erreur', 'Impossible d\'enregistrer le produit. Utilisateur non connecté ou informations manquantes.');
            return;
        }

        if (!nomProduit || !prixProduit || !paysProduit || !nombreStock || !categorieProduit || !photoProduitUri) {
            Alert.alert('Erreur', 'Veuillez remplir tous les champs et sélectionner une photo et une catégorie.');
            return;
        }

        const prixParsed = parseFloat(prixProduit);
        const stockParsed = parseInt(nombreStock, 10);

        if (isNaN(prixParsed) || isNaN(stockParsed)) {
            Alert.alert('Erreur', 'Le prix et le stock doivent être des nombres valides.');
            return;
        }

        // Générer un ID temporaire plus propre (sans espaces ni caractères spéciaux)
        const timestamp = Date.now();
        const randomPart = Math.random().toString(36).substring(2, 8);
        const tempId = `temp${timestamp}${randomPart}`;
        
        console.log('🆔 ID temporaire généré:', tempId);
        
        const nouveauProduitEnApercu: ProduitEnApercu = {
            id: tempId,
            nom: nomProduit,
            prix: prixParsed,
            pays: paysProduit,
            photoUri: photoProduitUri,
            stock: stockParsed,
            categorie: categorieProduit,
            user_id: currentUserId,
            utilisateur: {
                id: currentUserId,
                prenom: currentUserInfo.prenom,
                nom: currentUserInfo.nom,
                badge_verified: false, // Valeur par défaut
                // a_paye_produit: currentUserInfo.a_paye_produit, // Commenté temporairement
                pays: currentUserInfo.pays,
            },
            // est_produit_payant: currentUserInfo.a_paye_produit, // Non présent dans l'interface
            // date_expiration: null, // Non présent dans l'interface
            isSelected: true,
        };

        setProduitsEnAttente((prev) => [...prev, nouveauProduitEnApercu]);
        setNomProduit('');
        setPrixProduit('');
        setPaysProduit('');
        setPhotoProduitUri(null);
        setNombreStock('');
        setCategorieProduit('');
        Alert.alert('Produit Ajouté à la Liste', `Le produit "${nouveauProduitEnApercu.nom}" a été ajouté à la liste d'aperçu.`);
    };

    const toggleProduitSelection = (id: string) => {
        setProduitsEnAttente((prev) =>
            prev.map((produit) =>
                produit.id === id ? { ...produit, isSelected: !produit.isSelected } : produit
            )
        );
    };

    const supprimerProduitEnAttente = (id: string) => {
        Alert.alert(
            "Confirmer la suppression",
            "Voulez-vous vraiment retirer ce produit de la liste ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer",
                    onPress: () => setProduitsEnAttente((prev) => prev.filter((p) => p.id !== id)),
                    style: "destructive",
                },
            ]
        );
    };

    const validerProduitsSelectionnes = async () => {
        const produitsAValider = produitsEnAttente.filter((p) => p.isSelected);
        if (produitsAValider.length === 0) {
            Alert.alert('Aucun produit sélectionné', 'Veuillez sélectionner au moins un produit à valider.');
            return;
        }

        // Système de paiement désactivé - on permet la publication directe
        console.log('🚀 [VALIDATION] Début de la validation de', produitsAValider.length, 'produit(s)');

        setLoading(true);
        let successCount = 0;
        let failedCount = 0;
        const failedProductNames: string[] = [];
        const produitsValides: string[] = [];
        
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        
        for (const produit of produitsAValider) {
            console.log(`🔄 [${produit.nom}] Début du traitement...`);

            let photoUrl = produit.photoUri;

            // Upload vers Wasabi marketplace
            if (photoUrl && !photoUrl.startsWith('https://s3.eu-west-2.wasabisys.com/marketplacechatworld/')) {
                try {
                    console.log(`📤 [${produit.nom}] Upload photo vers Wasabi...`);
                    const uploadedUrl = await uploadMarketplaceProductToWasabi(photoUrl, produit.id);
                    if (!uploadedUrl) {
                        console.error(`❌ [${produit.nom}] Upload échoué - URL vide`);
                        failedCount++;
                        failedProductNames.push(produit.nom + ' (upload image)');
                        continue;
                    }
                    photoUrl = uploadedUrl;
                    console.log(`✅ [${produit.nom}] Photo uploadée:`, uploadedUrl.substring(0, 60) + '...');
                } catch (err: any) {
                    console.error(`❌ [${produit.nom}] Erreur upload:`, err.message || err);
                    failedCount++;
                    failedProductNames.push(produit.nom + ' (exception upload)');
                    continue;
                }
            } else {
                console.log(`ℹ️ [${produit.nom}] Photo déjà sur Wasabi, skip upload`);
            }

            const estPayant = currentUserInfo?.a_paye_produit || false;
            let expirationDate = null;
            
            if (estPayant) {
                const now = new Date();
                expirationDate = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
            } else {
                const now = new Date();
                expirationDate = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)).toISOString();
            }

            const produitSansTempId = {
                nom: produit.nom,
                prix: produit.prix,
                pays: produit.pays,
                photo_url: photoUrl,
                stock: produit.stock,
                categorie: produit.categorie,
                // user_id retiré - le backend l'obtient via req.user.id
                est_produit_payant: estPayant,
                date_expiration: expirationDate,
            };

            console.log('📦 Données produit à insérer:', {
                nom: produitSansTempId.nom,
                prix: produitSansTempId.prix,
                photo_url: produitSansTempId.photo_url?.substring(0, 50) + '...',
                categorie: produitSansTempId.categorie,
                pays: produitSansTempId.pays,
                stock: produitSansTempId.stock,
                est_produit_payant: produitSansTempId.est_produit_payant,
                date_expiration: produitSansTempId.date_expiration
            });

            try {
                console.log(`🔍 [${produit.nom}] Vérification des doublons...`);
                // Vérification des doublons et insertion via l'API
                try {
                    const checkResponse = await apiClient.checkProductDuplicate(
                        produit.nom,
                        produit.user_id,
                        produit.prix
                    );

                    if (!checkResponse.error && checkResponse.data && checkResponse.data.exists) {
                        console.log(`⚠️ [${produit.nom}] Doublon détecté, ignoré`);
                        failedCount++;
                        failedProductNames.push(produit.nom + ' (doublon détecté)');
                        produitsValides.push(produit.id);
                        continue; // Skip insertion
                    }
                    console.log(`✅ [${produit.nom}] Pas de doublon, insertion possible`);
                } catch (checkError) {
                    console.log(`⚠️ [${produit.nom}] Erreur vérification doublons (continué):`, checkError);
                    // Si la vérification échoue, on continue quand même l'insertion
                }

                // Insérer le nouveau produit avec URL Wasabi
                try {
                    console.log(`💾 [${produit.nom}] Insertion dans la base...`);
                    const insertResponse = await apiClient.createProductWithWasabi(produitSansTempId);

                    if (!insertResponse.error && insertResponse.data) {
                        console.log(`✅ [${produit.nom}] Insertion réussie! ID:`, insertResponse.data.id);
                        successCount++;
                        produitsValides.push(produit.id);
                    } else {
                        console.error(`❌ [${produit.nom}] Échec insertion - Réponse:`, insertResponse);
                        failedCount++;
                        failedProductNames.push(produit.nom + ' (API: erreur de statut)');
                    }
                } catch (insertError: any) {
                    console.error(`❌ [${produit.nom}] Exception insertion:`, insertError);
                    failedCount++;
                    failedProductNames.push(produit.nom + ' (API: ' + (insertError.error || insertError.message) + ')');
                }
            } catch (e: any) {
                console.error(`❌ [${produit.nom}] Exception globale:`, e);
                failedCount++;
                failedProductNames.push(produit.nom + ' (exception: ' + e.message + ')');
            }
        }

        console.log('📊 [VALIDATION] Résumé:');
        console.log(`  ✅ Succès: ${successCount}`);
        console.log(`  ❌ Échecs: ${failedCount}`);
        console.log(`  📦 Produits validés à retirer: ${produitsValides.length}`);

        if (produitsValides.length > 0) {
            console.log('🗑️ [VALIDATION] Retrait des produits validés de la liste...');
            setProduitsEnAttente((prev) => {
                const updated = prev.filter((p) => !produitsValides.includes(p.id));
                console.log(`  Avant: ${prev.length}, Après: ${updated.length}`);
                return updated;
            });
        }

        if (successCount > 0) {
            console.log('🎉 [VALIDATION] Succès! Affichage alerte et rechargement...');
            Alert.alert(
                'Validation Terminée !',
                `${successCount} produit(s) validé(s) avec succès !${failedCount > 0 ? ` (${failedCount} échec(s) : ${failedProductNames.join(', ')})` : ''}`
            );

            try {
                await fetchUserAndProducts();
                console.log('✅ [VALIDATION] Rechargement terminé');
            } catch (error) {
                console.error('❌ [VALIDATION] Erreur lors du rechargement:', error);
                // Le finally de fetchUserAndProducts s'occupe du setLoading(false)
            }
        } else {
            console.log('❌ [VALIDATION] Échec total');
            Alert.alert('Échec Total', `Aucun produit n'a pu être validé. Échec(s) : ${failedProductNames.join(', ')}`);
            setLoading(false);
        }

        console.log('🏁 [VALIDATION] Fin du processus');
    };

    const hasProductsToValidate = produitsEnAttente.length > 0;
    const selectedProductsCount = produitsEnAttente.filter(p => p.isSelected).length;

    // Système de paiement désactivé - tous les utilisateurs peuvent publier
    const canPublish = true;

    const showValidationButton = hasProductsToValidate && selectedProductsCount > 0 && canPublish;
    const showPayButton = false; // Paiement désactivé

    return (
        <SafeAreaView style={styles.fullScreenContainer}>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mettre un produit en avant</Text>
            </View>

            {loading ? (
                <SkeletonScreen />
            ) : !currentUserId || !currentUserInfo ? (
                <View style={styles.loadingContainer}>
                    <Text style={styles.noUserText}>
                        Veuillez vous connecter pour mettre un produit en avant.
                    </Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <Text style={styles.subtitle}>
                        Soumettez votre/vos produit(s) pour une visibilité accrue.
                        {"\n\n"}Produits publiés : {totalPublishedProducts}
                        <Text style={{ color: Colors.success, fontWeight: 'bold' }}>
                            {"\n\n"}Vous pouvez publier autant de produits que vous voulez !
                        </Text>
                    </Text>
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Ajouter un nouveau produit à la liste</Text>
                        <Text style={styles.label}>Nom du produit :</Text>
                        <TextInput
                            style={styles.input}
                            value={nomProduit}
                            onChangeText={setNomProduit}
                            placeholder="Ex: T-shirt en coton bio"
                            placeholderTextColor={Colors.placeholderText}
                        />
                        <Text style={styles.label}>Prix en euros (€) :</Text>
                        <TextInput
                            style={styles.input}
                            value={prixProduit}
                            onChangeText={setPrixProduit}
                            keyboardType="numeric"
                            placeholder="Ex: 29.99"
                            placeholderTextColor={Colors.placeholderText}
                        />
                        <Text style={styles.label}>Pays d'origine :</Text>
                        <ScrollView
                            style={styles.countryScrollContainer}
                            contentContainerStyle={styles.countryRadioButtonsContainer}
                            nestedScrollEnabled={true}
                        >
                            {pays.map((country) => (
                                <TouchableOpacity
                                    key={country}
                                    style={[
                                        styles.radioButton,
                                        paysProduit === country && styles.radioButtonSelected,
                                    ]}
                                    onPress={() => setPaysProduit(country)}
                                >
                                    <Text
                                        style={[
                                            styles.radioButtonText,
                                            paysProduit === country && styles.radioButtonTextSelected,
                                        ]}
                                    >
                                        {country}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <Text style={styles.hint}>Choisissez le pays d'origine du produit.</Text>
                        <Text style={styles.label}>Nombre de stock :</Text>
                        <TextInput
                            style={styles.input}
                            value={nombreStock}
                            onChangeText={setNombreStock}
                            keyboardType="numeric"
                            placeholder="Ex: 100"
                            placeholderTextColor={Colors.placeholderText}
                        />
                        <Text style={styles.label}>Catégorie du produit :</Text>
                        <View style={styles.categoryRadioButtonsContainer}>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category}
                                    style={[
                                        styles.radioButton,
                                        categorieProduit === category && styles.radioButtonSelected,
                                    ]}
                                    onPress={() => setCategorieProduit(category)}
                                >
                                    <Text
                                        style={[
                                            styles.radioButtonText,
                                            categorieProduit === category && styles.radioButtonTextSelected,
                                        ]}
                                    >
                                        {category}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={styles.hint}>Choisissez une catégorie pour ce produit.</Text>
                        <Text style={styles.label}>Photo du produit :</Text>
                        <TouchableOpacity style={styles.button} onPress={choisirImage}>
                            <Text style={styles.buttonText}>Choisir une image</Text>
                        </TouchableOpacity>
                        {photoProduitUri && (
                            <Image source={{ uri: photoProduitUri }} style={styles.imagePreview} />
                        )}
                        <TouchableOpacity
                            style={[styles.button, styles.enregistrerButton]}
                            onPress={enregistrerProduitEnAttente}
                        >
                            <Text style={styles.buttonText}>Ajouter ce produit à la liste</Text>
                        </TouchableOpacity>
                    </View>
                    {produitsEnAttente.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                Produits en attente de validation ({selectedProductsCount} sélectionnés sur {produitsEnAttente.length})
                            </Text>
                            {produitsEnAttente.map((produit) => (
                                <TouchableOpacity
                                    key={produit.id}
                                    style={[
                                        styles.previewCard,
                                        produit.isSelected && styles.previewCardSelected,
                                    ]}
                                    onPress={() => toggleProduitSelection(produit.id)}
                                >
                                    <View style={styles.previewCardContent}>
                                        {produit.photoUri && (
                                            <Image source={{ uri: produit.photoUri }} style={styles.previewImage} />
                                        )}
                                        <View style={styles.previewDetails}>
                                            <Text style={styles.previewText}>
                                                <Text style={{ fontWeight: 'bold', color: Colors.primaryText }}>Nom :</Text> {produit.nom}
                                            </Text>
                                            <Text style={styles.previewText}>
                                                <Text style={{ fontWeight: 'bold', color: Colors.primaryText }}>Prix :</Text> {produit.prix.toFixed(2)} €
                                            </Text>
                                            <Text style={styles.previewText}>
                                                <Text style={{ fontWeight: 'bold', color: Colors.primaryText }}>Catégorie :</Text> {produit.categorie}
                                            </Text>
                                            <Text style={styles.previewText}>
                                                <Text style={{ fontWeight: 'bold', color: Colors.primaryText }}>Sélectionné :</Text> {produit.isSelected ? '✓' : '✗'}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            onPress={(e) => {
                                                e.stopPropagation();
                                                supprimerProduitEnAttente(produit.id);
                                            }}
                                            style={styles.deleteButton}
                                        >
                                            <Text style={styles.deleteButtonText}>X</Text>
                                        </TouchableOpacity>
                                    </View>
                                </TouchableOpacity>
                            ))}
                            
                            <View style={{ marginTop: 20 }}>
                                <TouchableOpacity
                                    style={[styles.button, { backgroundColor: Colors.accent, marginBottom: 10 }]}
                                    onPress={() => {
                                        const allSelected = produitsEnAttente.every(p => p.isSelected);
                                        setProduitsEnAttente(prev => 
                                            prev.map(p => ({ ...p, isSelected: !allSelected }))
                                        );
                                    }}
                                >
                                    <Text style={styles.buttonText}>
                                        {produitsEnAttente.every(p => p.isSelected) ? 'Désélectionner tout' : 'Sélectionner tout'}
                                    </Text>
                                </TouchableOpacity>

                                {showValidationButton && (
                                    <TouchableOpacity
                                        style={[styles.button, styles.validerButton]}
                                        onPress={validerProduitsSelectionnes}
                                    >
                                        <Text style={styles.buttonText}>
                                            Valider {selectedProductsCount} produit(s) sélectionné(s)
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {showPayButton && (
                                    <TouchableOpacity
                                        style={[styles.button, styles.enregistrerButton]}
                                        onPress={() => setShowPaymentModal(true)}
                                    >
                                        <Text style={styles.buttonText}>
                                            Payer pour publier {selectedProductsCount} produit(s)
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {hasProductsToValidate && selectedProductsCount === 0 && (
                                    <Text style={[styles.hint, { color: Colors.accent, textAlign: 'center', marginTop: 10 }]}>
                                        Sélectionnez au moins un produit pour continuer
                                    </Text>
                                )}
                                
                                {hasProductsToValidate && selectedProductsCount > 0 && !canPublish && !showPayButton && (
                                    <Text style={[styles.hint, { color: Colors.danger, textAlign: 'center', marginTop: 10 }]}>
                                        Vous devez payer pour publier plus de produits
                                    </Text>
                                )}
                            </View>
                        </View>
                    )}
                </ScrollView>
            )}
            {/* PaymentModal supprimé - système de paiement désactivé */}
        </SafeAreaView>
    );
};

export default EcranMettreProduitEnAvant;