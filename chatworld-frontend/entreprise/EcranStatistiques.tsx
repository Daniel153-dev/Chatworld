import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    View, Text, StyleSheet, Image,
    TouchableOpacity, Platform, StatusBar, ScrollView, FlatList
} from 'react-native';
import { Colors } from '../ecrans/EcranFilActu.styles';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import apiClient from '../src/apiClient';

// Props pour EcranStatistiques
type Props = {
    navigation: any;
};

// Interface pour les critères d'influenceur selon la période
const isInfluencer = (user: any, period: 'day' | 'week' | 'month'): boolean => {
    const photoViews = parseInt(user.photo_views) || 0;
    const photoComments = parseInt(user.photo_comments) || 0;
    const videoViews = parseInt(user.video_views) || 0;
    const videoComments = parseInt(user.video_comments) || 0;
    const storyViews = parseInt(user.story_views) || 0;
    const newFollowers = parseInt(user.followers_gained) || 0;

    // Critères selon la période
    let requiredCriteria: {
        photoViews: number;
        photoComments: number;
        videoViews: number;
        videoComments: number;
        storyViews: number;
        newFollowers: number;
    };

    switch (period) {
        case 'day':
            requiredCriteria = {
                photoViews: 1000,
                photoComments: 100,
                videoViews: 1000,
                videoComments: 100,
                storyViews: 1000,
                newFollowers: 2
            };
            break;
        case 'week':
            requiredCriteria = {
                photoViews: 5000,
                photoComments: 500,
                videoViews: 5000,
                videoComments: 500,
                storyViews: 5000,
                newFollowers: 4
            };
            break;
        case 'month':
            requiredCriteria = {
                photoViews: 10000,
                photoComments: 1000,
                videoViews: 10000,
                videoComments: 10000,
                storyViews: 10000,
                newFollowers: 500
            };
            break;
    }

    // L'utilisateur doit satisfaire TOUS les critères pour être influenceur
    return photoViews >= requiredCriteria.photoViews &&
           photoComments >= requiredCriteria.photoComments &&
           videoViews >= requiredCriteria.videoViews &&
           videoComments >= requiredCriteria.videoComments &&
           storyViews >= requiredCriteria.storyViews &&
           newFollowers >= requiredCriteria.newFollowers;
};

// Interface pour les utilisateurs influenceurs
interface InfluencerUser {
    id: string;
    pseudo: string;
    prenom?: string;
    nom?: string;
    photo_profil?: string;
    badge_verified: boolean;
    is_pro: boolean;
    story_views: number;
    photo_comments: number;
    video_comments: number;
    photo_views: number;
    video_views: number;
    followers_gained: number;
    total_engagement: number;
    consistent_weeks?: number; // Nombre de semaines consécutives où les critères sont respectés
}

// Interface pour les influenceurs consistants
interface ConsistentInfluencer extends InfluencerUser {
    consistent_weeks: number;
    average_engagement: number;
    streak_status: 'active' | 'inactive';
}

// Composant de barre dynamique horizontale
type DynamicBarProps = {
    label: string;
    value: number;
    maxValue: number;
    color: string;
    showValue?: boolean;
};

const DynamicBar: React.FC<DynamicBarProps> = ({ label, value, maxValue, color, showValue = false }) => {
    const percent = maxValue > 0 ? (value / maxValue) * 100 : 0;
    return (
        <View style={styles.dynamicBarContainer}>
            <View style={styles.dynamicBarHeader}>
                <Text style={styles.dynamicBarLabel}>{label}</Text>
                {showValue && (
                    <Text style={styles.dynamicBarValue}>{value.toLocaleString()}</Text>
                )}
            </View>
            <View style={styles.dynamicBarTrack}>
                <View style={[styles.dynamicBarFill, { width: `${percent}%`, backgroundColor: color }]} />
            </View>
        </View>
    );
};

// Composant grille adaptative pour les stats
interface AdaptiveStatsGridProps {
    items: Array<{
        label: string;
        value: number;
        icon: string;
        color: string;
    }>;
}

const AdaptiveStatsGrid: React.FC<AdaptiveStatsGridProps> = ({ items }) => {
    const itemWidth = items.length > 0 ? Math.floor(100 / items.length) : 100;
    return (
        <View style={styles.adaptiveGridContainer}>
            {items.map((item, idx) => (
                <View
                    key={idx}
                    style={[
                        styles.adaptiveGridItem,
                        { width: `${itemWidth}%` }
                    ]}
                >
                    <View style={[styles.adaptiveGridIcon, { backgroundColor: item.color + '20' }]}>
                        <Ionicons name={item.icon as any} size={24} color={item.color} />
                    </View>
                    <Text style={styles.adaptiveGridValue}>
                        {item.value.toLocaleString()}
                    </Text>
                    <Text style={styles.adaptiveGridLabel} numberOfLines={2}>
                        {item.label}
                    </Text>
                </View>
            ))}
        </View>
    );
};

