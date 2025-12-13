import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    Alert,
    TextInput,
    Modal,
    FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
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
    success: '#00cc66',
    warning: '#ffaa00',
    danger: '#cc0000',
    shadowColor: '#000000',
};

type Props = NativeStackScreenProps<TypeNavigation, 'Portefeuille'>;

interface Wallet {
    id: string;
    balance: number;
    pending_balance?: number; // Solde en attente (demandes pending)
    currency: string;
    created_at: string;
    updated_at: string;
}

interface Transaction {
    id: string;
    transaction_type: string;
    amount: number;
    balance_before: number;
    balance_after: number;
    currency: string;
    description: string;
    created_at: string;
}

interface Donation {
    id: string;
    amount: number; // Montant net reçu (après commission)
    original_amount?: number; // Montant total payé
    commission_amount?: number; // Commission ChatWorld
    commission_rate?: number; // Taux de commission (50)
    currency: string;
    message: string | null;
    status: string;
    created_at: string;
    from_username: string;
    from_nom?: string;
    from_prenom?: string;
    from_email?: string;
    from_photo: string | null;
}

interface WithdrawalRequest {
    id: string;
    amount: number;
    currency: string;
    status: string;
    bank_name: string | null;
    account_holder_name: string;
    admin_notes: string | null;
    created_at: string;
    processed_at: string | null;
}

