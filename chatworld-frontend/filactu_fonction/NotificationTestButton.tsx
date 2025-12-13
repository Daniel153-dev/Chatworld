// components/NotificationTestButton.tsx

import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useNotifications } from './useNotifications';

interface Props {
    currentUserId: string | null;
}

export const NotificationTestButton: React.FC<Props> = ({ currentUserId }) => {
    const { sendTestPushNotification } = useNotifications(currentUserId);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>🧪 Test Notifications Push</Text>
            <TouchableOpacity
                style={styles.testButton}
                onPress={sendTestPushNotification}
            >
                <Text style={styles.buttonText}>📱 Envoyer un test</Text>
            </TouchableOpacity>
            <Text style={styles.info}>
                Appuyez pour envoyer une notification de test à votre appareil.
                {'\n'}Fonctionne sur émulateur et appareil physique.
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#F0F8FF',
        padding: 16,
        margin: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#007AFF',
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#007AFF',
    },
    testButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 6,
        marginBottom: 12,
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    info: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        lineHeight: 16,
    },
});