import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Alert,
    Modal,
    SafeAreaView,
    StatusBar,
    RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import apiClient from '../src/apiClient';

type Props = NativeStackScreenProps<TypeNavigation, 'AdminBadgeRequests'>;

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    success: '#4CAF50',
    warning: '#ff9800',
    danger: '#ff4d4d',
    border: '#660066',
};

interface BadgeRequest {
    id: number;
    user_id: string;
    full_name: string;
    cni_photo_url: string;
    selfie_cni_url: string;
    chatworld_photo_url: string;
    status: 'pending' | 'approved' | 'rejected';
    admin_notes: string | null;
    created_at: string;
    nom_utilisateur: string;
    photo_profil_url: string;
    badge_verified: boolean;
}

const EcranAdminBadgeRequests = ({ navigation }: Props) => {
    const [requests, setRequests] = useState<BadgeRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<BadgeRequest | null>(null);
    const [imageModalVisible, setImageModalVisible] = useState(false);
    const [currentImage, setCurrentImage] = useState<string>('');
    const [processingRequest, setProcessingRequest] = useState<number | null>(null);

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get('/verification-requests');

            if (response.data && response.data.success) {
                setRequests(response.data.data);
            }
        } catch (error: any) {
            console.error('❌ Erreur chargement demandes:', error);
            Alert.alert('Erreur', 'Impossible de charger les demandes de vérification');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadRequests();
        setRefreshing(false);
    };

    const handleApproveReject = async (requestId: number, status: 'approved' | 'rejected') => {
        const action = status === 'approved' ? 'approuver' : 'rejeter';

        Alert.alert(
            `Confirmer l'action`,
            `Voulez-vous vraiment ${action} cette demande de badge bleu ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    onPress: async () => {
                        try {
                            setProcessingRequest(requestId);
                            const response = await apiClient.put(`/verification-requests/${requestId}`, {
                                status,
                                admin_notes: null
                            });

                            if (response.data && response.data.success) {
                                Alert.alert(
                                    'Succès',
                                    `Demande ${status === 'approved' ? 'approuvée' : 'rejetée'} avec succès`
                                );
                                await loadRequests();
                                setSelectedRequest(null);
                            }
                        } catch (error: any) {
                            console.error('❌ Erreur traitement demande:', error);
                            Alert.alert('Erreur', 'Impossible de traiter la demande');
                        } finally {
                            setProcessingRequest(null);
                        }
                    }
                }
            ]
        );
    };

    const openImageModal = (imageUrl: string) => {
        setCurrentImage(imageUrl);
        setImageModalVisible(true);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return Colors.warning;
            case 'approved':
                return Colors.success;
            case 'rejected':
                return Colors.danger;
            default:
                return Colors.secondaryText;
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'pending':
                return 'En attente';
            case 'approved':
                return 'Approuvé';
            case 'rejected':
                return 'Rejeté';
            default:
                return status;
        }
    };

    const renderRequestCard = (request: BadgeRequest) => {
        const isProcessing = processingRequest === request.id;

        return (
            <TouchableOpacity
                key={request.id}
                style={styles.requestCard}
                onPress={() => setSelectedRequest(request)}
                disabled={isProcessing}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.userInfo}>
                        {request.photo_profil_url ? (
                            <Image
                                source={{ uri: request.photo_profil_url }}
                                style={styles.profilePhoto}
                            />
                        ) : (
                            <View style={styles.profilePhotoPlaceholder}>
                                <Ionicons name="person" size={24} color={Colors.secondaryText} />
                            </View>
                        )}
                        <View style={styles.userDetails}>
                            <Text style={styles.userName}>{request.full_name}</Text>
                            <Text style={styles.username}>@{request.nom_utilisateur}</Text>
                        </View>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(request.status)}</Text>
                    </View>
                </View>

                <Text style={styles.dateText}>
                    Demandé le {new Date(request.created_at).toLocaleDateString('fr-FR')}
                </Text>

                {request.status === 'pending' && (
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.approveButton]}
                            onPress={() => handleApproveReject(request.id, 'approved')}
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <ActivityIndicator size="small" color={Colors.primaryText} />
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={20} color={Colors.primaryText} />
                                    <Text style={styles.actionButtonText}>Approuver</Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.actionButton, styles.rejectButton]}
                            onPress={() => handleApproveReject(request.id, 'rejected')}
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <ActivityIndicator size="small" color={Colors.primaryText} />
                            ) : (
                                <>
                                    <Ionicons name="close-circle" size={20} color={Colors.primaryText} />
                                    <Text style={styles.actionButtonText}>Rejeter</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    const renderDetailModal = () => {
        if (!selectedRequest) return null;

        return (
            <Modal
                visible={!!selectedRequest}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setSelectedRequest(null)}
            >
                <View style={styles.modalOverlay}>
                    <SafeAreaView style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Détails de la demande</Text>
                            <TouchableOpacity
                                onPress={() => setSelectedRequest(null)}
                                style={styles.closeButton}
                            >
                                <Ionicons name="close" size={28} color={Colors.primaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalContent}>
                            <View style={styles.detailSection}>
                                <Text style={styles.detailLabel}>Nom complet :</Text>
                                <Text style={styles.detailValue}>{selectedRequest.full_name}</Text>
                            </View>

                            <View style={styles.detailSection}>
                                <Text style={styles.detailLabel}>Nom d'utilisateur :</Text>
                                <Text style={styles.detailValue}>@{selectedRequest.nom_utilisateur}</Text>
                            </View>

                            <View style={styles.detailSection}>
                                <Text style={styles.detailLabel}>Statut :</Text>
                                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedRequest.status) }]}>
                                    <Text style={styles.statusText}>{getStatusText(selectedRequest.status)}</Text>
                                </View>
                            </View>

                            <View style={styles.photoSection}>
                                <Text style={styles.photoSectionTitle}>Photo de la pièce d'identité</Text>
                                <TouchableOpacity onPress={() => openImageModal(selectedRequest.cni_photo_url)}>
                                    <Image
                                        source={{ uri: selectedRequest.cni_photo_url }}
                                        style={styles.documentPhoto}
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.photoSection}>
                                <Text style={styles.photoSectionTitle}>Selfie avec la pièce d'identité</Text>
                                <TouchableOpacity onPress={() => openImageModal(selectedRequest.selfie_cni_url)}>
                                    <Image
                                        source={{ uri: selectedRequest.selfie_cni_url }}
                                        style={styles.documentPhoto}
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.photoSection}>
                                <Text style={styles.photoSectionTitle}>Capture d'écran du profil ChatWorld</Text>
                                <TouchableOpacity onPress={() => openImageModal(selectedRequest.chatworld_photo_url)}>
                                    <Image
                                        source={{ uri: selectedRequest.chatworld_photo_url }}
                                        style={styles.documentPhoto}
                                        resizeMode="contain"
                                    />
                                </TouchableOpacity>
                            </View>

                            {selectedRequest.status === 'pending' && (
                                <View style={styles.modalActions}>
                                    <TouchableOpacity
                                        style={[styles.modalActionButton, styles.approveButton]}
                                        onPress={() => {
                                            handleApproveReject(selectedRequest.id, 'approved');
                                        }}
                                    >
                                        <Ionicons name="checkmark-circle" size={24} color={Colors.primaryText} />
                                        <Text style={styles.modalActionButtonText}>Approuver</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.modalActionButton, styles.rejectButton]}
                                        onPress={() => {
                                            handleApproveReject(selectedRequest.id, 'rejected');
                                        }}
                                    >
                                        <Ionicons name="close-circle" size={24} color={Colors.primaryText} />
                                        <Text style={styles.modalActionButtonText}>Rejeter</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </ScrollView>
                    </SafeAreaView>
                </View>
            </Modal>
        );
    };

    const renderImageModal = () => {
        return (
            <Modal
                visible={imageModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setImageModalVisible(false)}
            >
                <View style={styles.imageModalOverlay}>
                    <TouchableOpacity
                        style={styles.imageModalClose}
                        onPress={() => setImageModalVisible(false)}
                    >
                        <Ionicons name="close-circle" size={40} color={Colors.primaryText} />
                    </TouchableOpacity>
                    <Image
                        source={{ uri: currentImage }}
                        style={styles.fullscreenImage}
                        resizeMode="contain"
                    />
                </View>
            </Modal>
        );
    };

    const pendingRequests = requests.filter(r => r.status === 'pending');
    const processedRequests = requests.filter(r => r.status !== 'pending');

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.primaryBackground} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Demandes de Badge Bleu</Text>
                <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                    <Ionicons name="refresh" size={24} color={Colors.primaryText} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                    <Text style={styles.loadingText}>Chargement des demandes...</Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.scrollView}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
                    }
                >
                    {pendingRequests.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                En attente ({pendingRequests.length})
                            </Text>
                            {pendingRequests.map(renderRequestCard)}
                        </View>
                    )}

                    {processedRequests.length > 0 && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                Traitées ({processedRequests.length})
                            </Text>
                            {processedRequests.map(renderRequestCard)}
                        </View>
                    )}

                    {requests.length === 0 && (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="checkbox-outline" size={64} color={Colors.secondaryText} />
                            <Text style={styles.emptyText}>Aucune demande de badge bleu</Text>
                        </View>
                    )}
                </ScrollView>
            )}

            {renderDetailModal()}
            {renderImageModal()}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 12,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    backButton: {
        padding: 5,
    },
    refreshButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
        textAlign: 'center',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: Colors.secondaryText,
        fontSize: 16,
    },
    scrollView: {
        flex: 1,
    },
    section: {
        padding: 15,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.accent,
        marginBottom: 15,
    },
    requestCard: {
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 10,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    profilePhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 12,
    },
    profilePhotoPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.secondaryBackground,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    userDetails: {
        flex: 1,
    },
    userName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    username: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginTop: 2,
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
    },
    statusText: {
        color: Colors.primaryText,
        fontSize: 12,
        fontWeight: 'bold',
    },
    dateText: {
        fontSize: 13,
        color: Colors.secondaryText,
        marginBottom: 10,
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 8,
        marginHorizontal: 5,
    },
    approveButton: {
        backgroundColor: Colors.success,
    },
    rejectButton: {
        backgroundColor: Colors.danger,
    },
    actionButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
        marginLeft: 5,
        fontSize: 14,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 50,
    },
    emptyText: {
        marginTop: 15,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
        backgroundColor: Colors.secondaryBackground,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        flex: 1,
    },
    closeButton: {
        padding: 5,
    },
    modalContent: {
        flex: 1,
        padding: 20,
    },
    detailSection: {
        marginBottom: 20,
    },
    detailLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 5,
    },
    detailValue: {
        fontSize: 16,
        color: Colors.primaryText,
        fontWeight: '500',
    },
    photoSection: {
        marginBottom: 25,
    },
    photoSectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 10,
    },
    documentPhoto: {
        width: '100%',
        height: 250,
        borderRadius: 10,
        backgroundColor: Colors.secondaryBackground,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        marginBottom: 30,
    },
    modalActionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 15,
        borderRadius: 10,
        marginHorizontal: 5,
    },
    modalActionButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
    imageModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageModalClose: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 10,
    },
    fullscreenImage: {
        width: '100%',
        height: '100%',
    },
});

export default EcranAdminBadgeRequests;
