import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../fonctionecranmessage/useAuthSession';
import apiClient from '../src/apiClient';
import { Ionicons } from '@expo/vector-icons';

// Importation du service d'authentification
import { connexion } from '../services/serviceAuth';

type Props = NativeStackScreenProps<TypeNavigation, 'Connexion'>;

const EcranConnexion = ({ navigation }: Props) => {
  const [username, setUsername] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [chargement, setChargement] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { signIn } = useAuth();

  const seConnecter = async () => {
    setChargement(true);
    try {
      // Utiliser le service d'authentification
      const response = await connexion(username, motDePasse);

      if (response.error) {
        Alert.alert("Erreur de connexion", response.error.message || "Nom d'utilisateur ou mot de passe incorrect.");
        setChargement(false);
        return;
      }

      if (response.access_token && response.user) {
        // Configurer le token dans l'API client (le service connexion l'a déjà fait normalement)
        await apiClient.setAuthToken(response.access_token);

        // Sauvegarder la session dans AsyncStorage via signIn
        await signIn(response.user, response.access_token);

        Alert.alert('Succès', 'Connexion réussie !');
        // La navigation sera gérée automatiquement par le changement d'état dans App.tsx
      } else {
        Alert.alert('Erreur', "La session n'a pas pu être établie.");
      }
    } catch (error: any) {
      console.error('Erreur de connexion:', error);
      Alert.alert('Erreur', 'Une erreur inattendue est survenue lors de la connexion.');
    } finally {
      setChargement(false);
    }
  };


  return (
    <LinearGradient
      colors={['#2c003e', '#3a0ca3', '#7209b7', '#560bad']}
      style={styles.gradient}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.inner}>
            <Image source={require('../assets/logochatworld.png')} style={styles.logo} />
            <Text style={styles.titre}>Chatworld</Text>

            <Text style={styles.label}>Nom d'utilisateur :</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#fff" style={styles.icon} />
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                keyboardType="default"
                autoCapitalize="none"
                editable={!chargement}
                placeholder="Entrez votre nom d'utilisateur"
                placeholderTextColor="rgba(255,255,255,0.5)"
              />
            </View>

            <Text style={styles.label}>Mot de passe :</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#fff" style={styles.icon} />
              <TextInput
                style={styles.input}
                value={motDePasse}
                onChangeText={setMotDePasse}
                secureTextEntry={!showPassword}
                editable={!chargement}
                placeholder="Entrez votre mot de passe"
                placeholderTextColor="rgba(255,255,255,0.5)"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={22}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.boutonConnexion}
              onPress={seConnecter}
              disabled={chargement}
            >
              {chargement ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.boutonTexte}>Se connecter</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Inscription')} disabled={chargement}>
              <Text style={styles.lien}>Pas encore de compte ? Inscrivez-vous</Text>
            </TouchableOpacity>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

export default EcranConnexion;

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logo: {
    width: 180,
    height: 180,
    alignSelf: 'center',
    marginBottom: 10,
    resizeMode: 'contain',
  },
  titre: {
    fontSize: 30,
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  label: {
    color: 'white',
    marginTop: 10,
    fontWeight: 'bold',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    marginTop: 8,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  icon: {
    marginRight: 10,
  },
  eyeIcon: {
    padding: 5,
  },
  input: {
    flex: 1,
    color: 'white',
    padding: 15,
    fontSize: 16,
  },
  boutonConnexion: {
    marginTop: 20,
    width: '100%',
    backgroundColor: '#3a0ca3',
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  boutonTexte: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  lien: {
    marginTop: 20,
    textAlign: 'center',
    color: '#fff',
    textDecorationLine: 'underline',
  },
});