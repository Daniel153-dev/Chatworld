import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import apiClient from '../src/apiClient';
import { registerForPushNotificationsAsync, sendLocalWelcomeNotification, sendRichWelcomeNotification } from '../services/notificationService';

// Interfaces pour les données de l'utilisateur et le contexte d'authentification
export interface UserProfile {
  id: string;
  email?: string;
  username?: string;
  nom?: string;
  prenom?: string;
  photo?: string;
  badge_verified?: boolean;
  is_admin?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  signIn: (userData: UserProfile, jwtToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

// Création du contexte
const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);


  useEffect(() => {
    // Charger la session existante depuis AsyncStorage
    const checkSession = async () => {
      try {
        const savedToken = await AsyncStorage.getItem('auth_token');

        if (savedToken) {
          // Vérifier si le token est toujours valide
          const response = await apiClient.verifyToken();

          if (response.data?.valid && response.data?.user) {
            setToken(savedToken);
            setUser(response.data.user);
            console.log('✅ Session restaurée pour:', response.data.user.username || response.data.user.email);
          } else {
            // Token invalide ou expiré
            await AsyncStorage.removeItem('auth_token');
            console.log('❌ Token expiré ou invalide');
          }
        }
      } catch (error) {
        console.error('Erreur lors de la vérification de la session:', error);
        await AsyncStorage.removeItem('auth_token');
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const signIn = async (userData: UserProfile, jwtToken: string) => {
    try {
      await AsyncStorage.setItem('auth_token', jwtToken);
      setUser(userData);
      setToken(jwtToken);
      console.log('✅ Session sauvegardée pour:', userData.username || userData.email);
      
      // Détecter si on est dans Expo Go
      const isExpoGo = Constants.executionEnvironment === 'storeClient';
      const userName = userData.prenom || userData.username || 'Utilisateur';
      
      // 📱 Enregistrer automatiquement les notifications après connexion
      if (userData.id) {
        setTimeout(async () => {
          try {
            const token = await registerForPushNotificationsAsync(userData.id);
            
            // Si on est en Expo Go ou si le token est local, envoyer notification locale
            if (isExpoGo || (typeof token === 'string' && token.includes('expo-go'))) {
              console.log('🎉 Mode Expo Go détecté, envoi de notifications locales de bienvenue');
              // Envoyer la notification standard
              await sendLocalWelcomeNotification(userName);
              // Envoyer aussi une notification enrichie avec image
              setTimeout(() => {
                sendRichWelcomeNotification(userName);
              }, 4000); // 4 secondes après la première
            }
            // Sinon, le backend enverra la notification push normale
            
          } catch (error) {
            console.warn('⚠️ Erreur lors de l\'enregistrement des notifications (non bloquant):', error);
            
            // En cas d'erreur, essayer quand même la notification locale en Expo Go
            if (isExpoGo) {
              try {
                await sendLocalWelcomeNotification(userName);
                setTimeout(() => {
                  sendRichWelcomeNotification(userName);
                }, 4000);
              } catch (localError) {
                console.warn('⚠️ Erreur notification locale:', localError);
              }
            }
          }
        }, 1000); // Délai de 1s pour permettre à l'app de s'initialiser
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la session:', error);
    }
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem('auth_token');
      setUser(null);
      setToken(null);
      console.log('✅ Session supprimée');
    } catch (error) {
      console.error('Erreur lors de la suppression de la session:', error);
    }
  };

  const logout = () => {
    signOut();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, signIn, signOut, setUser, setToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personnalisé pour accéder au contexte d'authentification
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
  }
  return context;
};