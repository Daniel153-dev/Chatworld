# 🏗️ Architecture Hybride ChatWorld

## 📋 Vue d'ensemble

ChatWorld utilise une architecture hybride professionnelle avec 3 environnements distincts, suivant les meilleures pratiques des grandes startups.

## 🌍 Environnements

| Environnement | Base de données | Données | Usage |
|---------------|----------------|---------|-------|
| **LOCAL** | PostgreSQL Local | Fictives/Mock | Développement quotidien |
| **STAGING** | DigitalOcean | Fictives/Anonymisées | Tests pré-production |
| **PRODUCTION** | DigitalOcean | Réelles | Utilisateurs finaux |

## 📁 Structure des fichiers

```
chatworld-backend/
├── .env                    # Configuration active
├── .env.local             # Configuration développement local
├── .env.staging           # Configuration staging/test
├── .env.production        # Configuration production
├── env-manager.js         # Gestionnaire moderne d'environnements
├── switch-env.js          # Ancien gestionnaire (rétrocompatibilité)
└── ARCHITECTURE-HYBRIDE.md
```

## 🔧 Commandes disponibles

### Gestion des environnements (nouveau système)

```bash
# Lister tous les environnements
npm run env:list

# Basculer vers un environnement spécifique
npm run env:local       # Développement local
npm run env:staging     # Tests DigitalOcean
npm run env:production  # Production

# Détection automatique d'environnement
npm run env:auto

# Valider une configuration
npm run env:validate local
```

### Développement avec environnement

```bash
# Développement local (base PostgreSQL locale)
npm run dev:local

# Tests staging (base DigitalOcean test)
npm run dev:staging

# Production (base DigitalOcean prod)
npm run start:production
```

### Diagnostic et tests

```bash
# Tester la connexion base de données
npm run db:test

# Diagnostic complet de connexion
npm run db:diagnose

# Migrations base de données
npm run db:migrate
```

## 🏠 Environnement LOCAL

**Utilisation :** Développement quotidien, tests unitaires, debug

```bash
# Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chatworld_dev
DB_USER=postgres
DB_PASSWORD=danielnitha2000
DB_SSL=false

# Activation
npm run env:local
npm run dev
```

**Caractéristiques :**
- ✅ Base PostgreSQL locale (Docker ou installation)
- ✅ Données fictives/mock
- ✅ Debug activé
- ✅ CORS permissif
- ✅ Logs verbeux

## 🧪 Environnement STAGING

**Utilisation :** Tests pré-production, validation des fonctionnalités

```bash
# Configuration
DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com
DB_PORT=25060
DB_NAME=chatworld_staging
DB_USER=doadmin
DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR
DB_SSL=require

# Activation
npm run env:staging
npm run dev:staging
```

**Caractéristiques :**
- ☁️ Base DigitalOcean dédiée aux tests
- 📊 Données fictives ou anonymisées
- 🔒 Sécurité intermédiaire
- 📋 Logs d'information
- 🌐 URLs de staging

## 🚀 Environnement PRODUCTION

**Utilisation :** Utilisateurs finaux, données réelles

```bash
# Configuration
DB_HOST=chatworld-do-user-27051606-0.k.db.ondigitalocean.com
DB_PORT=25060
DB_NAME=defaultdb
DB_USER=doadmin
DB_PASSWORD=AVNS_cu3LdokVP2Do3_p3fUR
DB_SSL=require

# Activation
npm run env:production
npm start
```

**Caractéristiques :**
- ☁️ Base DigitalOcean production
- 👥 Données réelles des utilisateurs
- 🔒 Sécurité maximale
- ⚠️ Logs d'erreurs uniquement
- 🌐 URLs de production

## 🔄 Workflow recommandé

### 1. Développement quotidien
```bash
npm run env:local    # Basculer vers local
npm run dev          # Démarrer le serveur
```

### 2. Tests pré-production
```bash
npm run env:staging  # Basculer vers staging
npm run dev          # Tester avec données staging
```

### 3. Déploiement production
```bash
npm run env:production  # Basculer vers production
npm start              # Démarrer en production
```

## 🛡️ Sécurité

### Données sensibles
- **LOCAL :** Aucune donnée sensible
- **STAGING :** Données anonymisées uniquement
- **PRODUCTION :** Données réelles chiffrées

### Variables d'environnement
- Chaque environnement a ses propres secrets
- Clés JWT distinctes par environnement
- Buckets S3 séparés

### Accès base de données
- **LOCAL :** Accès libre
- **STAGING :** IP restreinte
- **PRODUCTION :** IP restreinte + VPN

## 🚨 Résolution de problèmes

### Problème de connexion DigitalOcean

```bash
# 1. Diagnostic complet
npm run db:diagnose

# 2. Vérifier l'environnement actuel
npm run env:list

# 3. Tester la connexion
npm run db:test
```

### Erreur "ECONNRESET"
1. Vérifiez que votre IP est dans les "Trusted Sources" DigitalOcean
2. Ajoutez votre IP publique dans le dashboard DigitalOcean
3. Attendez 1-2 minutes pour la propagation

### Variables d'environnement manquantes
```bash
# Valider la configuration
npm run env:validate local
npm run env:validate staging
npm run env:validate production
```

## 📊 Monitoring

### Logs par environnement
- **LOCAL :** `DEBUG_MODE=true` - Tous les logs
- **STAGING :** `LOG_LEVEL=info` - Logs informatifs
- **PRODUCTION :** `LOG_LEVEL=error` - Erreurs uniquement

### Métriques
- Temps de réponse des API
- Utilisation base de données
- Erreurs de connexion

## 🔮 Évolutions futures

- [ ] Environnement de développement partagé
- [ ] Tests automatisés par environnement
- [ ] Monitoring avancé avec alertes
- [ ] Backup automatique staging/production
- [ ] CI/CD avec déploiement automatique

---

**📞 Support :** Pour toute question sur l'architecture, consultez ce document ou contactez l'équipe technique.