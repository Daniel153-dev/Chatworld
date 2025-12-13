import React, { useEffect, useState, useCallback } from 'react';
import apiClient from '../src/apiClient';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Dimensions,
    TouchableOpacity,
    SafeAreaView,
    Platform,
    StatusBar,
    Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';

// --- Import de ton image ---
const DemandeBadgeBleu = require('../assets/statt_visite_profil.png');

type Props = NativeStackScreenProps<TypeNavigation, 'MesStatistiques'>;

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    cardBackground: '#2a002a',
    shadowColor: '#000000',
};

interface ChartData {
    labels: string[];
    datasets: { data: number[] }[];
}
interface PieChartData {
    name: string;
    population: number;
    color: string;
    legendFontColor: string;
    legendFontSize: number;
}

const screenWidth = Dimensions.get('window').width;

const chartConfig = {
    backgroundGradientFrom: Colors.cardBackground,
    backgroundGradientTo: Colors.secondaryBackground,
    color: (opacity = 1) => `rgba(187, 51, 255, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    decimalPlaces: 0,
    style: { borderRadius: 15 },
    propsForDots: { r: '6', strokeWidth: '2', stroke: Colors.accent },
};

const tabs = [
    { key: 'day', label: 'Jour' },
    { key: 'week', label: 'Semaine' },
    { key: 'month', label: 'Mois' },
];

const EcranMesStatistiques = ({ navigation }: Props) => {
    const [selectedTab, setSelectedTab] = useState<'day' | 'week' | 'month'>('day');

    const [dailyViews, setDailyViews] = useState<number | null>(null);
    const [weeklyViews, setWeeklyViews] = useState<number | null>(null);
    const [monthlyViews, setMonthlyViews] = useState<number | null>(null);

    const [dailyGraphData, setDailyGraphData] = useState<ChartData | null>(null);
    const [weeklyGraphData, setWeeklyGraphData] = useState<ChartData | null>(null);
    const [ageGraphData, setAgeGraphData] = useState<ChartData | null>(null);
    const [sexeGraphData, setSexeGraphData] = useState<PieChartData[] | null>(null);
    const [paysGraphData, setPaysGraphData] = useState<PieChartData[] | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const getAuthenticatedUserId = async () => {
        try {
            const authResponse = await apiClient.verifyToken();
            if (authResponse.data?.valid && authResponse.data.user?.id) {
                return authResponse.data.user.id;
            }
            return null;
        } catch (error) {
            console.error('Erreur récupération ID utilisateur:', error);
            return null;
        }
    };

    const fetchStatistics = useCallback(async () => {
        setLoading(true);
        setError(null);
        const userId = await getAuthenticatedUserId();
        if (!userId) {
            setError("Vous devez être connecté.");
            setLoading(false);
            return;
        }
        try {
            console.log('📊 Récupération des statistiques pour userId:', userId);

            const breakdown = await apiClient.getProfileViewsBreakdown(userId);
            if (breakdown) {
                setDailyViews(breakdown.today);
                setWeeklyViews(breakdown.week);
                setMonthlyViews(breakdown.month);
            }

            const demographics = await apiClient.getProfileViewsDemographics(userId);
            if (demographics) {
                if (demographics.age && demographics.age.length > 0) {
                    setAgeGraphData({
                        labels: demographics.age.map(a => a.age_range),
                        datasets: [{ data: demographics.age.map(a => parseInt(a.count, 10)) }],
                    });
                }
                if (demographics.sexe && demographics.sexe.length > 0) {
                    setSexeGraphData(
                        demographics.sexe.map((item, idx) => ({
                            name: item.sexe || 'Inconnu',
                            population: parseInt(item.count, 10),
                            color: ['#bb33ff', '#4ecdc4', '#f7931e'][idx % 3],
                            legendFontColor: '#fff',
                            legendFontSize: 14,
                        }))
                    );
                }
                if (demographics.pays && demographics.pays.length > 0) {
                    setPaysGraphData(
                        demographics.pays.map((item, idx) => ({
                            name: item.pays || 'Inconnu',
                            population: parseInt(item.count, 10),
                            color: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7931e', '#96ceb4', '#feca57'][idx % 6],
                            legendFontColor: '#fff',
                            legendFontSize: 14,
                        }))
                    );
                }
            }
        } catch (e) {
            console.error('❌ Erreur fetchStatistics:', e);
            setError("Erreur de chargement.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStatistics();
    }, [fetchStatistics]);

    const renderContent = () => {
        if (selectedTab === 'day' && dailyViews !== null) {
            return (
                <View style={styles.chartWrapper}>
                    <Text style={styles.chartTitle}>Vues du jour : {dailyViews}</Text>
                    {dailyGraphData && (
                        <LineChart
                            data={dailyGraphData}
                            width={screenWidth * 0.9 - 20}
                            height={220}
                            chartConfig={chartConfig}
                            bezier
                            style={styles.chartStyle}
                        />
                    )}
                </View>
            );
        }
        if (selectedTab === 'week' && weeklyViews !== null) {
            return (
                <View style={styles.chartWrapper}>
                    <Text style={styles.chartTitle}>Vues de la semaine : {weeklyViews}</Text>
                    {weeklyGraphData && (
                        <BarChart
                            data={weeklyGraphData}
                            width={screenWidth * 0.9 - 20}
                            height={220}
                            chartConfig={chartConfig}
                            style={styles.chartStyle}
                            fromZero={true}
                            yAxisLabel=""
                            yAxisSuffix=""
                        />
                    )}
                </View>
            );
        }
        if (selectedTab === 'month' && monthlyViews !== null) {
            return (
                <View style={styles.chartWrapper}>
                    <Text style={styles.chartTitle}>Vues du mois : {monthlyViews}</Text>
                </View>
            );
        }
        return null;
    };

    return (
        <SafeAreaView style={styles.fullScreenContainer}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mes Statistiques</Text>
            </View>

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

            {/* Image fixée juste en dessous des onglets */}
            <Image source={DemandeBadgeBleu} style={styles.headerImage} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : loading ? (
                    <Text style={{ color: Colors.secondaryText }}>Chargement...</Text>
                ) : (
                    <>
                        {renderContent()}

                        {ageGraphData && (
                            <View style={styles.chartWrapper}>
                                <Text style={styles.chartTitle}>Répartition des âges</Text>
                                <BarChart
                                    data={ageGraphData}
                                    width={screenWidth * 0.9 - 20}
                                    height={220}
                                    chartConfig={chartConfig}
                                    style={styles.chartStyle}
                                    fromZero={true}
                                    yAxisLabel=""
                                    yAxisSuffix=""
                                />
                            </View>
                        )}

                        {sexeGraphData && (
                            <View style={styles.chartWrapper}>
                                <Text style={styles.chartTitle}>Répartition par sexe</Text>
                                <PieChart
                                    data={sexeGraphData}
                                    width={screenWidth * 0.9 - 20}
                                    height={220}
                                    chartConfig={chartConfig}
                                    accessor="population"
                                    backgroundColor="transparent"
                                    paddingLeft="15"
                                    absolute
                                    hasLegend={true}
                                />
                            </View>
                        )}

                        {paysGraphData && (
                            <View style={styles.chartWrapper}>
                                <Text style={styles.chartTitle}>Répartition par pays</Text>
                                <PieChart
                                    data={paysGraphData}
                                    width={screenWidth * 0.9 - 20}
                                    height={220}
                                    chartConfig={chartConfig}
                                    accessor="population"
                                    backgroundColor="transparent"
                                    paddingLeft="15"
                                    absolute
                                    hasLegend={true}
                                />
                            </View>
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 15,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
        textAlign: 'center',
    },
    backButton: {
        position: 'absolute',
        left: 20,
    },
    tabs: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
        backgroundColor: Colors.cardBackground,
    },
    headerImage: {
        width: '100%',
        height: 150,
        resizeMode: 'contain',
        marginBottom: 10,
        alignSelf: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    tabButton: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 20,
        backgroundColor: Colors.tertiaryBackground,
    },
    tabButtonActive: {
        backgroundColor: Colors.accent,
    },
    tabText: {
        color: Colors.secondaryText,
        fontSize: 14,
    },
    tabTextActive: {
        color: '#fff',
        fontWeight: 'bold',
    },
    scrollContent: {
        flexGrow: 1,
        alignItems: 'center',
        padding: 20,
        paddingBottom: 40,
    },
    chartWrapper: {
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 15,
        marginBottom: 20,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    chartTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 15,
    },
    chartStyle: {
        marginVertical: 8,
        borderRadius: 16,
    },
    errorText: {
        color: Colors.danger,
        textAlign: 'center',
    },
});

export default EcranMesStatistiques;
