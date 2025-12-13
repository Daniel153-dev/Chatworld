import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import apiClient from '../src/apiClient';
import { useAuth } from './useAuthSession';

interface UnreadMessagesContextType {
  unreadCount: number;
  resetUnreadCount: () => void;
}

const UnreadMessagesContext = createContext<UnreadMessagesContextType | undefined>(undefined);

export const UnreadMessagesProvider = ({ children, currentUserId }: { children: React.ReactNode; currentUserId: string | null }) => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const { user } = useAuth();

  const resetUnreadCount = useCallback(() => {
    setUnreadCount(0);
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    // Ne pas faire de requête si l'utilisateur n'est pas authentifié
    if (!currentUserId || !user) {
      setUnreadCount(0);
      return;
    }

    try {
      const response = await apiClient.get('/messages/unread-count');
      if (response.status === 200) {
        setUnreadCount(response.data.data?.unread_count || 0);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du nombre de messages non lus:', error);
      setUnreadCount(0);
    }
  }, [currentUserId, user]);

  useEffect(() => {
    fetchUnreadCount();

    // TODO: Implémenter WebSocket/Socket.io pour les mises à jour en temps réel
    const interval = setInterval(fetchUnreadCount, 30000); // Refresh toutes les 30 secondes

    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return (
    <UnreadMessagesContext.Provider value={{ unreadCount, resetUnreadCount }}>
      {children}
    </UnreadMessagesContext.Provider>
  );
};

export const useUnreadMessages = () => {
  const context = useContext(UnreadMessagesContext);
  if (context === undefined) {
    throw new Error('useUnreadMessages doit être utilisé à l\'intérieur d\'un UnreadMessagesProvider');
  }
  return context;
};