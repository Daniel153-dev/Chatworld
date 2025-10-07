# Guide de Configuration des Environnements - ChatWorld

## Vue d'ensemble

Votre application ChatWorld est maintenant configurée pour supporter à la fois :
- **Local** : Base de données PostgreSQL locale (développement/tests)
- **Production** : Base de données DigitalOcean (production/staging)

## Configuration Backend

### Fichiers importants

1. **`.env`** : Configuration locale (par défaut)
2. **`.env.production`** : Configuration pour DigitalOcean
3. **`config/database.js`** : Configuration automatique selon l'environnement
4. **`switch-env.js`** : Script pour basculer entre les environnements

### Commandes de basculement

```bash
cd chatworld-backend

# Voir la configuration actuelle
npm run env:status

# Basculer vers local (développement)
npm run env:local

# Basculer vers DigitalOcean (production)
npm run env:prod

# Démarrer avec configuration locale
npm run dev:local

# Démarrer avec configuration production
npm run dev:prod
```

### Variables d'environnement

#### Configuration Locale (.env)
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=danielnitha2000
# Pas de SSL requis
```

#### Configuration DigitalOcean (.env quand basculé en prod)
```env
DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com
DB_PORT=25060
DB_NAME=defaultdb
DB_USER=doadmin
DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR
DB_SSL=require
```

## Configuration Frontend

### Fichier de configuration

**`config/apiConfig.ts`** : Configuration automatique selon l'environnement

- **Développement (`__DEV__ = true`)** : Utilise les URLs locales
- **Production (`__DEV__ = false`)** : Utilise les URLs de production

### URLs configurées

#### Local (développement)
```typescript
const LOCAL_API_URLS = [
  'http://172.20.10.3:3001/api',  // IP réseau actuelle
  'http://192.168.1.100:3001/api',
  'http://localhost:3001/api',
  'http://127.0.0.1:3001/api'
];
```

#### Production
```typescript
const PRODUCTION_API_URL = 'https://your-production-domain.com/api';
const PRODUCTION_WS_URL = 'wss://your-production-domain.com';
```

## CORS et Sécurité

### ALLOWED_ORIGINS configuré pour supporter :

- **Local** : localhost, 127.0.0.1, IP privées (192.168.x.x, 172.x.x.x, 10.x.x.x)
- **Production** : Domaines de production et staging
- **Expo** : URLs Expo (exp://localhost:8081, etc.)

### Configuration dans server.js

La configuration CORS détecte automatiquement :
- Mode développement vs production
- IP privées
- URLs Expo
- Domaines autorisés

## Déploiement

### Pour le développement local

1. Assurez-vous d'être en mode local :
   ```bash
   npm run env:local
   npm run env:status  # Vérifier
   ```

2. Démarrer le backend :
   ```bash
   npm run dev
   ```

3. Démarrer le frontend :
   ```bash
   cd ../chatworld-frontend
   npx expo start
   ```

### Pour la production avec DigitalOcean

1. Basculer vers DigitalOcean :
   ```bash
   npm run env:prod
   npm run env:status  # Vérifier
   ```

2. Démarrer le backend :
   ```bash
   npm start
   ```

**Note** : La connexion DigitalOcean depuis Node.js peut avoir des problèmes de timeout. Utilisez psql pour tester :
```bash
psql "postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require" -c "SELECT version();"
```

## Tests de connectivité

### Tester la connexion DigitalOcean
```bash
node test-digitalocean-connection.js
```

### Vérifier les logs de connexion
Les logs affichent automatiquement :
- Type d'environnement détecté
- Configuration DB utilisée
- État de la connexion

## Bonnes pratiques

1. **Développement** : Toujours utiliser la configuration locale
2. **Tests** : Basculer vers DigitalOcean pour tester la prod
3. **Production** : Utiliser les variables d'environnement du serveur
4. **Sécurité** : Ne jamais committer les vrais mots de passe
5. **CORS** : Les URLs sont configurées pour supporter tous les environnements

## Dépannage

### Problème de connexion DigitalOcean
- Vérifier avec psql d'abord
- Contrôler les variables DB_SSL=require
- Vérifier le réseau/firewall

### Problème CORS
- Vérifier ALLOWED_ORIGINS dans .env
- Contrôler les logs CORS dans la console

### Basculement ne fonctionne pas
- Vérifier que switch-env.js a les bonnes permissions
- Contrôler le contenu de .env après basculement

## Support

En cas de problème :
1. Vérifier `npm run env:status`
2. Contrôler les logs de connexion
3. Tester avec psql pour DigitalOcean
4. Vérifier les URLs dans le frontend

---

**Configuration réalisée** : Support complet Local ↔ DigitalOcean avec basculement automatique