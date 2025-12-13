// services/firebaseSMS.ts

import {
  PhoneAuthProvider,
  signInWithCredential,
  ConfirmationResult
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import apiClient from '../src/apiClient';

export interface UserRegistrationData {
  email: string;
  password: string;
  nom: string;
  prenom: string;
  username: string;
  date_de_naissance: string;
  sexe: string;
  pays: string;
}

export interface FirebaseSMSResponse {
  success: boolean;
  message?: string;
  error?: string;
  verificationId?: string;
  confirmationResult?: ConfirmationResult;
  user?: any;
  access_token?: string;
}

let confirmationResult: ConfirmationResult | null = null;

/**
 * Envoie un SMS de vérification via Firebase Phone Auth
 * @param phoneNumber Numéro de téléphone au format E.164 (+237...)
 * @param userData Données utilisateur pour l'inscription
 */
export async function sendFirebaseSMS(
  phoneNumber: string,
  userData: UserRegistrationData
): Promise<FirebaseSMSResponse> {
  try {
    // Pour React Native, nous devons utiliser @react-native-firebase/auth
    // En attendant la configuration complète, simulons une réponse
    console.log('SMS sending simulation for:', phoneNumber);

    // Stocker les données utilisateur temporairement
    const simulatedVerificationId = `sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await storeUserDataTemporarily(phoneNumber, userData, simulatedVerificationId);

    // Pour l'instant, retournons une simulation réussie
    return {
      success: true,
      verificationId: simulatedVerificationId,
      message: 'SMS de vérification envoyé avec succès (simulation)'
    };

  } catch (error: any) {
    console.error('Erreur Firebase SMS:', error);

    return {
      success: false,
      error: 'Erreur lors de l\'envoi du SMS'
    };
  }
}

/**
 * Vérifie le code SMS et finalise l'inscription
 * @param verificationId ID de vérification Firebase
 * @param code Code SMS à 6 chiffres
 * @param phoneNumber Numéro de téléphone
 */
export async function verifyFirebaseSMSCode(
  verificationId: string,
  code: string,
  phoneNumber: string
): Promise<FirebaseSMSResponse> {
  try {
    // Pour la simulation, accepter le code "123456"
    if (code !== "123456") {
      return {
        success: false,
        error: 'Le code de vérification est incorrect (utilisez 123456 pour la simulation)'
      };
    }

    // Récupérer les données utilisateur temporaires
    const userData = await getUserDataTemporary(phoneNumber);

    if (!userData) {
      return {
        success: false,
        error: 'Données utilisateur non trouvées. Veuillez recommencer l\'inscription.'
      };
    }

    // Finaliser l'inscription via votre API
    const registrationResponse = await finalizeRegistrationWithAPI(userData, phoneNumber);

    if (registrationResponse.success) {
      // Nettoyer les données temporaires
      await clearUserDataTemporary(phoneNumber);

      return {
        success: true,
        user: registrationResponse.user,
        access_token: registrationResponse.access_token,
        message: 'Inscription finalisée avec succès'
      };
    } else {
      return {
        success: false,
        error: registrationResponse.error || 'Erreur lors de la finalisation de l\'inscription'
      };
    }

  } catch (error: any) {
    console.error('Erreur vérification Firebase:', error);

    return {
      success: false,
      error: 'Erreur lors de la vérification du code'
    };
  }
}

/**
 * Stocke temporairement les données utilisateur en attendant la vérification
 */
async function storeUserDataTemporarily(
  phoneNumber: string,
  userData: UserRegistrationData,
  verificationId: string
): Promise<void> {
  try {
    const tempData = {
      ...userData,
      verificationId,
      timestamp: Date.now()
    };

    // Utiliser AsyncStorage pour stocker temporairement
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.setItem(`temp_user_${phoneNumber}`, JSON.stringify(tempData));

    // Optionnel: Nettoyer automatiquement après 10 minutes
    setTimeout(async () => {
      await AsyncStorage.removeItem(`temp_user_${phoneNumber}`);
    }, 10 * 60 * 1000); // 10 minutes

  } catch (error) {
    console.error('Erreur stockage temporaire:', error);
  }
}

/**
 * Récupère les données utilisateur temporaires
 */
async function getUserDataTemporary(phoneNumber: string): Promise<UserRegistrationData | null> {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const tempData = await AsyncStorage.getItem(`temp_user_${phoneNumber}`);

    if (tempData) {
      const parsed = JSON.parse(tempData);
      // Vérifier que les données ne sont pas expirées (10 minutes)
      if (Date.now() - parsed.timestamp < 10 * 60 * 1000) {
        return parsed;
      }
    }

    return null;
  } catch (error) {
    console.error('Erreur récupération données temporaires:', error);
    return null;
  }
}

/**
 * Nettoie les données utilisateur temporaires
 */
async function clearUserDataTemporary(phoneNumber: string): Promise<void> {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.removeItem(`temp_user_${phoneNumber}`);
  } catch (error) {
    console.error('Erreur nettoyage données temporaires:', error);
  }
}

/**
 * Finalise l'inscription via votre API Express
 */
async function finalizeRegistrationWithAPI(
  userData: UserRegistrationData,
  phoneNumber: string
): Promise<FirebaseSMSResponse> {
  try {
    console.log('Finalizing registration with data:', { userData, phoneNumber });

    // Validation côté client avant l'envoi
    if (!userData.email || !userData.email.includes('@')) {
      return {
        success: false,
        error: 'Email invalide. Veuillez entrer un email valide (ex: nom@domaine.com)'
      };
    }

    if (!userData.password || userData.password.length < 6) {
      return {
        success: false,
        error: 'Le mot de passe doit contenir au moins 6 caractères'
      };
    }

    if (!userData.nom || !userData.prenom) {
      return {
        success: false,
        error: 'Le nom et prénom sont requis'
      };
    }

    // Vérifier la connexion réseau d'abord
    try {
      // Test de connexion simple
      const testResponse = await fetch(process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api');
      console.log('Network test response status:', testResponse.status);
    } catch (networkError) {
      console.error('Network connection failed:', networkError);
      return {
        success: false,
        error: 'Impossible de se connecter au serveur. Vérifiez votre connexion réseau et que le serveur backend est démarré.'
      };
    }

    // Inscrire l'utilisateur via votre API
    console.log('Calling apiClient.register with params:', {
      email: userData.email,
      password: userData.password,
      username: userData.username,
      nom: userData.nom,
      prenom: userData.prenom,
      phone: phoneNumber
    });

    const response = await apiClient.register(
      userData.email,
      userData.password,
      userData.username,
      userData.nom,
      userData.prenom,
      phoneNumber,
      userData.pays,
      userData.sexe,
      userData.date_de_naissance
    );

    console.log('API registration response:', response);

    if (response.error) {
      return {
        success: false,
        error: response.error
      };
    }

    return {
      success: true,
      user: response.data?.data?.user,
      access_token: response.data?.data?.token
    };

  } catch (error: any) {
    console.error('Error in finalizeRegistrationWithAPI:', error);

    // Messages d'erreur plus spécifiques
    let errorMessage = 'Erreur lors de la finalisation de l\'inscription';

    if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network Error')) {
      errorMessage = 'Erreur de réseau. Vérifiez votre connexion Internet et que le serveur backend est démarré.';
    } else if (error.code === 'ECONNREFUSED') {
      errorMessage = 'Impossible de se connecter au serveur backend. Assurez-vous qu\'il est démarré sur le port 3000.';
    } else if (error.response?.status === 400) {
      errorMessage = 'Données d\'inscription invalides.';
    } else if (error.response?.status === 409) {
      errorMessage = 'Un compte avec cet email ou ce numéro de téléphone existe déjà.';
    }

    return {
      success: false,
      error: errorMessage
    };
  }
}

/**
 * Nettoie les resources Firebase
 */
export function cleanupFirebaseAuth(): void {
  if (confirmationResult) {
    confirmationResult = null;
  }
}