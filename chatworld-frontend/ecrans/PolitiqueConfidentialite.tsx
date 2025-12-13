import React from 'react';
import { Text, StyleSheet, ScrollView, View, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TypeNavigation } from '../App';

// Définition des constantes de couleur
const COLORS = {
  background: '#f0f2f5',
  textPrimary: '#333',
  textSecondary: '#555',
  textParagraph: '#666',
  accent: '#0095F6',
};

const EcranPolitiqueConfidentialite = ({ navigation }: NativeStackScreenProps<TypeNavigation, any>) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header avec bouton retour */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Politique de Confidentialité</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Politique de Confidentialité de ChatWorld</Text>
        <Text style={styles.date}>Dernière mise à jour : 25/07/2025</Text>

        <Text style={styles.paragraph}>
          Cette politique de confidentialité décrit comment ChatWorld, un réseau social de partage de vidéos, messages et statistiques (ci-après « l'Application », « nous », « notre » ou « nos »), collecte, utilise et protège vos informations personnelles lorsque vous utilisez notre service. Nous nous engageons à protéger votre vie privée et à garantir la sécurité de vos données.
        </Text>

        <Text style={styles.subTitle}>1. Informations que nous collectons</Text>
        <Text style={styles.paragraph}>
          Nous collectons différents types d'informations pour fournir et améliorer nos services.
        </Text>

        <Text style={styles.subSubTitle}>Informations que vous nous fournissez directement :</Text>
        <Text style={styles.listItem}>• Données de profil : lorsque vous vous inscrivez, vous nous fournissez des informations comme votre nom d'utilisateur, votre adresse e-mail, votre mot de passe et votre date de naissance.</Text>
        <Text style={styles.listItem}>• Contenu utilisateur : nous collectons le contenu que vous créez et partagez sur l'Application, y compris vos photos, vidéos, commentaires, messages et descriptions de profil.</Text>

        <Text style={styles.subSubTitle}>Informations collectées automatiquement :</Text>
        <Text style={styles.listItem}>• Informations de l'appareil : nous collectons des données sur l'appareil que vous utilisez, comme le modèle, le système d'exploitation, l'identifiant unique de l'appareil et les paramètres de l'appareil.</Text>
        <Text style={styles.listItem}>• Données d'utilisation : nous enregistrons vos interactions avec l'Application, comme le contenu que vous visionnez, les fonctionnalités que vous utilisez et les personnes avec lesquelles vous interagissez.</Text>

        <Text style={styles.subTitle}>2. Comment nous utilisons vos informations</Text>
        <Text style={styles.paragraph}>
          Nous utilisons les informations collectées pour les finalités suivantes :
        </Text>
        <Text style={styles.listItem}>• Fournir et maintenir nos services : pour vous permettre de vous connecter, de créer du contenu, d'interagir avec d'autres utilisateurs et d'accéder aux fonctionnalités de l'Application.</Text>
        <Text style={styles.listItem}>• Personnaliser votre expérience : pour vous proposer du contenu, des publicités et des suggestions d'amis qui pourraient vous intéresser.</Text>
        <Text style={styles.listItem}>• Améliorer notre service : pour analyser les tendances d'utilisation, résoudre les problèmes techniques et développer de nouvelles fonctionnalités.</Text>
        <Text style={styles.listItem}>• Assurer la sécurité : pour détecter et prévenir les activités frauduleuses, les spams et les abus sur l'Application.</Text>
        <Text style={styles.listItem}>• Communiquer avec vous : pour vous envoyer des notifications importantes, des mises à jour sur l'Application et des communications marketing que vous pouvez choisir de ne pas recevoir.</Text>

        <Text style={styles.subTitle}>3. Partage et divulgation des informations</Text>
        <Text style={styles.paragraph}>
          Nous ne vendons pas vos informations personnelles. Cependant, nous pouvons les partager dans les cas suivants :
        </Text>
        <Text style={styles.listItem}>• Avec votre consentement : lorsque vous choisissez de partager publiquement du contenu, ces informations sont visibles par tous les utilisateurs de l'Application.</Text>
        <Text style={styles.listItem}>• Prestataires de services tiers : nous faisons appel à des entreprises tierces pour nous aider à fournir nos services (ex : hébergement de données, analyses, traitement des paiements). Ces prestataires sont tenus de protéger vos informations et de ne les utiliser que pour les services que nous leur demandons.</Text>
        <Text style={styles.listItem}>• Pour des raisons légales : nous pouvons divulguer vos informations si la loi l'exige ou si nous pensons de bonne foi que cela est nécessaire pour répondre à une procédure judiciaire.</Text>

        <Text style={styles.subTitle}>4. Vos droits et vos choix</Text>
        <Text style={styles.paragraph}>
          Vous avez le droit de contrôler vos informations personnelles :
        </Text>
        <Text style={styles.listItem}>• Accès et rectification : vous pouvez accéder et mettre à jour les informations de votre profil à tout moment.</Text>
        <Text style={styles.listItem}>• Suppression des données : vous pouvez demander la suppression de votre compte et de vos données en nous contactant.</Text>
        <Text style={styles.listItem}>• Contrôle de la vie privée : vous pouvez utiliser les paramètres de confidentialité de l'Application pour gérer qui peut voir votre contenu et interagir avec vous.</Text>

        <Text style={styles.subTitle}>5. Sécurité des données</Text>
        <Text style={styles.paragraph}>
          Nous mettons en place des mesures de sécurité techniques et organisationnelles pour protéger vos informations contre l'accès non autorisé, la modification ou la destruction.
        </Text>

        <Text style={styles.subTitle}>6. Modifications de cette politique</Text>
        <Text style={styles.paragraph}>
          Nous pouvons mettre à jour notre politique de confidentialité de temps à autre. Nous vous informerons de tout changement en publiant la nouvelle politique sur cette page.
        </Text>

        <Text style={styles.subTitle}>7. Nous contacter</Text>
        <Text style={styles.paragraph}>
          Si vous avez des questions concernant cette politique de confidentialité, n'hésitez pas à nous contacter à [votre adresse e-mail ou page de support].
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  placeholder: {
    width: 34, // Même largeur que le bouton retour pour centrer le titre
  },
  container: {
    backgroundColor: COLORS.background,
    flexGrow: 1,
    padding: 20,
    paddingTop: 15,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  date: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  subTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    marginTop: 15,
  },
  subSubTitle: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 5,
  },
  paragraph: {
    color: COLORS.textParagraph,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 10,
  },
  listItem: {
    color: COLORS.textParagraph,
    fontSize: 16,
    lineHeight: 24,
    marginLeft: 10,
    marginBottom: 5,
  },
});

export default EcranPolitiqueConfidentialite;
