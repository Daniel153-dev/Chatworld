#!/bin/bash
AWS_DB="postgresql://postgres:rReVAhX0Ygfok4Z1Fj2l@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"

echo "📊 Comptage des données AWS RDS"
echo ""

psql "$AWS_DB" -c "
SELECT 
  schemaname||'.'||tablename as table_name,
  (xpath('/row/cnt/text()', xml_count))[1]::text::int as row_count
FROM (
  SELECT 
    table_name, table_schema as schemaname, tablename,
    query_to_xml(format('select count(*) as cnt from %I.%I', table_schema, table_name), false, true, '') as xml_count
  FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
) t
ORDER BY row_count DESC, table_name;
" 2>/dev/null || psql "$AWS_DB" -c "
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
ORDER BY count DESC, table_name;
"
