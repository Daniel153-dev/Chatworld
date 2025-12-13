import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StackNavigationProp } from '@react-navigation/stack';

export type RootStackParamList = {
  FilActu: undefined;
  AutreProfilUtilisateur: { userId: string; username?: string };
  // Ajoutez d'autres écrans au besoin
};

export type FilActuScreenNavigationProp = StackNavigationProp<RootStackParamList, 'FilActu'>;
export type AutreProfilScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AutreProfilUtilisateur'>;

export type FilActuScreenProps = {
  navigation: FilActuScreenNavigationProp;
};

export type AutreProfilScreenProps = {
  navigation: AutreProfilScreenNavigationProp;
  route: {
    params: {
      userId: string;
      username?: string;
    };
  };
};
