# 🚀 ChatWorld - Quick Start Guide

## Architecture Hybride Dev/Prod

> Démarrez en 5 minutes avec une isolation complète entre développement et production

---

## 📦 Installation

```bash
# 1. Installer les dépendances
cd chatworld-backend
npm install

# 2. Créer la base de données locale
createdb chatworld_dev

# Ou avec Docker:
docker run --name chatworld-postgres \
  -e POSTGRES_DB=chatworld_dev \
  -e POSTGRES_PASSWORD=danielnitha2000 \
  -p 5432:5432 \
  -d postgres:15
```

---

## 🛠️ Développement Local (Mode par défaut)

```bash
# Étape 1: Activer l'environnement dev
npm run env:dev

# Étape 2: Générer des données fictives
npm run seed:dev

# Étape 3: Démarrer le serveur
npm run dev
```

**Vous êtes prêt !** Le serveur tourne sur `http://localhost:3001`

### Credentials de test:
- **Username**: Voir dans la console après `npm run seed:dev`
- **Password**: `dev123456` (même pour tous les utilisateurs en dev)

---

## 🚀 Production

```bash
# ⚠️ ATTENTION: Données réelles!

# Étape 1: Activer l'environnement production
ENV_SWITCH_CONFIRM=yes npm run env:prod

# Étape 2: Vérifier la configuration
npm run env:status

# Étape 3: Démarrer le serveur
npm start
```

---

## 📋 Commandes Essentielles

### Gestion des Environnements

```bash
npm run env:dev          # Basculer en développement
npm run env:prod         # Basculer en production (nécessite confirmation)
npm run env:status       # Afficher l'environnement actuel
npm run env:validate     # Valider la configuration
```

### Données de Développement

```bash
npm run seed:dev         # Générer données fictives
npm run seed:clean       # Nettoyer et regénérer
```

### Démarrage

```bash
npm run dev              # Mode développement (avec auto-reload)
npm start                # Mode production
```

---

## 🏗️ Architecture

```
Development (chatworld_dev)    Production (chatworld_prod)
├─ PostgreSQL Local            ├─ AWS RDS PostgreSQL
├─ Données fictives            ├─ Données réelles
├─ localhost uniquement        ├─ IP restreintes
└─ Stockage local              └─ Wasabi S3
```

**Isolation totale** : Impossible d'affecter la production depuis le dev !

---

## 🔒 Sécurité AWS (Action Requise!)

### ⚠️ URGENT: Configurer AWS Security Groups

Votre AWS RDS a actuellement une règle dangereuse : `0.0.0.0/0`

**À faire immédiatement:**

1. AWS Console → RDS → chatworld → Security Groups
2. **SUPPRIMER** la règle avec source `0.0.0.0/0`
3. Ajouter votre IP : `VOTRE_IP/32` sur port `5432`

**Obtenir votre IP:**
```bash
curl ifconfig.me
```

**Guide complet:** [`chatworld-backend/AWS_SECURITY_GUIDE.md`](./chatworld-backend/AWS_SECURITY_GUIDE.md)

---

## 📊 Environnements Comparés

| Caractéristique | Dev 🛠️  | Prod 🚀 |
|----------------|---------|---------|
| Base de données | Local | AWS RDS |
| Données | Fictives | Réelles |
| Accès | localhost | IP restreintes |
| Debug | ✅ Activé | ❌ Désactivé |
| Reset DB | ✅ Sûr | ❌ Dangereux |

---

## 🧪 Vérifier l'Installation

```bash
# 1. Vérifier l'environnement
npm run env:status

# 2. Tester la connexion DB
npm run db:test

# 3. Valider la configuration
npm run env:validate
```

Tout doit être ✅ vert !

---

## 📚 Documentation Complète

