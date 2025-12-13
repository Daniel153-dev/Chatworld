// components/ReportVideoModal.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import apiClient from '../src/apiClient';
import EcranFilActuStyles from '../ecrans/EcranFilActu.styles';

interface ReportVideoModalProps {
  visible: boolean;
  videoId: string | null;
  onClose: () => void;
}

const ReportVideoModal = ({ visible, videoId, onClose }: ReportVideoModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitReport = useCallback(async (reason: string) => {
    console.log('🚨 ReportVideo - submitReport appelé avec:', { reason, videoId, visible });

    if (!videoId) {
      console.log('❌ ReportVideo - Pas de videoId');
      Alert.alert("Erreur", "Données de signalement manquantes.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Mapper les raisons en français vers les clés attendues par le backend
      const reasonMap: { [key: string]: string } = {
        "Contenu inapproprié": "contenu_inapproprie",
        "Harcèlement ou incitation à la haine": "harcelement",
        "Spam ou arnaque": "spam",
        "Violations des droits d'auteur": "violation_droits_auteur",
        "Contenu haineux": "contenu_haineux",
        "Autre": "autre"
      };

      const mappedReason = reasonMap[reason] || "autre";
      console.log('🚨 ReportVideo - Envoi du signalement:', { videoId, mappedReason });

      const response = await apiClient.reportVideo(videoId, mappedReason);
      console.log('🚨 ReportVideo - Réponse reçue:', response);

      if (response.error) {
        if (response.error.includes('déjà signalé')) {
          Alert.alert('Information', 'Vous avez déjà signalé cette vidéo.');
        } else {
          throw new Error(response.error);
        }
      } else {
        Alert.alert(
          'Signalement envoyé',
          'Merci pour votre signalement. Notre équipe va examiner cette vidéo.',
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
  }, [videoId, onClose]);

  console.log('🎬 ReportVideoModal render:', { visible, videoId });

  if (!visible) {
    return null;
  }

  return (
    <View style={EcranFilActuStyles.reportModalOverlay}>
      <View style={EcranFilActuStyles.reportModalContent}>
        <Text style={EcranFilActuStyles.reportModalTitle}>Signaler cette vidéo</Text>

        {isSubmitting ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#bb33ff" />
            <Text style={styles.loadingText}>Envoi du signalement...</Text>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Contenu inapproprié")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Contenu inapproprié</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Harcèlement ou incitation à la haine")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Harcèlement ou incitation à la haine</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Spam ou arnaque")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Spam ou arnaque</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Violations des droits d'auteur")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Violations des droits d'auteur</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Contenu haineux")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Contenu haineux</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={EcranFilActuStyles.reportOptionButton}
              onPress={() => submitReport("Autre")}
              disabled={isSubmitting}
            >
              <Text style={EcranFilActuStyles.reportOptionButtonText}>Autre</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[EcranFilActuStyles.reportOptionButton, styles.cancelButton]}
              onPress={onClose}
              disabled={isSubmitting}
            >
              <Text style={[EcranFilActuStyles.reportOptionButtonText, styles.cancelText]}>Annuler</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#fff',
    fontSize: 14,
  },
  cancelButton: {
    backgroundColor: '#4a4a4a',
    marginTop: 10,
  },
  cancelText: {
    color: '#ffffff',
  },
});

export default React.memo(ReportVideoModal);