#!/bin/bash

# Migration automatique SANS confirmation
LOCAL_DB="postgresql://postgres:danielnitha2000@localhost:5432/chatworld"
AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
EXPORT_FILE="$BACKUP_DIR/local_export_$TIMESTAMP.sql"

echo "🚀 CHATWORLD - Migration LOCAL → AWS RDS"
echo ""

# Export local
echo "📤 Export de la base locale..."
if pg_dump "$LOCAL_DB" --no-owner --no-acl -f "$EXPORT_FILE" 2>/dev/null; then
    FILE_SIZE=$(du -h "$EXPORT_FILE" | cut -f1)
    echo "✅ Export créé: $EXPORT_FILE ($FILE_SIZE)"
else
    echo "❌ Erreur lors de l'export"
    exit 1
fi

# Import vers AWS
echo ""
echo "📥 Import vers AWS RDS..."
if psql "$AWS_DB" -f "$EXPORT_FILE" 2>&1 | grep -v "^$" | head -20; then
    echo ""
    echo "✅ Import terminé"
else
    echo "❌ Erreur lors de l'import"
    exit 1
fi

# Vérification
echo ""
echo "🔍 Vérification..."
psql "$AWS_DB" -c "SELECT 'utilisateurs' as table, COUNT(*) FROM utilisateurs UNION ALL SELECT 'photos', COUNT(*) FROM photos;"

echo ""
echo "🎉 MIGRATION TERMINÉE !"
