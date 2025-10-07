# 🚀 Guide Rapide - ChatWorld

## Configuration Actuelle dans .env

Votre fichier `.env` contient maintenant **les deux configurations** :

### 🚀 Production (Active)
```
✅ AWS RDS PostgreSQL
✅ Host: chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com
✅ Database: postgres
✅ SSL/TLS: Activé
✅ Wasabi S3: photoprofil
```

### 🛠️ Development (Commentée)
```
📝 PostgreSQL Local
📝 Host: localhost
📝 Database: chatworld_dev
📝 Stockage: Local
```

---

## 🎯 Switch Entre Environnements

### Basculer en Local (Development)
```bash
npm run env:dev
```
**Résultat :** Active la config locale commentée dans `.env`

### Basculer en Production
```bash
ENV_SWITCH_CONFIRM=yes npm run env:prod
```
**Résultat :** Active la config AWS RDS dans `.env`

### Voir Environnement Actif
```bash
npm run env:status
```

---

## 📋 Workflow Rapide

### Développement Local
```bash
# 1. Activer local
npm run env:dev

# 2. Créer la base (première fois)
createdb chatworld_dev

# 3. Générer données fictives
npm run seed:dev

# 4. Démarrer
npm run dev
```

### Production
```bash
# 1. Activer production
ENV_SWITCH_CONFIRM=yes npm run env:prod

# 2. Vérifier
npm run env:status

# 3. Démarrer
npm start
```

---

## 🔍 Vérification Rapide

### Quelle config est active ?
```bash
npm run env:status
```

**Si "Production" :**
- Base: AWS RDS
- Données: Réelles
- Wasabi: Actif

**Si "Development" :**
- Base: localhost
- Données: Fictives
- Stockage: Local

---

## 📁 Fichiers Importants

| Fichier | Utilisation |
|---------|-------------|
| `.env` | Config active (change automatiquement) |
| `.env.production` | Template AWS RDS |
| `.env.local` | Template local |

**⚠️ Important :** Ne modifiez jamais `.env` directement !
Utilisez `npm run env:dev` ou `npm run env:prod`

---

## 💡 Commandes Essentielles

```bash
# Environnements
npm run env:dev          # → Local
npm run env:prod         # → AWS RDS
npm run env:status       # → Voir actif

# Développement
npm run seed:dev         # → Données fictives
npm run dev              # → Start dev

# Production
npm start                # → Start prod
```

---

## ⚠️ Sécurité AWS (URGENT)

**Règle dangereuse détectée :**
```
❌ 0.0.0.0/0 sur port 5432
```

**Action :**
1. AWS Console → RDS → Security Groups
2. SUPPRIMER règle `0.0.0.0/0`
3. Ajouter `VOTRE_IP/32`

```bash
# Obtenir votre IP
curl ifconfig.me
```

---

## 🎉 C'est tout !

**Pour développer :**
```bash
npm run env:dev && npm run seed:dev && npm run dev
```

**Pour déployer :**
```bash
ENV_SWITCH_CONFIRM=yes npm run env:prod && npm start
```

---

**Version :** 1.0.0
**Date :** 2025-10-07
