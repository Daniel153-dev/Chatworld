#!/bin/bash

# Script de détection et configuration automatique de l'IP réseau pour ChatWorld
# Usage: ./detect_and_configure_ip.sh

echo "🔍 Détection de l'adresse IP du réseau..."

# Détection de l'IP locale
LOCAL_IP=$(hostname -I | awk '{print $1}')
echo "📡 IP locale détectée: $LOCAL_IP"

# Vérification que le backend est accessible
echo "🧪 Test de connexion au backend..."

# Test avec l'IP locale
if curl -s --connect-timeout 3 "http://$LOCAL_IP:3001/api/users" > /dev/null 2>&1; then
    echo "✅ Backend accessible sur $LOCAL_IP:3001"
    BACKEND_IP=$LOCAL_IP
elif curl -s --connect-timeout 3 "http://localhost:3001/api/users" > /dev/null 2>&1; then
    echo "✅ Backend accessible sur localhost:3001"
    BACKEND_IP="localhost"
else
    echo "❌ Backend non accessible. Vérifiez qu'il est démarré."
    exit 1
fi

# Configuration du fichier .env FRONTEND
FRONTEND_ENV_FILE="./chatworld-frontend/.env"

if [ ! -f "$FRONTEND_ENV_FILE" ]; then
    echo "❌ Fichier .env frontend non trouvé dans ./chatworld-frontend/"
    exit 1
fi

echo "🔧 Configuration du fichier .env frontend avec IP: $BACKEND_IP"

# Backup de l'ancien .env
cp "$FRONTEND_ENV_FILE" "$FRONTEND_ENV_FILE.backup.$(date +%Y%m%d_%H%M%S)"

# Nouvelle configuration frontend
cat > "$FRONTEND_ENV_FILE" << EOF
# Configuration réseau automatique - Générée le $(date)
# IP du réseau actuel: $LOCAL_IP
EXPO_PUBLIC_API_URL=http://$BACKEND_IP:3001/api
EXPO_PUBLIC_SOCKET_URL=http://$BACKEND_IP:3001

# Configuration alternative si changement de réseau:
# EXPO_PUBLIC_API_URL=http://localhost:3001/api
# EXPO_PUBLIC_SOCKET_URL=http://localhost:3001
EOF

# Configuration du fichier .env BACKEND
BACKEND_ENV_FILE="./chatworld-backend/.env"

if [ -f "$BACKEND_ENV_FILE" ]; then
    echo "🔧 Configuration du fichier .env backend avec IP: $LOCAL_IP"
    
    # Backup du backend .env
    cp "$BACKEND_ENV_FILE" "$BACKEND_ENV_FILE.backup.$(date +%Y%m%d_%H%M%S)"
    
    # Lire l'ancien .env et mettre à jour les ALLOWED_ORIGINS
    sed -i.tmp "s|^FRONTEND_URL=.*|FRONTEND_URL=http://$LOCAL_IP:8081|" "$BACKEND_ENV_FILE"
    sed -i.tmp "s|^ALLOWED_ORIGINS=.*|ALLOWED_ORIGINS=http://localhost:8081,exp://localhost:8081,http://$LOCAL_IP:8081,exp://$LOCAL_IP:8081,http://localhost:3000,http://127.0.0.1:8081|" "$BACKEND_ENV_FILE"
    
    # Supprimer le fichier temporaire
    rm -f "$BACKEND_ENV_FILE.tmp"
    
    echo "✅ Backend .env mis à jour avec CORS pour IP: $LOCAL_IP"
else
    echo "⚠️ Fichier .env backend non trouvé, CORS géré automatiquement en mode développement"
fi

echo "✅ Configuration mise à jour!"
echo ""
echo "📋 Résumé:"
echo "   IP réseau: $LOCAL_IP"
echo "   Backend: $BACKEND_IP:3001"
echo "   Frontend: $FRONTEND_ENV_FILE"
echo "   Backend: $BACKEND_ENV_FILE"
echo ""
echo "🚀 Pour appliquer les changements:"
echo "   1. Redémarrez le backend: cd chatworld-backend && npm start"
echo "   2. Redémarrez le frontend: cd chatworld-frontend && npx expo start --clear"
echo ""
echo "💡 En cas de changement de WiFi, relancez ce script"
echo "🌐 Le backend accepte maintenant toutes les IPs en mode développement"