import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, Platform, StatusBar, Modal, TouchableOpacity, RefreshControl, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

// Import de l'image locale
const CollaborationStatsImage = require('../assets/collaboration.png');

// Configuration
const { width } = Dimensions.get('window');

// Couleurs
const COLORS = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    shadowColor: '#000000',
    barChartColor: (opacity = 1) => `rgba(187, 51, 255, ${opacity})`,
    pieChartColors: ['#FF6384', '#36A2EB', '#FFA726'],
};

const timeframes = ['Jour', 'Semaine', 'Mois'];

interface PersonalCollaborationStats {
    totalOffers: number;
    totalInterests: number;
    uniqueInterestedUsers: number;
    averageInterestsPerOffer: number;
    topCountries: { country: string; count: number }[];
    genderDistribution: { male: number; female: number; other: number };
    myOffers: Array<{
        id: string;
        titre: string;
        description: string;
        image_url: string | null;
        date_creation: string;
        interests_count: number;
        unique_users_count: number;
    }>;
}

const EcranStatistiquesCollaborations = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<PersonalCollaborationStats | null>(null);
    const [selectedTimeframe, setSelectedTimeframe] = useState<string>('Semaine');
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const { user, loading: authLoading } = useAuth();

    const fetchPersonalStats = async () => {
        if (!user?.id || authLoading) {
            setStats(null);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            // 1. Récupérer mes offres
            const offersResponse = await apiClient.get('/collaborations');
            const allOffers = offersResponse.data?.data || [];
            const myOffers = allOffers.filter((offer: any) => offer.utilisateur_id === user.id);

            if (myOffers.length === 0) {
                setStats({
                    totalOffers: 0,
                    totalInterests: 0,
                    uniqueInterestedUsers: 0,
                    averageInterestsPerOffer: 0,
                    topCountries: [],
                    genderDistribution: { male: 0, female: 0, other: 0 },
                    myOffers: []
                });
                setLoading(false);
                return;
            }

            // 2. Pour chaque offre, récupérer les intéressés
            const allInterests = [];
            const myOffersWithStats = [];

            for (const offer of myOffers) {
                try {
                    const response = await apiClient.get(`/collaborations/${offer.id}/interested`);
                    const interests = response.data?.data || [];

                    allInterests.push(...interests);

                    myOffersWithStats.push({
                        id: offer.id,
                        titre: offer.titre,
                        description: offer.description,
                        image_url: offer.image_url,
                        date_creation: offer.date_creation,
                        interests_count: interests.length,
                        unique_users_count: new Set(interests.map((i: any) => i.id)).size
                    });
                } catch (error) {
                    myOffersWithStats.push({
                        id: offer.id,
                        titre: offer.titre,
                        description: offer.description,
                        image_url: offer.image_url,
                        date_creation: offer.date_creation,
                        interests_count: 0,
                        unique_users_count: 0
                    });
                }
            }

            // 3. Calculer les statistiques
            const uniqueUsers = new Set(allInterests.map((i: any) => i.id));

            const genderDistribution = { male: 0, female: 0, other: 0 };
            allInterests.forEach((interest: any) => {
                if (interest.sexe === 'homme') {
                    genderDistribution.male++;
                } else if (interest.sexe === 'femme') {
                    genderDistribution.female++;
                } else {
                    genderDistribution.other++;
                }
            });

            const countryCounts: { [key: string]: number } = {};
            allInterests.forEach((interest: any) => {
                if (interest.pays) {
                    countryCounts[interest.pays] = (countryCounts[interest.pays] || 0) + 1;
                }
            });

            const topCountries = Object.entries(countryCounts)
                .map(([country, count]) => ({ country, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

            const personalStats: PersonalCollaborationStats = {
                totalOffers: myOffers.length,
                totalInterests: allInterests.length,
                uniqueInterestedUsers: uniqueUsers.size,
                averageInterestsPerOffer: myOffers.length > 0 ? allInterests.length / myOffers.length : 0,
                topCountries,
                genderDistribution,
                myOffers: myOffersWithStats
            };

            setStats(personalStats);

        } catch (error: any) {
            console.error('❌ Erreur lors de la récupération des statistiques:', error);
            setStats(null);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchPersonalStats();
    }, [user]);

    useEffect(() => {
        fetchPersonalStats();
    }, [user, authLoading, selectedTimeframe]);

    const chartConfig = {
        backgroundColor: COLORS.secondaryBackground,
        backgroundGradientFrom: COLORS.secondaryBackground,
        backgroundGradientTo: COLORS.secondaryBackground,
        decimalPlaces: 0,
        color: COLORS.barChartColor,
        labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
        style: { borderRadius: 16 },
    };

    const renderGenderChart = () => {
        if (!stats || (stats.genderDistribution.male + stats.genderDistribution.female + stats.genderDistribution.other) === 0) {
            return <Text style={styles.noDataText}>Aucune donnée de genre disponible</Text>;
        }

        const pieData = [
            {
                name: 'Hommes',
                population: stats.genderDistribution.male,
                color: COLORS.pieChartColors[0],
                legendFontColor: COLORS.primaryText,
                legendFontSize: 14,
            },
            {
                name: 'Femmes',
                population: stats.genderDistribution.female,
                color: COLORS.pieChartColors[1],
                legendFontColor: COLORS.primaryText,
                legendFontSize: 14,
            }
        ];

        if (stats.genderDistribution.other > 0) {
            pieData.push({
                name: 'Autres',
                population: stats.genderDistribution.other,
                color: COLORS.pieChartColors[2],
                legendFontColor: COLORS.primaryText,
                legendFontSize: 14,
            });
        }

        return (
            <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Répartition par sexe des personnes intéressées</Text>
                <Text style={styles.chartSubtitle}>
                    Uniquement pour VOS offres de collaboration
                </Text>
                <PieChart
                    data={pieData}
                    width={width - 30}
                    height={220}
                    chartConfig={chartConfig}
                    accessor="population"
                    backgroundColor="transparent"
                    paddingLeft="15"
                    hasLegend={true}
                    absolute
                />
            </View>
        );
    };

    const renderCountryChart = () => {
        if (!stats || stats.topCountries.length === 0) {
            return <Text style={styles.noDataText}>Aucune donnée de pays disponible</Text>;
        }

        const data = {
            labels: stats.topCountries.map(c => c.country),
            datasets: [{ data: stats.topCountries.map(c => c.count) }],
        };

        return (
            <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Top pays des personnes intéressées</Text>
                <Text style={styles.chartSubtitle}>
                    Uniquement pour VOS offres de collaboration
                </Text>
                <BarChart
                    data={data}
                    width={width - 30}
                    height={220}
                    yAxisLabel=""
                    yAxisSuffix=""
                    chartConfig={chartConfig}
                    verticalLabelRotation={0}
                    fromZero={true}
                    showBarTops={true}
                    style={styles.barChartStyle}
                />
            </View>
        );
    };

    const renderMyOffers = () => {
        if (!stats || stats.myOffers.length === 0) {
            return (
                <View style={styles.chartContainer}>
                    <Text style={styles.chartTitle}>📋 Mes Offres de Collaboration</Text>
                    <Text style={styles.noDataText}>Vous n'avez pas encore publié d'offres de collaboration.</Text>
                </View>
            );
        }

        return (
            <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>📋 Mes Offres de Collaboration</Text>
                <Text style={styles.chartSubtitle}>
                    {stats.myOffers.length} offre{stats.myOffers.length > 1 ? 's' : ''} publiée{stats.myOffers.length > 1 ? 's' : ''}
                </Text>

                <View style={styles.offersGrid}>
                    {stats.myOffers.map((offer, index) => (
                        <View key={offer.id} style={styles.offerCard}>
                            <View style={styles.offerHeader}>
                                <View style={styles.offerRank}>
                                    <Text style={styles.offerRankText}>#{index + 1}</Text>
                                </View>
                                <View style={styles.offerStats}>
                                    <Text style={styles.offerStatText}>❤️ {offer.interests_count}</Text>
                                    <Text style={styles.offerStatText}>👥 {offer.unique_users_count}</Text>
                                </View>
                            </View>

                            {offer.image_url && (
                                <Image source={{ uri: offer.image_url }} style={styles.offerImage} />
                            )}

                            <View style={styles.offerContent}>
                                <Text style={styles.offerTitle} numberOfLines={2}>{offer.titre}</Text>
                                <Text style={styles.offerDescription} numberOfLines={2}>{offer.description}</Text>
                                <Text style={styles.offerDate}>
                                    {new Date(offer.date_creation).toLocaleDateString()}
                                </Text>
                            </View>
                        </View>
                    ))}
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingText}>Chargement de vos statistiques personnelles...</Text>
            </View>
        );
    }

    if (!user?.id) {
        return (
            <View style={styles.container}>
                <Text style={styles.pageTitle}>Mes Statistiques de Collaboration</Text>
                <Text style={styles.noDataText}>Vous devez être connecté pour voir vos statistiques.</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor={COLORS.accent}
                    colors={[COLORS.accent]}
                />
            }
        >
            <Text style={styles.pageTitle}>Mes Statistiques Personnelles de Collaboration</Text>

            <Image
                source={CollaborationStatsImage}
                style={styles.headerImage}
            />

            <TouchableOpacity onPress={() => setIsModalVisible(true)} style={styles.customPickerButton}>
                <Text style={styles.customPickerText}>{selectedTimeframe}</Text>
                <Ionicons name="caret-down" size={16} color={COLORS.primaryText} />
            </TouchableOpacity>

            <Modal
                animationType="fade"
                transparent={true}
                visible={isModalVisible}
                onRequestClose={() => setIsModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setIsModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        {timeframes.map((timeframe) => (
                            <TouchableOpacity
                                key={timeframe}
                                style={styles.modalItem}
                                onPress={() => {
                                    setSelectedTimeframe(timeframe);
                                    setIsModalVisible(false);
                                }}
                            >
                                <Text style={styles.modalItemText}>{timeframe}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>

            {stats && (stats.totalOffers > 0 || stats.totalInterests > 0) ? (
                <>
                    <View style={styles.overviewContainer}>
                        <Text style={styles.overviewTitle}>📊 Aperçu de MES collaborations</Text>
                        <Text style={styles.overviewSubtitle}>Statistiques personnelles uniquement</Text>

                        <View style={styles.statsBoxContainer}>
                            <View style={styles.statsBox}>
                                <Text style={styles.statLabel}>Mes Offres</Text>
                                <Text style={styles.statValue}>{stats.totalOffers}</Text>
                                <Text style={styles.periodLabel}>Publiées</Text>
                            </View>

                            <View style={styles.statsBox}>
                                <Text style={styles.statLabel}>Intérêts Reçus</Text>
                                <Text style={styles.statValue}>{stats.totalInterests}</Text>
                                <Text style={styles.periodLabel}>Total</Text>
                            </View>

                            <View style={styles.statsBox}>
                                <Text style={styles.statLabel}>Utilisateurs</Text>
                                <Text style={styles.statValue}>{stats.uniqueInterestedUsers}</Text>
                                <Text style={styles.periodLabel}>Intéressés</Text>
                            </View>
                        </View>

                        <View style={styles.performanceIndicator}>
                            <Text style={styles.performanceText}>
                                📈 Moyenne: {stats.averageInterestsPerOffer.toFixed(1)} intérêts par offre
                            </Text>
                        </View>
                    </View>

                    {renderMyOffers()}
                    {renderGenderChart()}
                    {renderCountryChart()}
                </>
            ) : (
                <View style={styles.noDataContainer}>
                    <Text style={styles.noDataText}>
                        {stats?.totalOffers === 0 ?
                            '📝 Vous n\'avez pas encore publié d\'offres de collaboration.\n\nCommencez par créer votre première offre pour voir vos statistiques ici !' :
                            'Aucun intérêt reçu pour vos offres pendant cette période.\n\nPatientez un peu, les utilisateurs vont bientôt découvrir vos offres !'
                        }
                    </Text>
                </View>
            )}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
        padding: 15,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 15 : 15,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        color: COLORS.secondaryText,
        fontSize: 16,
    },
    pageTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 20,
        textAlign: 'center',
    },
    headerImage: {
        width: '100%',
        height: 200,
        resizeMode: 'contain',
        marginBottom: 20,
        alignSelf: 'center',
    },
    customPickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 10,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
        marginBottom: 20,
    },
    customPickerText: {
        color: COLORS.primaryText,
        fontSize: 16,
        fontWeight: 'bold',
        marginRight: 10,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 10,
        padding: 10,
        width: '80%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    modalItem: {
        width: '100%',
        paddingVertical: 15,
        alignItems: 'center',
    },
    modalItemText: {
        color: COLORS.primaryText,
        fontSize: 18,
    },
    overviewContainer: {
        backgroundColor: COLORS.secondaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    overviewTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        textAlign: 'center',
        marginBottom: 5,
    },
    overviewSubtitle: {
        fontSize: 14,
        color: COLORS.accent,
        textAlign: 'center',
        marginBottom: 15,
        fontStyle: 'italic',
    },
    statsBoxContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    statsBox: {
        backgroundColor: COLORS.tertiaryBackground,
        borderRadius: 8,
        padding: 12,
        flex: 1,
        marginHorizontal: 3,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    statLabel: {
        fontSize: 14,
        color: COLORS.secondaryText,
        textAlign: 'center',
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.accent,
        marginTop: 5,
    },
    periodLabel: {
        fontSize: 12,
        color: COLORS.secondaryText,
        textAlign: 'center',
        marginTop: 5,
    },
    performanceIndicator: {
        backgroundColor: COLORS.primaryBackground,
        borderRadius: 8,
        padding: 10,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.accent,
    },
    performanceText: {
        fontSize: 14,
        color: COLORS.primaryText,
        textAlign: 'center',
        fontWeight: '500',
    },
    chartContainer: {
        backgroundColor: COLORS.secondaryBackground,
        padding: 15,
        borderRadius: 10,
        marginBottom: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 5,
        textAlign: 'center',
    },
    chartSubtitle: {
        fontSize: 14,
        color: COLORS.accent,
        textAlign: 'center',
        marginBottom: 15,
        fontStyle: 'italic',
    },
    barChartStyle: {
        marginVertical: 8,
        borderRadius: 16,
    },
    offersGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 5,
    },
    offerCard: {
        width: '48%',
        backgroundColor: COLORS.primaryBackground,
        borderRadius: 10,
        padding: 10,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    offerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    offerRank: {
        backgroundColor: COLORS.accent,
        borderRadius: 15,
        paddingHorizontal: 8,
        paddingVertical: 4,
        minWidth: 30,
        alignItems: 'center',
    },
    offerRankText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.primaryBackground,
    },
    offerStats: {
        flexDirection: 'row',
        gap: 5,
    },
    offerStatText: {
        fontSize: 12,
        color: COLORS.accent,
        fontWeight: 'bold',
    },
    offerImage: {
        width: '100%',
        height: 80,
        borderRadius: 6,
        marginBottom: 8,
        backgroundColor: COLORS.tertiaryBackground,
    },
    offerContent: {
        flex: 1,
    },
    offerTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 4,
        lineHeight: 18,
    },
    offerDescription: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginBottom: 6,
        lineHeight: 16,
    },
    offerDate: {
        fontSize: 10,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
    },
    noDataContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 50,
        paddingHorizontal: 20,
    },
    noDataText: {
        color: COLORS.secondaryText,
        textAlign: 'center',
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 20,
    },
});

export default EcranStatistiquesCollaborations;