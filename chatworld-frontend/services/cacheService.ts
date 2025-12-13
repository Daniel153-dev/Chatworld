import AsyncStorage from '@react-native-async-storage/async-storage';

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

class CacheService {
  private readonly PREFIX = 'cache:';
  private readonly DEFAULT_TTL = 300000; // 5 minutes en millisecondes

  /**
   * Génère une clé de cache avec préfixe
   */
  private getCacheKey(key: string): string {
    return `${this.PREFIX}${key}`;
  }

  /**
   * Récupère une valeur du cache
   * @param key - Clé du cache
   * @returns Valeur du cache ou null si expiré/inexistant
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cacheKey = this.getCacheKey(key);
      const cached = await AsyncStorage.getItem(cacheKey);

      if (!cached) {
        return null;
      }

      const cacheItem: CacheItem<T> = JSON.parse(cached);
      const now = Date.now();

      // Vérifier si le cache est expiré
      if (now > cacheItem.expiresAt) {
        await this.delete(key);
        return null;
      }

      return cacheItem.data;
    } catch (error) {
      console.warn('Cache get error:', error);
      return null;
    }
  }

  /**
   * Met une valeur en cache
   * @param key - Clé du cache
   * @param data - Données à mettre en cache
   * @param ttl - Durée de vie en millisecondes (optionnel)
   */
  async set<T>(key: string, data: T, ttl: number = this.DEFAULT_TTL): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(key);
      const now = Date.now();

      const cacheItem: CacheItem<T> = {
        data,
        timestamp: now,
        expiresAt: now + ttl,
      };

      await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheItem));
      return true;
    } catch (error) {
      console.warn('Cache set error:', error);
      return false;
    }
  }

  /**
   * Supprime une clé du cache
   * @param key - Clé à supprimer
   */
  async delete(key: string): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(key);
      await AsyncStorage.removeItem(cacheKey);
      return true;
    } catch (error) {
      console.warn('Cache delete error:', error);
      return false;
    }
  }

  /**
   * Supprime toutes les clés correspondant à un pattern
   * @param pattern - Pattern de recherche (ex: "products:")
   */
  async deletePattern(pattern: string): Promise<boolean> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key =>
        key.startsWith(this.PREFIX + pattern)
      );

      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }

      return true;
    } catch (error) {
      console.warn('Cache delete pattern error:', error);
      return false;
    }
  }

  /**
   * Vide tout le cache
   */
  async clear(): Promise<boolean> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }

      console.log('Cache cleared');
      return true;
    } catch (error) {
      console.warn('Cache clear error:', error);
      return false;
    }
  }

  /**
   * Vérifie si une clé existe dans le cache et n'est pas expirée
   * @param key - Clé à vérifier
   */
  async exists(key: string): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(key);
      const cached = await AsyncStorage.getItem(cacheKey);

      if (!cached) {
        return false;
      }

      const cacheItem: CacheItem<any> = JSON.parse(cached);
      const now = Date.now();

      // Vérifier si le cache est expiré
      if (now > cacheItem.expiresAt) {
        await this.delete(key);
        return false;
      }

      return true;
    } catch (error) {
      console.warn('Cache exists error:', error);
      return false;
    }
  }

  /**
   * Wrapper pour les appels API avec cache
   * @param key - Clé du cache
   * @param fetchFn - Fonction pour récupérer les données
   * @param ttl - Durée de vie en millisecondes
   */
  async getOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number = this.DEFAULT_TTL
  ): Promise<T> {
    // Essayer de récupérer depuis le cache
    const cached = await this.get<T>(key);

    if (cached !== null) {
      console.log('Cache hit:', key);
      return cached;
    }

    console.log('Cache miss:', key);

    // Si pas en cache, récupérer les données
    const data = await fetchFn();

    // Mettre en cache
    await this.set(key, data, ttl);

    return data;
  }

  /**
   * Invalide le cache après une mutation
   * @param patterns - Patterns de clés à invalider
   */
  async invalidate(patterns: string[]): Promise<void> {
    for (const pattern of patterns) {
      await this.deletePattern(pattern);
      console.log('Cache invalidated:', pattern);
    }
  }

  /**
   * Obtenir des statistiques sur le cache
   */
  async stats(): Promise<{
    totalKeys: number;
    cacheKeys: number;
    size: string;
  }> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

      // Estimer la taille (approximatif)
      let totalSize = 0;
      for (const key of cacheKeys) {
        const item = await AsyncStorage.getItem(key);
        if (item) {
          totalSize += item.length;
        }
      }

      return {
        totalKeys: allKeys.length,
        cacheKeys: cacheKeys.length,
        size: `${(totalSize / 1024).toFixed(2)} KB`,
      };
    } catch (error) {
      console.warn('Cache stats error:', error);
      return {
        totalKeys: 0,
        cacheKeys: 0,
        size: '0 KB',
      };
    }
  }

  /**
   * Nettoyer les entrées expirées du cache
   */
  async cleanup(): Promise<number> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const cacheKeys = allKeys.filter(key => key.startsWith(this.PREFIX));

      let cleanedCount = 0;
      const now = Date.now();

      for (const cacheKey of cacheKeys) {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          try {
            const cacheItem: CacheItem<any> = JSON.parse(cached);

            // Supprimer si expiré
            if (now > cacheItem.expiresAt) {
              await AsyncStorage.removeItem(cacheKey);
              cleanedCount++;
            }
          } catch (parseError) {
            // Supprimer les entrées corrompues
            await AsyncStorage.removeItem(cacheKey);
            cleanedCount++;
          }
        }
      }

      if (cleanedCount > 0) {
        console.log(`Cache cleanup: ${cleanedCount} expired items removed`);
      }

      return cleanedCount;
    } catch (error) {
      console.warn('Cache cleanup error:', error);
      return 0;
    }
  }

  /**
   * Planifier un nettoyage automatique du cache
   * @param intervalMs - Intervalle en millisecondes (par défaut 30 minutes)
   */
  scheduleCleanup(intervalMs: number = 1800000): NodeJS.Timer {
    return setInterval(async () => {
      await this.cleanup();
    }, intervalMs);
  }
}

// Export singleton
export const cacheService = new CacheService();
export default cacheService;
