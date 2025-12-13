// src/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from './src/apiClient';

interface AuthUser {
    id: string;
    email: string;
    username: string;
    prenom: string;
    nom: string;
}

interface AuthContextType {
    user: AuthUser | null;
    setUser: (user: AuthUser | null) => void;
    loading: boolean;
    token: string | null;
    setToken: (token: string | null) => void;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth doit être utilisé à l\'intérieur d\'un AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const logout = async () => {
        try {
            await apiClient.logout();
        } catch (error) {
            console.error('Error during logout:', error);
        } finally {
            setUser(null);
            setToken(null);
            apiClient.setAuthToken(null);
        }
    };

    useEffect(() => {
        const checkAuthStatus = async () => {
            try {
                const loadedToken = await apiClient.loadAuthToken();
                setToken(loadedToken);
                console.log('Token found:', !!loadedToken);

                if (loadedToken) {
                    // Important: Set the token in apiClient before making requests
                    apiClient.setAuthToken(loadedToken);
                    try {
                        const response = await apiClient.get('/auth/me');
                        console.log('Auth verification response:', response.status);

                        if (response.status === 200 && response.data && response.data.data?.user) {
                            setUser(response.data.data.user);
                            console.log('User authenticated:', response.data.data.user.email);
                        } else {
                            console.log('Invalid auth response, clearing token');
                            setUser(null);
                            apiClient.setAuthToken(null);
                        }
                    } catch (error: any) {
                        console.log('Auth verification failed:', error.response?.status || error.message);
                        // Force logout if token is invalid or API is not accessible
                        setUser(null);
                        setToken(null);
                        apiClient.setAuthToken(null);
                    }
                } else {
                    console.log('No token found, user not authenticated');
                    setUser(null);
                }
            } catch (error) {
                console.error('Error checking auth status:', error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuthStatus();
    }, []);

    return (
    <AuthContext.Provider value={{ user, setUser, loading, token, setToken, logout }}>
            {children}
        </AuthContext.Provider>
    );
};