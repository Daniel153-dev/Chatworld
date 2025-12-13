import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import * as DocumentPicker from 'expo-document-picker';
import apiClient from '../src/apiClient';
import { CLASSES_SANS_TOUTES, PAYS_SANS_TOUS, MATIERES_SANS_TOUTES } from './constants/educationConstants';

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

const CLASSES = CLASSES_SANS_TOUTES;
const PAYS = PAYS_SANS_TOUS;
const MATIERES = MATIERES_SANS_TOUTES;

interface Question {
  question: string;
  choix: string[];
  reponse_correcte: number;
  points: number;
}

const EcranPublierContenuEducatif: React.FC = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<'quiz' | 'document'>('quiz');
  const [submitting, setSubmitting] = useState(false);

  // Quiz state
  const [quizTitre, setQuizTitre] = useState('');
  const [quizDescription, setQuizDescription] = useState('');
  const [quizClasse, setQuizClasse] = useState('6eme');
  const [quizPays, setQuizPays] = useState('France');
  const [quizMatiere, setQuizMatiere] = useState('Mathématiques');
  const [dureeMinutes, setDureeMinutes] = useState('10');
  const [pointsParQuestion, setPointsParQuestion] = useState('1');
  const [questions, setQuestions] = useState<Question[]>([
    {
      question: '',
      choix: ['', '', '', ''],
      reponse_correcte: 0,
      points: 1
    }
  ]);

  // Document state
  const [docTitre, setDocTitre] = useState('');
  const [docDescription, setDocDescription] = useState('');
  const [docType, setDocType] = useState<'pdf' | 'photo' | 'video'>('pdf');
  const [docClasse, setDocClasse] = useState('6eme');
  const [docPays, setDocPays] = useState('France');
  const [docMatiere, setDocMatiere] = useState('Mathématiques');
  const [documentFile, setDocumentFile] = useState<any>(null);

  const ajouterQuestion = () => {
    setQuestions([
      ...questions,
      {
        question: '',
        choix: ['', '', '', ''],
        reponse_correcte: 0,
        points: parseInt(pointsParQuestion) || 1
      }
    ]);
  };

  const supprimerQuestion = (index: number) => {
    if (questions.length > 1) {
      const newQuestions = questions.filter((_, i) => i !== index);
      setQuestions(newQuestions);
    }
  };

  const updateQuestion = (index: number, field: keyof Question, value: any) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    setQuestions(newQuestions);
  };

  const updateChoix = (questionIndex: number, choixIndex: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[questionIndex].choix[choixIndex] = value;
    setQuestions(newQuestions);
  };

  const publierQuiz = async () => {
    // Validation
    if (!quizTitre.trim() || !quizDescription.trim()) {
      Alert.alert('Erreur', 'Le titre et la description sont requis');
      return;
    }

    // Valider les questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim()) {
        Alert.alert('Erreur', `La question ${i + 1} est vide`);
        return;
      }
      for (let j = 0; j < q.choix.length; j++) {
        if (!q.choix[j].trim()) {
          Alert.alert('Erreur', `Le choix ${j + 1} de la question ${i + 1} est vide`);
          return;
        }
      }
    }

    try {
      setSubmitting(true);

      const response = await apiClient.post('/education/quiz/creer', {
        titre: quizTitre,
        description: quizDescription,
        classe: quizClasse,
        pays: quizPays,
        matiere: quizMatiere,
        duree_minutes: parseInt(dureeMinutes) || 10,
        points_par_question: parseInt(pointsParQuestion) || 1,
        questions: questions
      });

      if (response.data?.success) {
        Alert.alert(
          'Succès',
          'Quiz publié avec succès !',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error: any) {
      console.error('Erreur publication quiz:', error);
      Alert.alert(
        'Erreur',
        error.response?.data?.message || 'Impossible de publier le quiz'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: docType === 'pdf' ? 'application/pdf' : docType === 'video' ? 'video/*' : 'image/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setDocumentFile(result.assets[0]);
      }
    } catch (error) {
      console.error('Erreur sélection document:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner le fichier');
    }
  };

  const publierDocument = async () => {
    // Validation
    if (!docTitre.trim() || !docDescription.trim()) {
      Alert.alert('Erreur', 'Le titre et la description sont requis');
      return;
    }

    if (!documentFile) {
      Alert.alert('Erreur', 'Veuillez sélectionner un fichier');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append('titre', docTitre);
      formData.append('description', docDescription);
      formData.append('type_document', docType);
      formData.append('classe', docClasse);
      formData.append('pays', docPays);
      formData.append('matiere', docMatiere);
      formData.append('document', {
        uri: documentFile.uri,
        type: documentFile.mimeType,
        name: documentFile.name,
      } as any);

      const response = await apiClient.post('/education/documents/publier', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data?.success) {
        Alert.alert(
          'Succès',
          'Document publié avec succès !',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error: any) {
      console.error('Erreur publication document:', error);
      Alert.alert(
        'Erreur',
        error.response?.data?.message || 'Impossible de publier le document'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          <Ionicons name="create" size={48} color={COLORS.accent} />
          <Text style={styles.headerTitle}>Publier du Contenu</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'quiz' && styles.tabActive]}
            onPress={() => setActiveTab('quiz')}
          >
            <Ionicons
              name="help-circle"
              size={20}
              color={activeTab === 'quiz' ? COLORS.primaryText : COLORS.secondaryText}
            />
            <Text style={[
              styles.tabText,
              activeTab === 'quiz' && styles.tabTextActive
            ]}>
              Créer Quiz
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'document' && styles.tabActive]}
            onPress={() => setActiveTab('document')}
          >
            <Ionicons
              name="document-text"
              size={20}
              color={activeTab === 'document' ? COLORS.primaryText : COLORS.secondaryText}
            />
            <Text style={[
              styles.tabText,
              activeTab === 'document' && styles.tabTextActive
            ]}>
              Publier Document
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {activeTab === 'quiz' ? (
        // TAB CRÉER QUIZ
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informations du quiz</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Titre *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Quiz de Mathématiques 6ème"
                placeholderTextColor={COLORS.secondaryText}
                value={quizTitre}
                onChangeText={setQuizTitre}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Décrivez le contenu du quiz..."
                placeholderTextColor={COLORS.secondaryText}
                value={quizDescription}
                onChangeText={setQuizDescription}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Classe *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={quizClasse}
                    onValueChange={setQuizClasse}
                    style={styles.picker}
                  >
                    {CLASSES.map(c => (
                      <Picker.Item key={c} label={c} value={c} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Pays *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={quizPays}
                    onValueChange={setQuizPays}
                    style={styles.picker}
                  >
                    {PAYS.map(p => (
                      <Picker.Item key={p} label={p} value={p} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Matière *</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={quizMatiere}
                  onValueChange={setQuizMatiere}
                  style={styles.picker}
                >
                  {MATIERES.map(m => (
                    <Picker.Item key={m} label={m} value={m} />
                  ))}
                </Picker>
              </View>
            </View>

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Durée (minutes)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10"
                  placeholderTextColor={COLORS.secondaryText}
                  value={dureeMinutes}
                  onChangeText={setDureeMinutes}
                  keyboardType="number-pad"
                />
              </View>

              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Points/question</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  placeholderTextColor={COLORS.secondaryText}
                  value={pointsParQuestion}
                  onChangeText={setPointsParQuestion}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </View>

          {/* Questions */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Questions ({questions.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={ajouterQuestion}
              >
                <Ionicons name="add-circle" size={24} color={COLORS.success} />
                <Text style={styles.addButtonText}>Ajouter</Text>
              </TouchableOpacity>
            </View>

            {questions.map((q, qIndex) => (
              <View key={qIndex} style={styles.questionCard}>
                <View style={styles.questionHeader}>
                  <Text style={styles.questionNumber}>Question {qIndex + 1}</Text>
                  {questions.length > 1 && (
                    <TouchableOpacity onPress={() => supprimerQuestion(qIndex)}>
                      <Ionicons name="trash" size={20} color={COLORS.danger} />
                    </TouchableOpacity>
                  )}
                </View>

                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Entrez la question..."
                  placeholderTextColor={COLORS.secondaryText}
                  value={q.question}
                  onChangeText={(text) => updateQuestion(qIndex, 'question', text)}
                  multiline
                />

                <Text style={styles.choixLabel}>Choix de réponses:</Text>
                {q.choix.map((choix, cIndex) => (
                  <View key={cIndex} style={styles.choixRow}>
                    <TouchableOpacity
                      style={[
                        styles.radioButton,
                        q.reponse_correcte === cIndex && styles.radioButtonSelected
                      ]}
                      onPress={() => updateQuestion(qIndex, 'reponse_correcte', cIndex)}
                    >
                      {q.reponse_correcte === cIndex && (
                        <View style={styles.radioButtonInner} />
                      )}
                    </TouchableOpacity>
                    <TextInput
                      style={[styles.input, styles.choixInput]}
                      placeholder={`Choix ${cIndex + 1}`}
                      placeholderTextColor={COLORS.secondaryText}
                      value={choix}
                      onChangeText={(text) => updateChoix(qIndex, cIndex, text)}
                    />
                  </View>
                ))}
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={publierQuiz}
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
                  <Text style={styles.submitButtonText}>Publier le Quiz</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      ) : (
        // TAB PUBLIER DOCUMENT
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informations du document</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Titre *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Cours de Mathématiques Chapitre 1"
                placeholderTextColor={COLORS.secondaryText}
                value={docTitre}
                onChangeText={setDocTitre}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Décrivez le document..."
                placeholderTextColor={COLORS.secondaryText}
                value={docDescription}
                onChangeText={setDocDescription}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Type de document *</Text>
              <View style={styles.typeButtons}>
                <TouchableOpacity
                  style={[styles.typeButton, docType === 'pdf' && styles.typeButtonActive]}
                  onPress={() => setDocType('pdf')}
                >
                  <Ionicons
                    name="document"
                    size={20}
                    color={docType === 'pdf' ? COLORS.primaryText : COLORS.secondaryText}
                  />
                  <Text style={[
                    styles.typeButtonText,
                    docType === 'pdf' && styles.typeButtonTextActive
                  ]}>
                    PDF
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeButton, docType === 'photo' && styles.typeButtonActive]}
                  onPress={() => setDocType('photo')}
                >
                  <Ionicons
                    name="image"
                    size={20}
                    color={docType === 'photo' ? COLORS.primaryText : COLORS.secondaryText}
                  />
                  <Text style={[
                    styles.typeButtonText,
                    docType === 'photo' && styles.typeButtonTextActive
                  ]}>
                    Photo
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeButton, docType === 'video' && styles.typeButtonActive]}
                  onPress={() => setDocType('video')}
                >
                  <Ionicons
                    name="videocam"
                    size={20}
                    color={docType === 'video' ? COLORS.primaryText : COLORS.secondaryText}
                  />
                  <Text style={[
                    styles.typeButtonText,
                    docType === 'video' && styles.typeButtonTextActive
                  ]}>
                    Vidéo
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Fichier *</Text>
              <TouchableOpacity style={styles.uploadButton} onPress={pickDocument}>
                <View style={styles.uploadButtonContent}>
                  <Ionicons
                    name={documentFile ? 'checkmark-circle' : 'cloud-upload'}
                    size={24}
                    color={documentFile ? COLORS.success : COLORS.accent}
                  />
                  <Text style={styles.uploadButtonText}>
                    {documentFile ? documentFile.name : 'Sélectionner un fichier'}
                  </Text>
                </View>
                <Ionicons name="attach" size={20} color={COLORS.secondaryText} />
              </TouchableOpacity>
            </View>

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Classe *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={docClasse}
                    onValueChange={setDocClasse}
                    style={styles.picker}
                  >
                    {CLASSES.map(c => (
                      <Picker.Item key={c} label={c} value={c} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Pays *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={docPays}
                    onValueChange={setDocPays}
                    style={styles.picker}
                  >
                    {PAYS.map(p => (
                      <Picker.Item key={p} label={p} value={p} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Matière *</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={docMatiere}
                  onValueChange={setDocMatiere}
                  style={styles.picker}
                >
                  {MATIERES.map(m => (
                    <Picker.Item key={m} label={m} value={m} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={publierDocument}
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
                  <Text style={styles.submitButtonText}>Publier le Document</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryBackground,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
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
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 20,
    backgroundColor: COLORS.primaryBackground + '80',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: COLORS.accent,
  },
  tabText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginLeft: 8,
    fontWeight: '600',
  },
  tabTextActive: {
    color: COLORS.primaryText,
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
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    color: COLORS.success,
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    flex: 1,
    marginRight: 8,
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
  questionCard: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  questionNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  choixLabel: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginTop: 12,
    marginBottom: 8,
  },
  choixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: COLORS.success,
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
  },
  choixInput: {
    flex: 1,
  },
  typeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  typeButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  typeButtonText: {
    color: COLORS.secondaryText,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  typeButtonTextActive: {
    color: COLORS.primaryText,
  },
  uploadButton: {
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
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
    color: COLORS.primaryText,
    marginLeft: 12,
    fontSize: 14,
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
});

export default EcranPublierContenuEducatif;
