import "./src/polyfills";
import "core-js/full/structured-clone";
import "react-native-gesture-handler";
import React, { useEffect, useMemo } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  View,
  StyleSheet,
  Text,
  AppState,
  AppStateStatus,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import "react-native-get-random-values";
import { StripeProvider } from "@stripe/stripe-react-native";
import { useSafeAreaInsets, SafeAreaProvider } from "react-native-safe-area-context";

// --- Importation des contextes et de l'API client ---
import { ProductProvider } from "./components/ProductContext";
import { StoriesProvider } from "./fonctionstorie/StoriesContext";
import {
  useUnreadMessages,
  UnreadMessagesProvider,
} from "./fonctionecranmessage/UnreadMessagesContext";
import { AuthProvider, useAuth } from "./fonctionecranmessage/useAuthSession";
import apiClient from "./src/apiClient";
import { useNotifications } from "./filactu_fonction/useNotifications";
import socketService from "./services/socketService";

// --- Importation des écrans ---
import EcranConnexion from "./ecrans/EcranConnexion";
import EcranInscription from "./ecrans/EcranInscription";
import EcranProfil from "./ecrans/EcranProfil";
import EcranFilActu from "./ecrans/EcranFilActu";
import EcranMessages from "./ecrans/EcranMessages";
import EcranListeConversations from "./ecrans/ListeConversationsScreen";
import EcranRecherche from "./ecrans/EcranRecherche";
import EcranTop30 from "./ecrans/EcranTop30";
import EcranAutreProfilUtilisateur from "./ecrans/EcranAutreProfilUtilisateur";
import EcranAbonnement from "./ecrans/Abonnement";
import EcranVotreECommerce from "./ecrans/VotreECommerce";
import EcranParametres from "./ecrans/EcranParametres";
import GestionVisibiliteStories from "./ecrans/GestionVisibiliteStories";
import EcranCollaborer from "./ecrans/Collaborer";
import EcranMettreProduitEnAvant from "./ecrans/MettreProduitEnAvant";
import EcranDemandeBadgeBleu from "./ecrans/DemandeBadgeBleu";
import EcranVoterUtilisateur from "./ecrans/VoterUtilisateur";
import EcranMesStatistiques from "./ecrans/MesStatistiques";
import EcranPolitiqueConfidentialite from "./ecrans/PolitiqueConfidentialite";
import EcranServiceClient from "./ecrans/ServiceClient";
import EcranDetailVideoProfil from "./ecrans/EcranDetailVideoProfil";
import EcranComptesCertifies from "./ecrans/EcranComptesCertifies";
import EcranComptePro from "./ecrans/EcranComptePro";
import EcranEspaceEntreprise from "./entreprise/EcranEspaceEntreprise";
import InteressedUsersScreen from "./ecrans/InteressedUsersScreen";
import StoryViewer from "./fonctionstorie/StoryViewer";
import StoriesScreen from "./ecrans/StoryScreen";
import EcranNotifications from "./ecrans/Notifications";
import { UserProfile, StoryItem } from "./fonctionstorie/interfaces";
import EcranDetailPhoto from "./photo_profil/EcranDetailPhoto";
import EcranVerificationSMS from "./ecrans/EcranVerificationSMS";
import EcranEspaceEducatif from "./education/EcranEspaceEducatif";
import EcranDemandeVerificationProfesseur from "./education/EcranDemandeVerificationProfesseur";
import EcranPublierContenuEducatif from "./education/EcranPublierContenuEducatif";
import EcranQuizProfesseurs from "./education/EcranQuizProfesseurs";
import EcranFaireQuiz from "./education/EcranFaireQuiz";
import EcranDocumentsEducatifs from "./education/EcranDocumentsEducatifs";
import EcranClassementIntelligents from "./education/EcranClassementIntelligents";
import EcranPortefeuille from "./ecrans/EcranPortefeuille";
import EcranAdminRetraits from "./ecrans/EcranAdminRetraits";
import EcranAdminRevenus from "./ecrans/EcranAdminRevenus";
import EcranAdminBadgeRequests from "./ecrans/AdminBadgeRequests";
import EcranAdminAchats from "./ecrans/EcranAdminAchats";
import EcranAdminDemandesVerificationProfesseur from "./ecrans/AdminDemandesVerificationProfesseur";

// --- Définition des types pour la navigation ---
export type MessagesStackParams = {
  ListeConversations: undefined;
  EcranMessage: {
    otherUserId: string;
    otherUserPrenom: string;
    otherUserNom: string;
    otherUserPhoto?: string;
    otherUserVerified?: boolean;
    otherUserIsAdmin?: boolean;
    storyId?: string;
    storyMediaUrl?: string;
    storyCaption?: string;
    storyOwnerId?: string;
  };
};

