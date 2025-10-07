# 🏗️ ChatWorld Hybrid Architecture

## Architecture Multi-Environnements Professionnelle

> **Isolation complète** entre développement et production, comme les grandes startups

---

## 📐 Vue d'Ensemble de l'Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CHATWORLD HYBRID ARCHITECTURE                 │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────┐         ┌──────────────────────────┐
│   🛠️  DEVELOPMENT ENV     │         │   🚀 PRODUCTION ENV      │
│   (chatworld_dev)        │         │   (chatworld_prod)       │
├──────────────────────────┤         ├──────────────────────────┤
│                          │         │                          │
│  📍 Database:            │         │  📍 Database:            │
│  • PostgreSQL Local      │         │  • AWS RDS PostgreSQL    │
│  • localhost:5432        │         │  • eu-north-1 (Sweden)   │
│  • chatworld_dev         │         │  • SSL/TLS enforced      │
│                          │         │                          │
│  👥 Data:                │         │  👥 Data:                │
│  • Fake users (50+)      │         │  • Real users            │
│  • Generated posts       │         │  • Production content    │
│  • Test messages         │         │  • Real transactions     │
│  • Anonymized data       │         │                          │
│                          │         │  🔒 Security:            │
│  🔓 Access:              │         │  • IP whitelist only     │
│  • localhost only        │         │  • No 0.0.0.0/0          │
│  • No cloud connection   │         │  • Rate limiting         │
│  • Dev team only         │         │  • DDoS protection       │
│                          │         │  • Monitoring active     │
│  💾 Storage:             │         │                          │
│  • Local filesystem      │         │  💾 Storage:             │
│  • ./uploads/dev         │         │  • Wasabi S3 (Prod)      │
│                          │         │  • CDN delivery          │
│  🔧 Debug:               │         │                          │
│  • Full logging          │         │  🔇 Debug:               │
│  • SQL queries shown     │         │  • Error logs only       │
│  • No rate limits        │         │  • No SQL logging        │
│                          │         │  • Full security on      │
└──────────────────────────┘         └──────────────────────────┘
       ↕                                      ↕
   npm run dev                          npm start
```

---

## 🎯 Principes de l'Architecture

### 1. Isolation Totale ✅

```
✓ Bases de données séparées physiquement
✓ Credentials différents par environnement
✓ Aucune connexion croisée possible
✓ Impossible d'affecter la prod depuis le dev
```

### 2. Sécurité par Défaut 🔒

```
✓ Production: Accès ultra-restreint
✓ Development: Local uniquement
✓ Secrets différents par environnement
✓ SSL/TLS en production
```

### 3. Développement Sûr 🛡️

```
✓ Données fictives uniquement
✓ Pas de risque sur vraies données
✓ Tests illimités possibles
✓ Reset facile de la DB
```

### 4. Scalabilité 📈

```
✓ Facile d'ajouter des environnements (staging, etc.)
✓ Architecture cloud-ready
✓ Compatible CI/CD
✓ Monitoring intégré
```

---

## 📂 Structure des Fichiers

```
chatworld-backend/
├── .env                          # Fichier actif (copié depuis .env.*)
├── .env.local                    # 🛠️  Config development
├── .env.production               # 🚀 Config production
├── .env.staging                  # 🔄 Config staging (optionnel)
│
├── env-switch.js                 # 🔧 Gestionnaire d'environnement
├── seed-dev-data.js              # 🌱 Générateur de données fictives
│
├── config/
│   └── database.js               # Configuration DB multi-env
│
├── docs/
│   ├── HYBRID_ARCHITECTURE.md    # Ce fichier
│   └── AWS_SECURITY_GUIDE.md     # Guide sécurité AWS
│
└── package.json                  # Scripts NPM
```

---

## 🚀 Guide de Démarrage Rapide

### Installation Initiale

```bash
# 1. Cloner le projet
git clone <your-repo>
cd chatworld-backend

# 2. Installer les dépendances
npm install

# 3. Créer la base de données locale
createdb chatworld_dev

# Ou avec Docker:
docker run --name chatworld-postgres \
  -e POSTGRES_DB=chatworld_dev \
  -e POSTGRES_PASSWORD=danielnitha2000 \
  -p 5432:5432 \
  -d postgres:15
