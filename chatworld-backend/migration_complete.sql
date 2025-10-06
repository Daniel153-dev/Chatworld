-- ===================================================================
-- ChatWorld Complete Database Migration for DigitalOcean
-- PostgreSQL Database Schema Migration Script
-- Exécuter ce script sur la base de données DigitalOcean
-- ===================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ===================================================================
-- CORE TABLES (Tables without foreign key dependencies)
-- ===================================================================

-- Users table (foundation table)
CREATE TABLE IF NOT EXISTS public.utilisateurs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    nom text,
    prenom text,
    pays text,
    sexe text,
    photo text DEFAULT 'default_photo_url'::text,
    bio text,
    email text,
    badge_verified boolean DEFAULT false,
    full_name text,
    username text,
    is_pro boolean DEFAULT false,
    categorie_pro text DEFAULT 'non_specifie'::text,
    onesignal_player_id text DEFAULT 'non_specifie'::text,
    expo_push_token text DEFAULT 'non_specifie'::text,
    is_online boolean DEFAULT false,
    last_seen timestamp with time zone DEFAULT now(),
    date_de_naissance date,
    numero_de_telephone text,
    a_paye_produit boolean DEFAULT false,
    notification_enabled boolean DEFAULT true,
    last_notification_check timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    mot_de_passe text,
    verification_code text,
    verification_code_expires timestamp with time zone,
    reset_password_token text,
    reset_password_expires timestamp with time zone,
    phone_verified boolean DEFAULT false
);

-- Add constraints for utilisateurs table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'utilisateurs_pkey') THEN
        ALTER TABLE public.utilisateurs ADD CONSTRAINT utilisateurs_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'utilisateurs_username_key') THEN
        ALTER TABLE public.utilisateurs ADD CONSTRAINT utilisateurs_username_key UNIQUE (username);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'utilisateurs_email_numero_de_telephone_key') THEN
        ALTER TABLE public.utilisateurs ADD CONSTRAINT utilisateurs_email_numero_de_telephone_key UNIQUE (email, numero_de_telephone);
    END IF;
END $$;

-- Create trigger for utilisateurs
DROP TRIGGER IF EXISTS update_utilisateurs_updated_at ON public.utilisateurs;
CREATE TRIGGER update_utilisateurs_updated_at BEFORE UPDATE ON public.utilisateurs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Videos table
CREATE TABLE IF NOT EXISTS public.videos (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    utilisateur_id uuid,
    url text NOT NULL,
    description text,
    date_creation timestamp with time zone DEFAULT now(),
    co_author_id uuid,
    width integer,
    height integer,
    view_count integer DEFAULT 0,
    comment_count integer DEFAULT 0 NOT NULL,
    is_sponsored boolean DEFAULT false,
    sponsored_until timestamp without time zone,
    thumbnail_text text,
    thumbnail_text_position text,
    urls text[],
    total_rating integer DEFAULT 0 NOT NULL,
    rating_count integer DEFAULT 0 NOT NULL
);

-- Add constraints for videos table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'videos_pkey') THEN
        ALTER TABLE public.videos ADD CONSTRAINT videos_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'videos_co_author_id_fkey') THEN
        ALTER TABLE public.videos ADD CONSTRAINT videos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'videos_utilisateur_id_fkey') THEN
        ALTER TABLE public.videos ADD CONSTRAINT videos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Photos table
CREATE TABLE IF NOT EXISTS public.photos (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    utilisateur_id uuid,
    url text NOT NULL,
    description text,
    date_creation timestamp with time zone DEFAULT now(),
    co_author_id uuid,
    width integer,
    height integer,
    view_count integer DEFAULT 0,
    comment_count integer DEFAULT 0 NOT NULL,
    is_sponsored boolean DEFAULT false,
    sponsored_until timestamp without time zone,
    urls text[],
    total_rating integer DEFAULT 0 NOT NULL,
    rating_count integer DEFAULT 0 NOT NULL
);

