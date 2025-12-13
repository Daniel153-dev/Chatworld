const jwt = require('jsonwebtoken');
const db = require('../config/database');

const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    console.log('🔐 Socket Auth - Token reçu:', token ? 'PRÉSENT' : 'MANQUANT');
    console.log('🔍 Socket Auth - Headers:', socket.handshake.headers);
    console.log('🔍 Socket Auth - Auth object:', socket.handshake.auth);

    // Mode développement : accepter connexions sans token si NODE_ENV=development
    if (!token) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ Socket Auth - Mode dev: Connexion sans token autorisée');
        socket.userId = 'dev-user';
        socket.user = {
          id: 'dev-user',
          username: 'dev-user',
          nom: 'Dev',
          prenom: 'User',
          photo: null
        };
        return next();
      }
      console.error('❌ Socket Auth - Aucun token fourni');
      return next(new Error('No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('✅ Socket Auth - Token décodé:', { id: decoded.id });

    const result = await db.query(
      'SELECT id, nom, prenom, username, photo FROM utilisateurs WHERE id = $1',
      [decoded.id]
    );

    if (result.rows.length === 0) {
      console.error('❌ Socket Auth - Utilisateur non trouvé:', decoded.id);
      return next(new Error('User not found'));
    }

    socket.userId = decoded.id;
    socket.user = result.rows[0];
    console.log('✅ Socket Auth - Authentification réussie pour:', socket.user.username);
    next();
  } catch (error) {
    console.error('❌ Socket Auth - Erreur authentification:', error.message);

    // Mode développement : accepter même avec token invalide
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️ Socket Auth - Mode dev: Ignorer erreur auth, connexion autorisée');
      socket.userId = 'dev-user-error';
      socket.user = {
        id: 'dev-user-error',
        username: 'dev-user-error',
        nom: 'Dev',
        prenom: 'User Error',
        photo: null
      };
      return next();
    }

    next(new Error('Authentication failed: ' + error.message));
  }
};

