import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Assurez-vous d'installer cette dépendance

// Interfaces pour les données de l'utilisateur et le contexte d'authentification
export interface UserProfile {
  id: string;
  email: string;
  // Ajoutez d'autres champs de profil ici, comme 'prenom', 'nom', etc.
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  signIn: (userData: UserProfile, jwtToken: string) => void;
  signOut: () => void;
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
    const checkSession = async () => {
      // Logique de récupération et de validation du token depuis AsyncStorage
      const storedToken = await AsyncStorage.getItem('userToken');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (storedToken && storedUser) {
        try {
          const parsedUser: UserProfile = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
        } catch (e) {
          console.error("Failed to parse user data from storage", e);
        }
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const signIn = async (userData: UserProfile, jwtToken: string) => {
    setUser(userData);
    setToken(jwtToken);
    // Sauvegarder le token et les données utilisateur dans AsyncStorage
    await AsyncStorage.setItem('userToken', jwtToken);
    await AsyncStorage.setItem('user', JSON.stringify(userData));
  };

  const signOut = async () => {
    setUser(null);
    setToken(null);
    // Supprimer le token et les données utilisateur du stockage
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, signIn, signOut }}>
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