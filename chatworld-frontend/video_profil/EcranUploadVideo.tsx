import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Keyboard,
  StyleSheet,
  SafeAreaView,
  Platform,
  TouchableWithoutFeedback,
  Modal, 
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { MaterialIcons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import EcranChoixMiniature from './EcranChoixMiniature';
import EcranEditionMiniature from './EcranEditionMiniature';
import EcranUploadPhotos from '../photo_profil/EcranUploadPhotos';
import { uploadVideoToWasabi, uploadThumbnailToWasabi } from '../services/wasabiService';
import apiClient from '../src/apiClient';
import { useAuth } from '../fonctionecranmessage/useAuthSession'; 

const { width: screenWidth } = Dimensions.get('window');

const MAX_PHOTOS = 5;

type PhotoAsset = {
  id: string;
  uri: string;
  width: number;
  height: number;
};

type UploadedPhoto = {
  url: string;
  width: number;
  height: number;
};

type Props = {
  onClose: () => void;
  onUploadSuccess?: (localVideoUri: string, localThumbnailUri: string, text: string, position: { top: number, left: number }, description: string) => void;
  onPhotoUploadSuccess?: (uploadedPhotoUrls: string[], description: string) => void;
};

const EcranUploadVideo = ({ onClose, onUploadSuccess = () => {}, onPhotoUploadSuccess = () => {} }: Props) => {
  const { user } = useAuth();
  const [selectedVideoUri, setSelectedVideoUri] = useState<string | null>(null);
  const [selectedThumbnailUri, setSelectedThumbnailUri] = useState<string | null>(null);
  const [thumbnailText, setThumbnailText] = useState('');
  const [thumbnailTextPosition, setThumbnailTextPosition] = useState({ top: 0, left: 0 });
  const [description, setDescription] = useState('');
  const [chargement, setChargement] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [screenState, setScreenState] = useState<'selectType' | 'selectVideo' | 'chooseThumbnail' | 'editThumbnail' | 'previewVideo'>('selectType');
  const [isPhotoModalVisible, setIsPhotoModalVisible] = useState(false); 

  const openPhotoModal = useCallback(() => {
    setIsPhotoModalVisible(true);
  }, []);

  const closePhotoModal = useCallback(() => {
    setIsPhotoModalVisible(false);
  }, []);
  
  const handlePhotoUploadSuccess = useCallback((photos: UploadedPhoto[], description: string) => {
    if (onPhotoUploadSuccess) {
      onPhotoUploadSuccess(photos, description);
    }
    closePhotoModal();
    onClose(); 
  }, [onPhotoUploadSuccess, closePhotoModal, onClose]);

  const choisirVideo = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission refusée', 'Vous devez autoriser l\'accès à la galerie pour publier une vidéo.');
      return;
    }

    const resultat = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: false,
      quality: 0.7,
    });

    if (!resultat.canceled && resultat.assets.length > 0) {
      const videoAsset = resultat.assets[0];
      if (videoAsset.duration && videoAsset.duration > 60000) {
        Alert.alert('Vidéo trop longue', 'Vous ne pouvez publier que des vidéos de moins de 60 secondes.');
        return;
      }
      setSelectedVideoUri(videoAsset.uri);
      setScreenState('chooseThumbnail');
    }
  }, []);

  const handleThumbnailSelected = useCallback((uri: string) => {
    setSelectedThumbnailUri(uri);
    setScreenState('editThumbnail');
  }, []);

  const handleThumbnailEdited = useCallback((uri: string, text: string, position: { top: number; left: number }) => {
    setSelectedThumbnailUri(uri);
    setThumbnailText(text);
    setThumbnailTextPosition(position);
    setScreenState('previewVideo');
  }, []);

  const uploadVideo = useCallback(async () => {
    if (!selectedVideoUri || !selectedThumbnailUri) {
      Alert.alert('Erreur', 'Vidéo ou miniature non sélectionnée.');
      return;
    }

    if (!user) {
      Alert.alert('Erreur', 'Utilisateur non authentifié.');
      return;
    }

    setChargement(true);
    setUploadProgress('Préparation de l\'upload vidéo...');
    
    try {
      const formData = new FormData();
      setUploadProgress('Préparation des fichiers...');
      
      formData.append('video', {
        uri: selectedVideoUri,
        name: `video-${uuidv4()}.mp4`,
        type: 'video/mp4',
      } as any);
      
      // Ajouter la miniature si sélectionnée
      if (selectedThumbnailUri) {
        formData.append('thumbnail', {
          uri: selectedThumbnailUri,
          name: `thumbnail-${uuidv4()}.jpg`,
          type: 'image/jpeg',
        } as any);
      }
      
      if (description) {
        formData.append('description', description);
      }
      if (thumbnailText) {
        formData.append('thumbnail_text', thumbnailText);
      }
      if (thumbnailTextPosition) {
        formData.append('thumbnail_text_position', JSON.stringify(thumbnailTextPosition));
      }

      setUploadProgress('Upload en cours... Cela peut prendre jusqu\'à 15 minutes pour de gros fichiers vidéo');
      const response = await apiClient.uploadVideo(formData);

      if (response.error) {
        throw new Error(response.error);
      }

      onUploadSuccess(selectedVideoUri, selectedThumbnailUri, thumbnailText, thumbnailTextPosition, description);

      setDescription('');
      setSelectedVideoUri(null);
      setSelectedThumbnailUri(null);
      setScreenState('selectType');
      Alert.alert('Succès', 'Vidéo envoyée et enregistrée !');
      Keyboard.dismiss();
      onClose();

    } catch (error: any) {
      console.error('Erreur lors de l\'upload de la vidéo:', error.message);
      setUploadProgress('');
      
      // Message d'erreur plus explicite pour les timeouts
      let errorMessage = error.message;
      if (error.message.includes('timeout') || error.message.includes('Network request failed')) {
        errorMessage = 'Upload vidéo en cours d\'expiration - Les gros fichiers vidéo peuvent nécessiter une connexion plus stable. Veuillez réessayer avec une meilleure connexion.';
      }
      
      Alert.alert('Erreur d\'upload vidéo', errorMessage);
    } finally {
      setChargement(false);
      setUploadProgress('');
    }
  }, [description, selectedVideoUri, selectedThumbnailUri, onUploadSuccess, thumbnailText, thumbnailTextPosition, onClose, user]);


  const renderContent = () => {
    switch (screenState) {
      case 'selectType':
        return (
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.selectButton} onPress={choisirVideo}>
              <MaterialIcons name="video-library" size={60} color="#FFF" />
              <Text style={styles.selectButtonText}>Publier une vidéo</Text>
              <Text style={styles.infoText}>(moins de 60 secondes)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectButton} onPress={openPhotoModal}>
              <MaterialIcons name="image" size={60} color="#FFF" />
              <Text style={styles.selectButtonText}>Publier une photo</Text>
            </TouchableOpacity>
          </View>
        );
      case 'chooseThumbnail':
        return (
          <EcranChoixMiniature 
            videoUri={selectedVideoUri}
            onThumbnailSelected={handleThumbnailSelected}
            onCancel={() => setScreenState('selectType')}
          />
        );
      case 'editThumbnail':
        return (
          <EcranEditionMiniature
            thumbnailUri={selectedThumbnailUri}
            onThumbnailEdited={handleThumbnailEdited}
            onCancel={() => setScreenState('chooseThumbnail')}
          />
        );
      case 'previewVideo':
        return (
          <View style={styles.previewContainer}>
            <View style={styles.imageWrapper}>
              {selectedThumbnailUri ? (
                <Image
                  source={{ uri: selectedThumbnailUri }}
                  style={styles.mediaPreview}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.mediaPlaceholder}>
                  <Text style={styles.placeholderText}>Miniature non chargée</Text>
                </View>
              )}
              {thumbnailText.length > 0 && (
                <View
                  style={[
                    styles.textOverlayContainer,
                    { top: thumbnailTextPosition.top, left: thumbnailTextPosition.left },
                  ]}
                >
                  <Text style={styles.textOverlay}>{thumbnailText}</Text>
                </View>
              )}
            </View>
            <TextInput
              style={styles.descriptionInput}
              value={description}
              onChangeText={setDescription}
              placeholder="Écrivez une description pour votre vidéo..."
              placeholderTextColor="#999"
              multiline
              maxLength={250}
            />
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.publishButton}
                onPress={uploadVideo}
                disabled={chargement || !selectedVideoUri}
              >
                {chargement ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#fff" />
                    <Text style={styles.loadingText}>
                      {uploadProgress || 'Upload vidéo en cours...'}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.publishButtonText}>Partager</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity style={styles.changeMediaButton} onPress={() => setScreenState('chooseThumbnail')}>
                <Text style={styles.changeMediaButtonText}>Changer de miniature</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const getHeaderTitle = () => {
    switch (screenState) {
      case 'selectType':
        return 'Publier';
      case 'previewVideo':
        return 'Publier une vidéo';
      default:
        return 'Publication';
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={28} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
        </View>
        <View style={styles.content}>
          {renderContent()}
        </View>
        <Modal
          visible={isPhotoModalVisible}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={closePhotoModal}
        >
          <EcranUploadPhotos
            onClose={closePhotoModal}
            onPhotoUploadSuccess={handlePhotoUploadSuccess}
          />
        </Modal>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Platform.OS === 'ios' ? 10 : 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#333',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    position: 'absolute',
    left: 10,
    padding: 5,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  selectButton: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 10,
    padding: 30,
    flex: 1,
    marginHorizontal: 5,
  },
  selectButtonText: {
    color: '#FFF',
    marginTop: 10,
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoText: {
    color: '#999',
    fontSize: 12,
    marginTop: 5,
  },
  previewContainer: {
    width: '100%',
    alignItems: 'center',
  },
  imageWrapper: {
    width: 250,
    height: 350,
    borderRadius: 10,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  mediaPreview: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  mediaPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#999',
    textAlign: 'center',
  },
  descriptionInput: {
    width: '100%',
    minHeight: 80,
    maxHeight: 120,
    backgroundColor: '#1E1E1E',
    borderRadius: 10,
    padding: 15,
    color: '#FFF',
    fontSize: 16,
    marginBottom: 20,
    textAlignVertical: 'top',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  publishButton: {
    backgroundColor: '#bb33ff',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 30,
    flex: 1,
    marginRight: 10,
    alignItems: 'center',
  },
  publishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  changeMediaButton: {
    backgroundColor: '#444',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 30,
    flex: 1,
    marginLeft: 10,
    alignItems: 'center',
  },
  changeMediaButtonText: {
    color: '#FFF',
    fontSize: 16,
  },
  textOverlayContainer: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    backgroundColor: '#FFF',
    maxWidth: '90%',
    alignSelf: 'center',
  },
  textOverlay: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    flexWrap: 'wrap',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 8,
    flexShrink: 1,
    textAlign: 'center',
  },
});

export default EcranUploadVideo;