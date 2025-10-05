#!/bin/bash

echo "🔍 Récupération d'une URL de photo signée..."

# Récupérer l'URL d'une photo via l'API
response=$(curl -s -X GET "http://localhost:3001/api/wasabi/check-urls?type=photos" --max-time 10)

echo "📊 Réponse API: $response"

# Récupérer l'URL directement depuis la base de données
echo "📸 Récupération depuis la base de données..."
photo_url=$(psql -U nitha -d chatworld -t -c "SELECT url FROM photos WHERE url LIKE '%X-Amz-%' LIMIT 1;" | xargs)

if [ ! -z "$photo_url" ]; then
    echo "🌐 URL trouvée: $photo_url"
    echo ""
    echo "🧪 Test d'accès à l'URL (status code)..."
    status_code=$(curl -s -o /dev/null -w "%{http_code}" "$photo_url" --max-time 10)
    echo "📊 Code de réponse HTTP: $status_code"
    
    if [ "$status_code" = "200" ]; then
        echo "✅ L'URL est accessible !"
        echo "📱 Vous pouvez tester cette URL dans votre navigateur:"
        echo "$photo_url"
    else
        echo "❌ L'URL n'est pas accessible (code: $status_code)"
    fi
else
    echo "❌ Aucune photo avec URL signée trouvée"
fi