// Composant de ranking avec barres horizontales
interface RankingListProps {
    title: string;
    data: InfluencerUser[];
    valueKey: keyof InfluencerUser;
    color: string;
    icon: string;
    maxItems?: number;
}

// Composant pour un item de ranking d'influenceur
interface InfluencerRankItemProps {
    item: InfluencerUser;
    index: number;
    valueKey: keyof InfluencerUser;
    maxValue: number;
    color: string;
}

const InfluencerRankItem: React.FC<InfluencerRankItemProps> = ({ item, index, valueKey, maxValue, color }) => {
    const navigation = React.useContext(NavigationContext);

    const handlePress = () => {
        if (navigation) {
            navigation.navigate('AutreProfilUtilisateur', {
                userId: item.id
            });
        }
    };

    return (
        <TouchableOpacity style={styles.rankingItem} onPress={handlePress}>
            <View style={styles.rankingRank}>
                <Text style={styles.rankingRankText}>{index + 1}</Text>
            </View>
            <View style={styles.influencerProfileContainer}>
                <View style={styles.influencerImageContainer}>
                    {/* Vérifier si l'URL est valide, sinon utiliser l'image par défaut */}
                    {item.photo_profil &&
                     item.photo_profil !== 'https://via.placeholder.com/100' &&
                     item.photo_profil.trim() !== '' &&
                     (item.photo_profil.startsWith('http') || item.photo_profil.startsWith('https')) ? (
                        <Image
                            source={{ uri: item.photo_profil }}
                            style={styles.influencerAvatar}
                            defaultSource={require('../assets/default.png')}
                            onError={(e) => console.log("ERREUR CHARGEMENT IMAGE PROFIL:", item.id, e.nativeEvent.error)}
                        />
                    ) : (
                        <Image source={require('../assets/default.png')} style={styles.influencerAvatar} />
                    )}
                    {item.badge_verified && (
                        <Image source={require('../assets/badge_bleu.png')} style={styles.verifiedBadgeImage} />
                    )}
                </View>
                <View style={styles.influencerInfoContainer}>
                    <View style={styles.influencerNameContainer}>
                        <Text style={styles.influencerName} numberOfLines={1}>
                            {item.prenom && item.nom ? `${item.prenom} ${item.nom}` : item.pseudo}
                        </Text>
                        {item.is_pro && (
                            <MaterialIcons name="star" size={14} color={Colors.accent} style={styles.proIconInline} />
                        )}
                    </View>
                    <DynamicBar
                        label=""
                        value={item[valueKey] as number}
                        maxValue={maxValue}
                        color={color}
                        showValue={true}
                    />
                </View>
            </View>
        </TouchableOpacity>
    );
};

const NavigationContext = React.createContext<any>(null);

const RankingList: React.FC<RankingListProps> = ({ title, data, valueKey, color, icon, maxItems = 10 }) => {
    const sortedData = [...data]
        .sort((a, b) => (b[valueKey] as number) - (a[valueKey] as number))
        .slice(0, maxItems)
        .filter(item => (item[valueKey] as number) > 0);
    const maxValue = sortedData.length > 0 ? Math.max(...sortedData.map(item => item[valueKey] as number)) : 1;

    if (sortedData.length === 0) {
        return (
            <View style={styles.rankingContainer}>
                <Text style={styles.rankingTitle}>
                    <Ionicons name={icon as any} size={18} color={color} />
                    {' '}{title}
                </Text>
                <Text style={styles.noDataText}>Aucune donnée disponible</Text>
            </View>
        );
    }

    return (
        <View style={styles.rankingContainer}>
            <Text style={styles.rankingTitle}>
                <Ionicons name={icon as any} size={18} color={color} />
                {' '}{title} (Top {sortedData.length})
            </Text>
            <FlatList
                data={sortedData}
                scrollEnabled={false}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => (
                    <InfluencerRankItem
                        item={item}
                        index={index}
                        valueKey={valueKey}
                        maxValue={maxValue}
                        color={color}
                    />
                )}
                ItemSeparatorComponent={() => <View style={styles.rankingSeparator} />}
            />
        </View>
    );
};

const tabs = [
    { key: 'day', label: 'Jour', icon: 'today' },
    { key: 'week', label: 'Semaine', icon: 'date-range' },
    { key: 'month', label: 'Mois', icon: 'calendar-today' }
];

