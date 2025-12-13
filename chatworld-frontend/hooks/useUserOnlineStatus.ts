import { useState, useEffect } from 'react';
import PresenceApiService from '../services/presenceApiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

interface UseUserOnlineStatusReturn {
  isOnline: boolean;
  loading: boolean;
  refreshStatus: () => void;
}

export const useUserOnlineStatus = (userId: string): UseUserOnlineStatusReturn => {
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  const checkUserStatus = async () => {
    if (!token || !userId) {
      setLoading(false);
      return;
    }

    try {
      PresenceApiService.setToken(token);
      const status = await PresenceApiService.getUserStatus(userId);

      // Un utilisateur est considéré en ligne s'il est marqué comme tel
      // ET qu'il a été actif dans les 5 dernières minutes
      const now = new Date();
      const lastSeen = status.last_seen ? new Date(status.last_seen) : null;
      const minutesSinceLastSeen = lastSeen
        ? Math.floor((now.getTime() - lastSeen.getTime()) / (1000 * 60))
        : 999;

      const isReallyOnline = status.is_online && minutesSinceLastSeen <= 5;
      setIsOnline(isReallyOnline);

      console.log(`👤 Status ${userId}:`, {
        is_online: status.is_online,
        minutes_since_last_seen: minutesSinceLastSeen,
        really_online: isReallyOnline
      });
    } catch (error) {
      console.error('❌ Erreur vérification statut utilisateur:', error);
      setIsOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const refreshStatus = () => {
    setLoading(true);
    checkUserStatus();
  };

  // Vérifier au démarrage
  useEffect(() => {
    checkUserStatus();
  }, [userId, token]);

  // Actualiser toutes les 60 secondes
  useEffect(() => {
    const interval = setInterval(checkUserStatus, 60000);
    return () => clearInterval(interval);
  }, [userId, token]);

  return {
    isOnline,
    loading,
    refreshStatus
  };
};