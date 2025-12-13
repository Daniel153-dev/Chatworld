import React, { useState, useEffect, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    Image,
    ActivityIndicator,
    Alert,
    SafeAreaView,
    TextInput,
    Platform,
    Share
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../src/apiClient'; // Utilisation de votre client d'API

interface UserProfile {
    id: string;
    prenom: string;
    nom: string;
    photo: string | null;
    badge_verified: boolean;
}

interface ShareVideoModalProps {
    visible: boolean;
    onClose: () => void;
    videoUrl: string | null;
    currentUserId: string | null;
}

const ShareVideoModal: React.FC<ShareVideoModalProps> = ({
    visible,
    onClose,
    videoUrl,
    currentUserId
}) => {
    const [followers, setFollowers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
    const [generatedShareLink, setGeneratedShareLink] = useState<string | null>(null);

    const getPublicImageUrl = useCallback((imagePath: string | null): string => {
        if (!imagePath) {
            return "https://votre-backend-url.com/images/default.png";
        }
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `https://votre-backend-url.com/images/${imagePath}`;
    }, []);

    const fetchFollowingUsers = useCallback(async () => {
        if (!currentUserId) {
            setError("ID utilisateur non disponible.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        setFollowers([]);

        try {
            
            const response = await apiClient.api.get(`/utilisateurs/${currentUserId}/following`);

            if (response.status !== 200 || !response.data) {
                throw new Error(response.data?.message || "Erreur de chargement des abonnements.");
            }

            setFollowers(response.data.followingProfiles as UserProfile[]);
            console.log("Abonnements chargés :", response.data.followingProfiles);

        } catch (err: any) {
            console.error("Erreur lors du chargement des abonnements:", err.message);
            setError(err.message || "Erreur inattendue lors du chargement.");
        } finally {
            setLoading(false);
        }
    }, [currentUserId]);

    useEffect(() => {
        if (visible) {
            fetchFollowingUsers();
            setSelectedUsers(new Set());
            setSearchQuery('');

            if (videoUrl) {
                const videoIdMatch = videoUrl.match(/\/([a-zA-Z0-9_-]+)\.mp4(?:\?.*)?$/);
                const videoId = videoIdMatch && videoIdMatch[1] ? videoIdMatch[1] : 'video_inconnue';

                const deepLink = `https://votredomaine.com/videos/${videoId}`;
                setGeneratedShareLink(deepLink);
            } else {
                setGeneratedShareLink(null);
            }
        }
    }, [visible, fetchFollowingUsers, videoUrl]);

    const filteredFollowers = followers.filter(user =>
        user.prenom.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.nom.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const toggleUserSelection = (userId: string) => {
        setSelectedUsers(prev => {
            const newSet = new Set(prev);
            if (newSet.has(userId)) {
                newSet.delete(userId);
            } else {
                newSet.add(userId);
            }
            return newSet;
        });
    };

    const handleShareInternal = async () => {
        if (!videoUrl || !generatedShareLink) {
            Alert.alert("Erreur", "URL de vidéo ou lien de partage non disponible pour le partage interne.");
            return;
        }
        if (selectedUsers.size === 0) {
            Alert.alert("Partage", "Veuillez sélectionner au moins un utilisateur.");
            return;
        }
        if (!currentUserId) {
            Alert.alert("Erreur", "ID utilisateur non disponible pour l'envoi de messages.");
            return;
        }

        const selectedUserIds = Array.from(selectedUsers);
        let successCount = 0;
        let failCount = 0;

        console.log(`Partage interne de la vidéo ${generatedShareLink} avec les utilisateurs:`, selectedUserIds);

        for (const receiverId of selectedUserIds) {
            try {
                
                const response = await apiClient.api.post('/messages', {
                    sender_id: currentUserId,
                    receiver_id: receiverId,
                    content: generatedShareLink,
                    type: 'share_video', // Type de message pour le partage de vidéo
                });

                if (response.status === 201) {
                    console.log(`Lien envoyé avec succès à ${receiverId}:`, response.data);
                    successCount++;
                } else {
                    throw new Error(response.data?.message || 'Erreur lors de l\'envoi du message');
                }
            } catch (e: any) {
                console.error(`Erreur lors de l'envoi du message à ${receiverId}:`, e.message);
                failCount++;
            }
        }

        if (successCount > 0) {
            Alert.alert("Succès", `Lien partagé avec ${successCount} utilisateur(s) sur l'application.`);
        }
        if (failCount > 0) {
            Alert.alert("Partiel", `${failCount} partage(s) a/ont échoué(s).`);
        }
        onClose();
    };

    const handleShareExternal = async () => {
        if (!generatedShareLink) {
            Alert.alert("Erreur", "Le lien de partage externe n'est pas disponible. Veuillez réessayer ou vérifier l'URL de la vidéo.");
            return;
        }
        try {
            const result = await Share.share({
                message: `Découvrez cette vidéo géniale sur mon application ! ${generatedShareLink}`,
                url: generatedShareLink,
                title: 'Partager une vidéo',
            }, {
                dialogTitle: 'Partager cette vidéo via...',
            });

            if (result.action === Share.sharedAction) {
                console.log('Partagé avec succès via le système.');
            } else if (result.action === Share.dismissedAction) {
                console.log('Partage annulé.');
            }
        } catch (error: any) {
            Alert.alert("Erreur de partage", error.message || "Une erreur est survenue lors du partage externe.");
            console.error("Erreur partage externe:", error);
        }
    };

    const renderFollowerItem = ({ item }: { item: UserProfile }) => (
        <TouchableOpacity
            style={styles.followerItem}
            onPress={() => toggleUserSelection(item.id)}
        >
            <Image
                source={item.photo && item.photo.startsWith('data:image') ? { uri: item.photo } : { uri: getPublicImageUrl(item.photo) }}
                style={styles.followerPhoto}
            />
            <View style={styles.followerInfo}>
                <Text style={styles.followerName}>{item.prenom} {item.nom}</Text>
                {item.badge_verified && (
                    <Image
                        source={require('../assets/badge_bleu.png')}
                        style={styles.verifiedBadgeFollower}
                    />
                )}
            </View>
            <Ionicons
                name={selectedUsers.has(item.id) ? "checkmark-circle" : "ellipse-outline"}
                size={24}
                color={selectedUsers.has(item.id) ? "green" : "gray"}
            />
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.modalContainer}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={30} color="#000" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Partager la vidéo</Text>
                    <TouchableOpacity onPress={handleShareInternal} style={styles.shareButton}>
                        <Text style={styles.shareButtonText}>Envoyer ({selectedUsers.size})</Text>
                    </TouchableOpacity>
                </View>

                {generatedShareLink ? (
                    <View style={styles.externalShareContainer}>
                        <Text style={styles.shareLinkTitle}>Partager à l'extérieur :</Text>
                        <TextInput
                            style={styles.shareLinkInput}
                            value={generatedShareLink}
                            editable={false}
                            multiline
                        />
                        <TouchableOpacity onPress={handleShareExternal} style={styles.copyShareButton}>
                            <Ionicons name="share-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.copyShareButtonText}>Partager le lien</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.externalSharePlaceholder}>
                        <Text style={styles.externalSharePlaceholderText}>Préparation du lien de partage...</Text>
                        <ActivityIndicator size="small" color="#666" style={{ marginTop: 5 }} />
                    </View>
                )}

                <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher des abonnements..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />

                {loading ? (
                    <ActivityIndicator size="large" color="#0000ff" style={styles.loadingIndicator} />
                ) : error ? (
                    <Text style={styles.errorText}>{error}</Text>
                ) : filteredFollowers.length === 0 ? (
                    <Text style={styles.noFollowersText}>
                        {searchQuery ? "Aucun abonnement correspondant à votre recherche." : "Vous ne suivez aucun utilisateur."}
                    </Text>
                ) : (
                    <FlatList
                        data={filteredFollowers}
                        renderItem={renderFollowerItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                    />
                )}
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: '#f8f8f8',
        paddingTop: Platform.OS === 'android' ? 25 : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 15,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    closeButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
    shareButton: {
        backgroundColor: '#007AFF',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
    },
    shareButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    searchInput: {
        height: 40,
        borderColor: '#ddd',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        margin: 15,
        backgroundColor: '#fff',
    },
    loadingIndicator: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: 'red',
        textAlign: 'center',
        marginTop: 20,
    },
    noFollowersText: {
        textAlign: 'center',
        marginTop: 20,
        color: '#888',
        fontSize: 16,
    },
    listContent: {
        paddingHorizontal: 15,
        paddingBottom: 20,
    },
    followerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    followerPhoto: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    followerInfo: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    followerName: {
        fontSize: 16,
        fontWeight: '500',
        color: '#333',
        marginRight: 5,
    },
    verifiedBadgeFollower: {
        width: 16,
        height: 16,
        resizeMode: 'contain',
    },
    externalShareContainer: {
        padding: 15,
        backgroundColor: '#f0f0f0',
        marginHorizontal: 15,
        borderRadius: 8,
        marginTop: 10,
        marginBottom: 10,
        alignItems: 'center',
    },
    shareLinkTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 8,
        color: '#333',
    },
    shareLinkInput: {
        backgroundColor: '#fff',
        borderColor: '#ddd',
        borderWidth: 1,
        borderRadius: 5,
        padding: 10,
        width: '100%',
        textAlign: 'center',
        marginBottom: 10,
        color: '#555',
        fontSize: 14,
    },
    copyShareButton: {
        backgroundColor: '#1E90FF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    copyShareButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    externalSharePlaceholder: {
        padding: 15,
        marginHorizontal: 15,
        borderRadius: 8,
        marginTop: 10,
        marginBottom: 10,
        alignItems: 'center',
        backgroundColor: '#e0e0e0',
    },
    externalSharePlaceholderText: {
        fontSize: 14,
        color: '#666',
        fontStyle: 'italic',
    },
});

export default ShareVideoModal;