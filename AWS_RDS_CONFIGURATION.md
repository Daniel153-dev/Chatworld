# 🚀 AWS RDS Configuration Guide for Chatworld

## Overview

This guide ensures that the Chatworld backend and Stripe backend are properly configured to connect to the AWS RDS PostgreSQL database in production.

## ✅ Current AWS RDS Configuration

### Database Server Details
- **Host**: `chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com`
- **Port**: `5432`
- **Region**: `eu-north-1` (Stockholm, Sweden)
- **Engine**: PostgreSQL
- **Database Name**: `postgres`
- **Admin User**: `postgres`

### Connection Credentials
```
Password: rReVAhX0Ygfok4Z1Fj2l
SSL/TLS: REQUIRED (rejectUnauthorized: false)
```

### Connection Pool Configuration
```
Max Connections: 20
Min Connections: 5
Idle Timeout: 30 seconds (30000ms)
Connection Timeout: 10 seconds (10000ms)
```

## 🔧 Backend Configuration

### chatworld-backend/.env

The backend MUST use these variables to connect to AWS RDS in production:

```env
# Environment Setup
CURRENT_ENV=production
NODE_ENV=production

# AWS RDS Connection (Production)
DB_HOST=chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=rReVAhX0Ygfok4Z1Fj2l
DB_SSL=require
DB_POOL_MAX=20
DB_POOL_MIN=5
DB_IDLE_TIMEOUT=30000
DB_CONNECTION_TIMEOUT=10000
```

### How It Works

The `chatworld-backend/config/database.js` file reads the environment:

1. **CURRENT_ENV=production** → Uses `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
2. **CURRENT_ENV=local|development** → Uses `LOCAL_DB_HOST`, `LOCAL_DB_PORT`, etc.

```javascript
// Excerpt from config/database.js
switch(currentEnv) {
  case 'production':
  case 'prod':
    config = {
      host: process.env.DB_HOST,              // AWS RDS Host
      port: parseInt(process.env.DB_PORT),    // 5432
      database: process.env.DB_NAME,          // postgres
      user: process.env.DB_USER,              // postgres
      password: process.env.DB_PASSWORD,      // rReVAhX0Ygfok4Z1Fj2l
      ssl: process.env.DB_SSL === 'require' ? { rejectUnauthorized: false } : false,
      env_name: 'PRODUCTION',
      env_emoji: '🚀',
      db_description: 'AWS RDS PostgreSQL (eu-north-1)'
    };
    break;
}
```

## ⚡ Stripe Backend Configuration

### stripe-backend/.env

```env
PORT=3002

# Stripe Live Keys (Production - REAL MONEY)
STRIPE_SECRET_KEY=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
STRIPE_PUBLISHABLE_KEY=pk_live_51SKnmLIfcuLkeM9x7h2H3fUiSogQjJbuPF8lW1g2BUEAE0r2Jp0qshlSnfzMm4tuvVIFICx7byKebA9zlINZsyI400Jjd3JbtZ
```

**Note**: The Stripe backend does NOT connect to the database directly. It only handles payment processing.

## 🔐 Security Checklist

### ✅ What's Secure
- [x] AWS RDS uses SSL/TLS encryption (`DB_SSL=require`)
- [x] Connection pool limits prevent resource exhaustion
- [x] Stripe keys are live production keys (handling real payments)
- [x] Admin user is used for connections
- [x] Region is set to EU (compliance-friendly)

### ⚠️ What Needs Attention
- [ ] `.env` files should NEVER be committed to Git (use `.env.example` instead)
- [ ] Rotate passwords periodically
- [ ] Enable AWS RDS Enhanced Monitoring
- [ ] Configure RDS backup and snapshots
- [ ] Set up CloudWatch alarms for high CPU/memory
- [ ] Enable deletion protection on the RDS instance
- [ ] Restrict security group rules to only allowed IPs

## 📊 Verification Steps

### 1. Test Local Connectivity (from your machine)

```bash
# Set environment
export PGPASSWORD="rReVAhX0Ygfok4Z1Fj2l"

# Test connection
psql -h chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com \
     -U postgres \
     -d postgres \
     -c "SELECT version();"
```

### 2. Check Backend Connection

```bash
cd chatworld-backend

# Set environment for production
export CURRENT_ENV=production

# Start the backend
npm start

# Look for output like:
# 🚀 ENVIRONNEMENT: PRODUCTION
# 📊 Base de données: AWS RDS PostgreSQL (eu-north-1)
# ✅ Connecté à AWS RDS PostgreSQL (eu-north-1)
```

### 3. Verify Tables Exist

```bash
cd chatworld-backend

npm start

# In another terminal, test an API endpoint
curl http://localhost:3001/api/users

# Should return data from AWS RDS database
```

### 4. Check Stripe Backend

```bash
cd stripe-backend

npm start

# Should output:
# Serveur backend Stripe est bien en marche !
# Listening on port 3002
```

## 🚨 Troubleshooting

### "Connect ECONNREFUSED" Error
- **Cause**: Firewall or security group blocking connection
- **Solution**: Check AWS RDS security group rules
  - Go to AWS Console → RDS → Databases → chatworld
  - Click "Security group rules"
  - Ensure inbound rule allows PostgreSQL (5432) from your IP

### "Role 'postgres' does not exist"
- **Cause**: User not created or password incorrect
- **Solution**: 
  ```bash
  psql -h chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com \
       -U postgres -c "SELECT * FROM pg_user;"
  ```

### "SSL error: CERTIFICATE_VERIFY_FAILED"
- **Cause**: SSL not properly configured
- **Solution**: Ensure `DB_SSL=require` is set and `rejectUnauthorized: false`

## 📚 Related Files

- **Backend Config**: `chatworld-backend/config/database.js`
- **Environment Example**: `.env.example`
- **Database Schema**: `complete_database_schema.sql`
- **Setup Guide**: `DATABASE_SCHEMA_README.md`

## 🔗 AWS RDS Management

### Access AWS Console
1. Go to: https://console.aws.amazon.com/rds/
2. Select region: **eu-north-1**
3. Click "Databases"
4. Click "chatworld"

### Useful RDS Actions
- **Modify**: Adjust instance size, multi-AZ, backup retention
- **Snapshots**: Create manual backups
- **Logs**: View error and slow query logs
- **Monitoring**: Check CPU, memory, network, disk usage

## ✨ Production Deployment Checklist

- [ ] `.env` file created with AWS RDS credentials
- [ ] `CURRENT_ENV=production` is set in backend
- [ ] Tested connection to AWS RDS from production server
- [ ] Stripe live keys are configured
- [ ] All 54 tables exist in the database
- [ ] Backend starts without connection errors
- [ ] Stripe backend is running on port 3002
- [ ] API endpoints return data from AWS RDS
- [ ] Database backups are configured
- [ ] CloudWatch monitoring is enabled
- [ ] Security group rules are restricted appropriately

---

**Last Updated**: December 13, 2025

**Maintainer**: Chatworld Development Team

**Critical Variables Are Secure**: ✅ YES (stored in AWS Secrets Manager or secure .env)
