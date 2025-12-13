import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ActivityIndicator, 
    TouchableOpacity, Dimensions, Platform, StatusBar, ScrollView,
    Animated, RefreshControl, Alert, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../src/apiClient';

// Import de l'image locale
const StatProduitImage = require('../assets/stat_produit.png');

const { width } = Dimensions.get('window');
const screenWidth = width - 30; // 30 pour les marges (utilisé dans la grille)

// --- COULEURS (comme EcranStatistiques) ---
const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    proBackground: '#5c005c',
    proText: '#e0b3ff',
    verifiedBadge: '#4CAF50',
    influentialBadge: '#ffcc00',
    shadowColor: '#000000',
};

interface StatistiqueResume {
  total_produits: number;
  total_interets: number;
  interets_aujourdhui: number;
  interets_semaine: number;
}

interface StatistiquePeriode {
  date: string;
  total_interets: number;
  utilisateurs_uniques: number;
  produits_avec_interets: number;
}

interface StatsDemographiques {
  par_sexe: Array<{
    sexe: string;
    nombre_interets: number;
    utilisateurs_uniques: number;
  }>;
  par_pays: Array<{
    pays: string;
    nombre_interets: number;
    utilisateurs_uniques: number;
  }>;
}

interface TopProduit {
  id: number;
  nom: string;
  prix: number;
  photo_url: string;
  nombre_interets: number;
  utilisateurs_uniques: number;
  user_nom?: string;
  user_prenom?: string;
  user_photo?: string;
}

interface MeilleursProduits {
  meilleur_jour: TopProduit | null;
  meilleur_semaine: TopProduit | null;
  meilleur_mois: TopProduit | null;
}

const timeframes = ['Jour', 'Semaine', 'Mois'];

