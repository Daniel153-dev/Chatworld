// components/PushNotificationSettings.tsx

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    Switch,
    TouchableOpacity,
    Alert,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import { pushNotificationService, PushNotificationSettings } from './pushNotificationService';

interface Props {
    userId: string;
}

export const PushNotificationSettingsComponent: React.FC<Props> = ({ userId }) => {
    const [settings, setSettings] = useState<PushNotificationSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [testing, setTesting] = useState(false);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const data = await pushNotificationService.getSettings();
            setSettings(data);
        } catch (error: any) {
            console.error('Erreur chargement paramètres:', error);
            Alert.alert('Erreur', 'Impossible de charger les paramètres de notification');
        } finally {
            setLoading(false);
        }
    };

    const toggleNotifications = async (enabled: boolean) => {
        try {
            setUpdating(true);
            await pushNotificationService.updateSettings(enabled);
            setSettings(prev => prev ? { ...prev, enabled } : null);

            Alert.alert(
                'Succès',
                enabled ? 'Notifications push activées' : 'Notifications push désactivées'
            );
        } catch (error: any) {
            console.error('Erreur mise à jour:', error);
            Alert.alert('Erreur', 'Impossible de mettre à jour les paramètres');
        } finally {
            setUpdating(false);
        }
    };

    const sendTestNotification = async () => {
        try {
            setTesting(true);
            await pushNotificationService.sendTestNotification();
            Alert.alert(
                'Test envoyé',
                'Une notification de test a été envoyée. Vérifiez votre appareil.'
            );
        } catch (error: any) {
            console.error('Erreur test notification:', error);
            Alert.alert('Erreur', 'Impossible d\'envoyer la notification de test');
        } finally {
            setTesting(false);
        }
    };

    const removeToken = async () => {
        Alert.alert(
            'Confirmer',
            'Voulez-vous vraiment supprimer votre token de notification ? Vous ne recevrez plus de notifications push.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await pushNotificationService.removeToken();
                            setSettings(prev => prev ? { ...prev, hasToken: false } : null);
                            Alert.alert('Succès', 'Token de notification supprimé');
                        } catch (error: any) {
                            Alert.alert('Erreur', 'Impossible de supprimer le token');
                        }
                    }
                }
            ]
        );
    };

    useEffect(() => {
        if (userId) {
            loadSettings();
        }
    }, [userId]);

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Chargement des paramètres...</Text>
            </View>
        );
    }

    if (!settings) {
        return (
            <View style={styles.container}>
                <Text style={styles.errorText}>Impossible de charger les paramètres</Text>
                <TouchableOpacity style={styles.retryButton} onPress={loadSettings}>
                    <Text style={styles.retryButtonText}>Réessayer</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Notifications Push</Text>

            {/* Statut du token */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Statut</Text>
                <View style={styles.statusRow}>
                    <Text style={styles.statusLabel}>Token enregistré:</Text>
                    <Text style={[
                        styles.statusValue,
                        { color: settings.hasToken ? '#4CAF50' : '#F44336' }
                    ]}>
                        {settings.hasToken ? 'Oui' : 'Non'}
                    </Text>
                </View>
            </View>

            {/* Activation des notifications */}
            {settings.hasToken && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Paramètres</Text>
                    <View style={styles.settingRow}>
                        <Text style={styles.settingLabel}>Recevoir les notifications</Text>
                        <Switch
                            value={settings.enabled}
                            onValueChange={toggleNotifications}
                            disabled={updating}
                            trackColor={{ false: '#767577', true: '#81b0ff' }}
                            thumbColor={settings.enabled ? '#007AFF' : '#f4f3f4'}
                        />
                    </View>
                </View>
            )}

            {/* Actions */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Actions</Text>

                {settings.hasToken && settings.enabled && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.testButton]}
                        onPress={sendTestNotification}
                        disabled={testing}
                    >
                        {testing ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.actionButtonText}>Envoyer un test</Text>
                        )}
                    </TouchableOpacity>
                )}

                {settings.hasToken && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.removeButton]}
                        onPress={removeToken}
                    >
                        <Text style={styles.actionButtonText}>Supprimer le token</Text>
                    </TouchableOpacity>
                )}

                {!settings.hasToken && (
                    <View style={styles.infoBox}>
                        <Text style={styles.infoText}>
                            Pour recevoir des notifications push, redémarrez l'application.
                            Le token sera automatiquement enregistré.
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#F5F5F5',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        textAlign: 'center',
    },
    section: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 12,
        color: '#333',
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusLabel: {
        fontSize: 16,
        color: '#666',
    },
    statusValue: {
        fontSize: 16,
        fontWeight: '600',
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    settingLabel: {
        fontSize: 16,
        color: '#333',
    },
    actionButton: {
        padding: 12,
        borderRadius: 6,
        alignItems: 'center',
        marginBottom: 8,
    },
    testButton: {
        backgroundColor: '#007AFF',
    },
    removeButton: {
        backgroundColor: '#F44336',
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    infoBox: {
        backgroundColor: '#E3F2FD',
        padding: 12,
        borderRadius: 6,
        borderLeftWidth: 4,
        borderLeftColor: '#2196F3',
    },
    infoText: {
        fontSize: 14,
        color: '#1976D2',
        lineHeight: 20,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        textAlign: 'center',
        color: '#666',
    },
    errorText: {
        fontSize: 16,
        textAlign: 'center',
        color: '#F44336',
        marginBottom: 16,
    },
    retryButton: {
        backgroundColor: '#007AFF',
        padding: 12,
        borderRadius: 6,
        alignItems: 'center',
    },
    retryButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
});