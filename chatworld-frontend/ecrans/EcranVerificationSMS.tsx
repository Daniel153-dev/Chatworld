import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, Dimensions, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { LinearGradient } from 'expo-linear-gradient';
import { verifyFirebaseSMSCode, sendFirebaseSMS } from '../services/firebaseSMS';
import { validateSMSCode } from '../services/serviceSMS';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';

type Props = NativeStackScreenProps<TypeNavigation, 'EcranVerificationSMS'>;

const EcranVerificationSMS = ({ route, navigation }: Props) => {
  const { phoneNumber, email, password, nom, prenom, username, date_de_naissance, sexe, pays, verificationId } = route.params;
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const { signIn } = useAuth();

  const handleVerification = async () => {
    setLoading(true);

    // Validation du code
    if (!validateSMSCode(code)) {
      Alert.alert('Erreur', 'Veuillez entrer un code de 6 chiffres valide.');
      setLoading(false);
      return;
    }

    try {
      // SIMULATION EN DÉVELOPPEMENT avec vraie API
      const useSimulation = true;

      if (useSimulation) {
        // Simulation des délais réseau
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Codes de test pour la simulation
        if (code === '123456') {
          // Inscription réelle via l'API backend
          try {
            const registrationData = {
              email,
              mot_de_passe: password,
              nom,
              prenom,
              username,
              numero_de_telephone: phoneNumber,
              pays,
              sexe: sexe?.toLowerCase() || 'homme',
              date_de_naissance
            };

            console.log('Tentative d\'inscription avec l\'API:', registrationData);

            const response = await apiClient.register(
              email,
              password,
              username,
              nom,
              prenom,
              phoneNumber,
              pays,
              sexe,
              date_de_naissance
            );

            console.log('Réponse de l\'API:', response);

            if (response.error) {
              Alert.alert('Erreur d\'inscription', response.error);
              setLoading(false);
              return;
            }

            if (response.data?.data?.user && response.data?.data?.token) {
              // Stocker le token dans l'ApiClient
              apiClient.setAuthToken(response.data.data.token);

              // Sauvegarder la session dans AsyncStorage via signIn
              await signIn(response.data.data.user, response.data.data.token);

              Alert.alert(
                'Inscription réussie !',
                'Votre compte a été créé avec succès et enregistré dans la base de données. Bienvenue sur Chatworld !',
                [
                  {
                    text: 'Continuer',
                    onPress: () => {
                      // La navigation sera gérée automatiquement par le changement d'état d'auth dans App.tsx
                    }
                  }
                ]
              );
            } else {
              Alert.alert('Erreur', 'Réponse inattendue du serveur lors de l\'inscription.');
            }
          } catch (error: any) {
            console.error('Erreur lors de l\'inscription:', error);
            Alert.alert('Erreur réseau', 'Impossible de se connecter au serveur. Vérifiez que le backend est démarré.');
          }
          setLoading(false);
          return;
        } else if (code === '111111') {
          // Simulation d'un code expiré
          Alert.alert('Code expiré (SIMULATION)', 'Le code de vérification a expiré. Veuillez demander un nouveau code.');
          setLoading(false);
          return;
        } else if (code === '000000') {
          // Simulation d'une erreur réseau
          Alert.alert('Erreur réseau (SIMULATION)', 'Impossible de vérifier le code. Vérifiez votre connexion.');
          setLoading(false);
          return;
        } else {
          // Simulation d'un code invalide
          Alert.alert('Code invalide (SIMULATION)', 'Le code de vérification est incorrect. Veuillez réessayer.');
          setLoading(false);
          return;
        }
      }

      // CODE ORIGINAL POUR PRODUCTION (commenté temporairement)
      /*
      // Vérifier le code SMS via Firebase et finaliser l'inscription
      const response = await verifyFirebaseSMSCode(verificationId, code, phoneNumber);

      if (!response.success) {
        const errorMessage = response.error || 'Erreur lors de la vérification du code.';

        if (errorMessage.includes('expired') || errorMessage.includes('expiré')) {
          Alert.alert('Code expiré', 'Le code de vérification a expiré. Veuillez demander un nouveau code.');
        } else if (errorMessage.includes('invalid') || errorMessage.includes('invalide')) {
          Alert.alert('Code invalide', 'Le code de vérification est incorrect. Veuillez réessayer.');
        } else {
          Alert.alert('Erreur', errorMessage);
        }

        setLoading(false);
        return;
      }

      // Inscription réussie
      if (response.user && response.access_token) {
        await signIn(response.user, response.access_token);
        Alert.alert(
          'Inscription réussie !',
          'Votre compte a été créé avec succès. Bienvenue sur Chatworld !',
          [
            {
              text: 'Continuer',
              onPress: () => {
                // La navigation sera gérée automatiquement par le changement d'état d'auth dans App.tsx
              }
            }
          ]
        );
      } else {
        Alert.alert('Erreur', 'Une erreur est survenue lors de la finalisation de votre inscription.');
      }
      */

    } catch (error: any) {
      console.error('Erreur de vérification:', error);
      Alert.alert('Erreur', 'Une erreur inattendue est survenue lors de la vérification.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResendLoading(true);

    try {
      // Recréer les données utilisateur pour le renvoi
      const userData = {
        email,
        password,
        nom,
        prenom,
        username,
        date_de_naissance,
        sexe,
        pays
      };

      const response = await sendFirebaseSMS(phoneNumber, userData);

      if (response.success) {
        Alert.alert('Code renvoyé', 'Un nouveau code de vérification a été envoyé à votre numéro.');

        // Mettre à jour le verificationId si nécessaire
        if (response.verificationId) {
          // Optionnel: Vous pourriez vouloir mettre à jour les params de navigation
          // navigation.setParams({ verificationId: response.verificationId });
        }
      } else {
        Alert.alert('Erreur', response.error || 'Impossible de renvoyer le code.');
      }

    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors du renvoi du code.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={['#2c003e', '#3a0ca3', '#7209b7', '#560bad']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Vérification SMS</Text>
          <Text style={styles.subtitle}>
            Entrez le code de 6 chiffres envoyé au numéro :
          </Text>
          <Text style={styles.phoneNumber}>{phoneNumber}</Text>

          {/* Note de développement - À supprimer en production */}
          <View style={styles.devNote}>
            <Text style={styles.devTitle}>🧪 MODE SIMULATION</Text>
            <Text style={styles.devText}>Codes de test :</Text>
            <Text style={styles.devText}>• 123456 : Succès</Text>
            <Text style={styles.devText}>• 111111 : Code expiré</Text>
            <Text style={styles.devText}>• 000000 : Erreur réseau</Text>
            <Text style={styles.devText}>• Autre : Code invalide</Text>
          </View>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.codeInput}
            value={code}
            onChangeText={setCode}
            placeholder="000000"
            placeholderTextColor="#999"
            keyboardType="numeric"
            maxLength={6}
            textAlign="center"
            autoFocus
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleVerification}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Vérifier</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resendButton}
            onPress={handleResendCode}
            disabled={resendLoading}
          >
            {resendLoading ? (
              <ActivityIndicator color="#7209b7" size="small" />
            ) : (
              <Text style={styles.resendText}>Renvoyer le code</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backText}>Retour à l'inscription</Text>
          </TouchableOpacity>
        </View>
        </View>
      </TouchableWithoutFeedback>
    </LinearGradient>
  );
};

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: screenWidth * 0.05,
  },
  header: {
    alignItems: 'center',
    marginBottom: screenHeight * 0.05,
  },
  title: {
    fontSize: screenWidth * 0.06,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: screenWidth * 0.04,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  phoneNumber: {
    fontSize: screenWidth * 0.045,
    fontWeight: 'bold',
    color: '#87CEEB',
  },
  devNote: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: screenWidth * 0.04,
    marginTop: screenHeight * 0.025,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    maxWidth: screenWidth * 0.9,
  },
  devTitle: {
    fontSize: screenWidth * 0.035,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 8,
  },
  devText: {
    fontSize: screenWidth * 0.03,
    color: '#FFF',
    opacity: 0.9,
    lineHeight: screenWidth * 0.04,
  },
  form: {
    alignItems: 'center',
  },
  codeInput: {
    width: screenWidth * 0.5,
    height: screenHeight * 0.08,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
    fontSize: screenWidth * 0.06,
    fontWeight: 'bold',
    marginBottom: screenHeight * 0.04,
    letterSpacing: screenWidth * 0.025,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#7209b7',
    paddingVertical: screenHeight * 0.02,
    paddingHorizontal: screenWidth * 0.2,
    borderRadius: 25,
    marginBottom: screenHeight * 0.025,
    minWidth: screenWidth * 0.4,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontSize: screenWidth * 0.045,
    fontWeight: 'bold',
  },
  resendButton: {
    paddingVertical: screenHeight * 0.015,
    marginBottom: screenHeight * 0.025,
  },
  resendText: {
    color: '#87CEEB',
    fontSize: screenWidth * 0.04,
    textDecorationLine: 'underline',
  },
  backButton: {
    paddingVertical: screenHeight * 0.015,
  },
  backText: {
    color: '#fff',
    fontSize: screenWidth * 0.035,
    opacity: 0.8,
  },
});

export default EcranVerificationSMS;