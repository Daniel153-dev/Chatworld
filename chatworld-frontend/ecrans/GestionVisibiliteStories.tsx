import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Image, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import apiClient from '../src/apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { getProfilePhotoSource } from '../utils/profilePhotoUtils';

const badgeBleu = require('../assets/badge_bleu.png');

type Props = NativeStackScreenProps<TypeNavigation, 'GestionVisibiliteStories'>;

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    success: '#4CAF50',
    border: '#660066',
    shadowColor: '#000000',
};

interface Follower {
    id: string;
    prenom: string;
    nom: string;
    username: string | null;
    photo: string | null;
    badge_verified: boolean;
}

const GestionVisibiliteStories = ({ navigation }: Props) => {
    const { user } = useAuth();
    const [visibilityMode, setVisibilityMode] = useState<'everyone' | 'hide_from' | 'show_only'>('everyone');
    const [hiddenUserIds, setHiddenUserIds] = useState<string[]>([]);
    const [allowedUserIds, setAllowedUserIds] = useState<string[]>([]);
    const [followers, setFollowers] = useState<Follower[]>([]);
    const [filteredFollowers, setFilteredFollowers] = useState<Follower[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        // Filtrer les followers en fonction de la recherche
        if (searchQuery.trim() === '') {
            setFilteredFollowers(followers);
        } else {
            const query = searchQuery.toLowerCase();
            setFilteredFollowers(
                followers.filter(follower =>
                    follower.prenom.toLowerCase().includes(query) ||
                    follower.nom.toLowerCase().includes(query) ||
                    (follower.username && follower.username.toLowerCase().includes(query))
                )
            );
        }
    }, [searchQuery, followers]);

    const loadData = async () => {
        try {
            setLoading(true);

            // Charger depuis AsyncStorage
            const mode = await AsyncStorage.getItem('storyVisibilityMode');
            const hidden = await AsyncStorage.getItem('storyHiddenUsers');
            const allowed = await AsyncStorage.getItem('storyAllowedUsers');

            if (mode) setVisibilityMode(mode as any);
            if (hidden) setHiddenUserIds(JSON.parse(hidden));
            if (allowed) setAllowedUserIds(JSON.parse(allowed));

            // Charger les followers
            if (user?.id) {
                await loadFollowers(user.id);
            }
        } catch (error) {
            console.error('Erreur lors du chargement des paramètres:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadFollowers = async (userId: string) => {
        try {
            console.log('🔍 Chargement des followers pour userId:', userId);
            const response = await apiClient.getUserFollowers(userId);
            console.log('📊 Réponse API followers:', response);
            
            if (response.error) {
                console.error('❌ Erreur API followers:', response.error);
                Alert.alert('Erreur', response.error);
                return;
            }
            
            // L'endpoint retourne une structure paginée
            if (response.data) {
                const followersData = response.data.data || response.data.items || response.data;
                if (Array.isArray(followersData)) {
                    console.log('✅ Followers chargés:', followersData.length);
                    setFollowers(followersData);
                    setFilteredFollowers(followersData);
                } else if (Array.isArray(response.data)) {
                    // Fallback si c'est directement un tableau
                    console.log('✅ Followers chargés (format direct):', response.data.length);
                    setFollowers(response.data);
                    setFilteredFollowers(response.data);
                } else {
                    console.warn('⚠️ Format de données inattendu:', typeof response.data);
                    setFollowers([]);
                    setFilteredFollowers([]);
                }
            } else {
                console.warn('⚠️ Aucune donnée de followers reçue');
                setFollowers([]);
                setFilteredFollowers([]);
            }
        } catch (error) {
            console.error('Erreur lors du chargement des followers:', error);
            Alert.alert('Erreur', 'Impossible de charger vos abonnés.');
        }
    };

    const saveVisibilitySettings = async (mode: string, hidden: string[], allowed: string[]) => {
        try {
            if (!user?.id) return;

            // Sauvegarder sur le serveur
            const response = await apiClient.saveStoryVisibilitySettings(mode, hidden, allowed);
            
            if (response.error) {
                console.error('❌ Erreur sauvegarde serveur:', response.error);
                Alert.alert('Erreur serveur', response.error);
                // Continuer avec la sauvegarde locale même en cas d'erreur serveur
            }

            // Sauvegarder localement avec l'ID de l'utilisateur
            await AsyncStorage.setItem(`storyVisibility_${user.id}_mode`, mode);
            await AsyncStorage.setItem(`storyVisibility_${user.id}_hidden`, JSON.stringify(hidden));
            await AsyncStorage.setItem(`storyVisibility_${user.id}_allowed`, JSON.stringify(allowed));

            // Aussi sauvegarder sans l'ID pour la compatibilité
            await AsyncStorage.setItem('storyVisibilityMode', mode);
            await AsyncStorage.setItem('storyHiddenUsers', JSON.stringify(hidden));
            await AsyncStorage.setItem('storyAllowedUsers', JSON.stringify(allowed));

            console.log('✅ Paramètres de visibilité sauvegardés:', { mode, hidden: hidden.length, allowed: allowed.length });
            Alert.alert('Succès', 'Paramètres de visibilité mis à jour.');
        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            Alert.alert('Erreur', 'Impossible de sauvegarder les paramètres.');
        }
    };

    const handleModeChange = async (mode: 'everyone' | 'hide_from' | 'show_only') => {
        setVisibilityMode(mode);
        await saveVisibilitySettings(mode, hiddenUserIds, allowedUserIds);
    };

    const toggleHiddenUser = async (userId: string) => {
        const newHidden = hiddenUserIds.includes(userId)
            ? hiddenUserIds.filter(id => id !== userId)
            : [...hiddenUserIds, userId];

        setHiddenUserIds(newHidden);
        await saveVisibilitySettings(visibilityMode, newHidden, allowedUserIds);
    };

    const toggleAllowedUser = async (userId: string) => {
        const newAllowed = allowedUserIds.includes(userId)
            ? allowedUserIds.filter(id => id !== userId)
            : [...allowedUserIds, userId];

        setAllowedUserIds(newAllowed);
        await saveVisibilitySettings(visibilityMode, hiddenUserIds, newAllowed);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.accent} />
            </View>
        );
    }

    return (
        <View style={styles.fullScreenContainer}>
            <SafeAreaView style={styles.safeAreaHeader}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={styles.backButton}
                    >
                        <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Visibilité des Stories</Text>
                </View>
            </SafeAreaView>

            <ScrollView contentContainerStyle={styles.container}>
                <Text style={styles.sectionDescription}>
                    Contrôlez qui parmi vos abonnés peut voir vos stories. Vous pouvez les rendre visibles à tous, les masquer à certaines personnes, ou les montrer uniquement à des personnes spécifiques.
                </Text>

                {/* Options de visibilité */}
                <View style={styles.optionCard}>
                    <TouchableOpacity
                        style={[
                            styles.optionRow,
                            visibilityMode === 'everyone' && styles.optionRowActive
                        ]}
                        onPress={() => handleModeChange('everyone')}
                    >
                        <View style={styles.optionContent}>
                            <Ionicons name="globe-outline" size={24} color={Colors.primaryText} />
                            <View style={styles.optionTextContainer}>
                                <Text style={styles.optionTitle}>Tous mes abonnés</Text>
                                <Text style={styles.optionSubtitle}>
                                    Tous vos abonnés peuvent voir vos stories
                                </Text>
                            </View>
                        </View>
                        {visibilityMode === 'everyone' && (
                            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.optionRow,
                            visibilityMode === 'hide_from' && styles.optionRowActive
                        ]}
                        onPress={() => handleModeChange('hide_from')}
                    >
                        <View style={styles.optionContent}>
                            <Ionicons name="eye-off-outline" size={24} color={Colors.primaryText} />
                            <View style={styles.optionTextContainer}>
                                <Text style={styles.optionTitle}>Masquer à...</Text>
                                <Text style={styles.optionSubtitle}>
                                    Masquer vos stories à certains abonnés
                                </Text>
                            </View>
                        </View>
                        {visibilityMode === 'hide_from' && (
                            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.optionRow,
                            visibilityMode === 'show_only' && styles.optionRowActive
                        ]}
                        onPress={() => handleModeChange('show_only')}
                    >
                        <View style={styles.optionContent}>
                            <Ionicons name="people-outline" size={24} color={Colors.primaryText} />
                            <View style={styles.optionTextContainer}>
                                <Text style={styles.optionTitle}>Afficher uniquement à...</Text>
                                <Text style={styles.optionSubtitle}>
                                    Seuls certains abonnés peuvent voir vos stories
                                </Text>
                            </View>
                        </View>
                        {visibilityMode === 'show_only' && (
                            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                        )}
                    </TouchableOpacity>
                </View>

                {/* Section de gestion des utilisateurs */}
                {visibilityMode === 'hide_from' && (
                    <View style={styles.userManagementSection}>
                        <Text style={styles.sectionTitle}>
                            Abonnés qui ne verront pas vos stories ({hiddenUserIds.length}/{followers.length})
                        </Text>

                        {followers.length === 0 ? (
                            <Text style={styles.emptyText}>Vous n'avez pas encore d'abonnés.</Text>
                        ) : (
                            <>
                                <View style={styles.searchContainer}>
                                    <Ionicons name="search" size={20} color={Colors.secondaryText} style={styles.searchIcon} />
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Rechercher un abonné..."
                                        placeholderTextColor={Colors.secondaryText}
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                    />
                                </View>

                                <View style={styles.followersList}>
                                    {filteredFollowers.map(follower => (
                                        <TouchableOpacity
                                            key={follower.id}
                                            style={styles.followerItem}
                                            onPress={() => toggleHiddenUser(follower.id)}
                                        >
                                            <View style={styles.followerInfo}>
                                                <Image
                                                    source={getProfilePhotoSource(follower.photo)}
                                                    style={styles.followerPhoto}
                                                />
                                                <View style={styles.followerTextContainer}>
                                                    <View style={styles.followerNameRow}>
                                                        <Text style={styles.followerName}>
                                                            {follower.prenom} {follower.nom}
                                                        </Text>
                                                        {follower.badge_verified && (
                                                            <Image source={badgeBleu} style={styles.verifiedBadge} />
                                                        )}
                                                    </View>
                                                </View>
                                            </View>
                                            <View style={[
                                                styles.checkbox,
                                                hiddenUserIds.includes(follower.id) && styles.checkboxChecked
                                            ]}>
                                                {hiddenUserIds.includes(follower.id) && (
                                                    <Ionicons name="checkmark" size={18} color={Colors.primaryText} />
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </>
                        )}
                    </View>
                )}

                {visibilityMode === 'show_only' && (
                    <View style={styles.userManagementSection}>
                        <Text style={styles.sectionTitle}>
                            Abonnés qui verront vos stories ({allowedUserIds.length}/{followers.length})
                        </Text>

                        {followers.length === 0 ? (
                            <Text style={styles.emptyText}>Vous n'avez pas encore d'abonnés.</Text>
                        ) : (
                            <>
                                <View style={styles.searchContainer}>
                                    <Ionicons name="search" size={20} color={Colors.secondaryText} style={styles.searchIcon} />
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Rechercher un abonné..."
                                        placeholderTextColor={Colors.secondaryText}
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                    />
                                </View>

                                <View style={styles.followersList}>
                                    {filteredFollowers.map(follower => (
                                        <TouchableOpacity
                                            key={follower.id}
                                            style={styles.followerItem}
                                            onPress={() => toggleAllowedUser(follower.id)}
                                        >
                                            <View style={styles.followerInfo}>
                                                <Image
                                                    source={getProfilePhotoSource(follower.photo)}
                                                    style={styles.followerPhoto}
                                                />
                                                <View style={styles.followerTextContainer}>
                                                    <View style={styles.followerNameRow}>
                                                        <Text style={styles.followerName}>
                                                            {follower.prenom} {follower.nom}
                                                        </Text>
                                                        {follower.badge_verified && (
                                                            <Image source={badgeBleu} style={styles.verifiedBadge} />
                                                        )}
                                                    </View>
                                                </View>
                                            </View>
                                            <View style={[
                                                styles.checkbox,
                                                allowedUserIds.includes(follower.id) && styles.checkboxChecked
                                            ]}>
                                                {allowedUserIds.includes(follower.id) && (
                                                    <Ionicons name="checkmark" size={18} color={Colors.primaryText} />
                                                )}
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </>
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    fullScreenContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    safeAreaHeader: {
        backgroundColor: Colors.secondaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        textAlign: 'center',
        flex: 1,
    },
    backButton: {
        position: 'absolute',
        left: 20,
        zIndex: 1,
    },
    container: {
        padding: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    sectionDescription: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 20,
        lineHeight: 20,
    },
    optionCard: {
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 10,
        marginBottom: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    optionRowActive: {
        backgroundColor: 'rgba(187, 51, 255, 0.1)',
    },
    optionContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    optionTextContainer: {
        marginLeft: 15,
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
        marginBottom: 4,
    },
    optionSubtitle: {
        fontSize: 13,
        color: Colors.secondaryText,
    },
    userManagementSection: {
        marginTop: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
        marginBottom: 15,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 10,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        color: Colors.primaryText,
        fontSize: 16,
    },
    emptyText: {
        fontSize: 14,
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 20,
    },
    followersList: {
        marginTop: 10,
    },
    followerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.tertiaryBackground,
        padding: 12,
        borderRadius: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    followerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    followerPhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 12,
    },
    followerTextContainer: {
        flex: 1,
    },
    followerNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    followerName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
    },
    verifiedBadge: {
        width: 16,
        height: 16,
        marginLeft: 5,
    },
    checkbox: {
        width: 28,
        height: 28,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxChecked: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
});

export default GestionVisibiliteStories;
