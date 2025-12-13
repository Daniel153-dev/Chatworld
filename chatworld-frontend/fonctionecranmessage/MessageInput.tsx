import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // Assurez-vous que c'est installé
import { TYPING_INDICATOR_TIMEOUT } from './appConstants'; // Importez la constante

interface MessageInputProps {
    onSendMessage: (text: string) => void;
    onTypingStarted: () => void; // Callback pour indiquer que l'utilisateur commence à taper
    onTypingStopped: () => void; // Callback pour indiquer que l'utilisateur a arrêté de taper
    isSending: boolean; // Pour désactiver l'entrée pendant l'envoi
    // Ajoutez d'autres props si votre InputContainer gérait plus de choses (ex: images, vidéos)
}

const MessageInput: React.FC<MessageInputProps> = ({
    onSendMessage,
    onTypingStarted,
    onTypingStopped,
    isSending,
}) => {
    const [messageText, setMessageText] = useState('');
    const typingTimer = useRef<NodeJS.Timeout | null>(null);

    const handleTextChange = useCallback((text: string) => {
        setMessageText(text);

        // Si le champ n'était pas vide et le devient, arrêter de taper
        if (text.length === 0 && messageText.length > 0) {
            onTypingStopped();
            if (typingTimer.current) {
                clearTimeout(typingTimer.current);
                typingTimer.current = null;
            }
            return;
        }

        // Si le texte n'est pas vide et qu'il n'y a pas de timer actif, on commence à taper
        if (text.length > 0 && !typingTimer.current) {
            onTypingStarted();
        }

        // Réinitialiser le timer à chaque frappe
        if (typingTimer.current) {
            clearTimeout(typingTimer.current);
        }
        typingTimer.current = setTimeout(() => {
            onTypingStopped();
            typingTimer.current = null;
        }, TYPING_INDICATOR_TIMEOUT); // Utilise la constante pour le délai
    }, [messageText, onTypingStarted, onTypingStopped]);


    const handleSendPress = () => {
        if (messageText.trim().length > 0 && !isSending) {
            onSendMessage(messageText.trim());
            setMessageText(''); // Efface le champ après l'envoi
            onTypingStopped(); // S'assurer que le statut de frappe est arrêté après l'envoi
            if (typingTimer.current) {
                clearTimeout(typingTimer.current);
                typingTimer.current = null;
            }
        }
    };

    // Nettoyer le timer lorsque le composant est démonté
    useEffect(() => {
        return () => {
            if (typingTimer.current) {
                clearTimeout(typingTimer.current);
            }
        };
    }, []);

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0} // Ajustez cette valeur si nécessaire
            style={styles.container}
        >
            <View style={styles.inputWrapper}>
                <TextInput
                    style={styles.textInput}
                    placeholder="Tapez votre message..."
                    placeholderTextColor="#999"
                    value={messageText}
                    onChangeText={handleTextChange}
                    multiline
                    scrollEnabled={true}
                    editable={!isSending}
                />
                <TouchableOpacity
                    style={styles.sendButton}
                    onPress={handleSendPress}
                    disabled={messageText.trim().length === 0 || isSending}
                >
                    {isSending ? (
                        <Ionicons name="hourglass-outline" size={24} color="#ccc" />
                    ) : (
                        <Ionicons name="send" size={24} color={messageText.trim().length > 0 ? '#8A2BE2' : '#ccc'} />
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: '#f8f8f8',
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: '#fff',
        borderRadius: 25,
        borderWidth: 1,
        borderColor: '#ddd',
        overflow: 'hidden', // Pour que le borderRadius s'applique bien
        minHeight: 45, // Hauteur minimale du champ de saisie
    },
    textInput: {
        flex: 1,
        paddingHorizontal: 15,
        paddingTop: Platform.OS === 'ios' ? 12 : 8, // Ajustement pour iOS pour le multiline
        paddingBottom: Platform.OS === 'ios' ? 12 : 8, // Ajustement pour iOS pour le multiline
        fontSize: 16,
        maxHeight: 120, // Hauteur maximale avant de devenir scrollable
    },
    sendButton: {
        padding: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default MessageInput;