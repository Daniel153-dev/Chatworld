import React from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions
} from 'react-native';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const COLORS = {
    primaryBackground: '#0a0a0a',
    secondaryBackground: '#1a1a1a',
    cardBackground: '#1e1e1e',
    primaryText: '#ffffff',
    secondaryText: '#b3b3b3',
    accent: '#8b5cf6',
    gold: '#ffd700',
    success: '#10b981',
    info: '#3b82f6',
    warning: '#f59e0b',
    border: '#374151',
    gradientStart: '#8b5cf6',
    gradientEnd: '#3b82f6',
};

const EcranAccueilEntreprise = () => {
    const features = [
        {
            id: 1,
            title: 'Statistiques Avancées',
            description: 'Analysez vos performances avec des métriques détaillées',
            icon: 'analytics',
            color: COLORS.info,
            stats: 'Engagement +45%'
        },
        {
            id: 2,
            title: 'Comptes Influents',
            description: 'Découvrez les créateurs les plus performants',
            icon: 'star',
            color: COLORS.gold,
            stats: 'Top 30 mise à jour'
        },
        {
            id: 3,
            title: 'Collaborations',
            description: 'Créez et gérez vos offres de partenariat',
            icon: 'handshake',
            color: COLORS.success,
            stats: '12 offres actives'
        },
        {
            id: 4,
            title: 'Stats Produits',
            description: 'Optimisez vos ventes avec des données précises',
            icon: 'chart-line',
            color: COLORS.warning,
            stats: 'ROI +32%'
        }
    ];

    const benefits = [
        'Analyses détaillées de votre audience',
        'Identification des tendances du marché',
        'Outils de collaboration professionnels',
        'Métriques de performance en temps réel',
        'Support client prioritaire',
        'Rapports exportables'
    ];

    const renderWelcomeHeader = () => (
        <LinearGradient
            colors={[COLORS.gradientStart, COLORS.gradientEnd]}
            style={styles.welcomeHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={styles.welcomeContent}>
                <MaterialCommunityIcons name="crown" size={48} color={COLORS.gold} />
                <Text style={styles.welcomeTitle}>Espace Premium Entreprise</Text>
                <Text style={styles.welcomeSubtitle}>
                    Boostez votre business avec des outils professionnels et des données précises
                </Text>
                <View style={styles.premiumBadge}>
                    <MaterialCommunityIcons name="shield-star" size={16} color={COLORS.gold} />
                    <Text style={styles.premiumText}>ACCÈS PREMIUM ACTIVÉ</Text>
                </View>
            </View>
        </LinearGradient>
    );

    const renderFeatureCard = (feature: any) => (
        <TouchableOpacity key={feature.id} style={styles.featureCard}>
            <View style={styles.featureHeader}>
                <View style={[styles.featureIconContainer, { backgroundColor: feature.color + '20' }]}>
                    <FontAwesome5 name={feature.icon} size={24} color={feature.color} />
                </View>
                <View style={styles.featureInfo}>
                    <Text style={styles.featureTitle}>{feature.title}</Text>
                    <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
            </View>
            <View style={styles.featureStats}>
                <Text style={styles.featureStatsText}>{feature.stats}</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.accent} />
            </View>
        </TouchableOpacity>
    );

    const renderBenefitsSection = () => (
        <View style={styles.benefitsSection}>
            <Text style={styles.sectionTitle}>Avantages Exclusifs</Text>
            <View style={styles.benefitsList}>
                {benefits.map((benefit, index) => (
                    <View key={index} style={styles.benefitItem}>
                        <MaterialCommunityIcons
                            name="check-circle"
                            size={20}
                            color={COLORS.success}
                        />
                        <Text style={styles.benefitText}>{benefit}</Text>
                    </View>
                ))}
            </View>
        </View>
    );

    const renderStatsOverview = () => (
        <View style={styles.statsOverview}>
            <Text style={styles.sectionTitle}> Aperçu de Performance</Text>
            <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                    <MaterialCommunityIcons name="eye" size={32} color={COLORS.info} />
                    <Text style={styles.statValue}>2.4M</Text>
                    <Text style={styles.statLabel}>Vues Totales</Text>
                    <Text style={styles.statGrowth}>+15%</Text>
                </View>
                <View style={styles.statCard}>
                    <MaterialCommunityIcons name="heart" size={32} color={COLORS.warning} />
                    <Text style={styles.statValue}>156K</Text>
                    <Text style={styles.statLabel}>Engagements</Text>
                    <Text style={styles.statGrowth}>+23%</Text>
                </View>
                <View style={styles.statCard}>
                    <MaterialCommunityIcons name="trending-up" size={32} color={COLORS.success} />
                    <Text style={styles.statValue}>89%</Text>
                    <Text style={styles.statLabel}>Taux de Conv.</Text>
                    <Text style={styles.statGrowth}>+8%</Text>
                </View>
                <View style={styles.statCard}>
                    <MaterialCommunityIcons name="cash" size={32} color={COLORS.gold} />
                    <Text style={styles.statValue}>€47K</Text>
                    <Text style={styles.statLabel}>Revenus</Text>
                    <Text style={styles.statGrowth}>+32%</Text>
                </View>
            </View>
        </View>
    );

    const renderQuickActions = () => (
        <View style={styles.quickActions}>
            <Text style={styles.sectionTitle}>⚡ Actions Rapides</Text>
            <View style={styles.actionsGrid}>
                <TouchableOpacity style={styles.actionButton}>
                    <MaterialCommunityIcons name="chart-line" size={28} color={COLORS.info} />
                    <Text style={styles.actionText}>Voir Stats</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <MaterialCommunityIcons name="handshake" size={28} color={COLORS.success} />
                    <Text style={styles.actionText}>Nouvelle Offre</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <MaterialCommunityIcons name="star" size={28} color={COLORS.gold} />
                    <Text style={styles.actionText}>Top Influents</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <MaterialCommunityIcons name="export" size={28} color={COLORS.accent} />
                    <Text style={styles.actionText}>Exporter</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {renderWelcomeHeader()}

            {renderStatsOverview()}

            <View style={styles.featuresSection}>
                <Text style={styles.sectionTitle}>🎯 Outils Professionnels</Text>
                {features.map(renderFeatureCard)}
            </View>

            {renderBenefitsSection()}

            {renderQuickActions()}

            <View style={styles.footer}>
                <Text style={styles.footerText}>
                    Développez votre entreprise avec ChatWorld Premium
                </Text>
                <Text style={styles.footerSubtext}>
                    Accès illimité aux outils avancés • Support 24/7 • Données en temps réel
                </Text>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
    },
    welcomeHeader: {
        padding: 24,
        borderRadius: 0,
        marginBottom: 20,
    },
    welcomeContent: {
        alignItems: 'center',
    },
    welcomeTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginTop: 16,
        textAlign: 'center',
    },
    welcomeSubtitle: {
        fontSize: 16,
        color: COLORS.primaryText,
        opacity: 0.9,
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 22,
    },
    premiumBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 215, 0, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginTop: 16,
        borderWidth: 1,
        borderColor: COLORS.gold,
    },
    premiumText: {
        color: COLORS.gold,
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 6,
    },
    statsOverview: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 16,
        textAlign: 'center',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    statCard: {
        width: (width - 60) / 2,
        backgroundColor: COLORS.cardBackground,
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginTop: 8,
    },
    statLabel: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginTop: 4,
        textAlign: 'center',
    },
    statGrowth: {
        fontSize: 12,
        color: COLORS.success,
        fontWeight: '600',
        marginTop: 4,
    },
    featuresSection: {
        padding: 20,
        paddingTop: 0,
    },
    featureCard: {
        backgroundColor: COLORS.cardBackground,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    featureHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    featureIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    featureInfo: {
        flex: 1,
    },
    featureTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        marginBottom: 4,
    },
    featureDescription: {
        fontSize: 14,
        color: COLORS.secondaryText,
        lineHeight: 20,
    },
    featureStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    featureStatsText: {
        fontSize: 14,
        color: COLORS.accent,
        fontWeight: '600',
    },
    benefitsSection: {
        padding: 20,
        paddingTop: 0,
    },
    benefitsList: {
        backgroundColor: COLORS.cardBackground,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    benefitText: {
        fontSize: 15,
        color: COLORS.primaryText,
        marginLeft: 12,
        flex: 1,
    },
    quickActions: {
        padding: 20,
        paddingTop: 0,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    actionButton: {
        width: (width - 60) / 2,
        backgroundColor: COLORS.cardBackground,
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    actionText: {
        fontSize: 14,
        color: COLORS.primaryText,
        fontWeight: '600',
        marginTop: 8,
        textAlign: 'center',
    },
    footer: {
        padding: 20,
        alignItems: 'center',
        marginBottom: 20,
    },
    footerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
        textAlign: 'center',
        marginBottom: 8,
    },
    footerSubtext: {
        fontSize: 14,
        color: COLORS.secondaryText,
        textAlign: 'center',
        lineHeight: 20,
    },
});

export default EcranAccueilEntreprise;