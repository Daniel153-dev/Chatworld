// EcranDetailPhotoStyle.js

import { StyleSheet, Dimensions } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1a001a', // primaryBackground identique à FilActu
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a001a', // primaryBackground identique à FilActu
    },
    postItemContainer: {
        width: screenWidth,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        backgroundColor: '#1a001a', // primaryBackground identique à FilActu
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#660066', // separator identique à FilActu
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        marginLeft: 10,
    },
    authorsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#333',
        justifyContent: 'flex-start',
    },
    backButton: {
        padding: 5,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userInfoCoAuthor: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 10,
    },
    etSign: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginRight: 5,
    },
    profileImage: {
        width: 35,
        height: 35,
        borderRadius: 17.5,
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#444',
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userName: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15,
    },
    verifiedBadge: {
        width: 14,
        height: 14,
        marginLeft: 5,
    },
    collaborateButton: {
        marginLeft: 'auto',
        padding: 5,
    },
    carouselContainer: {
        position: 'relative',
        width: screenWidth,
        height: screenWidth,
    },
    imageWrapper: {
        width: screenWidth,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#111',
    },
    postImage: {
        width: '100%',
        height: '100%',
    },
    paginationContainer: {
        position: 'absolute',
        bottom: 10,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    paginationDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        marginHorizontal: 3,
    },
    postDetailsContainer: {
        paddingVertical: 10,
        paddingHorizontal: 15,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    actionGroup: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 20,
    },
    actionCount: {
        color: '#fff',
        marginLeft: 5,
        fontSize: 14,
    },
    descriptionUser: {
        fontWeight: 'bold',
    },
    dateText: {
        color: '#888',
        fontSize: 10,
        marginTop: 5,
    },
    // Styles additionnels pour le nouveau composant PhotoPostItem
    photoContainer: {
        width: screenWidth,
        marginBottom: 20,
    },
    photoPost: {
        backgroundColor: '#330033', // secondaryBackground identique à FilActu
        borderRadius: 15,
        overflow: 'hidden',
    },
    photoHeader: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#660066', // separator identique à FilActu
    },
    profileSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profilePhoto: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 12,
        borderWidth: 1,
        borderColor: '#bb33ff',
    },
    profileInfo: {
        flexShrink: 1,
        marginRight: 8,
    },
    postDate: {
        color: '#888',
        fontSize: 12,
        marginTop: 2,
    },
    photoScrollView: {
        width: screenWidth,
        height: screenWidth * 1.2,
    },
    photoImage: {
        width: screenWidth,
        height: screenWidth * 1.2, // Rectangle aspect ratio identique à FilActu
        backgroundColor: '#111',
    },
    ratingContainer: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#660066', // separator identique à FilActu
        backgroundColor: '#330033', // secondaryBackground identique à FilActu
    },
    footer: {
        padding: 12,
        backgroundColor: '#330033', // secondaryBackground identique à FilActu
    },
    actions: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 24,
    },
    actionText: {
        marginLeft: 4,
        fontSize: 12,
        color: '#fff',
    },
    description: {
        marginBottom: 8,
        lineHeight: 18,
        color: '#fff',
    },
    usernameInDesc: {
        fontWeight: '600',
        marginRight: 4,
        color: '#fff',
    },
    date: {
        color: '#888',
        fontSize: 12,
    },
    // Styles pour le carrousel de photos
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        bottom: 10,
        left: 0,
        right: 0,
    },
    paginationDotActive: {
        backgroundColor: '#fff',
        width: 10,
        height: 10,
        borderRadius: 5,
        marginHorizontal: 3,
    },
    // Styles pour co-auteur
    collaborationText: {
        color: '#bb33ff',
        fontSize: 12,
        fontWeight: 'bold',
        marginHorizontal: 4,
    },
    coAuthorSection: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 0, // Pas de marge pour coller à l'utilisateur principal
    },
    coAuthorPhoto: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 4,
        borderWidth: 1,
        borderColor: '#bb33ff',
    },
    coAuthorName: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
        flexShrink: 1,
    },
    authorsLine: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        backgroundColor: 'rgba(187, 51, 255, 0.15)',
        borderRadius: 15,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },

});

export default styles;