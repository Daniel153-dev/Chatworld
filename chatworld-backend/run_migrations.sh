#!/bin/bash

# ===================================================================
# Script de migration de la base de données ChatWorld vers DigitalOcean
# ===================================================================

# Variables de connexion DigitalOcean
HOST="chatworld-do-user-27051606-0.k.db.ondigitalocean.com"
PORT="25060"
DATABASE="defaultdb"
USERNAME="doadmin"
PASSWORD="AVNS_cu3LdokVP2Do3_p3fUR"

# Construction de l'URL de connexion
DATABASE_URL="postgresql://${USERNAME}:${PASSWORD}@${HOST}:${PORT}/${DATABASE}?sslmode=require"

echo "🚀 Démarrage de la migration ChatWorld vers DigitalOcean"
echo "📡 Serveur: ${HOST}:${PORT}"
echo "🗄️  Base de données: ${DATABASE}"
echo ""

# Test de connexion
echo "📋 Test de connexion..."
if psql "${DATABASE_URL}" -c "SELECT version();" &>/dev/null; then
    echo "✅ Connexion réussie!"
else
    echo "❌ Échec de connexion à la base de données"
    echo "🔧 Vérifiez que votre adresse IP est dans la whitelist DigitalOcean"
    echo "🌐 Votre adresse IP publique est: $(curl -s ifconfig.me)"
    exit 1
fi

echo ""
echo "🏗️  Exécution du schéma principal..."

# Exécuter le schéma complet
if psql "${DATABASE_URL}" -f "../complete_database_schema.sql"; then
    echo "✅ Schéma principal exécuté avec succès"
else
    echo "⚠️ Certaines parties du schéma ont échoué (normal si déjà existantes)"
fi

echo ""
echo "📁 Exécution des migrations additionnelles..."

# Migrations additionnelles
MIGRATIONS=(
    "migrations/create_story_views_table.sql"
    "migrations/create_video_collaboration_requests.sql"
    "migrations/create_typing_status_table.sql"
    "migrations/add_push_token_to_users.sql"
    "../chatworld-frontend/migrations/notifications_table.sql"
    "../chatworld-frontend/migrations/video_views_table.sql"
)

for migration in "${MIGRATIONS[@]}"; do
    if [ -f "$migration" ]; then
        echo "🔄 Exécution: $migration"
        if psql "${DATABASE_URL}" -f "$migration"; then
            echo "✅ $migration - Succès"
        else
            echo "⚠️ $migration - Échec (peut-être déjà existant)"
        fi
    else
        echo "⚠️ Fichier non trouvé: $migration"
    fi
done

echo ""
echo "🔍 Vérification des tables créées..."
psql "${DATABASE_URL}" -c "
SELECT
    table_name,
    CASE
        WHEN table_type = 'BASE TABLE' THEN '📋 Table'
        WHEN table_type = 'VIEW' THEN '👁️ Vue'
        ELSE table_type
    END as type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
"

echo ""
echo "📊 Statistiques finales..."
psql "${DATABASE_URL}" -c "
SELECT
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') as tables_count,
    (SELECT COUNT(*) FROM information_schema.views WHERE table_schema = 'public') as views_count,
    (SELECT COUNT(*) FROM information_schema.routines WHERE routine_schema = 'public') as functions_count;
"

echo ""
echo "🎉 Migration terminée!"
echo "🔗 Vous pouvez maintenant utiliser votre application avec la base DigitalOcean"
echo ""
echo "📌 Commande de connexion manuelle:"
echo "psql \"${DATABASE_URL}\""