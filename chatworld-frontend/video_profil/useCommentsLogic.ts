import { useState, useCallback } from 'react';
import { VideoItem } from './appTypes'; // Import des types

export const useCommentsLogic = (
  currentUserId: string | null,
  setVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>,
  setCurrentVideoComments: React.Dispatch<React.SetStateAction<any[]>>,
  highlightComment?: string
) => {
  const [isCommentsModalVisible, setCommentsModalVisible] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [selectedVideoForComments, setSelectedVideoForComments] = useState<VideoItem | null>(null);

  // 🔥 SIMPLIFIÉ: Juste ouvrir le modal - UniversalCommentsModal gère tout le reste
  const handleOpenComments = useCallback((video: VideoItem) => {
    console.log('🎬 Opening comments modal for video:', video.id);
    setSelectedVideoForComments(video);
    setNewCommentText('');
    setCommentsModalVisible(true);
  }, []);

  // Fermer la modale de commentaires
  const handleCloseCommentsModal = useCallback(() => {
    setCommentsModalVisible(false);
    setSelectedVideoForComments(null);
    setCurrentVideoComments([]);
    setNewCommentText('');
    Keyboard.dismiss();
  }, []);

  // Poster un nouveau commentaire
  const handlePostComment = useCallback(async () => {
    if (!selectedVideoForComments || !newCommentText.trim()) {
      Alert.alert("Erreur", "Le commentaire ne peut pas être vide ou aucune vidéo n'est sélectionnée.");
      return;
    }
    if (!currentUserId) {
      Alert.alert("Erreur", "Vous devez être connecté pour commenter.");
      return;
    }

    try {
      const response = await apiClient.api.post(`/videos/${selectedVideoForComments.id}/comments`, {
        userId: currentUserId,
        contenu: newCommentText.trim(),
      });

      if (response.status !== 201) {
        throw new Error(response.data?.message || "Échec de l'envoi du commentaire.");
      }

      const newComment = response.data.comment;

      // Mise à jour de l'état local pour ajouter le nouveau commentaire
      setCurrentVideoComments((prev) => [newComment as Comment, ...prev]);

      setNewCommentText('');
      Keyboard.dismiss();
      Alert.alert("Succès", "Commentaire ajouté !");

    } catch (error: any) {
      console.error('Erreur inattendue lors de l\'ajout du commentaire:', error.message);
      Alert.alert('Erreur', `Une erreur inattendue est survenue: ${error.message || 'Vérifiez les logs.'}`);
    }
  }, [selectedVideoForComments, newCommentText, currentUserId, setVideos]);

  // Gérer la suppression d'un commentaire
  const handleDeleteComment = useCallback(async (commentId: string, videoId: string, commentAuthorId: string) => {
    Alert.alert(
      "Supprimer le commentaire",
      "Êtes-vous sûr de vouloir supprimer ce commentaire ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            if (!currentUserId) {
                Alert.alert("Accès refusé", "Vous devez être connecté pour effectuer cette action.");
                return;
            }
            try {
              const response = await apiClient.api.delete(`/videos/${videoId}/comments/${commentId}`, {
                data: { currentUserId: currentUserId, commentAuthorId: commentAuthorId } // Envoyer l'ID pour la vérification des droits
              });

              if (response.status !== 200) {
                throw new Error(response.data?.message || "Échec de la suppression du commentaire.");
              }

              Alert.alert("Succès", "Commentaire supprimé.");

              // Mise à jour de l'état local pour retirer le commentaire
              setCurrentVideoComments((prevComments) => prevComments.filter(c => c.id !== commentId));

            } catch (error: any) {
              console.error("Erreur lors de la suppression du commentaire:", error.message);
              Alert.alert("Erreur", `Échec de la suppression du commentaire: ${error.message}`);
            }
          },
        },
      ],
    );
  }, [currentUserId, setVideos]);

  return {
    isCommentsModalVisible,
    currentVideoComments,
    newCommentText,
    setNewCommentText,
    isLoadingComments,
    selectedVideoForComments,
    handleOpenComments,
    handleCloseCommentsModal,
    handlePostComment,
    handleDeleteComment,
  };
};
