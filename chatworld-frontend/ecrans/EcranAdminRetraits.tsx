import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient';

type Props = NativeStackScreenProps<TypeNavigation, 'AdminRetraits'>;

const Colors = {
  primaryBackground: '#1a001a',
  secondaryBackground: '#330033',
  tertiaryBackground: '#4d004d',
  primaryText: '#ffffff',
  secondaryText: '#cccccc',
  accent: '#bb33ff',
  danger: '#ff4d4d',
  success: '#4CAF50',
  warning: '#FFA500',
  border: '#660066',
  darkOverlay: 'rgba(0,0,0,0.85)',
  shadowColor: '#000000',
};

interface WithdrawalRequest {
  id: string;
  user_id: string;
  username?: string;
  email?: string;
  prenom?: string;
  nom?: string;
  amount: number;
  stripe_account_id?: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'paid';
  requested_at?: string;
  processed_at?: string;
  paid_at?: string;
  admin_notes?: string;
  created_at: string;
  bank_name?: string;
  account_holder_name?: string;
  account_number?: string;
  address?: string;
}

const EcranAdminRetraits = ({ navigation }: Props) => {
  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'completed' | 'all'>('completed');

  useEffect(() => {
    loadWithdrawalRequests();
  }, [filter]);

  const loadWithdrawalRequests = async () => {
    try {
      setLoading(true);
      const url = filter === 'all'
        ? '/wallet/admin/withdrawals'
        : `/wallet/admin/withdrawals?status=${filter}`;

      console.log('📡 Chargement demandes de retrait:', url);
      const response = await apiClient.get(url);
      console.log('✅ Réponse reçue:', response.data);

      if (response.data && response.data.withdrawals) {
        setRequests(response.data.withdrawals);
      }
    } catch (error: any) {
      console.error('❌ Erreur chargement demandes:', error);
      console.error('Details:', error.response?.data);
      Alert.alert('Erreur', 'Impossible de charger les demandes de retrait');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApprove = async (requestId: string, amount: number) => {
    Alert.alert(
      'Approuver la demande',
      `Êtes-vous sûr de vouloir approuver ce retrait de ${amount}$ ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Approuver',
          style: 'default',
          onPress: async () => {
            try {
              console.log('📤 Approbation retrait:', requestId);
              const response = await apiClient.post(`/wallet/admin/withdrawals/${requestId}/approved`, {
                admin_notes: 'Approuvé par admin'
              });
              console.log('✅ Réponse approbation:', response.data);

              if (response.data && response.data.success) {
                Alert.alert('Succès', response.data.message || 'Demande approuvée avec succès');
                loadWithdrawalRequests();
              }
            } catch (error: any) {
              console.error('❌ Erreur approbation:', error);
              console.error('Details:', error.response?.data);
              Alert.alert('Erreur', error.response?.data?.message || 'Impossible d\'approuver la demande');
            }
          }
        }
      ]
    );
  };

  const handleReject = async (requestId: string) => {
    Alert.alert(
      'Rejeter la demande',
      'Êtes-vous sûr de vouloir rejeter cette demande de retrait ? Le montant sera recrédité au portefeuille de l\'utilisateur.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Rejeter',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('📤 Rejet retrait:', requestId);
              const response = await apiClient.post(`/wallet/admin/withdrawals/${requestId}/rejected`, {
                admin_notes: 'Rejeté par admin'
              });
              console.log('✅ Réponse rejet:', response.data);

              if (response.data && response.data.success) {
                Alert.alert('Succès', response.data.message || 'Demande rejetée');
                loadWithdrawalRequests();
              }
            } catch (error: any) {
              console.error('❌ Erreur rejet:', error);
              console.error('Details:', error.response?.data);
              Alert.alert('Erreur', error.response?.data?.message || 'Impossible de rejeter la demande');
            }
          }
        }
      ]
    );
  };

  const handleMarkAsPaid = async (requestId: string) => {
    Alert.alert(
      'Terminer le processus',
      'Confirmez-vous que le virement bancaire a été effectué et que cette demande est entièrement terminée ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Terminer',
          style: 'default',
          onPress: async () => {
            try {
              console.log('📤 Marquage retrait comme payé:', requestId);
              const response = await apiClient.post(`/wallet/admin/withdrawals/${requestId}/mark-paid`);
              console.log('✅ Réponse marquage:', response.data);

              if (response.data && response.data.success) {
                Alert.alert('Succès', response.data.message || 'Retrait marqué comme payé');
                loadWithdrawalRequests();
              }
            } catch (error: any) {
              console.error('❌ Erreur marquage:', error);
              console.error('Details:', error.response?.data);
              Alert.alert('Erreur', error.response?.data?.error || 'Impossible de marquer la demande comme payée');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return Colors.warning;
      case 'approved': return Colors.success;
      case 'completed': return Colors.success;
      case 'rejected': return Colors.danger;
      default: return Colors.secondaryText;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'approved': return 'Approuvé';
      case 'completed': return 'Complété';
      case 'rejected': return 'Rejeté';
      case 'completed': return 'À compléter';
      case 'paid': return 'Payé';
      default: return status;
    }
  };

  const renderFilterButton = (filterValue: typeof filter, label: string, count?: number) => (
    <TouchableOpacity
      style={[styles.filterButton, filter === filterValue && styles.filterButtonActive]}
      onPress={() => setFilter(filterValue)}
    >
      <Text style={[styles.filterButtonText, filter === filterValue && styles.filterButtonTextActive]}>
        {label}
      </Text>
      {count !== undefined && count > 0 && (
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderRequest = (request: WithdrawalRequest) => {
    // Afficher Prénom Nom en priorité, sinon email
    const displayName = (request.prenom && request.nom) 
      ? `${request.prenom} ${request.nom}`
      : request.email || 'Utilisateur inconnu';
    
    // Style spécial pour les demandes "completed"
    const isCompleted = request.status === 'completed';
    
    return (
      <View key={request.id} style={[
        styles.requestCard,
        isCompleted && styles.completedCard
      ]}>
        {/* Badge "Action requise" pour les demandes completed */}
        {isCompleted && (
          <View style={styles.actionRequiredBanner}>
            <Ionicons name="alert-circle" size={18} color="#fff" />
            <Text style={styles.actionRequiredText}>🔔 ACTION REQUISE - Virement à effectuer</Text>
          </View>
        )}

        <View style={styles.requestHeader}>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{displayName}</Text>
            <Text style={styles.userEmail}>{request.email}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) }]}>
            <Text style={styles.statusText}>{getStatusText(request.status)}</Text>
          </View>
        </View>

        <View style={styles.amountContainer}>
          <Ionicons name="cash-outline" size={20} color={Colors.accent} />
          <Text style={styles.amountLabel}>Montant à virer:</Text>
          <Text style={styles.amountText}>\${request.amount}</Text>
        </View>

        {/* Afficher les coordonnées bancaires si présentes */}
        {(request.bank_name || request.account_holder_name || request.account_number) && (
          <View style={styles.bankDetailsContainer}>
            <View style={styles.bankDetailsHeader}>
              <Ionicons name="card-outline" size={18} color={Colors.accent} />
              <Text style={styles.bankDetailsHeaderText}>Coordonnées bancaires</Text>
            </View>
            
            {request.bank_name && (
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Banque:</Text>
                <Text style={styles.bankDetailValue}>{request.bank_name}</Text>
              </View>
            )}
            
            {request.account_holder_name && (
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Titulaire:</Text>
                <Text style={styles.bankDetailValue}>{request.account_holder_name}</Text>
              </View>
            )}
            
            {request.account_number && (
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Compte/IBAN:</Text>
                <Text style={styles.bankDetailValue}>{request.account_number}</Text>
              </View>
            )}
            
            {request.address && (
              <View style={styles.bankDetailRow}>
                <Text style={styles.bankDetailLabel}>Adresse:</Text>
                <Text style={styles.bankDetailValue}>{request.address}</Text>
              </View>
            )}
          </View>
        )}

        {request.stripe_account_id && (
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Ionicons name="card-outline" size={16} color={Colors.secondaryText} />
              <Text style={styles.detailText}>Compte Stripe: {request.stripe_account_id.substring(0, 20)}...</Text>
            </View>
          </View>
        )}

        <View style={styles.dateContainer}>
          <Text style={styles.dateText}>
            Demandé le {new Date(request.requested_at || request.created_at).toLocaleDateString('fr-FR')}
          </Text>
          {request.processed_at && (
            <Text style={styles.dateText}>
              Traité le {new Date(request.processed_at).toLocaleDateString('fr-FR')}
            </Text>
          )}
        </View>

        {request.admin_notes && (
          <View style={styles.notesContainer}>
            <Text style={styles.notesLabel}>Notes admin:</Text>
            <Text style={styles.notesText}>{request.admin_notes}</Text>
          </View>
        )}

        {request.status === 'pending' && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.approveButton]}
              onPress={() => handleApprove(request.id, request.amount)}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primaryText} />
              <Text style={styles.actionButtonText}>Approuver</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleReject(request.id)}
            >
              <Ionicons name="close-circle-outline" size={20} color={Colors.primaryText} />
              <Text style={styles.actionButtonText}>Rejeter</Text>
            </TouchableOpacity>
          </View>
        )}

        {request.status === 'completed' && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.completedButton]}
              onPress={() => handleMarkAsPaid(request.id)}
            >
              <Ionicons name="checkmark-done-outline" size={20} color={Colors.primaryText} />
              <Text style={styles.actionButtonText}>Terminer (virement effectué)</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.fullScreenContainer}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.secondaryBackground} />
      <SafeAreaView style={styles.safeAreaHeader} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Demandes de retrait</Text>
        </View>
      </SafeAreaView>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScrollContent}>
          {renderFilterButton('completed', 'À compléter', requests.filter(r => r.status === 'completed').length)}
          {renderFilterButton('pending', 'En attente', requests.filter(r => r.status === 'pending').length)}
          {renderFilterButton('approved', 'Approuvés')}
          {renderFilterButton('rejected', 'Rejetés')}
          {renderFilterButton('all', 'Tous')}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.contentContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadWithdrawalRequests();
              }}
              tintColor={Colors.accent}
            />
          }
        >
          {/* Section d'information pour "À compléter" */}
          {filter === 'completed' && requests.length > 0 && (
            <View style={styles.infoSection}>
              <View style={styles.infoHeader}>
                <Ionicons name="information-circle" size={22} color={Colors.accent} />
                <Text style={styles.infoTitle}>Virements à finaliser</Text>
              </View>
              <Text style={styles.infoText}>
                Ces demandes ont été approuvées et les coordonnées bancaires ont été fournies. 
                Effectuez le virement bancaire puis cliquez sur <Text style={styles.infoBold}>"Terminer"</Text> pour confirmer.
              </Text>
              <View style={styles.infoNote}>
                <Ionicons name="time-outline" size={16} color={Colors.warning} />
                <Text style={styles.infoNoteText}>
                  Les demandes payées disparaîtront automatiquement après 7 jours
                </Text>
              </View>
            </View>
          )}

          {requests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color={Colors.secondaryText} />
              <Text style={styles.emptyText}>
                {filter === 'completed' 
                  ? 'Aucun virement à compléter' 
                  : 'Aucune demande de retrait'}
              </Text>
            </View>
          ) : (
            requests.map(renderRequest)
          )}
        </ScrollView>
      )}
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
  },
  backButton: {
    position: 'absolute',
    left: 20,
    zIndex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: Colors.secondaryBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: Colors.tertiaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  filterButtonText: {
    fontSize: 13,
    color: Colors.secondaryText,
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: Colors.primaryText,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 15,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: Colors.secondaryText,
  },
  requestCard: {
    backgroundColor: Colors.tertiaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  completedCard: {
    borderWidth: 2,
    borderColor: Colors.accent,
    backgroundColor: '#330044',
  },
  actionRequiredBanner: {
    backgroundColor: Colors.warning,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    marginBottom: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionRequiredText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.secondaryText,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  amountLabel: {
    fontSize: 14,
    color: Colors.secondaryText,
    marginRight: 4,
  },
  amountText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.accent,
  },
  bankDetailsContainer: {
    backgroundColor: Colors.secondaryBackground,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  bankDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  bankDetailsHeaderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.accent,
    marginLeft: 8,
  },
  bankDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bankDetailLabel: {
    fontSize: 13,
    color: Colors.secondaryText,
    fontWeight: '500',
  },
  bankDetailValue: {
    fontSize: 13,
    color: Colors.primaryText,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  detailsContainer: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: Colors.secondaryText,
  },
  dateContainer: {
    marginBottom: 12,
  },
  dateText: {
    fontSize: 12,
    color: Colors.secondaryText,
    fontStyle: 'italic',
  },
  notesContainer: {
    backgroundColor: Colors.secondaryBackground,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Colors.secondaryText,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: Colors.primaryText,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  approveButton: {
    backgroundColor: Colors.success,
  },
  rejectButton: {
    backgroundColor: Colors.danger,
  },
  completedButton: {
    backgroundColor: Colors.accent,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  filterScrollContent: {
    paddingHorizontal: 5,
  },
  countBadge: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 6,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.primaryText,
  },
  infoSection: {
    backgroundColor: Colors.tertiaryBackground,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.accent,
    marginLeft: 8,
  },
  infoText: {
    fontSize: 14,
    color: Colors.secondaryText,
    lineHeight: 20,
    marginBottom: 12,
  },
  infoBold: {
    fontWeight: 'bold',
    color: Colors.accent,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondaryBackground,
    padding: 10,
    borderRadius: 8,
  },
  infoNoteText: {
    fontSize: 12,
    color: Colors.warning,
    marginLeft: 8,
    flex: 1,
  },
});

export default EcranAdminRetraits;
