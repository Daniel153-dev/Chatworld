import * as admin from "firebase-admin";
import { onDocumentCreated } from "firebase-functions/v2/firestore";

admin.initializeApp();

exports.onMessageCreated = onDocumentCreated(
    "conversations/{conversationId}/messages/{messageId}",
    async (event) => {
        const snapshot = event.data;
        if (!snapshot) {
            console.log("No data associated with the event");
            return;
        }

        const message = snapshot.data();
        const receiverId = message.receiver_id;
        const senderId = message.sender_id;

        // Ne pas envoyer de notification si l'expéditeur est le même que le destinataire
        if (receiverId === senderId) {
            return null;
        }

        // Récupérer le token de notification du destinataire
        const receiverDoc = await admin.firestore().collection('users').doc(receiverId).get();
        const receiverToken = receiverDoc.data()?.notificationToken;

        if (!receiverToken) {
            console.log("Le destinataire n'a pas de token de notification.");
            return null;
        }

        // Récupérer les informations de l'expéditeur pour le titre de la notification
        const senderDoc = await admin.firestore().collection('users').doc(senderId).get();
        const senderName = senderDoc.data()?.prenom; // Assurez-vous que votre collection 'users' a un champ 'prenom'

        const payload = {
            token: receiverToken,
            notification: {
                title: `Nouveau message de ${senderName}`,
                body: message.content,
            },
            data: {
                conversationId: event.params.conversationId,
                senderId: senderId,
            },
        };

        try {
            await admin.messaging().send(payload);
            console.log("Notification envoyée avec succès au destinataire.");
            return null;
        } catch (error) {
            console.error("Erreur lors de l'envoi de la notification:", error);
            return null;
        }
    }
);