export type MainTabsParams = {
  FilActu: undefined;
  MessagesStack: undefined;
  Top30: undefined;
  Profil: undefined;
  Recherche: undefined;
};

interface VideoUserDetail {
  id: string;
  prenom: string;
  nom: string;
  photo: string | null;
  badge_verified: boolean;
  username: string | null;
}

interface PhotoItem {
  id: string;
  utilisateur_id: string;
  url: string;
  urls: string[] | null;
  description: string | null;
  date_creation: string;
  view_count: number;
  comment_count: number;
}

export type TypeNavigation = {
  Connexion: undefined;
  Inscription: undefined;
  EcranVerificationSMS: {
    phoneNumber: string;
    email: string;
    password: string;
    nom: string;
    prenom: string;
    username: string;
    date_de_naissance: string;
    sexe: string;
    pays: string;
    verificationId: string;
  };
  MainTabs: MainTabsParams;
  AutreProfilUtilisateur: { userId: string; username?: string };
  Abonnement: undefined;
  VotreECommerce: undefined;
  Stories: undefined;
  Parametres: undefined;
  GestionVisibiliteStories: undefined;
  Collaborer: { videoId?: string } | undefined;
  MettreProduitEnAvant: undefined;
  DemandeBadgeBleu: undefined;
  VoterUtilisateur: undefined;
  MesStatistiques: undefined;
  PolitiqueConfidentialite: undefined;
  ServiceClient: undefined;
  EcranDetailVideoProfil: {
    videos?: Array<{
      id: string;
      url: string;
      description: string | null;
      thumbnailUrl?: string | null;
      utilisateur_id: string;
      co_author_id?: string | null;
      auteur: VideoUserDetail;
      coAuteur?: VideoUserDetail | null;
    }>;
    initialVideoId?: string;
    userId?: string;
    highlightComment?: string;
    initialVideo?: {
      id: string;
      url: string;
      description?: string | null;
      auteur?: {
        id: string;
        prenom: string;
        nom: string;
        username: string;
        photo: string | null;
        badge_verified: boolean;
      };
    };
  };
  EcranComptesCertifies: undefined;
  EcranComptePro: undefined;
  EspaceEntreprise: undefined;
  InteressedUsersScreen: { productId: string; productName: string };
  StoryViewer: {
    initialUser: UserProfile;
    initialStories: StoryItem[];
    initialIndex: number;
  };
  Notifications: undefined;
  MainAuthenticated: undefined;
  AuthStack: undefined;
  EcranDetailPhoto: { initialPhoto: PhotoItem; userId?: string | null; highlightComment?: string };
  RechercheGlobale: undefined;
  EcranEspaceEducatif: undefined;
  EcranDemandeVerificationProfesseur: undefined;
  EcranPublierContenuEducatif: undefined;
  EcranQuizProfesseurs: undefined;
  EcranFaireQuiz: { quizId: string };
  EcranDocumentsEducatifs: undefined;
  EcranClassementIntelligents: undefined;
  Portefeuille: undefined;
  AdminRetraits: undefined;
  AdminRevenus: undefined;
  AdminBadgeRequests: undefined;
  AdminAchats: undefined;
  AdminDemandesVerificationProfesseur: undefined;
};

// --- Définition des navigateurs de pile et d'onglets ---
const RootStack = createNativeStackNavigator<TypeNavigation>();
const Tab = createBottomTabNavigator<MainTabsParams>();
const MessagesStack = createNativeStackNavigator<MessagesStackParams>();

const MessagesNavigator = () => (
  <MessagesStack.Navigator
    initialRouteName="ListeConversations"
    screenOptions={{ headerShown: false }}
  >
    <MessagesStack.Screen
      name="ListeConversations"
      component={EcranListeConversations}
    />
    <MessagesStack.Screen name="EcranMessage" component={EcranMessages} />
  </MessagesStack.Navigator>
);

