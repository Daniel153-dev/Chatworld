// Debug pour comprendre pourquoi les notifications ne vont pas au bon utilisateur

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { supabase } from './src/supabaseClient';
import { NotificationUtils } from './utils/NotificationUtils';

export const DebugFollowIssue = () => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [otherUsers, setOtherUsers] = useState<any[]>([]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      // Récupérer l'utilisateur actuel
      const { data: { session } } = await supabase.auth.getSession();
      const currentUserId = session?.user?.id;

      if (currentUserId) {
        const { data: currentUserData } = await supabase
          .from('utilisateurs')
          .select('id, prenom, nom, photo, badge_verified')
          .eq('id', currentUserId)
          .single();

        setCurrentUser(currentUserData);

        // Récupérer quelques autres utilisateurs pour tester
        const { data: allUsers } = await supabase
          .from('utilisateurs')
          .select('id, prenom, nom, photo, badge_verified')
          .neq('id', currentUserId)
          .limit(5);

        setOtherUsers(allUsers || []);
      }
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
    }
  };

  const testFollowNotification = async (recipientUser: any) => {
    if (!currentUser) {
      Alert.alert('Erreur', 'Utilisateur actuel non trouvé');
      return;
    }

    const currentUserName = `${currentUser.prenom} ${currentUser.nom}`.trim();
    const recipientName = `${recipientUser.prenom} ${recipientUser.nom}`.trim();

    console.log('🧪 TEST FOLLOW NOTIFICATION');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('👤 SENDER (qui suit):', {
      id: currentUser.id,
      nom: currentUserName,
      photo: currentUser.photo || 'default.png',
      badge: currentUser.badge_verified || false
    });
    console.log('👤 RECIPIENT (qui reçoit):', {
      id: recipientUser.id,
      nom: recipientName,
      photo: recipientUser.photo || 'default.png',
      badge: recipientUser.badge_verified || false
    });

    try {
      await NotificationUtils.handleNewFollow(
        recipientUser.id,  // RECIPIENT: celui qui REÇOIT la notification
        currentUser.id,    // SENDER: celui qui ENVOIE (fait le follow)
        currentUserName    // NOM du sender
      );

      Alert.alert(
        '✅ Test effectué !',
        `Notification envoyée de:\n${currentUserName} (VOUS)\n\nVers:\n${recipientName}\n\nVérifiez:\n1. Les logs de la console\n2. Les notifications dans l'app de ${recipientName}\n3. La base de données`
      );

      // Vérifier en base de données
      setTimeout(async () => {
        const { data: notifications } = await supabase
          .from('notifications')
          .select(`
            *,
            sender:utilisateurs!sender_id(prenom, nom),
            recipient:utilisateurs!recipient_id(prenom, nom)
          `)
          .eq('type', 'follow')
          .eq('sender_id', currentUser.id)
          .eq('recipient_id', recipientUser.id)
          .order('created_at', { ascending: false })
          .limit(1);

        console.log('📊 NOTIFICATION EN BASE:', notifications);
      }, 2000);

    } catch (error) {
      console.error('❌ Erreur test:', error);
      Alert.alert('Erreur', 'Échec du test');
    }
  };

  const checkNotifications = async (userId: string, userName: string) => {
    try {
      const { data: notifications } = await supabase
        .from('notifications')
        .select(`
          *,
          sender:utilisateurs!sender_id(prenom, nom)
        `)
        .eq('recipient_id', userId)
        .eq('type', 'follow')
        .order('created_at', { ascending: false })
        .limit(5);

      console.log(`📋 NOTIFICATIONS POUR ${userName}:`, notifications);

      Alert.alert(
        `Notifications de ${userName}`,
        `Nombre: ${notifications?.length || 0}\n\n${notifications?.map(n =>
          `• ${n.sender?.prenom} ${n.sender?.nom} a commencé à vous suivre`
        ).join('\n') || 'Aucune'}`
      );
    } catch (error) {
      console.error('Erreur check notifications:', error);
    }
  };

  if (!currentUser) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Chargement...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, padding: 20, backgroundColor: '#F5F5F5' }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>
        🔍 Debug Follow Notifications
      </Text>

      <View style={{
        backgroundColor: 'white',
        padding: 15,
        borderRadius: 10,
        marginBottom: 20
      }}>
        <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 10 }}>
          👤 Vous (SENDER):
        </Text>
        <Text>• ID: {currentUser.id}</Text>
        <Text>• Nom: {currentUser.prenom} {currentUser.nom}</Text>
        <Text>• Photo: {currentUser.photo || 'default.png'}</Text>
        <Text>• Badge: {currentUser.badge_verified ? '✅' : '❌'}</Text>

        <TouchableOpacity
          style={{
            backgroundColor: '#007AFF',
            padding: 10,
            borderRadius: 5,
            marginTop: 10
          }}
          onPress={() => checkNotifications(currentUser.id, 'VOUS')}
        >
          <Text style={{ color: 'white', textAlign: 'center' }}>
            Vérifier mes notifications
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 15 }}>
        👥 Autres utilisateurs (RECIPIENTS):
      </Text>

      {otherUsers.map((user) => (
        <View
          key={user.id}
          style={{
            backgroundColor: 'white',
            padding: 15,
            borderRadius: 10,
            marginBottom: 10
          }}
        >
          <Text style={{ fontWeight: '600', marginBottom: 5 }}>
            {user.prenom} {user.nom}
          </Text>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 10 }}>
            ID: {user.id}
          </Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={{
                backgroundColor: '#34C759',
                padding: 8,
                borderRadius: 5,
                flex: 1
              }}
              onPress={() => testFollowNotification(user)}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 12 }}>
                📤 Tester Follow
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: '#FF9500',
                padding: 8,
                borderRadius: 5,
                flex: 1
              }}
              onPress={() => checkNotifications(user.id, `${user.prenom} ${user.nom}`)}
            >
              <Text style={{ color: 'white', textAlign: 'center', fontSize: 12 }}>
                📋 Ses notifications
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <View style={{
        backgroundColor: '#FFF3CD',
        padding: 15,
        borderRadius: 10,
        borderLeftWidth: 4,
        borderLeftColor: '#FF6B35',
        marginTop: 20
      }}>
        <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 5 }}>
          🔍 Comment ça devrait marcher:
        </Text>
        <Text style={{ fontSize: 12 }}>
          1. VOUS cliquez "Tester Follow" sur un utilisateur{'\n'}
          2. CET UTILISATEUR devrait recevoir la notification{'\n'}
          3. La notification dit "VOTRE NOM a commencé à vous suivre"{'\n'}
          4. Avec VOTRE photo et badge{'\n'}
          5. PAS dans VOS notifications, mais dans LES SIENNES{'\n'}
          6. Logo ChatWorld dans la notification push
        </Text>
      </View>

      <View style={{
        backgroundColor: '#E7F3FF',
        padding: 15,
        borderRadius: 10,
        borderLeftWidth: 4,
        borderLeftColor: '#007AFF',
        marginTop: 10
      }}>
        <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 5 }}>
          ✅ Améliorations apportées:
        </Text>
        <Text style={{ fontSize: 12 }}>
          • Logs détaillés dans la console{'\n'}
          • Photos de profil avec fallback initiales{'\n'}
          • Logo app ChatWorld dans notifications{'\n'}
          • Badge vérifié visible{'\n'}
          • Support Expo Go + Development Build
        </Text>
      </View>

      <View style={{
        backgroundColor: '#FFE6E6',
        padding: 15,
        borderRadius: 10,
        borderLeftWidth: 4,
        borderLeftColor: '#FF3B30',
        marginTop: 10
      }}>
        <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 5 }}>
          ⚠️ Important pour Expo Go:
        </Text>
        <Text style={{ fontSize: 12 }}>
          1. Les notifications ne s'affichent QUE si l'app est en arrière-plan{'\n'}
          2. Mettez l'app en arrière-plan AVANT de tester{'\n'}
          3. Ou vérifiez directement dans l'écran Notifications de l'app{'\n'}
          4. Basculez entre les comptes pour voir les notifications
        </Text>
      </View>
    </ScrollView>
  );
};

// Instructions:
// 1. Ajoutez ce composant à votre navigation temporairement
// 2. Testez avec un autre utilisateur
// 3. Vérifiez les logs et les notifications
// 4. Analyser qui reçoit quoi