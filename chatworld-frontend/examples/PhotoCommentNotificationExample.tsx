// 📝 EXEMPLE D'INTÉGRATION : Notifications de Commentaires Photo
// Fichiers: EcranFilActu.tsx, EcranDetailPhoto.tsx, Abonnement.tsx, etc.

import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, Alert } from 'react-native';
import { NotificationUtils } from '../utils/NotificationUtils';

interface PhotoCommentExampleProps {
  photoId: string;            // ID de la photo commentée
  photoAuthorId: string;      // ID de l'auteur de la photo (qui reçoit la notification)
  currentUserId: string;      // ID de l'utilisateur qui commente
  currentUserName: string;    // Nom de l'utilisateur qui commente
  onCommentAdded?: (comment: string) => void;
}

export const PhotoCommentExample: React.FC<PhotoCommentExampleProps> = ({
  photoId,
  photoAuthorId,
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

    if (photoAuthorId === currentUserId) {
      // L'auteur commente sa propre photo - pas de notification
      console.log('Auto-commentaire - pas de notification envoyée');
    }

    setIsSubmitting(true);
    try {
      // 1. Enregistrer le commentaire en base de données (votre logique existante)
      // await savePhotoCommentToDatabase(photoId, currentUserId, comment);

      // 2. Envoyer la notification SEULEMENT si ce n'est pas l'auteur qui commente
      if (photoAuthorId !== currentUserId) {
        await NotificationUtils.handleNewComment(
          photoAuthorId,    // QUI REÇOIT (auteur de la photo)
          currentUserId,    // QUI ENVOIE (celui qui commente)
          currentUserName,  // NOM de celui qui commente
          comment,          // TEXTE du commentaire (sera tronqué à 50 chars)
          photoId,          // ID de la photo
          'photo'           // TYPE de contenu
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
          backgroundColor: (!comment.trim() || isSubmitting) ? '#999' : '#34C759',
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
// 1. Intégrez cette logique dans vos écrans/modales de commentaires photo:
//    - EcranDetailPhoto.tsx
//    - CommentsPhotoModal.tsx
//    - Tout composant dans EcranFilActu.tsx qui gère les photos
//    - Abonnement.tsx (si il y a des photos)
//
// 2. Remplacez les paramètres par vos vraies valeurs:
//    - photoId: ID de la photo depuis votre state
//    - photoAuthorId: ID de l'auteur depuis les détails de la photo
//    - currentUserId: ID de l'utilisateur connecté
//    - currentUserName: Nom de l'utilisateur connecté
//
// 3. Ajoutez votre logique de base de données pour sauvegarder le commentaire
//
// ✅ RÉSULTAT: L'auteur de la photo verra:
// - "Jean Dupont a commenté votre photo: \"Belle photo ! J'adore les couleurs...\""
// - En cliquant, il sera dirigé vers sa photo dans EcranDetailPhoto.tsx