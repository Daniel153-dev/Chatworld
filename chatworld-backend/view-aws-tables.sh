#!/bin/bash

AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║         AWS RDS - TOUTES LES TABLES                       ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

psql "$AWS_DB" -c "\dt"

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║         COMPTAGE DES DONNÉES                              ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

psql "$AWS_DB" -c "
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
ORDER BY count DESC, table_name;
"
