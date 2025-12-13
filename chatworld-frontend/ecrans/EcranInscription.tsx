import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  FlatList,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';
import { inscription } from '../services/serviceAuth';
import { sendFirebaseSMS, UserRegistrationData } from '../services/firebaseSMS';
import { validatePhoneNumber } from '../services/serviceSMS';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CountryCode } from 'react-native-country-picker-modal';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { Ionicons } from '@expo/vector-icons';

// Liste complète de pays comme fallback
const ALL_COUNTRIES = [
  { name: 'Afghanistan', code: 'AF', callingCode: '93', flag: '🇦🇫' },
  { name: 'Afrique du Sud', code: 'ZA', callingCode: '27', flag: '🇿🇦' },
  { name: 'Algérie', code: 'DZ', callingCode: '213', flag: '🇩🇿' },
  { name: 'Allemagne', code: 'DE', callingCode: '49', flag: '🇩🇪' },
  { name: 'Arabie Saoudite', code: 'SA', callingCode: '966', flag: '🇸🇦' },
  { name: 'Argentine', code: 'AR', callingCode: '54', flag: '🇦🇷' },
  { name: 'Australie', code: 'AU', callingCode: '61', flag: '🇦🇺' },
  { name: 'Autriche', code: 'AT', callingCode: '43', flag: '🇦🇹' },
  { name: 'Belgique', code: 'BE', callingCode: '32', flag: '🇧🇪' },
  { name: 'Brésil', code: 'BR', callingCode: '55', flag: '🇧🇷' },
  { name: 'Cameroun', code: 'CM', callingCode: '237', flag: '🇨🇲' },
  { name: 'Canada', code: 'CA', callingCode: '1', flag: '🇨🇦' },
  { name: 'Chine', code: 'CN', callingCode: '86', flag: '🇨🇳' },
  { name: 'Côte d\'Ivoire', code: 'CI', callingCode: '225', flag: '🇨🇮' },
  { name: 'Égypte', code: 'EG', callingCode: '20', flag: '🇪🇬' },
  { name: 'Espagne', code: 'ES', callingCode: '34', flag: '🇪🇸' },
  { name: 'États-Unis', code: 'US', callingCode: '1', flag: '🇺🇸' },
  { name: 'France', code: 'FR', callingCode: '33', flag: '🇫🇷' },
  { name: 'Gabon', code: 'GA', callingCode: '241', flag: '🇬🇦' },
  { name: 'Ghana', code: 'GH', callingCode: '233', flag: '🇬🇭' },
  { name: 'Guinée', code: 'GN', callingCode: '224', flag: '🇬🇳' },
  { name: 'Inde', code: 'IN', callingCode: '91', flag: '🇮🇳' },
  { name: 'Italie', code: 'IT', callingCode: '39', flag: '🇮🇹' },
  { name: 'Japon', code: 'JP', callingCode: '81', flag: '🇯🇵' },
  { name: 'Mali', code: 'ML', callingCode: '223', flag: '🇲🇱' },
  { name: 'Maroc', code: 'MA', callingCode: '212', flag: '🇲🇦' },
  { name: 'Niger', code: 'NE', callingCode: '227', flag: '🇳🇪' },
  { name: 'Nigeria', code: 'NG', callingCode: '234', flag: '🇳🇬' },
  { name: 'Royaume-Uni', code: 'GB', callingCode: '44', flag: '🇬🇧' },
  { name: 'Sénégal', code: 'SN', callingCode: '221', flag: '🇸🇳' },
  { name: 'Suisse', code: 'CH', callingCode: '41', flag: '🇨🇭' },
  { name: 'Tchad', code: 'TD', callingCode: '235', flag: '🇹🇩' },
  { name: 'Togo', code: 'TG', callingCode: '228', flag: '🇹🇬' },
  { name: 'Tunisie', code: 'TN', callingCode: '216', flag: '🇹🇳' },
];

type Props = NativeStackScreenProps<TypeNavigation, 'Inscription'>;

