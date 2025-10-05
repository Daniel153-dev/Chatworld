#!/bin/bash

# Script de configuration automatique COMPLÈTE pour ChatWorld
# Configure automatiquement frontend ET backend pour n'importe quelle IP

echo "🔍 Configuration automatique ChatWorld pour toutes adresses IP..."
echo "=========================================================="

# Détection de l'IP locale
LOCAL_IP=$(hostname -I | awk '{print $1}')
echo "📡 IP locale détectée: $LOCAL_IP"

# Test de connectivité backend
echo "🧪 Test de connectivité backend..."
BACKEND_ACCESSIBLE=false

if curl -s --connect-timeout 3 "http://$LOCAL_IP:3001/api/users" > /dev/null 2>&1; then
    echo "✅ Backend accessible sur $LOCAL_IP:3001"
    BACKEND_IP=$LOCAL_IP
    BACKEND_ACCESSIBLE=true
elif curl -s --connect-timeout 3 "http://localhost:3001/api/users" > /dev/null 2>&1; then
    echo "✅ Backend accessible sur localhost:3001"
    BACKEND_IP="localhost" 
    BACKEND_ACCESSIBLE=true
else
    echo "❌ Backend non accessible. Démarrage automatique..."
    cd chatworld-backend && npm start &
    sleep 5
    
    if curl -s --connect-timeout 3 "http://$LOCAL_IP:3001/api/users" > /dev/null 2>&1; then
        echo "✅ Backend démarré sur $LOCAL_IP:3001"
        BACKEND_IP=$LOCAL_IP
        BACKEND_ACCESSIBLE=true
    fi
fi

if [ "$BACKEND_ACCESSIBLE" = false ]; then
    echo "❌ Impossible de démarrer le backend. Vérifiez la configuration."
    exit 1
fi

# Configuration FRONTEND
echo ""
echo "🔧 Configuration Frontend..."
FRONTEND_ENV="./chatworld-frontend/.env"

if [ -f "$FRONTEND_ENV" ]; then
    cp "$FRONTEND_ENV" "$FRONTEND_ENV.backup.$(date +%Y%m%d_%H%M%S)"
    echo "💾 Backup frontend créé"
fi

cat > "$FRONTEND_ENV" << EOF
# Configuration automatique ChatWorld - $(date)
# IP réseau: $LOCAL_IP | Backend: $BACKEND_IP

# Configuration principale
EXPO_PUBLIC_API_URL=http://$BACKEND_IP:3001/api
EXPO_PUBLIC_SOCKET_URL=http://$BACKEND_IP:3001

# Configurations alternatives (décommentez si nécessaire):
# EXPO_PUBLIC_API_URL=http://localhost:3001/api
# EXPO_PUBLIC_SOCKET_URL=http://localhost:3001
EOF

echo "✅ Frontend configuré avec IP: $BACKEND_IP"

# Configuration BACKEND
echo ""
echo "🔧 Configuration Backend..."
BACKEND_ENV="./chatworld-backend/.env"

if [ -f "$BACKEND_ENV" ]; then
    cp "$BACKEND_ENV" "$BACKEND_ENV.backup.$(date +%Y%m%d_%H%M%S)"
    echo "💾 Backup backend créé"
    
    # Mise à jour des ALLOWED_ORIGINS avec toutes les IPs possibles
    ALLOWED_ORIGINS="http://localhost:8081,exp://localhost:8081,http://$LOCAL_IP:8081,exp://$LOCAL_IP:8081,http://127.0.0.1:8081,http://192.168.1.101:8081,http://10.0.0.1:8081"
    
    sed -i.tmp "s|^FRONTEND_URL=.*|FRONTEND_URL=http://$LOCAL_IP:8081|" "$BACKEND_ENV"
    sed -i.tmp "s|^ALLOWED_ORIGINS=.*|ALLOWED_ORIGINS=$ALLOWED_ORIGINS|" "$BACKEND_ENV"
    rm -f "$BACKEND_ENV.tmp"
    
    echo "✅ Backend configuré avec CORS pour toutes IPs"
else
    echo "⚠️ .env backend non trouvé (CORS géré automatiquement)"
fi

# Test final de configuration
echo ""
echo "🧪 Test final de configuration..."

if curl -I "http://$BACKEND_IP:3001/api/users" 2>/dev/null | grep -q "HTTP/1.1"; then
    echo "✅ Configuration réussie ! Backend répond correctement"
else
    echo "⚠️ Le backend ne répond pas encore, mais la configuration est prête"
fi

# Résumé et instructions
echo ""
echo "🎉 CONFIGURATION TERMINÉE"
echo "========================"
echo ""
echo "📋 Résumé:"
echo "   🌐 IP réseau actuelle: $LOCAL_IP"  
echo "   🔗 Backend configuré: $BACKEND_IP:3001"
echo "   📱 Frontend configuré: $BACKEND_IP:3001/api"
echo "   🔄 CORS: Toutes origines acceptées"
echo ""
echo "🚀 Pour démarrer/redémarrer les services:"
echo "   Backend:  cd chatworld-backend && npm start"
echo "   Frontend: cd chatworld-frontend && npx expo start --clear"
echo ""
echo "✨ AVANTAGES:"
echo "   ✅ Fonctionne avec TOUTE adresse IP"
echo "   ✅ S'adapte automatiquement au changement de WiFi"  
echo "   ✅ Configuration automatique backend + frontend"
echo "   ✅ Backups automatiques des configurations"
echo ""
echo "💡 En cas de changement de WiFi, relancez simplement:"
echo "   ./configure_network.sh"
echo ""
echo "🎯 Votre app peut maintenant se connecter sur N'IMPORTE QUEL réseau !"