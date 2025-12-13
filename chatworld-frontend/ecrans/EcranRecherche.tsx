import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    Image,
    StyleSheet,
    Alert,
    ActivityIndicator,
    Dimensions,
    StatusBar,
    ScrollView,
    ImageSourcePropType,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { TypeNavigation } from '../App';
import { apiClient } from '../src/apiClient';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// --- NOUVELLE PALETTE DE COULEURS ---
const Colors = {
    background: '#1a001a',
    cardBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff', // Nouveau primaire/accent
    danger: '#ff4d4d',
    border: '#660066',
    proBackground: '#5c005c',
    proText: '#e0b3ff',
};

interface User {
    id: string;
    nom: string;
    prenom: string;
    photo: string;
    badge_verified: boolean;
    username?: string;
    bio?: string;
}

interface Video {
    id: string;
    utilisateur_id: string;
    url: string;
    description: string;
    date_creation: string;
    thumbnail_url?: string;
    urls?: string[];
    view_count: number;
    comment_count: number;
    utilisateurs?: User;
}

interface Photo {
    id: string;
    utilisateur_id: string;
    url: string;
    description: string;
    date_creation: string;
    urls?: string[];
    view_count: number;
    comment_count: number;
    utilisateurs?: User;
}

interface SearchResult {
    users: User[];
    videos: Video[];
    photos: Photo[];
}

type NavigationProp = StackNavigationProp<TypeNavigation, any>;

