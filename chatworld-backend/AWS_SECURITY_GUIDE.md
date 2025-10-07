# 🔒 AWS Security Groups Configuration Guide

## ChatWorld Production Database Security

> **CRITICAL**: This guide explains how to properly secure your AWS RDS database

---

## 📋 Current AWS RDS Instance

- **Host**: `chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com`
- **Region**: `eu-north-1` (Stockholm)
- **Port**: `5432` (PostgreSQL)
- **Database**: `chatworld_prod` (Real user data)

---

## ⚠️ Current Security Issues

### Problem Identified

Your current AWS Security Group has **Rule 4** with source `0.0.0.0/0`:

```
❌ Rule 4: TCP | Port 5432 | Source: 0.0.0.0/0
```

**Why this is dangerous:**
- Exposes your database to the **entire internet**
- Makes it vulnerable to:
  - Brute force attacks
  - Password cracking attempts
  - Unauthorized access attempts
  - DDoS attacks
- Violates security best practices
- Could lead to data breaches

---

## ✅ Recommended Security Configuration

### Step 1: Access AWS Console

1. Go to [AWS Console](https://console.aws.amazon.com/)
2. Navigate to: **RDS → Databases**
3. Select your database: `chatworld`
4. Click on **VPC security groups** (under Connectivity & security)

### Step 2: Remove Dangerous Rule

**DELETE Rule 4 immediately:**
```
❌ REMOVE: 0.0.0.0/0 on port 5432
```

### Step 3: Add Specific Rules

#### Recommended Inbound Rules:

| #   | Type       | Protocol | Port | Source              | Description              |
|-----|------------|----------|------|---------------------|--------------------------|
| 1   | PostgreSQL | TCP      | 5432 | `sg-backend-prod`   | Backend server (EC2)     |
| 2   | PostgreSQL | TCP      | 5432 | `YOUR_IP/32`        | Admin access (your IP)   |
| 3   | PostgreSQL | TCP      | 5432 | `OFFICE_IP/32`      | Office access (optional) |

---

## 🏗️ Option 1: Backend on AWS EC2 (Recommended)

If your backend runs on AWS EC2:

### Configuration:

```
Source: sg-xxxxxxxxx (Backend Security Group ID)
Port: 5432
Protocol: TCP
Description: ChatWorld Backend Server
```

### Advantages:
✅ Most secure (internal AWS communication)
✅ No public IP exposure
✅ Automatic IP management
✅ Scalable (add multiple instances)

### Implementation:

1. Create Security Group for your backend EC2:
   ```
   Name: chatworld-backend-sg
   Description: ChatWorld Backend Servers
   ```

2. In RDS Security Group, add inbound rule:
   ```
   Type: PostgreSQL
   Port: 5432
   Source: sg-xxxxxxxxx (chatworld-backend-sg)
   ```

---

## 🌐 Option 2: External Server (Fixed IP)

If your backend runs on external server (DigitalOcean, Heroku, etc.):

### Get Your Server IP:

```bash
# On your production server, run:
curl ifconfig.me
```

Example output: `104.248.120.45`

### Configuration:

```
Source: 104.248.120.45/32
Port: 5432
Protocol: TCP
Description: ChatWorld Production Backend
```

**Note**: `/32` means only this **exact IP** can connect (most restrictive)

---

## 🏢 Option 3: Multiple Locations

If you need access from multiple locations:

### Add separate rules for each:

```
Rule 1: 104.248.120.45/32  (Production Backend)
Rule 2: 85.165.45.78/32    (Admin Home IP)
Rule 3: 195.12.88.0/24     (Office Network)
```

**Important**: Use `/32` for single IPs, never use `/0`

---

## 📱 Option 4: Dynamic IP (VPN Recommended)

If your IP changes frequently:

### Solutions:

1. **Best**: Use AWS VPN or EC2 bastion host
2. **Good**: Update security group when IP changes
3. **Acceptable**: Use your ISP's IP range (smallest possible, like `/24`)

### Update IP via AWS CLI:

```bash
# Revoke old rule
aws ec2 revoke-security-group-ingress \
  --group-id sg-xxxxx \
  --ip-permissions IpProtocol=tcp,FromPort=5432,ToPort=5432,IpRanges='[{CidrIp=OLD_IP/32}]'

# Add new rule
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxx \
  --ip-protocol tcp \
  --port 5432 \
  --cidr YOUR_NEW_IP/32
```

---

## 🔐 Additional Security Measures

### 1. SSL/TLS Encryption (Already Enabled ✓)

Your `.env.production` has:
```bash
DB_SSL=require
```

This ensures all connections are encrypted.

### 2. Strong Passwords

```bash
# Generate strong password (32 characters):
openssl rand -base64 32
```

**Update every 90 days**

### 3. Database User Permissions

Create a limited user for your application:

```sql
-- Connect as postgres superuser
CREATE USER chatworld_app WITH PASSWORD 'strong_password_here';

-- Grant only necessary permissions
GRANT CONNECT ON DATABASE postgres TO chatworld_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO chatworld_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO chatworld_app;

-- Revoke dangerous permissions
REVOKE CREATE ON SCHEMA public FROM chatworld_app;
```

### 4. Enable AWS RDS Features

#### Parameter Group Settings:
```
log_connections = 1
log_disconnections = 1
log_duration = 1
log_statement = 'ddl'
```

#### Enable Automated Backups:
- Backup retention: **30 days** (recommended)
- Backup window: **03:00-04:00 UTC**
- Maintenance window: **Sunday 04:00-05:00 UTC**

#### Enable Encryption:
- Encryption at rest: **Enabled**
- Use AWS KMS key

#### Enable Enhanced Monitoring:
- Granularity: **1 minute**
- Monitor: CPU, Memory, Disk I/O, Network

### 5. CloudWatch Alarms

Create alarms for:

```
- Failed connection attempts > 10 in 5 minutes
- CPU utilization > 80% for 10 minutes
- Free storage space < 10 GB
- Database connections > 90% of max
```

### 6. VPC Configuration

Ensure RDS is in **private subnet**:
- Not publicly accessible
- Accessible only via VPC peering or VPN

---

## 🔧 Step-by-Step Implementation

### Complete Security Setup:

```bash
# 1. Get your current server IP
curl ifconfig.me

# 2. Access AWS Console
# Go to: AWS Console → RDS → chatworld → Security Groups

# 3. Edit Inbound Rules
# Click: "Edit inbound rules"

# 4. Remove Rule 4
# Delete: 0.0.0.0/0 rule

# 5. Add Your Server IP
Type: PostgreSQL
Port: 5432
Source: YOUR_IP/32
Description: ChatWorld Production Backend

# 6. Add Your Admin IP (for maintenance)
Type: PostgreSQL
Port: 5432
Source: YOUR_ADMIN_IP/32
Description: Admin Access

# 7. Save Rules
# Click: "Save rules"

# 8. Test Connection
psql "postgresql://postgres:PASSWORD@chatworld.cvemqky6k6xv.eu-north-1.rds.amazonaws.com:5432/postgres?sslmode=require"
```

---

## ✅ Security Checklist

Before marking complete, verify:

- [ ] Removed `0.0.0.0/0` rule
- [ ] Added specific IP rules with `/32`
- [ ] SSL/TLS enabled (`DB_SSL=require`)
- [ ] Strong database password (16+ characters)
- [ ] Automated backups enabled (30 days retention)
- [ ] Encryption at rest enabled
- [ ] CloudWatch monitoring active
- [ ] CloudWatch alarms configured
- [ ] Database user has minimal permissions
- [ ] RDS in private subnet (if possible)
- [ ] Connection tested successfully

---

## 📊 Monitoring Access

### View Recent Connections:

```sql
-- Connect to your database
SELECT
    datname,
    usename,
    client_addr,
    backend_start,
    state
FROM pg_stat_activity
WHERE datname = 'postgres'
ORDER BY backend_start DESC;
```

### Check Failed Connections (CloudWatch Logs):

1. AWS Console → RDS → chatworld
2. Logs & events → View logs
3. Filter: `postgresql.log`
4. Look for: `FATAL: password authentication failed`

---

## 🚨 Incident Response

### If you suspect unauthorized access:

```bash
# 1. Immediately rotate password
ALTER USER postgres WITH PASSWORD 'NEW_STRONG_PASSWORD';

# 2. Update .env.production with new password
DB_PASSWORD=NEW_STRONG_PASSWORD

# 3. Restart backend application

# 4. Check for suspicious queries
SELECT * FROM pg_stat_activity;

# 5. Review CloudWatch logs for unusual activity

# 6. Consider creating RDS snapshot before investigation

# 7. Contact AWS Support if needed
```

---

## 📚 Additional Resources

- [AWS RDS Security Best Practices](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.Security.html)
- [PostgreSQL Security Checklist](https://www.postgresql.org/docs/current/security-checklist.html)
- [AWS VPC Security](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Security.html)

---

## 🆘 Need Help?

If you're unsure about any step:

1. **Don't guess** - incorrect configuration can lock you out
2. **Test in staging** first if possible
3. **Keep backup access method** (AWS Console access)
4. **Document changes** as you make them
5. **Have rollback plan** ready

---

**Last Updated**: 2025-10-07
**Version**: 1.0
**Maintainer**: ChatWorld DevOps Team