const EcranInscription = ({ navigation }: Props) => {
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [chargement, setChargement] = useState(false);
  const [username, setUsername] = useState('');
  const [dateDeNaissance, setDateDeNaissance] = useState<Date | undefined>(undefined);
  const [showDate, setShowDate] = useState(false);
  const [sexe, setSexe] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [numeroDeTelephone, setNumeroDeTelephone] = useState('');
  const [countryCode, setCountryCode] = useState<CountryCode>('CM');
  const [paysConfirme, setPaysConfirme] = useState(false); // MODIFICATION
  const [showCustomCountryModal, setShowCustomCountryModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountryName, setSelectedCountryName] = useState('');

  useEffect(() => {
    const initializeCountry = () => {
      try {
        console.log('🌍 Nombre de pays disponibles:', ALL_COUNTRIES.length);

        const defaultCountry = ALL_COUNTRIES.find(c => c.code === countryCode);
        if (defaultCountry) {
          const callingCode = defaultCountry.callingCode || '';
          setNumeroDeTelephone(`+${callingCode}`);
          setSelectedCountryName(defaultCountry.name);
        }
      } catch (error) {
        console.error('❌ Erreur chargement pays:', error);
      }
    };
    initializeCountry();
  }, []);

  useEffect(() => {
    const updateCountryFromNumber = () => {
      if (numeroDeTelephone.startsWith('+') && numeroDeTelephone.length > 1) {
        try {
          const phoneNumber = parsePhoneNumberFromString(numeroDeTelephone);
          if (phoneNumber && phoneNumber.isValid()) {
            const newCountryCode = phoneNumber.country as CountryCode;
            if (newCountryCode && newCountryCode !== countryCode) {
              const newCountry = ALL_COUNTRIES.find(c => c.code === newCountryCode);
              if (newCountry) {
                setCountryCode(newCountryCode);
                setSelectedCountryName(newCountry.name);
                setPaysConfirme(false);
              }
            }
          }
        } catch (error) {
          // Gérer les erreurs de parsing si nécessaire
        }
      }
    };
    updateCountryFromNumber();
  }, [numeroDeTelephone]);

  const onChangeDate = (_event: any, selectedDate: Date | undefined) => {
    setShowDate(Platform.OS === 'ios');
    if (selectedDate) {
      setDateDeNaissance(selectedDate);
    }
  };

  const calculerAge = (dateNaissance: Date) => {
    const aujourdhui = new Date();
    let age = aujourdhui.getFullYear() - dateNaissance.getFullYear();
    const mois = aujourdhui.getMonth() - dateNaissance.getMonth();
    if (mois < 0 || (mois === 0 && aujourdhui.getDate() < dateNaissance.getDate())) {
      age--;
    }
    return age;
  };

  const handleConfirmerPays = () => {
    setPaysConfirme(true);
  };

  const handleModifierPays = () => {
    setPaysConfirme(false);
    setSelectedCountryName('');
  };

  const inscrire = async () => {
    setChargement(true);

    if (!email || !motDePasse || !nom || !prenom || !username || !dateDeNaissance || !sexe || !numeroDeTelephone) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
      setChargement(false);
      return;
    }

    // Validation du format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Erreur', 'Veuillez entrer une adresse email valide (ex: nom@exemple.com).');
      setChargement(false);
      return;
    }

    if (calculerAge(dateDeNaissance) < 15) {
      Alert.alert('Erreur', 'Vous devez avoir au moins 15 ans pour vous inscrire.');
      setChargement(false);
      return;
    }

    const numeroFinal = numeroDeTelephone.replace(/\s/g, '');
    const paysCode = countryCode;

    if (!numeroFinal || !paysCode) {
      Alert.alert('Erreur', 'Le numéro de téléphone ou le pays est manquant.');
      setChargement(false);
      return;
    }

    if (!paysConfirme) {
      Alert.alert('Confirmation requise', 'Veuillez confirmer votre pays de résidence avant de continuer.');
      setChargement(false);
      return;
    }

    try {
      const phoneNumber = parsePhoneNumberFromString(numeroFinal, paysCode as any);

      if (!phoneNumber || !phoneNumber.isValid() || !phoneNumber.isPossible()) {
        Alert.alert('Erreur', 'Le numéro de téléphone est invalide. Veuillez vérifier le format et le code du pays.');
        setChargement(false);
        return;
      }

      const formattedPhoneNumber = phoneNumber.format('E.164');

      // Validation finale du numéro
      if (!validatePhoneNumber(formattedPhoneNumber)) {
        Alert.alert('Erreur', 'Le format du numéro de téléphone est invalide.');
        setChargement(false);
        return;
      }

      // Préparer les données utilisateur
      const userData: UserRegistrationData = {
        email,
        password: motDePasse,
        nom,
        prenom,
        username,
        date_de_naissance: dateDeNaissance.toISOString().split('T')[0],
        sexe,
        pays: selectedCountryName || paysCode
      };

      // Envoyer le SMS de vérification via Firebase
      const smsResponse = await sendFirebaseSMS(formattedPhoneNumber, userData);

      if (!smsResponse.success) {
        const errorMessage = smsResponse.error || 'Erreur lors de l\'envoi du SMS';

        if (errorMessage.includes('already exists') || errorMessage.includes('déjà utilisé')) {
          Alert.alert("Erreur", "Un compte avec cet email ou nom d'utilisateur existe déjà.");
        } else if (errorMessage.includes('rate limit')) {
          Alert.alert("Erreur", "Trop de tentatives. Veuillez réessayer plus tard.");
        } else {
          Alert.alert("Erreur d'inscription", errorMessage);
        }
        setChargement(false);
        return;
      }

      // Redirection vers l'écran de vérification SMS
      Alert.alert(
        'SMS envoyé',
        'Un code de vérification a été envoyé à votre numéro de téléphone.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('EcranVerificationSMS', {
                phoneNumber: formattedPhoneNumber,
                email,
                password: motDePasse,
                nom,
                prenom,
                username,
                date_de_naissance: dateDeNaissance.toISOString().split('T')[0],
                sexe,
                pays: selectedCountryName || paysCode,
                verificationId: smsResponse.verificationId || ''
              });
            }
          }
        ]
      );

    } catch (error: any) {
      console.error('Erreur lors de l\'inscription:', error);
      Alert.alert('Erreur', 'Une erreur inattendue est survenue lors de l\'inscription.');
    } finally {
      setChargement(false);
    }
  };


  return (
    <LinearGradient
      colors={['#2c003e', '#3a0ca3', '#7209b7', '#560bad']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Image
              source={require('../assets/logochatworld.png')}
              style={styles.logo}
            />
          <Text style={styles.titre}>Créer un compte</Text>

          {/* Email */}
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color="#fff" style={styles.icon} />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              style={styles.textInput}
              keyboardType="email-address"
              placeholderTextColor="rgba(255,255,255,0.5)"
              autoCapitalize="none"
              editable={!chargement}
            />
          </View>

          {/* Mot de passe */}
          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color="#fff" style={styles.icon} />
            <TextInput
              placeholder="Mot de passe"
              value={motDePasse}
              onChangeText={setMotDePasse}
              style={styles.textInput}
              secureTextEntry={!showPassword}
              placeholderTextColor="rgba(255,255,255,0.5)"
              editable={!chargement}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Ionicons
                name={showPassword ? "eye-outline" : "eye-off-outline"}
                size={22}
                color="#fff"
              />
            </TouchableOpacity>
          </View>

          {/* Nom et Prénom sur la même ligne */}
          <View style={styles.rowContainer}>
            <View style={[styles.inputContainer, styles.halfInput]}>
              <Ionicons name="person-outline" size={20} color="#fff" style={styles.icon} />
              <TextInput
                placeholder="Nom"
                value={nom}
                onChangeText={setNom}
                style={styles.textInput}
                placeholderTextColor="rgba(255,255,255,0.5)"
                editable={!chargement}
              />
            </View>
            <View style={[styles.inputContainer, styles.halfInput]}>
              <Ionicons name="person-outline" size={20} color="#fff" style={styles.icon} />
              <TextInput
                placeholder="Prénom"
                value={prenom}
                onChangeText={setPrenom}
                style={styles.textInput}
                placeholderTextColor="rgba(255,255,255,0.5)"
                editable={!chargement}
              />
            </View>
          </View>

          {/* Nom d'utilisateur */}
          <View style={styles.inputContainer}>
            <Ionicons name="at-outline" size={20} color="#fff" style={styles.icon} />
            <TextInput
              placeholder="Nom d'utilisateur"
              value={username}
              onChangeText={setUsername}
              style={styles.textInput}
              placeholderTextColor="rgba(255,255,255,0.5)"
              autoCapitalize="none"
              editable={!chargement}
            />
          </View>

          {/* Date de naissance */}
          <Text style={styles.label}>Date de naissance</Text>
          <TouchableOpacity onPress={() => setShowDate(true)} style={styles.inputContainer}>
            <Ionicons name="calendar-outline" size={20} color="#fff" style={styles.icon} />
            <Text style={[styles.textInput, { paddingVertical: 15 }]}>
              {dateDeNaissance ? dateDeNaissance.toLocaleDateString() : 'Sélectionner une date'}
            </Text>
          </TouchableOpacity>
          {showDate && (
            <DateTimePicker
              testID="datePicker"
              value={dateDeNaissance || new Date()}
              mode="date"
              display="default"
              onChange={onChangeDate}
              maximumDate={new Date()}
            />
          )}

          <Text style={styles.label}>Sexe</Text>
          <View style={styles.sexeContainer}>
            <TouchableOpacity
              style={[styles.sexeBouton, sexe === 'Homme' && styles.sexeBoutonSelected]}
              onPress={() => setSexe('Homme')}
              disabled={chargement}
            >
              <Text style={styles.sexeBoutonTexte}>Homme</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sexeBouton, sexe === 'Femme' && styles.sexeBoutonSelected]}
              onPress={() => setSexe('Femme')}
              disabled={chargement}
            >
              <Text style={styles.sexeBoutonTexte}>Femme</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Numéro de téléphone</Text>
          <View style={styles.phoneInputContainer}>
            <TouchableOpacity
              style={styles.customCountryButton}
              onPress={() => setShowCustomCountryModal(true)}
            >
              <Text style={styles.customCountryButtonText}>Sélectionner pays</Text>
            </TouchableOpacity>
            <TextInput
              placeholder="Numéro"
              value={numeroDeTelephone}
              onChangeText={setNumeroDeTelephone}
              style={styles.phoneTextInput}
              keyboardType="phone-pad"
              placeholderTextColor="#ccc"
              editable={!chargement}
            />
          </View>

          {/* Section de confirmation de pays */}
          {selectedCountryName && !paysConfirme && (
            <View style={styles.confirmationPaysContainer}>
              <Text style={styles.confirmationPaysText}>
                Votre pays est-il le **{selectedCountryName}** ?
              </Text>
              <View style={styles.confirmationButtonContainer}>
                <TouchableOpacity
                  style={[styles.confirmationBouton, styles.confirmerBouton]}
                  onPress={handleConfirmerPays}
                >
                  <Text style={styles.boutonTexte}>Confirmer</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmationBouton, styles.modifierBouton]}
                  onPress={handleModifierPays}
                >
                  <Text style={styles.boutonTexte}>Modifier</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.boutonInscription, !paysConfirme && styles.boutonDesactive]}
            onPress={inscrire}
            disabled={chargement || !paysConfirme}
          >
            {chargement ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.boutonTexte}>S'inscrire</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Connexion')} disabled={chargement}>
            <Text style={styles.lienRetour}>Déjà un compte ? Connecte-toi</Text>
          </TouchableOpacity>
          </ScrollView>
        </TouchableWithoutFeedback>

        {/* Modal personnalisée pour sélectionner un pays */}
        <Modal
          visible={showCustomCountryModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowCustomCountryModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Sélectionner un pays</Text>

              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher un pays..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />

              <FlatList
                data={ALL_COUNTRIES.filter(country =>
                  country.name.toLowerCase().includes(searchQuery.toLowerCase())
                )}
                keyExtractor={(item) => item.code}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.countryItem}
                    onPress={() => {
                      console.log('🌍 Pays sélectionné via modal:', item);
                      setCountryCode(item.code as CountryCode);
                      setNumeroDeTelephone(`+${item.callingCode}`);
                      setSelectedCountryName(item.name);
                      setPaysConfirme(false); // Reset la confirmation
                      setShowCustomCountryModal(false);
                      setSearchQuery('');
                    }}
                  >
                    <Text style={styles.countryFlag}>{item.flag}</Text>
                    <Text style={styles.countryName}>{item.name}</Text>
                    <Text style={styles.countryCode}>+{item.callingCode}</Text>
                  </TouchableOpacity>
                )}
                style={styles.countryList}
              />

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => {
                  setShowCustomCountryModal(false);
                  setSearchQuery('');
                }}
              >
                <Text style={styles.closeButtonText}>Fermer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