const MainTabs = ({
  unreadCount,
  hasUnreadNotifications,
  notificationUnreadCount
}: {
  unreadCount: number;
  hasUnreadNotifications?: boolean;
  notificationUnreadCount?: number;
}) => {
  const InactiveIconColor = "#4B0082";
  const ActiveIconColor = "#87CEEB";

  // Obtenir les marges de sécurité système
  const insets = useSafeAreaInsets();

  // Utilisation de useMemo pour optimiser la création de l'objet
  const iconMap = useMemo(
    () => ({
      FilActu: { focused: "home", unfocused: "home-outline" },
      MessagesStack: { focused: "chatbox", unfocused: "chatbox-outline" },
      Top30: { focused: "trophy", unfocused: "trophy-outline" },
      Profil: { focused: "person", unfocused: "person-outline" },
      Recherche: { focused: "search", unfocused: "search-outline" },
    }),
    []
  );

  // Calculer la hauteur totale de la barre de navigation en tenant compte des insets
  const tabBarHeight = Platform.OS === 'android' ? 60 + insets.bottom : 60;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = iconMap[route.name];
          const iconName = icons
            ? focused
              ? icons.focused
              : icons.unfocused
            : "alert-circle-outline";

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: ActiveIconColor,
        tabBarInactiveTintColor: InactiveIconColor,
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderTopColor: "#e0e0e0",
          height: tabBarHeight,
          paddingBottom: Platform.OS === 'android' ? Math.max(insets.bottom, 5) : 5,
          paddingTop: 5,
        },
        tabBarLabelStyle: { fontSize: 12 },
      })}
      initialRouteName="Profil"
    >
      <Tab.Screen
        name="FilActu"
        component={EcranFilActu}
        options={{ 
          title: "Accueil",
          tabBarBadge: notificationUnreadCount && notificationUnreadCount > 0 ? notificationUnreadCount : undefined,
        }}
      />
      <Tab.Screen
        name="MessagesStack"
        component={MessagesNavigator}
        options={{
          title: "Messages",
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
        }}
      />
      <Tab.Screen
        name="Top30"
        component={EcranTop30}
        options={{ title: "Top 30" }}
      />
      <Tab.Screen
        name="Profil"
        component={EcranProfil}
        options={{ title: "Profil" }}
      />
      <Tab.Screen
        name="Recherche"
        component={EcranRecherche}
        options={{ title: "Recherche" }}
      />
    </Tab.Navigator>
  );
};

const AuthNavigator = () => (
  <RootStack.Navigator screenOptions={{ headerShown: false }}>
    <RootStack.Screen name="Connexion" component={EcranConnexion} />
    <RootStack.Screen name="Inscription" component={EcranInscription} />
    <RootStack.Screen
      name="EcranVerificationSMS"
      component={EcranVerificationSMS}
    />
  </RootStack.Navigator>
);

const MainAuthenticatedNavigator = ({
  unreadCount,
  hasUnreadNotifications,
  notificationUnreadCount,
}: {
  unreadCount: number;
  hasUnreadNotifications?: boolean;
  notificationUnreadCount?: number;
}) => (
  <RootStack.Navigator screenOptions={{ headerShown: false }}>
    <RootStack.Screen
      name="MainTabs"
      children={() => <MainTabs unreadCount={unreadCount} hasUnreadNotifications={hasUnreadNotifications} notificationUnreadCount={notificationUnreadCount} />}
    />
    <RootStack.Screen name="Stories" component={StoriesScreen} />
    <RootStack.Screen name="StoryViewer" component={StoryViewer} />
    <RootStack.Screen name="Notifications" component={EcranNotifications} />
    <RootStack.Screen
      name="AutreProfilUtilisateur"
      component={EcranAutreProfilUtilisateur}
    />
    <RootStack.Screen name="Abonnement" component={EcranAbonnement} />
    <RootStack.Screen
      name="VotreECommerce"
      component={EcranVotreECommerce}
    />
    <RootStack.Screen name="Parametres" component={EcranParametres} />
    <RootStack.Screen name="GestionVisibiliteStories" component={GestionVisibiliteStories} />
    <RootStack.Screen name="EcranEspaceEducatif" component={EcranEspaceEducatif} />
    <RootStack.Screen name="EcranDemandeVerificationProfesseur" component={EcranDemandeVerificationProfesseur} />
    <RootStack.Screen name="EcranPublierContenuEducatif" component={EcranPublierContenuEducatif} />
    <RootStack.Screen name="EcranQuizProfesseurs" component={EcranQuizProfesseurs} />
    <RootStack.Screen name="EcranFaireQuiz" component={EcranFaireQuiz} />
    <RootStack.Screen name="EcranDocumentsEducatifs" component={EcranDocumentsEducatifs} />
    <RootStack.Screen name="EcranClassementIntelligents" component={EcranClassementIntelligents} />
    <RootStack.Screen name="Portefeuille" component={EcranPortefeuille} />
    <RootStack.Screen name="AdminRetraits" component={EcranAdminRetraits} />
    <RootStack.Screen name="AdminRevenus" component={EcranAdminRevenus} />
    <RootStack.Screen name="AdminBadgeRequests" component={EcranAdminBadgeRequests} />
    <RootStack.Screen name="AdminAchats" component={EcranAdminAchats} />
    <RootStack.Screen name="AdminDemandesVerificationProfesseur" component={EcranAdminDemandesVerificationProfesseur} />
    <RootStack.Screen name="Collaborer" component={EcranCollaborer} />
    <RootStack.Screen
      name="MettreProduitEnAvant"
      component={EcranMettreProduitEnAvant}
    />
    <RootStack.Screen
      name="DemandeBadgeBleu"
      component={EcranDemandeBadgeBleu}
    />
    <RootStack.Screen
      name="VoterUtilisateur"
      component={EcranVoterUtilisateur}
    />
    <RootStack.Screen name="MesStatistiques" component={EcranMesStatistiques} />
    <RootStack.Screen
      name="PolitiqueConfidentialite"
      component={EcranPolitiqueConfidentialite}
    />
    <RootStack.Screen name="ServiceClient" component={EcranServiceClient} />
    <RootStack.Screen
      name="EcranDetailVideoProfil"
      component={EcranDetailVideoProfil}
    />
    <RootStack.Screen
      name="EcranComptesCertifies"
      component={EcranComptesCertifies}
    />
    <RootStack.Screen name="EcranComptePro" component={EcranComptePro} />
    <RootStack.Screen
      name="EspaceEntreprise"
      component={EcranEspaceEntreprise}
    />
    <RootStack.Screen
      name="InteressedUsersScreen"
      component={InteressedUsersScreen}
    />
    <RootStack.Screen name="EcranDetailPhoto" component={EcranDetailPhoto} />
  </RootStack.Navigator>
);