- **Architecture détaillée**: [`HYBRID_ARCHITECTURE.md`](./HYBRID_ARCHITECTURE.md)
- **Sécurité AWS**: [`chatworld-backend/AWS_SECURITY_GUIDE.md`](./chatworld-backend/AWS_SECURITY_GUIDE.md)
- **Configuration Dev**: [`chatworld-backend/.env.local`](./chatworld-backend/.env.local)
- **Configuration Prod**: [`chatworld-backend/.env.production`](./chatworld-backend/.env.production)

---

## 🆘 Problèmes Courants

### "Cannot connect to database"

```bash
# Vérifier PostgreSQL
sudo service postgresql status

# Ou Docker:
docker ps | grep postgres

# Recréer la DB
npm run env:dev
npm run seed:clean
```

### "Wrong environment active"

```bash
npm run env:status   # Vérifier
npm run env:dev      # Réinitialiser
```

### "No data in development"

```bash
npm run seed:clean   # Régénérer tout
```

---

## ✅ Checklist Avant Production

Avant de déployer en production:

- [ ] AWS Security Group configuré (pas de `0.0.0.0/0`)
- [ ] `.env.production` n'est PAS dans git
- [ ] JWT_SECRET changé (clé forte)
- [ ] DB_PASSWORD fort (16+ caractères)
- [ ] SSL/TLS activé
- [ ] Backups automatiques actifs
- [ ] Monitoring CloudWatch configuré

---

## 🎯 Workflow Quotidien

### Développement (99% du temps)

```bash
# Matin
npm run env:dev       # S'assurer qu'on est en dev
npm run dev           # Démarrer le serveur

# Développer en toute sécurité...
# Impossible de toucher la production!

# Si besoin de reset
npm run seed:clean
```

### Déploiement Production

```bash
# 1. Tester en local
npm run env:dev
npm test

# 2. Basculer en prod
ENV_SWITCH_CONFIRM=yes npm run env:prod

# 3. Vérifier
npm run env:status

# 4. Déployer
npm start
```

---

## 🔐 Règles de Sécurité

### ✅ DO

- Toujours développer en local
- Utiliser des données fictives en dev
- Valider l'environnement avant de coder
- Documenter les changements

### ❌ DON'T

- Ne JAMAIS commiter `.env.production`
- Ne JAMAIS tester en production
- Ne JAMAIS utiliser `0.0.0.0/0` en AWS
- Ne JAMAIS partager les credentials prod

---

## 🎓 Ressources

### Scripts Créés

- `env-switch.js` - Gestionnaire d'environnements
- `seed-dev-data.js` - Générateur de données fictives
- `config/database.js` - Configuration multi-env

### Fichiers de Config

- `.env.local` - Configuration développement
- `.env.production` - Configuration production
- `.env` - Fichier actif (copié automatiquement)

---

## 💡 Astuces

### Personnaliser les Données Fictives

```bash
# Générer plus d'utilisateurs
SEED_FAKE_USERS=100 npm run seed:dev

# Générer plus de posts
SEED_FAKE_POSTS=500 npm run seed:dev
```

### Vérifier la DB Production (Lecture seule)

```bash
npm run db:prod-tables   # Lister les tables
npm run db:prod-counts   # Compter les enregistrements
```

### Logs Détaillés

```bash
# En dev: logs automatiques détaillés
npm run dev

# En prod: logs minimaux (erreurs uniquement)
npm start
```

---

## 🌟 Fonctionnalités Clés

✨ **Isolation totale** dev/prod
✨ **Switch automatique** d'environnement
✨ **Données fictives** réalistes
✨ **Sécurité par défaut**
✨ **Documentation complète**
✨ **Scripts NPM simplifiés**
✨ **Validation automatique**
✨ **Monitoring intégré**

---

**Prêt à coder ?** 🚀

```bash
npm run env:dev
npm run seed:dev
npm run dev
```

Bon développement ! 💻✨

---

**Version**: 1.0.0
**Date**: 2025-10-07
**Équipe**: ChatWorld DevOps
