# ✅ Les Deux Bases Sont ACTIVES dans .env !

## 🎉 Configuration Finale

Votre fichier `.env` contient maintenant **les DEUX bases de données simultanément** !

---

## 📋 Contenu Actuel du .env

### 🛠️ PostgreSQL Local (Variables DB_*)
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=chatworld_dev
DB_USER=postgres
DB_PASSWORD=danielnitha2000
DB_SSL=false
```
**Usage :** Connexion par défaut (développement)

### 🚀 PostgreSQL AWS RDS (Variables AWS_DB_*)
```env
AWS_DB_HOST=chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com
AWS_DB_PORT=5432
AWS_DB_NAME=postgres
AWS_DB_USER=postgres
AWS_DB_PASSWORD=rReVAhX0Ygfok4Z1Fj2l
AWS_DB_SSL=require
```
**Usage :** Production (AWS RDS)

### 💾 Wasabi S3 Storage
```env
WASABI_ACCESS_KEY_ID=8M51AVFB6BZ3QB241IOP
WASABI_SECRET_ACCESS_KEY=twzMzF1QjWOk2rzuztrzoVgdTI9UetFA5SFGDbzt
WASABI_BUCKET_NAME=photoprofil
WASABI_REGION=eu-west-2
WASABI_ENDPOINT=https://s3.eu-west-2.wasabisys.com
```

---

## 🔧 Comment Utiliser

### Dans votre code (config/database.js)

Vous pouvez maintenant choisir quelle base utiliser :

```javascript
// Pour local (par défaut)
const localConfig = {
  host: process.env.DB_HOST,      // localhost
  port: process.env.DB_PORT,      // 5432
  database: process.env.DB_NAME,  // chatworld_dev
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'require'
};

// Pour AWS RDS
const awsConfig = {
  host: process.env.AWS_DB_HOST,      // AWS RDS
  port: process.env.AWS_DB_PORT,      // 5432
  database: process.env.AWS_DB_NAME,  // postgres
  user: process.env.AWS_DB_USER,
  password: process.env.AWS_DB_PASSWORD,
  ssl: process.env.AWS_DB_SSL === 'require'
};

// Choisir selon l'environnement
const config = process.env.ENVIRONMENT === 'production' 
  ? awsConfig 
  : localConfig;
```

---

## 🎯 Variables Disponibles

### Base de Données Locale (DB_*)
- `DB_HOST` → localhost
- `DB_PORT` → 5432
- `DB_NAME` → chatworld_dev
- `DB_USER` → postgres
- `DB_PASSWORD` → danielnitha2000
- `DB_SSL` → false
- `DB_POOL_MAX` → 5
- `DB_POOL_MIN` → 1
- `DB_IDLE_TIMEOUT` → 10000

### Base de Données AWS (AWS_DB_*)
- `AWS_DB_HOST` → chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com
- `AWS_DB_PORT` → 5432
- `AWS_DB_NAME` → postgres
- `AWS_DB_USER` → postgres
- `AWS_DB_PASSWORD` → rReVAhX0Ygfok4Z1Fj2l
- `AWS_DB_SSL` → require
- `AWS_DB_POOL_MAX` → 20
- `AWS_DB_POOL_MIN` → 5
- `AWS_DB_IDLE_TIMEOUT` → 30000
- `AWS_DB_CONNECTION_TIMEOUT` → 10000

### Wasabi S3
- `WASABI_ACCESS_KEY_ID`
- `WASABI_SECRET_ACCESS_KEY`
- `WASABI_BUCKET_NAME` → photoprofil
- `WASABI_REGION` → eu-west-2
- `WASABI_ENDPOINT`
- `MAX_FILE_SIZE` → 10485760
- `ALLOWED_FILE_TYPES`

---

## 📊 Exemple d'Utilisation

### Connexion Dynamique

```javascript
// config/database.js
const { Pool } = require('pg');

