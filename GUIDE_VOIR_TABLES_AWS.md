# 📊 Guide Complet : Voir Toutes les Tables dans AWS RDS

## 🎯 Guide Rapide - 3 Méthodes

---

## ✅ Méthode 1 : Commandes NPM (Le Plus Simple)

### Voir toutes les tables
```bash
cd chatworld-backend
npm run db:prod-tables
```

**Résultat :** Liste de toutes les 28 tables dans AWS RDS

### Compter les enregistrements
```bash
npm run db:prod-counts
```

**Résultat :** Nombre d'enregistrements par table

---

## ✅ Méthode 2 : Script Bash Dédié (Recommandé)

### Utiliser le script view-aws-tables.sh

```bash
cd chatworld-backend
./view-aws-tables.sh
```

**Ce script affiche :**
- 📋 Liste complète des tables
- 📊 Comptage des données
- 🎨 Format visuel agréable

---

## ✅ Méthode 3 : Commande psql Directe

### A. Lister toutes les tables

```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\dt"
```

### B. Voir la structure d'une table spécifique

```bash
# Structure de la table utilisateurs
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\d utilisateurs"

# Structure de la table photos
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\d photos"

# Structure de la table messages
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\d messages"
```

### C. Compter les enregistrements d'une table

```bash
# Compter les utilisateurs
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT COUNT(*) FROM utilisateurs;"

# Compter les photos
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT COUNT(*) FROM photos;"
```

### D. Voir le contenu d'une table

```bash
# Voir les 10 premiers utilisateurs
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT * FROM utilisateurs LIMIT 10;"

# Voir les photos récentes
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT id, titre, created_at FROM photos ORDER BY created_at DESC LIMIT 10;"
```

---

## 🔧 Méthode 4 : Connexion Interactive psql

### Entrer en mode interactif

```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

### Une fois connecté, utilisez ces commandes :

```sql
-- Lister toutes les tables
\dt

-- Voir la structure d'une table
\d utilisateurs
\d photos

-- Lister tous les schémas
\dn

-- Lister toutes les bases de données
\l

-- Voir les index d'une table
\di

-- Quitter
\q
```

### Exemples de requêtes SQL :

```sql
-- Compter tous les enregistrements
SELECT 'utilisateurs' as table_name, COUNT(*) FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'videos', COUNT(*) FROM videos
UNION ALL SELECT 'messages', COUNT(*) FROM messages;

-- Voir les utilisateurs
SELECT id, nom, prenom, email, created_at FROM utilisateurs;

-- Statistiques globales
SELECT
  (SELECT COUNT(*) FROM utilisateurs) as total_utilisateurs,
  (SELECT COUNT(*) FROM photos) as total_photos,
  (SELECT COUNT(*) FROM videos) as total_videos,
  (SELECT COUNT(*) FROM messages) as total_messages;