```

### Configuration Développement

```bash
# 1. Activer l'environnement de développement
node env-switch.js dev

# Ou avec NPM:
npm run env:dev

# 2. Générer des données fictives
npm run seed:dev

# Avec nettoyage complet:
npm run seed:dev -- --clean

# 3. Démarrer le serveur
npm run dev
```

### Configuration Production

```bash
# 1. Activer l'environnement production (avec confirmation)
ENV_SWITCH_CONFIRM=yes node env-switch.js prod

# Ou avec NPM:
npm run env:prod

# 2. Vérifier la configuration
node env-switch.js status

# 3. Démarrer le serveur
npm start
```

---

## 💻 Workflow de Développement

### Développement Local (90% du temps)

```bash
# Étape 1: Basculer en dev
npm run env:dev

# Étape 2: Démarrer le serveur
npm run dev

# Étape 3: Coder en toute sécurité
# • Impossible de toucher la production
# • Données fictives uniquement
# • Reset DB facile si besoin

# Étape 4: Tester vos changements
npm test

# Étape 5: Reset DB si nécessaire
npm run seed:dev -- --clean
```

### Test en Production (Avec précaution)

```bash
# ⚠️ Attention: Données réelles!

# Étape 1: Vérifier que vous êtes autorisé
# • Avez-vous l'accès production?
# • Votre IP est-elle whitelistée?

# Étape 2: Basculer en production
ENV_SWITCH_CONFIRM=yes npm run env:prod

# Étape 3: Vérifier l'environnement
npm run env:status

# Étape 4: Tester prudemment
# • Ne pas modifier les données
# • Logs uniquement
# • Pas de debug actif

# Étape 5: Revenir en dev
npm run env:dev
```

---

## 🔧 Commandes Disponibles

### Gestion des Environnements

```bash
# Lister les environnements disponibles
node env-switch.js list

# Basculer en développement
node env-switch.js dev
npm run env:dev

# Basculer en production (nécessite confirmation)
ENV_SWITCH_CONFIRM=yes node env-switch.js prod
npm run env:prod

# Afficher l'environnement actuel
node env-switch.js status
npm run env:status

# Valider la configuration
node env-switch.js validate
npm run env:validate

# Afficher l'aide
node env-switch.js help
```

### Gestion des Données de Développement

```bash
# Générer des données fictives
npm run seed:dev

# Nettoyer et regénérer
npm run seed:dev -- --clean

# Nombre personnalisé d'utilisateurs
SEED_FAKE_USERS=100 npm run seed:dev
```

### Démarrage des Serveurs

```bash
# Mode développement (avec auto-reload)
npm run dev

# Mode production
npm start

# Avec environnement spécifique
npm run dev:local    # Force local
npm run start:production  # Force production
```

---

## 🔐 Configuration des Environnements

### Development (.env.local)

```bash
# Environnement
NODE_ENV=development
ENVIRONMENT=development
DB_ENVIRONMENT=chatworld_dev

# Base de données locale
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chatworld_dev
DB_USER=postgres
DB_PASSWORD=danielnitha2000
DB_SSL=false

# JWT (clés de dev)
JWT_SECRET=chatworld_dev_secret_key_local_only_NOT_FOR_PRODUCTION
JWT_EXPIRES_IN=24h

# Stockage local
USE_LOCAL_STORAGE=true
LOCAL_STORAGE_PATH=./uploads/dev

# Debug activé
DEBUG_MODE=true
LOG_LEVEL=debug
ENABLE_SQL_LOGGING=true
```

### Production (.env.production)

```bash
# Environnement
NODE_ENV=production
ENVIRONMENT=production
DB_ENVIRONMENT=chatworld_prod

# Base de données AWS RDS
DB_HOST=chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=<STRONG_PRODUCTION_PASSWORD>
DB_SSL=require

# JWT (clés de production)
JWT_SECRET=<STRONG_64_CHAR_RANDOM_SECRET>
JWT_EXPIRES_IN=7d

# Stockage Wasabi S3
WASABI_BUCKET_NAME=photoprofil
WASABI_REGION=eu-west-2

