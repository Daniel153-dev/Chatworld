import { StyleSheet, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    separator: '#660066',
    verifiedBadge: '#00BFFF',
    inputBackground: '#2a0033',
    overlay: 'transparent', // Complètement transparent pour voir l'arrière-plan clairement
};

export default StyleSheet.create({
    modalContainer: {
        flex: 1,
        backgroundColor: Colors.overlay,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.secondaryBackground,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: height * 0.85, // Augmenté de 75% à 85% de la hauteur d'écran
        paddingBottom: 0,
        borderWidth: 2,
        borderColor: Colors.accent,
        borderBottomWidth: 0,
        shadowColor: Colors.accent,
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 2,
        borderBottomColor: Colors.separator,
        backgroundColor: Colors.tertiaryBackground,
    },
    headerSimple: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: Colors.tertiaryBackground,
    },
    headerSpacer: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    closeButton: {
        padding: 5,
        borderRadius: 15,
        backgroundColor: 'rgba(187, 51, 255, 0.2)',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
    },
    loadingText: {
        color: Colors.secondaryText,
        marginTop: 12,
        fontSize: 16,
    },
    imageSection: {
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 20,
        backgroundColor: Colors.secondaryBackground,
    },
    centerImage: {
        width: 180,
        height: 180,
        opacity: 1.0,
        marginBottom: 15,
    },
    imageTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginBottom: 8,
        textAlign: 'center',
    },
    imageSubtitle: {
        fontSize: 14,
        color: Colors.secondaryText,
        textAlign: 'center',
        fontStyle: 'italic',
    },
    commentsContainer: {
        flex: 1,
    },
    commentsList: {
        flex: 1,
        paddingHorizontal: 15,
        paddingTop: 10,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        color: Colors.primaryText,
        fontSize: 18,
        fontWeight: '600',
        marginTop: 15,
        textAlign: 'center',
    },
    emptySubText: {
        color: Colors.secondaryText,
        fontSize: 14,
        marginTop: 8,
        textAlign: 'center',
    },
    commentItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 18,
        paddingHorizontal: 10,
        paddingVertical: 12,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(187, 51, 255, 0.3)',
    },
    highlightedComment: {
        backgroundColor: 'rgba(187, 51, 255, 0.2)', // Couleur de fond plus marquée pour le commentaire mis en évidence
        borderColor: Colors.accent, // Bordure accent pour le commentaire mis en évidence
        borderWidth: 2,
        shadowColor: Colors.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    commentUserPhoto: {
        width: 36,
        height: 36,
        borderRadius: 18,
        marginRight: 12,
        borderWidth: 2,
        borderColor: Colors.accent,
    },
    commentContent: {
        flex: 1,
    },
    commentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    commentUserInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    commentUsername: {
        color: Colors.primaryText,
        fontSize: 14,
        fontWeight: 'bold',
        marginRight: 6,
    },
    verifiedBadge: {
        width: 14,
        height: 14,
        tintColor: Colors.verifiedBadge,
    },
    commentActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    commentDate: {
        color: Colors.secondaryText,
        fontSize: 12,
        marginRight: 8,
    },
    deleteButton: {
        padding: 4,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 68, 68, 0.1)',
    },
    commentText: {
        color: Colors.primaryText,
        fontSize: 14,
        lineHeight: 20,
    },
    inputContainer: {
        backgroundColor: Colors.tertiaryBackground,
        borderTopWidth: 2,
        borderTopColor: Colors.separator,
        paddingVertical: 12,
    },
    userPhoto: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 10,
        borderWidth: 2,
        borderColor: Colors.accent,
    },
    textInput: {
        flex: 1,
        backgroundColor: Colors.inputBackground,
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        maxHeight: 100,
        color: Colors.primaryText,
        fontSize: 16,
        borderWidth: 1,
        borderColor: Colors.separator,
    },
    sendButton: {
        backgroundColor: Colors.accent,
        padding: 10,
        borderRadius: 20,
        marginLeft: 8,
        shadowColor: Colors.accent,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
        elevation: 4,
    },
    sendButtonDisabled: {
        backgroundColor: '#666',
        shadowOpacity: 0,
        elevation: 0,
    },
    
    // Styles pour les réponses
    replyButton: {
        marginTop: 8,
        alignSelf: 'flex-start',
    },
    replyText: {
        color: Colors.secondaryText,
        fontSize: 12,
        fontWeight: 'bold',
    },
    repliesContainer: {
        marginTop: 12,
        marginLeft: 20,
        borderLeftWidth: 2,
        borderLeftColor: Colors.separator,
        paddingLeft: 12,
    },
    replyItem: {
        flexDirection: 'row',
        marginBottom: 12,
        paddingVertical: 8,
    },
    replyUserPhoto: {
        width: 24,
        height: 24,
        borderRadius: 12,
        marginRight: 8,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    replyContent: {
        flex: 1,
    },
    replyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    replyUsername: {
        color: Colors.primaryText,
        fontWeight: 'bold',
        fontSize: 12,
        marginRight: 8,
    },
    replyDate: {
        color: Colors.secondaryText,
        fontSize: 10,
        marginLeft: 'auto',
    },
    
    // Styles pour l'indicateur de réponse
    replyingToContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.secondaryBackground,
        padding: 8,
        marginHorizontal: 15,
        marginTop: 8,
        marginBottom: 8,
        borderRadius: 8,
        justifyContent: 'space-between',
    },
    replyingToText: {
        color: Colors.accent,
        fontSize: 12,
        fontWeight: 'bold',
        flex: 1,
    },
    cancelReplyButton: {
        padding: 4,
        marginLeft: 8,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 15,
        paddingTop: 0,
        paddingBottom: 8,
    },
});