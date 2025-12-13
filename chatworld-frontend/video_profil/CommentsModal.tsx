import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { videoStyles as styles } from './videoStyles';
import { VideoItem, TypeNavigation } from './appTypes';  // Import des types

interface CommentsModalProps {
  isVisible: boolean;
  onClose: () => void;
  comments: any[];
  isLoadingComments: boolean;
  newCommentText: string;
  onNewCommentChange: (text: string) => void;
  onPostComment: () => void;
  onDeleteComment: (commentId: string, videoId: string, commentAuthorId: string) => void;
  currentUserId: string | null;
  selectedVideoId: string;
  selectedVideoAuthorId: string;
  selectedVideoCoAuthorId: string | null;
  navigation: any; // Utiliser 'any' ou le type de navigation si complexe
  highlightComment?: string; // Texte du commentaire à mettre en surbrillance
}

const CommentsModal: React.FC<CommentsModalProps> = ({
  isVisible,
  onClose,
  comments,
  isLoadingComments,
  newCommentText,
  onNewCommentChange,
  onPostComment,
  onDeleteComment,
  currentUserId,
  selectedVideoId,
  selectedVideoAuthorId,
  selectedVideoCoAuthorId,
  navigation,
  highlightComment,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.commentsModalContainer}
      >
        <View style={styles.commentsModalContent}>
          <View style={styles.commentsModalHeader}>
            <Text style={styles.commentsModalTitle}>Commentaires</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={30} color="#FFF" />
            </TouchableOpacity>
          </View>
          {isLoadingComments ? (
            <ActivityIndicator size="large" color="#FFF" style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(comment) => comment?.id || Math.random().toString()}
              renderItem={({ item: comment }) => {
                if (!comment || !comment.utilisateur) {
                  console.warn('Comment ou comment.utilisateur est undefined:', comment);
                  return null;
                }

                // Vérifier si ce commentaire doit être mis en surbrillance
                const isHighlighted = highlightComment && comment.contenu && comment.contenu.trim() === highlightComment.trim();

                return (
                  <View style={[
                    styles.commentItem,
                    isHighlighted && styles.highlightedComment
                  ]}>
                    <TouchableOpacity
                      onPress={() => {
                        if (comment.utilisateur?.id) {
                          onClose();
                          navigation.navigate('AutreProfilUtilisateur', { userId: comment.utilisateur.id });
                        }
                      }}
                    >
                      <Image
                        source={{ uri: comment.utilisateur?.photo || 'https://via.placeholder.com/50' }}
                        style={styles.commentUserPhoto}
                      />
                    </TouchableOpacity>
                    <View style={styles.commentContent}>
                      <View style={styles.commentHeader}>
                        <TouchableOpacity
                          onPress={() => {
                            if (comment.utilisateur?.id) {
                              onClose();
                              navigation.navigate('AutreProfilUtilisateur', { userId: comment.utilisateur.id });
                            }
                          }}
                        >
                          <Text style={styles.commentUsername}>
                            @{comment.utilisateur?.username || `${comment.utilisateur?.prenom || ''} ${comment.utilisateur?.nom || ''}`}
                            {comment.utilisateur?.badge_verified && (
                              <Ionicons name="checkmark-circle" size={12} color="#87CEEB" />
                            )}
                          </Text>
                        </TouchableOpacity>
                        <Text style={styles.commentDate}>
                          {comment.date_creation ? new Date(comment.date_creation).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          }) : 'Date inconnue'}
                        </Text>
                      </View>
                      <Text style={styles.commentText}>{comment.contenu || ''}</Text>
                      {(currentUserId === comment.utilisateur_id || (currentUserId && (selectedVideoAuthorId === currentUserId || selectedVideoCoAuthorId === currentUserId))) && (
                        <TouchableOpacity
                          onPress={() => {
                            if (comment.id && comment.utilisateur_id) {
                              onDeleteComment(comment.id, selectedVideoId, comment.utilisateur_id);
                            }
                          }}
                          style={styles.deleteCommentButton}
                        >
                          <Ionicons name="trash-outline" size={20} color="#F00" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={<Text style={styles.emptyCommentsText}>Aucun commentaire pour le moment.</Text>}
              contentContainerStyle={styles.commentsListContent}
            />
          )}
          {/* Champ de saisie pour nouveau commentaire */}
          <View style={styles.commentInputContainer}>
            <TextInput
              style={styles.commentTextInput}
              placeholder="Ajouter un commentaire..."
              placeholderTextColor="#AAA"
              value={newCommentText}
              onChangeText={onNewCommentChange}
              multiline
            />
            <TouchableOpacity
              style={styles.postCommentButton}
              onPress={onPostComment}
            >
              <Ionicons name="send" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default CommentsModal;