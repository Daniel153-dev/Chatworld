import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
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

const EcranFaireQuiz: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { quizId } = route.params as { quizId: string };

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quiz, setQuiz] = useState<any>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [reponses, setReponses] = useState<{ [key: string]: number }>({});
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes en secondes
  const [finished, setFinished] = useState(false);
  const [resultat, setResultat] = useState<any>(null);
  const [estProfesseur, setEstProfesseur] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    chargerQuiz();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (quiz && !finished) {
      startTimeRef.current = Date.now();
      const duration = (quiz.duree_minutes || 10) * 60;
      setTimeLeft(duration);

      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            soumettreAutomatiquement();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [quiz, finished]);

  const chargerQuiz = async () => {
    try {
      setLoading(true);

      // Vérifier d'abord si l'utilisateur est un professeur
      const professeurResponse = await apiClient.get('/education/professeur/est-professeur');
      if (professeurResponse.data?.estProfesseur) {
        setEstProfesseur(true);
        setLoading(false);
        Alert.alert(
          'Accès refusé',
          'Les professeurs ne peuvent pas participer aux quiz. Les quiz sont réservés aux élèves et étudiants pour évaluer leurs connaissances.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        return;
      }

      const response = await apiClient.get(`/education/quiz/${quizId}`);
      if (response.data?.quiz) {
        setQuiz(response.data.quiz);
      }
    } catch (error) {
      console.error('Erreur chargement quiz:', error);
      Alert.alert('Erreur', 'Impossible de charger le quiz', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const soumettreReponses = async () => {
    // Vérifier que toutes les questions ont une réponse
    const unanswered = quiz.questions.filter((q: any) => reponses[q.id] === undefined);
    if (unanswered.length > 0) {
      Alert.alert(
        'Questions non répondues',
        `Il reste ${unanswered.length} question(s) sans réponse. Voulez-vous soumettre quand même ?`,
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Soumettre', onPress: () => envoyerReponses() }
        ]
      );
    } else {
      envoyerReponses();
    }
  };

  const soumettreAutomatiquement = async () => {
    Alert.alert('Temps écoulé', 'Le temps est écoulé. Vos réponses vont être soumises automatiquement.');
    await envoyerReponses();
  };

  const envoyerReponses = async () => {
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      setSubmitting(true);
      const tempsPrisSecondes = Math.floor((Date.now() - startTimeRef.current) / 1000);

      const response = await apiClient.post(`/education/quiz/${quizId}/soumettre`, {
        reponses,
        temps_pris_secondes: tempsPrisSecondes
      });

      if (response.data?.success) {
        setResultat(response.data.resultat);
        setFinished(true);
      }
    } catch (error: any) {
      console.error('Erreur soumission quiz:', error);
      Alert.alert(
        'Erreur',
        error.response?.data?.message || 'Impossible de soumettre les réponses'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const currentQuestion = quiz?.questions[currentQuestionIndex];

  const selectReponse = (choixIndex: number) => {
    if (!finished) {
      setReponses({
        ...reponses,
        [currentQuestion.id]: choixIndex
      });
    }
  };

  const questionSuivante = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const questionPrecedente = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Chargement du quiz...</Text>
      </View>
    );
  }

  if (estProfesseur) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Ionicons name="school" size={64} color={COLORS.danger} />
        <Text style={styles.errorText}>Accès refusé</Text>
        <Text style={styles.errorSubtext}>
          Les professeurs ne peuvent pas participer aux quiz.
        </Text>
        <Text style={styles.errorSubtext}>
          Les quiz sont réservés aux élèves et étudiants.
        </Text>
        <TouchableOpacity
          style={styles.buttonPrimary}
          onPress={() => navigation.goBack()}
        >
          <LinearGradient
            colors={[COLORS.accent, COLORS.danger]}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>Retour</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  if (!quiz) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Quiz introuvable</Text>
      </View>
    );
  }

  if (finished && resultat) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={[COLORS.secondaryBackground, COLORS.tertiaryBackground]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
            <Text style={styles.headerTitle}>Quiz Terminé!</Text>
          </View>
        </LinearGradient>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.resultatCard}>
            <Text style={styles.resultatTitle}>Votre Score</Text>
            <Text style={styles.resultatScore}>
              {resultat.score} / {resultat.score_max}
            </Text>
            <Text style={styles.resultatPourcentage}>
              {resultat.pourcentage}%
            </Text>

            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${resultat.pourcentage}%`,
                    backgroundColor:
                      resultat.pourcentage >= 75
                        ? COLORS.success
                        : resultat.pourcentage >= 50
                        ? COLORS.warning
                        : COLORS.danger
                  }
                ]}
              />
            </View>

            <View style={styles.resultatStats}>
              <View style={styles.resultatStatItem}>
                <Ionicons name="time" size={24} color={COLORS.accent} />
                <Text style={styles.resultatStatLabel}>Temps</Text>
                <Text style={styles.resultatStatValue}>
                  {Math.floor(resultat.temps_pris_secondes / 60)}:{(resultat.temps_pris_secondes % 60).toString().padStart(2, '0')}
                </Text>
              </View>

              <View style={styles.resultatStatItem}>
                <Ionicons name="star" size={24} color={COLORS.warning} />
                <Text style={styles.resultatStatLabel}>Points gagnés</Text>
                <Text style={styles.resultatStatValue}>{resultat.score}</Text>
              </View>
            </View>

            {resultat.pourcentage >= 75 && (
              <View style={styles.messageBox}>
                <Ionicons name="trophy" size={24} color={COLORS.success} />
                <Text style={styles.messageText}>
                  Excellent travail! Vous avez une très bonne maîtrise du sujet.
                </Text>
              </View>
            )}

            {resultat.pourcentage >= 50 && resultat.pourcentage < 75 && (
              <View style={styles.messageBox}>
                <Ionicons name="thumbs-up" size={24} color={COLORS.warning} />
                <Text style={styles.messageText}>
                  Bien joué! Continuez à vous entraîner pour améliorer votre score.
                </Text>
              </View>
            )}

            {resultat.pourcentage < 50 && (
              <View style={styles.messageBox}>
                <Ionicons name="book" size={24} color={COLORS.accent} />
                <Text style={styles.messageText}>
                  Continuez vos efforts! Révisez le cours et réessayez d'autres quiz.
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.buttonPrimary}
            onPress={() => navigation.goBack()}
          >
            <LinearGradient
              colors={[COLORS.accent, COLORS.success]}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>Terminer</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.secondaryBackground, COLORS.tertiaryBackground]}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              Alert.alert(
                'Quitter le quiz',
                'Êtes-vous sûr de vouloir quitter? Votre progression sera perdue.',
                [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Quitter', onPress: () => navigation.goBack(), style: 'destructive' }
                ]
              );
            }}
          >
            <Ionicons name="close" size={24} color={COLORS.primaryText} />
          </TouchableOpacity>

          <View style={styles.timerContainer}>
            <Ionicons name="time" size={20} color={timeLeft < 60 ? COLORS.danger : COLORS.warning} />
            <Text style={[
              styles.timerText,
              timeLeft < 60 && styles.timerWarning
            ]}>
              {minutes}:{seconds < 10 ? '0' : ''}{seconds}
            </Text>
          </View>
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>
            Question {currentQuestionIndex + 1} / {quiz.questions.length}
          </Text>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBar,
                { width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }
              ]}
            />
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.questionCard}>
          <Text style={styles.questionText}>{currentQuestion.question}</Text>

          <View style={styles.choixContainer}>
            {(Array.isArray(currentQuestion.choix) ? currentQuestion.choix : JSON.parse(currentQuestion.choix)).map((choix: string, index: number) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.choixButton,
                  reponses[currentQuestion.id] === index && styles.choixButtonSelected
                ]}
                onPress={() => selectReponse(index)}
              >
                <View style={[
                  styles.choixRadio,
                  reponses[currentQuestion.id] === index && styles.choixRadioSelected
                ]}>
                  {reponses[currentQuestion.id] === index && (
                    <View style={styles.choixRadioInner} />
                  )}
                </View>
                <Text style={[
                  styles.choixText,
                  reponses[currentQuestion.id] === index && styles.choixTextSelected
                ]}>
                  {choix}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.navigationButtons}>
          <TouchableOpacity
            style={[
              styles.navButton,
              currentQuestionIndex === 0 && styles.navButtonDisabled
            ]}
            onPress={questionPrecedente}
            disabled={currentQuestionIndex === 0}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.primaryText} />
            <Text style={styles.navButtonText}>Précédent</Text>
          </TouchableOpacity>

          {currentQuestionIndex < quiz.questions.length - 1 ? (
            <TouchableOpacity
              style={styles.navButton}
              onPress={questionSuivante}
            >
              <Text style={styles.navButtonText}>Suivant</Text>
              <Ionicons name="arrow-forward" size={20} color={COLORS.primaryText} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.navButton, styles.submitNavButton]}
              onPress={soumettreReponses}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.primaryText} />
              ) : (
                <>
                  <Text style={styles.navButtonText}>Soumettre</Text>
                  <Ionicons name="checkmark" size={20} color={COLORS.primaryText} />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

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
  errorText: {
    color: COLORS.danger,
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
  },
  errorSubtext: {
    color: COLORS.secondaryText,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tertiaryBackground,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  timerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.warning,
    marginLeft: 8,
  },
  timerWarning: {
    color: COLORS.danger,
  },
  progressHeader: {
    marginTop: 12,
  },
  progressText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 4,
  },
  content: {
    flex: 1,
  },
  questionCard: {
    backgroundColor: COLORS.secondaryBackground,
    margin: 20,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  questionText: {
    fontSize: 18,
    color: COLORS.primaryText,
    lineHeight: 26,
    marginBottom: 24,
    fontWeight: '600',
  },
  choixContainer: {
    gap: 12,
  },
  choixButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tertiaryBackground,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  choixButtonSelected: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + '20',
  },
  choixRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  choixRadioSelected: {
    borderColor: COLORS.accent,
  },
  choixRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.accent,
  },
  choixText: {
    fontSize: 16,
    color: COLORS.primaryText,
    flex: 1,
  },
  choixTextSelected: {
    fontWeight: '600',
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 12,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  submitNavButton: {
    backgroundColor: COLORS.success,
  },
  navButtonText: {
    color: COLORS.primaryText,
    fontSize: 16,
    fontWeight: '600',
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
  resultatCard: {
    backgroundColor: COLORS.secondaryBackground,
    margin: 20,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    alignItems: 'center',
  },
  resultatTitle: {
    fontSize: 18,
    color: COLORS.secondaryText,
    marginBottom: 12,
  },
  resultatScore: {
    fontSize: 48,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  resultatPourcentage: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.accent,
    marginBottom: 24,
  },
  resultatStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  resultatStatItem: {
    alignItems: 'center',
  },
  resultatStatLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 8,
  },
  resultatStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginTop: 4,
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tertiaryBackground,
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    width: '100%',
  },
  messageText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.primaryText,
    marginLeft: 12,
    lineHeight: 20,
  },
  buttonPrimary: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    padding: 18,
    alignItems: 'center',
  },
  buttonText: {
    color: COLORS.primaryText,
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default EcranFaireQuiz;