# Sécurité maximale
DEBUG_MODE=false
LOG_LEVEL=error
ENABLE_RATE_LIMITING=true
ENABLE_DDOS_PROTECTION=true
```

---

## 📊 Comparaison des Environnements

| Caractéristique         | Development 🛠️           | Production 🚀            |
|-------------------------|-------------------------|-------------------------|
| **Base de données**     | PostgreSQL local        | AWS RDS PostgreSQL      |
| **Localisation**        | localhost               | eu-north-1 (Stockholm)  |
| **Données**             | Fictives/Anonymisées    | Réelles utilisateurs    |
| **Accès**               | localhost uniquement    | IP whitelistées         |
| **SSL/TLS**             | Non requis              | Obligatoire             |
| **Debug**               | Activé                  | Désactivé               |
| **Logs**                | Détaillés (SQL visible) | Erreurs uniquement      |
| **Rate limiting**       | Désactivé               | Activé                  |
| **Stockage**            | Filesystem local        | Wasabi S3               |
| **Reset DB**            | ✅ Facile et sûr        | ❌ Dangereux            |
| **Tests destructifs**   | ✅ Autorisé             | ❌ Interdit             |
| **Credentials**         | Simples (dev)           | Complexes (secrets)     |
| **Monitoring**          | Basique                 | CloudWatch complet      |
| **Backups**             | Non nécessaire          | Automatiques (30j)      |

---

## 🔒 Sécurité

### Règles de Sécurité

#### Development ✅

```
✓ Données fictives uniquement
✓ Pas de connexion externe
✓ Pas de risque pour la production
✓ Credentials simples acceptables
✓ Commits de config permis (.env.local)
```

#### Production ⚠️

```
⚠️ Données réelles - ATTENTION!
⚠️ Accès IP restreint uniquement
⚠️ SSL/TLS obligatoire
⚠️ Credentials forts requis
⚠️ JAMAIS commiter .env.production
⚠️ Rate limiting actif
⚠️ Monitoring 24/7
```

### Checklist Sécurité Production

Avant de déployer en production:

- [ ] `.env.production` n'est PAS dans git
- [ ] `.gitignore` contient `.env.production`
- [ ] JWT_SECRET est une clé forte aléatoire (64+ caractères)
- [ ] DB_PASSWORD est fort (16+ caractères)
- [ ] AWS Security Group configuré (pas de 0.0.0.0/0)
- [ ] SSL/TLS activé (DB_SSL=require)
- [ ] Rate limiting activé
- [ ] Monitoring CloudWatch actif
- [ ] Backups automatiques configurés (30 jours)
- [ ] Alertes configurées
- [ ] Plan de disaster recovery documenté

---

## 🧪 Tests et Validation

### Tester la Configuration

```bash
# Valider l'environnement actuel
npm run env:validate

# Vérifier la connexion à la base de données
npm run db:test

# Afficher le statut
npm run env:status
```

### Tester la Connexion Production

```bash
# Test de connexion (lecture seule)
psql "postgresql://postgres:PASSWORD@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT version();"

# Vérifier les tables
npm run db:prod-tables

# Compter les enregistrements
npm run db:prod-counts
```

---

## 📈 Monitoring et Maintenance

### Logs de Développement

```bash
# Logs détaillés visibles dans la console
npm run dev

# Logs incluent:
# • Requêtes SQL
# • Temps d'exécution
# • Erreurs détaillées
# • Debug info
```

### Logs de Production

```bash
# Logs minimaux (erreurs uniquement)
# Utiliser CloudWatch pour:
# • Erreurs d'application
# • Requêtes lentes
# • Échecs de connexion
# • Métriques de performance
```

### Métriques à Surveiller

**Development:**
- Performance des requêtes
- Bugs d'application
- Erreurs de logique

**Production:**
- CPU et RAM utilization
- Connexions actives
- Requêtes lentes (>1s)
- Échecs d'authentification
- Taux d'erreur 5xx
- Latence réseau

---

## 🚨 Troubleshooting

### Impossible de se connecter à la DB locale

```bash
# Vérifier que PostgreSQL tourne
sudo service postgresql status