```

---

## 📊 Liste Complète de Vos Tables AWS RDS

Voici les **28 tables** présentes dans votre base AWS RDS :

### Tables Principales
1. **utilisateurs** - Gestion des utilisateurs (2 actuellement)
2. **photos** - Photos partagées
3. **videos** - Vidéos partagées
4. **messages** - Messages entre utilisateurs
5. **conversations** - Conversations privées
6. **stories** - Stories éphémères
7. **notifications** - Notifications push

### Tables de Relations
8. **followers** - Système de suivi
9. **blocages** - Utilisateurs bloqués
10. **user_relations** - Relations entre utilisateurs
11. **profile_views** - Vues de profils

### Tables d'Interactions
12. **commentaires** - Commentaires sur photos/vidéos
13. **votes** - Système de votes/likes
14. **photo_ratings** - Notes des photos
15. **photo_reports** - Signalements de photos
16. **video_reports** - Signalements de vidéos
17. **video_shares** - Partages de vidéos

### Tables de Collaboration
18. **collaboration_requests** - Demandes de collaboration
19. **offres_collaboration** - Offres de collaboration
20. **interets_collaboration** - Centres d'intérêt
21. **photo_collaboration_requests** - Demandes photo collaboration

### Tables E-commerce
22. **products** - Produits/services
23. **produit_interet** - Intérêts produits

### Tables Techniques
24. **presence** - Statut en ligne/hors ligne
25. **typing_status** - Indicateur de frappe
26. **unread_counts** - Compteurs non lus
27. **push_tokens** - Tokens notifications push
28. **user_devices** - Appareils utilisateurs

---

## 🔍 Requêtes Utiles Préfabriquées

### Comptage Complet de Toutes les Tables

```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "
SELECT 'utilisateurs' as table_name, COUNT(*) as count FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'videos', COUNT(*) FROM videos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL SELECT 'stories', COUNT(*) FROM stories
UNION ALL SELECT 'followers', COUNT(*) FROM followers
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'commentaires', COUNT(*) FROM commentaires
UNION ALL SELECT 'blocages', COUNT(*) FROM blocages
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'collaboration_requests', COUNT(*) FROM collaboration_requests
UNION ALL SELECT 'push_tokens', COUNT(*) FROM push_tokens
ORDER BY count DESC, table_name;
"
```

### Voir les Derniers Utilisateurs Créés

```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT id, nom, prenom, email, created_at FROM utilisateurs ORDER BY created_at DESC LIMIT 10;"
```

### Statistiques Globales

```bash
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "
SELECT
  'UTILISATEURS' as categorie, COUNT(*) as total FROM utilisateurs
UNION ALL SELECT 'CONTENU', (SELECT COUNT(*) FROM photos) + (SELECT COUNT(*) FROM videos)
UNION ALL SELECT 'MESSAGES', COUNT(*) FROM messages
UNION ALL SELECT 'INTERACTIONS', (SELECT COUNT(*) FROM commentaires) + (SELECT COUNT(*) FROM votes);
"
```

---

## 🎨 Script Bash Personnalisé (Avancé)

Créez un fichier `aws-db-explorer.sh` :

```bash
#!/bin/bash

AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║         AWS RDS DATABASE EXPLORER - CHATWORLD                  ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

while true; do
    echo "Choisissez une option :"
    echo "  1. Lister toutes les tables"
    echo "  2. Compter les enregistrements"
    echo "  3. Voir les utilisateurs"
    echo "  4. Structure d'une table"
    echo "  5. Requête personnalisée"
    echo "  0. Quitter"
    echo ""
    read -p "Votre choix : " choice

    case $choice in
        1)
            echo ""
            psql "$AWS_DB" -c "\dt"
            ;;
        2)
            echo ""
            psql "$AWS_DB" -c "
            SELECT 'utilisateurs' as table, COUNT(*) FROM utilisateurs
            UNION ALL SELECT 'photos', COUNT(*) FROM photos
            UNION ALL SELECT 'videos', COUNT(*) FROM videos
            UNION ALL SELECT 'messages', COUNT(*) FROM messages
            ORDER BY COUNT DESC;"
            ;;
        3)
            echo ""
            psql "$AWS_DB" -c "SELECT id, nom, prenom, email FROM utilisateurs LIMIT 20;"
            ;;
        4)
            read -p "Nom de la table : " table_name
            echo ""
            psql "$AWS_DB" -c "\d $table_name"
            ;;
        5)
            read -p "Votre requête SQL : " query
            echo ""
            psql "$AWS_DB" -c "$query"
            ;;
        0)
            echo "Au revoir!"
            exit 0
            ;;
        *)
            echo "Option invalide"
            ;;
    esac

    echo ""
    echo "─────────────────────────────────────────────────────────────"
    echo ""
