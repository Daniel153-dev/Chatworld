
import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';
import styles from '../ecrans/EcranFilActu.styles';
import { PhotoItem } from '../filactu_fonction/feedConstants';
import { Ionicons } from '@expo/vector-icons';
import { ViewTracker } from './ViewTracker';
import RatingStars from '../photo_profil/RatingStars';
import moment from 'moment';
const DEFAULT_PROFILE_PHOTO = require('../assets/default.png');
const VERIFIED_BADGE = require('../assets/badge_bleu.png');

interface PhotoPostItemProps {
  item: PhotoItem;
  navigation: any;
  openCommentsModal: (photoId: string) => void;
  openCollaborationModal: (photoId: string) => void;
  isMyPhoto: boolean;
  currentUserId: string | null;
  onReportPhoto: (photoId: string, creatorId?: string) => void;
  onPhotoViewIncremented: (photoId: string) => void;
  onRatePhoto?: (photoId: string, rating: number) => Promise<void>;
  userRating?: number;
}

const formatCount = (count: number) => {
  if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'K';
  }
  return count;
};

const PhotoPostItem: React.FC<PhotoPostItemProps> = ({
  item,
  navigation,
  openCommentsModal,
  openCollaborationModal,
  isMyPhoto,
  currentUserId,
  onReportPhoto,
  onPhotoViewIncremented,
  onRatePhoto,
  userRating,
}) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const images = Array.isArray(item.images) && item.images.length > 0 ? item.images : [];
  const userProfile = item.utilisateur;
  const coAuthor = (item as any).co_author_id ? {
    id: (item as any).co_author_id,
    nom: (item as any).co_author_nom || '',
    prenom: (item as any).co_author_prenom || '',
    username: (item as any).co_author_username || '',
    photo: (item as any).co_author_photo || null,
    badge_verified: (item as any).co_author_badge_verified || false
  } : null;

  return (
    <ViewTracker
      itemId={item.id}
      itemType="photo"
      userId={currentUserId}
      onViewIncremented={onPhotoViewIncremented}
      style={styles.photoContainer}
    >
      <View style={styles.photoPost}>
        {/* Header du post avec profil utilisateur et co-auteur */}
        <View style={styles.photoHeader}>
          <View style={[styles.authorsContainer, { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: 0, paddingRight: 20 }]}>
            {/* Auteur principal */}
            <TouchableOpacity
              style={[styles.profileSection, { flexDirection: 'row', alignItems: 'center', marginRight: 2 }]}
              onPress={() => {
                if (userProfile?.id) {
                  navigation.navigate('AutreProfilUtilisateur', { userId: userProfile.id });
                }
              }}
            >
              <Image
                source={userProfile?.photo ? { uri: userProfile.photo } : DEFAULT_PROFILE_PHOTO}
                style={styles.profilePhoto}
              />
              <View style={styles.profileInfo}>
                <View style={styles.nameContainer}>
                  <Text style={styles.userName}>
                    {userProfile?.prenom} {userProfile?.nom}
                  </Text>
                  {userProfile?.badge_verified && (
                    <Image source={VERIFIED_BADGE} style={styles.verifiedBadge} />
                  )}
                </View>
                <Text style={styles.postDate}>
                  {moment(item.date_creation).fromNow()}
                </Text>
              </View>
            </TouchableOpacity>
            {/* Co-auteur s'il existe */}
            {coAuthor && (
              <>
                <Text style={[styles.collaborationText, { marginHorizontal: 2 }]}>ft.</Text>
                <TouchableOpacity
                  style={[styles.coAuthorSection, { flexDirection: 'row', alignItems: 'center', marginLeft: -2 }]}
                  onPress={() => {
                    if (coAuthor?.id) {
                      navigation.navigate('AutreProfilUtilisateur', { userId: coAuthor.id });
                    }
                  }}
                >
                  <Image
                    source={coAuthor?.photo ? { uri: coAuthor.photo } : DEFAULT_PROFILE_PHOTO}
                    style={styles.coAuthorPhoto}
                  />
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
                    <Text
                      style={[styles.coAuthorName, { flexShrink: 1 }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {coAuthor?.prenom} {coAuthor?.nom}
                    </Text>
                    {coAuthor?.badge_verified && (
                      <Image
                        source={VERIFIED_BADGE}
                        style={{
                          width: 16,
                          height: 16,
                          marginLeft: 4,
                          flexShrink: 0
                        }}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Photos - Carrousel ou image unique */}
        <View style={styles.photoContainer}>
          {images.length > 1 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(event) => {
                const slideWidth = event.nativeEvent.layoutMeasurement.width;
                const index = Math.floor(event.nativeEvent.contentOffset.x / slideWidth);
                setCurrentImageIndex(index);
              }}
              style={styles.photoScrollView}
            >
              {images.map((imageUrl: string, index: number) => (
                <Image
                  key={index}
                  source={{ uri: imageUrl }}
                  style={styles.photoImage}
                  resizeMode="contain"
                />
              ))}
            </ScrollView>
          ) : (
            <Image
              source={{ uri: images[0] }}
              style={styles.photoImage}
              resizeMode="contain"
            />
          )}
          {/* Indicateurs de diapositives si plusieurs images */}
          {images.length > 1 && (
            <View style={styles.pagination}>
              {images.map((_: string, index: number) => (
                <View
                  key={index}
                  style={[
                    styles.paginationDot,
                    index === currentImageIndex && styles.paginationDotActive
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Système de notation avec étoiles (remplacé par RatingStars) */}
        <View style={styles.ratingContainer}>
          <RatingStars
            photoId={item.id}
            currentRating={item.rating_count > 0 ? item.total_rating / item.rating_count : 0}
            ratingCount={item.rating_count}
            userRating={userRating}
            onRate={onRatePhoto ? onRatePhoto : async () => {}}
            disabled={isMyPhoto}
          />
        </View>

        {/* Actions (commentaires, partage, etc.) */}
        <View style={styles.footer}>
          <View style={styles.actions}>
            <View style={styles.actionItem}>
              <Ionicons name="eye-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>{formatCount(item.view_count || 0)}</Text>
            </View>
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => openCommentsModal(item.id)}
            >
              <Ionicons name="chatbox-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>{formatCount(item.comment_count || 0)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => onReportPhoto(item.id, userProfile?.id)}
            >
              <Ionicons name="flag-outline" size={24} color="#fff" />
              <Text style={styles.actionCount}>Signaler</Text>
            </TouchableOpacity>
            {isMyPhoto && (
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => openCollaborationModal(item.id)}
              >
                <Ionicons name="people-outline" size={24} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
          {/* Description */}
          {item.description && (
            <Text style={styles.description} numberOfLines={2}>
              <Text style={styles.usernameInDesc}>
                {userProfile?.prenom} {userProfile?.nom}
              </Text>{' '}
              {item.description}
            </Text>
          )}
          {/* Date de publication */}
          <Text style={styles.date}>
            {new Date(item.date_creation).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </Text>
        </View>
      </View>
    </ViewTracker>
  );
};

export default PhotoPostItem;
