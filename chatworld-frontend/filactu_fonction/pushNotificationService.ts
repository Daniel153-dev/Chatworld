// services/pushNotificationService.ts

import apiClient from '../src/apiClient';

export interface PushNotificationSettings {
    hasToken: boolean;
    enabled: boolean;
}

export interface PushNotificationLog {
    id: string;
    notification_type: string;
    title: string;
    body: string;
    status: 'sent' | 'delivered' | 'failed';
    created_at: string;
    delivered_at?: string;
    error_message?: string;
}

class PushNotificationService {
    /**
     * Obtenir les paramètres des notifications push
     */
    async getSettings(): Promise<PushNotificationSettings> {
        try {
            const response = await apiClient.get('/push-notifications/settings');

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur de récupération des paramètres');
            }

            return response.data.data;
        } catch (error: any) {
            console.error('Erreur récupération paramètres push:', error);
            throw error;
        }
    }

    /**
     * Mettre à jour les paramètres des notifications push
     */
    async updateSettings(enabled: boolean): Promise<void> {
        try {
            const response = await apiClient.put('/push-notifications/settings', {
                enabled
            });

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur de mise à jour des paramètres');
            }

            console.log('✅ Paramètres push mis à jour:', { enabled });
        } catch (error: any) {
            console.error('❌ Erreur mise à jour paramètres push:', error);
            throw error;
        }
    }

    /**
     * Envoyer une notification de test
     */
    async sendTestNotification(): Promise<void> {
        try {
            const response = await apiClient.post('/push-notifications/test');

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur d\'envoi de la notification test');
            }

            console.log('✅ Notification de test envoyée');
        } catch (error: any) {
            console.error('❌ Erreur envoi notification test:', error);
            throw error;
        }
    }

    /**
     * Supprimer le token push
     */
    async removeToken(): Promise<void> {
        try {
            const response = await apiClient.delete('/push-notifications/token');

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur de suppression du token');
            }

            console.log('✅ Token push supprimé');
        } catch (error: any) {
            console.error('❌ Erreur suppression token push:', error);
            throw error;
        }
    }

    /**
     * Obtenir l'historique des notifications push
     */
    async getLogs(page: number = 1, limit: number = 20): Promise<{
        logs: PushNotificationLog[];
        pagination: {
            current_page: number;
            total_pages: number;
            total_items: number;
            items_per_page: number;
        };
    }> {
        try {
            const response = await apiClient.get(`/push-notifications/logs?page=${page}&limit=${limit}`);

            if (response.status !== 200) {
                throw new Error(response.data?.message || 'Erreur de récupération des logs');
            }

            return response.data.data;
        } catch (error: any) {
            console.error('❌ Erreur récupération logs push:', error);
            throw error;
        }
    }
}

export const pushNotificationService = new PushNotificationService();