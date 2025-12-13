import { useState, useCallback } from 'react';
import { VideoItem } from './appTypes';

export const useCommentsLogic = (
  currentUserId: string | null,
  setVideos: React.Dispatch<React.SetStateAction<VideoItem[]>>,
  setMainVideoComments: React.Dispatch<React.SetStateAction<any[]>>,
  highlightComment?: string
) => {
  const [isCommentsModalVisible, setCommentsModalVisible] = useState(false);
  const [currentVideoComments, setCurrentVideoComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [selectedVideoForComments, setSelectedVideoForComments] = useState<VideoItem | null>(null);

  // Ouvrir le modal de commentaires
  const handleOpenComments = useCallback((video: VideoItem) => {
    console.log('🎬 Opening comments modal for video:', video.id);
    setSelectedVideoForComments(video);
    setNewCommentText('');
    setCommentsModalVisible(true);
  }, []);

  // Fermer le modal de commentaires
  const handleCloseCommentsModal = useCallback(() => {
    setCommentsModalVisible(false);
    setSelectedVideoForComments(null);
    setNewCommentText('');
  }, []);

  // Méthodes obsolètes - UniversalCommentsModal gère tout maintenant
  const fetchCommentsForVideo = useCallback(() => {
    console.log('⚠️ fetchCommentsForVideo obsolète - UniversalCommentsModal gère le chargement');
  }, []);

  const handlePostComment = useCallback(() => {
    console.log('⚠️ handlePostComment obsolète - UniversalCommentsModal gère l\'ajout');
  }, []);

  const handleDeleteComment = useCallback(() => {
    console.log('⚠️ handleDeleteComment obsolète - UniversalCommentsModal gère la suppression');
  }, []);

  return {
    isCommentsModalVisible,
    setCommentsModalVisible,
    currentVideoComments,
    setCurrentVideoComments,
    newCommentText,
    setNewCommentText,
    isLoadingComments,
    selectedVideoForComments,
    setSelectedVideoForComments,
    fetchCommentsForVideo,
    handleOpenComments,
    handleCloseCommentsModal,
    handlePostComment,
    handleDeleteComment,
  };
};