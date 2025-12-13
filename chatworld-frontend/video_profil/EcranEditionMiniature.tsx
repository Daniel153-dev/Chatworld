import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  ImageBackground,
  Keyboard,
  Platform,
  ActivityIndicator,
  Alert,
  PanResponder,
  Dimensions,
} from 'react-native';

type Props = {
  thumbnailUri: string;
  onThumbnailEdited: (uri: string, text: string, textPosition: { top: number; left: number }) => void;
  onCancel: () => void;
};

const EcranEditionMiniature = ({ thumbnailUri, onThumbnailEdited, onCancel }: Props) => {
  const [text, setText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 }); 
  const [isEditing, setIsEditing] = useState(false);
  
  const textInputRef = useRef<TextInput>(null);
  const offset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Écouteur pour fermer le mode édition lorsque le clavier se cache
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsEditing(false);
    });
    return () => {
      keyboardDidHideListener.remove();
    };
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (e, gestureState) => {
        // Empêche le PanResponder de bouger si le clavier est ouvert
        if (Keyboard.isVisible()) {
          return false;
        }
        return true;
      },
      onPanResponderGrant: (e, gestureState) => {
        setIsEditing(false);
        Keyboard.dismiss();
        offset.current = { x: textPosition.x, y: textPosition.y };
      },
      onPanResponderMove: (e, gestureState) => {
        setTextPosition({
          x: offset.current.x + gestureState.dx,
          y: offset.current.y + gestureState.dy,
        });
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      onThumbnailEdited(thumbnailUri, text, {
        top: textPosition.y,
        left: textPosition.x,
      });
    } catch (e) {
      console.error("Erreur lors de l'édition de la miniature:", e);
      Alert.alert("Erreur", "Impossible de sauvegarder la miniature.");
      onCancel();
    } finally {
      setIsSaving(false);
    }
  }, [thumbnailUri, text, onThumbnailEdited, onCancel, textPosition]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.button}>
          <Text style={styles.buttonText}>Annuler</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Éditer la miniature</Text>
        <TouchableOpacity onPress={handleSave} style={styles.button} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>Enregistrer</Text>
          )}
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <ImageBackground source={{ uri: thumbnailUri }} style={styles.imageBackground}>
          <View
            style={[
              styles.textContainer,
              // Applique le style de l'arrière-plan blanc si le texte est présent
              text.length > 0 && styles.textWithBackground,
              { transform: [{ translateX: textPosition.x }, { translateY: textPosition.y }] },
            ]}
            {...panResponder.panHandlers}
          >
            <TextInput
              ref={textInputRef}
              style={[
                styles.textInput,
                isEditing ? styles.textInputEditing : styles.textInputNotEditing,
              ]}
              placeholder="Ajouter du texte"
              placeholderTextColor="#000" // Couleur du placeholder si le fond est blanc
              onChangeText={setText}
              value={text}
              multiline
              onFocus={() => setIsEditing(true)}
              onBlur={() => setIsEditing(false)}
            />
          </View>
        </ImageBackground>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    paddingTop: Platform.OS === 'ios' ? 0 : 30,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  button: {
    padding: 10,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageBackground: {
    width: '90%',
    aspectRatio: 9 / 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  textContainer: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
    maxWidth: '90%',
  },
  textInput: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    flexWrap: 'wrap',
    padding: 0,
    minWidth: 100,
  },
  // Style lorsque le texte est en mode édition
  textInputEditing: {
    color: '#000',
  },
  // Style lorsque le texte n'est PAS en mode édition
  textInputNotEditing: {
    color: '#000',
  },
  // Style de l'arrière-plan blanc, appliqué lorsque du texte est présent
  textWithBackground: {
    backgroundColor: '#FFF',
  },
});

export default EcranEditionMiniature;