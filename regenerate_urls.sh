#!/bin/bash

# Script pour regénérer les URLs signées Wasabi

echo "🔄 Regénération des URLs signées Wasabi..."

# Test d'abord l'endpoint de vérification
echo "📊 Vérification du statut actuel des URLs..."
curl -X GET "http://192.168.1.101:3001/api/wasabi/check-urls" \
-H "Content-Type: application/json" \
-H "Authorization: Bearer dummy_token"

echo -e "\n\n🔧 Regénération des URLs photos..."
# Regénération des URLs photos (sans token pour test)
curl -X POST "http://192.168.1.101:3001/api/wasabi/regenerate-urls" \
-H "Content-Type: application/json" \
-d '{"type": "photos"}' 

echo -e "\n\n✅ Script terminé!"