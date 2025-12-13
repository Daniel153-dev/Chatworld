// components/CommentairesSection.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Image, // Importez Image
  FlatList,
} from 'react-native';
import { supabase } from '../src/supabaseClient';

// Importez les types de navigation
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App'; // Assurez-vous que ce chemin est correct

// Importez les constantes depuis votre fichier de constantes
const DefaultProfileImage = require('../assets/default.png');
const VerifiedBadgeImage = require('../assets/badge_bleu.png');


// --- Interfaces TypeScript (inchangées) ---
interface UserProfile {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
}

interface CommentItem {
  id: string;
  contenu: string;
  date_creation: string;
  utilisateur_id: UserProfile;
  video_id: string;
}

interface CommentairesSectionProps {
  videoId: string;
  currentUserId: string;
  navigation: NativeStackNavigationProp<TypeNavigation, 'Abonnement' | 'FilActu' | 'AutreProfilUtilisateur'>;
}

// Constantes d'optimisation (inchangées)
const INITIAL_COMMENTS_LOAD = 10;
const COMMENTS_LOAD_INCREMENT = 10;

const CommentairesSection: React.FC<CommentairesSectionProps> = ({
  videoId,
  currentUserId,
  navigation,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [loadingInitialComments, setLoadingInitialComments] = useState(true);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [hasMoreComments, setHasMoreComments] = useState(true);
  const [oldestCommentDate, setOldestCommentDate] = useState<string | null>(null);

  const fetchComments = useCallback(async (isInitialLoad: boolean = true) => {
    if (loadingMoreComments || (isInitialLoad && !loadingInitialComments && comments.length > 0)) return;

    if (isInitialLoad) {
      setLoadingInitialComments(true);
    } else {
      setLoadingMoreComments(true);
    }

    try {
      let query = supabase
        .from('commentaires')
        .select(`
          id,
          contenu,
          date_creation,
          utilisateur_id (
            id,
            prenom,
            nom,
            photo,
            badge_verified
          ),
          video_id
        `)
        .eq('video_id', videoId)
        .order('date_creation', { ascending: false }) // On charge du plus récent au plus ancien
        .limit(isInitialLoad ? INITIAL_COMMENTS_LOAD : COMMENTS_LOAD_INCREMENT);

      if (!isInitialLoad && oldestCommentDate) {
        query = query.lt('date_creation', oldestCommentDate);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      if (data) {
        const fetchedComments = data.filter(comment => comment.utilisateur_id !== null) as CommentItem[];

        if (isInitialLoad) {
          setComments(fetchedComments.reverse());
        } else {
          setComments(prevComments => [...fetchedComments.reverse(), ...prevComments]);
        }

        if (fetchedComments.length > 0) {
          setOldestCommentDate(fetchedComments[fetchedComments.length - 1].date_creation);
        }

        if (fetchedComments.length < (isInitialLoad ? INITIAL_COMMENTS_LOAD : COMMENTS_LOAD_INCREMENT)) {
          setHasMoreComments(false);
        } else {
          setHasMoreComments(true);
        }
      }
    } catch (err: any) {
      console.error("Erreur lors du chargement des commentaires:", err.message);
      Alert.alert("Erreur", "Impossible de charger les commentaires.");
    } finally {
      if (isInitialLoad) {
        setLoadingInitialComments(false);
      } else {
        setLoadingMoreComments(false);
      }
    }
  }, [videoId, oldestCommentDate, loadingInitialComments, loadingMoreComments, comments.length]);

  useEffect(() => {
    fetchComments(true);
  }, [fetchComments]);

  const handlePostComment = async () => {
    if (!newCommentText.trim()) {
      Alert.alert('Erreur', 'Le commentaire ne peut pas être vide.');
      return;
    }
    if (!currentUserId) {
      Alert.alert('Erreur', 'Vous devez être connecté pour poster un commentaire.');
      return;
    }

    setIsPostingComment(true);
    try {
      // Pour s'assurer que l'utilisateur_id est récupéré avec toutes les infos
      const { data: userProfileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, prenom, nom, photo, badge_verified')
        .eq('id', currentUserId)
        .single();

      if (profileError || !userProfileData) {
        throw new Error(profileError?.message || "Profil utilisateur introuvable.");
      }

      const { data, error } = await supabase
        .from('commentaires')
        .insert({
          video_id: videoId,
          utilisateur_id: currentUserId,
          contenu: newCommentText.trim(),
        })
        .select(`
          *,
          utilisateur_id (
            id,
            prenom,
            nom,
            photo,
            badge_verified
          )
        `);

      if (error) {
        throw error;
      }

      if (data && data.length > 0) {
        const newPostedComment: CommentItem = {
          ...data[0],
          utilisateur_id: userProfileData as UserProfile // Utiliser les données du profil récupérées
        };
        // Ajoutez le nouveau commentaire au début de la liste pour qu'il soit visible immédiatement
        // sans avoir à recharger tous les commentaires.
        setComments(prevComments => [newPostedComment, ...prevComments]);
        setNewCommentText('');
      }

    } catch (err: any) {
      console.error('Erreur lors de l\'ajout du commentaire:', err);
      Alert.alert('Erreur', `Impossible d'ajouter le commentaire : ${err.message || 'Une erreur inconnue est survenue.'}`);
    } finally {
      setIsPostingComment(false);
    }
  };

  /**
   * Navigue vers l'écran de profil d'un autre utilisateur.
   * @param userId L'ID de l'utilisateur dont on veut voir le profil.
   */
  const navigateToUserProfile = (userId: string) => {
    if (userId === currentUserId) {
      Alert.alert("Votre Profil", "Ceci est votre propre commentaire.");
      return;
    }
    navigation.push('AutreProfilUtilisateur', { userId });
  };

  // Rendu d'un seul élément de commentaire
  const renderCommentItem = ({ item }: { item: CommentItem }) => {
    const profilePhotoSource = (item.utilisateur_id.photo && item.utilisateur_id.photo !== 'https://via.placeholder.com/100')
      ? { uri: item.utilisateur_id.photo }
      : DefaultProfileImage;

    const badgeVerifiedSource = VerifiedBadgeImage;

    // Détermine si c'est le commentaire de l'utilisateur actuel
    const isCurrentUserComment = item.utilisateur_id.id === currentUserId;

    return (
      <View style={[styles.commentItem, isCurrentUserComment && styles.currentUserCommentItem]}>
        <TouchableOpacity
          style={styles.commentHeader}
          onPress={() => navigateToUserProfile(item.utilisateur_id.id)}
        >
          <Image
            source={profilePhotoSource}
            style={styles.profilePhotoComment}
            onError={(e) => console.log("ERREUR CHARGEMENT PHOTO PROFIL COMMENTAIRE:", item.utilisateur_id.id, profilePhotoSource, e.nativeEvent.error)}
          />
          <View style={styles.userInfoComment}>
            <Text style={styles.userNameComment}>
              {item.utilisateur_id.prenom} {item.utilisateur_id.nom}
              {item.utilisateur_id.badge_verified && (
                <Image
                  source={badgeVerifiedSource}
                  style={styles.verifiedBadgeComment}
                />
              )}
            </Text>
          </View>
        </TouchableOpacity>
        
        <Text style={styles.commentContent}>{item.contenu}</Text>
        <Text style={styles.commentDate}>{new Date(item.date_creation).toLocaleString('fr-FR')}</Text>
      </View>
    );
  };

  const onEndReached = () => {
    if (hasMoreComments && !loadingMoreComments) {
      fetchComments(false);
    }
  };

  const renderHeader = () => {
    if (!hasMoreComments && comments.length > INITIAL_COMMENTS_LOAD) {
      return (
        <Text style={styles.noMoreCommentsText}>Tous les commentaires sont chargés.</Text>
      );
    }
    if (loadingMoreComments) {
      return <ActivityIndicator size="small" color="#BB33FF" style={{ marginVertical: 10 }} />;
    }
    if (hasMoreComments && comments.length > 0) {
      return (
        <TouchableOpacity onPress={() => fetchComments(false)} style={styles.loadMoreButton}>
          <Text style={styles.loadMoreText}>Charger les commentaires précédents...</Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

  return (
    <View style={styles.commentsSection}>
      <Text style={styles.commentsTitle}>Commentaires ({comments.length})</Text>

      {loadingInitialComments ? (
        // Ajout d'un squelette de chargement pour améliorer l'expérience utilisateur
        <View style={{ flex: 1 }}>
          {Array.from({ length: 5 }).map((_, index) => (
            <View key={index} style={[styles.commentItem, { marginBottom: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={[styles.profilePhotoComment, { backgroundColor: '#6A4A8E' }]} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ height: 16, backgroundColor: '#6A4A8E', borderRadius: 8, width: '40%' }} />
                  <View style={{ height: 12, backgroundColor: '#6A4A8E', borderRadius: 6, width: '20%', marginTop: 4 }} />
                </View>
              </View>
              <View style={{ marginLeft: 60 }}>
                <View style={{ height: 14, backgroundColor: '#6A4A8E', borderRadius: 7, width: '100%', marginBottom: 6 }} />
                <View style={{ height: 14, backgroundColor: '#6A4A8E', borderRadius: 7, width: '80%' }} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderCommentItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={<Text style={styles.noCommentsText}>Aucun commentaire pour le moment.</Text>}
          initialNumToRender={INITIAL_COMMENTS_LOAD}
          maxToRenderPerBatch={COMMENTS_LOAD_INCREMENT}
          windowSize={21}
          removeClippedSubviews={true}
          onEndReachedThreshold={0.5}
          onEndReached={onEndReached}
          inverted={false} // Conservez false pour que les nouveaux commentaires s'ajoutent en bas
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 0,
          }}
        />
      )}

      <View style={styles.addCommentContainer}>
        <TextInput
          style={styles.commentInput}
          placeholder="Ajouter un commentaire..."
          placeholderTextColor="#A0A0A0"
          value={newCommentText}
          onChangeText={setNewCommentText}
          multiline
          editable={!isPostingComment}
        />
        <TouchableOpacity
          style={[styles.postButton, (isPostingComment || !newCommentText.trim()) && styles.postButtonDisabled]}
          onPress={handlePostComment}
          disabled={isPostingComment || !newCommentText.trim()}
        >
          {isPostingComment ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.postButtonText}>Poster</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

// --- Styles pour les commentaires ---
const styles = StyleSheet.create({
  commentsSection: {
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#4A2A6B',
    paddingTop: 15,
    paddingHorizontal: 15,
    backgroundColor: '#331B4D',
    paddingBottom: 20,
    flex: 1,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#E0E0E0',
    textAlign: 'center',
  },
  commentItem: {
    backgroundColor: '#4A2A6B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#BB33FF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  // Nouveau style pour le commentaire de l'utilisateur actuel
  currentUserCommentItem: {
    backgroundColor: '#5B3B7D', // Couleur de fond légèrement différente
    borderLeftColor: '#FFF', // Bordure blanche pour le contraste
    borderLeftWidth: 8, // Bordure plus épaisse
    marginRight: 0, // S'assure qu'il n'y a pas de décalage si d'autres styles ajoutent des marges
    marginLeft: 0,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  profilePhotoComment: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    backgroundColor: '#6A4A8E',
    borderWidth: 2,
    borderColor: '#BB33FF',
    resizeMode: 'cover',
  },
  userInfoComment: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  userNameComment: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  verifiedBadgeComment: {
    width: 20,
    height: 20,
    marginLeft: 8,
    resizeMode: 'contain',
  },
  commentContent: {
    fontSize: 15,
    color: '#F0F0F0',
    lineHeight: 22,
    marginBottom: 8,
    marginLeft: 60,
  },
  commentDate: {
    fontSize: 11,
    color: '#C0C0C0',
    textAlign: 'right',
  },
  loadMoreButton: {
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  loadMoreText: {
    color: '#BB33FF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  noMoreCommentsText: {
    fontSize: 14,
    color: '#D0D0D0',
    textAlign: 'center',
    paddingVertical: 10,
    fontStyle: 'italic',
  },
  addCommentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#5B3B7D',
    paddingTop: 15,
    paddingBottom: 15,
    backgroundColor: '#331B4D',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
    marginHorizontal: -15,
    paddingHorizontal: 15,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#7F52B4',
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginRight: 12,
    minHeight: 50,
    maxHeight: 150,
    backgroundColor: '#5B3B7D',
    fontSize: 16,
    color: '#FFFFFF',
    outlineWidth: 0,
  },
  postButton: {
    backgroundColor: '#BB33FF',
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 25,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
    shadowColor: '#BB33FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 12,
  },
  postButtonDisabled: {
    backgroundColor: '#7F52B4',
    shadowOpacity: 0.15,
    elevation: 5,
  },
  postButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  noCommentsText: {
    fontSize: 15,
    color: '#D0D0D0',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 20,
  }
});

export default CommentairesSection;