function getDatabaseConfig() {
  const env = process.env.ENVIRONMENT || 'development';
  
  if (env === 'production') {
    console.log('🚀 Connecting to AWS RDS');
    return {
      host: process.env.AWS_DB_HOST,
      port: process.env.AWS_DB_PORT,
      database: process.env.AWS_DB_NAME,
      user: process.env.AWS_DB_USER,
      password: process.env.AWS_DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
      max: process.env.AWS_DB_POOL_MAX,
      min: process.env.AWS_DB_POOL_MIN,
      idleTimeoutMillis: process.env.AWS_DB_IDLE_TIMEOUT,
      connectionTimeoutMillis: process.env.AWS_DB_CONNECTION_TIMEOUT
    };
  } else {
    console.log('🛠️ Connecting to Local PostgreSQL');
    return {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: false,
      max: process.env.DB_POOL_MAX,
      min: process.env.DB_POOL_MIN,
      idleTimeoutMillis: process.env.DB_IDLE_TIMEOUT
    };
  }
}

const pool = new Pool(getDatabaseConfig());

module.exports = { pool, query: (text, params) => pool.query(text, params) };
```

---

## 🔄 Switch Entre Environnements

### Via Variable d'Environnement

```bash
# Développement (utilise DB_*)
export ENVIRONMENT=development
npm run dev

# Production (utilise AWS_DB_*)
export ENVIRONMENT=production
npm start
```

### Via Scripts NPM

```bash
# Development
npm run env:dev    # Configure ENVIRONMENT=development
npm run dev

# Production
npm run env:prod   # Configure ENVIRONMENT=production
npm start
```

---

## ✅ Avantages de Cette Configuration

1. **Visibilité Totale**
   - Les deux bases visibles en même temps
   - Pas de commentaires à gérer
   - Configuration claire

2. **Flexibilité**
   - Switch facile via `ENVIRONMENT`
   - Pas besoin de modifier .env
   - Code qui choisit automatiquement

3. **Sécurité**
   - Variables préfixées (DB_* vs AWS_DB_*)
   - Pas de confusion possible
   - Isolation claire

4. **Maintenance**
   - Une seule source de vérité (.env)
   - Pas de duplication
   - Updates simples

---

## 🎯 Variables d'Environnement de Contrôle

```env
ENVIRONMENT=development  # ou 'production'
NODE_ENV=development     # ou 'production'
DB_ENVIRONMENT=chatworld_dev  # ou 'chatworld_prod'
```

**Actuellement actif :** Development (DB_* variables)

---

## 🚀 Démarrage Rapide

### Développement Local
```bash
# Utilise automatiquement DB_* (localhost)
npm run dev
```

### Production AWS
```bash
# Utilise automatiquement AWS_DB_* (AWS RDS)
export ENVIRONMENT=production
npm start
```

---

## 📝 Notes Importantes

1. **Pas de commentaires** : Les deux configs sont ACTIVES
2. **Préfixes différents** : DB_* pour local, AWS_DB_* pour AWS
3. **Wasabi disponible** : Toujours accessible
4. **Switch automatique** : Basé sur `ENVIRONMENT`

---

## 🔍 Vérification

Vérifiez que tout est présent :

```bash
# Variables locales
echo $DB_HOST      # localhost
echo $DB_NAME      # chatworld_dev

# Variables AWS
echo $AWS_DB_HOST  # chatworld.cvemqky6k6xv...
echo $AWS_DB_NAME  # postgres

# Wasabi
echo $WASABI_BUCKET_NAME  # photoprofil
```

---

## 🎉 Résumé

✅ **Local PostgreSQL** : DB_* variables (localhost)
✅ **AWS RDS PostgreSQL** : AWS_DB_* variables
✅ **Wasabi S3** : WASABI_* variables
✅ **Tout actif simultanément** dans .env
✅ **Switch automatique** via ENVIRONMENT

**Les deux bases sont visibles et accessibles en même temps !** 🚀

---

**Date** : 2025-10-07
**Version** : 2.0.0
**Statut** : ✅ Opérationnel - Deux bases actives
