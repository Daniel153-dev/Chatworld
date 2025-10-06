# 🔧 Gestion des Environnements - Chatworld Backend

Ce document explique comment basculer entre les configurations locale et DigitalOcean.

## 🎯 Objectif

- **Local** → Développement, tests, staging
- **Production** → App store, utilisateurs finaux
- **CORS** → Toutes les URLs autorisées (local + staging + prod)

## 🚀 Commandes Rapides

```bash
# Vérifier la configuration actuelle
npm run env:status

# Basculer vers local (pour dev/tests)
npm run env:local

# Basculer vers DigitalOcean (pour prod)
npm run env:prod

# Démarrer en mode dev avec config locale
npm run dev:local

# Démarrer en mode dev avec config production
npm run dev:prod
```

## 📋 Configurations Disponibles

### Configuration Locale
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=danielnitha2000
DB_SSL=false
```

### Configuration DigitalOcean
```env
DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com
DB_PORT=25060
DB_NAME=defaultdb
DB_USER=doadmin
DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR
DB_SSL=require
```

## 🔄 Workflow Recommandé

### Développement
1. `npm run env:local` - Basculer sur la DB locale
2. `npm run dev` - Démarrer le serveur
3. Tester localement

### Avant Déploiement
1. `npm run env:prod` - Basculer sur DigitalOcean
2. Tester la configuration
3. `npm run env:local` - Revenir en local

### Production
- La configuration DigitalOcean sera automatiquement utilisée sur le serveur de production

## 🚨 Important

- **Ne jamais modifier les routes existantes en prod** pour ne pas casser les utilisateurs
- **ALLOWED_ORIGINS** contient toutes les URLs possibles
- **Toujours tester localement** avant de déployer
- **Le switch est automatique** selon l'host de la DB

## 🔧 Détection Automatique

Le système détecte automatiquement l'environnement :
- Si `DB_HOST` contient `ondigitalocean.com` → Mode Production
- Sinon → Mode Local

## 📊 CORS Configuration

Les origines autorisées incluent :
- `http://localhost:8081` (dev local)
- `http://172.20.10.3:8081` (réseau local)
- `https://votre-app-prod.com` (production)
- `https://staging.votre-app.com` (staging)

## 🛠️ Dépannage

### Connexion DigitalOcean échoue
1. Vérifier les credentials
2. Vérifier les règles de pare-feu DigitalOcean
3. Vérifier la whitelist IP
4. Revenir en local : `npm run env:local`

### Variables d'environnement
Le fichier `.env` contient les deux configurations. Le script `switch-env.js` bascule entre elles.