const EcranStatistiques = ({ navigation }: Props) => {
    const [statsError, setStatsError] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [userStats, setUserStats] = useState<any>(null);
    const [selectedTab, setSelectedTab] = useState<'day' | 'week' | 'month'>('day');
    const [influencers, setInfluencers] = useState<InfluencerUser[]>([]);
    const [consistentInfluencers, setConsistentInfluencers] = useState<ConsistentInfluencer[]>([]);
    const [stats, setStats] = useState({
        totalUsers: 0,
        verifiedUsers: 0,
        proUsers: 0,
        totalEngagement: 0,
        consistentInfluencers: 0,
    });
    const [loading, setLoading] = useState(true);
    const [loadingConsistent, setLoadingConsistent] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const USERS_PER_PAGE = 10;

    // Récupérer l'ID utilisateur connecté
    useEffect(() => {
        const getUserId = async () => {
            try {
                const id = await AsyncStorage.getItem('userId');
                if (id) setUserId(id);
            } catch (e) {
                setStatsError("Impossible de récupérer l'ID utilisateur.");
            }
        };
        getUserId();
    }, []);

    // Charger les stats utilisateur
    useEffect(() => {
        if (!userId) return;
        const fetchStats = async () => {
            try {
                const res = await apiClient.get(`/stats/user/${userId}`);
                if (res.data?.success && res.data?.data) {
                    setUserStats(res.data.data);
                }
            } catch (e) {
                setStatsError("Erreur de chargement des statistiques utilisateur.");
            }
        };
        fetchStats();
    }, [userId]);

    // Charger les influenceurs
    useEffect(() => {
        setLoading(true);
        setError(null);
        const fetchInfluencers = async () => {
            try {
                const timeframe = selectedTab === 'day' ? 'daily' : selectedTab === 'week' ? 'weekly' : 'monthly';
                const res = await apiClient.get(`/stats/influencers?period=${timeframe}`);
                let influencersData = [];
                if (res.data?.success && res.data?.data) {
                    influencersData = res.data.data;
                } else if (Array.isArray(res.data)) {
                    influencersData = res.data;
                }
                if (influencersData && influencersData.length > 0) {
                    // Filtrer seulement les vrais influenceurs selon nos critères et la période
                    const validInfluencers = influencersData.filter((user: any) => isInfluencer(user, selectedTab));

                    const processedInfluencers = validInfluencers.map((user: any) => ({
                        id: user.id || Math.random().toString(),
                        pseudo: user.username || `${user.prenom || 'User'}_${user.nom || user.id}`,
                        prenom: user.prenom || null,
                        nom: user.nom || null,
                        photo_profil: user.photo_profil || user.photo || null,
                        badge_verified: user.badge_verified || false,
                        is_pro: user.is_pro || false,
                        story_views: parseInt(user.story_views) || 0,
                        photo_comments: parseInt(user.photo_comments) || 0,
                        video_comments: parseInt(user.video_comments) || 0,
                        photo_views: parseInt(user.photo_views) || 0,
                        video_views: parseInt(user.video_views) || 0,
                        followers_gained: parseInt(user.followers_gained) || 0,
                        total_engagement: (parseInt(user.story_views) || 0) +
                                        (parseInt(user.photo_comments) || 0) +
                                        (parseInt(user.video_comments) || 0) +
                                        (parseInt(user.photo_views) || 0) +
                                        (parseInt(user.video_views) || 0) +
                                        (parseInt(user.followers_gained) || 0),
                    }));
                    setInfluencers(processedInfluencers);
                    setStats({
                        totalUsers: processedInfluencers.length,
                        verifiedUsers: processedInfluencers.filter((u: InfluencerUser) => u.badge_verified).length,
                        proUsers: processedInfluencers.filter((u: InfluencerUser) => u.is_pro).length,
                        totalEngagement: processedInfluencers.reduce((acc: number, u: InfluencerUser) => acc + u.total_engagement, 0),
                        consistentInfluencers: consistentInfluencers.length,
                    });
                } else {
                    setInfluencers([]);
                    setStats({
                        totalUsers: 0,
                        verifiedUsers: 0,
                        proUsers: 0,
                        totalEngagement: 0,
                        consistentInfluencers: 0,
                    });
                    setError("Aucun influenceur trouvé pour cette période.");
                }
            } catch (e) {
                setError("Erreur de chargement des statistiques.");
                setInfluencers([]);
                setStats({
                    totalUsers: 0,
                    verifiedUsers: 0,
                    proUsers: 0,
                    totalEngagement: 0,
                    consistentInfluencers: 0,
                });
            } finally {
                setLoading(false);
            }
        };
        fetchInfluencers();
    }, [selectedTab, userId]);

    // Charger les influenceurs consistants (3 semaines+)
    useEffect(() => {
        setLoadingConsistent(true);
        const fetchConsistentInfluencers = async () => {
            try {
                const res = await apiClient.get('/stats/consistent-influencers?weeks=3');
                let consistentData = [];
                if (res.data?.success && res.data?.data) {
                    consistentData = res.data.data;
                } else if (Array.isArray(res.data)) {
                    consistentData = res.data;
                }

                if (consistentData && consistentData.length > 0) {
                    const processedConsistent = consistentData.map((user: any) => ({
                        id: user.id || Math.random().toString(),
                        pseudo: user.username || `${user.prenom || 'User'}_${user.nom || user.id}`,
                        prenom: user.prenom || null,
                        nom: user.nom || null,
                        photo_profil: user.photo_profil || user.photo || null,
                        badge_verified: user.badge_verified || false,
                        is_pro: user.is_pro || false,
                        story_views: parseInt(user.story_views) || 0,
                        photo_comments: parseInt(user.photo_comments) || 0,
                        video_comments: parseInt(user.video_comments) || 0,
                        photo_views: parseInt(user.photo_views) || 0,
                        video_views: parseInt(user.video_views) || 0,
                        followers_gained: parseInt(user.followers_gained) || 0,
                        total_engagement: (parseInt(user.story_views) || 0) +
                                        (parseInt(user.photo_comments) || 0) +
                                        (parseInt(user.video_comments) || 0) +
                                        (parseInt(user.photo_views) || 0) +
                                        (parseInt(user.video_views) || 0) +
                                        (parseInt(user.followers_gained) || 0),
                        consistent_weeks: parseInt(user.consistent_weeks) || 3,
                        average_engagement: parseInt(user.average_engagement) || 0,
                        streak_status: (user.streak_status || 'active') as 'active' | 'inactive'
                    }));
                    setConsistentInfluencers(processedConsistent);
                } else {
                    setConsistentInfluencers([]);
                }
            } catch (e) {
                console.log("Erreur lors du chargement des influenceurs consistants:", e);
                setConsistentInfluencers([]);
            } finally {
                setLoadingConsistent(false);
            }
        };
        fetchConsistentInfluencers();
    }, [userId]);

    // Fonctions utilitaires pour la pagination
    const getCurrentPageUsers = () => influencers.slice((currentPage-1)*USERS_PER_PAGE, currentPage*USERS_PER_PAGE);
    const getTotalPages = () => Math.ceil(influencers.length / USERS_PER_PAGE);
    const goToPrevPage = () => setCurrentPage((p) => Math.max(1, p-1));
    const goToNextPage = () => setCurrentPage((p) => Math.min(getTotalPages(), p+1));

    const renderInfluencerCard = ({ item }: { item: InfluencerUser }) => {
        const handleCardPress = () => {
            navigation.navigate('AutreProfilUtilisateur', {
                userId: item.id
            });
        };

        return (
            <TouchableOpacity style={styles.influencerCard} onPress={handleCardPress}>
                <View style={styles.influencerHeader}>
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatarWrapper}>
                            {/* Vérifier si l'URL est valide, sinon utiliser l'image par défaut */}
                            {item.photo_profil &&
                             item.photo_profil !== 'https://via.placeholder.com/100' &&
                             item.photo_profil.trim() !== '' &&
                             (item.photo_profil.startsWith('http') || item.photo_profil.startsWith('https')) ? (
                                <Image
                                    source={{ uri: item.photo_profil }}
                                    style={styles.avatar}
                                    defaultSource={require('../assets/default.png')}
                                    onError={(e) => console.log("ERREUR CHARGEMENT IMAGE PROFIL CARD:", item.id, e.nativeEvent.error)}
                                />
                            ) : (
                                <Image source={require('../assets/default.png')} style={styles.avatar} />
                            )}
                            {item.badge_verified && (
                                <Image source={require('../assets/badge_bleu.png')} style={styles.verifiedBadge} />
                            )}
                        </View>
                        <View style={styles.userInfo}>
                            <View style={styles.pseudoContainer}>
                                <Text style={styles.fullName} numberOfLines={1}>
                                    {item.prenom && item.nom ? `${item.prenom} ${item.nom}` : item.pseudo}
                                </Text>
                                {item.is_pro && (
                                    <MaterialIcons name="star" size={14} color={Colors.accent} style={styles.proIcon} />
                                )}
                            </View>
                            <Text style={styles.engagement}>{item.total_engagement.toLocaleString()} engagements</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderGlobalStats = () => (
        <View style={styles.globalStatsContainer}>
            <View style={styles.globalStatCard}>
                <Ionicons name="people-outline" size={24} color={Colors.accent} />
                <Text style={styles.globalStatValue}>{stats.totalUsers}</Text>
                <Text style={styles.globalStatLabel}>Influenceurs</Text>
            </View>
            <View style={styles.globalStatCard}>
                <MaterialIcons name="verified" size={24} color={Colors.verifiedBadge} />
                <Text style={styles.globalStatValue}>{stats.verifiedUsers}</Text>
                <Text style={styles.globalStatLabel}>Certifiés</Text>
            </View>
            <View style={styles.globalStatCard}>
                <FontAwesome5 name="crown" size={20} color={Colors.accent} />
                <Text style={styles.globalStatValue}>{stats.proUsers}</Text>
                <Text style={styles.globalStatLabel}>Comptes Pro</Text>
            </View>
            <View style={styles.globalStatCard}>
                <FontAwesome5 name="fire" size={20} color="#ff4757" />
                <Text style={styles.globalStatValue}>{consistentInfluencers.length}</Text>
                <Text style={styles.globalStatLabel}>Consistants</Text>
            </View>
        </View>
    );

    return (
        <NavigationContext.Provider value={navigation}>
            <View style={styles.fullScreenContainer}>
                <View style={styles.tabs}>
                    {tabs.map(tab => (
                        <TouchableOpacity
                            key={tab.key}
                            style={[
                                styles.tabButton,
                                selectedTab === tab.key && styles.tabButtonActive,
                            ]}
                            onPress={() => setSelectedTab(tab.key as 'day' | 'week' | 'month')}
                        >
                            <MaterialIcons
                                name={tab.icon as any}
                                size={18}
                                color={selectedTab === tab.key ? '#fff' : Colors.secondaryText}
                            />
                            <Text
                                style={[
                                    styles.tabText,
                                    selectedTab === tab.key && styles.tabTextActive,
                                ]}
                            >
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <ScrollView style={styles.scrollContainer}>
                    {statsError && (
                        <View style={{ backgroundColor: Colors.danger, borderRadius: 12, margin: 10, padding: 16 }}>
                            <Text style={{ color: Colors.primaryText, fontWeight: 'bold' }}>Erreur : {statsError}</Text>
                        </View>
                    )}
                    {userStats && !statsError && (
                        <View style={{ backgroundColor: Colors.secondaryBackground, borderRadius: 12, margin: 10, padding: 16 }}>
                            <Text style={{ fontSize: 20, fontWeight: 'bold', color: Colors.accent, marginBottom: 8 }}>Statistiques réelles (base de données)</Text>
                            <Text style={{ color: Colors.primaryText }}>Photos publiées : {userStats.photos_count}</Text>
                            <Text style={{ color: Colors.primaryText }}>Vues photos : {userStats.total_photo_views}</Text>
                            <Text style={{ color: Colors.primaryText }}>Commentaires photos : {userStats.photo_comments}</Text>
                            <Text style={{ color: Colors.primaryText }}>Vidéos publiées : {userStats.videos_count}</Text>
                            <Text style={{ color: Colors.primaryText }}>Vues vidéos : {userStats.total_video_views}</Text>
                            <Text style={{ color: Colors.primaryText }}>Commentaires vidéos : {userStats.video_comments}</Text>
                            <Text style={{ color: Colors.primaryText }}>Stories publiées : {userStats.stories_count}</Text>
                            <Text style={{ color: Colors.primaryText }}>Vues stories : {userStats.total_story_views}</Text>
                            <Text style={{ color: Colors.primaryText }}>Followers gagnés : {userStats.new_followers}</Text>
                            <Text style={{ color: Colors.primaryText }}>Votes reçus : {userStats.votes_received}</Text>
                        </View>
                    )}
                    <Text style={styles.headerTitle}>Statistiques des Influenceurs</Text>
                    <Text style={styles.headerSubtitle}>Analysez les performances des utilisateurs actifs</Text>
                    {error ? (
                        <Text style={styles.errorText}>{error}</Text>
                    ) : loading ? (
                        <Text style={styles.loadingText}>Chargement...</Text>
                    ) : (
                        <>
                            {renderGlobalStats()}
                            <AdaptiveStatsGrid
                                items={[
                                    {
                                        label: 'Total Vues Stories',
                                        value: influencers.reduce((sum, u) => sum + u.story_views, 0),
                                        icon: 'eye',
                                        color: Colors.accent
                                    },
                                    {
                                        label: 'Total Engagement',
                                        value: influencers.reduce((sum, u) => sum + u.total_engagement, 0),
                                        icon: 'trending-up',
                                        color: Colors.accent
                                    },
                                    {
                                        label: 'Nouveaux Followers',
                                        value: influencers.reduce((sum, u) => sum + u.followers_gained, 0),
                                        icon: 'people',
                                        color: Colors.accent
                                    },
                                    {
                                        label: 'Vues Vidéos',
                                        value: influencers.reduce((sum, u) => sum + u.video_views, 0),
                                        icon: 'play',
                                        color: Colors.accent
                                    }
                                ]}
                            />
                            <RankingList
                                title="Vues Stories"
                                data={influencers}
                                valueKey="story_views"
                                color={Colors.accent}
                                icon="eye"
                                maxItems={8}
                            />
                            <RankingList
                                title="Engagement Total"
                                data={influencers}
                                valueKey="total_engagement"
                                color={Colors.accent}
                                icon="trending-up"
                                maxItems={8}
                            />
                            <RankingList
                                title="Nouveaux Followers"
                                data={influencers}
                                valueKey="followers_gained"
                                color={Colors.accent}
                                icon="people"
                                maxItems={8}
                            />
                            <RankingList
                                title="Vues Vidéos"
                                data={influencers}
                                valueKey="video_views"
                                color={Colors.accent}
                                icon="play"
                                maxItems={8}
                            />
                            <View style={styles.influencersSection}>
                                <Text style={styles.sectionTitle}>
                                    <FontAwesome5 name="star" size={18} color={Colors.accent} />
                                    {' '}Top Influenceurs ({influencers.length} total)
                                </Text>
                                <View style={styles.paginatedGrid}>
                                    {getCurrentPageUsers().map((item) => renderInfluencerCard({ item }))}
                                </View>
                                {getTotalPages() > 1 && (
                                    <View style={styles.paginationControls}>
                                        <TouchableOpacity
                                            style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]}
                                            onPress={goToPrevPage}
                                            disabled={currentPage === 1}
                                        >
                                            <Ionicons name="chevron-back" size={20} color={currentPage === 1 ? Colors.secondaryText : Colors.accent} />
                                            <Text style={[styles.paginationButtonText, currentPage === 1 && styles.paginationButtonTextDisabled]}>
                                                Précédent
                                            </Text>
                                        </TouchableOpacity>
                                        <View style={styles.paginationInfo}>
                                            <Text style={styles.paginationText}>
                                                Page {currentPage} sur {getTotalPages()}
                                            </Text>
                                            <Text style={styles.paginationSubText}>
                                                {((currentPage - 1) * USERS_PER_PAGE) + 1}-{Math.min(currentPage * USERS_PER_PAGE, influencers.length)} de {influencers.length}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            style={[styles.paginationButton, currentPage === getTotalPages() && styles.paginationButtonDisabled]}
                                            onPress={goToNextPage}
                                            disabled={currentPage === getTotalPages()}
                                        >
                                            <Text style={[styles.paginationButtonText, currentPage === getTotalPages() && styles.paginationButtonTextDisabled]}>
                                                Suivant
                                            </Text>
                                            <Ionicons name="chevron-forward" size={20} color={currentPage === getTotalPages() ? Colors.secondaryText : Colors.accent} />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>

                            {/* Section des Influenceurs Consistants */}
                            <View style={styles.consistentSection}>
                                <Text style={styles.consistentSectionTitle}>
                                    <FontAwesome5 name="fire" size={18} color="#ff4757" />
                                    {' '}Influenceurs Consistants (3+ semaines)
                                </Text>
                                <Text style={styles.consistentSectionSubtitle}>
                                    Utilisateurs qui respectent les critères depuis au moins 3 semaines
                                </Text>

                                {loadingConsistent ? (
                                    <Text style={styles.loadingText}>Chargement des influenceurs consistants...</Text>
                                ) : consistentInfluencers.length === 0 ? (
                                    <View style={styles.noConsistentContainer}>
                                        <Ionicons name="information-circle" size={24} color={Colors.secondaryText} />
                                        <Text style={styles.noConsistentText}>
                                            Aucun influenceur n'a maintenu ses performances durant 3 semaines consécutives
                                        </Text>
                                    </View>
                                ) : (
                                    <View style={styles.consistentGrid}>
                                        {consistentInfluencers.slice(0, 6).map((item, index) => (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={styles.consistentCard}
                                                onPress={() => navigation.navigate('AutreProfilUtilisateur', {
                                                    userId: item.id
                                                })}
                                            >
                                                <View style={styles.consistentRank}>
                                                    <Text style={styles.consistentRankText}>{index + 1}</Text>
                                                </View>

                                                <View style={styles.consistentProfileContainer}>
                                                    <View style={styles.consistentImageContainer}>
                                                        {/* Vérifier si l'URL est valide, sinon utiliser l'image par défaut */}
                                                        {item.photo_profil &&
                                                         item.photo_profil !== 'https://via.placeholder.com/100' &&
                                                         item.photo_profil.trim() !== '' &&
                                                         (item.photo_profil.startsWith('http') || item.photo_profil.startsWith('https')) ? (
                                                            <Image
                                                                source={{ uri: item.photo_profil }}
                                                                style={styles.consistentAvatar}
                                                                defaultSource={require('../assets/default.png')}
                                                                onError={(e) => console.log("ERREUR CHARGEMENT IMAGE PROFIL CONSISTENT:", item.id, e.nativeEvent.error)}
                                                            />
                                                        ) : (
                                                            <Image source={require('../assets/default.png')} style={styles.consistentAvatar} />
                                                        )}
                                                        {item.badge_verified && (
                                                            <Image source={require('../assets/badge_bleu.png')} style={styles.consistentBadge} />
                                                        )}
                                                        <View style={[styles.streakIndicator, {
                                                            backgroundColor: item.streak_status === 'active' ? '#2ed573' : '#ff4757'
                                                        }]} />
                                                    </View>

                                                    <View style={styles.consistentInfo}>
                                                        <View style={styles.consistentNameContainer}>
                                                            <Text style={styles.consistentName} numberOfLines={1}>
                                                                {item.prenom && item.nom ? `${item.prenom} ${item.nom}` : item.pseudo}
                                                            </Text>
                                                            {item.is_pro && (
                                                                <MaterialIcons name="star" size={12} color={Colors.accent} />
                                                            )}
                                                        </View>
                
                                                        <View style={styles.consistentStats}>
                                                            <View style={styles.consistentStatItem}>
                                                                <FontAwesome5 name="fire" size={10} color="#ff4757" />
                                                                <Text style={styles.consistentStatText}>{item.consistent_weeks} sem.</Text>
                                                            </View>
                                                            <View style={styles.consistentStatItem}>
                                                                <Ionicons name="trending-up" size={10} color={Colors.accent} />
                                                                <Text style={styles.consistentStatText}>{item.average_engagement}</Text>
                                                            </View>
                                                        </View>
                                                    </View>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}

                                {consistentInfluencers.length > 6 && (
                                    <TouchableOpacity style={styles.seeMoreButton}>
                                        <Text style={styles.seeMoreText}>
                                            Voir tous les {consistentInfluencers.length} influenceurs consistants
                                        </Text>
                                        <Ionicons name="chevron-forward" size={16} color={Colors.accent} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </>
                    )}
                </ScrollView>
            </View>
        </NavigationContext.Provider>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    tabs: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        marginBottom: 8,
    },
    headerSubtitle: {
        fontSize: 16,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 22,
    },
    tabButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: Colors.tertiaryBackground,
        gap: 6,
    },
    tabButtonActive: {
        backgroundColor: Colors.accent,
    },
    tabText: {
        color: Colors.secondaryText,
        fontSize: 14,
        fontWeight: '500',
    },
    tabTextActive: {
        color: '#fff',
        fontWeight: 'bold',
    },
    scrollContainer: {
        flex: 1,
    },
    influencerCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 15,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: 10,
    },
    influencerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    avatarContainer: {
        marginRight: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    defaultAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.tertiaryBackground,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userInfo: {
        flex: 1,
    },
    pseudoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    pseudo: {
        fontSize: 12,
        color: Colors.secondaryText,
        marginBottom: 4,
    },
    verifiedIcon: {
        marginLeft: 6,
    },
    proIcon: {
        marginLeft: 4,
    },
    engagement: {
        fontSize: 12,
        color: Colors.secondaryText,
    },
    statsContainer: {
        marginTop: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    statItem: {
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        padding: 8,
        borderRadius: 6,
        flex: 1,
        marginHorizontal: 2,
    },
    statLabel: {
        fontSize: 9,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 3,
    },
    statValue: {
        fontSize: 11,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        marginTop: 2,
    },
    loadingText: {
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 50,
    },
    errorText: {
        color: Colors.danger,
        textAlign: 'center',
        marginTop: 50,
    },
    paginatedGrid: {
        gap: 15,
    },
    paginationControls: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        paddingHorizontal: 10,
    },
    paginationButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: Colors.accent,
        gap: 5,
    },
    paginationButtonDisabled: {
        backgroundColor: Colors.tertiaryBackground,
        borderColor: Colors.border,
    },
    paginationButtonText: {
        color: Colors.accent,
        fontSize: 14,
        fontWeight: '600',
    },
    paginationButtonTextDisabled: {
        color: Colors.secondaryText,
    },
    paginationInfo: {
        alignItems: 'center',
        flex: 1,
        paddingHorizontal: 10,
    },
    paginationText: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: '600',
    },
    paginationSubText: {
        color: Colors.secondaryText,
        fontSize: 12,
        marginTop: 2,
    },
    dynamicBarContainer: {
        marginBottom: 15,
    },
    dynamicBarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    dynamicBarLabel: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: '500',
        flex: 1,
    },
    dynamicBarValue: {
        color: Colors.accent,
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 10,
    },
    dynamicBarTrack: {
        height: 8,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 4,
        overflow: 'hidden',
    },
    dynamicBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    adaptiveGridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 20,
        paddingHorizontal: 5,
    },
    adaptiveGridItem: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    adaptiveGridIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    adaptiveGridValue: {
        color: Colors.primaryText,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 5,
    },
    adaptiveGridLabel: {
        color: Colors.secondaryText,
        fontSize: 12,
        textAlign: 'center',
        lineHeight: 16,
    },
    rankingContainer: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    rankingTitle: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 15,
        textAlign: 'center',
    },
    rankingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
    },
    rankingRank: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: Colors.accent,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    rankingRankText: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '600',
    },
    rankingUser: {
        flex: 1,
    },
    rankingUserInfo: {
        marginBottom: 5,
    },
    rankingUserName: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: '500',
    },
    rankingSeparator: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: 5,
    },
    noDataText: {
        color: Colors.secondaryText,
        fontSize: 14,
        textAlign: 'center',
        fontStyle: 'italic',
        paddingVertical: 20,
    },
    globalStatsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
        paddingHorizontal: 10,
    },
    globalStatCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        flex: 1,
        marginHorizontal: 5,
    },
    globalStatValue: {
        color: Colors.primaryText,
        fontSize: 20,
        fontWeight: '700',
        marginVertical: 5,
    },
    globalStatLabel: {
        color: Colors.secondaryText,
        fontSize: 12,
    },
    sectionTitle: {
        color: Colors.primaryText,
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 15,
        textAlign: 'left',
    },
    influencersSection: {
        marginBottom: 30,
    },
    avatarWrapper: {
        position: 'relative',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
    },
    fullName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 2,
    },
    influencerProfileContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    influencerImageContainer: {
        position: 'relative',
        marginRight: 15,
    },
    influencerAvatar: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
    },
    verifiedBadgeImage: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 16,
        height: 16,
        borderRadius: 8,
    },
    influencerInfoContainer: {
        flex: 1,
    },
    influencerNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    influencerName: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primaryText,
        marginRight: 4,
    },
    influencerPseudo: {
        fontSize: 12,
        color: Colors.secondaryText,
        marginBottom: 8,
    },
    proIconInline: {
        marginLeft: 4,
    },
    consistentSection: {
        marginBottom: 30,
        marginHorizontal: 10,
    },
    consistentSectionTitle: {
        color: Colors.primaryText,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 5,
        textAlign: 'center',
    },
    consistentSectionSubtitle: {
        color: Colors.secondaryText,
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
    },
    noConsistentContainer: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    noConsistentText: {
        color: Colors.secondaryText,
        fontSize: 14,
        textAlign: 'center',
        marginTop: 10,
        lineHeight: 20,
    },
    consistentGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    consistentCard: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 12,
        marginBottom: 15,
        width: '48%',
        borderWidth: 1,
        borderColor: Colors.border,
        position: 'relative',
    },
    consistentRank: {
        position: 'absolute',
        top: -8,
        right: -8,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#ff4757',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    consistentRankText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: '700',
    },
    consistentProfileContainer: {
        alignItems: 'center',
    },
    consistentImageContainer: {
        position: 'relative',
        marginBottom: 8,
    },
    consistentAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    consistentBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 16,
        height: 16,
        borderRadius: 8,
    },
    streakIndicator: {
        position: 'absolute',
        top: -2,
        left: -2,
        width: 12,
        height: 12,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: Colors.secondaryBackground,
    },
    consistentInfo: {
        alignItems: 'center',
        width: '100%',
    },
    consistentNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    consistentName: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.primaryText,
        marginRight: 4,
        textAlign: 'center',
    },
    consistentPseudo: {
        fontSize: 11,
        color: Colors.secondaryText,
        marginBottom: 6,
        textAlign: 'center',
    },
    consistentStats: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
    },
    consistentStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 10,
    },
    consistentStatText: {
        fontSize: 10,
        color: Colors.primaryText,
        marginLeft: 3,
        fontWeight: '500',
    },
    seeMoreButton: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 12,
        padding: 15,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.accent,
        marginTop: 10,
    },
    seeMoreText: {
        color: Colors.accent,
        fontSize: 14,
        fontWeight: '600',
        marginRight: 8,
    },
});

export default EcranStatistiques;