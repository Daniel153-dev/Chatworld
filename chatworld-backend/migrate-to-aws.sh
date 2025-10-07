#!/bin/bash

# =============================================================================
# CHATWORLD - MIGRATION LOCAL → AWS RDS
# =============================================================================
# Script automatique de migration de la base locale vers AWS
# =============================================================================

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
LOCAL_DB="postgresql://postgres:danielnitha2000@localhost:5432/chatworld"
AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo -e "${BLUE}╔═══════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║                                                                       ║${NC}"
echo -e "${BLUE}║           CHATWORLD - MIGRATION LOCAL → AWS RDS                       ║${NC}"
echo -e "${BLUE}║                                                                       ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Créer le dossier de backup
mkdir -p "$BACKUP_DIR"

# Fonction de confirmation
confirm() {
    read -p "$(echo -e ${YELLOW}$1 ${NC}[y/N]: )" -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}❌ Opération annulée${NC}"
        exit 1
    fi
}

# Étape 1 : Vérification de la connexion
echo -e "${BLUE}🔍 Étape 1/6 : Vérification des connexions${NC}"
echo ""

echo -e "${YELLOW}Vérification connexion LOCAL...${NC}"
if psql "$LOCAL_DB" -c "SELECT 1;" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Connexion LOCAL OK${NC}"
else
    echo -e "${RED}❌ Impossible de se connecter à la base locale${NC}"
    echo -e "${RED}Vérifiez que PostgreSQL est démarré : sudo service postgresql status${NC}"
    exit 1
fi

echo -e "${YELLOW}Vérification connexion AWS RDS...${NC}"
if psql "$AWS_DB" -c "SELECT 1;" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Connexion AWS OK${NC}"
else
    echo -e "${RED}❌ Impossible de se connecter à AWS RDS${NC}"
    echo -e "${RED}Vérifiez:${NC}"
    echo -e "${RED}  1. Votre IP est dans AWS Security Groups${NC}"
    echo -e "${RED}  2. Les credentials sont corrects${NC}"
    echo -e "${RED}  3. Votre connexion internet${NC}"
    exit 1
fi

echo ""

# Étape 2 : Affichage des statistiques
echo -e "${BLUE}📊 Étape 2/6 : Statistiques des bases${NC}"
echo ""

echo -e "${YELLOW}Base LOCALE (chatworld):${NC}"
psql "$LOCAL_DB" -c "
SELECT
  'utilisateurs' as table_name, COUNT(*) as count FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'videos', COUNT(*) FROM videos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL SELECT 'stories', COUNT(*) FROM stories
UNION ALL SELECT 'followers', COUNT(*) FROM followers
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
ORDER BY table_name;" 2>/dev/null || echo "Aucune donnée"

echo ""
echo -e "${YELLOW}Base AWS (postgres):${NC}"
psql "$AWS_DB" -c "
SELECT
  'utilisateurs' as table_name, COUNT(*) as count FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'videos', COUNT(*) FROM videos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL SELECT 'stories', COUNT(*) FROM stories
UNION ALL SELECT 'followers', COUNT(*) FROM followers
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
ORDER BY table_name;" 2>/dev/null || echo "Aucune donnée"

echo ""

# Confirmation
confirm "⚠️  Voulez-vous continuer la migration ?"

# Étape 3 : Backup AWS actuel
echo ""
echo -e "${BLUE}📦 Étape 3/6 : Backup de AWS RDS actuel${NC}"
echo ""

BACKUP_AWS="$BACKUP_DIR/backup_aws_$TIMESTAMP.sql"
echo -e "${YELLOW}Création du backup : $BACKUP_AWS${NC}"

if pg_dump "$AWS_DB" --no-sync > "$BACKUP_AWS" 2>/dev/null; then
    echo -e "${GREEN}✅ Backup AWS créé avec succès${NC}"
    echo -e "   Fichier : $BACKUP_AWS"
else
    echo -e "${YELLOW}⚠️  Backup AWS ignoré (base vide ou incompatibilité version)${NC}"
fi

# Étape 4 : Export de la base locale
echo ""
echo -e "${BLUE}📤 Étape 4/6 : Export de la base locale${NC}"
echo ""

EXPORT_FILE="$BACKUP_DIR/local_export_$TIMESTAMP.sql"
echo -e "${YELLOW}Export de chatworld vers $EXPORT_FILE${NC}"

if pg_dump "$LOCAL_DB" --no-owner --no-acl -f "$EXPORT_FILE" 2>/dev/null; then
    echo -e "${GREEN}✅ Export local créé avec succès${NC}"
    FILE_SIZE=$(du -h "$EXPORT_FILE" | cut -f1)
    echo -e "   Fichier : $EXPORT_FILE ($FILE_SIZE)"
else
    echo -e "${RED}❌ Erreur lors de l'export local${NC}"
    exit 1
fi

# Dernière confirmation
echo ""
confirm "⚠️  ATTENTION : Les données AWS vont être remplacées. Continuer ?"

# Étape 5 : Import vers AWS RDS
echo ""
echo -e "${BLUE}📥 Étape 5/6 : Import vers AWS RDS${NC}"
echo ""

echo -e "${YELLOW}Import en cours... (cela peut prendre quelques minutes)${NC}"

if psql "$AWS_DB" -f "$EXPORT_FILE" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Import vers AWS terminé avec succès${NC}"
else
    echo -e "${RED}❌ Erreur lors de l'import vers AWS${NC}"
    echo -e "${RED}Le backup est disponible : $BACKUP_AWS${NC}"
    echo -e "${RED}Pour restaurer : psql \"\$AWS_DB\" -f $BACKUP_AWS${NC}"
    exit 1
fi

# Étape 6 : Vérification
echo ""
echo -e "${BLUE}🔍 Étape 6/6 : Vérification de la migration${NC}"
echo ""

echo -e "${YELLOW}Comptage des enregistrements après migration:${NC}"
echo ""

echo -e "${GREEN}AWS RDS (après migration):${NC}"
psql "$AWS_DB" -c "
SELECT
  'utilisateurs' as table_name, COUNT(*) as count FROM utilisateurs
UNION ALL SELECT 'photos', COUNT(*) FROM photos
UNION ALL SELECT 'videos', COUNT(*) FROM videos
UNION ALL SELECT 'messages', COUNT(*) FROM messages
UNION ALL SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL SELECT 'stories', COUNT(*) FROM stories
UNION ALL SELECT 'followers', COUNT(*) FROM followers
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
ORDER BY table_name;"

echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                                                                       ║${NC}"
echo -e "${GREEN}║                    🎉 MIGRATION TERMINÉE !                            ║${NC}"
echo -e "${GREEN}║                                                                       ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${GREEN}✅ Données migrées avec succès vers AWS RDS${NC}"
echo ""
echo -e "${BLUE}📁 Fichiers créés:${NC}"
echo -e "   Backup AWS  : $BACKUP_AWS"
echo -e "   Export Local: $EXPORT_FILE"
echo ""
echo -e "${YELLOW}💡 Prochaines étapes:${NC}"
echo -e "   1. Testez votre application en mode production"
echo -e "   2. Vérifiez que tout fonctionne correctement"
echo -e "   3. Conservez les backups pendant quelques jours"
echo ""
echo -e "${BLUE}🚀 Pour démarrer en production:${NC}"
echo -e "   ENV_SWITCH_CONFIRM=yes npm run env:prod"
echo -e "   npm start"
echo ""
