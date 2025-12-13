import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../ecrans/EcranFilActu.styles';
import apiClient from '../src/apiClient'; // Import your Express API client

interface ReportPhotoModalProps {
    visible: boolean;
    photoId: string | null;
    onClose: () => void;
}

const ReportPhotoModal: React.FC<ReportPhotoModalProps> = ({
    visible,
    photoId,
    onClose,
}) => {
    const [selectedReason, setSelectedReason] = useState<string | null>(null);
    const [customDescription, setCustomDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const reportReasons = [
        { key: 'contenu_inapproprie', label: 'Contenu inapproprié' },
        { key: 'spam', label: 'Spam' },
        { key: 'harcelement', label: 'Harcèlement' },
        { key: 'fausses_informations', label: 'Fausses informations' },
        { key: 'violation_droits_auteur', label: 'Violation de droits d\'auteur' },
        { key: 'contenu_haineux', label: 'Contenu haineux' },
        { key: 'autre', label: 'Autre' },
    ];

    const handleSubmitReport = async () => {
        if (!selectedReason || !photoId) {
            Alert.alert('Erreur', 'Veuillez sélectionner une raison de signalement.');
            return;
        }

        if (selectedReason === 'autre' && !customDescription.trim()) {
            Alert.alert('Erreur', 'Veuillez décrire la raison du signalement.');
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await apiClient.reportPhoto(
                photoId,
                selectedReason,
                selectedReason === 'autre' ? customDescription : undefined
            );

            if (response.error) {
                // Vérifier si c'est une erreur de duplication (409)
                if (response.error.includes('déjà signalé')) {
                    Alert.alert('Information', 'Vous avez déjà signalé cette photo.');
                } else {
                    throw new Error(response.error);
                }
            } else {
                Alert.alert(
                    'Signalement envoyé',
                    'Merci pour votre signalement. Notre équipe va examiner cette photo.',
                    [{ text: 'OK', onPress: onClose }]
                );
            }
        } catch (error: any) {
            console.error('Erreur lors du signalement:', error.message);
            Alert.alert(
                'Erreur',
                'Une erreur est survenue lors de l\'envoi du signalement. Veuillez réessayer.'
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setSelectedReason(null);
        setCustomDescription('');
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView 
                style={{ flex: 1 }} 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <View style={{
                    flex: 1,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    justifyContent: 'center',
                    alignItems: 'center',
                    padding: 20,
                }}>
                    <View style={{
                        backgroundColor: Colors.secondaryBackground,
                        borderRadius: 15,
                        padding: 20,
                        width: '100%',
                        maxWidth: 400,
                        borderWidth: 1,
                        borderColor: Colors.border,
                    }}>
                        <View style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 20,
                        }}>
                            <Text style={{
                                fontSize: 20,
                                fontWeight: 'bold',
                                color: Colors.primaryText,
                            }}>
                                Signaler cette photo
                            </Text>
                            <TouchableOpacity onPress={handleClose}>
                                <Ionicons name="close" size={24} color={Colors.primaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 400 }}>
                            <Text style={{
                                fontSize: 16,
                                color: Colors.secondaryText,
                                marginBottom: 15,
                            }}>
                                Pourquoi signalez-vous cette photo ?
                            </Text>

                            {reportReasons.map((reason) => (
                                <TouchableOpacity
                                    key={reason.key}
                                    style={{
                                        backgroundColor: selectedReason === reason.key 
                                            ? Colors.tertiaryBackground 
                                            : 'transparent',
                                        padding: 15,
                                        borderRadius: 10,
                                        marginBottom: 10,
                                        borderWidth: 1,
                                        borderColor: selectedReason === reason.key 
                                            ? Colors.accent 
                                            : Colors.border,
                                    }}
                                    onPress={() => setSelectedReason(reason.key)}
                                >
                                    <Text style={{
                                        color: Colors.primaryText,
                                        fontSize: 16,
                                    }}>
                                        {reason.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}

                            {selectedReason === 'autre' && (
                                <View style={{ marginTop: 15 }}>
                                    <Text style={{
                                        color: Colors.primaryText,
                                        fontSize: 16,
                                        marginBottom: 10,
                                    }}>
                                        Décrivez le problème :
                                    </Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: Colors.tertiaryBackground,
                                            color: Colors.primaryText,
                                            padding: 15,
                                            borderRadius: 10,
                                            borderWidth: 1,
                                            borderColor: Colors.border,
                                            textAlignVertical: 'top',
                                            minHeight: 100,
                                        }}
                                        placeholder="Expliquez pourquoi vous signalez cette photo..."
                                        placeholderTextColor={Colors.secondaryText}
                                        value={customDescription}
                                        onChangeText={setCustomDescription}
                                        multiline
                                        maxLength={500}
                                    />
                                    <Text style={{
                                        color: Colors.secondaryText,
                                        fontSize: 12,
                                        textAlign: 'right',
                                        marginTop: 5,
                                    }}>
                                        {customDescription.length}/500
                                    </Text>
                                </View>
                            )}
                        </ScrollView>

                        <View style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            marginTop: 20,
                        }}>
                            <TouchableOpacity
                                style={{
                                    flex: 1,
                                    backgroundColor: Colors.tertiaryBackground,
                                    padding: 15,
                                    borderRadius: 10,
                                    marginRight: 10,
                                    borderWidth: 1,
                                    borderColor: Colors.border,
                                }}
                                onPress={handleClose}
                                disabled={isSubmitting}
                            >
                                <Text style={{
                                    color: Colors.primaryText,
                                    textAlign: 'center',
                                    fontSize: 16,
                                    fontWeight: 'bold',
                                }}>
                                    Annuler
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={{
                                    flex: 1,
                                    backgroundColor: Colors.danger,
                                    padding: 15,
                                    borderRadius: 10,
                                    marginLeft: 10,
                                    opacity: (!selectedReason || isSubmitting) ? 0.5 : 1,
                                }}
                                onPress={handleSubmitReport}
                                disabled={!selectedReason || isSubmitting}
                            >
                                {isSubmitting ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={{
                                        color: '#fff',
                                        textAlign: 'center',
                                        fontSize: 16,
                                        fontWeight: 'bold',
                                    }}>
                                        Signaler
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default ReportPhotoModal;