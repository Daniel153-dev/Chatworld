# Chatworld Backend API

Une API REST complète pour l'application sociale Chatworld, construite avec Express.js et PostgreSQL.

## 🚀 Fonctionnalités

### 👤 Authentification et Utilisateurs
- Inscription et connexion des utilisateurs
- Authentification JWT
- Vérification par SMS/Email
- Gestion des profils utilisateurs
- Recherche d'utilisateurs
- Système de suivi (followers/following)
- Blocage d'utilisateurs

### 📸 Contenu Multimédia
- Upload de photos avec système de notation
- Upload de vidéos avec collaborations
- Stories éphémères (24h)
- Commentaires et interactions
- Vues et statistiques
- Signalement de contenu

### 💬 Messagerie
- Messages texte et vidéo
- Conversations en temps réel (Socket.io)
- Partage de stories
- Statuts de lecture
- Suppression de messages

### 🔔 Notifications
- Notifications en temps réel
- Types: suivis, commentaires, likes, messages, etc.
- Paramètres de notification personnalisables
- Historique et statistiques

### 🏪 E-commerce et Business
- Création et gestion de produits
- Expression d'intérêt pour les produits
- Comptes professionnels
- Analytics business
- Marketplace d'influenceurs

### 🤝 Collaborations
- Offres de collaboration
- Demandes d'intérêt
- Gestion des partenariats
- Statistiques de collaboration

### 🗳️ Système de Vote
- Vote mensuel pour les utilisateurs
- Top 30 des utilisateurs du mois
- Historique des votes
- Statistiques de popularité

### 📊 Analytics et Statistiques
- Statistiques détaillées par utilisateur
- Analytics de contenu
- Statistiques de plateforme
- Insights business

### 🛡️ Modération
- Signalement d'utilisateurs/contenu
- Interface d'administration
- Gestion des demandes de vérification
- Modération en masse

## 🏗️ Architecture

```
chatworld-backend/
├── config/
│   └── database.js          # Configuration PostgreSQL
├── middleware/
│   ├── auth.js              # Authentification JWT
│   ├── errorHandler.js      # Gestion des erreurs
│   └── upload.js            # Upload de fichiers
├── routes/
│   ├── auth.js              # Authentification
│   ├── users.js             # Gestion utilisateurs
│   ├── photos.js            # Gestion photos
│   ├── videos.js            # Gestion vidéos
│   ├── stories.js           # Gestion stories
│   ├── messages.js          # Messagerie
│   ├── notifications.js     # Notifications
│   ├── follows.js           # Système de suivi
│   ├── products.js          # E-commerce
│   ├── collaborations.js    # Collaborations
│   ├── votes.js             # Système de vote
│   ├── reports.js           # Signalements
│   ├── search.js            # Recherche
│   ├── stats.js             # Statistiques
│   ├── business.js          # Fonctionnalités business
│   └── verification.js      # Vérification des comptes
├── socket/
│   └── socketHandlers.js    # WebSocket handlers
├── utils/
│   └── helpers.js           # Fonctions utilitaires
├── uploads/                 # Fichiers uploadés
├── server.js               # Point d'entrée
└── package.json
```

## 🛠️ Installation

### Prérequis
- Node.js >= 16.0.0
- PostgreSQL >= 12
- npm ou yarn

### 1. Installation des dépendances
```bash
cd chatworld-backend
npm install
```

### 2. Configuration de la base de données
```bash
# Créer la base de données PostgreSQL
createdb chatworld

# Exécuter le script SQL fourni pour créer les tables
psql -d chatworld -f database_schema.sql
```

### 3. Configuration des variables d'environnement
```bash
# Copier le fichier d'exemple
cp .env.example .env

# Éditer le fichier .env avec vos configurations
```

Variables d'environnement requises :
```env
# Base de données
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chatworld
DB_USER=votre_utilisateur
DB_PASSWORD=votre_mot_de_passe

# JWT
JWT_SECRET=votre_secret_jwt_tres_securise
JWT_EXPIRE=7d

# Serveur
PORT=3001
NODE_ENV=development

# Upload
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760

# Optionnel: Email et SMS
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=votre_email@gmail.com
EMAIL_PASS=votre_mot_de_passe_app

TWILIO_ACCOUNT_SID=votre_twilio_sid
TWILIO_AUTH_TOKEN=votre_twilio_token
TWILIO_PHONE_NUMBER=votre_numero_twilio
```

### 4. Lancement du serveur
```bash
# Développement
npm run dev

# Production
npm start
```

Le serveur sera accessible sur `http://localhost:3001`

## 📡 API Endpoints

### Authentification
```
POST   /api/auth/register          # Inscription
POST   /api/auth/login             # Connexion
GET    /api/auth/me                # Profil actuel
POST   /api/auth/verify-phone      # Vérification téléphone
POST   /api/auth/forgot-password   # Mot de passe oublié
POST   /api/auth/reset-password    # Réinitialisation
PUT    /api/auth/change-password   # Changement mot de passe
POST   /api/auth/logout            # Déconnexion
```

