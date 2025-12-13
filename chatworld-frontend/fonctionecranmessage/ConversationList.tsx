import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, SectionList, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ConversationListItem from './ConversationListItem';
import { ConversationListItem as ConversationItemType } from './messageTypes';
import styles, { Colors } from '../ecrans/MessageScreenStyles'; // Assurez-vous d'avoir mis à jour ce fichier de styles également

interface ConversationListProps {
    conversations: ConversationItemType[];
    pendingConversations?: ConversationItemType[];
    loading: boolean;
    onSelectConversation: (item: ConversationItemType) => void;
    onAcceptRequest: (conversationId: string) => void;
    onDeclineRequest: (conversationId: string) => void;
    onDeleteConversation?: (conversationId: string) => void;
    showPendingRequestsView: boolean;
    currentUserId: string;
    onRefresh: () => void;
    onlineUsers: { [key: string]: boolean }; // <-- Ajout de la prop
}

// Assurez-vous qu'il n'y a rien de plus que le code ci-dessous
const ConversationList: React.FC<ConversationListProps> = ({
    conversations,
    pendingConversations,
    loading,
    onSelectConversation,
    onAcceptRequest,
    onDeclineRequest,
    onDeleteConversation,
    showPendingRequestsView,
    onRefresh,
    onlineUsers, // <-- Récupération de la prop
}) => {
    // État pour gérer l'onglet actif : 'principal' ou 'general'
    const [activeTab, setActiveTab] = useState<'principal' | 'general'>('principal');
    const data = showPendingRequestsView ? pendingConversations : conversations;

    // Séparer les conversations selon l'onglet actif
    const sections = useMemo(() => {
        if (showPendingRequestsView || !data) {
            // Mode demandes en attente : pas de tabs
            return data ? [{ title: null, data }] : [];
        }

        // Filtrer selon l'onglet actif
        const mutualFollows = data.filter(conv => conv.isMutualFollow);
        const others = data.filter(conv => !conv.isMutualFollow);

        // Afficher les données selon l'onglet sélectionné
        if (activeTab === 'principal') {
            return mutualFollows.length > 0 ? [{ title: null, data: mutualFollows }] : [];
        } else {
            return others.length > 0 ? [{ title: null, data: others }] : [];
        }
    }, [data, showPendingRequestsView, activeTab]);

    // Compter les conversations de chaque type
    const { mutualCount, othersCount } = useMemo(() => {
        if (showPendingRequestsView || !data) return { mutualCount: 0, othersCount: 0 };
        return {
            mutualCount: data.filter(conv => conv.isMutualFollow).length,
            othersCount: data.filter(conv => !conv.isMutualFollow).length
        };
    }, [data, showPendingRequestsView]);

    // Debug uniquement si nécessaire
    if (__DEV__) {
        console.log('📋 ConversationList render:', {
            showPendingRequestsView,
            dataLength: data?.length || 0,
            sectionsCount: sections.length,
            loading
        });
    }

    // Utilise useCallback pour optimiser le rendu des éléments de la liste
    const renderItem = useCallback(({ item }: { item: ConversationItemType }) => (
        <ConversationListItem
            conversation={item}
            onPress={() => onSelectConversation(item)}
            onAccept={onAcceptRequest}
            onDecline={onDeclineRequest}
            onDelete={onDeleteConversation}
            otherUserOnline={onlineUsers[item.otherUserId] || false} // <-- Passage du statut en ligne
        />
    ), [onSelectConversation, onAcceptRequest, onDeclineRequest, onDeleteConversation, onlineUsers]);

    // Composant à afficher lorsque la liste est vide
    const renderEmptyListComponent = () => {
        // NE MONTRER LE LOADER QUE SI loading=true ET qu'on n'a AUCUNE donnée
        if (loading && (!data || data.length === 0)) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.accent} />
                </View>
            );
        }

        // Si on n'est pas en loading ou qu'on n'a pas de données, montrer le message vide
        if (!data || data.length === 0) {
            return (
                <View style={styles.emptyContainer}>
                    <Ionicons name="chatbubbles-outline" size={50} color={Colors.secondaryText} />
                    <Text style={styles.emptyText}>
                        {showPendingRequestsView ? "Aucune demande de message en attente." : "Commencez une nouvelle conversation."}
                    </Text>
                </View>
            );
        }

        return null;
    };

    // Render tabs (onglets Principal / Général)
    const renderTabs = () => {
        // Ne pas afficher les tabs en mode demandes en attente
        if (showPendingRequestsView) return null;

        return (
            <View style={styles.tabsContainer}>
                <TouchableOpacity
                    style={[
                        styles.tab,
                        activeTab === 'principal' && styles.tabActive
                    ]}
                    onPress={() => setActiveTab('principal')}
                >
                    <Text style={[
                        styles.tabText,
                        activeTab === 'principal' && styles.tabTextActive
                    ]}>
                        Principal
                    </Text>
                    {mutualCount > 0 && (
                        <View style={styles.tabBadge}>
                            <Text style={styles.tabBadgeText}>{mutualCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[
                        styles.tab,
                        activeTab === 'general' && styles.tabActive
                    ]}
                    onPress={() => setActiveTab('general')}
                >
                    <Text style={[
                        styles.tabText,
                        activeTab === 'general' && styles.tabTextActive
                    ]}>
                        Général
                    </Text>
                    {othersCount > 0 && (
                        <View style={styles.tabBadge}>
                            <Text style={styles.tabBadgeText}>{othersCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <View style={{ flex: 1 }}>
            {/* Onglets Principal / Général */}
            {renderTabs()}

            {/* Liste des conversations */}
            <SectionList
                sections={sections}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                style={{ flex: 1 }}
                contentContainerStyle={sections.length > 0 ? { flexGrow: 1, paddingBottom: 20 } : styles.emptyContainer}
                ListEmptyComponent={renderEmptyListComponent()}
                removeClippedSubviews={true}
                maxToRenderPerBatch={10}
                windowSize={10}
                refreshControl={
                    <RefreshControl
                        refreshing={loading && sections.length === 0}
                        onRefresh={onRefresh}
                        colors={[Colors.accent]}
                        tintColor={Colors.accent}
                    />
                }
            />
        </View>
    );
};

export default ConversationList;