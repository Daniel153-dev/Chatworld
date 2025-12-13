import { StyleSheet, Dimensions } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const NUM_COLUMNS = 3; // Grille 3x3 
const ITEM_MARGIN = 1; // Marge minimale pour maximiser la taille
const HORIZONTAL_PADDING = 4; // Padding minimal
const ITEM_SIZE = Math.floor((screenWidth - (HORIZONTAL_PADDING * 2) - (ITEM_MARGIN * 2)) / NUM_COLUMNS);
const ITEM_HEIGHT = ITEM_SIZE * 1.5; // Encore plus de hauteur

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    darkOverlay: 'rgba(0,0,0,0.6)',
    followButtonBackground: '#bb33ff',
    followButtonText: '#ffffff',
    separator: '#660066',
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: Colors.primaryBackground,
        alignItems: 'center',
        paddingTop: 50, // Plus de padding en haut pour éviter la zone de notification
        paddingBottom: 20,
        paddingHorizontal: 10,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        color: Colors.primaryText,
        marginTop: 10,
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
        padding: 20,
    },
    errorText: {
        color: Colors.danger,
        textAlign: 'center',
        fontSize: 16,
        marginBottom: 15,
    },
    photo: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 3,
        borderColor: Colors.accent,
        marginBottom: 10,
    },
    nameBadgeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
    },
    nom: {
        fontSize: 26,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    badgeIcon: {
        width: 24,
        height: 24,
        marginLeft: 8,
    },
    proStatusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 15,
        paddingHorizontal: 10,
        paddingVertical: 5,
        marginBottom: 10,
    },
    proStatusLabel: {
        fontWeight: 'bold',
        color: Colors.accent,
        fontSize: 12,
    },
    proStatusValue: {
        color: Colors.primaryText,
        fontSize: 12,
        fontWeight: '600',
    },
    proCategoryValue: {
        color: Colors.secondaryText,
        fontSize: 12,
        marginLeft: 5,
    },
    infoContainer: {
        width: '90%',
        marginTop: 10,
        paddingHorizontal: 15,
    },
    info: {
        color: Colors.secondaryText,
        fontSize: 14,
        textAlign: 'center',
    },
    followCountsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '80%',
        marginVertical: 20,
    },
    followCountItem: {
        alignItems: 'center',
    },
    followCountNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    followCountLabel: {
        color: Colors.secondaryText,
        fontSize: 14,
    },
    actionButtonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '95%',
        marginBottom: 20,
        paddingHorizontal: 10,
    },
    actionButton: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 20,
        marginHorizontal: 4,
    },
    followButton: {
        backgroundColor: Colors.followButtonBackground,
    },
    unfollowButton: {
        backgroundColor: Colors.secondaryBackground,
        borderWidth: 1,
        borderColor: Colors.accent,
    },
    messageButton: {
        backgroundColor: Colors.tertiaryBackground,
    },
    blockButton: {
        backgroundColor: Colors.danger,
    },
    unblockButton: {
        backgroundColor: Colors.followButtonBackground,
    },
    donateButton: {
        backgroundColor: '#bb33ff',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButtonText: {
        color: Colors.followButtonText,
        fontWeight: 'bold',
        fontSize: 14,
    },
    
    // Styles pour les onglets
    tabContainer: {
        flexDirection: 'row',
        width: '100%',
        backgroundColor: Colors.secondaryBackground,
        marginBottom: 10,
        borderRadius: 0,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 15,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        borderBottomColor: Colors.accent,
        backgroundColor: Colors.tertiaryBackground,
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.secondaryText,
    },
    activeTabText: {
        color: Colors.accent,
        fontWeight: 'bold',
    },
    
    // Styles pour le contenu avec texte sur les miniatures
    thumbnailTextContainer: {
        position: 'absolute',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 5,
    },
    thumbnailText: {
        color: Colors.primaryText,
        fontSize: 12,
        fontWeight: 'bold',
    },
    
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginTop: 20,
        marginBottom: 10,
        alignSelf: 'flex-start',
        marginLeft: 20,
    },
    videoGrid: {
        paddingBottom: 20,
        backgroundColor: Colors.primaryBackground,
        paddingTop: 10,
    },
    videoGridItem: {
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
    },
    videoCard: {
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
    },
    photoCard: {
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
    },
    columnWrapperStyle: {
        paddingHorizontal: HORIZONTAL_PADDING,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        flexDirection: 'row',
        flexWrap: 'nowrap',
        width: '100%',
        marginBottom: ITEM_MARGIN,
    },
    videoRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        paddingHorizontal: HORIZONTAL_PADDING,
        marginBottom: ITEM_MARGIN,
    },
    photoImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    videoThumbnailContainer: {
        width: '100%',
        aspectRatio: 9 / 16, // Format portrait TikTok
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    thumbnailImage: {
        ...StyleSheet.absoluteFillObject,
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    thumbnailOverlay: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        padding: 8,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    overlayItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    overlayText: {
        color: Colors.primaryText,
        marginLeft: 4,
        fontSize: 14,
        fontWeight: 'bold',
    },
    centerMessage: {
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 150,
        width: '100%',
        paddingHorizontal: 20,
    },
    noVideosText: {
        color: Colors.secondaryText,
        fontSize: 16,
        textAlign: 'center',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: Colors.darkOverlay,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        width: '90%',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 20,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: Colors.separator,
        paddingBottom: 10,
        marginBottom: 15,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    closeButton: {
        padding: 5,
    },
    closeButtonText: {
        fontSize: 18,
        color: Colors.accent,
    },
    noDataText: {
        color: Colors.secondaryText,
        textAlign: 'center',
        marginTop: 20,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: Colors.separator,
    },
    listItemPhoto: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 15,
    },
    listItemTextContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 1,
    },
    listItemText: {
        color: Colors.primaryText,
        fontSize: 16,
        marginRight: 5,
    },
    listItemVerifiedBadge: {
        width: 16,
        height: 16,
    },
    listLoadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        height: 100,
    },
    listEmptyContainer: {
        padding: 20,
        alignItems: 'center',
    },
    listEmptyText: {
        color: Colors.secondaryText,
        textAlign: 'center',
    },
    // Styles pour le squelette de chargement
    skeletonContainer: {
        alignItems: 'center',
        paddingVertical: 20,
        width: '100%',
    },
    skeletonPhoto: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: Colors.tertiaryBackground,
        marginBottom: 10,
    },
    skeletonTextContainer: {
        alignItems: 'center',
        marginBottom: 10,
    },
    skeletonTextLong: {
        width: 150,
        height: 25,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 5,
        marginBottom: 8,
    },
    skeletonTextShort: {
        width: 100,
        height: 18,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 5,
    },
    skeletonBio: {
        width: '80%',
        height: 40,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 5,
        marginBottom: 20,
    },
    skeletonFollowContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '80%',
        marginBottom: 20,
    },
    skeletonFollowItem: {
        width: 80,
        height: 40,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 10,
    },
    skeletonButtonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '95%',
        paddingHorizontal: 10,
    },
    skeletonButton: {
        flex: 1,
        height: 40,
        backgroundColor: Colors.tertiaryBackground,
        borderRadius: 20,
        marginHorizontal: 4,
    },
    skeletonVideo: {
        width: '100%',
        aspectRatio: 4 / 5,
        backgroundColor: Colors.tertiaryBackground,
    },
    // Styles pour la boutique
    productOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    productName: {
        color: Colors.primaryText,
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    productPrice: {
        color: Colors.accent,
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 1,
    },
    productStock: {
        color: Colors.secondaryText,
        fontSize: 10,
    },
    productCard: {
        flex: 1,
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
        position: 'relative',
    },
    productImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    carouselIconContainer: {
        position: 'absolute',
        top: 5,
        right: 5,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 15,
        padding: 3,
    },

    // Styles pour le bouton de réessai
    retryButton: {
        marginTop: 10,
        paddingHorizontal: 20,
        paddingVertical: 8,
        backgroundColor: '#bb33ff',
        borderRadius: 5,
        alignItems: 'center',
    },

    retryButtonText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default styles;
export { NUM_COLUMNS, ITEM_MARGIN, ITEM_SIZE, ITEM_HEIGHT, HORIZONTAL_PADDING };