const EcranStatistiquesProduits: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [periodeActive, setPeriodeActive] = useState<'day' | 'week' | 'month'>('week');
  const [resume, setResume] = useState<StatistiqueResume | null>(null);
  const [statsGenerales, setStatsGenerales] = useState<StatistiquePeriode[]>([]);
  const [statsDemographiques, setStatsDemographiques] = useState<StatsDemographiques | null>(null);
  const [topProduits, setTopProduits] = useState<TopProduit[]>([]);
  const [meilleursProduits, setMeilleursProduits] = useState<MeilleursProduits | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // Valeur animée pour le zoom
  const animatedScale = new Animated.Value(0.9);

  const chargerStatistiques = async () => {
    try {
      setLoading(true);
      console.log('🏪 Chargement des statistiques produits...');

      // Réinitialiser l'animation pour un nouvel effet à chaque chargement
      animatedScale.setValue(0.9); 

      // Charger avec délais pour éviter surcharge serveur AWS
      const resumeRes = await apiClient.get('/stats/produits/resume');
      await new Promise(resolve => setTimeout(resolve, 300));
      const generalesRes = await apiClient.get(`/stats/produits/interets/${periodeActive}`);
      await new Promise(resolve => setTimeout(resolve, 300));
      const demographiquesRes = await apiClient.get(`/stats/produits/demographiques/${periodeActive}`);
      await new Promise(resolve => setTimeout(resolve, 300));
      const topRes = await apiClient.get(`/stats/produits/top/${periodeActive}`);
      await new Promise(resolve => setTimeout(resolve, 300));
      const meilleursRes = await apiClient.get('/stats/produits/meilleurs');

      console.log('📊 Données reçues:', { 
        resume: resumeRes.data, 
        generales: generalesRes.data?.length,
        demographiques: demographiquesRes.data,
        top: topRes.data?.length 
      });

      setResume(resumeRes.data);
      setStatsGenerales(generalesRes.data);
      setStatsDemographiques(demographiquesRes.data);
      setTopProduits(topRes.data);
      setMeilleursProduits(meilleursRes.data);

      // Animation de zoom
      Animated.spring(animatedScale, {
        toValue: 1,
        useNativeDriver: true,
      }).start();

    } catch (error: any) {
      console.error('❌ Erreur chargement statistiques:', error?.response?.data || error.message);
      Alert.alert(
        'Erreur de connexion', 
        `Impossible de charger les statistiques produits.\n\nDétails: ${error?.response?.status || 'Réseau'} - ${error?.message || 'Vérifiez votre connexion'}`
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    chargerStatistiques();
  }, [periodeActive]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    chargerStatistiques();
  }, [periodeActive]);

  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const getPeriodeLabel = () => {
    switch (periodeActive) {
      case 'day': return 'Aujourd\'hui';
      case 'week': return 'Cette semaine';
      case 'month': return 'Ce mois';
      default: return 'Cette semaine';
    }
  };

  const getSexeIcon = (sexe: string) => {
    switch (sexe?.toLowerCase()) {
      case 'homme': 
      case 'male':
        return 'man';
      case 'femme':
      case 'female':
        return 'woman';
      default:
        return 'person';
    }
  };

  const getSexeColor = (sexe: string) => {
    switch (sexe?.toLowerCase()) {
      case 'homme':
      case 'male':
        return COLORS.accent;
      case 'femme':
      case 'female':
        return COLORS.influentialBadge;
      default:
        return COLORS.verifiedBadge;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Chargement des statistiques produits...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header avec Image Centrée */}
      <View style={styles.header}>
        <Animated.View style={[styles.headerContent, { transform: [{ scale: animatedScale }] }]}>
          
          {/* L'image demandée */}
          <Image
            source={StatProduitImage}
            style={styles.statImage}
            resizeMode="contain" // Assure que l'image est entièrement visible sans débordement
          />
          
          <Text style={styles.headerTitle}>Statistiques Produits</Text>
          <Text style={styles.headerSubtitle}>
            Analysez les performances de vos produits
          </Text>
        </Animated.View>
      </View>

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={[COLORS.accent]}
            tintColor={COLORS.accent}
          />
        }
      >
        {/* Sélecteur de période */}
        <View style={styles.periodSelector}>
          {(['day', 'week', 'month'] as const).map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                periodeActive === period && styles.periodButtonActive
              ]}
              onPress={() => setPeriodeActive(period)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  periodeActive === period && styles.periodButtonTextActive
                ]}
              >
                {period === 'day' ? 'Jour' : period === 'week' ? 'Semaine' : 'Mois'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Résumé global */}
        {resume && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="bar-chart" size={18} color={COLORS.accent} /> Résumé Global
            </Text>
            <View style={styles.resumeGrid}>
              <View style={[styles.resumeCard, { backgroundColor: COLORS.tertiaryBackground }]}>
                <Ionicons name="cube" size={24} color={COLORS.accent} />
                <Text style={styles.resumeNumber}>{formatNumber(resume.total_produits)}</Text>
                <Text style={styles.resumeLabel}>Produits</Text>
              </View>
              <View style={[styles.resumeCard, { backgroundColor: COLORS.tertiaryBackground }]}>
                <Ionicons name="heart" size={24} color={COLORS.danger} />
                <Text style={styles.resumeNumber}>{formatNumber(resume.total_interets)}</Text>
                <Text style={styles.resumeLabel}>Total Intérêts</Text>
              </View>
              <View style={[styles.resumeCard, { backgroundColor: COLORS.tertiaryBackground }]}>
                <Ionicons name="today" size={24} color={COLORS.verifiedBadge} />
                <Text style={styles.resumeNumber}>{formatNumber(resume.interets_aujourdhui)}</Text>
                <Text style={styles.resumeLabel}>Aujourd'hui</Text>
              </View>
              <View style={[styles.resumeCard, { backgroundColor: COLORS.tertiaryBackground }]}>
                <Ionicons name="calendar" size={24} color={COLORS.influentialBadge} />
                <Text style={styles.resumeNumber}>{formatNumber(resume.interets_semaine)}</Text>
                <Text style={styles.resumeLabel}>Cette semaine</Text>
              </View>
            </View>
          </View>
        )}

        {/* Statistiques par sexe */}
        {statsDemographiques && statsDemographiques.par_sexe.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="people" size={18} color={COLORS.accent} /> Intérêts par Sexe ({getPeriodeLabel()})
            </Text>
            <View style={styles.demographiquesList}>
              {statsDemographiques.par_sexe.map((item, index) => (
                <View key={index} style={styles.demographiqueItem}>
                  <View style={[styles.demographiqueIconContainer, { backgroundColor: getSexeColor(item.sexe) + '20' }]}>
                    <Ionicons 
                      name={getSexeIcon(item.sexe) as any} 
                      size={24} 
                      color={getSexeColor(item.sexe)} 
                    />
                  </View>
                  <View style={styles.demographiqueInfo}>
                    <Text style={styles.demographiqueLabel}>
                      {item.sexe || 'Non spécifié'}
                    </Text>
                    <Text style={styles.demographiqueDetails}>
                      {formatNumber(item.nombre_interets)} intérêts • {item.utilisateurs_uniques} utilisateurs
                    </Text>
                  </View>
                  <View style={styles.demographiqueStats}>
                    <Text style={[styles.demographiqueNumber, { color: getSexeColor(item.sexe) }]}>
                      {formatNumber(item.nombre_interets)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Statistiques par pays */}
        {statsDemographiques && statsDemographiques.par_pays.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="earth" size={18} color={COLORS.accent} /> Intérêts par Pays ({getPeriodeLabel()})
            </Text>
            <View style={styles.demographiquesList}>
              {statsDemographiques.par_pays.slice(0, 5).map((item, index) => (
                <View key={index} style={styles.demographiqueItem}>
                  <View style={[styles.demographiqueIconContainer, { backgroundColor: COLORS.danger + '20' }]}>
                    <Ionicons name="location" size={24} color={COLORS.danger} />
                  </View>
                  <View style={styles.demographiqueInfo}>
                    <Text style={styles.demographiqueLabel}>
                      {item.pays || 'Non spécifié'}
                    </Text>
                    <Text style={styles.demographiqueDetails}>
                      {formatNumber(item.nombre_interets)} intérêts • {item.utilisateurs_uniques} utilisateurs
                    </Text>
                  </View>
                  <View style={styles.demographiqueStats}>
                    <Text style={[styles.demographiqueNumber, { color: COLORS.danger }]}>
                      {formatNumber(item.nombre_interets)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Meilleurs produits par période */}
        {meilleursProduits && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="podium" size={18} color={COLORS.accent} /> Meilleurs Produits par Période
            </Text>
            
            <View style={styles.meilleursContainer}>
              {/* Meilleur du jour */}
              <View style={styles.meilleurCard}>
                <View style={styles.meilleurHeader}>
                  <Ionicons name="sunny" size={16} color={COLORS.influentialBadge} />
                  <Text style={styles.meilleurPeriode}>Aujourd'hui</Text>
                </View>
                {meilleursProduits.meilleur_jour ? (
                  <View style={styles.meilleurContent}>
                    <Image 
                      source={{ uri: meilleursProduits.meilleur_jour.photo_url || 'default_product_image' }} 
                      style={styles.meilleurImage}
                      defaultSource={require('../assets/stat_produit.png')}
                    />
                    <Text style={styles.meilleurNom} numberOfLines={1}>
                      {meilleursProduits.meilleur_jour.nom}
                    </Text>
                    <Text style={styles.meilleurPrix}>
                      {formatNumber(meilleursProduits.meilleur_jour.prix)} FCFA
                    </Text>
                    <Text style={styles.meilleurStats}>
                      <Ionicons name="heart" size={10} color={COLORS.danger} /> {meilleursProduits.meilleur_jour.nombre_interets}
                    </Text>
                    <View style={styles.userInfoRow}>
                      <Image
                        source={{ uri: meilleursProduits.meilleur_jour.user_photo || undefined }}
                        style={styles.userPhoto}
                        defaultSource={require('../assets/stat_produit.png')}
                      />
                      <Text style={styles.userName}>
                        {meilleursProduits.meilleur_jour.user_prenom || ''} {meilleursProduits.meilleur_jour.user_nom || ''}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.aucunMeilleur}>Aucun intérêt aujourd'hui</Text>
                )}
              </View>

              {/* Meilleur de la semaine */}
              <View style={styles.meilleurCard}>
                <View style={styles.meilleurHeader}>
                  <Ionicons name="calendar" size={16} color={COLORS.accent} />
                  <Text style={styles.meilleurPeriode}>Cette semaine</Text>
                </View>
                {meilleursProduits.meilleur_semaine ? (
                  <View style={styles.meilleurContent}>
                    <Image 
                      source={{ uri: meilleursProduits.meilleur_semaine.photo_url || 'default_product_image' }} 
                      style={styles.meilleurImage}
                      defaultSource={require('../assets/stat_produit.png')}
                    />
                    <Text style={styles.meilleurNom} numberOfLines={1}>
                      {meilleursProduits.meilleur_semaine.nom}
                    </Text>
                    <Text style={styles.meilleurPrix}>
                      {formatNumber(meilleursProduits.meilleur_semaine.prix)} FCFA
                    </Text>
                    <Text style={styles.meilleurStats}>
                      <Ionicons name="heart" size={10} color={COLORS.danger} /> {meilleursProduits.meilleur_semaine.nombre_interets}
                    </Text>
                    <View style={styles.userInfoRow}>
                      <Image
                        source={{ uri: meilleursProduits.meilleur_semaine.user_photo || undefined }}
                        style={styles.userPhoto}
                        defaultSource={require('../assets/stat_produit.png')}
                      />
                      <Text style={styles.userName}>
                        {meilleursProduits.meilleur_semaine.user_prenom || ''} {meilleursProduits.meilleur_semaine.user_nom || ''}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.aucunMeilleur}>Aucun intérêt cette semaine</Text>
                )}
              </View>

              {/* Meilleur du mois */}
              <View style={styles.meilleurCard}>
                <View style={styles.meilleurHeader}>
                  <Ionicons name="time" size={16} color={COLORS.verifiedBadge} />
                  <Text style={styles.meilleurPeriode}>Ce mois</Text>
                </View>
                {meilleursProduits.meilleur_mois ? (
                  <View style={styles.meilleurContent}>
                    <Image 
                      source={{ uri: meilleursProduits.meilleur_mois.photo_url || 'default_product_image' }} 
                      style={styles.meilleurImage}
                      defaultSource={require('../assets/stat_produit.png')}
                    />
                    <Text style={styles.meilleurNom} numberOfLines={1}>
                      {meilleursProduits.meilleur_mois.nom}
                    </Text>
                    <Text style={styles.meilleurPrix}>
                      {formatNumber(meilleursProduits.meilleur_mois.prix)} FCFA
                    </Text>
                    <Text style={styles.meilleurStats}>
                      <Ionicons name="heart" size={10} color={COLORS.danger} /> {meilleursProduits.meilleur_mois.nombre_interets}
                    </Text>
                    <View style={styles.userInfoRow}>
                      <Image
                        source={{ uri: meilleursProduits.meilleur_mois.user_photo || undefined }}
                        style={styles.userPhoto}
                        defaultSource={require('../assets/stat_produit.png')}
                      />
                      <Text style={styles.userName}>
                        {meilleursProduits.meilleur_mois.user_prenom || ''} {meilleursProduits.meilleur_mois.user_nom || ''}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.aucunMeilleur}>Aucun intérêt ce mois</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Tous les produits */}
        {topProduits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <Ionicons name="list" size={18} color={COLORS.accent} /> Tous vos Produits ({getPeriodeLabel()})
            </Text>
            <View style={styles.topProduitsList}>
              {topProduits.map((produit, index) => (
                <View key={produit.id} style={styles.topProduitItem}>
                  <View style={[styles.topProduitRank, { backgroundColor: index === 0 ? COLORS.influentialBadge : COLORS.accent }]}> 
                    <Text style={styles.topProduitRankText}>#{index + 1}</Text>
                  </View>
                  <Image 
                    source={{ uri: produit.photo_url || 'default_product_image' }} 
                    style={styles.produitImage}
                    defaultSource={require('../assets/stat_produit.png')}
                  />
                  <View style={styles.topProduitInfo}>
                    <Text style={styles.topProduitNom} numberOfLines={1}>
                      {produit.nom}
                    </Text>
                    <Text style={styles.topProduitPrix}>
                      {formatNumber(produit.prix)} FCFA
                    </Text>
                    <Text style={styles.topProduitStats}>
                      <Ionicons name="heart" size={12} color={COLORS.danger} /> {produit.nombre_interets} intérêts
                      {' • '}
                      <Ionicons name="people" size={12} color={COLORS.accent} /> {produit.utilisateurs_uniques} utilisateurs
                    </Text>
                    <View style={styles.userInfoRow}>
                      <Image
                        source={{ uri: produit.user_photo || undefined }}
                        style={styles.userPhoto}
                        defaultSource={require('../assets/stat_produit.png')}
                      />
                      <Text style={styles.userName}>
                        {produit.user_prenom || ''} {produit.user_nom || ''}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.topProduitBadge, { backgroundColor: COLORS.danger }]}> 
                    <Ionicons name="heart" size={16} color={COLORS.primaryText} />
                    <Text style={styles.topProduitBadgeText}>
                      {produit.nombre_interets}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Message si pas de données */}
        {!loading && (!resume || resume.total_interets === 0) && (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={64} color={COLORS.secondaryText} />
            <Text style={styles.emptyStateTitle}>Aucune donnée disponible</Text>
            <Text style={styles.emptyStateText}>
              Vos produits n'ont pas encore reçu d'intérêts.
              Continuez à publier du contenu de qualité !
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryBackground,
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  userPhoto: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
    backgroundColor: COLORS.secondaryBackground,
  },
  userName: {
    color: COLORS.secondaryText,
    fontSize: 13,
    fontWeight: '500',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.secondaryText,
    marginTop: 15,
    fontSize: 16,
  },
  header: {
    backgroundColor: COLORS.secondaryBackground,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerContent: {
    alignItems: 'center', // Centre les éléments dans le Header
    paddingTop: 20,
  },
  // NOUVEAU STYLE POUR L'IMAGE DE STATISTIQUES
  statImage: {
    width: width * 0.65, // 65% de la largeur de l'écran pour qu'elle soit bien visible
    height: width * 0.4, // Hauteur ajustée pour maintenir les proportions
    resizeMode: 'contain', 
    alignSelf: 'center', // Assure le centrage horizontal
    marginBottom: 15,
    // Note: 'contain' prévient le débordement
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: COLORS.secondaryText,
    textAlign: 'center',
  },
  scrollContent: {
    flex: 1,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondaryBackground,
    margin: 20,
    borderRadius: 25,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 20,
  },
  periodButtonActive: {
    backgroundColor: COLORS.accent,
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  periodButtonTextActive: {
    color: COLORS.primaryText,
  },
  section: {
    backgroundColor: COLORS.secondaryBackground,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 15,
  },
  resumeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  resumeCard: {
    width: (screenWidth - 60) / 2 - 5,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resumeNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginTop: 8,
  },
  resumeLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
    textAlign: 'center',
  },
  demographiquesList: {
    gap: 12,
  },
  demographiqueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  demographiqueIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  demographiqueInfo: {
    flex: 1,
  },
  demographiqueLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  demographiqueDetails: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 2,
  },
  demographiqueStats: {
    alignItems: 'flex-end',
  },
  demographiqueNumber: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  topProduitsList: {
    gap: 12,
  },
  topProduitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topProduitRank: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  topProduitRankText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  topProduitInfo: {
    flex: 1,
  },
  topProduitNom: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  topProduitPrix: {
    fontSize: 14,
    color: COLORS.verifiedBadge,
    fontWeight: '600',
    marginTop: 2,
  },
  topProduitStats: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 4,
  },
  topProduitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  topProduitBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.secondaryText,
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  
  // Styles pour les meilleurs produits
  meilleursContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  meilleurCard: {
    flex: 1,
    backgroundColor: COLORS.tertiaryBackground,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  meilleurHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  meilleurPeriode: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginLeft: 4,
  },
  meilleurContent: {
    alignItems: 'center',
  },
  meilleurNom: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryText,
    textAlign: 'center',
    marginBottom: 4,
  },
  meilleurPrix: {
    fontSize: 12,
    color: COLORS.accent,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  meilleurStats: {
    fontSize: 10,
    color: COLORS.secondaryText,
  },
  aucunMeilleur: {
    fontSize: 11,
    color: COLORS.secondaryText,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 8,
  },
  
  // Styles pour les images des produits
  meilleurImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: COLORS.secondaryBackground,
  },
  produitImage: {
    width: 60, // Réduit légèrement pour mieux s'intégrer dans la liste
    height: 60,
    borderRadius: 10,
    marginLeft: 12,
    marginRight: 12,
    backgroundColor: COLORS.secondaryBackground,
  },
});

export default EcranStatistiquesProduits; 