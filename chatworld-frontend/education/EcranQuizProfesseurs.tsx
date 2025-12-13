import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import apiClient from '../src/apiClient';
import { CLASSES, PAYS } from './constants/educationConstants';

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

const EcranQuizProfesseurs: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<any[]>([]);
  const [classeFilter, setClasseFilter] = useState('Toutes');
  const [paysFilter, setPaysFilter] = useState('Tous');

  useEffect(() => {
    chargerQuiz();
  }, [classeFilter, paysFilter]);

  const chargerQuiz = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (classeFilter !== 'Toutes') params.classe = classeFilter;
      if (paysFilter !== 'Tous') params.pays = paysFilter;

      const response = await apiClient.get('/education/quiz/liste', { params });
      if (response.data?.quiz) {
        setQuiz(response.data.quiz);
      }
    } catch (error) {
      console.error('Erreur chargement quiz:', error);
    } finally {
      setLoading(false);
    }
  };

  const QuizCard = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.quizCard}
      onPress={() => navigation.navigate('EcranFaireQuiz' as never, { quizId: item.id } as never)}
    >
      <LinearGradient
        colors={[COLORS.secondaryBackground, COLORS.tertiaryBackground]}
        style={styles.quizCardGradient}
      >
        <View style={styles.quizCardHeader}>
          <View style={styles.quizCardInfo}>
            <Text style={styles.quizTitle}>{item.titre}</Text>
            <Text style={styles.quizDescription} numberOfLines={2}>
              {item.description}
            </Text>
          </View>
          <View style={styles.quizIcon}>
            <Ionicons name="help-circle" size={36} color={COLORS.warning} />
          </View>
        </View>

        <View style={styles.quizMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="school" size={16} color={COLORS.accent} />
            <Text style={styles.metaText}>{item.classe}</Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="globe" size={16} color={COLORS.accent} />
            <Text style={styles.metaText}>{item.pays}</Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="book" size={16} color={COLORS.accent} />
            <Text style={styles.metaText}>{item.matiere}</Text>
          </View>
        </View>

        <View style={styles.quizStats}>
          <View style={styles.statItem}>
            <Ionicons name="time" size={16} color={COLORS.secondaryText} />
            <Text style={styles.statText}>{item.duree_minutes} min</Text>
          </View>

          <View style={styles.statItem}>
            <Ionicons name="help-circle-outline" size={16} color={COLORS.secondaryText} />
            <Text style={styles.statText}>{item.nombre_questions} questions</Text>
          </View>

          <View style={styles.statItem}>
            <Ionicons name="star" size={16} color={COLORS.secondaryText} />
            <Text style={styles.statText}>{item.points_par_question} pts</Text>
          </View>
        </View>

        <View style={styles.quizFooter}>
          <View style={styles.professeurInfo}>
            {item.professeur_photo ? (
              <Image
                source={{ uri: item.professeur_photo }}
                style={styles.professeurAvatar}
              />
            ) : (
              <View style={[styles.professeurAvatar, styles.professeurAvatarPlaceholder]}>
                <Ionicons name="person" size={16} color={COLORS.secondaryText} />
              </View>
            )}
            <Text style={styles.professeurName}>{item.professeur_nom}</Text>
          </View>

          <View style={styles.startButton} pointerEvents="none">
            <Text style={styles.startButtonText}>Commencer</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.primaryText} />
          </View>
        </View>
      </LinearGradient>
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
          <Ionicons name="help-circle" size={48} color={COLORS.warning} />
          <Text style={styles.headerTitle}>Quiz Disponibles</Text>
          <Text style={styles.headerSubtitle}>
            Testez vos connaissances et gagnez des points
          </Text>
        </View>
      </LinearGradient>

      {/* Filtres */}
      <View style={styles.filtersContainer}>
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

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Chargement des quiz...</Text>
        </View>
      ) : quiz.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="document-text-outline" size={64} color={COLORS.secondaryText} />
          <Text style={styles.emptyText}>Aucun quiz disponible</Text>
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
            {quiz.length} quiz trouvé{quiz.length > 1 ? 's' : ''}
          </Text>

          {quiz.map((item) => (
            <QuizCard key={item.id} item={item} />
          ))}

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
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultsCount: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 16,
  },
  quizCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  quizCardGradient: {
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    borderRadius: 16,
  },
  quizCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  quizCardInfo: {
    flex: 1,
    marginRight: 12,
  },
  quizTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  quizDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
  },
  quizIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quizMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.accent,
    marginLeft: 4,
    fontWeight: '600',
  },
  quizStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginLeft: 4,
  },
  quizFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  professeurInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  professeurAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  professeurAvatarPlaceholder: {
    backgroundColor: COLORS.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  professeurName: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  startButtonText: {
    color: COLORS.primaryText,
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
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
});

export default EcranQuizProfesseurs;
