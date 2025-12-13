import React, { useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { TypeNavigation, MessagesStackParams } from '../App';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import { useConversationLoader } from '../fonctionecranmessage/useConversationLoader';
import { useConversationActions } from '../fonctionecranmessage/useConversationActions';
import ConversationList from '../fonctionecranmessage/ConversationList';
import MutualFollowersOnline from '../components/MutualFollowersOnline';
import { ConversationListItem } from '../fonctionecranmessage/messageTypes';
import styles, { Colors } from '../ecrans/MessageScreenStyles';

type ListeConversationsScreenNavigationProp = NativeStackNavigationProp<MessagesStackParams, 'ListeConversations'>;

const ListeConversationsScreen: React.FC = () => {
    const navigation = useNavigation<ListeConversationsScreenNavigationProp>();
    const { user } = useAuth();
    const currentUserId = user?.id || null;

    const {
        pendingConversations,
        loading,
        loadConversationList,
        searchQuery,
        setSearchQuery,
        showPendingRequestsView,
        setShowPendingRequestsView,
        filteredConversations,
    } = useConversationLoader({ currentUserId });

    const { handleAcceptRequest: acceptRequest, handleDeclineRequest: declineRequest, deleteConversation } = useConversationActions({
        onActionSuccess: loadConversationList,
        currentUserId
    });

    // Wrapper functions pour adapter les signatures de fonction
    const handleAcceptRequest = useCallback((conversationId: string) => {
        if (currentUserId) {
            acceptRequest(currentUserId, conversationId);
        }
    }, [acceptRequest, currentUserId]);

    const handleDeclineRequest = useCallback((conversationId: string) => {
        if (currentUserId) {
            declineRequest(currentUserId, conversationId);
        }
    }, [declineRequest, currentUserId]);

    const handleDeleteConversation = useCallback((conversationId: string) => {
        deleteConversation(conversationId);
    }, [deleteConversation]);

    useFocusEffect(
        useCallback(() => {
            console.log('📱 ListeConversationsScreen focused:', { currentUserId });
            if (currentUserId) {
                console.log('🔄 Force loading conversations...');
                loadConversationList();
            }
        }, [currentUserId, loadConversationList])
    );

    const handleSelectConversation = useCallback((item: ConversationListItem) => {
        const photoToPass = item.otherUserPhoto && item.otherUserPhoto.trim() !== '' ? item.otherUserPhoto : null;

        console.log('🚀 Navigating to EcranMessage with photo:', {
            originalPhoto: item.otherUserPhoto,
            photoToPass: photoToPass,
            photoType: typeof item.otherUserPhoto,
            userId: item.otherUserId
        });

        navigation.navigate('EcranMessage', {
            otherUserId: item.otherUserId,
            otherUserPrenom: item.otherUserPrenom,
            otherUserNom: item.otherUserNom,
            otherUserPhoto: photoToPass,
            otherUserVerified: item.otherUserVerified,
            otherUserIsAdmin: item.otherUserIsAdmin || false,
        });
    }, [navigation]);

    const handleOnlineUserPress = useCallback((userId: string, userPrenom: string, userNom: string, userPhoto: string | null, userVerified: boolean, isAdmin?: boolean) => {
        navigation.navigate('EcranMessage', {
            otherUserId: userId,
            otherUserPrenom: userPrenom,
            otherUserNom: userNom,
            otherUserPhoto: userPhoto || undefined,
            otherUserVerified: userVerified,
            otherUserIsAdmin: isAdmin || false,
        });
    }, [navigation]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Messages</Text>
                <TouchableOpacity
                    style={styles.toggleViewButton}
                    onPress={() => setShowPendingRequestsView(!showPendingRequestsView)}>
                    <Ionicons
                        name={showPendingRequestsView ? 'chatbubbles-outline' : 'person-add-outline'}
                        size={24}
                        color={Colors.accent}
                    />
                    {pendingConversations.length > 0 && !showPendingRequestsView && (
                        <View style={styles.pendingBadge}>
                            <Text style={styles.pendingBadgeText}>{pendingConversations.length}</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={Colors.secondaryText} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Rechercher des conversations..."
                    placeholderTextColor={Colors.secondaryText}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Section amis en ligne (followers mutuels) */}
            {currentUserId && (
                <MutualFollowersOnline
                    onUserPress={handleOnlineUserPress}
                    style={{ maxHeight: 120 }}
                />
            )}

            {/* Section conversations */}
            {currentUserId && (
                <View style={{ flex: 1 }}>
                    <ConversationList
                        conversations={filteredConversations as any}
                        pendingConversations={pendingConversations as any}
                        loading={loading}
                        onSelectConversation={handleSelectConversation}
                        onAcceptRequest={handleAcceptRequest}
                        onDeclineRequest={handleDeclineRequest}
                        onDeleteConversation={handleDeleteConversation}
                        showPendingRequestsView={showPendingRequestsView}
                        currentUserId={currentUserId}
                        onRefresh={loadConversationList}
                        onlineUsers={{}}
                    />
                </View>
            )}
        </View>
    );
};

export default ListeConversationsScreen;