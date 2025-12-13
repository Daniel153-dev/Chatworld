import React, { useState, useContext, createContext, useCallback } from 'react';

interface PresenceCallbacks {
    onUserOnline: (userId: string) => void;
    onUserOffline: (userId: string) => void;
    onPresenceUpdate: (updatedOnlineUsers: { [userId: string]: boolean }) => void;
}

// Interface pour le hook useUserStatus
interface UserStatusContextType {
    onlineUsers: { [userId: string]: boolean };
    initializePresence: (userId: string, callbacks: PresenceCallbacks) => void;
}

// Contexte pour les statuts utilisateur
const UserStatusContext = createContext<UserStatusContextType | undefined>(undefined);

// Hook personnalisé pour utiliser le contexte
export const useUserStatus = (): UserStatusContextType => {
    const context = useContext(UserStatusContext);
    
    // Fonction stable pour initializePresence par défaut
    const defaultInitializePresence = useCallback(() => {
        console.log('UserStatus context non disponible - utilisation de valeurs par défaut');
    }, []);
    
    if (context === undefined) {
        // Retourner des valeurs par défaut au lieu de lancer une erreur
        return {
            onlineUsers: {},
            initializePresence: defaultInitializePresence
        };
    }
    return context;
};

class ExpressPresenceService {
    /**
     * Service de présence désactivé - utilise maintenant PresenceApiService
     * @param _userId L'ID de l'utilisateur courant (non utilisé).
     * @param callbacks Les fonctions de rappel pour les mises à jour de présence.
     */
    public initializePresence(_userId: string, callbacks: PresenceCallbacks) {
        console.log('⚠️ Service de présence WebSocket désactivé - utilisation de PresenceApiService');

        // Initialiser avec un objet vide pour éviter les erreurs
        if (callbacks.onPresenceUpdate) {
            callbacks.onPresenceUpdate({});
        }
    }

    /**
     * Nettoie les ressources (aucune action nécessaire maintenant).
     */
    public cleanup() {
        console.log('🧹 Nettoyage service de présence (aucune action requise)');
    }
}

export const expressPresenceService = new ExpressPresenceService();

// Provider pour le contexte UserStatus (optionnel - peut être ajouté plus tard)
interface UserStatusProviderProps {
    children: React.ReactNode;
}

export const UserStatusProvider: React.FC<UserStatusProviderProps> = ({ children }) => {
    const [onlineUsers, setOnlineUsers] = useState<{ [userId: string]: boolean }>({});

    const initializePresence = useCallback((userId: string, callbacks: PresenceCallbacks) => {
        expressPresenceService.initializePresence(userId, {
            ...callbacks,
            onPresenceUpdate: (updatedOnlineUsers) => {
                setOnlineUsers(updatedOnlineUsers);
                callbacks.onPresenceUpdate(updatedOnlineUsers);
            }
        });
    }, []); // Aucune dépendance car expressPresenceService est stable

    const value = {
        onlineUsers,
        initializePresence
    };

    return (
        <UserStatusContext.Provider value={value}>
            {children}
        </UserStatusContext.Provider>
    );
};
