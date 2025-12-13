import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import apiClient from '../src/apiClient';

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

interface DocumentUpload {
  uri: string;
  name: string;
  type: string;
}

const EcranDemandeVerificationProfesseur: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [demande, setDemande] = useState<any>(null);

  // Form state
  const [nomComplet, setNomComplet] = useState('');
  const [photoCarteNationale, setPhotoCarteNationale] = useState<DocumentUpload | null>(null);
  const [photoAvecCarte, setPhotoAvecCarte] = useState<DocumentUpload | null>(null);
  const [captureEcranCompte, setCaptureEcranCompte] = useState<DocumentUpload | null>(null);
  const [documentProfession, setDocumentProfession] = useState<DocumentUpload | null>(null);

  useEffect(() => {
    chargerStatutDemande();
  }, []);

  const chargerStatutDemande = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/education/professeur/demande/statut');
      if (response.data?.demande) {
        setDemande(response.data.demande);
      }
    } catch (error) {
      console.error('Erreur chargement demande:', error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async (setter: (doc: DocumentUpload) => void) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
      });

      if (!result.canceled && result.assets[0]) {
        setter({
          uri: result.assets[0].uri,
          name: `photo_${Date.now()}.jpg`,
          type: 'image/jpeg',
        });
      }
    } catch (error) {
      console.error('Erreur sélection image:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner l\'image');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setDocumentProfession({
          uri: result.assets[0].uri,
          name: result.assets[0].name || `document_${Date.now()}.pdf`,
          type: result.assets[0].mimeType || 'application/pdf',
        });
      }
    } catch (error) {
      console.error('Erreur sélection document:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner le document');
    }
  };

  const soumettreDemandeVerification = async () => {
    // Validation
    if (!nomComplet.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre nom complet');
      return;
    }

    if (!photoCarteNationale || !photoAvecCarte || !captureEcranCompte || !documentProfession) {
      Alert.alert('Erreur', 'Tous les documents sont requis');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append('nom_complet', nomComplet);

      formData.append('photo_carte_nationale', {
        uri: photoCarteNationale.uri,
        type: photoCarteNationale.type,
        name: photoCarteNationale.name,
      } as any);

      formData.append('photo_avec_carte', {
        uri: photoAvecCarte.uri,
        type: photoAvecCarte.type,
        name: photoAvecCarte.name,
      } as any);

      formData.append('capture_ecran_compte', {
        uri: captureEcranCompte.uri,
        type: captureEcranCompte.type,
        name: captureEcranCompte.name,
      } as any);

      formData.append('document_profession', {
        uri: documentProfession.uri,
        type: documentProfession.type,
        name: documentProfession.name,
      } as any);

      const response = await apiClient.post('/education/professeur/demande', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 300000, // 5 minutes pour uploader 4 fichiers vers Wasabi
      });

      if (response.data?.success) {
        Alert.alert(
          'Succès',
          'Votre demande a été envoyée avec succès. Vous recevrez une notification une fois vérifiée.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error: any) {
      console.error('Erreur soumission demande:', error);
      Alert.alert(
        'Erreur',
        error.response?.data?.message || 'Impossible d\'envoyer la demande'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const UploadButton = ({ title, document, onPress, icon }: any) => (
    <TouchableOpacity style={styles.uploadButton} onPress={onPress}>
      <View style={styles.uploadButtonContent}>
        <Ionicons
          name={document ? 'checkmark-circle' : icon}
          size={24}
          color={document ? COLORS.success : COLORS.accent}
        />
        <View style={styles.uploadButtonText}>
          <Text style={styles.uploadButtonTitle}>{title}</Text>
          {document && (
            <Text style={styles.uploadButtonSubtitle} numberOfLines={1}>
              {document.name}
            </Text>
          )}
        </View>
      </View>
      <Ionicons name="cloud-upload" size={20} color={COLORS.secondaryText} />
    </TouchableOpacity>
  );

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case 'accepte':
        return COLORS.success;
      case 'refuse':
        return COLORS.danger;
      default:
        return COLORS.warning;
    }
  };

  const getStatutText = (statut: string) => {
    switch (statut) {
      case 'accepte':
        return 'Acceptée';
      case 'refuse':
        return 'Refusée';
      default:
        return 'En attente';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  // Si une demande existe déjà
  if (demande) {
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
            <Ionicons name="document-text" size={48} color={COLORS.accent} />
            <Text style={styles.headerTitle}>Ma Demande</Text>
          </View>
        </LinearGradient>

        <ScrollView style={styles.content}>
          <View style={styles.demandeCard}>
            <View style={[styles.statutBadge, { backgroundColor: getStatutColor(demande.statut) + '30' }]}>
              <Ionicons
                name={demande.statut === 'accepte' ? 'checkmark-circle' : demande.statut === 'refuse' ? 'close-circle' : 'time'}
                size={20}
                color={getStatutColor(demande.statut)}
              />
              <Text style={[styles.statutText, { color: getStatutColor(demande.statut) }]}>
                {getStatutText(demande.statut)}
              </Text>
            </View>

            <View style={styles.demandeInfo}>
              <Text style={styles.demandeLabel}>Nom complet</Text>
              <Text style={styles.demandeValue}>{demande.nom_complet}</Text>
            </View>

            <View style={styles.demandeInfo}>
              <Text style={styles.demandeLabel}>Date de soumission</Text>
              <Text style={styles.demandeValue}>
                {new Date(demande.created_at).toLocaleDateString('fr-FR')}
              </Text>
            </View>

            {demande.statut === 'en_attente' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={24} color={COLORS.warning} />
                <Text style={styles.infoText}>
                  Votre demande est en cours de vérification. Vous recevrez une notification une fois traitée.
                </Text>
              </View>
            )}

            {demande.statut === 'refuse' && demande.raison_refus && (
              <View style={[styles.infoBox, { borderColor: COLORS.danger + '30' }]}>
                <Ionicons name="alert-circle" size={24} color={COLORS.danger} />
                <Text style={styles.infoText}>
                  <Text style={{ fontWeight: 'bold' }}>Raison du refus: </Text>
                  {demande.raison_refus}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  // Formulaire de nouvelle demande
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
          <Ionicons name="school" size={48} color={COLORS.success} />
          <Text style={styles.headerTitle}>Devenir Professeur</Text>
          <Text style={styles.headerSubtitle}>
            Remplissez le formulaire pour être vérifié
          </Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations personnelles</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Nom complet *</Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez votre nom complet"
              placeholderTextColor={COLORS.secondaryText}
              value={nomComplet}
              onChangeText={setNomComplet}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Documents requis</Text>
          <Text style={styles.sectionSubtitle}>
            Tous les documents doivent être lisibles et en format image (JPG, PNG) ou PDF
          </Text>

          <UploadButton
            title="Photo carte nationale"
            document={photoCarteNationale}
            onPress={() => pickImage(setPhotoCarteNationale)}
            icon="card"
          />

          <UploadButton
            title="Photo avec la carte"
            document={photoAvecCarte}
            onPress={() => pickImage(setPhotoAvecCarte)}
            icon="camera"
          />

          <UploadButton
            title="Capture d'écran compte"
            document={captureEcranCompte}
            onPress={() => pickImage(setCaptureEcranCompte)}
            icon="phone-portrait"
          />

          <UploadButton
            title="Document profession (diplôme/attestation)"
            document={documentProfession}
            onPress={pickDocument}
            icon="document"
          />
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={24} color={COLORS.accent} />
          <Text style={styles.infoText}>
            Votre demande sera examinée par notre équipe. Vous recevrez une notification dans les 48h.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={soumettreDemandeVerification}
          disabled={submitting}
        >
          <LinearGradient
            colors={[COLORS.accent, COLORS.success]}
            style={styles.submitButtonGradient}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.primaryText} />
            ) : (
              <>
                <Ionicons name="send" size={20} color={COLORS.primaryText} />
                <Text style={styles.submitButtonText}>Envoyer la demande</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryBackground,
  },
  centered: {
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
  content: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 16,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: COLORS.primaryText,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    color: COLORS.primaryText,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  uploadButton: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  uploadButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  uploadButtonText: {
    marginLeft: 12,
    flex: 1,
  },
  uploadButtonTitle: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontWeight: '600',
  },
  uploadButtonSubtitle: {
    fontSize: 12,
    color: COLORS.success,
    marginTop: 4,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 24,
    borderWidth: 1,
    borderColor: COLORS.accent + '30',
  },
  infoText: {
    flex: 1,
    color: COLORS.secondaryText,
    marginLeft: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  submitButton: {
    marginHorizontal: 20,
    marginTop: 32,
    borderRadius: 12,
    overflow: 'hidden',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  submitButtonText: {
    color: COLORS.primaryText,
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  demandeCard: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 16,
    padding: 20,
    margin: 20,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  statutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statutText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  demandeInfo: {
    marginBottom: 16,
  },
  demandeLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginBottom: 4,
  },
  demandeValue: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontWeight: '600',
  },
});

export default EcranDemandeVerificationProfesseur;