const EcranPortefeuille: React.FC<Props> = ({ navigation }) => {
    const [wallet, setWallet] = useState<Wallet | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [donations, setDonations] = useState<Donation[]>([]);
    const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState<'transactions' | 'donations' | 'withdrawals'>('transactions');
    const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
    const [showBankDetailsModal, setShowBankDetailsModal] = useState(false);
    const [selectedApprovedRequest, setSelectedApprovedRequest] = useState<WithdrawalRequest | null>(null);

    // Formulaire de retrait simple (montant seulement)
    const [withdrawalAmount, setWithdrawalAmount] = useState('');

    // Formulaire de coordonnées bancaires (pour demandes approuvées)
    const [accountHolderName, setAccountHolderName] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [bankName, setBankName] = useState('');
    const [routingNumber, setRoutingNumber] = useState('');
    const [iban, setIban] = useState('');
    const [swiftCode, setSwiftCode] = useState('');
    const [address, setAddress] = useState('');

    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        loadWalletData();
    }, []);

    const loadWalletData = async () => {
        try {
            setLoading(true);

            // Récupérer le portefeuille
            const walletResponse = await apiClient.get('/wallet');
            const walletData = walletResponse.data;

            // Convertir balance en nombre si c'est une chaîne
            if (walletData && walletData.balance !== undefined) {
                walletData.balance = parseFloat(walletData.balance);
            }

            // Récupérer les demandes de retrait
            const withdrawalsResponse = await apiClient.get('/wallet/withdrawal/requests');
            const requests = withdrawalsResponse.data.requests || [];
            setWithdrawalRequests(requests);

            // Calculer le solde en attente (demandes pending + approved)
            const pending_balance = requests
                .filter((req: WithdrawalRequest) => req.status === 'pending' || req.status === 'approved')
                .reduce((sum: number, req: WithdrawalRequest) => sum + parseFloat(String(req.amount)), 0);

            walletData.pending_balance = pending_balance;
            setWallet(walletData);

            // Récupérer les transactions
            const transactionsResponse = await apiClient.get('/wallet/transactions?limit=50');
            setTransactions(transactionsResponse.data.transactions || []);

            // Récupérer les dons reçus
            const donationsResponse = await apiClient.get('/wallet/donations/received?limit=50');
            setDonations(donationsResponse.data.donations || []);

            setLoading(false);
        } catch (error) {
            console.error('Erreur chargement portefeuille:', error);
            setLoading(false);
            Alert.alert('Erreur', 'Impossible de charger les données du portefeuille.');
        }
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadWalletData();
        setRefreshing(false);
    }, []);

    const handleWithdrawalRequest = async () => {
        // Validation
        if (!withdrawalAmount || parseFloat(withdrawalAmount) <= 0) {
            Alert.alert('Erreur', 'Veuillez entrer un montant valide.');
            return;
        }

        if (!wallet || parseFloat(withdrawalAmount) > wallet.balance) {
            Alert.alert('Erreur', 'Solde insuffisant.');
            return;
        }

        try {
            setSubmitting(true);

            const requestData = {
                amount: parseFloat(withdrawalAmount),
                currency: 'USD',
            };

            await apiClient.post('/wallet/withdrawal/request', requestData);

            setSubmitting(false);
            setShowWithdrawalModal(false);

            // Réinitialiser le formulaire
            setWithdrawalAmount('');

            Alert.alert(
                'Succès',
                'Votre demande de retrait a été soumise avec succès. Un administrateur la traitera sous peu.',
                [{ text: 'OK', onPress: () => loadWalletData() }]
            );
        } catch (error) {
            console.error('Erreur demande retrait:', error);
            setSubmitting(false);
            Alert.alert('Erreur', 'Impossible de soumettre la demande de retrait.');
        }
    };

    const handleSubmitBankDetails = async () => {
        if (!selectedApprovedRequest) return;

        // Validation
        if (!accountHolderName || !accountNumber || !address) {
            Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires (nom, compte et adresse).');
            return;
        }

        try {
            setSubmitting(true);

            const bankData = {
                bankName,
                accountHolderName,
                accountNumber,
                routingNumber: routingNumber || null,
                iban: iban || null,
                swiftCode: swiftCode || null,
                address,
            };

            await apiClient.post(`/wallet/withdrawal/${selectedApprovedRequest.id}/bank-details`, bankData);

            setSubmitting(false);
            setShowBankDetailsModal(false);

            // Réinitialiser le formulaire
            setAccountHolderName('');
            setAccountNumber('');
            setBankName('');
            setRoutingNumber('');
            setIban('');
            setSwiftCode('');
            setAddress('');
            setSelectedApprovedRequest(null);

            Alert.alert(
                'Succès',
                'Vos coordonnées bancaires ont été soumises avec succès. Le paiement sera traité sous peu.',
                [{ text: 'OK', onPress: () => loadWalletData() }]
            );
        } catch (error) {
            console.error('Erreur soumission coordonnées:', error);
            setSubmitting(false);
            Alert.alert('Erreur', 'Impossible de soumettre les coordonnées bancaires.');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return Colors.warning;
            case 'approved':
            case 'completed':
                return Colors.success;
            case 'rejected':
                return Colors.danger;
            default:
                return Colors.secondaryText;
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'pending':
                return 'En attente';
            case 'approved':
                return 'Approuvé';
            case 'rejected':
                return 'Rejeté';
            case 'processed':
                return 'Traité';
            case 'completed':
                return 'Complété';
            default:
                return status;
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getTransactionIcon = (type: string) => {
        switch (type) {
            case 'donation_received':
                return { name: 'arrow-down', color: Colors.success };
            case 'donation_sent':
                return { name: 'arrow-up', color: Colors.danger };
            case 'withdrawal':
                return { name: 'cash-outline', color: Colors.warning };
            case 'refund':
                return { name: 'refresh', color: Colors.accent };
            default:
                return { name: 'swap-horizontal', color: Colors.secondaryText };
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
                <Text style={styles.loadingText}>Chargement...</Text>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mon Portefeuille</Text>
                <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                    <Ionicons name="refresh" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
            </View>

            <ScrollView
                style={styles.scrollView}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
            >
                {/* Balance Card */}
                <View style={styles.balanceCard}>
                    <View style={styles.balanceIconContainer}>
                        <Ionicons name="wallet" size={40} color={Colors.accent} />
                    </View>
                    <Text style={styles.balanceLabel}>Solde disponible</Text>
                    <Text style={styles.balanceAmount}>${typeof wallet?.balance === 'number' ? wallet.balance.toFixed(2) : '0.00'}</Text>
                    <Text style={styles.balanceCurrency}>{wallet?.currency || 'USD'}</Text>

                    {/* Solde en attente */}
                    {wallet?.pending_balance && wallet.pending_balance > 0 && (
                        <View style={styles.pendingBalanceContainer}>
                            <Ionicons name="time-outline" size={16} color={Colors.warning} />
                            <Text style={styles.pendingBalanceText}>
                                En attente: ${wallet.pending_balance.toFixed(2)}
                            </Text>
                        </View>
                    )}

                    <TouchableOpacity
                        style={styles.withdrawButton}
                        onPress={() => setShowWithdrawalModal(true)}
                        disabled={!wallet || wallet.balance <= 0}
                    >
                        <Ionicons name="cash-outline" size={20} color={Colors.white} style={{ marginRight: 8 }} />
                        <Text style={styles.withdrawButtonText}>Demander un retrait</Text>
                    </TouchableOpacity>
                </View>

                {/* Tabs */}
                <View style={styles.tabsContainer}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'transactions' && styles.activeTab]}
                        onPress={() => setActiveTab('transactions')}
                    >
                        <Text style={[styles.tabText, activeTab === 'transactions' && styles.activeTabText]}>
                            Transactions
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'donations' && styles.activeTab]}
                        onPress={() => setActiveTab('donations')}
                    >
                        <Text style={[styles.tabText, activeTab === 'donations' && styles.activeTabText]}>
                            Dons reçus
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'withdrawals' && styles.activeTab]}
                        onPress={() => setActiveTab('withdrawals')}
                    >
                        <Text style={[styles.tabText, activeTab === 'withdrawals' && styles.activeTabText]}>
                            Retraits
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Content */}
                <View style={styles.content}>
                    {activeTab === 'transactions' && (
                        <View>
                            {transactions.length === 0 ? (
                                <Text style={styles.emptyText}>Aucune transaction pour le moment</Text>
                            ) : (
                                transactions.map((transaction) => {
                                    const icon = getTransactionIcon(transaction.transaction_type);
                                    return (
                                        <View key={transaction.id} style={styles.transactionItem}>
                                            <View style={styles.transactionIcon}>
                                                <Ionicons name={icon.name as any} size={24} color={icon.color} />
                                            </View>
                                            <View style={styles.transactionDetails}>
                                                <Text style={styles.transactionDescription}>{transaction.description}</Text>
                                                <Text style={styles.transactionDate}>{formatDate(transaction.created_at)}</Text>
                                            </View>
                                            <View style={styles.transactionAmount}>
                                                <Text
                                                    style={[
                                                        styles.transactionAmountText,
                                                        {
                                                            color:
                                                                transaction.amount > 0 ? Colors.success : Colors.danger,
                                                        },
                                                    ]}
                                                >
                                                    {transaction.amount > 0 ? '+' : ''}${Math.abs(Number(transaction.amount)).toFixed(2)}
                                                </Text>
                                                <Text style={styles.transactionBalance}>
                                                    Solde: ${Number(transaction.balance_after).toFixed(2)}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </View>
                    )}

                    {activeTab === 'donations' && (
                        <View>
                            {donations.length === 0 ? (
                                <Text style={styles.emptyText}>Aucun don reçu pour le moment</Text>
                            ) : (
                                donations.map((donation) => (
                                    <View key={donation.id} style={styles.donationItem}>
                                        <View style={styles.donationIcon}>
                                            <Ionicons name="heart" size={24} color={Colors.accent} />
                                        </View>
                                        <View style={styles.donationDetails}>
                                            <Text style={styles.donationFrom}>
                                                De {donation.from_prenom && donation.from_nom 
                                                    ? `${donation.from_prenom} ${donation.from_nom}`
                                                    : donation.from_email || `@${donation.from_username}`}
                                            </Text>
                                            {donation.message && (
                                                <Text style={styles.donationMessage}>"{donation.message}"</Text>
                                            )}
                                            <Text style={styles.donationDate}>{formatDate(donation.created_at)}</Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text style={styles.donationAmount}>
                                                ${donation.amount != null ? Number(donation.amount).toFixed(2) : '0.00'}
                                            </Text>
                                            {donation.commission_amount != null && (
                                                <Text style={[styles.donationDate, { fontSize: 10, marginTop: 2 }]}>
                                                    (Commission: ${Number(donation.commission_amount).toFixed(2)})
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                ))
                            )}
                        </View>
                    )}

                    {activeTab === 'withdrawals' && (
                        <View>
                            {withdrawalRequests.length === 0 ? (
                                <Text style={styles.emptyText}>Aucune demande de retrait</Text>
                            ) : (
                                withdrawalRequests.map((request) => (
                                    <View key={request.id} style={styles.withdrawalItem}>
                                        <View style={styles.withdrawalHeader}>
                                            <Text style={styles.withdrawalAmount}>
                                                ${request.amount != null ? Number(request.amount).toFixed(2) : '0.00'}
                                            </Text>
                                            <View
                                                style={[
                                                    styles.statusBadge,
                                                    { backgroundColor: getStatusColor(request.status) },
                                                ]}
                                            >
                                                <Text style={styles.statusBadgeText}>{getStatusText(request.status)}</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.withdrawalDate}>
                                            Demandé le {formatDate(request.created_at)}
                                        </Text>
                                        {request.bank_name && (
                                            <Text style={styles.withdrawalBank}>Banque: {request.bank_name}</Text>
                                        )}
                                        {request.processed_at && (
                                            <Text style={styles.withdrawalProcessed}>
                                                Traité le {formatDate(request.processed_at)}
                                            </Text>
                                        )}
                                        {request.admin_notes && (
                                            <View style={styles.adminNotesContainer}>
                                                <Text style={styles.adminNotesLabel}>Note de l'admin:</Text>
                                                <Text style={styles.adminNotesText}>{request.admin_notes}</Text>
                                            </View>
                                        )}

                                        {/* Bouton pour entrer les coordonnées bancaires si approuvé */}
                                        {request.status === 'approved' && (
                                            <View style={styles.approvedAlert}>
                                                <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                                                <View style={{ flex: 1, marginLeft: 10 }}>
                                                    <Text style={styles.approvedTitle}>✅ Demande approuvée!</Text>
                                                    <Text style={styles.approvedText}>
                                                        Entrez vos coordonnées bancaires pour finaliser le retrait
                                                    </Text>
                                                </View>
                                            </View>
                                        )}
                                        {request.status === 'approved' && (
                                            <TouchableOpacity
                                                style={styles.bankDetailsButton}
                                                onPress={() => {
                                                    setSelectedApprovedRequest(request);
                                                    setShowBankDetailsModal(true);
                                                }}
                                            >
                                                <Ionicons name="card-outline" size={20} color={Colors.white} />
                                                <Text style={styles.bankDetailsButtonText}>
                                                    Entrer mes coordonnées bancaires
                                                </Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                ))
                            )}
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Withdrawal Modal - Simplifié (montant seulement) */}
            <Modal visible={showWithdrawalModal} animationType="slide" transparent={true}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Demande de retrait</Text>
                            <TouchableOpacity onPress={() => setShowWithdrawalModal(false)}>
                                <Ionicons name="close" size={28} color={Colors.primaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScrollView}>
                            <Text style={styles.availableBalance}>
                                Solde disponible: ${typeof wallet?.balance === 'number' ? wallet.balance.toFixed(2) : '0.00'}
                            </Text>

                            <Text style={styles.inputLabel}>Montant à retirer *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                placeholderTextColor={Colors.secondaryText}
                                keyboardType="numeric"
                                value={withdrawalAmount}
                                onChangeText={setWithdrawalAmount}
                            />

                            <View style={styles.infoBox}>
                                <Ionicons name="information-circle" size={20} color={Colors.accent} />
                                <Text style={styles.infoText}>
                                    Après validation par un administrateur, vous pourrez entrer vos coordonnées bancaires pour finaliser le retrait.
                                </Text>
                            </View>

                            <TouchableOpacity
                                style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                                onPress={handleWithdrawalRequest}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <ActivityIndicator color={Colors.white} />
                                ) : (
                                    <Text style={styles.submitButtonText}>Soumettre la demande</Text>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Bank Details Modal - Pour demandes approuvées */}
            <Modal visible={showBankDetailsModal} animationType="slide" transparent={true}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Coordonnées bancaires</Text>
                            <TouchableOpacity onPress={() => setShowBankDetailsModal(false)}>
                                <Ionicons name="close" size={28} color={Colors.primaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScrollView}>
                            {selectedApprovedRequest && (
                                <View style={styles.approvedInfoBox}>
                                    <Text style={styles.approvedInfoTitle}>✅ Demande approuvée</Text>
                                    <Text style={styles.approvedInfoAmount}>
                                        Montant: ${Number(selectedApprovedRequest.amount).toFixed(2)}
                                    </Text>
                                    <Text style={styles.approvedInfoText}>
                                        Entrez vos coordonnées bancaires pour recevoir votre paiement
                                    </Text>
                                </View>
                            )}

                            <Text style={styles.inputLabel}>Nom du titulaire du compte *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="John Doe"
                                placeholderTextColor={Colors.secondaryText}
                                value={accountHolderName}
                                onChangeText={setAccountHolderName}
                            />

                            <Text style={styles.inputLabel}>Numéro de compte *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="1234567890"
                                placeholderTextColor={Colors.secondaryText}
                                keyboardType="numeric"
                                value={accountNumber}
                                onChangeText={setAccountNumber}
                            />

                            <Text style={styles.inputLabel}>Nom de la banque</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Banque Exemple"
                                placeholderTextColor={Colors.secondaryText}
                                value={bankName}
                                onChangeText={setBankName}
                            />

                            <Text style={styles.inputLabel}>Routing Number (USA)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="021000021"
                                placeholderTextColor={Colors.secondaryText}
                                keyboardType="numeric"
                                value={routingNumber}
                                onChangeText={setRoutingNumber}
                            />

                            <Text style={styles.inputLabel}>IBAN (Europe)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="FR76 XXXX XXXX XXXX XXXX XXXX XXX"
                                placeholderTextColor={Colors.secondaryText}
                                value={iban}
                                onChangeText={setIban}
                            />

                            <Text style={styles.inputLabel}>Code SWIFT/BIC</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="BNPAFRPP"
                                placeholderTextColor={Colors.secondaryText}
                                value={swiftCode}
                                onChangeText={setSwiftCode}
                            />

                            <Text style={styles.inputLabel}>Adresse complète *</Text>
                            <TextInput
                                style={[styles.input, { height: 80 }]}
                                placeholder="123 Rue de Paris, 75001 Paris, France"
                                placeholderTextColor={Colors.secondaryText}
                                multiline
                                numberOfLines={3}
                                value={address}
                                onChangeText={setAddress}
                            />

                            <Text style={styles.noteText}>* Champs obligatoires</Text>

                            <TouchableOpacity
                                style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                                onPress={handleSubmitBankDetails}
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <ActivityIndicator color={Colors.white} />
                                ) : (
                                    <Text style={styles.submitButtonText}>Soumettre mes coordonnées</Text>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        color: Colors.primaryText,
        marginTop: 10,
        fontSize: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 15,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
        textAlign: 'center',
    },
    refreshButton: {
        padding: 5,
    },
    scrollView: {
        flex: 1,
    },
    balanceCard: {
        backgroundColor: Colors.secondaryBackground,
        margin: 20,
        padding: 25,
        borderRadius: 15,
        alignItems: 'center',
        shadowColor: Colors.shadowColor,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    balanceIconContainer: {
        marginBottom: 15,
    },
    balanceLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 10,
    },
    balanceAmount: {
        fontSize: 48,
        fontWeight: 'bold',
        color: Colors.accent,
    },
    balanceCurrency: {
        fontSize: 16,
        color: Colors.secondaryText,
        marginBottom: 20,
    },
    withdrawButton: {
        flexDirection: 'row',
        backgroundColor: Colors.accent,
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 10,
        alignItems: 'center',
    },
    withdrawButtonText: {
        color: Colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
    tabsContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.secondaryBackground,
        marginHorizontal: 20,
        borderRadius: 10,
        padding: 5,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 8,
    },
    activeTab: {
        backgroundColor: Colors.accent,
    },
    tabText: {
        color: Colors.secondaryText,
        fontSize: 14,
        fontWeight: '600',
    },
    activeTabText: {
        color: Colors.white,
    },
    content: {
        padding: 20,
    },
    emptyText: {
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 40,
        fontSize: 16,
    },
    transactionItem: {
        flexDirection: 'row',
        backgroundColor: Colors.secondaryBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        alignItems: 'center',
    },
    transactionIcon: {
        marginRight: 15,
    },
    transactionDetails: {
        flex: 1,
    },
    transactionDescription: {
        color: Colors.primaryText,
        fontSize: 14,
        marginBottom: 4,
    },
    transactionDate: {
        color: Colors.secondaryText,
        fontSize: 12,
    },
    transactionAmount: {
        alignItems: 'flex-end',
    },
    transactionAmountText: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    transactionBalance: {
        color: Colors.secondaryText,
        fontSize: 12,
    },
    donationItem: {
        flexDirection: 'row',
        backgroundColor: Colors.secondaryBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        alignItems: 'center',
    },
    donationIcon: {
        marginRight: 15,
    },
    donationDetails: {
        flex: 1,
    },
    donationFrom: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    donationMessage: {
        color: Colors.secondaryText,
        fontSize: 13,
        fontStyle: 'italic',
        marginBottom: 4,
    },
    donationDate: {
        color: Colors.secondaryText,
        fontSize: 12,
    },
    donationAmount: {
        color: Colors.success,
        fontSize: 18,
        fontWeight: 'bold',
    },
    withdrawalItem: {
        backgroundColor: Colors.secondaryBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
    },
    withdrawalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    withdrawalAmount: {
        color: Colors.primaryText,
        fontSize: 20,
        fontWeight: 'bold',
    },
    statusBadge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    statusBadgeText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: 'bold',
    },
    withdrawalDate: {
        color: Colors.secondaryText,
        fontSize: 13,
        marginBottom: 5,
    },
    withdrawalBank: {
        color: Colors.primaryText,
        fontSize: 13,
        marginBottom: 5,
    },
    withdrawalProcessed: {
        color: Colors.success,
        fontSize: 13,
        marginBottom: 5,
    },
    adminNotesContainer: {
        backgroundColor: Colors.tertiaryBackground,
        padding: 10,
        borderRadius: 8,
        marginTop: 10,
    },
    adminNotesLabel: {
        color: Colors.accent,
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    adminNotesText: {
        color: Colors.primaryText,
        fontSize: 13,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.secondaryBackground,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    modalScrollView: {
        padding: 20,
    },
    availableBalance: {
        fontSize: 16,
        color: Colors.accent,
        textAlign: 'center',
        marginBottom: 20,
        fontWeight: 'bold',
    },
    inputLabel: {
        color: Colors.primaryText,
        fontSize: 14,
        marginBottom: 8,
        fontWeight: '600',
    },
    input: {
        backgroundColor: Colors.tertiaryBackground,
        color: Colors.primaryText,
        padding: 12,
        borderRadius: 8,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
        fontSize: 14,
    },
    noteText: {
        color: Colors.secondaryText,
        fontSize: 12,
        marginBottom: 10,
        fontStyle: 'italic',
    },
    submitButton: {
        backgroundColor: Colors.accent,
        paddingVertical: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        color: Colors.white,
        fontSize: 16,
        fontWeight: 'bold',
    },
    pendingBalanceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        paddingVertical: 8,
        paddingHorizontal: 15,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 8,
    },
    pendingBalanceText: {
        color: Colors.warning,
        fontSize: 14,
        marginLeft: 6,
        fontWeight: '600',
    },
    approvedAlert: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        padding: 12,
        borderRadius: 8,
        marginTop: 10,
        borderLeftWidth: 4,
        borderLeftColor: Colors.success,
    },
    approvedTitle: {
        color: Colors.success,
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    approvedText: {
        color: Colors.secondaryText,
        fontSize: 13,
    },
    bankDetailsButton: {
        flexDirection: 'row',
        backgroundColor: Colors.accent,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        gap: 8,
    },
    bankDetailsButtonText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: 'bold',
    },
    infoBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: Colors.tertiaryBackground,
        padding: 15,
        borderRadius: 8,
        marginVertical: 15,
        borderLeftWidth: 3,
        borderLeftColor: Colors.accent,
    },
    infoText: {
        color: Colors.secondaryText,
        fontSize: 13,
        marginLeft: 10,
        flex: 1,
        lineHeight: 18,
    },
    approvedInfoBox: {
        backgroundColor: Colors.tertiaryBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 20,
        borderWidth: 2,
        borderColor: Colors.success,
    },
    approvedInfoTitle: {
        color: Colors.success,
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    approvedInfoAmount: {
        color: Colors.accent,
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    approvedInfoText: {
        color: Colors.secondaryText,
        fontSize: 14,
    },
});

export default EcranPortefeuille;
