import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Alert,
  FlatList,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import apiClient from '../src/apiClient'; // Updated import

const { width } = Dimensions.get('window');

// Couleurs du thème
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
  shadowColor: '#000000',
  success: '#4CAF50',
  warning: '#FF9800',
  info: '#2196F3',
};

// Types pour les données
interface StatistiquesPhotos {
  notes: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
    noteTotale: number;
  };
  vues: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
  };
  commentaires: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
  };
}

interface StatistiquesVideos {
  vues: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
  };
  commentaires: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
  };
}

interface StatistiquesStories {
  vues: {
    total: number;
    parSexe: { homme: number; femme: number; autre: number };
    parPays: { [pays: string]: number };
  };
  storiesActives: number;
  storiesPopulaires: number;
  tauxEngagement: number;
}

interface StatistiquesVotes {
  total: number;
  parSexe: { homme: number; femme: number; autre: number };
  parPays: { [pays: string]: number };
  votesMoisActuel: number;
  evolutionMensuelle: number;
}

interface StatistiquesFollowers {
  total: number;
  parSexe: { homme: number; femme: number; autre: number };
  parPays: { [pays: string]: number };
  comptesVerifies: number;
}

interface DonneesEvolution {
  labels: string[];
  data: number[];
}

type PeriodeType = 'heure' | 'jour' | 'semaine' | 'mois';
type CategorieType = 'photos' | 'videos' | 'stories' | 'votes' | 'followers';

