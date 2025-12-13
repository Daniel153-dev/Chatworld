// hooks/useStoryActions.ts
import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { UserProfile, StoryItem } from './interfaces';
import dayjs from 'dayjs';
// La fonction `uploadStoryToWasabi` est conservée, mais un commentaire sur l'architecture est ajouté
import { uploadStoryToWasabi } from '../services/wasabiService'; 
import { v4 as uuidv4 } from 'uuid';

interface UseStoryActionsProps {
  myProfile: UserProfile | null;
  fetchInitialData: () => Promise<void>; // Pour rafraîchir les données après action
}

interface UseStoryActionsResult {
  selectedMedia: { uri: string; type: 'image' | 'video' } | null;
  setSelectedMedia: React.Dispatch<React.SetStateAction<{ uri: string; type: 'image' | 'video' } | null>>;
  uploading: boolean;
  storyDuration: string;
  setStoryDuration: React.Dispatch<React.SetStateAction<string>>;
  caption: string;
  setCaption: React.Dispatch<React.SetStateAction<string>>;
  isPublic: boolean;
  setIsPublic: React.Dispatch<React.SetStateAction<boolean>>;
  pickMedia: (type: 'image' | 'video') => Promise<void>;
  uploadStory: () => Promise<void>;
  deleteStory: (storyId: string) => Promise<void>;
  sendStoryReply: (
    currentViewerStoryId: string,
    currentViewerUserId: string,
    currentViewerUserNom: string,
    currentViewerStoryMediaUrl: string,
    currentViewerStoryCaption?: string,
    messageText?: string
  ) => Promise<void>;
  isReplying: boolean;
  setReplyMessage: React.Dispatch<React.SetStateAction<string>>;
  replyMessage: string;
}

import { API_BASE_URL } from '../config/apiConfig';
import { useAuth } from '../fonctionecranmessage/useAuthSession'; 