const AppContentWithProviders = () => {
  const { user, loading } = useAuth();

  // 🔌 Initialiser Socket.IO globalement pour recevoir les événements partout
  useEffect(() => {
    if (!user) return;

    const initGlobalSocket = async () => {
      try {
        const token = await AsyncStorage.getItem("authToken");
        if (token) {
          console.log("🔌 [APP] Initialisation Socket.IO globale pour user:", user.id);
          await socketService.initialize(token, user.id);
          console.log("✅ [APP] Socket.IO initialisé globalement");
        }
      } catch (error) {
        console.error("❌ [APP] Erreur initialisation Socket.IO:", error);
      }
    };

    initGlobalSocket();

    return () => {
      console.log("🔌 [APP] Déconnexion Socket.IO globale");
      socketService.disconnect();
    };
  }, [user]);

  // ✅ Le statut en ligne est géré automatiquement par Socket.IO
  // Pas besoin d'appeler /users/status - Socket.IO met à jour la table `presence`
  // automatiquement à la connexion/déconnexion

  if (loading) {
    return (
      <View style={stylesApp.loadingContainer}>
        <ActivityIndicator size="large" color="#007BFF" />
        <Text style={{ marginTop: 10 }}>Chargement...</Text>
      </View>
    );
  }

  return (
    <UnreadMessagesProvider currentUserId={user?.id ?? null}>
      <MainAuthenticatedContent 
        user={user}
      />
    </UnreadMessagesProvider>
  );
};

const MainAuthenticatedContent = ({ 
  user
}: { 
  user: any; 
}) => {
  const { unreadCount } = useUnreadMessages();
  
  return (
    <SafeAreaProvider>
      <StoriesProvider userId={user?.id ?? null}>
        <NavigationContainer>
          <ProductProvider>
            <StripeProvider
              publishableKey="pk_test_51RpHMHDUKHeEZYpIwvWy7yaWCYVCLTtWacmQO8LC1Ars8Ebby2EgaBFzX4a9iyv8rJ5SdrbEbhhcAtgCBOYXuDb100tqdVgU3L"
              // `urlScheme` est nécessaire pour les flux de paiement sur les applications web et native
              urlScheme="chatworld"
            >
              {user ? (
                <MainAuthenticatedWithNotifications
                  user={user}
                  unreadCount={unreadCount}
                />
              ) : (
                <AuthNavigator />
              )}
            </StripeProvider>
          </ProductProvider>
        </NavigationContainer>
      </StoriesProvider>
    </SafeAreaProvider>
  );
};

const MainAuthenticatedWithNotifications = ({ 
  user, 
  unreadCount 
}: { 
  user: any; 
  unreadCount: number; 
}) => {
  const { hasUnreadNotifications, unreadCount: notificationUnreadCount } = useNotifications(user?.id || null);
  
  return (
    <MainAuthenticatedNavigator 
      unreadCount={unreadCount} 
      hasUnreadNotifications={hasUnreadNotifications}
      notificationUnreadCount={notificationUnreadCount}
    />
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppContentWithProviders />
    </AuthProvider>
  );
};

export default App;

const stylesApp = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
});