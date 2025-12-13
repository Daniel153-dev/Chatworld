// components/stories/ImageViewerModal.tsx
import React from 'react';
import { Modal } from 'react-native';
import ImageViewer from 'react-native-image-zoom-viewer';
import { UserProfile, StoryItem } from './interfaces';

interface ImageViewerModalProps {
  isVisible: boolean;
  onClose: () => void;
  currentStory: StoryItem | null;
  allImageStories: StoryItem[]; // Toutes les stories d'images pour la navigation
}

const ImageViewerModal: React.FC<ImageViewerModalProps> = ({ isVisible, onClose, currentStory, allImageStories }) => {
  if (!isVisible || !currentStory) {
    return null;
  }

  // S'assurer que seules les images sont passées à ImageViewer
  const imagesToView = allImageStories
    .filter(story => story.media_type === 'image')
    .map(story => ({ url: story.media_url }));

  // Trouver l'index de l'image actuellement affichée dans la liste filtrée
  const initialImageIndex = imagesToView.findIndex(img => img.url === currentStory.media_url);

  return (
    <Modal visible={isVisible} transparent={true} onRequestClose={onClose}>
      <ImageViewer
        imageUrls={imagesToView}
        index={initialImageIndex !== -1 ? initialImageIndex : 0} // Assurez-vous d'avoir un index valide
        enableSwipeDown={true} // Permet de fermer en glissant vers le bas
        onSwipeDown={onClose}
        onCancel={onClose} // Callback pour le bouton de fermeture
        renderIndicator={() => null} // Masque l'indicateur de page de ImageViewer
      />
    </Modal>
  );
};

export default ImageViewerModal;