done
```

### Utilisation :
```bash
chmod +x aws-db-explorer.sh
./aws-db-explorer.sh
```

---

## 📱 Via Interface Graphique

### Option 1 : AWS Console (Interface Web)

1. **AWS Console** → https://console.aws.amazon.com/rds/
2. **Région** : `eu-north-1` (Stockholm)
3. **Bases de données** → Cliquez sur `chatworld`
4. Onglet **"Query Editor"** (Éditeur de requêtes)
5. Exécutez vos requêtes SQL

### Option 2 : DBeaver (Application Desktop)

1. Téléchargez **DBeaver** : https://dbeaver.io/download/
2. Créez une nouvelle connexion PostgreSQL :
   - Host : `chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com`
   - Port : `5432`
   - Database : `postgres`
   - Username : `postgres`
   - Password : `rReVAhX0Ygfok4Z1Fj2l`
   - SSL : Activé
3. Explorez visuellement vos tables

### Option 3 : pgAdmin (Interface Web/Desktop)

1. Téléchargez **pgAdmin** : https://www.pgadmin.org/download/
2. Ajoutez un nouveau serveur avec les mêmes credentials
3. Interface graphique complète pour explorer les données

---

## 🚀 Commandes Alias (Pour Gagner du Temps)

Ajoutez ces alias dans votre `~/.bashrc` ou `~/.zshrc` :

```bash
# Alias AWS RDS
alias aws-tables='psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "\dt"'

alias aws-counts='psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT '\''utilisateurs'\'' as table, COUNT(*) FROM utilisateurs UNION ALL SELECT '\''photos'\'', COUNT(*) FROM photos;"'

alias aws-users='psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require" -c "SELECT * FROM utilisateurs LIMIT 10;"'

alias aws-db='psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"'
```

Rechargez votre terminal :
```bash
source ~/.bashrc  # ou source ~/.zshrc
```

Utilisez-les :
```bash
aws-tables    # Liste des tables
aws-counts    # Comptage
aws-users     # Voir les utilisateurs
aws-db        # Connexion interactive
```

---

## 📊 État Actuel de Votre Base AWS RDS

### Résumé :
- ✅ **28 tables** créées avec succès
- ✅ **2 utilisateurs** migrés
- ✅ **Structure complète** prête pour production
- ✅ **Connexion publique** activée
- ✅ **Security Group** configuré (102.244.98.57/32)

### Données Actuelles :
| Table          | Enregistrements |
|----------------|-----------------|
| utilisateurs   | 2               |
| photos         | 0               |
| videos         | 0               |
| messages       | 0               |
| conversations  | 0               |
| stories        | 0               |
| followers      | 0               |
| notifications  | 0               |

---

## 🔐 Sécurité

### ⚠️ IMPORTANT : Protection de l'URL de Connexion

L'URL contient votre mot de passe. **Ne la partagez JAMAIS publiquement !**

Pour plus de sécurité, créez une variable d'environnement :

```bash
# Dans votre ~/.bashrc ou ~/.zshrc
export AWS_RDS_URL="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

Utilisez-la ensuite :
```bash
psql "$AWS_RDS_URL" -c "\dt"
```

---

## 📚 Ressources Supplémentaires

### Documentation PostgreSQL
- Commandes psql : https://www.postgresql.org/docs/current/app-psql.html
- Requêtes SQL : https://www.postgresql.org/docs/current/tutorial-sql.html

### Documentation AWS RDS
- RDS PostgreSQL : https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html

---

## 🎯 Résumé des Commandes Essentielles

```bash
# 1. VOIR TOUTES LES TABLES (Méthode la plus simple)
npm run db:prod-tables

# 2. COMPTER LES DONNÉES
npm run db:prod-counts

# 3. SCRIPT COMPLET
./view-aws-tables.sh

# 4. CONNEXION INTERACTIVE
psql "postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

---

**Date** : 2025-10-07
**Version** : 1.0.0
**Statut** : ✅ AWS RDS Opérationnel - 28 Tables Actives