# Ou avec Docker:
docker ps | grep postgres

# Vérifier les credentials
psql -h localhost -U postgres -d chatworld_dev

# Recréer la DB
dropdb chatworld_dev
createdb chatworld_dev
npm run seed:dev
```

### Impossible de se connecter à AWS RDS

```bash
# 1. Vérifier votre IP actuelle
curl ifconfig.me

# 2. Vérifier AWS Security Groups
# AWS Console → RDS → chatworld → Security Groups
# Assurez-vous que votre IP est whitelistée

# 3. Tester la connexion
telnet chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com 5432

# 4. Vérifier SSL
psql "postgresql://postgres:PASSWORD@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

### L'environnement est incorrect

```bash
# Vérifier l'environnement actif
npm run env:status

# Réinitialiser
npm run env:dev  # Pour dev
# ou
ENV_SWITCH_CONFIRM=yes npm run env:prod  # Pour prod

# Valider
npm run env:validate
```

### Les données de dev sont vides

```bash
# Régénérer les données fictives
npm run seed:dev -- --clean

# Vérifier le nombre d'utilisateurs
psql -h localhost -U postgres -d chatworld_dev -c "SELECT COUNT(*) FROM utilisateurs;"
```

---

## 📚 Ressources Supplémentaires

### Documentation Interne

- [`AWS_SECURITY_GUIDE.md`](./chatworld-backend/AWS_SECURITY_GUIDE.md) - Guide complet sécurité AWS
- [`.env.local`](./chatworld-backend/.env.local) - Configuration développement
- [`.env.production`](./chatworld-backend/.env.production) - Configuration production

### Outils Développés

- `env-switch.js` - Gestionnaire d'environnements
- `seed-dev-data.js` - Générateur de données fictives
- `config/database.js` - Configuration multi-environnements

### Références Externes

- [AWS RDS Best Practices](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.html)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/security-checklist.html)
- [12-Factor App Methodology](https://12factor.net/)

---

## 🎓 Bonnes Pratiques

### DO ✅

```
✓ Toujours développer en local (dev)
✓ Utiliser des données fictives en dev
✓ Commiter .env.example mais PAS .env.production
✓ Documenter les changements de config
✓ Tester localement avant prod
✓ Valider l'environnement avant de coder
✓ Utiliser le script de switch
✓ Monitorer la production
✓ Faire des backups réguliers
✓ Avoir un plan de rollback
```

### DON'T ❌

```
❌ Ne JAMAIS commiter .env.production
❌ Ne JAMAIS partager les credentials prod
❌ Ne JAMAIS tester en production
❌ Ne JAMAIS utiliser 0.0.0.0/0 en AWS
❌ Ne JAMAIS réutiliser les secrets entre envs
❌ Ne JAMAIS désactiver SSL en prod
❌ Ne JAMAIS débugger avec des vraies données
❌ Ne JAMAIS modifier la prod sans backup
❌ Ne JAMAIS ignorer les alertes de sécurité
❌ Ne JAMAIS travailler directement sur la prod DB
```

---

## 🆘 Support

### En cas de problème

1. **Vérifier l'environnement**: `npm run env:status`
2. **Valider la config**: `npm run env:validate`
3. **Consulter la documentation**: Ce fichier + AWS_SECURITY_GUIDE.md
4. **Revenir en dev**: `npm run env:dev`
5. **Contacter l'équipe** si le problème persiste

### Contacts d'Urgence

- **Production down**: [Contact DevOps]
- **Sécurité compromise**: [Contact Security Team]
- **Questions architecture**: [Contact Tech Lead]

---

## 📝 Changelog

### Version 1.0.0 (2025-10-07)

- ✨ Architecture hybride complète
- ✨ Gestionnaire d'environnements automatique
- ✨ Générateur de données fictives
- ✨ Guide de sécurité AWS complet
- ✨ Documentation exhaustive
- ✨ Scripts NPM simplifiés
- 🔒 Isolation totale dev/prod
- 🔒 Sécurité renforcée

---

**Architecture maintenue par**: ChatWorld DevOps Team
**Dernière mise à jour**: 2025-10-07
**Version**: 1.0.0
