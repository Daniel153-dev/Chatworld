// src/services/useFirestoreRealtime.ts
import { useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { db } from '../services/firebaseConfig';
import { Message } from '../fonctionecranmessage/messageTypes'; // Assurez-vous d'avoir ce type

export const useFirestoreRealtime = (
    conversationId: string,
    onNewMessage: (message: Message) => void,
    onMessageConfirmed: (message: Message) => void // ✅ Ajout de la fonction de confirmation
) => {
    useEffect(() => {
        if (!conversationId) {
            
            return;
        }

        const q = query(
            collection(db, "messages"),
            where("conversation_id", "==", conversationId),
            orderBy("created_at", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                const messageData = change.doc.data();
                
                // Conversion du timestamp Firestore en string ISO 8601
                const message: Message = {
                    id: change.doc.id,
                    content: messageData.content,
                    sender_id: messageData.sender_id,
                    receiver_id: messageData.receiver_id,
                    created_at: messageData.created_at?.toDate().toISOString(), // ✅ Conversion
                    tempId: messageData.tempId, // Ajout du tempId
                    status: messageData.status,
                    read: messageData.read
                };

                switch (change.type) {
                    case "added":
                        // ✅ Gérer l'ajout du message s'il n'est pas déjà affiché
                        // Cette logique est gérée par le composant appelant.
                        
                        onNewMessage(message);
                        break;
                    case "modified":
                        // ✅ Gérer les mises à jour, comme le changement de statut (read: true)
                        // ou la mise à jour d'un message optimiste avec le vrai id
                        
                        // OnMessageConfirmed est utilisé pour mettre à jour un message optimiste
                        // ou pour tout autre changement sur un message existant.
                        onMessageConfirmed(message);
                        break;
                    case "removed":
                        // ✅ Gérer la suppression de messages si nécessaire
                        
                        // Logique de suppression ici, si vous en avez besoin
                        break;
                    default:
                        break;
                }
            });
        });

        // Nettoyage de l'abonnement
        return () => unsubscribe();
    }, [conversationId, onNewMessage, onMessageConfirmed]);
};