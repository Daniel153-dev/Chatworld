#!/bin/bash

echo "🚀 Démarrage du test de régénération des URLs..."

# Fonction pour tester un endpoint
test_endpoint() {
    local endpoint=$1
    local type=$2
    echo "📸 Test de régénération pour: $type"
    
    response=$(curl -s -X POST "$endpoint" \
        -H "Content-Type: application/json" \
        -d "{\"type\": \"$type\"}" \
        --max-time 30 \
        --write-out "HTTPSTATUS:%{http_code}")
    
    # Séparer le corps de la réponse et le code HTTP
    body=$(echo $response | sed -E 's/HTTPSTATUS\:[0-9]{3}$//')
    httpcode=$(echo $response | tr -d '\n' | sed -E 's/.*HTTPSTATUS:([0-9]{3})$/\1/')
    
    echo "📊 Code HTTP: $httpcode"
    echo "📄 Réponse: $body"
    echo "---"
}

# Attendre que le serveur soit prêt
echo "⏳ Attente du serveur..."
sleep 5

# Tester localhost
echo "🧪 Test sur localhost:3001"
test_endpoint "http://localhost:3001/api/wasabi/regenerate-urls" "photos"

sleep 2

# Tester l'IP locale
echo "🧪 Test sur IP locale:3001"  
test_endpoint "http://192.168.1.101:3001/api/wasabi/regenerate-urls" "photos"

echo "✅ Tests terminés"