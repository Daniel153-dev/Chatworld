import { StyleSheet, Dimensions, Platform } from 'react-native';

const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#8E8E8E',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginBottom: 20,
  },
  noVideosText: {
    fontSize: 16,
    color: '#8E8E8E',
    textAlign: 'center',
    marginBottom: 20,
  },
  topSection: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    paddingTop: Platform.OS === 'android' ? 10 : 50, // Ajustement pour iOS/Android
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#262626',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#8E8E8E',
    marginBottom: 10,
  },
  // Styles pour la carte vidéo individuelle
  videoCard: {
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  videoPlayerContainer: {
    width: '100%',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative', // Pour positionner l'overlay
  },
  userInfoOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 1,
    flexDirection: 'row',
  },
  userChipsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap', // Permet aux chips de passer à la ligne si trop nombreux
  },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
    marginRight: 5, // Espace entre les chips
    marginBottom: 5, // Si les chips passent à la ligne
  },
  profilePhotoChip: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    marginRight: 5,
  },
  userNameChip: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  coAuthorNameChip: {
    color: '#DDDDDD',
    fontWeight: 'bold',
    fontSize: 13,
  },
  collaboratorLabelInsideChip: {
    color: '#DDDDDD',
    fontSize: 11,
    marginLeft: 3,
  },
  verifiedBadgeChip: {
    width: 14,
    height: 14,
    marginLeft: 4,
  },
  contentSection: {
    padding: 15,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  actionButtonText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#262626',
    fontWeight: '500',
  },
  descriptionContainer: {
    marginBottom: 10,
  },
  videoDescription: {
    fontSize: 14,
    color: '#262626',
    lineHeight: 20,
  },
  usernameDescription: {
    fontWeight: 'bold',
    marginRight: 5,
  },
  readMoreText: {
    color: '#8E8E8E',
    marginTop: 2,
  },
  metaInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  viewsText: {
    fontSize: 12,
    color: '#8E8E8E',
    fontWeight: 'bold',
  },
  commentsCountText: {
    fontSize: 12,
    color: '#8E8E8E',
  },
  videoTimestamp: {
    fontSize: 12,
    color: '#8E8E8E',
  },
  loadingMoreContainer: {
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Styles spécifiques pour le cas "pas d'abonnements"
  noAbonnementContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    margin: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  noAbonnementText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#262626',
    marginTop: 20,
    textAlign: 'center',
  },
  noAbonnementTextSmall: {
    fontSize: 14,
    color: '#8E8E8E',
    marginTop: 10,
    textAlign: 'center',
    marginBottom: 30,
  },
  goToFeedButton: {
    backgroundColor: '#0095F6',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  goToFeedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default styles;