# Complete Database Schema - Chatworld

## 📋 Overview

The `complete_database_schema.sql` file contains the **complete database schema** for the Chatworld application with all **54 tables** and their structure.

This file replaces the individual SQL table files that were previously in the "toutes les tables sql" folder.

## 📊 Tables Included (54 total)

The schema includes all tables for:
- **User Management**: utilisateurs, user_relations, followers, user_devides
- **Messages & Conversations**: messages, conversation, commentaire
- **Notifications**: notification, unread_counts, push_tokens
- **Media**: photos, photo_rating, photo_reposts, photo_collaboration_requets
- **Stories**: strories
- **Products**: producst, produit_interet
- **Collaborations**: collaboration, offres_collaboration, interets_collaboration
- **Other**: blocage, presence, typing_status, profile_views

## 🚀 How to Use

### Option 1: Initialize a Fresh Database

```bash
# Connect to PostgreSQL and create the database
psql -h localhost -U postgres

# In psql shell:
CREATE DATABASE chatworld;
```

Then run the schema file:

```bash
psql -h localhost -U postgres -d chatworld -f complete_database_schema.sql
```

### Option 2: Using the Schema File with Environment Variables

```bash
# Set PostgreSQL credentials
export PGPASSWORD="your_password"

# Run the schema
psql -h localhost -U postgres -d chatworld -f complete_database_schema.sql

# Unset password
unset PGPASSWORD
```

### Option 3: On Windows PowerShell

```powershell
$env:PGPASSWORD = "your_password"
psql -h localhost -U postgres -d chatworld -f "path/to/complete_database_schema.sql"
```

## 📝 File Details

- **Filename**: `complete_database_schema.sql`
- **Size**: ~136 KB
- **Tables**: 54
- **Generated**: Using `pg_dump --schema-only --create`
- **Format**: Standard PostgreSQL SQL format

## ✅ Verification

After running the schema file, verify all tables were created:

```bash
psql -h localhost -U postgres -d chatworld -c "\dt"
```

You should see all 54 tables listed.

Or in PostgreSQL:

```sql
SELECT COUNT(*) as nombre_tables FROM information_schema.tables WHERE table_schema = 'public';
```

This should return **54**.

## 🔧 For Development Team

When setting up a new local development environment:

1. Clone the repository
2. Create the PostgreSQL database
3. Run this schema file
4. Install dependencies: `npm install` (in each service folder)
5. Configure `.env` files
6. Start the application

## 📌 Notes

- This file contains **schema only** (no data)
- Perfect for initializing development and testing environments
- Use database backups (`.backup` or `.sql` files with data) for production data restoration
- All table definitions are included with proper relationships and constraints

## 🔗 Related Files

- Backend configuration: `chatworld-backend/.env`
- Frontend configuration: `chatworld-frontend/.env`
- Stripe backend: `stripe-backend/`

For questions or issues with the database setup, refer to:
- `GUIDE_COMPLET_BACKUP_DATABASE.md`
- `DATABASE_BACKUP_GUIDE.md`

---

**Last Updated**: December 13, 2025