### Utilisateurs
```
GET    /api/users/:userId          # Profil utilisateur
PUT    /api/users/profile          # Mise à jour profil
POST   /api/users/avatar           # Upload avatar
GET    /api/users/search/:query    # Recherche utilisateurs
GET    /api/users/suggestions      # Suggestions d'utilisateurs
POST   /api/users/:userId/block    # Bloquer/débloquer
GET    /api/users/blocked          # Utilisateurs bloqués
GET    /api/users/:userId/stats    # Statistiques utilisateur
```

### Photos
```
POST   /api/photos                 # Upload photo
GET    /api/photos/feed            # Feed photos
GET    /api/photos/user/:userId    # Photos d'un utilisateur
GET    /api/photos/:photoId        # Photo spécifique
POST   /api/photos/:photoId/rate   # Noter photo
POST   /api/photos/:photoId/comments  # Commenter
GET    /api/photos/:photoId/comments  # Commentaires
DELETE /api/photos/:photoId        # Supprimer photo
POST   /api/photos/:photoId/report # Signaler photo
```

### Vidéos
```
POST   /api/videos                 # Upload vidéo
GET    /api/videos/feed            # Feed vidéos
GET    /api/videos/user/:userId    # Vidéos d'un utilisateur
GET    /api/videos/:videoId        # Vidéo spécifique
POST   /api/videos/:videoId/comments  # Commenter
GET    /api/videos/:videoId/comments  # Commentaires
POST   /api/videos/:videoId/share  # Partager vidéo
DELETE /api/videos/:videoId        # Supprimer vidéo
POST   /api/videos/:videoId/report # Signaler vidéo
```

### Stories
```
POST   /api/stories                # Créer story
GET    /api/stories/feed           # Feed stories
GET    /api/stories/user/:userId   # Stories d'un utilisateur
GET    /api/stories/:storyId       # Story spécifique
POST   /api/stories/:storyId/view  # Voir story
GET    /api/stories/:storyId/viewers  # Viewers story
DELETE /api/stories/:storyId       # Supprimer story
GET    /api/stories/popular        # Stories populaires
```

### Messages
```
POST   /api/messages               # Envoyer message
POST   /api/messages/video         # Envoyer message vidéo
GET    /api/messages/conversations # Liste conversations
GET    /api/messages/conversation/:userId  # Messages conversation
PUT    /api/messages/read/:userId  # Marquer comme lu
DELETE /api/messages/:messageId    # Supprimer message
GET    /api/messages/search        # Rechercher messages
GET    /api/messages/unread-count  # Compteur non lus
```

### Notifications
```
GET    /api/notifications          # Liste notifications
GET    /api/notifications/unread-count  # Compteur non lues
PUT    /api/notifications/:id/read # Marquer comme lue
PUT    /api/notifications/read-all # Marquer toutes comme lues
DELETE /api/notifications/:id      # Supprimer notification
GET    /api/notifications/settings # Paramètres
PUT    /api/notifications/settings # Modifier paramètres
```

### Suivis
```
POST   /api/follows/:userId        # Suivre/ne plus suivre
GET    /api/follows/:userId/followers    # Followers
GET    /api/follows/:userId/following    # Abonnements
GET    /api/follows/:userId/status      # Statut de suivi
GET    /api/follows/:userId/mutual      # Followers mutuels
DELETE /api/follows/follower/:userId    # Retirer follower
GET    /api/follows/suggestions    # Suggestions de suivi
```

### Produits
```
POST   /api/products               # Créer produit
GET    /api/products               # Liste produits
GET    /api/products/:productId    # Produit spécifique
PUT    /api/products/:productId    # Modifier produit
DELETE /api/products/:productId    # Supprimer produit
POST   /api/products/:productId/interest  # Exprimer intérêt
GET    /api/products/:productId/interested  # Utilisateurs intéressés
GET    /api/products/categories    # Catégories
```

### Collaborations
```
POST   /api/collaborations         # Créer offre
GET    /api/collaborations         # Liste offres
GET    /api/collaborations/:id     # Offre spécifique
PUT    /api/collaborations/:id     # Modifier offre
DELETE /api/collaborations/:id     # Supprimer offre
POST   /api/collaborations/:id/interest  # Exprimer intérêt
GET    /api/collaborations/:id/interested  # Intéressés
GET    /api/collaborations/my-interests   # Mes intérêts
```

### Votes
```
POST   /api/votes/:userId          # Voter pour utilisateur
GET    /api/votes/top30            # Top 30 du mois
GET    /api/votes/top/:year/:month # Top d'un mois
GET    /api/votes/status           # Mon statut de vote
GET    /api/votes/user/:userId/voters  # Voteurs d'un utilisateur
GET    /api/votes/stats            # Statistiques votes
GET    /api/votes/months           # Mois disponibles
```

