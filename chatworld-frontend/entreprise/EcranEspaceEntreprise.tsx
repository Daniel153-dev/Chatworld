import React from 'react';
import {
  View, Text, StyleSheet, Dimensions, Platform, StatusBar, TouchableOpacity
} from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

// J'ai remplacé l'importation de 'EcranComptesEntreprise' par 'EcranStatistiques'
import EcranStatistiques from './EcranStatistiques';
import EcranComptesInfluents from './EcranStatistiquesCollaborations';
import EcranPosterCollaboration from './EcranPosterCollaboration';
import EcranOffresCollaborations from './EcranOffresCollaborations';
import EcranInteressesOffre from './EcranInteressesOffre';
// Importation de la nouvelle page
import EcranStatistiquesAvancees from './EcranStatistiquesAvancees';
// Importation des statistiques produits
import EcranStatistiquesProduits from './EcranStatistiquesProduits';
// Importation de la page d'accueil entreprise
import EcranAccueilEntreprise from './EcranAccueilEntreprise'; 

// Le type de navigation pour s'assurer que les props sont correctes.
type TypeNavigation = {
    // Note : Il faudrait ajuster ce type si EspaceEntreprise est utilisé dans d'autres piles
    EspaceEntreprise: undefined;
    // Ajout d'EcranStatistiques au type de navigation si vous naviguez directement vers elle
    EcranStatistiques: undefined;
    // Ajout d'EcranStatistiquesAvancees
    EcranStatistiquesAvancees: undefined;
    // Ajout d'EcranStatistiquesProduits
    EcranStatistiquesProduits: undefined;
};

// Définition du type des props pour la navigation.
type Props = NativeStackScreenProps<TypeNavigation, 'EspaceEntreprise'>;

const { width } = Dimensions.get('window');

// --- COULEURS (tirées de EcranProfil.styles.js) ---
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
};

const Tab = createMaterialTopTabNavigator();

const EcranEspaceEntreprise = ({ navigation }: Props) => {
    return (
        <SafeAreaView style={styles.fullContainer}>
            {/* En-tête personnalisé avec le bouton de retour et le titre */}
            <View style={styles.header}>
                <TouchableOpacity 
                    onPress={() => navigation.goBack()} 
                    style={styles.backButton}
                >
                    <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
                </TouchableOpacity>
                <View style={styles.titleContainer}>
                    <Text style={styles.headerTitle}>Espace Professionnel</Text>
                </View>
            </View>

            <Tab.Navigator
                initialRouteName="Accueil"
                screenOptions={({ route }) => ({
                    tabBarActiveTintColor: COLORS.accent,
                    tabBarInactiveTintColor: COLORS.secondaryText,
                    tabBarPressColor: COLORS.tertiaryBackground,
                    tabBarIndicatorStyle: {
                        backgroundColor: COLORS.accent,
                        height: 3,
                    },
                    tabBarStyle: {
                        backgroundColor: COLORS.primaryBackground,
                        borderBottomWidth: 1,
                        borderBottomColor: COLORS.border,
                        elevation: 0,
                        shadowOpacity: 0,
                    },
                    tabBarLabelStyle: {
                        fontSize: 12,
                        fontWeight: 'bold',
                        textTransform: 'none',
                    },
                    tabBarScrollEnabled: true,
                    tabBarItemStyle: {
                        width: 'auto',
                        paddingHorizontal: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                    },
                    tabBarIcon: ({ focused, color }) => {
                        let iconName;
                        let IconComponent = Ionicons;

                        if (route.name === 'Accueil') {
                            iconName = focused ? 'home' : 'home-outline';
                        } else if (route.name === 'Statistiques') {
                            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
                        } else if (route.name === 'StatistiquesAvancees') {
                            iconName = focused ? 'analytics' : 'analytics-outline';
                        } else if (route.name === 'StatistiquesProduits') {
                            iconName = focused ? 'cube' : 'cube-outline';
                        } else if (route.name === 'ComptesInfluents') {
                            iconName = focused ? 'star' : 'star-outline';
                        } else if (route.name === 'PosterCollaboration') {
                            iconName = focused ? 'add-circle' : 'add-circle-outline';
                        } else if (route.name === 'OffresCollaborations') {
                            iconName = focused ? 'bulb' : 'bulb-outline';
                        } else if (route.name === 'InteressesParOffre') {
                            iconName = focused ? 'heart' : 'heart-outline';
                        } else {
                            iconName = 'help-circle-outline';
                        }
                        
                        if (iconName) {
                            return <IconComponent name={iconName as any} size={20} color={color} />;
                        }
                        return null;
                    },
                    tabBarShowIcon: true,
                    tabBarIconStyle: {
                        marginRight: 5,
                    },
                })}
            >
                {/* Page d'accueil premium entreprise */}
                <Tab.Screen
                    name="Accueil"
                    component={EcranAccueilEntreprise}
                    options={{ title: 'Accueil' }}
                />
                {/* Remplacement du composant pour la route 'Statistiques' */}
                <Tab.Screen
                    name="Statistiques"
                    component={EcranStatistiques}
                    options={{ title: 'Statistiques' }}
                />
                {/* Ajout de l'écran des statistiques avancées */}
                <Tab.Screen
                    name="StatistiquesAvancees"
                    component={EcranStatistiquesAvancees}
                    options={{ title: 'Stats Photos' }}
                />
                {/* Ajout de l'écran des statistiques produits */}
                <Tab.Screen
                    name="StatistiquesProduits"
                    component={EcranStatistiquesProduits}
                    options={{ title: 'Stats Produits' }}
                />
                <Tab.Screen
                    name="ComptesInfluents"
                    component={EcranComptesInfluents}
                    options={{ title: 'Influents' }}
                />
                <Tab.Screen
                    name="PosterCollaboration"
                    component={EcranPosterCollaboration}
                    options={{ title: 'Poster Offre' }}
                />
                <Tab.Screen
                    name="OffresCollaborations"
                    component={EcranOffresCollaborations}
                    options={{ title: 'Offres Disponibles' }}
                />
                <Tab.Screen
                    name="InteressesParOffre"
                    component={EcranInteressesOffre}
                    options={{ title: 'Mes Intérêts' }}
                />
            </Tab.Navigator>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    fullContainer: {
        flex: 1,
        backgroundColor: COLORS.primaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: COLORS.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    backButton: {
        padding: 5,
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
        paddingRight: 35,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primaryText,
    },
});

export default EcranEspaceEntreprise;
