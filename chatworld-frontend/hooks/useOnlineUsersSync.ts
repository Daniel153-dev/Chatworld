import { useState, useEffect } from 'react';
import PresenceApiService, { UserPresence } from '../services/presenceApiService';
import { useAuth } from '../fonctionecranmessage/useAuthSession';

interface OnlineUserData {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
}

interface UseOnlineUsersSyncReturn {
  onlineUsersData: OnlineUserData[];
  loading: boolean;
  error: string | null;
  onlineUsersCount: number;
}

export const useOnlineUsersSync = (currentUserId: string): UseOnlineUsersSyncReturn => {
  const [onlineUsersData, setOnlineUsersData] = useState<OnlineUserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuth();

  const loadOnlineUsers = async () => {
    if (!token || !currentUserId) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      PresenceApiService.setToken(token);

      // Récupérer les utilisateurs en ligne
      const users: UserPresence[] = await PresenceApiService.getOnlineUsers();

      // Filtrer pour exclure l'utilisateur actuel et convertir au bon format
      const filteredUsers: OnlineUserData[] = users
        .filter(user => user.id !== currentUserId)
        .map(user => ({
          id: user.id,
          prenom: user.prenom,
          nom: user.nom,
          photo: user.photo,
          badge_verified: user.badge_verified
        }));

      setOnlineUsersData(filteredUsers);
      console.log('👥 Utilisateurs en ligne chargés:', filteredUsers.length);
    } catch (error) {
      console.error('❌ Erreur chargement utilisateurs en ligne:', error);
      setError('Erreur lors du chargement des utilisateurs en ligne');
      setOnlineUsersData([]);
    } finally {
      setLoading(false);
    }
  };

  // Charger au démarrage
  useEffect(() => {
    loadOnlineUsers();
  }, [currentUserId, token]);

  // Actualiser automatiquement toutes les 30 secondes
  useEffect(() => {
    const interval = setInterval(loadOnlineUsers, 30000);
    return () => clearInterval(interval);
  }, [currentUserId, token]);

  return {
    onlineUsersData,
    loading,
    error,
    onlineUsersCount: onlineUsersData.length
  };
};