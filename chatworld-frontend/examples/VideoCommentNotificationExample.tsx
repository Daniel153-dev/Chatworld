// 📝 EXEMPLE D'INTÉGRATION : Notifications de Commentaires Vidéo
// Fichiers: EcranFilActu.tsx, EcranDetailVideo.tsx, etc.

import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, Alert } from 'react-native';
import { NotificationUtils } from '../utils/NotificationUtils';

interface VideoCommentExampleProps {
  videoId: string;            // ID de la vidéo commentée
  videoAuthorId: string;      // ID de l'auteur de la vidéo (qui reçoit la notification)
  currentUserId: string;      // ID de l'utilisateur qui commente
  currentUserName: string;    // Nom de l'utilisateur qui commente
  onCommentAdded?: (comment: string) => void;
}

export const VideoCommentExample: React.FC<VideoCommentExampleProps> = ({
  videoId,
  videoAuthorId,
  currentUserId,
  currentUserName,
  onCommentAdded
}) => {
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitComment = async () => {
    if (!comment.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un commentaire');
      return;
    }

    if (videoAuthorId === currentUserId) {
      // L'auteur commente sa propre vidéo - pas de notification
      console.log('Auto-commentaire - pas de notification envoyée');
    }

    setIsSubmitting(true);
    try {
      // 1. Enregistrer le commentaire en base de données (votre logique existante)
      // await saveCommentToDatabase(videoId, currentUserId, comment);

      // 2. Envoyer la notification SEULEMENT si ce n'est pas l'auteur qui commente
      if (videoAuthorId !== currentUserId) {
        await NotificationUtils.handleNewComment(
          videoAuthorId,    // QUI REÇOIT (auteur de la vidéo)
          currentUserId,    // QUI ENVOIE (celui qui commente)
          currentUserName,  // NOM de celui qui commente
          comment,          // TEXTE du commentaire (sera tronqué à 50 chars)
          videoId,          // ID de la vidéo
          'video'           // TYPE de contenu
        );
      }

      Alert.alert('Succès', 'Commentaire ajouté !');
      setComment('');
      onCommentAdded?.(comment);

    } catch (error) {
      console.error('Erreur lors de l\'ajout du commentaire:', error);
      Alert.alert('Erreur', 'Impossible d\'ajouter le commentaire');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={{ flexDirection: 'row', padding: 10, alignItems: 'center' }}>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Ajouter un commentaire..."
        style={{
          flex: 1,
          borderWidth: 1,
          borderColor: '#DDD',
          borderRadius: 20,
          paddingHorizontal: 15,
          paddingVertical: 8,
          marginRight: 10
        }}
        multiline
        editable={!isSubmitting}
      />

      <TouchableOpacity
        onPress={handleSubmitComment}
        disabled={isSubmitting || !comment.trim()}
        style={{
          backgroundColor: (!comment.trim() || isSubmitting) ? '#999' : '#007AFF',
          paddingHorizontal: 15,
          paddingVertical: 8,
          borderRadius: 20
        }}
      >
        <Text style={{ color: 'white', fontWeight: '600' }}>
          {isSubmitting ? '⏳' : '📤'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// 📋 INSTRUCTIONS D'UTILISATION:
//
// 1. Intégrez cette logique dans vos modales de commentaires:
//    - VideoCommentsModal.tsx
//    - CommentsModal.tsx (pour les vidéos dans le fil)
//    - Tout autre écran où on peut commenter des vidéos
//
// 2. Remplacez les paramètres par vos vraies valeurs:
//    - videoId: ID de la vidéo depuis votre state
//    - videoAuthorId: ID de l'auteur depuis les détails de la vidéo
//    - currentUserId: ID de l'utilisateur connecté
//    - currentUserName: Nom de l'utilisateur connecté
//
// 3. Ajoutez votre logique de base de données pour sauvegarder le commentaire
//
// ✅ RÉSULTAT: L'auteur de la vidéo verra:
// - "Jean Dupont a commenté votre video: \"Super vidéo ! J'adore...\""
// - En cliquant, il sera dirigé vers sa vidéo avec les commentaires affichés