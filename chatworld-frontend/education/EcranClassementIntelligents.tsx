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
import apiClient from '../src/apiClient';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';
import { CLASSES_SANS_TOUTES } from './constants/educationConstants';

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
  gold: '#FFD700',
  silver: '#C0C0C0',
  bronze: '#CD7F32',
};

const CLASSES = CLASSES_SANS_TOUTES;

const EcranClassementIntelligents: React.FC = () => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [activeClass, setActiveClass] = useState('6eme');
  const [classement, setClassement] = useState<any[]>([]);
  const [maPosition, setMaPosition] = useState<any>(null);

  useEffect(() => {
    chargerClassement();
  }, [activeClass]);

  const handleUserPress = (userId: string) => {
    // Navigue vers la page de profil de l'utilisateur
    navigation.navigate('AutreProfilUtilisateur', { userId: userId });
  };

  const chargerClassement = async () => {
    try {
      setLoading(true);

      // Charger le classement
      const responseClassement = await apiClient.get(`/education/classement/${activeClass}`);
      if (responseClassement.data?.classement) {
        setClassement(responseClassement.data.classement);
      }

      // Charger ma position
      const responsePosition = await apiClient.get(`/education/classement/${activeClass}/ma-position`);
      if (responsePosition.data?.position) {
        setMaPosition(responsePosition.data.position);
      } else {
        setMaPosition(null);
      }
    } catch (error) {
      console.error('Erreur chargement classement:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1:
        return COLORS.gold;
      case 2:
        return COLORS.silver;
      case 3:
        return COLORS.bronze;
      default:
        return COLORS.accent;
    }
  };

  const getMedalIcon = (position: number) => {
    if (position <= 3) return 'trophy';
    return 'medal';
  };

  const PodiumCard = ({ item, position }: { item: any; position: number }) => {
    const isFirst = position === 1;
    const cardHeight = isFirst ? 140 : position === 2 ? 120 : 100;
    const profileImageSource = getProfilePhotoSource(item.photo);

    return (
      <TouchableOpacity
        style={[styles.podiumCard, { height: cardHeight }]}
        onPress={() => handleUserPress(item.utilisateur_id)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[getMedalColor(position) + '40', getMedalColor(position) + '10']}
          style={styles.podiumCardGradient}
        >
          <View style={[styles.podiumBadge, { backgroundColor: getMedalColor(position) }]}>
            <Text style={styles.podiumBadgeText}>{position}</Text>
          </View>

          <View style={styles.podiumAvatar}>
            <Image
              source={profileImageSource}
              style={styles.podiumAvatarImage}
            />
            <Ionicons
              name={getMedalIcon(position)}
              size={20}
              color={getMedalColor(position)}
              style={styles.podiumMedal}
            />
          </View>

          <View style={styles.podiumNameContainer}>
            <Text style={styles.podiumName} numberOfLines={1}>
              {item.prenom} {item.nom}
            </Text>
            {item.badge_verified && (
              <Image
                source={VerifiedBadgeImage}
                style={styles.verifiedBadgeImage}
              />
            )}
          </View>
          <Text style={styles.podiumPoints}>{item.total_points} pts</Text>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const RankCard = ({ item, position }: { item: any; position: number }) => {
    const profileImageSource = getProfilePhotoSource(item.photo);

    return (
      <TouchableOpacity
        style={styles.rankCard}
        onPress={() => handleUserPress(item.utilisateur_id)}
        activeOpacity={0.8}
      >
        <View style={styles.rankPosition}>
          <Text style={styles.rankPositionText}>#{position}</Text>
        </View>

        <View style={styles.rankAvatar}>
          <Image
            source={profileImageSource}
            style={styles.rankAvatarImage}
          />
        </View>

        <View style={styles.rankInfo}>
          <View style={styles.rankNameContainer}>
            <Text style={styles.rankName}>
              {item.prenom} {item.nom}
            </Text>
            {item.badge_verified && (
              <Image
                source={VerifiedBadgeImage}
                style={styles.verifiedBadgeImage}
              />
            )}
          </View>
          <View style={styles.rankMeta}>
            <Ionicons name="globe" size={12} color={COLORS.secondaryText} />
            <Text style={styles.rankMetaText}>{item.pays}</Text>
          </View>
        </View>

        <View style={styles.rankStats}>
          <Text style={styles.rankPoints}>{item.total_points}</Text>
          <Text style={styles.rankPointsLabel}>points</Text>
        </View>
      </TouchableOpacity>
    );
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
          <Ionicons name="trophy" size={48} color={COLORS.gold} />
          <Text style={styles.headerTitle}>Top 30 des Plus Intelligents</Text>
          <Text style={styles.headerSubtitle}>
            Classement par classe
          </Text>
        </View>
      </LinearGradient>

      {/* Ma position */}
      {maPosition && (
        <View style={styles.myPositionContainer}>
          <LinearGradient
            colors={[COLORS.accent + '40', COLORS.accent + '20']}
            style={styles.myPositionGradient}
          >
            <Ionicons name="star" size={24} color={COLORS.accent} />
            <View style={styles.myPositionInfo}>
              <Text style={styles.myPositionLabel}>Votre position</Text>
              <Text style={styles.myPositionValue}>
                #{maPosition.position} - {maPosition.total_points} points
              </Text>
            </View>
          </LinearGradient>
        </View>
      )}

      {/* Tabs de classes */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.classTabs}
        contentContainerStyle={styles.classTabsContent}
      >
        {CLASSES.map((classe) => (
          <TouchableOpacity
            key={classe}
            style={[
              styles.classTab,
              activeClass === classe && styles.classTabActive
            ]}
            onPress={() => setActiveClass(classe)}
          >
            <Text style={[
              styles.classTabText,
              activeClass === classe && styles.classTabTextActive
            ]}>
              {classe}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Chargement du classement...</Text>
        </View>
      ) : classement.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="people-outline" size={64} color={COLORS.secondaryText} />
          <Text style={styles.emptyText}>Aucun classement disponible</Text>
          <Text style={styles.emptySubtext}>
            Soyez le premier à faire des quiz dans cette classe !
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Podium - seulement si >= 3 utilisateurs */}
          {classement.length >= 3 ? (
            <>
              <View style={styles.podium}>
                {/* 2ème place */}
                <View style={styles.podiumPosition}>
                  <PodiumCard item={classement[1]} position={2} />
                </View>

                {/* 1ère place */}
                <View style={styles.podiumPosition}>
                  <PodiumCard item={classement[0]} position={1} />
                </View>

                {/* 3ème place */}
                <View style={styles.podiumPosition}>
                  <PodiumCard item={classement[2]} position={3} />
                </View>
              </View>

              {/* Liste du reste du classement (à partir du 4ème) */}
              <View style={styles.rankList}>
                {classement.slice(3).map((item, index) => (
                  <RankCard
                    key={item.utilisateur_id}
                    item={item}
                    position={index + 4}
                  />
                ))}
              </View>
            </>
          ) : (
            // Si moins de 3 utilisateurs, afficher tous dans une liste simple
            <View style={styles.rankList}>
              {classement.map((item, index) => (
                <RankCard
                  key={item.utilisateur_id}
                  item={item}
                  position={index + 1}
                />
              ))}
            </View>
          )}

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
  myPositionContainer: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  myPositionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.accent + '30',
    borderRadius: 12,
  },
  myPositionInfo: {
    marginLeft: 12,
  },
  myPositionLabel: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  myPositionValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    marginTop: 2,
  },
  classTabs: {
    maxHeight: 50,
    marginTop: 16,
  },
  classTabsContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  classTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.secondaryBackground,
  },
  classTabActive: {
    backgroundColor: COLORS.accent,
  },
  classTabText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    fontWeight: '600',
  },
  classTabTextActive: {
    color: COLORS.primaryText,
  },
  content: {
    flex: 1,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginTop: 24,
  },
  podiumPosition: {
    flex: 1,
    marginHorizontal: 4,
  },
  podiumCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  podiumCardGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
    borderRadius: 16,
  },
  podiumBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  podiumBadgeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.primaryText,
  },
  podiumAvatar: {
    position: 'relative',
    marginBottom: 8,
  },
  podiumAvatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  podiumAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  podiumMedal: {
    position: 'absolute',
    bottom: -4,
    right: -4,
  },
  podiumNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  podiumName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.primaryText,
    textAlign: 'center',
  },
  podiumPoints: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '600',
    marginTop: 4,
  },
  rankList: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  rankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryBackground,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.tertiaryBackground,
  },
  rankPosition: {
    width: 40,
    alignItems: 'center',
  },
  rankPositionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  rankAvatar: {
    marginLeft: 12,
  },
  rankAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  rankAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.tertiaryBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankInfo: {
    flex: 1,
    marginLeft: 12,
  },
  rankNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  rankName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primaryText,
  },
  rankMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedBadge: {
    marginLeft: 2,
  },
  verifiedBadgeImage: {
    width: 16,
    height: 16,
    marginLeft: 4,
    resizeMode: 'contain',
  },
  rankMetaText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginLeft: 4,
  },
  rankStats: {
    alignItems: 'flex-end',
  },
  rankPoints: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.accent,
  },
  rankPointsLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginTop: 2,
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

export default EcranClassementIntelligents;