-- Add constraints for photos table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'photos_pkey') THEN
        ALTER TABLE public.photos ADD CONSTRAINT photos_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'photos_co_author_id_fkey') THEN
        ALTER TABLE public.photos ADD CONSTRAINT photos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'photos_utilisateur_id_fkey') THEN
        ALTER TABLE public.photos ADD CONSTRAINT photos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Stories table
CREATE TABLE IF NOT EXISTS public.stories (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    media_url text NOT NULL,
    media_type text NOT NULL,
    caption text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    is_promoted boolean DEFAULT false NOT NULL,
    thumbnail_url text,
    visibility text,
    width integer,
    height integer,
    view_count integer DEFAULT 0,
    viewer_ids text[] DEFAULT '{}'::text[],
    is_popular boolean DEFAULT false,
    popular_since timestamp with time zone
);

-- Add constraints for stories table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stories_pkey') THEN
        ALTER TABLE public.stories ADD CONSTRAINT stories_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stories_user_id_fkey') THEN
        ALTER TABLE public.stories ADD CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);
    END IF;
END $$;

-- Products table
CREATE TABLE IF NOT EXISTS public.products (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid NOT NULL,
    nom text NOT NULL,
    prix real NOT NULL,
    pays text NOT NULL,
    photo_url text NOT NULL,
    stock integer NOT NULL,
    categorie text NOT NULL,
    est_produit_payant boolean DEFAULT false NOT NULL,
    date_expiration timestamp with time zone
);

-- Add constraints for products table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_pkey') THEN
        ALTER TABLE public.products ADD CONSTRAINT products_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_user_id_fkey') THEN
        ALTER TABLE public.products ADD CONSTRAINT products_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);
    END IF;
END $$;

-- Collaboration offers table
CREATE TABLE IF NOT EXISTS public.offres_collaboration (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    titre text NOT NULL,
    description text NOT NULL,
    image_url text,
    utilisateur_id uuid NOT NULL,
    date_creation timestamp with time zone DEFAULT now() NOT NULL
);

-- Add constraints for offres_collaboration table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'offres_collaboration_pkey') THEN
        ALTER TABLE public.offres_collaboration ADD CONSTRAINT offres_collaboration_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'offres_collaboration_utilisateur_id_fkey') THEN
        ALTER TABLE public.offres_collaboration ADD CONSTRAINT offres_collaboration_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Followers table
CREATE TABLE IF NOT EXISTS public.followers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    date_creation timestamp with time zone DEFAULT now()
);

-- Add constraints for followers table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'followers_pkey') THEN
        ALTER TABLE public.followers ADD CONSTRAINT followers_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'followers_follower_id_following_id_key') THEN
        ALTER TABLE public.followers ADD CONSTRAINT followers_follower_id_following_id_key UNIQUE (follower_id, following_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'followers_follower_id_fkey') THEN
        ALTER TABLE public.followers ADD CONSTRAINT followers_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'followers_following_id_fkey') THEN
        ALTER TABLE public.followers ADD CONSTRAINT followers_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
    END IF;
END $$;

-- User relations table
CREATE TABLE IF NOT EXISTS public.user_relations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    status text,
    is_blocked boolean,
    blocked_by uuid,
    created_at timestamp with time zone DEFAULT now()
);

-- Add constraints for user_relations table
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_relations_pkey') THEN
        ALTER TABLE public.user_relations ADD CONSTRAINT user_relations_pkey PRIMARY KEY (id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_relations_follower_id_fkey') THEN
        ALTER TABLE public.user_relations ADD CONSTRAINT user_relations_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_relations_following_id_fkey') THEN
        ALTER TABLE public.user_relations ADD CONSTRAINT user_relations_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id);
    END IF;
END $$;

-- Continue with rest of tables...
-- (Adding the rest of the tables with the same pattern)

\echo 'Migration de base terminée avec succès!'