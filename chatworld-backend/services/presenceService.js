const db = require('../config/database');

class PresenceService {
    // Mettre à jour le statut en ligne d'un utilisateur
    static async updateUserOnlineStatus(userId, isOnline) {
        try {
            await db.query(
                `INSERT INTO presence (user_id, is_online, last_seen, updated_at)
                 VALUES ($1, $2, NOW(), NOW())
                 ON CONFLICT (user_id)
                 DO UPDATE SET is_online = $2, last_seen = NOW(), updated_at = NOW()`,
                [userId, isOnline]
            );
            console.log(`📱 Statut utilisateur ${userId}: ${isOnline ? 'EN LIGNE' : 'HORS LIGNE'}`);
            return true;
        } catch (error) {
            console.error('Erreur mise à jour statut en ligne:', error);
            return false;
        }
    }

    // Obtenir les utilisateurs en ligne
    static async getOnlineUsers() {
        try {
            const result = await db.query(`
                SELECT
                    u.id, u.username, u.nom, u.prenom, u.photo, u.badge_verified,
                    p.last_seen, p.updated_at
                FROM presence p
                JOIN utilisateurs u ON p.user_id = u.id
                WHERE p.is_online = true
                ORDER BY p.last_seen DESC
            `);
            return result.rows;
        } catch (error) {
            console.error('Erreur récupération utilisateurs en ligne:', error);
            return [];
        }
    }

    // Obtenir le statut d'un utilisateur spécifique
    static async getUserStatus(userId) {
        try {
            const result = await db.query(`
                SELECT is_online, last_seen, updated_at
                FROM presence
                WHERE user_id = $1
            `, [userId]);

            if (result.rows.length === 0) {
                return { is_online: false, last_seen: null, updated_at: null };
            }

            return result.rows[0];
        } catch (error) {
            console.error('Erreur récupération statut utilisateur:', error);
            return { is_online: false, last_seen: null, updated_at: null };
        }
    }

    // Marquer un utilisateur comme hors ligne lors de la déconnexion
    static async setUserOffline(userId) {
        return await this.updateUserOnlineStatus(userId, false);
    }

    // Marquer un utilisateur comme en ligne lors de la connexion
    static async setUserOnline(userId) {
        return await this.updateUserOnlineStatus(userId, true);
    }

    // Obtenir les followers mutuels qui sont en ligne
    static async getMutualFollowersOnline(currentUserId) {
        try {
            // D'abord nettoyer les utilisateurs hors ligne depuis plus de 5 minutes
            await this.cleanupOfflineUsers(5);

            const result = await db.query(`
                SELECT DISTINCT
                    u.id, u.username, u.nom, u.prenom, u.photo, u.badge_verified,
                    p.last_seen, p.updated_at
                FROM presence p
                JOIN utilisateurs u ON p.user_id = u.id
                WHERE p.is_online = true
                AND p.last_seen > NOW() - INTERVAL '5 minutes' -- Seulement les utilisateurs actifs dans les 5 dernières minutes
                AND u.id != $1
                AND EXISTS (
                    -- L'utilisateur actuel suit cet utilisateur
                    SELECT 1 FROM followers f1
                    WHERE f1.follower_id = $1 AND f1.following_id = u.id
                )
                AND EXISTS (
                    -- Cet utilisateur suit l'utilisateur actuel (follower mutuel)
                    SELECT 1 FROM followers f2
                    WHERE f2.follower_id = u.id AND f2.following_id = $1
                )
                ORDER BY p.last_seen DESC
            `, [currentUserId]);

            console.log(`👥 Followers mutuels vraiment en ligne trouvés: ${result.rows.length}`);
            return result.rows;
        } catch (error) {
            console.error('Erreur récupération followers mutuels en ligne:', error);
            return [];
        }
    }

    // Nettoyer les utilisateurs hors ligne depuis longtemps (appelé périodiquement)
    static async cleanupOfflineUsers(minutesThreshold = 10) {
        try {
            const result = await db.query(`
                UPDATE presence
                SET is_online = false
                WHERE is_online = true
                AND last_seen < NOW() - INTERVAL '${minutesThreshold} minutes'
                RETURNING user_id
            `);

            if (result.rows.length > 0) {
                console.log(`🧹 ${result.rows.length} utilisateurs marqués hors ligne (inactifs depuis ${minutesThreshold}min)`);
            }

            return result.rows.length;
        } catch (error) {
            console.error('Erreur nettoyage utilisateurs hors ligne:', error);
            return 0;
        }
    }
}

module.exports = PresenceService;