### Recherche
```
GET    /api/search                 # Recherche globale
GET    /api/search/suggestions     # Suggestions de recherche
GET    /api/search/trending        # Tendances
GET    /api/search/location        # Recherche par localisation
```

### Statistiques
```
GET    /api/stats/user/:userId     # Stats utilisateur
GET    /api/stats/platform         # Stats plateforme
GET    /api/stats/content/:type/:id # Stats contenu
GET    /api/stats/analytics        # Analytics résumé
```

### Business
```
POST   /api/business/upgrade-pro   # Passer en pro
GET    /api/business/analytics     # Analytics business
GET    /api/business/influencers   # Marketplace influenceurs
GET    /api/business/insights      # Insights business
GET    /api/business/categories    # Catégories business
GET    /api/business/directory     # Répertoire business
```

### Vérification
```
POST   /api/verification/request   # Demande vérification
GET    /api/verification/my-status # Mon statut
GET    /api/verification/requests  # Demandes (Admin)
GET    /api/verification/requests/:id  # Demande spécifique (Admin)
PUT    /api/verification/requests/:id  # Traiter demande (Admin)
GET    /api/verification/stats     # Stats vérification (Admin)
```

## 🔌 WebSocket Events

### Connexion
```javascript
// Côté client
const socket = io('http://localhost:3001', {
  auth: {
    token: 'votre_jwt_token'
  }
});
```

### Messages
```javascript
// Envoyer un message
socket.emit('send_message', {
  receiverId: 'uuid',
  content: 'Hello!',
  type: 'text'
});

// Recevoir un message
socket.on('new_message', (message) => {
  console.log('Nouveau message:', message);
});

// Statut de frappe
socket.emit('typing_start', { receiverId: 'uuid' });
socket.emit('typing_stop', { receiverId: 'uuid' });

socket.on('user_typing', (data) => {
  console.log(`${data.username} est en train d'écrire...`);
});
```

### Stories
```javascript
// Voir une story
socket.emit('view_story', {
  storyId: 'uuid',
  ownerId: 'uuid'
});

// Story vue
socket.on('story_viewed', (data) => {
  console.log('Story vue par:', data.viewer);
});
```

### Notifications
```javascript
// Nouvelle notification
socket.on('new_notification', (notification) => {
  console.log('Nouvelle notification:', notification);
});

// Marquer notification comme lue
socket.emit('mark_notification_read', {
  notificationId: 'uuid'
});
```

## 🗄️ Base de Données

### Principales Tables
- `utilisateurs` - Utilisateurs et profils
- `photos` - Photos uploadées
- `videos` - Vidéos uploadées
- `stories` - Stories éphémères
- `messages` - Messages privés
- `notifications` - Notifications système
- `followers` - Relations de suivi
- `products` - Produits e-commerce
- `offres_collaboration` - Offres de collaboration
- `votes` - Système de vote mensuel
- `verification_requests` - Demandes de vérification

### Index et Performance
- Index sur les champs de recherche fréquents
- Index composites pour les requêtes complexes
- Triggers pour les timestamps automatiques
- Vues pour les requêtes complexes (Top 30)

## 🔒 Sécurité

### Authentification
- JWT avec expiration configurable
- Hash des mots de passe avec bcrypt
- Protection contre les attaques par force brute

### Validation
- Validation des entrées avec express-validator
- Sanitisation des données
- Vérification des types de fichiers

### Rate Limiting
- Limitation du nombre de requêtes par IP
- Protection contre le spam

### Upload Sécurisé
- Vérification des types MIME
- Limitation de taille des fichiers
- Stockage organisé par type de contenu

## 🚀 Déploiement

### Production
```bash
# Variables d'environnement de production
NODE_ENV=production
DB_HOST=votre_db_production
JWT_SECRET=secret_super_securise_production

# Lancement
npm start
```

### Docker (optionnel)
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]
```

## 🧪 Tests

```bash
# Lancer les tests
npm test

# Tests avec couverture
npm run test:coverage
```

## 📝 Logs

Les logs sont configurés avec Morgan et incluent :
- Requêtes HTTP avec durée d'exécution
- Erreurs avec stack trace en développement
- Requêtes SQL avec performance
- Connexions WebSocket

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/nouvelle-fonctionnalite`)
3. Commit les changements (`git commit -am 'Ajouter nouvelle fonctionnalité'`)
4. Push la branche (`git push origin feature/nouvelle-fonctionnalite`)
5. Créer une Pull Request

## 📄 Licence

MIT License - voir le fichier LICENSE pour plus de détails.

## 🆘 Support

Pour toute question ou problème :
- Créer une issue sur GitHub
- Consulter la documentation API
- Vérifier les logs du serveur

## 🔄 Versions

### v1.0.0
- API complète avec toutes les fonctionnalités
- WebSocket pour temps réel
- System de modération
- Analytics avancés
- E-commerce intégré

---

Développé avec ❤️ pour Chatworld