export const useStoryActions = ({ myProfile, fetchInitialData }: UseStoryActionsProps, navigation: any): UseStoryActionsResult => {
  const [selectedMedia, setSelectedMedia] = useState<{ uri: string; type: 'image' | 'video' } | null>(null);
  const { token } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [storyDuration, setStoryDuration] = useState<string>('5');
  const [caption, setCaption] = useState<string>('');
  const [isPublic, setIsPublic] = useState<boolean>(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [isReplying, setIsReplying] = useState(false);

  // Allows selecting an image or video from the gallery
  const pickMedia = useCallback(async (type: 'image' | 'video') => {
    let result;
    if (type === 'image') {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true, // Allows cropping
        aspect: [9, 16], // Story aspect ratio
        quality: 1,
      });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true, // Cropping may vary for videos
        aspect: [9, 16], // Story aspect ratio
        quality: 1,
      });
    }
    if (!result.canceled) {
      setSelectedMedia({ uri: result.assets[0].uri, type });
      if (type === 'video') {
        const asset = result.assets[0];
        if (asset.duration) {
          // Use actual video duration, rounded
          setStoryDuration(Math.round(asset.duration / 1000).toString());
        }
      } else {
        setStoryDuration('5'); // Default duration for images
      }
    }
  }, []);

  // Uploads the story to Wasabi and saves it to the database via API
  const uploadStory = useCallback(async () => {
    if (!selectedMedia || !myProfile) {
      Alert.alert("Error", "Please select media and be logged in.");
      return;
    }
    setUploading(true);
    try {
      // Pour une architecture plus sécurisée, le client devrait envoyer le fichier
      // au serveur, et le serveur se chargerait de l'upload vers Wasabi.
      // Cette approche simplifiée garde l'upload côté client.
      const storyId = uuidv4();
      const mimeType = selectedMedia.type === 'image' ? 'image/jpeg' : 'video/mp4';

      console.log('📖 Uploading story to Wasabi bucket "storie"...', {
        storyId,
        mediaType: selectedMedia.type,
        mimeType
      });

      const mediaPublicUrl = await uploadStoryToWasabi(
        selectedMedia.uri,
        storyId,
        selectedMedia.type,
        mimeType
      );

      console.log('✅ Story uploaded to Wasabi successfully:', mediaPublicUrl);
      
      const dataToInsert = {
        userId: myProfile.id,
        mediaUrl: mediaPublicUrl,
        mediaType: selectedMedia.type,
        duration: selectedMedia.type === 'video' ? parseInt(storyDuration) : null,
        caption: caption,
        visibility: isPublic ? 'public' : 'personal',
      };
      
      // Envoi des données de la story à l'API pour l'insertion en BDD
      const response = await fetch(`${API_BASE_URL}/stories/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(dataToInsert),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "An error occurred while saving the story.");
      }

      Alert.alert("Success", "Your story has been published!");
      // Reset form
      setSelectedMedia(null);
      setCaption('');
      setIsPublic(false);
      fetchInitialData(); // Reload stories after successful upload
    } catch (error: any) {
      Alert.alert("Upload Error", error.message || "An unexpected error occurred.");
    } finally {
      setUploading(false);
    }
  }, [selectedMedia, myProfile, storyDuration, caption, isPublic, fetchInitialData]);

  // Deletes a story from the database via API
  const deleteStory = useCallback(async (storyId: string) => {
    Alert.alert(
      "Delete Story",
      "Are you sure you want to delete this story?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          onPress: async () => {
            try {
              // Envoi de la requête DELETE à l'API
              const response = await fetch(`${API_BASE_URL}/stories/${storyId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || "Deletion error");
              }
              
              Alert.alert("Success", "Story deleted.");
              fetchInitialData(); // Reload stories after deletion
            } catch (error: any) {
              Alert.alert("Error", `Deletion error: ${error.message}`);
            }
          },
          style: "destructive",
        },
      ]
    );
  }, [fetchInitialData]);

  // Sends a reply to a story via API
  const sendStoryReply = useCallback(async (
    currentViewerStoryId: string,
    currentViewerUserId: string,
    currentViewerUserNom: string,
    currentViewerStoryMediaUrl: string,
    currentViewerStoryCaption?: string,
    messageText?: string
  ) => {
    const actualMessage = messageText || replyMessage;
    if (!actualMessage.trim() || !myProfile || !currentViewerStoryId || !currentViewerUserId) {
      Alert.alert("Error", "Please type a message and ensure the story is valid.");
      return;
    }

    if (myProfile.id === currentViewerUserId) {
      Alert.alert("Information", "You cannot reply to your own story.");
      setReplyMessage('');
      return;
    }

    setIsReplying(true);
    try {
      // Envoi du message à l'API
      // Log des données story envoyées
      console.log('📤 Envoi réponse story avec métadonnées:', {
        storyId: currentViewerStoryId,
        storyMediaUrl: currentViewerStoryMediaUrl,
        storyMediaType: currentViewerStoryMediaUrl?.includes('.mp4') || currentViewerStoryMediaUrl?.includes('video') ? 'video' : 'image',
        storyCaption: currentViewerStoryCaption,
        content: actualMessage.trim()
      });

      const response = await fetch(`${API_BASE_URL}/messages/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          senderId: myProfile.id,
          receiverId: currentViewerUserId,
          content: actualMessage.trim(),
          storyId: currentViewerStoryId,
          storyMediaUrl: currentViewerStoryMediaUrl,
          storyMediaType: currentViewerStoryMediaUrl?.includes('.mp4') || currentViewerStoryMediaUrl?.includes('video') ? 'video' : 'image',
          storyCaption: currentViewerStoryCaption,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Could not send message.");
      }

      Alert.alert("Success", "Your message has been sent!");

      // Ne pas naviguer automatiquement - l'utilisateur reste sur la story
      /*
      if (navigation) {
        navigation.navigate('EcranMessage', {
          otherUserId: currentViewerUserId,
          otherUserPrenom: currentViewerUserNom,
          otherUserNom: '',
          otherUserIsAdmin: false,
          storyId: currentViewerStoryId,
          storyMediaUrl: currentViewerStoryMediaUrl,
          storyCaption: currentViewerStoryCaption,
          storyOwnerId: currentViewerUserId,
        });
      }
      */

      setReplyMessage(''); // Clear the input field
    } catch (error: any) {
      console.error("Error sending reply:", error.message);
      Alert.alert("Error", "Could not send message. Please try again.");
    } finally {
      setIsReplying(false);
    }
  }, [replyMessage, myProfile, navigation]);
  return {
    selectedMedia,
    setSelectedMedia,
    uploading,
    storyDuration,
    setStoryDuration,
    caption,
    setCaption,
    isPublic,
    setIsPublic,
    pickMedia,
    uploadStory,
    deleteStory,
    sendStoryReply,
    isReplying,
    setReplyMessage,
    replyMessage,
  };
};