#!/bin/bash

# Script de déploiement du serveur Stripe sur AWS EC2
# À exécuter depuis ton PC local

INSTANCE_IP="51.21.127.231"
KEY_PATH="/home/nithadiene/Projects/sauvegarder chatworld/sauvegarder chatworld/chatworld_version_expres_react_postgressql(local)_AWS serveurs/version en develepoment actuel/chatworld 1/Cle_chatworld_backend.pem"
STRIPE_BACKEND_PATH="/home/nithadiene/Projects/sauvegarder chatworld/sauvegarder chatworld/chatworld_version_expres_react_postgressql(local)_AWS serveurs/version en develepoment actuel/chatworld 1/stripe-backend"

echo "🚀 Déploiement du serveur Stripe sur AWS EC2..."

# 1. Créer une archive du dossier stripe-backend
echo "📦 Création de l'archive..."
cd "$STRIPE_BACKEND_PATH"
tar -czf /tmp/stripe-backend.tar.gz --exclude='node_modules' .

# 2. Transférer l'archive vers AWS
echo "📤 Transfert vers AWS EC2..."
scp -i "$KEY_PATH" -o StrictHostKeyChecking=no /tmp/stripe-backend.tar.gz ec2-user@$INSTANCE_IP:~/

# 3. Se connecter et déployer
echo "🔧 Installation sur le serveur AWS..."
ssh -i "$KEY_PATH" -o StrictHostKeyChecking=no ec2-user@$INSTANCE_IP << 'ENDSSH'
# Créer le dossier stripe-backend
mkdir -p ~/stripe-backend
cd ~/stripe-backend

# Extraire l'archive
tar -xzf ~/stripe-backend.tar.gz
rm ~/stripe-backend.tar.gz

# Installer les dépendances
npm install

# Installer PM2 si nécessaire
sudo npm install -g pm2 2>/dev/null || true

# Arrêter l'ancien serveur
pm2 stop stripe-backend 2>/dev/null || true
pm2 delete stripe-backend 2>/dev/null || true

# Démarrer le serveur Stripe
pm2 start server.js --name stripe-backend
pm2 save

echo ""
echo "✅ Serveur Stripe déployé !"
pm2 status
ENDSSH

echo ""
echo "✅ Déploiement terminé !"
echo "🔗 Serveur Stripe disponible sur : http://$INSTANCE_IP:3000"
echo ""
echo "📊 Vérification..."
sleep 3
curl -s http://$INSTANCE_IP:3000/ || echo "⚠️ Le serveur ne répond pas encore, attends quelques secondes..."
