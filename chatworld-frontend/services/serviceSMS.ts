// services/serviceSMS.ts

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

export interface SMSResponse {
  success: boolean;
  message?: string;
  error?: string;
  user?: any;
  access_token?: string;
}

/**
 * Envoie un SMS de vérification lors de l'inscription
 * @param phoneNumber Numéro de téléphone formaté (+237...)
 * @param userData Données utilisateur pour l'inscription
 */
export async function sendRegistrationSMS(
  phoneNumber: string,
  userData: UserRegistrationData
): Promise<SMSResponse> {
  try {
    const response = await apiClient.sendSMSVerification(phoneNumber, userData);

    if (response.error) {
      return {
        success: false,
        error: response.error
      };
    }

    return {
      success: true,
      message: response.data?.message || 'SMS de vérification envoyé avec succès'
    };

  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Erreur lors de l\'envoi du SMS de vérification'
    };
  }
}

/**
 * Vérifie le code SMS et finalise l'inscription
 * @param phoneNumber Numéro de téléphone
 * @param code Code de vérification à 6 chiffres
 */
export async function verifySMSAndCompleteRegistration(
  phoneNumber: string,
  code: string
): Promise<SMSResponse> {
  try {
    // Vérifier d'abord le code
    const verificationResponse = await apiClient.verifySMSCode(phoneNumber, code);

    if (verificationResponse.error) {
      return {
        success: false,
        error: verificationResponse.error
      };
    }

    // Si le code est valide, finaliser l'inscription
    const completionResponse = await apiClient.completeRegistration(phoneNumber, code);

    if (completionResponse.error) {
      return {
        success: false,
        error: completionResponse.error
      };
    }

    return {
      success: true,
      user: completionResponse.data?.user,
      access_token: completionResponse.data?.access_token,
      message: 'Inscription finalisée avec succès'
    };

  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Erreur lors de la vérification du code SMS'
    };
  }
}

/**
 * Renvoie un SMS de vérification
 * @param phoneNumber Numéro de téléphone
 */
export async function resendSMSVerification(phoneNumber: string): Promise<SMSResponse> {
  try {
    const response = await apiClient.post('/auth/resend-sms', { phoneNumber });

    if (response.status !== 200) {
      return {
        success: false,
        error: response.data?.error || 'Erreur lors du renvoi du SMS'
      };
    }

    return {
      success: true,
      message: 'SMS de vérification renvoyé avec succès'
    };

  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Erreur lors du renvoi du SMS de vérification'
    };
  }
}

/**
 * Valide le format d'un numéro de téléphone
 * @param phoneNumber Numéro à valider
 */
export function validatePhoneNumber(phoneNumber: string): boolean {
  // Regex pour valider un numéro international (+...)
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  return phoneRegex.test(phoneNumber);
}

/**
 * Valide le format d'un code SMS
 * @param code Code à valider
 */
export function validateSMSCode(code: string): boolean {
  // Code à 6 chiffres
  const codeRegex = /^\d{6}$/;
  return codeRegex.test(code);
}