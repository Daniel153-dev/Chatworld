// Début du code
import 'react-native-get-random-values';
import React, { useState, useCallback, useRef } from 'react';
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
  FlatList,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { v4 as uuidv4 } from 'uuid';
import { useNavigation } from '@react-navigation/native';
import { uploadPhotoToWasabi } from '../services/wasabiService';
import apiClient from '../src/apiClient';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

const { width: screenWidth } = Dimensions.get('window');

const MAX_PHOTOS = 5;

type PhotoAsset = {
  id: string;
  uri: string;
  width: number;
  height: number;
  mimeType?: string;
};

type UploadedPhoto = {
  url: string;
  width: number;
  height: number;
};

type Props = {
  onClose: () => void;
  onPhotoUploadSuccess?: (uploadedPhotoUrls: string[], description: string) => void;
};

const EcranUploadPhotos = ({ onClose, onPhotoUploadSuccess }: Props) => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [selectedPhotos, setSelectedPhotos] = useState<PhotoAsset[]>([]);
  const [description, setDescription] = useState('');
  const [chargement, setChargement] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  const flatListRef = useRef<FlatList<PhotoAsset>>(null);

  const choisirPhotos = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission refusée', 'Vous devez autoriser l\'accès à la galerie pour publier des photos.');
      return;
    }

    const resultat = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!resultat.canceled && resultat.assets) {
      const formattedPhotos: PhotoAsset[] = resultat.assets.map(asset => ({
        id: uuidv4(),
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        mimeType: asset.mimeType,
      }));

      if (formattedPhotos.length > MAX_PHOTOS) {
        Alert.alert(
          'Trop de photos',
          `Vous ne pouvez sélectionner que ${MAX_PHOTOS} photos au maximum.`
        );
        return;
      }

      setSelectedPhotos(formattedPhotos);
    }
  }, []);

  const uploadPhotos = useCallback(async () => {
    if (selectedPhotos.length === 0) {
      Alert.alert('Erreur', 'Aucune photo sélectionnée.');
      return;
    }

    if (!user) {
      Alert.alert('Erreur', 'Utilisateur non authentifié.');
      return;
    }

    setChargement(true);
    setUploadProgress('Préparation de l\'upload...');
    
    try {
      const formData = new FormData();
      if (description) {
        formData.append('description', description);
      }

      const uploadedPhotos: UploadedPhoto[] = [];
      setUploadProgress(`Préparation de ${selectedPhotos.length} photo(s)...`);
      
      for (const photo of selectedPhotos) {
        formData.append('photos', {
          uri: photo.uri,
          name: `photo-${uuidv4()}.jpg`,
          type: photo.mimeType || 'image/jpeg',
        } as any);
        uploadedPhotos.push({
          url: '',
          width: photo.width,
          height: photo.height,
        });
      }

      setUploadProgress('Upload en cours... Cela peut prendre jusqu\'à 15 minutes pour de gros fichiers');
      const response = await apiClient.uploadPhotos(formData);

      if (response.error) {
        throw new Error(response.error);
      }

      // Préparer les URLs des photos uploadées pour le callback
      const uploadedPhotoUrls = response.data?.photos?.map((photo: any) => photo.url) || [];

      setDescription('');
      setSelectedPhotos([]);
      Alert.alert('Succès', 'Photos envoyées et enregistrées !');
      Keyboard.dismiss();
      onClose();

      // Appeler le callback après la fermeture pour éviter les race conditions
      if (onPhotoUploadSuccess) {
        setTimeout(() => {
          onPhotoUploadSuccess(uploadedPhotoUrls, description);
        }, 100);
      }
    } catch (error: any) {
      console.error('Erreur lors de l\'upload des photos:', error.message);
      setUploadProgress('');
      
      // Message d'erreur plus explicite pour les timeouts
      let errorMessage = error.message;
      if (error.message.includes('timeout') || error.message.includes('Network request failed')) {
        errorMessage = 'Upload en cours d\'expiration - Les gros fichiers peuvent nécessiter une connexion plus stable. Veuillez réessayer avec une meilleure connexion.';
      }
      
      Alert.alert('Erreur d\'upload', errorMessage);
    } finally {
      setChargement(false);
      setUploadProgress('');
    }
  }, [selectedPhotos, description, onClose, onPhotoUploadSuccess, user]);

  const removePhoto = (id: string) => {
    setSelectedPhotos(prev => {
      const newPhotos = prev.filter(photo => photo.id !== id);
      if (newPhotos.length === 0) {
        setDescription('');
        return [];
      }
      return newPhotos;
    });
  };

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }, []);

  const viewabilityConfig = {
    itemVisiblePercentThreshold: 50,
  };

  const renderPhotoItem = useCallback(({ item }: { item: PhotoAsset }) => (
    <View style={styles.photoPreviewWrapper}>
      <Image
        source={{ uri: item.uri }}
        style={styles.photoPreview}
        resizeMode="contain"
      />
      <TouchableOpacity onPress={() => removePhoto(item.id)} style={styles.removeButton}>
        <MaterialIcons name="close" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  ), []);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={28} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Publier des photos</Text>
        </View>

        <View style={styles.content}>
          {selectedPhotos.length === 0 ? (
            <View style={styles.placeholderContainer}>
              <TouchableOpacity style={styles.selectButton} onPress={choisirPhotos}>
                <MaterialIcons name="image" size={60} color="#FFF" />
                <Text style={styles.selectButtonText}>Sélectionner des photos</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.carouselContainer}>
                <FlatList
                  ref={flatListRef}
                  data={selectedPhotos}
                  renderItem={renderPhotoItem}
                  keyExtractor={item => item.id}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onViewableItemsChanged={onViewableItemsChanged}
                  viewabilityConfig={viewabilityConfig}
                />
                <View style={styles.paginationContainer}>
                  {selectedPhotos.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.paginationDot,
                        { backgroundColor: index === currentIndex ? '#FFF' : '#777' },
                      ]}
                    />
                  ))}
                </View>
              </View>

              <TextInput
                style={styles.descriptionInput}
                value={description}
                onChangeText={setDescription}
                placeholder="Écrivez une description pour votre publication..."
                placeholderTextColor="#999"
                multiline
                maxLength={250}
              />
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={styles.publishButton}
                  onPress={uploadPhotos}
                  disabled={chargement || selectedPhotos.length === 0}
                >
                  {chargement ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text style={styles.loadingText}>
                        {uploadProgress || 'Upload en cours...'}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.publishButtonText}>Partager</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity style={styles.changeMediaButton} onPress={choisirPhotos}>
                  <Text style={styles.changeMediaButtonText}>Changer de photos</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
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
    alignItems: 'center',
    padding: 20,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  selectButton: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 10,
    padding: 30,
    width: '100%',
  },
  selectButtonText: {
    color: '#FFF',
    marginTop: 10,
    fontSize: 18,
    fontWeight: 'bold',
  },
  carouselContainer: {
    height: 400,
    width: screenWidth,
    marginBottom: 20,
  },
  photoPreviewWrapper: {
    width: screenWidth,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 15,
    padding: 2,
  },
  paginationContainer: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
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

export default EcranUploadPhotos;