export default EcranInscription;

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 180,
    alignSelf: 'center',
    marginBottom: 10,
    resizeMode: 'contain',
  },
  titre: {
    fontSize: 24,
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#fff',
  },
  inputContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    marginBottom: 15,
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
  textInput: {
    flex: 1,
    color: '#fff',
    padding: 15,
    fontSize: 16,
  },
  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  halfInput: {
    width: '48%',
  },
  input: {
    width: '100%',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 15,
    marginBottom: 15,
    borderRadius: 12,
    color: '#fff',
    fontSize: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  boutonInscription: {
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
  lienRetour: {
    marginTop: 20,
    textAlign: 'center',
    color: '#fff',
    textDecorationLine: 'underline',
  },
  label: {
    color: '#fff',
    alignSelf: 'flex-start',
    marginLeft: 10,
    marginTop: 10,
    marginBottom: 5,
  },
  sexeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  sexeBouton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  sexeBoutonSelected: {
    backgroundColor: '#3a0ca3',
  },
  sexeBoutonTexte: {
    color: '#fff',
    fontWeight: 'bold',
  },
  paysText: {

    color: '#fff',
    marginTop: 10,
    fontWeight: 'bold',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 8,
  },
  countryPickerButton: {
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneTextInput: {
    flex: 1,
    padding: 12,
    color: '#fff',
  },
  // MODIFICATION : Nouveaux styles pour les boutons de confirmation
  confirmationPaysContainer: {
    alignItems: 'center',
    marginBottom: 15,
    width: '100%',
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 10,
  },
  confirmationPaysText: {
    color: '#fff',
    marginBottom: 10,
    fontSize: 16,
    textAlign: 'center',
  },
  confirmationButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  confirmationBouton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  confirmerBouton: {
    backgroundColor: '#3a0ca3',
  },
  modifierBouton: {
    backgroundColor: 'transparent',
    borderColor: '#fff',
    borderWidth: 1,
  },
  boutonDesactive: {
    backgroundColor: '#555',
  },
  disabledInput: {
    color: '#aaa',
  },
  customCountryButton: {
    backgroundColor: '#ff6b35',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    marginLeft: 10,
  },
  customCountryButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  countryList: {
    maxHeight: 400,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  countryFlag: {
    fontSize: 24,
    marginRight: 10,
  },
  countryName: {
    flex: 1,
    fontSize: 16,
  },
  countryCode: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'bold',
  },
  closeButton: {
    backgroundColor: '#007bff',
    padding: 12,
    borderRadius: 5,
    marginTop: 15,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});