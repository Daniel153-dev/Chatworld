// services/serviceAuth.ts

import apiClient from '../src/apiClient';

interface ReponseAuth {
  access_token?: string;
  user?: any;
  error?: any;
}

export async function inscription(
  email: string,
  motDePasse: string,
  nom: string,
  prenom: string,
  username: string
): Promise<ReponseAuth> {
  try {
    const response = await apiClient.register(email, motDePasse, username, nom, prenom);

    if (response.error) {
      return { error: { message: response.error } };
    }

    // Adapter pour accepter {token} comme access_token
    const data = response.data?.data || response.data;
    return {
      access_token: data?.access_token || data?.token,
      user: data?.user,
    };

  } catch (e: any) {
    return { error: { message: e.message || "Une erreur inattendue est survenue lors de l'inscription." } };
  }
}

export async function connexion(identifier: string, motDePasse: string): Promise<ReponseAuth> {
  try {
    console.log('🔑 Tentative de connexion avec:', { identifier, hasPassword: !!motDePasse });
    
    const response = await apiClient.login(identifier, motDePasse);

    console.log('📥 Réponse complète de l\'API:', JSON.stringify(response, null, 2));

    if (response.error) {
      console.log('❌ Erreur dans la réponse:', response.error);
      return { error: { message: response.error } };
    }

    // Adapter pour accepter {token} comme access_token
    const data = response.data?.data || response.data;
    console.log('📊 Données extraites:', JSON.stringify(data, null, 2));
    
    const token = data?.token || data?.access_token;
    console.log('🎫 Token extrait:', token ? 'Présent' : 'Absent');
    console.log('👤 Utilisateur extrait:', data?.user ? 'Présent' : 'Absent');
    
    return {
      access_token: token,
      user: data?.user,
    };
  } catch (e: any) {
    return { error: { message: e.message || "Une erreur inattendue est survenue lors de la connexion." } };
  }
}

export async function deconnexion(): Promise<{ error: any | null }> {
  try {
    await apiClient.logout();
    return { error: null };
  } catch (e: any) {
    return { error: { message: e.message || "Une erreur inattendue est survenue lors de la déconnexion." } };
  }
}