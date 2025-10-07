# 📦 Migration Base de Données Local → AWS RDS

## Guide Complet de Migration

---

## 🎯 Objectif

Migrer toutes les données de votre base locale `chatworld_dev` vers AWS RDS `postgres`

---

## ⚠️ IMPORTANT : Backup Avant Migration

```bash
# 1. Backup de la base AWS ACTUELLE (sécurité)
pg_dump "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" > backup_aws_avant_migration.sql

# 2. Backup de la base locale
pg_dump -h localhost -U postgres -d chatworld_dev > backup_local.sql
```

---

## 📋 Méthode 1 : Dump & Restore (Recommandée)

### Étape 1 : Export de la base locale

```bash
# Dump de toute la base locale
pg_dump -h localhost -U postgres -d chatworld_dev \
  --no-owner --no-acl \
  -f chatworld_local_export.sql
```

### Étape 2 : Import vers AWS RDS

```bash
# Import dans AWS RDS
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" \
  -f chatworld_local_export.sql
```

### Étape 3 : Vérification

```bash
# Compter les enregistrements sur local
psql -h localhost -U postgres -d chatworld_dev -c "
SELECT 'utilisateurs' as table_name, COUNT(*) FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations;"

# Compter les enregistrements sur AWS
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "
SELECT 'utilisateurs' as table_name, COUNT(*) FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations;"
```

---

## 📋 Méthode 2 : Table par Table (Plus contrôlée)

### Export Tables

```bash
# Utilisateurs
pg_dump -h localhost -U postgres -d chatworld_dev -t utilisateurs \
  --no-owner --no-acl -f utilisateurs.sql

# Photos
pg_dump -h localhost -U postgres -d chatworld_dev -t photos \
  --no-owner --no-acl -f photos.sql

# Messages
pg_dump -h localhost -U postgres -d chatworld_dev -t messages \
  --no-owner --no-acl -f messages.sql

# Conversations
pg_dump -h localhost -U postgres -d chatworld_dev -t conversations \
  --no-owner --no-acl -f conversations.sql

# Stories
pg_dump -h localhost -U postgres -d chatworld_dev -t stories \
  --no-owner --no-acl -f stories.sql

# Videos
pg_dump -h localhost -U postgres -d chatworld_dev -t videos \
  --no-owner --no-acl -f videos.sql

# Followers
pg_dump -h localhost -U postgres -d chatworld_dev -t followers \
  --no-owner --no-acl -f followers.sql

# Notifications
pg_dump -h localhost -U postgres -d chatworld_dev -t notifications \
  --no-owner --no-acl -f notifications.sql
```

### Import vers AWS

```bash
# URL de connexion AWS
AWS_URL="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"

# Import dans l'ordre (respecter les foreign keys)
psql "$AWS_URL" -f utilisateurs.sql
psql "$AWS_URL" -f photos.sql
psql "$AWS_URL" -f videos.sql
psql "$AWS_URL" -f conversations.sql
psql "$AWS_URL" -f messages.sql
psql "$AWS_URL" -f stories.sql
psql "$AWS_URL" -f followers.sql
psql "$AWS_URL" -f notifications.sql
```

---

## 📋 Méthode 3 : Script de Migration Automatique

Créons un script de migration :

```bash
#!/bin/bash

# Configuration
LOCAL_DB="postgresql://postgres:danielnitha2000@localhost:5432/chatworld_dev"
AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"

echo "🚀 Début de la migration Local → AWS RDS"
echo ""

# 1. Backup AWS actuel
echo "📦 Backup de AWS RDS actuel..."
pg_dump "$AWS_DB" > "backup_aws_$(date +%Y%m%d_%H%M%S).sql"
echo "✅ Backup AWS créé"
echo ""

# 2. Export local
echo "📤 Export de la base locale..."
pg_dump "$LOCAL_DB" --no-owner --no-acl -f local_export.sql
echo "✅ Export local créé"
echo ""

# 3. Import vers AWS
echo "📥 Import vers AWS RDS..."
psql "$AWS_DB" -f local_export.sql
echo "✅ Import terminé"
echo ""

# 4. Vérification
echo "🔍 Vérification des données..."
echo ""
echo "Local:"
psql "$LOCAL_DB" -c "SELECT COUNT(*) as total_utilisateurs FROM utilisateurs;"
echo ""
echo "AWS:"
psql "$AWS_DB" -c "SELECT COUNT(*) as total_utilisateurs FROM utilisateurs;"
echo ""

echo "🎉 Migration terminée!"
```

---

## 🔧 Commandes Pratiques

### Voir les tables locales
```bash
psql -h localhost -U postgres -d chatworld_dev -c "\dt"
```

### Voir les tables AWS
```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\dt"
```

### Compter tous les enregistrements

**Local:**
```bash
psql -h localhost -U postgres -d chatworld_dev -c "
SELECT 
  (SELECT COUNT(*) FROM utilisateurs) as utilisateurs,
  (SELECT COUNT(*) FROM photos) as photos,
  (SELECT COUNT(*) FROM messages) as messages,
  (SELECT COUNT(*) FROM conversations) as conversations,
  (SELECT COUNT(*) FROM stories) as stories,
  (SELECT COUNT(*) FROM videos) as videos,
  (SELECT COUNT(*) FROM followers) as followers,
  (SELECT COUNT(*) FROM notifications) as notifications;"
```

**AWS:**
```bash
npm run db:prod-counts
```

---

## ⚠️ Points d'Attention

### 1. Foreign Keys
Les tables doivent être importées dans l'ordre :
1. `utilisateurs` (table principale)
2. `photos`, `videos` (dépendent de utilisateurs)
3. `conversations` (dépend de utilisateurs)
4. `messages` (dépend de conversations et utilisateurs)
5. `stories`, `followers`, `notifications`

### 2. Conflits d'ID
Si AWS a déjà des données, utilisez :
```bash
pg_dump -h localhost -U postgres -d chatworld_dev \
  --data-only \
  --disable-triggers \
  --no-owner --no-acl \
  -f data_only.sql
```

### 3. Séquences
Après l'import, réinitialisez les séquences :
```sql
-- Sur AWS RDS
SELECT setval('utilisateurs_id_seq', (SELECT MAX(id) FROM utilisateurs));
SELECT setval('photos_id_seq', (SELECT MAX(id) FROM photos));
-- etc...
```

---

## 📊 Checklist de Migration

Avant la migration :
- [ ] Backup AWS actuel créé
- [ ] Backup local créé
- [ ] Votre IP est dans AWS Security Groups
- [ ] Connexion AWS testée

Pendant la migration :
- [ ] Export local réussi
- [ ] Import AWS réussi
- [ ] Aucune erreur dans les logs

Après la migration :
- [ ] Compter les enregistrements (local vs AWS)
- [ ] Tester une connexion utilisateur
- [ ] Vérifier les photos/médias
- [ ] Tester l'application en prod

---

## 🚨 Rollback (En cas de problème)

```bash
# Restaurer le backup AWS
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -f backup_aws_YYYYMMDD_HHMMSS.sql
```

---

## 🎯 Migration Rapide (Une ligne)

```bash
# Tout en une commande
pg_dump -h localhost -U postgres -d chatworld_dev --no-owner --no-acl | \
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

---

## 📞 Support

En cas de problème :
1. Vérifiez les logs d'erreur
2. Vérifiez AWS Security Groups
3. Testez la connexion : `psql "$AWS_URL" -c "SELECT 1;"`
4. Utilisez le backup pour restaurer

---

**Date** : 2025-10-07
**Version** : 1.0.0
