import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Linking,
  RefreshControl,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import apiClient from '../src/apiClient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/fr';

dayjs.extend(relativeTime);
dayjs.locale('fr');

// Image par défaut
const defaultProfileImage = require('../assets/default.png');

const COLORS = {
  primaryBackground: '#1a001a',
  secondaryBackground: '#330033',
  tertiaryBackground: '#4d004d',
  primaryText: '#ffffff',
  secondaryText: '#cccccc',
  accent: '#bb33ff',
  success: '#4CAF50',
  warning: '#ffcc00',
  danger: '#ff4d4d',
  border: '#660066',
};

interface Demande {
  id: string;
  utilisateur_id: string;
  nom_complet: string;
  photo_carte_nationale: string;
  photo_avec_carte: string;
  capture_ecran_compte: string;
  document_profession: string;
  statut: 'en_attente' | 'accepte' | 'refuse';
  created_at: string;
  verifie_at?: string;
  raison_refus?: string;
  prenom: string;
  nom: string;
  photo: string;
  email: string;
}

const AdminDemandesVerificationProfesseur: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [processing, setProcessing] = useState<string | null>(null);
  const [selectedDemande, setSelectedDemande] = useState<Demande | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imagePreviewVisible, setImagePreviewVisible] = useState(false);

  useEffect(() => {
    chargerDemandes();
  }, []);

  const chargerDemandes = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/education/admin/professeur/demandes');
      if (response.data?.success) {
        setDemandes(response.data.demandes || []);
      }
    } catch (error: any) {
      console.error('Erreur chargement demandes:', error);
      Alert.alert('Erreur', error.response?.data?.message || 'Impossible de charger les demandes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    chargerDemandes();
  };

  const accepterDemande = async (demandeId: string) => {
    Alert.alert(
      'Accepter la demande',
      'Êtes-vous sûr de vouloir accepter cette demande de vérification professeur ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Accepter',
          style: 'default',
          onPress: async () => {
            try {
              setProcessing(demandeId);
              const response = await apiClient.put(
                `/education/admin/professeur/demandes/${demandeId}/accepter`
              );

              if (response.data?.success) {
                Alert.alert('Succès', 'La demande a été acceptée. L\'utilisateur est maintenant un professeur vérifié.');
                chargerDemandes();
                setModalVisible(false);
              }
            } catch (error: any) {
              console.error('Erreur acceptation:', error);
              Alert.alert('Erreur', error.response?.data?.message || 'Impossible d\'accepter la demande');
            } finally {
              setProcessing(null);
            }
          }
        }
      ]
    );
  };

  const refuserDemande = async (demandeId: string) => {
    Alert.alert(
      'Refuser la demande',
      'Êtes-vous sûr de vouloir refuser cette demande ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Refuser',
          style: 'destructive',
          onPress: async () => {
            try {
              setProcessing(demandeId);
              const response = await apiClient.put(
                `/education/admin/professeur/demandes/${demandeId}/refuser`,
                { raison_refus: 'Documents non conformes aux critères de vérification' }
              );

              if (response.data?.success) {
                Alert.alert('Demande refusée', 'La demande a été refusée.');
                chargerDemandes();
                setModalVisible(false);
              }
            } catch (error: any) {
              console.error('Erreur refus:', error);
              Alert.alert('Erreur', error.response?.data?.message || 'Impossible de refuser la demande');
            } finally {
              setProcessing(null);
            }
          }
        }
      ]
    );
  };

  const ouvrirDocument = async (url: string, titre?: string) => {
    console.log('📄 Tentative d\'ouverture du document:', url?.substring(0, 100));
    
    if (!url) {
      Alert.alert('Erreur', 'URL du document non disponible');
      return;
    }

    try {
      // Vérifier si c'est une image
      const isImage = url.match(/\.(jpg|jpeg|png|gif|webp)$/i);
      
      if (isImage) {
        // Afficher l'image dans un modal de prévisualisation
        setImagePreviewUrl(url);
        setImagePreviewVisible(true);
      } else {
        // Pour les PDFs et autres documents, ouvrir dans le navigateur
        const canOpen = await Linking.canOpenURL(url);
        
        if (canOpen) {
          await Linking.openURL(url);
        } else {
          Alert.alert(
            'Impossible d\'ouvrir',
            'Voulez-vous copier le lien du document ?',
            [
              { text: 'Annuler', style: 'cancel' },
              { 
                text: 'Copier le lien', 
                onPress: () => {
                  // Note: Il faudrait installer @react-native-clipboard/clipboard
                  Alert.alert('Lien', url);
                }
              }
            ]
          );
        }
      }
    } catch (error: any) {
      console.error('❌ Erreur ouverture document:', error);
      Alert.alert(
        'Erreur d\'ouverture',
        `Impossible d'ouvrir le document.\n\nURL: ${url.substring(0, 50)}...\n\nErreur: ${error.message}`
      );
    }
  };

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case 'en_attente':
        return { color: COLORS.warning, text: '⏳ En attente', icon: 'time-outline' };
      case 'accepte':
        return { color: COLORS.success, text: '✅ Acceptée', icon: 'checkmark-circle' };
      case 'refuse':
        return { color: COLORS.danger, text: '❌ Refusée', icon: 'close-circle' };
      default:
        return { color: COLORS.secondaryText, text: statut, icon: 'help-circle' };
    }
  };

  const renderDemandeCard = (demande: Demande) => {
    const statut = getStatutBadge(demande.statut);
    const isProcessing = processing === demande.id;

    return (
      <TouchableOpacity
        key={demande.id}
        style={styles.demandeCard}
        onPress={() => {
          setSelectedDemande(demande);
          setModalVisible(true);
        }}
        disabled={isProcessing}
      >
        <View style={styles.demandeHeader}>
          <Image
            source={demande.photo ? { uri: demande.photo } : defaultProfileImage}
            style={styles.userPhoto}
          />
          <View style={styles.demandeInfo}>
            <Text style={styles.userName}>
              {demande.prenom} {demande.nom}
            </Text>
            <Text style={styles.nomComplet}>{demande.nom_complet}</Text>
            <Text style={styles.dateText}>
              {dayjs(demande.created_at).fromNow()}
            </Text>
          </View>
          <View style={[styles.statutBadge, { backgroundColor: statut.color }]}>
            <Ionicons name={statut.icon as any} size={16} color="#fff" />
            <Text style={styles.statutText}>{statut.text}</Text>
          </View>
        </View>

        {demande.statut === 'en_attente' && !isProcessing && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.acceptButton]}
              onPress={(e) => {
                e.stopPropagation();
                accepterDemande(demande.id);
              }}
            >
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Accepter</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.refuseButton]}
              onPress={(e) => {
                e.stopPropagation();
                refuserDemande(demande.id);
              }}
            >
              <Ionicons name="close-circle" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Refuser</Text>
            </TouchableOpacity>
          </View>
        )}

        {isProcessing && (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="small" color={COLORS.accent} />
            <Text style={styles.processingText}>Traitement en cours...</Text>
          </View>
        )}

        {demande.statut === 'refuse' && demande.raison_refus && (
          <View style={styles.raisonRefusContainer}>
            <Text style={styles.raisonRefusLabel}>Raison du refus:</Text>
            <Text style={styles.raisonRefusText}>{demande.raison_refus}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderModal = () => {
    if (!selectedDemande) return null;

    const statut = getStatutBadge(selectedDemande.statut);

    return (
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Détails de la demande</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={28} color={COLORS.primaryText} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.userInfoSection}>
                  <Image
                    source={selectedDemande.photo ? { uri: selectedDemande.photo } : defaultProfileImage}
                    style={styles.modalUserPhoto}
                  />
                  <Text style={styles.modalUserName}>
                    {selectedDemande.prenom} {selectedDemande.nom}
                  </Text>
                  <Text style={styles.modalUserEmail}>{selectedDemande.email}</Text>
                  <Text style={styles.modalNomComplet}>{selectedDemande.nom_complet}</Text>
                  
                  <View style={[styles.modalStatutBadge, { backgroundColor: statut.color }]}>
                    <Text style={styles.modalStatutText}>{statut.text}</Text>
                  </View>
                </View>

              <View style={styles.documentsSection}>
                <Text style={styles.sectionTitle}>📄 Documents fournis</Text>

                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={() => ouvrirDocument(selectedDemande.photo_carte_nationale, 'Photo Carte Nationale')}
                >
                  <Ionicons name="card" size={24} color={COLORS.accent} />
                  <Text style={styles.documentButtonText}>Photo Carte Nationale</Text>
                  <Ionicons name="eye-outline" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={() => ouvrirDocument(selectedDemande.photo_avec_carte, 'Photo avec Carte')}
                >
                  <Ionicons name="person" size={24} color={COLORS.accent} />
                  <Text style={styles.documentButtonText}>Photo avec Carte</Text>
                  <Ionicons name="eye-outline" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={() => ouvrirDocument(selectedDemande.capture_ecran_compte, 'Capture Écran Compte')}
                >
                  <Ionicons name="phone-portrait" size={24} color={COLORS.accent} />
                  <Text style={styles.documentButtonText}>Capture Écran Compte</Text>
                  <Ionicons name="eye-outline" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.documentButton}
                  onPress={() => ouvrirDocument(selectedDemande.document_profession, 'Document Profession')}
                >
                  <Ionicons name="document-text" size={24} color={COLORS.accent} />
                  <Text style={styles.documentButtonText}>Document Profession</Text>
                  <Ionicons name="open-outline" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>
              </View>

              {selectedDemande.statut === 'en_attente' && (
                <View style={styles.modalActionsSection}>
                  <TouchableOpacity
                    style={[styles.modalActionButton, styles.modalAcceptButton]}
                    onPress={() => accepterDemande(selectedDemande.id)}
                    disabled={processing === selectedDemande.id}
                  >
                    {processing === selectedDemande.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={24} color="#fff" />
                        <Text style={styles.modalActionButtonText}>Accepter la demande</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionButton, styles.modalRefuseButton]}
                    onPress={() => refuserDemande(selectedDemande.id)}
                    disabled={processing === selectedDemande.id}
                  >
                    {processing === selectedDemande.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="close-circle" size={24} color="#fff" />
                        <Text style={styles.modalActionButtonText}>Refuser la demande</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {selectedDemande.verifie_at && (
                <View style={styles.traitementInfo}>
                  <Text style={styles.traitementLabel}>Traité le:</Text>
                  <Text style={styles.traitementDate}>
                    {dayjs(selectedDemande.verifie_at).format('DD/MM/YYYY à HH:mm')}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={[COLORS.primaryBackground, COLORS.secondaryBackground]} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Chargement des demandes...</Text>
        </View>
      </LinearGradient>
    );
  }

  const demandesEnAttente = demandes.filter(d => d.statut === 'en_attente');
  const demandesTraitees = demandes.filter(d => d.statut !== 'en_attente');

  return (
    <LinearGradient colors={[COLORS.primaryBackground, COLORS.secondaryBackground]} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vérification Professeur</Text>
        <TouchableOpacity onPress={chargerDemandes} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{demandesEnAttente.length}</Text>
          <Text style={styles.statLabel}>En attente</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: COLORS.success }]}>
            {demandes.filter(d => d.statut === 'accepte').length}
          </Text>
          <Text style={styles.statLabel}>Acceptées</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: COLORS.danger }]}>
            {demandes.filter(d => d.statut === 'refuse').length}
          </Text>
          <Text style={styles.statLabel}>Refusées</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
          />
        }
      >
        {demandesEnAttente.length > 0 && (
          <>
            <Text style={styles.sectionHeader}>⏳ Demandes en attente</Text>
            {demandesEnAttente.map(renderDemandeCard)}
          </>
        )}

        {demandesTraitees.length > 0 && (
          <>
            <Text style={styles.sectionHeader}>📋 Demandes traitées</Text>
            {demandesTraitees.map(renderDemandeCard)}
          </>
        )}

        {demandes.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={64} color={COLORS.secondaryText} />
            <Text style={styles.emptyText}>Aucune demande</Text>
          </View>
        )}
      </ScrollView>

      {renderModal()}
      
      {/* Modal de prévisualisation d'image */}
      <Modal
        visible={imagePreviewVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImagePreviewVisible(false)}
      >
        <View style={styles.imagePreviewOverlay}>
          <TouchableOpacity 
            style={styles.imagePreviewCloseButton}
            onPress={() => setImagePreviewVisible(false)}
          >
            <Ionicons name="close-circle" size={40} color="#fff" />
          </TouchableOpacity>
          
          {imagePreviewUrl && (
            <Image
              source={{ uri: imagePreviewUrl }}
              style={styles.imagePreviewFull}
              resizeMode="contain"
            />
          )}
          
          <Text style={styles.imagePreviewHint}>
            Appuyez sur ✕ pour fermer
          </Text>
        </View>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.primaryText,
    fontSize: 16,
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    flex: 1,
    textAlign: 'center',
  },
  refreshButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  scrollView: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
  demandeCard: {
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  demandeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    backgroundColor: COLORS.secondaryBackground,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  demandeInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 2,
  },
  nomComplet: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  statutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  statutText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  acceptButton: {
    backgroundColor: COLORS.success,
  },
  refuseButton: {
    backgroundColor: COLORS.danger,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  processingText: {
    color: COLORS.secondaryText,
    fontSize: 14,
  },
  raisonRefusContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.danger,
  },
  raisonRefusLabel: {
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  raisonRefusText: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.secondaryText,
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.primaryBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    minHeight: '50%',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  modalScroll: {
    flex: 1,
  },
  userInfoSection: {
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalUserPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 12,
    backgroundColor: COLORS.secondaryBackground,
    borderWidth: 3,
    borderColor: COLORS.accent,
  },
  modalUserName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  modalUserEmail: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 8,
  },
  modalNomComplet: {
    fontSize: 16,
    color: COLORS.accent,
    marginBottom: 12,
  },
  modalStatutBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  modalStatutText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  documentsSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 16,
  },
  documentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tertiaryBackground,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  documentButtonText: {
    flex: 1,
    fontSize: 15,
    color: COLORS.primaryText,
    fontWeight: '500',
  },
  modalActionsSection: {
    padding: 20,
    gap: 12,
  },
  modalActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  modalAcceptButton: {
    backgroundColor: COLORS.success,
  },
  modalRefuseButton: {
    backgroundColor: COLORS.danger,
  },
  modalActionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  traitementInfo: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  traitementLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 4,
  },
  traitementDate: {
    fontSize: 14,
    color: COLORS.primaryText,
    fontWeight: '500',
  },
  // Styles pour le modal de prévisualisation d'image
  imagePreviewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePreviewCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  imagePreviewFull: {
    width: '90%',
    height: '80%',
  },
  imagePreviewHint: {
    position: 'absolute',
    bottom: 50,
    color: '#fff',
    fontSize: 14,
    opacity: 0.7,
  },
});

export default AdminDemandesVerificationProfesseur;
