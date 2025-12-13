// StoriesStyles.js
import { StyleSheet, Dimensions, Platform, StatusBar } from 'react-native'; // Assurez-vous d'importer Platform et StatusBar si nécessaire

const { width, height } = Dimensions.get('window');

export const AppStyles = StyleSheet.create({
    // ... vos styles existants ici ...

    container: {
        flex: 1,
        backgroundColor: '#f0f2f5',
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        fontSize: 28,
        fontWeight: 'bold',
        padding: 15,
        color: '#333',
    },
    // Styles pour la section "Ma Story"
    myStoryContainer: {
        marginBottom: 20,
        paddingHorizontal: 15,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
    },
    addStoryButton: {
        backgroundColor: '#007bff',
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute', // Pour le placer à côté du titre ou en bas à droite
        right: 15,
        top: 0,
        zIndex: 1, // Pour s'assurer qu'il est cliquable
    },
    addStoryButtonText: {
        color: '#fff',
        fontSize: 30,
        fontWeight: 'bold',
    },
    myStoriesList: {
        paddingVertical: 10,
    },
    myStoryItem: {
        width: 100,
        height: 150,
        borderRadius: 10,
        backgroundColor: '#fff',
        marginRight: 10,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#ddd',
        position: 'relative',
    },
    myStoryMedia: {
        width: '100%',
        height: '100%',
        borderRadius: 10,
    },
    myStoryCaption: {
        position: 'absolute',
        bottom: 5,
        color: '#fff',
        fontSize: 12,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 5,
        borderRadius: 3,
    },
    myStoryTime: {
        position: 'absolute',
        top: 5,
        right: 5,
        color: '#fff',
        fontSize: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 5,
        borderRadius: 3,
    },
    deleteStoryButton: {
        position: 'absolute',
        top: 5,
        left: 5,
        backgroundColor: 'rgba(255,0,0,0.7)',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    deleteStoryButtonText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    pendingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
    },
    pendingText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },

    // Styles pour la section "Stories Publiques"
    publicStoriesSection: {
        paddingHorizontal: 15,
        marginBottom: 20,
    },
    storyScrollContainer: {
        paddingVertical: 10,
    },
    storyThumbnailContainer: {
        marginRight: 15,
        alignItems: 'center',
    },
    storyAvatar: {
        width: 70,
        height: 70,
        borderRadius: 35,
        borderWidth: 3,
        borderColor: '#007bff',
        marginBottom: 5,
    },
    storyUsername: {
        fontSize: 12,
        color: '#555',
        textAlign: 'center',
    },
    noStoriesText: {
        textAlign: 'center',
        color: '#777',
        marginTop: 10,
        fontStyle: 'italic',
    },

    // Styles pour le Modal d'Upload
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f0f2f5',
        padding: 20,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    modalHeader: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#333',
    },
    chooseMediaButton: {
        backgroundColor: '#28a745',
        padding: 15,
        borderRadius: 8,
        marginBottom: 20,
        width: '80%',
        alignItems: 'center',
    },
    chooseMediaButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    mediaPreviewContainer: {
        width: '100%',
        height: height * 0.4, // 40% de la hauteur de l'écran
        marginBottom: 20,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#ddd',
        position: 'relative',
    },
    mediaPreview: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    clearMediaButton: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(255,0,0,0.7)',
        borderRadius: 15,
        width: 30,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    clearMediaButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    captionInput: {
        width: '100%',
        height: 80,
        borderColor: '#ddd',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingTop: 10,
        marginBottom: 20,
        backgroundColor: '#fff',
        textAlignVertical: 'top',
    },
    switchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 10,
        paddingHorizontal: 15,
    },
    switchLabel: {
        fontSize: 16,
        color: '#333',
    },
    publicNotice: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginBottom: 20,
        paddingHorizontal: 15,
    },
    uploadButton: {
        backgroundColor: '#007bff',
        padding: 15,
        borderRadius: 8,
        width: '80%',
        alignItems: 'center',
        marginBottom: 10,
    },
    uploadButtonDisabled: {
        backgroundColor: '#cccccc',
    },
    uploadButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    closeModalButton: {
        backgroundColor: '#dc3545',
        padding: 15,
        borderRadius: 8,
        width: '80%',
        alignItems: 'center',
    },
    closeModalButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f0f2f5',
    },


    // NOUVEAUX STYLES POUR LE MODAL DE VISUALISATION (ceux que vous avez dans StoryScreen.tsx)
    storyViewerContainer: {
        flex: 1,
        backgroundColor: 'black',
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressBarContainer: {
        flexDirection: 'row',
        position: 'absolute',
        top: Platform.OS === 'android' ? 10 : 50, // Ajustez si nécessaire pour iOS/Android
        left: 0,
        right: 0,
        zIndex: 10,
        paddingHorizontal: 10,
        justifyContent: 'space-between',
    },
    progressBarSegment: {
        flex: 1,
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.5)',
        marginHorizontal: 2,
        borderRadius: 2,
    },
    progressBarSegmentFilled: {
        backgroundColor: 'rgba(255,255,255,0.9)',
    },
    progressBarSegmentCurrent: {
        backgroundColor: '#fff',
    },
    storyUserHeader: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 30 : 70, // Ajustez si nécessaire
        left: 0,
        right: 0,
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
    },
    storyViewerAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#fff',
    },
    storyViewerUsername: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1, // Prend l'espace restant
    },
    storyViewerCloseButton: {
        padding: 10,
    },
    storyViewerCloseButtonText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    mediaViewerWrapper: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    storyMediaViewer: {
        width: '100%',
        height: '100%',
        backgroundColor: 'black', // Fond noir pour la vidéo/image
    },
    storyNavigationButtons: {
        position: 'absolute',
        bottom: 0,
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
    },
    navButtonLeft: {
        flex: 1,
    },
    navButtonRight: {
        flex: 1,
    },
    storyCaptionOverlay: {
        position: 'absolute',
        bottom: 50, // Au-dessus des boutons de navigation si présents
        left: 0,
        right: 0,
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: 'rgba(0,0,0,0.5)', // Fond semi-transparent pour la lisibilité
        alignItems: 'center',
    },
    storyCaptionText: {
        color: '#fff',
        fontSize: 16,
        textAlign: 'center',
    },
});