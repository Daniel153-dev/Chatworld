import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    Image,
    Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import apiClient from '../src/apiClient';

type Props = NativeStackScreenProps<TypeNavigation, 'AdminRevenus'>;

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    success: '#4CAF50',
    warning: '#ff9800',
    danger: '#ff4d4d',
    border: '#660066',
};

interface Donation {
    id: string;
    donation_id: string;
    commission_amount: string;
    commission_rate: string;
    original_amount: string;
    recipient_amount: string;
    donor_id: string;
    donor_username: string;
    donor_email: string;
    donor_nom?: string;
    donor_prenom?: string;
    donor_photo_profil?: string;
    recipient_id: string;
    recipient_username: string;
    recipient_email: string;
    recipient_nom?: string;
    recipient_prenom?: string;
    recipient_photo_profil?: string;
    created_at: string;
    status: string;
}

const EcranAdminRevenus = ({ navigation }: Props) => {
    const [donations, setDonations] = useState<Donation[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [totalRevenue, setTotalRevenue] = useState('0.00');
    const [totalDonations, setTotalDonations] = useState(0);

    useEffect(() => {
        loadDonations();
    }, []);

    const loadDonations = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get('/wallet/admin/platform/earnings');
            
            if (response.data && response.data.earnings) {
                setDonations(response.data.earnings);
                
                // Calculer le total des revenus
                if (response.data.statistics) {
                    setTotalRevenue(response.data.statistics.total_revenue || '0.00');
                    setTotalDonations(parseInt(response.data.statistics.total_transactions || '0'));
                }
            }
        } catch (error: any) {
            console.error('Erreur chargement revenus:', error);
            Alert.alert('Erreur', 'Impossible de charger l\'historique des revenus');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadDonations();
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

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed':
                return Colors.success;
            case 'pending':
                return Colors.warning;
            case 'failed':
                return Colors.danger;
            default:
                return Colors.secondaryText;
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'completed':
                return 'Complété';
            case 'pending':
                return 'En attente';
            case 'failed':
                return 'Échoué';
            default:
                return status;
        }
    };

    const renderDonationCard = (donation: Donation) => {
        const commissionAmount = parseFloat(donation.commission_amount);
        const originalAmount = parseFloat(donation.original_amount);
        const recipientAmount = parseFloat(donation.recipient_amount);

        return (
            <View key={donation.id} style={styles.donationCard}>
                {/* En-tête avec date et statut */}
                <View style={styles.cardHeader}>
                    <Text style={styles.dateText}>{formatDate(donation.created_at)}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(donation.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(donation.status)}</Text>
                    </View>
                </View>

                {/* Donateur */}
                <View style={styles.userSection}>
                    <Image
                        source={
                            donation.donor_photo_profil
                                ? { uri: donation.donor_photo_profil }
                                : require('../assets/default.png')
                        }
                        style={styles.avatar}
                    />
                    <View style={styles.userInfo}>
                        <Text style={styles.usernameText}>
                            {donation.donor_prenom && donation.donor_nom 
                                ? `${donation.donor_prenom} ${donation.donor_nom}`
                                : donation.donor_email}
                        </Text>
                        <Text style={styles.roleText}>Donateur</Text>
                    </View>
                </View>

                {/* Flèche vers le bas */}
                <View style={styles.arrowContainer}>
                    <Ionicons name="arrow-down" size={24} color={Colors.accent} />
                </View>

                {/* Bénéficiaire */}
                <View style={styles.userSection}>
                    <Image
                        source={
                            donation.recipient_photo_profil
                                ? { uri: donation.recipient_photo_profil }
                                : require('../assets/default.png')
                        }
                        style={styles.avatar}
                    />
                    <View style={styles.userInfo}>
                        <Text style={styles.usernameText}>
                            {donation.recipient_prenom && donation.recipient_nom 
                                ? `${donation.recipient_prenom} ${donation.recipient_nom}`
                                : donation.recipient_email}
                        </Text>
                        <Text style={styles.roleText}>Bénéficiaire</Text>
                    </View>
                </View>

                {/* Montants */}
                <View style={styles.amountsContainer}>
                    <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Montant total :</Text>
                        <Text style={styles.amountValue}>{originalAmount.toFixed(2)}$</Text>
                    </View>
                    <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Bénéficiaire reçoit :</Text>
                        <Text style={[styles.amountValue, { color: Colors.success }]}>
                            {recipientAmount.toFixed(2)}$
                        </Text>
                    </View>
                    <View style={styles.amountRow}>
                        <Text style={styles.amountLabel}>Commission ChatWorld :</Text>
                        <Text style={[styles.amountValue, { color: Colors.accent }]}>
                            {commissionAmount.toFixed(2)}$
                        </Text>
                    </View>
                    <View style={styles.separator} />
                    <View style={styles.amountRow}>
                        <Text style={[styles.amountLabel, { fontWeight: 'bold' }]}>
                            Taux de commission :
                        </Text>
                        <Text style={[styles.amountValue, { fontWeight: 'bold' }]}>
                            {donation.commission_rate}%
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.fullScreenContainer}>
                <SafeAreaView style={styles.safeAreaHeader}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                            <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Revenus Plateforme</Text>
                    </View>
                </SafeAreaView>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                    <Text style={styles.loadingText}>Chargement...</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.fullScreenContainer}>
            <SafeAreaView style={styles.safeAreaHeader}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Revenus Plateforme</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
            >
                {/* Statistiques globales */}
                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <Ionicons name="cash" size={32} color={Colors.accent} />
                        <Text style={styles.statValue}>{parseFloat(totalRevenue).toFixed(2)}$</Text>
                        <Text style={styles.statLabel}>Revenus totaux</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Ionicons name="gift" size={32} color={Colors.success} />
                        <Text style={styles.statValue}>{totalDonations}</Text>
                        <Text style={styles.statLabel}>Donations</Text>
                    </View>
                </View>

                {/* Titre de la section */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Historique des donations</Text>
                    <Text style={styles.sectionSubtitle}>
                        {donations.length} donation{donations.length > 1 ? 's' : ''}
                    </Text>
                </View>

                {/* Liste des donations */}
                {donations.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="cash-outline" size={64} color={Colors.secondaryText} />
                        <Text style={styles.emptyText}>Aucune donation pour le moment</Text>
                        <Text style={styles.emptySubtext}>
                            Les donations avec commissions apparaîtront ici
                        </Text>
                    </View>
                ) : (
                    donations.map((donation) => renderDonationCard(donation))
                )}
            </ScrollView>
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statCard: {
        flex: 1,
        backgroundColor: Colors.tertiaryBackground,
        padding: 20,
        borderRadius: 15,
        alignItems: 'center',
        marginHorizontal: 5,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginTop: 10,
    },
    statLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginTop: 5,
        textAlign: 'center',
    },
    sectionHeader: {
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 5,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    donationCard: {
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 15,
        padding: 20,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    dateText: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    statusText: {
        fontSize: 12,
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    userSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 10,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        borderWidth: 2,
        borderColor: Colors.accent,
    },
    userInfo: {
        flex: 1,
    },
    usernameText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    roleText: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginTop: 2,
    },
    arrowContainer: {
        alignItems: 'center',
        marginVertical: 5,
    },
    amountsContainer: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        marginTop: 15,
    },
    amountRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 5,
    },
    amountLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    amountValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    separator: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 10,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginTop: 20,
    },
    emptySubtext: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginTop: 10,
        textAlign: 'center',
    },
});

export default EcranAdminRevenus;