module.exports = (io) => {
  console.log('🔧 Configuration Socket.IO - NODE_ENV:', process.env.NODE_ENV);

  // Authentication middleware
  io.use(socketAuth);

  const connectedUsers = new Map();

  io.on('connection', (socket) => {
    console.log(`✅ Utilisateur connecté: ${socket.user.username} (${socket.userId})`);

    // Store user connection
    connectedUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      lastSeen: new Date()
    });

    // Update user online status
    updateUserOnlineStatus(socket.userId, true);

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // ✅ Gestion du statut typing
    socket.on('typing_status', async ({ receiver_id, is_typing }) => {
      try {
        console.log(`👤 ${socket.userId} ${is_typing ? 'commence' : 'arrête'} de taper pour ${receiver_id}`);

        if (is_typing) {
          // Insérer ou mettre à jour le statut typing
          await db.query(
            `INSERT INTO typing_status (sender_id, receiver_id, is_typing, updated_at)
             VALUES ($1, $2, $3, NOW())
             ON CONFLICT (sender_id, receiver_id)
             DO UPDATE SET is_typing = $3, updated_at = NOW()`,
            [socket.userId, receiver_id, true]
          );
        } else {
          // Supprimer le statut typing
          await db.query(
            'DELETE FROM typing_status WHERE sender_id = $1 AND receiver_id = $2',
            [socket.userId, receiver_id]
          );
        }

        // Envoyer l'événement au destinataire
        io.to(`user_${receiver_id}`).emit('typing_status', {
          sender_id: socket.userId,
          is_typing: is_typing
        });

      } catch (error) {
        console.error('❌ Erreur gestion typing status:', error);
      }
    });

    // Handle typing events
    socket.on('typing_start', ({ receiverId }) => {
      socket.to(`user_${receiverId}`).emit('user_typing', {
        userId: socket.userId,
        username: socket.user.username
      });

      // Update typing status in database
      updateTypingStatus(socket.userId, receiverId, true);
    });

    socket.on('typing_stop', ({ receiverId }) => {
      socket.to(`user_${receiverId}`).emit('user_stopped_typing', {
        userId: socket.userId
      });

      // Update typing status in database
      updateTypingStatus(socket.userId, receiverId, false);
    });

    // Handle message sending
    socket.on('send_message', async (data) => {
      try {
        const { receiverId, content, type = 'text', mediaUrl } = data;

        // Save message to database
        const messageResult = await db.query(
          `INSERT INTO messages (sender_id, receiver_id, content, video_url, created_at)
           VALUES ($1, $2, $3, $4, NOW())
           RETURNING *`,
          [socket.userId, receiverId, content, mediaUrl]
        );

        const message = messageResult.rows[0];

        // Send to receiver
        socket.to(`user_${receiverId}`).emit('new_message', {
          ...message,
          sender: socket.user
        });

        // Confirm to sender
        socket.emit('message_sent', {
          ...message,
          sender: socket.user
        });

        // Update conversation
        await updateConversation(socket.userId, receiverId, message);

        // Send notification if user is offline
        const receiverConnection = connectedUsers.get(receiverId);
        if (!receiverConnection) {
          await createNotification(receiverId, socket.userId, 'message', content);
        }

      } catch (error) {
        console.error('Erreur envoi message:', error);
        socket.emit('message_error', { error: 'Erreur lors de l\'envoi du message' });
      }
    });

    // Handle message read status
    socket.on('mark_messages_read', async ({ senderId }) => {
      try {
        await db.query(
          'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
          [senderId, socket.userId]
        );

        // Notify sender that messages were read
        socket.to(`user_${senderId}`).emit('messages_read', {
          readBy: socket.userId
        });

      } catch (error) {
        console.error('Erreur marquage messages lus:', error);
      }
    });

    // Handle story views
    socket.on('view_story', async ({ storyId, ownerId }) => {
      try {
        // Update story view count and add viewer
        await db.query(
          `UPDATE stories
           SET view_count = view_count + 1,
               viewer_ids = array_append(
                 CASE WHEN $2 = ANY(viewer_ids) THEN viewer_ids ELSE viewer_ids END,
                 $2
               )
           WHERE id = $1 AND NOT ($2 = ANY(viewer_ids))`,
          [storyId, socket.userId]
        );

        // Notify story owner
        if (ownerId !== socket.userId) {
          socket.to(`user_${ownerId}`).emit('story_viewed', {
            storyId,
            viewerId: socket.userId,
            viewer: socket.user
          });

          await createNotification(ownerId, socket.userId, 'story_view', null, storyId);
        }

      } catch (error) {
        console.error('Erreur vue story:', error);
      }
    });

    // Handle live video streaming
    socket.on('start_live_stream', ({ streamData }) => {
      socket.broadcast.emit('live_stream_started', {
        streamerId: socket.userId,
        streamer: socket.user,
        ...streamData
      });
    });

    socket.on('join_live_stream', ({ streamerId }) => {
      socket.join(`live_${streamerId}`);
      socket.to(`user_${streamerId}`).emit('viewer_joined', {
        viewerId: socket.userId,
        viewer: socket.user
      });
    });

    socket.on('leave_live_stream', ({ streamerId }) => {
      socket.leave(`live_${streamerId}`);
      socket.to(`user_${streamerId}`).emit('viewer_left', {
        viewerId: socket.userId
      });
    });

    // Handle notifications
    socket.on('mark_notification_read', async ({ notificationId }) => {
      try {
        await db.query(
          'UPDATE notifications SET is_read = true WHERE id = $1 AND recipient_id = $2',
          [notificationId, socket.userId]
        );
      } catch (error) {
        console.error('Erreur marquage notification lue:', error);
      }
    });

    // Handle presence updates
    socket.on('update_presence', () => {
      connectedUsers.set(socket.userId, {
        ...connectedUsers.get(socket.userId),
        lastSeen: new Date()
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`❌ Utilisateur déconnecté: ${socket.user.username}`);

      connectedUsers.delete(socket.userId);
      updateUserOnlineStatus(socket.userId, false);

      // Clean up typing status
      clearTypingStatus(socket.userId);
    });
  });

  // Helper functions
  async function updateUserOnlineStatus(userId, isOnline) {
    try {
      await db.query(
        `INSERT INTO presence (user_id, is_online, last_seen, updated_at)
         VALUES ($1, $2, NOW(), NOW())
         ON CONFLICT (user_id)
         DO UPDATE SET is_online = $2, last_seen = NOW(), updated_at = NOW()`,
        [userId, isOnline]
      );
      console.log(`📱 Statut utilisateur ${userId}: ${isOnline ? 'EN LIGNE' : 'HORS LIGNE'}`);
    } catch (error) {
      console.error('Erreur mise à jour statut en ligne:', error);
    }
  }

  async function updateTypingStatus(senderId, receiverId, isTyping) {
    try {
      if (isTyping) {
        await db.query(
          `INSERT INTO typing_status (sender_id, receiver_id, is_typing, created_at, updated_at)
           VALUES ($1, $2, true, NOW(), NOW())
           ON CONFLICT (sender_id, receiver_id)
           DO UPDATE SET is_typing = true, updated_at = NOW()`,
          [senderId, receiverId]
        );
      } else {
        await db.query(
          'DELETE FROM typing_status WHERE sender_id = $1 AND receiver_id = $2',
          [senderId, receiverId]
        );
      }
    } catch (error) {
      console.error('Erreur mise à jour statut de frappe:', error);
    }
  }

  async function clearTypingStatus(userId) {
    try {
      await db.query(
        'DELETE FROM typing_status WHERE sender_id = $1',
        [userId]
      );
    } catch (error) {
      console.error('Erreur nettoyage statut de frappe:', error);
    }
  }

  async function updateConversation(userId1, userId2, message) {
    try {
      // Récupérer le statut actuel et le compteur de non lus
      const convRes = await db.query(
        `SELECT status, unread_count FROM conversations WHERE user1_id = $1 AND user2_id = $2`,
        [userId1, userId2]
      );

      let status = 'active';
      let unread_count = 1;
      if (convRes.rows.length > 0) {
        status = convRes.rows[0].status || 'active';
        unread_count = (convRes.rows[0].unread_count || 0) + 1;
      }

      await db.query(
        `INSERT INTO conversations (user1_id, user2_id, last_message_id, last_message_content,
                                  last_message_timestamp, last_message_sender_id, participants, status, unread_count)
         VALUES ($1, $2, $3, $4, $5, $6, ARRAY[$1, $2], $7, $8)
         ON CONFLICT (user1_id, user2_id)
         DO UPDATE SET
           last_message_id = $3,
           last_message_content = $4,
           last_message_timestamp = $5,
           last_message_sender_id = $6,
           status = $7,
           unread_count = $8`,
        [userId1, userId2, message.id, message.content, message.created_at, userId1, status, unread_count]
      );
    } catch (error) {
      console.error('Erreur mise à jour conversation:', error);
    }
  }

  async function createNotification(recipientId, senderId, type, content, relatedEntityId = null) {
    try {
      await db.query(
        `INSERT INTO notifications (recipient_id, sender_id, type, content, related_entity_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [recipientId, senderId, type, content, relatedEntityId]
      );

      // Send real-time notification
      io.to(`user_${recipientId}`).emit('new_notification', {
        type,
        content,
        senderId,
        relatedEntityId,
        createdAt: new Date()
      });

    } catch (error) {
      console.error('Erreur création notification:', error);
    }
  }

  // Cleanup function for expired typing status
  setInterval(async () => {
    try {
      await db.query(
        'DELETE FROM typing_status WHERE updated_at < NOW() - INTERVAL \'10 seconds\''
      );
    } catch (error) {
      console.error('Erreur nettoyage statuts de frappe expirés:', error);
    }
  }, 30000); // Run every 30 seconds

  return io;
};