const EcranStatistiquesAvancees = () => {
  const [periodeActive, setPeriodeActive] = useState<PeriodeType>('jour');
  const [categorieActive, setCategorieActive] = useState<CategorieType>('photos');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  
  // États pour les données
  const [statistiquesPhotos, setStatistiquesPhotos] = useState<StatistiquesPhotos | null>(null);
  const [statistiquesVideos, setStatistiquesVideos] = useState<StatistiquesVideos | null>(null);
  const [statistiquesStories, setStatistiquesStories] = useState<StatistiquesStories | null>(null);
  const [statistiquesVotes, setStatistiquesVotes] = useState<StatistiquesVotes | null>(null);
  const [statistiquesFollowers, setStatistiquesFollowers] = useState<StatistiquesFollowers | null>(null);
  const [donneesEvolution, setDonneesEvolution] = useState<DonneesEvolution | null>(null);
  const [demographieSexe, setDemographieSexe] = useState<any[] | null>(null);
  const [demographiePays, setDemographiePays] = useState<any[] | null>(null);
  const [demographieAge, setDemographieAge] = useState<any[] | null>(null);

  // Récupérer l'ID de l'utilisateur actuel
  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        // Force le refresh du backend à chaque chargement
        await apiClient.refreshNetwork();
        const authResponse = await apiClient.verifyToken();
        if (authResponse.data?.valid) {
          setUserId(authResponse.data.user.id);
        }
      } catch (error) {
        console.error('Error getting current user:', error);
      }
    };
    getCurrentUser();
  }, []);

  // Fonctions pour charger les données depuis l'API
  // Nouvelle fonction universelle pour charger toutes les statistiques
  const chargerStatistiquesUtilisateur = async () => {
    if (!userId) return;
    try {
      console.log('📊 Chargement des statistiques pour utilisateur:', userId);

      // Chargement via l'endpoint principal des statistiques utilisateur
      const response = await apiClient.getUserStatistics(userId, '30d');
      console.log('📊 Réponse getUserStatistics:', response);

      if (response.data && !response.error) {
        // Le backend retourne { data: { stats: {...}, calculated_metrics: {...} } }
        const stats = response.data.stats || response.data;
        const calculatedMetrics = response.data.calculated_metrics || {};
        console.log('📊 Stats reçues:', stats);
        console.log('📊 Métriques calculées:', calculatedMetrics);

        // Statistiques photos basées sur les vraies données
        setStatistiquesPhotos({
          notes: {
            total: stats.photo_comments || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
            noteTotale: 0,
          },
          vues: {
            total: stats.total_photo_views || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
          },
          commentaires: {
            total: stats.photo_comments || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
          },
        });

        // Statistiques vidéos basées sur les vraies données
        setStatistiquesVideos({
          vues: {
            total: stats.total_video_views || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
          },
          commentaires: {
            total: stats.video_comments || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
          },
        });

        // Statistiques stories basées sur les vraies données
        setStatistiquesStories({
          vues: {
            total: stats.total_story_views || 0,
            parSexe: { homme: 0, femme: 0, autre: 0 },
            parPays: {},
          },
          storiesActives: stats.stories_count || 0,
          storiesPopulaires: 0,
          tauxEngagement: parseFloat(calculatedMetrics.engagement_rate) || 0,
        });

        // Statistiques votes basées sur les vraies données
        setStatistiquesVotes({
          total: stats.votes_received || 0,
          parSexe: { homme: 0, femme: 0, autre: 0 },
          parPays: {},
          votesMoisActuel: stats.votes_received || 0,
          evolutionMensuelle: 0,
        });

        // Statistiques followers basées sur les vraies données
        setStatistiquesFollowers({
          total: stats.new_followers || 0,
          parSexe: { homme: 0, femme: 0, autre: 0 },
          parPays: {},
          comptesVerifies: 0,
        });

        console.log('✅ Statistiques chargées avec succès depuis la vraie base de données');
      } else {
        console.warn('⚠️ Erreur ou aucune donnée dans la réponse getUserStatistics:', response.error);
        // Initialiser avec des valeurs par défaut
        setStatistiquesPhotos({
          notes: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {}, noteTotale: 0 },
          vues: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {} },
          commentaires: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {} },
        });
        setStatistiquesVideos({
          vues: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {} },
          commentaires: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {} },
        });
        setStatistiquesStories({
          vues: { total: 0, parSexe: { homme: 0, femme: 0, autre: 0 }, parPays: {} },
          storiesActives: 0,
          storiesPopulaires: 0,
          tauxEngagement: 0,
        });
        setStatistiquesVotes({
          total: 0,
          parSexe: { homme: 0, femme: 0, autre: 0 },
          parPays: {},
          votesMoisActuel: 0,
          evolutionMensuelle: 0,
        });
        setStatistiquesFollowers({
          total: 0,
          parSexe: { homme: 0, femme: 0, autre: 0 },
          parPays: {},
          comptesVerifies: 0,
        });
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des statistiques utilisateur:', error);
      Alert.alert('Erreur', 'Impossible de charger les statistiques utilisateur: ' + (error instanceof Error ? error.message : 'Erreur inconnue'));
    }
  };

  const chargerDonneesEvolution = async () => {
    if (!userId) return;

    try {
      // Données d'évolution simplifiées pour la démo
      // Vous pouvez étendre l'API pour fournir des données d'évolution temporelle réelles
      const labels = periodeActive === 'heure' ? 
        ['00h', '04h', '08h', '12h', '16h', '20h'] :
        periodeActive === 'jour' ?
        ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] :
        periodeActive === 'semaine' ?
        ['S1', 'S2', 'S3', 'S4'] :
        ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'];

      // Générer des données de test basées sur les statistiques actuelles
      let baseValue = 0;
      switch (categorieActive) {
        case 'photos':
          baseValue = statistiquesPhotos?.vues.total || 0;
          break;
        case 'videos':
          baseValue = statistiquesVideos?.vues.total || 0;
          break;
        case 'stories':
          baseValue = statistiquesStories?.vues.total || 0;
          break;
        case 'votes':
          baseValue = statistiquesVotes?.total || 0;
          break;
        case 'followers':
          baseValue = statistiquesFollowers?.total || 0;
          break;
      }

      const dataPoints = labels.map(() => {
        const variation = Math.random() * 0.3 + 0.85; // Variation entre 85% et 115%
        return Math.floor(baseValue * variation / labels.length);
      });

      setDonneesEvolution({ labels, data: dataPoints });
    } catch (error) {
      console.error('Erreur lors du chargement des données d\'évolution:', error);
    }
  };

  const chargerDemographieSpecifique = async () => {
    if (!userId) return;

    try {
      console.log('📊 Chargement données démographiques pour catégorie:', categorieActive);
      let data = null;

      // Charger les données démographiques spécifiques selon la catégorie active
      switch (categorieActive) {
        case 'photos':
          console.log('📊 Chargement des données de commentaires photos...');
          data = await apiClient.getPhotoCommentsDemographics(userId);
          break;
        case 'videos':
          console.log('📊 Chargement des données de commentaires vidéos...');
          data = await apiClient.getVideoCommentsDemographics(userId);
          break;
        case 'stories':
          console.log('📊 Chargement des données de vues stories...');
          data = await apiClient.getStoryViewsDemographics(userId);
          break;
        case 'votes':
          console.log('📊 Chargement des données de votes...');
          data = await apiClient.getVotesDemographics(userId);
          break;
        case 'followers':
          console.log('📊 Chargement des données de followers...');
          data = await apiClient.getFollowersDemographics(userId);
          break;
        default:
          console.log('📊 Chargement des données de vues de profil (fallback)...');
          data = await apiClient.getProfileViewsDemographics(userId);
          break;
      }

      console.log('📊 Données démographiques reçues:', data);

      if (data) {
        setDemographieSexe(data.sexe || []);
        setDemographiePays(data.pays || []);
        // Pour les données spécifiques, on n'a d'âge que pour les vues de profil
        if (categorieActive === 'followers' && data && 'age' in data && Array.isArray(data.age)) {
          setDemographieAge(data.age);
          console.log('📊 Données d\'âge chargées:', data.age);
        } else {
          setDemographieAge([]);
          console.log('📊 Pas de données d\'âge pour cette catégorie');
        }
        console.log('✅ Données démographiques chargées avec succès');
      } else {
        console.log('⚠️ Aucune donnée démographique reçue');
        // Pas de données spécifiques, vider les données
        setDemographieSexe([]);
        setDemographiePays([]);
        setDemographieAge([]);
      }
    } catch (err) {
      console.error('❌ Erreur chargement démographie spécifique:', err);
      // En cas d'erreur, vider les données pour éviter l'affichage de données incorrectes
      setDemographieSexe([]);
      setDemographiePays([]);
      setDemographieAge([]);
    }
  };

  const chargerDonnees = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      await chargerStatistiquesUtilisateur();
      await chargerDonneesEvolution();
      await chargerDemographieSpecifique();
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await chargerDonnees();
    setRefreshing(false);
  };

  useEffect(() => {
    if (userId) {
      chargerDonnees();
    }
  }, [categorieActive, userId]);

  // Charger la démographie spécifique quand la catégorie change
  useEffect(() => {
    if (userId && statistiquesPhotos && statistiquesVideos && statistiquesStories && statistiquesVotes && statistiquesFollowers) {
      chargerDemographieSpecifique();
    }
  }, [categorieActive, userId, statistiquesPhotos, statistiquesVideos, statistiquesStories, statistiquesVotes, statistiquesFollowers]);

  useEffect(() => {
    if (userId && statistiquesPhotos && statistiquesVideos && statistiquesStories && statistiquesVotes && statistiquesFollowers) {
      chargerDonneesEvolution();
    }
  }, [periodeActive, categorieActive, statistiquesPhotos, statistiquesVideos, statistiquesStories, statistiquesVotes, statistiquesFollowers]);

  // Configuration des graphiques
  const chartConfig = {
    backgroundGradientFrom: COLORS.secondaryBackground,
    backgroundGradientTo: COLORS.tertiaryBackground,
    color: (opacity = 1) => `rgba(187, 51, 255, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
  };

  // Données pour le graphique en secteurs (sexe)
  const getPieDataSexe = () => {
    let data = { homme: 0, femme: 0, autre: 0 };

    // Utiliser directement les vraies données démographiques chargées
    if (demographieSexe && demographieSexe.length > 0) {
      demographieSexe.forEach((item) => {
        const sexe = item.sexe?.toLowerCase() || 'autre';
        const count = parseInt(item.count) || 0;

        if (sexe === 'homme' || sexe === 'h' || sexe === 'm') {
          data.homme = count;
        } else if (sexe === 'femme' || sexe === 'f') {
          data.femme = count;
        } else {
          data.autre += count;
        }
      });
    }

    return [
      {
        name: 'Hommes',
        population: data.homme,
        color: '#3498db',
        legendFontColor: COLORS.primaryText,
        legendFontSize: 12,
      },
      {
        name: 'Femmes',
        population: data.femme,
        color: '#e74c3c',
        legendFontColor: COLORS.primaryText,
        legendFontSize: 12,
      },
      {
        name: 'Autre',
        population: data.autre,
        color: '#f39c12',
        legendFontColor: COLORS.primaryText,
        legendFontSize: 12,
      },
    ];
  };

  // Données pour le graphique en barres (pays)
  const getBarDataPays = () => {
    let data: { [pays: string]: number } = {};

    // Utiliser directement les vraies données démographiques chargées
    if (demographiePays && demographiePays.length > 0) {
      demographiePays.forEach((item) => {
        const pays = item.pays || 'Inconnu';
        const count = parseInt(item.count) || 0;
        data[pays] = count;
      });
    }

    // Trier par nombre de vues et limiter à 5 pays pour la lisibilité
    const sortedEntries = Object.entries(data)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);

    const labels = sortedEntries.map(([pays]) => pays);
    const values = sortedEntries.map(([,count]) => count);

    return {
      labels: labels.length ? labels : ['Aucune donnée'],
      datasets: [
        {
          data: values.length ? values : [0],
        },
      ],
    };
  };

  // Données pour le graphique linéaire (évolution temporelle)
  const getLineData = () => {
    if (donneesEvolution) {
      return {
        labels: donneesEvolution.labels,
        datasets: [
          {
            data: donneesEvolution.data,
            strokeWidth: 2,
          },
        ],
      };
    }

    // Données par défaut si pas encore chargées
    const labels = periodeActive === 'heure' ? 
      ['00h', '04h', '08h', '12h', '16h', '20h'] :
      periodeActive === 'jour' ?
      ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] :
      periodeActive === 'semaine' ?
      ['S1', 'S2', 'S3', 'S4'] :
      ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'];

    return {
      labels,
      datasets: [
        {
          data: [0, 0, 0, 0, 0, 0],
          strokeWidth: 2,
        },
      ],
    };
  };

  const renderBoutonsPeriode = () => (
    <View style={styles.boutonsContainer}>
      {(['heure', 'jour', 'semaine', 'mois'] as PeriodeType[]).map((periode) => (
        <TouchableOpacity
          key={periode}
          style={[
            styles.boutonPeriode,
            periodeActive === periode && styles.boutonPeriodeActif,
          ]}
          onPress={() => setPeriodeActive(periode)}
        >
          <Text
            style={[
              styles.texteBoutonPeriode,
              periodeActive === periode && styles.texteBoutonPeriodeActif,
            ]}
          >
            {periode.charAt(0).toUpperCase() + periode.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderBoutonsCategorie = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.scrollHorizontal}
      contentContainerStyle={styles.boutonsScrollContainer}
    >
      {(['photos', 'videos', 'stories', 'votes', 'followers'] as CategorieType[]).map((categorie) => (
        <TouchableOpacity
          key={categorie}
          style={[
            styles.boutonCategorie,
            categorieActive === categorie && styles.boutonCategorieActif,
          ]}
          onPress={() => setCategorieActive(categorie)}
        >
          <Ionicons
            name={
              categorie === 'photos' ? 'image' :
              categorie === 'videos' ? 'videocam' :
              categorie === 'stories' ? 'flash' :
              categorie === 'votes' ? 'thumbs-up' : 'people'
            }
            size={20}
            color={categorieActive === categorie ? COLORS.primaryText : COLORS.secondaryText}
          />
          <Text
            style={[
              styles.texteBoutonCategorie,
              categorieActive === categorie && styles.texteBoutonCategorieActif,
            ]}
          >
            {categorie.charAt(0).toUpperCase() + categorie.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderCarteStatistique = (titre: string, valeur: string | number, icone: string, couleur: string) => (
    <View style={styles.carteStatistique}>
      <View style={styles.carteHeader}>
        <Ionicons name={icone as any} size={24} color={couleur} />
        <Text style={styles.carteValeur}>{valeur}</Text>
      </View>
      <Text style={styles.carteTitre}>{titre}</Text>
    </View>
  );

  const renderStatistiquesResume = () => {
    let stats: Array<{ titre: string; valeur: string; icone: string; couleur: string }> = [];
    
    switch (categorieActive) {
      case 'photos':
        if (statistiquesPhotos) {
          stats = [
            { titre: 'Total Vues', valeur: statistiquesPhotos.vues.total.toLocaleString(), icone: 'eye', couleur: COLORS.info },
            { titre: 'Commentaires', valeur: statistiquesPhotos.commentaires.total.toLocaleString(), icone: 'chatbubble', couleur: COLORS.success },
            { titre: 'Notes', valeur: statistiquesPhotos.notes.total.toLocaleString(), icone: 'star', couleur: COLORS.warning },
            { titre: 'Note Moyenne', valeur: statistiquesPhotos.notes.noteTotale.toString(), icone: 'trending-up', couleur: COLORS.accent },
          ];
        }
        break;
      case 'videos':
        if (statistiquesVideos) {
          stats = [
            { titre: 'Total Vues', valeur: statistiquesVideos.vues.total.toLocaleString(), icone: 'eye', couleur: COLORS.info },
            { titre: 'Commentaires', valeur: statistiquesVideos.commentaires.total.toLocaleString(), icone: 'chatbubble', couleur: COLORS.success },
          ];
        }
        break;
      case 'stories':
        if (statistiquesStories) {
          stats = [
            { titre: 'Total Vues', valeur: statistiquesStories.vues.total.toLocaleString(), icone: 'eye', couleur: COLORS.info },
            { titre: 'Stories Actives', valeur: statistiquesStories.storiesActives.toString(), icone: 'flash', couleur: COLORS.warning },
            { titre: 'Stories Populaires', valeur: statistiquesStories.storiesPopulaires.toString(), icone: 'star', couleur: COLORS.accent },
            { titre: 'Taux Engagement', valeur: `${statistiquesStories.tauxEngagement}%`, icone: 'trending-up', couleur: COLORS.success },
          ];
        }
        break;
      case 'votes':
        if (statistiquesVotes) {
          stats = [
            { titre: 'Total Votes', valeur: statistiquesVotes.total.toLocaleString(), icone: 'thumbs-up', couleur: COLORS.info },
            { titre: 'Votes ce Mois', valeur: statistiquesVotes.votesMoisActuel.toLocaleString(), icone: 'calendar', couleur: COLORS.success },
            { titre: 'Évolution', valeur: `${statistiquesVotes.evolutionMensuelle > 0 ? '+' : ''}${statistiquesVotes.evolutionMensuelle}%`, icone: 'trending-up', couleur: COLORS.accent },
          ];
        }
        break;
      case 'followers':
        if (statistiquesFollowers) {
          stats = [
            { titre: 'Total Followers', valeur: statistiquesFollowers.total.toLocaleString(), icone: 'people', couleur: COLORS.info },
            { titre: 'Comptes Vérifiés', valeur: statistiquesFollowers.comptesVerifies.toLocaleString(), icone: 'checkmark-circle', couleur: COLORS.success },
          ];
        }
        break;
    }

    return (
      <View style={styles.statistiquesResume}>
        {stats.map((stat, index) => (
          <View key={index} style={styles.carteStatistiqueContainer}>
            {renderCarteStatistique(stat.titre, stat.valeur, stat.icone, stat.couleur)}
          </View>
        ))}
      </View>
    );
  };

  const getChartTitle = () => {
    const categoryNames = {
      photos: 'photos',
      videos: 'vidéos', 
      stories: 'stories',
      votes: 'votes',
      followers: 'followers'
    };
    
    return `Évolution ${categoryNames[categorieActive]} par ${periodeActive}`;
  };

  const getSexeTitle = () => {
    const categoryNames = {
      photos: 'Utilisateurs qui ont commenté vos photos',
      videos: 'Utilisateurs qui ont commenté vos vidéos',
      stories: 'Utilisateurs qui ont vu vos stories',
      votes: 'Utilisateurs qui ont voté pour vous',
      followers: 'Vos followers'
    };

    return `Répartition par sexe - ${categoryNames[categorieActive]}`;
  };

  const getPaysTitle = () => {
    const categoryNames = {
      photos: 'Utilisateurs qui ont commenté vos photos',
      videos: 'Utilisateurs qui ont commenté vos vidéos',
      stories: 'Utilisateurs qui ont vu vos stories',
      votes: 'Utilisateurs qui ont voté pour vous',
      followers: 'Vos followers'
    };

    return `Répartition par pays - ${categoryNames[categorieActive]}`;
  };

  if (!userId) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* En-tête avec sélection de catégorie */}
        <View style={styles.section}>
          <Text style={styles.sectionTitre}>Catégorie</Text>
          {renderBoutonsCategorie()}
        </View>

        {/* Sélection de période */}
        <View style={styles.section}>
          <Text style={styles.sectionTitre}>Période</Text>
          {renderBoutonsPeriode()}
        </View>

        {/* Statistiques résumées */}
        <View style={styles.section}>
          <Text style={styles.sectionTitre}>Résumé</Text>
          {renderStatistiquesResume()}
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.loadingText}>Chargement des données...</Text>
          </View>
        ) : (
          <>
            {/* Graphique d'évolution temporelle */}
            <View style={styles.section}>
              <Text style={styles.sectionTitre}>{getChartTitle()}</Text>
              <View style={styles.chartContainer}>
                <LineChart
                  data={getLineData()}
                  width={width - 40}
                  height={220}
                  chartConfig={chartConfig}
                  bezier
                  style={styles.chart}
                />
              </View>
            </View>

            {/* Répartition par sexe */}
            <View style={styles.section}>
              <Text style={styles.sectionTitre}>{getSexeTitle()}</Text>
              <View style={styles.chartContainer}>
                <PieChart
                  data={getPieDataSexe()}
                  width={width - 40}
                  height={220}
                  chartConfig={chartConfig}
                  accessor="population"
                  backgroundColor="transparent"
                  paddingLeft="15"
                  style={styles.chart}
                />
              </View>
            </View>

            {/* Répartition par pays */}
            <View style={styles.section}>
              <Text style={styles.sectionTitre}>{getPaysTitle()}</Text>
              <View style={styles.chartContainer}>
                <BarChart
                  data={getBarDataPays()}
                  width={width - 40}
                  height={220}
                  chartConfig={chartConfig}
                  yAxisLabel=""
                  yAxisSuffix=""
                  style={styles.chart}
                />
              </View>
            </View>
          </>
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
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitre: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginBottom: 15,
  },
  boutonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  scrollHorizontal: {
    flexGrow: 0,
  },
  boutonsScrollContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 5,
  },
  boutonPeriode: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  boutonPeriodeActif: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  texteBoutonPeriode: {
    color: COLORS.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  texteBoutonPeriodeActif: {
    color: COLORS.primaryText,
    fontWeight: 'bold',
  },
  boutonCategorie: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    minWidth: 100,
  },
  boutonCategorieActif: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  texteBoutonCategorie: {
    color: COLORS.secondaryText,
    fontSize: 14,
    fontWeight: '500',
  },
  texteBoutonCategorieActif: {
    color: COLORS.primaryText,
    fontWeight: 'bold',
  },
  statistiquesResume: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  carteStatistiqueContainer: {
    flex: 1,
    minWidth: '45%',
  },
  carteStatistique: {
    backgroundColor: COLORS.secondaryBackground,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  carteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  carteValeur: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  carteTitre: {
    fontSize: 12,
    color: COLORS.secondaryText,
    textAlign: 'center',
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chart: {
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  loadingText: {
    color: COLORS.secondaryText,
    marginTop: 10,
    fontSize: 16,
  },
});

export default EcranStatistiquesAvancees;