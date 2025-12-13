// 📝 EXEMPLE D'INTÉGRATION : Notifications de Vote
// Fichier: VoterUtilisateur.tsx (ou votre écran de vote)

import React, { useState } from 'react';
import { TouchableOpacity, Text, Alert } from 'react-native';
import { NotificationUtils } from '../utils/NotificationUtils';

interface VoteButtonExampleProps {
  votedUserId: string;        // ID de l'utilisateur qui reçoit le vote
  currentUserId: string;      // ID de l'utilisateur qui vote
  currentUserName: string;    // Nom de l'utilisateur qui vote
  onVoteComplete?: () => void;
}

export const VoteButtonExample: React.FC<VoteButtonExampleProps> = ({
  votedUserId,
  currentUserId,
  currentUserName,
  onVoteComplete
}) => {
  const [isVoting, setIsVoting] = useState(false);

  const handleVote = async () => {
    if (votedUserId === currentUserId) {
      Alert.alert('Erreur', 'Vous ne pouvez pas voter pour vous-même');
      return;
    }

    setIsVoting(true);
    try {
      // 1. Enregistrer le vote en base de données (votre logique existante)
      // await saveVoteToDatabase(currentUserId, votedUserId);

      // 2. Envoyer la notification
      await NotificationUtils.handleNewVote(
        votedUserId,      // QUI REÇOIT la notification
        currentUserId,    // QUI ENVOIE la notification
        currentUserName   // NOM de celui qui vote
      );

      Alert.alert('Succès', 'Vote enregistré et notification envoyée !');
      onVoteComplete?.();

    } catch (error) {
      console.error('Erreur lors du vote:', error);
      Alert.alert('Erreur', 'Impossible d\'enregistrer le vote');
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handleVote}
      disabled={isVoting}
      style={{
        backgroundColor: isVoting ? '#999' : '#FF9500',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center'
      }}
    >
      <Text style={{ color: 'white', fontWeight: '600' }}>
        {isVoting ? '⏳ Vote en cours...' : '👍 Voter'}
      </Text>
    </TouchableOpacity>
  );
};

// 📋 INSTRUCTIONS D'UTILISATION:
//
// 1. Copiez cette logique dans votre fichier VoterUtilisateur.tsx
// 2. Remplacez les paramètres par vos vraies valeurs
// 3. Ajoutez votre logique de base de données pour enregistrer le vote
// 4. La notification sera automatiquement envoyée à l'utilisateur voté
//
// ✅ RÉSULTAT: L'utilisateur qui reçoit le vote verra:
// - "Jean Dupont a voté pour vous" dans ses notifications
// - En cliquant, il sera dirigé vers le profil de Jean Dupont