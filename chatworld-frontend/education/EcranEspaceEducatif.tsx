import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import apiClient from '../src/apiClient';

const { width } = Dimensions.get('window');

// Couleurs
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

const EcranEspaceEducatif: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [estProfesseur, setEstProfesseur] = useState(false);
  const [demandeProfesseur, setDemandeProfesseur] = useState<any>(null);

  useEffect(() => {
    verifierStatutProfesseur();
  }, []);

  const verifierStatutProfesseur = async () => {
    try {
      setLoading(true);

      // Vérifier si déjà professeur
      const profResp = await apiClient.get('/education/professeur/est-professeur');
      if (profResp.data?.estProfesseur) {
        setEstProfesseur(true);
      }

      // Vérifier s'il y a une demande en cours
      const demandeResp = await apiClient.get('/education/professeur/demande/statut');
      if (demandeResp.data?.demande) {
        setDemandeProfesseur(demandeResp.data.demande);
      }

    } catch (error) {
      console.error('Erreur vérification professeur:', error);
    } finally {
      setLoading(false);
    }
  };

  const MenuCard = ({ icon, title, description, color, onPress, badge }: any) => (
    <TouchableOpacity style={styles.menuCard} onPress={onPress}>
      <LinearGradient
        colors={[color + '40', color + '10']}
        style={styles.menuCardGradient}
      >
        <View style={styles.menuCardIcon}>
          <Ionicons name={icon} size={36} color={color} />
          {badge && (
            <View style={[styles.badge, { backgroundColor: color }]}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.menuCardTitle}>{title}</Text>
        <Text style={styles.menuCardDescription}>{description}</Text>
        <Ionicons name="chevron-forward" size={20} color={COLORS.accent} style={styles.menuCardArrow} />
      </LinearGradient>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[COLORS.secondaryBackground, COLORS.tertiaryBackground]}
        style={styles.header}
      >
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={verifierStatutProfesseur}
          >
            <Ionicons name="refresh" size={24} color={COLORS.primaryText} />
          </TouchableOpacity>
        </View>

        <View style={styles.headerContent}>
          <Ionicons name="school" size={48} color={COLORS.warning} />
          <Text style={styles.headerTitle}>Espace Éducatif</Text>
          <Text style={styles.headerSubtitle}>Apprendre et partager des connaissances</Text>
        </View>

        {/* Statut professeur */}
        {estProfesseur && (
          <View style={styles.professeurBadge}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            <Text style={styles.professeurBadgeText}>Professeur Vérifié</Text>
          </View>
        )}

        {demandeProfesseur && demandeProfesseur.statut === 'en_attente' && (
          <View style={[styles.professeurBadge, { backgroundColor: COLORS.warning + '30' }]}>
            <Ionicons name="time" size={16} color={COLORS.warning} />
            <Text style={[styles.professeurBadgeText, { color: COLORS.warning }]}>
              Demande en attente
            </Text>
          </View>
        )}
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Section Professeur */}
        {!estProfesseur && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Devenir Professeur</Text>
            <MenuCard
              icon="school"
              title="Demande de Vérification"
              description="Devenez professeur vérifié et publiez du contenu éducatif"
              color={COLORS.success}
              onPress={() => navigation.navigate('EcranDemandeVerificationProfesseur' as never)}
            />
          </View>
        )}

        {/* Section Publier (uniquement pour professeurs) */}
        {estProfesseur && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Publier du Contenu</Text>
            <MenuCard
              icon="create"
              title="Publier un Quiz/Document"
              description="Créez des quiz interactifs ou partagez des documents"
              color={COLORS.accent}
              onPress={() => navigation.navigate('EcranPublierContenuEducatif' as never)}
            />
          </View>
        )}

        {/* Section Quiz */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Faire des Quiz</Text>
          <MenuCard
            icon="help-circle"
            title="Quiz par Classe"
            description="Testez vos connaissances et gagnez des points"
            color={COLORS.warning}
            onPress={() => navigation.navigate('EcranQuizProfesseurs' as never)}
          />
        </View>

        {/* Section Documents */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Documents Éducatifs</Text>
          <MenuCard
            icon="document-text"
            title="Photos & PDF"
            description="Consultez les documents partagés par les professeurs"
            color="#00BCD4"
            onPress={() => navigation.navigate('EcranDocumentsEducatifs' as never)}
          />
        </View>

        {/* Section Classement */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Classement</Text>
          <MenuCard
            icon="trophy"
            title="Top 30 des Plus Intelligents"
            description="Classement par classe et pays"
            color={COLORS.danger}
            onPress={() => navigation.navigate('EcranClassementIntelligents' as never)}
          />
        </View>

        {/* Info */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={24} color={COLORS.accent} />
          <Text style={styles.infoText}>
            Répondez aux quiz pour accumuler des points et apparaître dans le classement !
          </Text>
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
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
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
  professeurBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success + '30',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'center',
    marginTop: 16,
  },
  professeurBadgeText: {
    color: COLORS.success,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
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
  menuCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuCardGradient: {
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    borderRadius: 16,
  },
  menuCardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.secondaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: COLORS.primaryText,
    fontSize: 12,
    fontWeight: 'bold',
  },
  menuCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  menuCardDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
  },
  menuCardArrow: {
    position: 'absolute',
    right: 20,
    top: 20,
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
});

export default EcranEspaceEducatif;
