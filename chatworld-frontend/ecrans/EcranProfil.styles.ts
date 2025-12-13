import { StyleSheet, Dimensions, Platform, StatusBar } from 'react-native';

const Colors = {
    primaryBackground: '#1a001a',
    secondaryBackground: '#330033',
    tertiaryBackground: '#4d004d',
    primaryText: '#ffffff',
    secondaryText: '#cccccc',
    accent: '#bb33ff',
    danger: '#ff4d4d',
    border: '#660066',
    verifiedBadge: '#33b5e5', // Un bleu ciel pour le badge vérifié
    darkOverlay: 'rgba(0,0,0,0.6)',
    followButtonBackground: '#bb33ff',
    followButtonText: '#ffffff',
    separator: '#660066',
};

const { width: screenWidth } = Dimensions.get('window');
const NUM_COLUMNS = 3; // Grille 3x3 
const ITEM_MARGIN = 1; // Marge minimale pour maximiser la taille
const HORIZONTAL_PADDING = 4; // Padding minimal
const ITEM_SIZE = Math.floor((screenWidth - (HORIZONTAL_PADDING * 2) - (ITEM_MARGIN * 2)) / NUM_COLUMNS);
const ITEM_HEIGHT = ITEM_SIZE * 1.5; // Encore plus de hauteur

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.primaryBackground,
    },
    safeArea: {
        backgroundColor: Colors.primaryBackground,
    },
    androidStatusBarSpacer: {
        height: StatusBar.currentHeight || 25,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryBackground,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    headerContent: {
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderBottomColor: Colors.separator,
    },
    photoContainer: {
        position: 'relative',
        alignItems: 'center',
        marginBottom: 10,
    },
    photo: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        borderColor: Colors.accent,
    },
    modifierTexte: {
        position: 'absolute',
        bottom: 0,
        right: -5,
        backgroundColor: Colors.darkOverlay,
        color: Colors.primaryText,
        fontSize: 10,
        fontWeight: 'bold',
        paddingVertical: 2,
        paddingHorizontal: 5,
        borderRadius: 5,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
    },
    nom: {
        fontSize: 24,
        fontWeight: 'bold',
        color: Colors.primaryText,
        marginRight: 5,
    },
    verifiedBadgeImage: {
        width: 20,
        height: 20,
        tintColor: Colors.verifiedBadge,
    },
    emailText: {
        fontSize: 14,
        color: Colors.secondaryText,
        marginBottom: 5,
    },
    proStatusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    proStatusLabel: {
        fontSize: 14,
        color: Colors.secondaryText,
    },
    proStatusValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    proCategoryValue: {
        fontSize: 14,
        color: Colors.primaryText,
    },
    followCountsContainer: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-around',
        marginBottom: 15,
    },
    followCountItem: {
        alignItems: 'center',
    },
    followCountNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    followCountLabel: {
        fontSize: 12,
        color: Colors.secondaryText,
    },
    infoContainer: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 15,
    },
    bioDisplayContainer: {
        alignItems: 'center',
    },
    infoBio: {
        fontSize: 14,
        textAlign: 'center',
        color: Colors.secondaryText,
        lineHeight: 20,
        marginBottom: 10,
    },
    bioEditContainer: {
        width: '100%',
        alignItems: 'center',
    },
    bioInput: {
        width: '90%',
        borderColor: Colors.border,
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        textAlign: 'center',
        marginBottom: 10,
        minHeight: 50,
        maxHeight: 100,
        backgroundColor: Colors.secondaryBackground,
        color: Colors.primaryText,
    },
    saveBioButton: {
        backgroundColor: Colors.tertiaryBackground,
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 20,
    },
    saveBioButtonText: {
        color: Colors.primaryText,
        fontWeight: 'bold',
    },
    editBioButton: {
        paddingVertical: 5,
        paddingHorizontal: 10,
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
    },
    editBioButtonText: {
        color: Colors.accent,
        fontSize: 12,
        fontWeight: '600',
    },
    videoDescriptionInput: {
        width: '90%',
        borderColor: Colors.border,
        borderWidth: 1,
        borderRadius: 8,
        padding: 10,
        marginBottom: 15,
        minHeight: 40,
        maxHeight: 80,
        backgroundColor: Colors.secondaryBackground,
        color: Colors.primaryText,
    },
    profileActionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginBottom: 20,
    },
    iconButton: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.tertiaryBackground,
        width: 80,
        height: 70,
        borderRadius: 10,
        marginHorizontal: 5,
    },
    iconButtonText: {
        color: Colors.primaryText,
        fontSize: 12,
        marginTop: 5,
        textAlign: 'center',
    },
    logoutButtonGrid: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.danger,
        width: 80,
        height: 70,
        borderRadius: 10,
        marginHorizontal: 5,
    },
    logoutButtonGridText: {
        color: Colors.primaryText,
        fontSize: 12,
        textAlign: 'center',
    },
    videoCountContainer: {
        width: '100%',
        alignItems: 'flex-start',
        paddingHorizontal: 15,
    },
    videoCountText: {
        fontSize: 14,
        color: Colors.secondaryText,
        fontWeight: 'bold',
    },
    videoSectionHeader: {
        width: '100%',
        paddingHorizontal: 15,
        paddingTop: 10,
        paddingBottom: 5,
        borderBottomWidth: 1,
        borderBottomColor: Colors.separator,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    videoGrid: {
        paddingBottom: 20,
        backgroundColor: Colors.primaryBackground,
        paddingTop: 10,
    },
    videoCard: {
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
    },
    noVideosText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
        color: Colors.secondaryText,
    },
    errorText: {
        textAlign: 'center',
        fontSize: 16,
        color: Colors.danger,
        marginTop: 20,
    },
    retryButton: {
        backgroundColor: Colors.accent,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
        marginTop: 15,
    },
    retryButtonText: {
        color: Colors.primaryText,
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.darkOverlay,
    },
    modalContent: {
        width: '90%',
        maxHeight: '80%',
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 15,
        padding: 20,
        alignItems: 'center',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: Colors.separator,
        paddingBottom: 10,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: Colors.primaryText,
    },
    closeButton: {
        padding: 5,
    },
    closeButtonText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.danger,
    },
    listLoadingIndicator: {
        marginTop: 20,
    },
    noDataText: {
        marginTop: 20,
        color: Colors.secondaryText,
        fontSize: 14,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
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
    listItemNameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    listItemText: {
        fontSize: 16,
        color: Colors.primaryText,
        fontWeight: '500',
    },
    listItemVerifiedBadge: {
        width: 16,
        height: 16,
        marginLeft: 5,
        tintColor: Colors.verifiedBadge,
    },

    // ----------------------------------------------------
    // NOUVEAUX STYLES POUR LE SQUELETTE DE CHARGEMENT
    // ----------------------------------------------------
    skeletonContainer: {
        backgroundColor: Colors.primaryBackground,
        padding: 16,
    },
    skeletonHeader: {
        alignItems: 'center',
        marginBottom: 20,
    },
    skeletonPhoto: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: Colors.secondaryBackground,
    },
    skeletonText: {
        height: 14,
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 4,
        marginBottom: 8,
    },
    skeletonName: {
        width: '60%',
        height: 20,
        marginTop: 10,
    },
    skeletonEmail: {
        width: '40%',
    },
    skeletonBio: {
        width: '80%',
        height: 12,
        marginTop: 10,
    },
    skeletonCountsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 10,
    },
    skeletonCount: {
        width: 60,
        height: 16,
        marginHorizontal: 10,
        backgroundColor: Colors.secondaryBackground,
    },
    skeletonActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: 20,
        width: '100%',
        paddingHorizontal: 15,
    },
    skeletonActionItem: {
        width: 80,
        height: 70,
        backgroundColor: Colors.secondaryBackground,
        borderRadius: 10,
        marginHorizontal: 5,
    },
    skeletonSectionHeader: {
        width: '30%',
        height: 18,
        marginTop: 30,
        marginBottom: 10,
        backgroundColor: Colors.secondaryBackground,
    },
    skeletonGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: ITEM_MARGIN,
    },
    skeletonVideoCard: {
        width: ITEM_SIZE,
        height: ITEM_HEIGHT,
        backgroundColor: Colors.secondaryBackground,
        margin: ITEM_MARGIN,
        borderRadius: 8,
    },
    // NOUVEAUX STYLES POUR LES ONGLES PHOTOS ET VIDEOS
    // ----------------------------------------------------
    tabContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        width: '100%',
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        marginTop: 10,
        marginBottom: 10,
    },
    tabButton: {
        paddingVertical: 12,
        flex: 1,
        alignItems: 'center',
        position: 'relative',
    },
    refreshButton: {
        padding: 8,
        marginLeft: 10,
        borderRadius: 20,
        backgroundColor: 'rgba(187, 51, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabText: {
        color: Colors.secondaryText,
        fontSize: 16,
        fontWeight: 'bold',
    },
    activeTab: {
        borderBottomWidth: 2,
        borderBottomColor: Colors.accent,
    },
    activeTabText: {
        color: Colors.primaryText,
    },
    // Styles pour les cartes photo (grille 3x3 comme TikTok)
    photoCard: {
        marginRight: ITEM_MARGIN,
        marginBottom: ITEM_MARGIN,
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: Colors.secondaryBackground,
    },
    photoImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    carouselIconContainer: {
        position: 'absolute',
        top: 5,
        right: 5,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 15,
        padding: 3,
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
    refreshHintText: {
        color: Colors.secondaryText,
        fontSize: 12,
        textAlign: 'center',
        marginTop: 10,
        paddingHorizontal: 20,
        fontStyle: 'italic',
    },
});

export default styles;
export { NUM_COLUMNS, ITEM_MARGIN, ITEM_SIZE, ITEM_HEIGHT, HORIZONTAL_PADDING };