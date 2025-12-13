// --- services/publishVideoAndFanout.ts ---
// Ce fichier est un exemple de la logique à ajouter lorsque vous publiez une nouvelle vidéo.

import apiClient from '../src/apiClient';
import { cacheClient } from '../src/redisClient';

/**
 * Publie une vidéo et met à jour les fils d'actualité de tous les abonnés.
 * @param videoId L'ID de la nouvelle vidéo qui vient d'être publiée.
 * @param creatorId L'ID de l'utilisateur qui a créé et publié la vidéo.
 */
export const publishVideoAndFanout = async (videoId: string, creatorId: string) => {
  if (!videoId || !creatorId) {
    
    return;
  }

  try {
    // 1. Récupérer la liste des abonnés (followers) de l'utilisateur qui a publié la vidéo.
    // Cette requête va à votre API.

    const response = await apiClient.getUserFollowers(creatorId);

    if (response.error) {
      throw new Error(`Erreur lors de la récupération des abonnés: ${response.error}`);
    }

    const followers = response.data;

    if (!followers || followers.length === 0) {
      console.log('Aucun abonné trouvé pour l\'utilisateur:', creatorId);
      return;
    }

    // 2. Mettre à jour le fil d'actualité (feed) de chaque abonné dans Redis.
    // C'est l'étape de "Fan-out". On ajoute l'ID de la nouvelle vidéo au début
    // de la liste du fil d'actualité de chaque abonné.
    
    const pipeline = cacheClient.pipeline();

    followers.forEach((follower: any) => {
      const followerId = follower.id || follower.follower_id;
      const feedCacheKey = `feed:${followerId}`;

      // La commande LPUSH ajoute un élément au début d'une liste Redis.
      // Cela garantit que la nouvelle vidéo apparaît en premier dans le fil d'actualité.
      pipeline.lpush(feedCacheKey, videoId);

      // Pour éviter que les listes de feed ne deviennent trop grandes,
      // on peut les tronquer pour ne garder que les 100 dernières vidéos.
      // Cette ligne de code est optionnelle, mais recommandée à grande échelle.
      pipeline.ltrim(feedCacheKey, 0, 99);
    });

    // Exécuter toutes les commandes Redis en une seule transaction atomique pour l'efficacité.
    await pipeline.exec();

  } catch (e) {
    
    // Gérer l'erreur (ex: loguer, envoyer une alerte, etc.)
  }
};
