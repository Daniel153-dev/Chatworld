import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import { Video, ResizeMode } from 'expo-av';
import apiClient from '../src/apiClient';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import { CLASSES, PAYS } from './constants/educationConstants';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Import des assets locaux
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');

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
};

const EcranDocumentsEducatifs: React.FC = () => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<any[]>([]);
  const [classeFilter, setClasseFilter] = useState('Toutes');
  const [paysFilter, setPaysFilter] = useState('Tous');
  const [typeFilter, setTypeFilter] = useState<'tout' | 'pdf' | 'photo' | 'video'>('tout');

  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);

  useEffect(() => {
    chargerDocuments();
  }, [classeFilter, paysFilter]);

  const chargerDocuments = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (classeFilter !== 'Toutes') params.classe = classeFilter;
      if (paysFilter !== 'Tous') params.pays = paysFilter;

      const response = await apiClient.get('/education/documents/liste', { params });
      if (response.data?.documents) {
        setDocuments(response.data.documents);
      }
    } catch (error) {
      console.error('Erreur chargement documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDocument = (document: any) => {
    // Ouvrir la modal pour les photos et vidéos
    if (document.type_document === 'photo' || document.type_document === 'video') {
      setSelectedDocument(document);
      setModalVisible(true);
    } else {
      // Ouvrir dans le navigateur pour les PDFs
      Linking.openURL(document.url_document);
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedDocument(null);
  };

  const navigateToProfile = (userId: string) => {
    closeModal();
    navigation.navigate('AutreProfilUtilisateur', { userId: userId });
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'pdf':
        return 'document-text';
      case 'photo':
        return 'image';
      case 'video':
        return 'videocam';
      default:
        return 'document';
    }
  };

  const getColorForType = (type: string) => {
    switch (type) {
      case 'pdf':
        return COLORS.danger;
      case 'photo':
        return COLORS.success;
      case 'video':
        return COLORS.warning;
      default:
        return COLORS.accent;
    }
  };

  const filteredDocuments = typeFilter === 'tout'
    ? documents
    : documents.filter(doc => doc.type_document === typeFilter);

  const DocumentCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.documentCard}
      onPress={() => openDocument(item)}
    >
      <View style={[styles.documentIcon, { backgroundColor: getColorForType(item.type_document) + '20' }]}>
        <Ionicons
          name={getIconForType(item.type_document)}
          size={32}
          color={getColorForType(item.type_document)}
        />
      </View>

      <View style={styles.documentInfo}>
        <Text style={styles.documentTitle} numberOfLines={2}>
          {item.titre}
        </Text>
        <Text style={styles.documentDescription} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.documentMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="school" size={12} color={COLORS.accent} />
            <Text style={styles.metaText}>{item.classe}</Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="book" size={12} color={COLORS.accent} />
            <Text style={styles.metaText}>{item.matiere}</Text>
          </View>
        </View>

        <View style={styles.documentFooter}>
          <View style={styles.professeurInfo}>
            <Ionicons name="person-circle" size={16} color={COLORS.secondaryText} />
            <Text style={styles.professeurName}>{item.professeur_nom}</Text>
          </View>

          <View style={[styles.typeBadge, { backgroundColor: getColorForType(item.type_document) + '30' }]}>
            <Text style={[styles.typeText, { color: getColorForType(item.type_document) }]}>
              {item.type_document.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.secondaryBackground, COLORS.tertiaryBackground]}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Ionicons name="document-text" size={48} color="#00BCD4" />
          <Text style={styles.headerTitle}>Documents Éducatifs</Text>
          <Text style={styles.headerSubtitle}>
            PDF, photos et vidéos partagés par les professeurs
          </Text>
        </View>
      </LinearGradient>

      {/* Filtres */}
      <View style={styles.filtersContainer}>
        <View style={styles.filterRow}>
          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Classe</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={classeFilter}
                onValueChange={setClasseFilter}
                style={styles.picker}
              >
                {CLASSES.map(c => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
            </View>
          </View>

          <View style={styles.filterItem}>
            <Text style={styles.filterLabel}>Pays</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={paysFilter}
                onValueChange={setPaysFilter}
                style={styles.picker}
              >
                {PAYS.map(p => (
                  <Picker.Item key={p} label={p} value={p} />
                ))}
              </Picker>
            </View>
          </View>
        </View>

        <View style={styles.typeFilters}>
          <TouchableOpacity
            style={[styles.typeFilterButton, typeFilter === 'tout' && styles.typeFilterButtonActive]}
            onPress={() => setTypeFilter('tout')}
          >
            <Text style={[
              styles.typeFilterText,
              typeFilter === 'tout' && styles.typeFilterTextActive
            ]}>
              Tout
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeFilterButton, typeFilter === 'pdf' && styles.typeFilterButtonActive]}
            onPress={() => setTypeFilter('pdf')}
          >
            <Ionicons
              name="document-text"
              size={16}
              color={typeFilter === 'pdf' ? COLORS.primaryText : COLORS.secondaryText}
            />
            <Text style={[
              styles.typeFilterText,
              typeFilter === 'pdf' && styles.typeFilterTextActive
            ]}>
              PDF
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeFilterButton, typeFilter === 'photo' && styles.typeFilterButtonActive]}
            onPress={() => setTypeFilter('photo')}
          >
            <Ionicons
              name="image"
              size={16}
              color={typeFilter === 'photo' ? COLORS.primaryText : COLORS.secondaryText}
            />
            <Text style={[
              styles.typeFilterText,
              typeFilter === 'photo' && styles.typeFilterTextActive
            ]}>
              Photos
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeFilterButton, typeFilter === 'video' && styles.typeFilterButtonActive]}
            onPress={() => setTypeFilter('video')}
          >
            <Ionicons
              name="videocam"
              size={16}
              color={typeFilter === 'video' ? COLORS.primaryText : COLORS.secondaryText}
            />
            <Text style={[
              styles.typeFilterText,
              typeFilter === 'video' && styles.typeFilterTextActive
            ]}>
              Vidéos
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Chargement des documents...</Text>
        </View>
      ) : filteredDocuments.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="folder-open-outline" size={64} color={COLORS.secondaryText} />
          <Text style={styles.emptyText}>Aucun document disponible</Text>
          <Text style={styles.emptySubtext}>
            Essayez de changer les filtres
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.resultsCount}>
            {filteredDocuments.length} document{filteredDocuments.length > 1 ? 's' : ''} trouvé{filteredDocuments.length > 1 ? 's' : ''}
          </Text>

          {filteredDocuments.map((item) => (
            <DocumentCard key={item.id} item={item} />
          ))}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* Modal pour afficher les photos et vidéos */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {/* Header de la modal */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <Ionicons
                  name={selectedDocument?.type_document === 'video' ? 'videocam' : 'image'}
                  size={24}
                  color={COLORS.accent}
                />
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {selectedDocument?.titre}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModal}
              >
                <Ionicons name="close" size={28} color={COLORS.primaryText} />
              </TouchableOpacity>
            </View>

            {/* Contenu de la modal */}
            <View style={styles.modalBody}>
              {selectedDocument?.type_document === 'photo' ? (
                <Image
                  source={{ uri: selectedDocument.url_document }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
              ) : selectedDocument?.type_document === 'video' ? (
                <Video
                  source={{ uri: selectedDocument.url_document }}
                  style={styles.modalVideo}
                  useNativeControls
                  resizeMode={ResizeMode.CONTAIN}
                  isLooping
                />
              ) : null}
            </View>

            {/* Footer avec informations */}
            <View style={styles.modalFooter}>
              {/* Photo et nom du professeur - Cliquable */}
              <TouchableOpacity
                style={styles.modalProfesseurSection}
                onPress={() => navigateToProfile(selectedDocument?.professeur_utilisateur_id)}
                activeOpacity={0.7}
              >
                <Image
                  source={getProfilePhotoSource(selectedDocument?.professeur_photo)}
                  style={styles.modalProfesseurPhoto}
                />
                <View style={styles.modalProfesseurInfo}>
                  <View style={styles.modalProfesseurNameContainer}>
                    <Text style={styles.modalProfesseurName}>
                      {selectedDocument?.professeur_nom}
                    </Text>
                    {selectedDocument?.professeur_badge_verified && (
                      <Image
                        source={VerifiedBadgeImage}
                        style={styles.modalVerifiedBadge}
                      />
                    )}
                  </View>
                  <Text style={styles.modalProfesseurLabel}>Professeur · Voir le profil</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.accent} />
              </TouchableOpacity>

              {/* Description */}
              <Text style={styles.modalDescription} numberOfLines={3}>
                {selectedDocument?.description}
              </Text>

              {/* Métadonnées */}
              <View style={styles.modalMeta}>
                <View style={styles.modalMetaItem}>
                  <Ionicons name="school" size={14} color={COLORS.accent} />
                  <Text style={styles.modalMetaText}>{selectedDocument?.classe}</Text>
                </View>
                <View style={styles.modalMetaItem}>
                  <Ionicons name="book" size={14} color={COLORS.accent} />
                  <Text style={styles.modalMetaText}>{selectedDocument?.matiere}</Text>
                </View>
                <View style={styles.modalMetaItem}>
                  <Ionicons name="globe" size={14} color={COLORS.accent} />
                  <Text style={styles.modalMetaText}>{selectedDocument?.pays}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryBackground,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.secondaryText,
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    alignItems: 'center',
    marginTop: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 16,
    color: COLORS.secondaryText,
    marginTop: 8,
    textAlign: 'center',
  },
  filtersContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  filterItem: {
    flex: 1,
  },
  filterLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 8,
    fontWeight: '600',
  },
  pickerContainer: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    overflow: 'hidden',
  },
  picker: {
    color: COLORS.primaryText,
  },
  typeFilters: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  typeFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.secondaryBackground,
    gap: 4,
  },
  typeFilterButtonActive: {
    backgroundColor: COLORS.accent,
  },
  typeFilterText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  typeFilterTextActive: {
    color: COLORS.primaryText,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultsCount: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 16,
  },
  documentCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  documentIcon: {
    width: 60,
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  documentInfo: {
    flex: 1,
  },
  documentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  documentDescription: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginBottom: 8,
    lineHeight: 18,
  },
  documentMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.accent,
    marginLeft: 4,
  },
  documentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  professeurInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  professeurName: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginLeft: 4,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 18,
    color: COLORS.primaryText,
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginTop: 8,
    textAlign: 'center',
  },
  // Styles pour la modal
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: SCREEN_WIDTH * 0.95,
    maxHeight: SCREEN_HEIGHT * 0.9,
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.tertiaryBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.accent + '30',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    flex: 1,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent + '30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    width: '100%',
    height: SCREEN_HEIGHT * 0.6,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalVideo: {
    width: '100%',
    height: '100%',
  },
  modalFooter: {
    padding: 16,
    backgroundColor: COLORS.tertiaryBackground,
    borderTopWidth: 1,
    borderTopColor: COLORS.accent + '30',
  },
  modalProfesseurSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.accent + '20',
  },
  modalProfesseurPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  modalProfesseurInfo: {
    flex: 1,
  },
  modalProfesseurNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalProfesseurName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  modalVerifiedBadge: {
    width: 18,
    height: 18,
    marginLeft: 6,
    resizeMode: 'contain',
  },
  modalProfesseurLabel: {
    fontSize: 12,
    color: COLORS.accent,
    fontWeight: '600',
  },
  modalDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 12,
    lineHeight: 20,
  },
  modalMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalMetaText: {
    fontSize: 12,
    color: COLORS.accent,
    fontWeight: '600',
  },
});

export default EcranDocumentsEducatifs;