const EcranRecherche: React.FC = () => {
    const navigation = useNavigation<NavigationProp>();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult>({
        users: [],
        videos: [],
        photos: []
    });
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'all' | 'users' | 'videos' | 'photos'>('all');

    const defaultUserPhoto: ImageSourcePropType = require('../assets/default.png');
    const blueBadgeIcon: ImageSourcePropType = require('../assets/badge_bleu.png');

    // Fonction pour gérer les photos de profil avec les URL Wasabi
    const getProfileImageSource = (photoUrl: string | undefined | null) => {
        console.log('🔍 [PROFILE IMAGE DEBUG] photoUrl reçu:', photoUrl, 'type:', typeof photoUrl);

        // Si photoUrl est null, undefined, vide, ou 'default_photo_url', utiliser l'image par défaut
        if (!photoUrl || photoUrl === 'default_photo_url' || photoUrl.trim() === '') {
            console.log('🖼️ [PROFILE IMAGE] Utilisation de default.png pour:', photoUrl);
            return defaultUserPhoto;
        }

        // Si l'URL commence déjà par http (URL complète depuis le backend), l'utiliser directement
        if (photoUrl.startsWith('http')) {
            console.log('🌐 [PROFILE IMAGE] URL complète depuis backend:', photoUrl);
            return { uri: photoUrl };
        }

        // Sinon, construire l'URL complète
        const fullUrl = `https://s3.eu-west-2.wasabisys.com/photoprofil/${photoUrl}`;
        console.log('🔧 [PROFILE IMAGE] URL construite:', fullUrl);
        return { uri: fullUrl };
    };


    // Fonction pour gérer les images des photos
    const getPhotoImageSource = (photoUrl: string | undefined | null): any => {
        if (photoUrl && typeof photoUrl === 'string' && photoUrl.trim() !== '') {
            if (!photoUrl.startsWith('http')) {
                return { uri: `https://s3.eu-west-2.wasabisys.com/filactualiter/${photoUrl}` };
            } else {
                return { uri: photoUrl };
            }
        }
        // Utiliser un placeholder pour les photos sans URL
        return { uri: 'https://via.placeholder.com/400x300/666666/ffffff?text=PHOTO' };
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchQuery.trim()) {
                handleSearch(searchQuery);
            } else {
                setSearchResults({ users: [], videos: [], photos: [] });
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const handleSearch = async (query: string) => {
        if (!query.trim()) {
            setSearchResults({ users: [], videos: [], photos: [] });
            return;
        }

        setIsLoading(true);
        
        try {
            const response = await apiClient.get(`/search/all?q=${encodeURIComponent(query.trim())}`);
            const data = response.data;

            if (data.success && data.data) {
                setSearchResults({
                    users: data.data.users || [],
                    videos: data.data.videos || [],
                    photos: data.data.photos || []
                });
            } else {
                setSearchResults({
                    users: data.users || [],
                    videos: data.videos || [],
                    photos: data.photos || []
                });
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
            Alert.alert('Erreur de recherche', `Impossible d'effectuer la recherche.\n\nErreur: ${errorMessage}\n\nVérifiez votre connexion internet.`);
        } finally {
            setIsLoading(false);
        }
    };

    const navigateToUserProfile = (user: User) => {
        navigation.navigate('AutreProfilUtilisateur', {
            userId: user.id,
            username: user.username
        });
    };

    const navigateToVideoDetail = (video: Video) => {
        console.log('🎥 Navigation vers EcranDetailVideoProfil avec video:', video.id);

        // Transformer la vidéo en format VideoItem pour EcranDetailVideoProfil
        const videoItem = {
            id: video.id,
            url: video.url,
            urls: video.urls,
            utilisateur_id: video.utilisateur_id,
            co_author_id: video.co_author_id || null,
            description: video.description,
            date_creation: video.date_creation,
            view_count: video.view_count || 0,
            comment_count: video.comment_count || 0,
            auteur: {
                id: video.utilisateurs?.id || '',
                prenom: video.utilisateurs?.prenom || '',
                nom: video.utilisateurs?.nom || '',
                username: video.utilisateurs?.username || '',
                photo: video.utilisateurs?.photo || null,
                badge_verified: video.utilisateurs?.badge_verified || false
            },
            coAuteur: video.co_author_id ? {
                id: video.co_author_id,
                prenom: video.co_author_prenom || '',
                nom: video.co_author_nom || '',
                username: video.co_author_username || '',
                photo: video.co_author_photo || null,
                badge_verified: video.co_author_badge_verified || false
            } : null
        };

        navigation.navigate('EcranDetailVideoProfil', {
            videos: [videoItem],
            initialVideoId: video.id,
            userId: video.utilisateur_id
        });
    };

    const navigateToPhotoDetail = (photo: Photo) => {
        console.log('📸 Navigation vers EcranDetailPhoto avec photo:', photo.id);

        // Transformer la photo en format PhotoItem pour EcranDetailPhoto
        const photoItem = {
            id: photo.id,
            utilisateur_id: photo.utilisateur_id,
            url: photo.url,
            urls: photo.urls || null,
            description: photo.description,
            date_creation: photo.date_creation,
            width: photo.width || null,
            height: photo.height || null,
            view_count: photo.view_count || 0,
            comment_count: photo.comment_count || 0,
            total_rating: 0,
            rating_count: 0,
            nom: photo.utilisateurs?.nom || '',
            prenom: photo.utilisateurs?.prenom || '',
            username: photo.utilisateurs?.username || '',
            user_photo: photo.utilisateurs?.photo || null,
            badge_verified: photo.utilisateurs?.badge_verified || false
        };

        navigation.navigate('EcranDetailPhoto', {
            initialPhoto: photoItem,
            userId: photo.utilisateur_id
        });
    };


    const renderVideo = ({ item }: { item: Video }) => {
        console.log('🎥 [VIDEO SEARCH] Rendu vidéo:', {
            id: item.id,
            description: item.description,
            thumbnail_url: item.thumbnail_url,
            url: item.url
        });

        return (
            <TouchableOpacity style={styles.mediaItem} onPress={() => navigateToVideoDetail(item)}>
                <View style={styles.mediaContainer}>
                    {item.thumbnail_url ? (
                        <Image
                            source={{ uri: item.thumbnail_url }}
                            style={styles.mediaThumbnail}
                            resizeMode="cover"
                            onError={(e) => console.log('❌ ERREUR CHARGEMENT THUMBNAIL VIDÉO:', item.description, item.thumbnail_url, e.nativeEvent.error)}
                        />
                    ) : (
                        <View style={[styles.mediaThumbnail, { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' }]}>
                            <Text style={{ color: 'white', fontSize: 14 }}>VIDÉO</Text>
                        </View>
                    )}
                </View>
                <View style={styles.mediaInfo}>
                    <Text style={styles.mediaTitle} numberOfLines={2}>
                        {item.description || 'Vidéo sans titre'}
                    </Text>
                    <TouchableOpacity
                        style={styles.authorContainer}
                        onPress={() => item.utilisateurs && navigateToUserProfile({
                            id: item.utilisateurs.id,
                            nom: item.utilisateurs.nom,
                            prenom: item.utilisateurs.prenom,
                            photo: item.utilisateurs.photo,
                            badge_verified: item.utilisateurs.badge_verified,
                            username: item.utilisateurs.username || '',
                            bio: item.utilisateurs.bio || ''
                        })}
                    >
                        <Image
                            source={getProfileImageSource(item.utilisateurs?.photo)}
                            style={styles.authorPhoto}
                            onError={(e) => console.log('❌ ERREUR CHARGEMENT PHOTO UTILISATEUR (VIDEO):', item.utilisateurs?.prenom, item.utilisateurs?.photo, e.nativeEvent.error)}
                        />
                        <View style={styles.authorInfo}>
                            <View style={styles.authorNameRow}>
                                <Text style={styles.authorName}>
                                    {item.utilisateurs ? `${item.utilisateurs.prenom} ${item.utilisateurs.nom}` : 'Utilisateur inconnu'}
                                </Text>
                                {item.utilisateurs?.badge_verified && (
                                    <Image
                                        source={blueBadgeIcon}
                                        style={styles.authorBadge}
                                        defaultSource={blueBadgeIcon}
                                    />
                                )}
                            </View>
                            <Text style={styles.mediaStats}>
                                {item.view_count} vues • {item.comment_count} commentaires
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        );
    };

    const renderPhoto = ({ item }: { item: Photo }) => {
        const photoUrl = item.urls && item.urls.length > 0 ? item.urls[0] : item.url;

        return (
            <TouchableOpacity style={styles.mediaItem} onPress={() => navigateToPhotoDetail(item)}>
                <View style={styles.mediaContainer}>
                    <Image
                        source={getPhotoImageSource(photoUrl)}
                        style={styles.mediaThumbnail}
                        resizeMode="cover"
                        onError={(e) => console.log('❌ ERREUR CHARGEMENT IMAGE PHOTO:', item.description, photoUrl, e.nativeEvent.error)}
                    />
                    {item.urls && item.urls.length > 1 && (
                        <View style={styles.multiPhotoIndicator}>
                            <Ionicons name="images" size={16} color="white" />
                            <Text style={styles.multiPhotoText}>{item.urls.length}</Text>
                        </View>
                    )}
                </View>
                <View style={styles.mediaInfo}>
                    <Text style={styles.mediaTitle} numberOfLines={2}>
                        {item.description || 'Photo sans titre'}
                    </Text>
                    <TouchableOpacity
                        style={styles.authorContainer}
                        onPress={() => item.utilisateurs && navigateToUserProfile({
                            id: item.utilisateurs.id,
                            nom: item.utilisateurs.nom,
                            prenom: item.utilisateurs.prenom,
                            photo: item.utilisateurs.photo,
                            badge_verified: item.utilisateurs.badge_verified,
                            username: item.utilisateurs.username || '',
                            bio: item.utilisateurs.bio || ''
                        })}
                    >
                        <Image
                            source={getProfileImageSource(item.utilisateurs?.photo)}
                            style={styles.authorPhoto}
                            onError={(e) => console.log('❌ ERREUR CHARGEMENT PHOTO UTILISATEUR (PHOTO):', item.utilisateurs?.prenom, item.utilisateurs?.photo, e.nativeEvent.error)}
                        />
                        <View style={styles.authorInfo}>
                            <View style={styles.authorNameRow}>
                                <Text style={styles.authorName}>
                                    {item.utilisateurs ? `${item.utilisateurs.prenom} ${item.utilisateurs.nom}` : 'Utilisateur inconnu'}
                                </Text>
                                {item.utilisateurs?.badge_verified && (
                                    <Image
                                        source={blueBadgeIcon}
                                        style={styles.authorBadge}
                                        defaultSource={blueBadgeIcon}
                                    />
                                )}
                            </View>
                            <Text style={styles.mediaStats}>
                                {item.view_count} vues • {item.comment_count} commentaires
                            </Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        );
    };

    const renderUser = ({ item }: { item: User }) => (
        <TouchableOpacity style={styles.userItem} onPress={() => navigateToUserProfile(item)}>
            <Image
                source={getProfileImageSource(item.photo)}
                style={styles.userPhoto}
                onError={(e) => console.log('❌ ERREUR CHARGEMENT PHOTO UTILISATEUR (USER):', item.prenom, item.photo, e.nativeEvent.error)}
            />
            <View style={styles.userInfo}>
                <View style={styles.userNameContainer}>
                    <Text style={styles.userName}>
                        {item.prenom} {item.nom}
                    </Text>
                    {item.badge_verified && (
                        <Image
                            source={blueBadgeIcon}
                            style={styles.badgeIcon}
                            defaultSource={blueBadgeIcon}
                        />
                    )}
                </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.secondaryText} />
        </TouchableOpacity>
    );

    const getAllResults = () => {
        const allMediaResults: Array<{ type: 'video' | 'photo'; data: Video | Photo }> = [];
        
        const mediaResults = [
            ...searchResults.videos.map(v => ({...v, type: 'video' as const, sortKey: Math.random()})), 
            ...searchResults.photos.map(p => ({...p, type: 'photo' as const, sortKey: Math.random()}))
        ];
        
        mediaResults.sort((a, b) => a.sortKey - b.sortKey); 

        mediaResults.forEach(item => {
            if (item.type === 'video') {
                allMediaResults.push({ type: 'video', data: item as Video });
            } else {
                allMediaResults.push({ type: 'photo', data: item as Photo });
            }
        });
        
        return allMediaResults;
    };

    const getFilteredResults = () => {
        switch (activeTab) {
            case 'users':
                return searchResults.users.map(user => ({ type: 'user' as const, data: user }));
            case 'videos':
                return searchResults.videos.map(video => ({ type: 'video' as const, data: video }));
            case 'photos':
                return searchResults.photos.map(photo => ({ type: 'photo' as const, data: photo }));
            default:
                return getAllResults();
        }
    };

    const renderUnifiedItem = ({ item }: { item: { type: 'user' | 'video' | 'photo'; data: any } }) => {
        switch (item.type) {
            case 'user':
                return (
                    <View style={styles.userItemWrapper}> 
                        {renderUser({ item: item.data })}
                    </View>
                );
            case 'video':
                return renderVideo({ item: item.data });
            case 'photo':
                return renderPhoto({ item: item.data });
            default:
                return null;
        }
    };

    const renderTabs = () => {
        const tabs = [
            { key: 'all', label: 'Tout', icon: 'grid-outline', count: searchResults.videos.length + searchResults.photos.length },
            { key: 'users', label: 'Utilisateurs', icon: 'people-outline', count: searchResults.users.length },
            { key: 'videos', label: 'Vidéos', icon: 'videocam-outline', count: searchResults.videos.length },
            { key: 'photos', label: 'Photos', icon: 'images-outline', count: searchResults.photos.length },
        ];

        return (
            <View style={styles.tabsContainer}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsScrollContent}
                >
                    {tabs.map(tab => (
                        <TouchableOpacity
                            key={tab.key}
                            style={[
                                styles.tab,
                                activeTab === tab.key && styles.activeTab
                            ]}
                            onPress={() => setActiveTab(tab.key as any)}
                        >
                            <View style={styles.tabContent}>
                                <Ionicons
                                    name={tab.icon as any}
                                    size={16}
                                    color={activeTab === tab.key ? 'white' : Colors.secondaryText}
                                    style={styles.tabIcon}
                                />
                                <Text style={[
                                    styles.tabText,
                                    activeTab === tab.key && styles.activeTabText
                                ]}>
                                    {tab.label} ({tab.count})
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>
        );
    };

    const hasResults = searchResults.users.length > 0 || searchResults.videos.length > 0 || searchResults.photos.length > 0;
    
    const listNumColumns = (activeTab === 'users') ? 1 : 2; 

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            
            <View style={styles.header}>
                <View style={styles.searchContainer}>
                    <Ionicons name="search" size={20} color={Colors.secondaryText} style={styles.searchIcon} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Rechercher des utilisateurs, vidéos, photos..."
                        placeholderTextColor={Colors.secondaryText}
                        value={searchQuery}
                        onChangeText={(text) => {
                            setSearchQuery(text);
                            if (!text.trim()) {
                                setSearchResults({ users: [], videos: [], photos: [] });
                            }
                        }}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity
                            onPress={() => {
                                setSearchQuery('');
                                setSearchResults({ users: [], videos: [], photos: [] });
                            }}
                            style={styles.clearButton}
                        >
                            <Ionicons name="close-circle" size={20} color={Colors.secondaryText} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <View style={styles.content}>
                {isLoading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={Colors.accent} />
                        <Text style={styles.loadingText}>Recherche en cours...</Text>
                    </View>
                ) : searchQuery.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="search" size={60} color={Colors.secondaryText} />
                        <Text style={styles.emptyTitle}>Rechercher du contenu</Text>
                        <Text style={styles.emptySubtitle}>
                            Trouvez des utilisateurs, des vidéos et des photos
                        </Text>
                    </View>
                ) : hasResults ? (
                    <>
                        {renderTabs()}
                        <FlatList
                            data={getFilteredResults()}
                            keyExtractor={(item, index) => `${item.type}-${(item.data as any).id}-${index}`}
                            renderItem={renderUnifiedItem}
                            key={activeTab} 
                            numColumns={listNumColumns} 
                            style={styles.resultsList}
                            contentContainerStyle={listNumColumns === 2 ? styles.gridResultsListContent : styles.listResultsListContent}
                            showsVerticalScrollIndicator={false}
                        />
                    </>
                ) : (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="search-outline" size={60} color={Colors.secondaryText} />
                        <Text style={styles.emptyTitle}>Aucun résultat</Text>
                        <Text style={styles.emptySubtitle}>
                            Essayez avec d'autres mots-clés
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
};

// --- Styles mis à jour pour les dimensions et la couleur ---

const itemMargin = 10;
const gridPadding = 10;

const availableWidth = screenWidth - (gridPadding * 2);
const mediaItemWidth = (availableWidth - itemMargin) / 2;

// Estimation des hauteurs fixes pour le calcul d'affichage 4 items (2x2)
const headerHeight = 105; // ~50 (paddingTop) + 15 (paddingBottom) + 40 (environ)
const tabsHeight = 55;
const mediaInfoHeight = 85; 
const topMargin = 15; 

const availableContentHeight = screenHeight - headerHeight - tabsHeight - (StatusBar.currentHeight || 0);

const mediaImageHeight = (availableContentHeight / 2) - mediaInfoHeight - (itemMargin * 1.5); 

const calculatedMediaImageHeight = mediaItemWidth * (4/3); 
const finalMediaImageHeight = Math.min(mediaImageHeight, calculatedMediaImageHeight);


const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        backgroundColor: Colors.cardBackground,
        paddingTop: 50,
        paddingHorizontal: 20,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 25,
        paddingHorizontal: 15,
        height: 50,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: Colors.primaryText,
    },
    clearButton: {
        padding: 5,
    },
    content: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginTop: 20,
        marginBottom: 10,
    },
    emptySubtitle: {
        fontSize: 16,
        color: Colors.secondaryText,
        textAlign: 'center',
        lineHeight: 22,
    },
    resultsList: {
        flex: 1,
    },
    listResultsListContent: {
        paddingHorizontal: 20, 
        paddingVertical: 15,
    },
    gridResultsListContent: {
        paddingHorizontal: gridPadding, 
        paddingVertical: topMargin,
    },
    userItemWrapper: {
        marginBottom: 10,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.cardBackground,
        padding: 15,
        borderRadius: 12,
        width: '100%',
        alignSelf: 'stretch',
    },
    userPhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        backgroundColor: Colors.tertiaryBackground,
    },
    userInfo: {
        flex: 1,
    },
    userNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    userName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primaryText,
        marginRight: 5,
    },
    badgeIcon: {
        width: 16,
        height: 16,
        resizeMode: 'contain',
    },
    userUsername: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 2,
    },
    userBio: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    tabsContainer: {
        backgroundColor: Colors.cardBackground,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    tabsScrollContent: {
        paddingHorizontal: 20,
        alignItems: 'center',
    },
    tab: {
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        marginRight: 10,
        backgroundColor: Colors.tertiaryBackground,
        minWidth: 100,
        alignItems: 'center',
    },
    tabContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabIcon: {
        marginRight: 6,
    },
    activeTab: {
        backgroundColor: Colors.accent, // Utilisation de la nouvelle couleur accent
    },
    tabText: {
        fontSize: 14,
        color: Colors.secondaryText,
        fontWeight: '500',
    },
    activeTabText: {
        color: 'white',
    },
    mediaItem: {
        backgroundColor: Colors.cardBackground,
        borderRadius: 8,
        marginBottom: itemMargin,
        marginHorizontal: itemMargin / 2, 
        width: mediaItemWidth, 
        overflow: 'hidden',
    },
    mediaContainer: {
        position: 'relative',
        width: '100%',
        height: finalMediaImageHeight,
        backgroundColor: '#000',
    },
    mediaThumbnail: {
        width: '100%',
        height: '100%',
    },
    multiPhotoIndicator: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.7)',
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        flexDirection: 'row',
        alignItems: 'center',
    },
    multiPhotoText: {
        color: 'white',
        fontSize: 12,
        marginLeft: 4,
        fontWeight: '500',
    },
    mediaInfo: {
        padding: 10,
        height: mediaInfoHeight, 
        justifyContent: 'space-between',
    },
    mediaTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primaryText,
        marginBottom: 8,
        lineHeight: 20,
    },
    authorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    authorPhoto: {
        width: 30, 
        height: 30,
        borderRadius: 15,
        marginRight: 8,
        backgroundColor: Colors.tertiaryBackground,
    },
    authorInfo: {
        flex: 1,
    },
    authorNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 1,
    },
    authorName: {
        fontSize: 12, 
        fontWeight: '600',
        color: Colors.primaryText,
        marginRight: 5,
    },
    authorBadge: {
        width: 12, 
        height: 12,
        resizeMode: 'contain',
    },
    mediaStats: {
        fontSize: 11,
        color: Colors.secondaryText,
    },
});

export default EcranRecherche;