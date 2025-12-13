import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  videoCard: {
    width: width,
    marginBottom: 20,
    backgroundColor: '#000',
  },
  videoPlayerContainer: {
    width: '100%',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    ...StyleSheet.absoluteFillObject,
  },
  fullScreenTouchArea: {
    ...StyleSheet.absoluteFillObject,
  },
  messageOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  messageText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  userInfoOverlay: {
    position: 'absolute',
    top: 15,
    left: 15,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  userChipsContainer: {
    flexDirection: 'row',
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
    marginRight: 10,
  },
  profilePhotoChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
  },
  usernameContainerChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userNameChip: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  verifiedBadgeChip: {
    width: 14,
    height: 14,
    marginLeft: 5,
  },
  // CHANGEMENT ICI
  coAuthorNameChip: {
    color: '#fff', // La couleur a été changée de '#ccc' à '#fff'
    fontWeight: 'bold', // Ajout du poids de la police en gras
    fontSize: 14,
  },
  collaboratorLabelInsideChip: {
    color: '#fff', // La couleur a été changée de '#ccc' à '#fff'
    fontSize: 12,
    marginLeft: 5,
  },
  sponsoredBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    zIndex: 1,
  },
  sponsoredBadgeText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  contentSection: {
    padding: 15,
    backgroundColor: '#000',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginRight: 20,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
  sponsorButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  sponsorButtonText: {
    color: '#000',
    fontWeight: 'bold',
  },
  collaborateButton: {
    backgroundColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  collaborateButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  descriptionContainer: {
    marginBottom: 10,
  },
  videoDescription: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  usernameDescription: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  readMoreText: {
    color: '#999',
    marginTop: 5,
  },
  metaInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewsText: {
    color: '#fff',
    fontSize: 12,
  },
  commentsCountText: {
    color: '#fff',
    fontSize: 12,
  },
  videoTimestamp: {
    color: '#888',
    fontSize: 12,
  },
  // Nouveau style pour les boutons d'action au-dessus de la vidéo
  videoActionsOverlay: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    zIndex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  videoActionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  videoActionButton: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  videoActionIcon: {
    marginBottom: 5,
  },
  videoActionText: {
    color: '#fff',
    fontSize: 12,
  },
});

export default styles;