-- ===================================================================
-- DROP ALL TABLES SCRIPT
-- This script will drop all existing tables to recreate the database schema
-- ===================================================================

-- Drop tables in reverse dependency order (to avoid foreign key constraint issues)

-- Drop interaction and dependent tables first
DROP TABLE IF EXISTS video_shares CASCADE;
DROP TABLE IF EXISTS video_reports CASCADE;
DROP TABLE IF EXISTS photo_reports CASCADE;
DROP TABLE IF EXISTS photo_ratings CASCADE;
DROP TABLE IF EXISTS commentaires CASCADE;

-- Drop collaboration tables
DROP TABLE IF EXISTS interets_collaboration CASCADE;
DROP TABLE IF EXISTS photo_collaboration_requests CASCADE;
DROP TABLE IF EXISTS collaboration_requests CASCADE;

-- Drop product related tables
DROP TABLE IF EXISTS produit_interet CASCADE;

-- Drop notification tables
DROP TABLE IF EXISTS notifications CASCADE;

-- Drop device management tables
DROP TABLE IF EXISTS user_devices CASCADE;
DROP TABLE IF EXISTS push_tokens CASCADE;

-- Drop status tracking tables
DROP TABLE IF EXISTS profile_views CASCADE;
DROP TABLE IF EXISTS unread_counts CASCADE;
DROP TABLE IF EXISTS presence CASCADE;
DROP TABLE IF EXISTS typing_status CASCADE;

-- Drop messaging tables
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;

-- Drop relationship tables
DROP TABLE IF EXISTS blocages CASCADE;
DROP TABLE IF EXISTS user_relations CASCADE;
DROP TABLE IF EXISTS followers CASCADE;

-- Drop content tables
DROP TABLE IF EXISTS offres_collaboration CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS stories CASCADE;
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS photos CASCADE;

-- Drop core tables
DROP TABLE IF EXISTS utilisateurs CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- Drop extensions (optional - only if you want to completely reset)
-- DROP EXTENSION IF EXISTS "uuid-ossp";

-- Message
SELECT 'All tables have been dropped successfully!' as status;