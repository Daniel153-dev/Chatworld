#!/bin/bash

echo "🚀 TABLES DE PRODUCTION - CHATWORLD"
echo "===================================="

# Connexion string
CONN="postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require"

echo "📋 LISTE DES TABLES:"
echo ""

# Lister les tables
psql "$CONN" -c "
SELECT
    '📊 ' || LPAD(ROW_NUMBER() OVER (ORDER BY table_name)::text, 2, '0') || ') ' || table_name as \"Table\"
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
"

echo ""
echo "📈 NOMBRE D'ENREGISTREMENTS PAR TABLE:"
echo ""

# Compter les enregistrements dans chaque table
psql "$CONN" -t -c "
SELECT 'SELECT ''' || table_name || ''' as table_name, COUNT(*) as count FROM ' || table_name || ';'
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
" | while read query; do
    if [ ! -z "$query" ]; then
        result=$(psql "$CONN" -t -c "$query" 2>/dev/null)
        if [ $? -eq 0 ]; then
            echo "📊 $result"
        fi
    fi
done

echo ""
echo "✅ Terminé!"