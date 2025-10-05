-- ===================================================================
-- ChatWorld Complete Database Schema
-- PostgreSQL Database Schema for ChatWorld Application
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
CREATE TABLE public.utilisateurs (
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

ALTER TABLE public.utilisateurs
    ADD CONSTRAINT utilisateurs_email_numero_de_telephone_key UNIQUE (email, numero_de_telephone);

ALTER TABLE public.utilisateurs
    ADD CONSTRAINT utilisateurs_pkey PRIMARY KEY (id);

ALTER TABLE public.utilisateurs
    ADD CONSTRAINT utilisateurs_username_key UNIQUE (username);

CREATE TRIGGER update_utilisateurs_updated_at BEFORE UPDATE ON public.utilisateurs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Videos table
CREATE TABLE public.videos (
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

ALTER TABLE public.videos
    ADD CONSTRAINT videos_pkey PRIMARY KEY (id);

ALTER TABLE public.videos
    ADD CONSTRAINT videos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;

ALTER TABLE public.videos
    ADD CONSTRAINT videos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- CONTENT TABLES (Tables that depend on users)
-- ===================================================================

-- Photos table
CREATE TABLE public.photos (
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

ALTER TABLE public.photos
    ADD CONSTRAINT photos_pkey PRIMARY KEY (id);

ALTER TABLE public.photos
    ADD CONSTRAINT photos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;

ALTER TABLE public.photos
    ADD CONSTRAINT photos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Stories table
CREATE TABLE public.stories (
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

ALTER TABLE public.stories
    ADD CONSTRAINT stories_pkey PRIMARY KEY (id);

ALTER TABLE public.stories
    ADD CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);

-- Products table
CREATE TABLE public.products (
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

ALTER TABLE public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);

ALTER TABLE public.products
    ADD CONSTRAINT products_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);

-- Collaboration offers table
CREATE TABLE public.offres_collaboration (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    titre text NOT NULL,
    description text NOT NULL,
    image_url text,
    utilisateur_id uuid NOT NULL,
    date_creation timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.offres_collaboration
    ADD CONSTRAINT offres_collaboration_pkey PRIMARY KEY (id);

ALTER TABLE public.offres_collaboration
    ADD CONSTRAINT offres_collaboration_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- RELATIONSHIP TABLES (Tables that create relationships between users)
-- ===================================================================

-- Followers table
CREATE TABLE public.followers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    date_creation timestamp with time zone DEFAULT now()
);

ALTER TABLE public.followers
    ADD CONSTRAINT followers_follower_id_following_id_key UNIQUE (follower_id, following_id);

ALTER TABLE public.followers
    ADD CONSTRAINT followers_pkey PRIMARY KEY (id);

ALTER TABLE public.followers
    ADD CONSTRAINT followers_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.followers
    ADD CONSTRAINT followers_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- User relations table
CREATE TABLE public.user_relations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    status text,
    is_blocked boolean,
    blocked_by uuid,
    created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_pkey PRIMARY KEY (id);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id);

-- Blocages table
CREATE TABLE public.blocages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    bloqueur_id uuid NOT NULL,
    bloque_id uuid NOT NULL,
    date_blocage timestamp with time zone DEFAULT now()
);

ALTER TABLE public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_bloque_id_key UNIQUE (bloqueur_id, bloque_id);

ALTER TABLE public.blocages
    ADD CONSTRAINT blocages_pkey PRIMARY KEY (id);

ALTER TABLE public.blocages
    ADD CONSTRAINT blocages_bloque_id_fkey FOREIGN KEY (bloque_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_fkey FOREIGN KEY (bloqueur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- MESSAGING SYSTEM TABLES
-- ===================================================================

-- Conversations table
CREATE TABLE public.conversations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user1_id uuid,
    user2_id uuid,
    status text DEFAULT 'active'::text,
    last_message_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    unread_count integer DEFAULT 0 NOT NULL,
    last_message_receiver_id text,
    last_message_content text,
    last_message_timestamp timestamp with time zone,
    last_message_sender_id text,
    participants uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    CONSTRAINT conversations_status_check CHECK ((status = ANY (ARRAY['active'::text, 'archived'::text, 'pending'::text])))
);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user1_id_user2_id_key UNIQUE (user1_id, user2_id);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user1_id_fkey FOREIGN KEY (user1_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user2_id_fkey FOREIGN KEY (user2_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Messages table
CREATE TABLE public.messages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    content text,
    created_at timestamp with time zone DEFAULT now(),
    status text DEFAULT 'sent'::text NOT NULL,
    video_url text,
    deleted_for_user_id uuid,
    conversation_status text DEFAULT 'active'::text,
    story_id uuid,
    story_owner_id uuid,
    story_media_url text,
    story_media_type text,
    story_caption text,
    is_read boolean DEFAULT false NOT NULL,
    conversation_id text,
    temp_id text,
    CONSTRAINT messages_conversation_status_check CHECK ((conversation_status = ANY (ARRAY['active'::text, 'pending_acceptance'::text, 'blocked'::text])))
);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);

CREATE INDEX idx_messages_created_at_desc ON public.messages USING btree (created_at DESC);

CREATE INDEX idx_messages_receiver_id ON public.messages USING btree (receiver_id);

CREATE INDEX idx_messages_receiver_sender_created ON public.messages USING btree (receiver_id, sender_id, created_at DESC);

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);

CREATE INDEX idx_messages_sender_receiver_created ON public.messages USING btree (sender_id, receiver_id, created_at DESC);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id);

-- Typing status table
CREATE TABLE public.typing_status (
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    is_typing boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_pkey PRIMARY KEY (sender_id, receiver_id);

CREATE TRIGGER update_typing_status_updated_at BEFORE UPDATE ON public.typing_status FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id);

-- ===================================================================
-- INTERACTION TABLES (Comments, Ratings, etc.)
-- ===================================================================

-- Comments table (depends on photos and videos tables)
CREATE TABLE public.commentaires (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid,
    photo_id uuid,
    utilisateur_id uuid,
    contenu text NOT NULL,
    date_creation timestamp with time zone DEFAULT now(),
    creator_id uuid
);

ALTER TABLE public.commentaires
    ADD CONSTRAINT commentaires_pkey PRIMARY KEY (id);

ALTER TABLE public.commentaires
    ADD CONSTRAINT commentaires_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.commentaires
    ADD CONSTRAINT commentaires_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.commentaires
    ADD CONSTRAINT commentaires_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;

-- Photo ratings table
CREATE TABLE public.photo_ratings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    user_id uuid NOT NULL,
    rating smallint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.photo_ratings
    ADD CONSTRAINT photo_ratings_photo_id_user_id_key UNIQUE (photo_id, user_id);

ALTER TABLE public.photo_ratings
    ADD CONSTRAINT photo_ratings_pkey PRIMARY KEY (id);

ALTER TABLE public.photo_ratings
    ADD CONSTRAINT photo_ratings_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.photo_ratings
    ADD CONSTRAINT photo_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Photo reports table
CREATE TABLE public.photo_reports (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reported_user_id uuid NOT NULL,
    reason text NOT NULL,
    description text,
    status text DEFAULT 'pending'::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    CONSTRAINT photo_reports_reason_check CHECK ((reason = ANY (ARRAY['contenu_inapproprie'::text, 'spam'::text, 'harcelement'::text, 'fausses_informations'::text, 'violation_droits_auteur'::text, 'contenu_haineux'::text, 'autre'::text]))),
    CONSTRAINT photo_reports_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'resolved'::text, 'dismissed'::text])))
);

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_reporter_id_key UNIQUE (photo_id, reporter_id);

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_pkey PRIMARY KEY (id);

CREATE INDEX idx_photo_reports_created_at ON public.photo_reports USING btree (created_at);

CREATE INDEX idx_photo_reports_photo_id ON public.photo_reports USING btree (photo_id);

CREATE INDEX idx_photo_reports_status ON public.photo_reports USING btree (status);

CREATE TRIGGER update_photo_reports_updated_at BEFORE UPDATE ON public.photo_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_reports
    ADD CONSTRAINT photo_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.utilisateurs(id);

-- Video reports table
CREATE TABLE public.video_reports (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reported_user_id uuid NOT NULL,
    reason text NOT NULL,
    description text,
    status text DEFAULT 'pending'::text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    CONSTRAINT video_reports_reason_check CHECK ((reason = ANY (ARRAY['contenu_inapproprie'::text, 'spam'::text, 'harcelement'::text, 'fausses_informations'::text, 'violation_droits_auteur'::text, 'contenu_haineux'::text, 'autre'::text]))),
    CONSTRAINT video_reports_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'resolved'::text, 'dismissed'::text])))
);

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_video_id_reporter_id_key UNIQUE (video_id, reporter_id);

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_pkey PRIMARY KEY (id);

CREATE INDEX idx_video_reports_created_at ON public.video_reports USING btree (created_at);

CREATE INDEX idx_video_reports_video_id ON public.video_reports USING btree (video_id);

CREATE INDEX idx_video_reports_status ON public.video_reports USING btree (status);

CREATE TRIGGER update_video_reports_updated_at BEFORE UPDATE ON public.video_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.video_reports
    ADD CONSTRAINT video_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.utilisateurs(id);

-- Video shares table
CREATE TABLE public.video_shares (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    user_id uuid NOT NULL,
    shared_via text DEFAULT 'app'::text,
    created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.video_shares
    ADD CONSTRAINT video_shares_pkey PRIMARY KEY (id);

CREATE INDEX idx_video_shares_video_id ON public.video_shares USING btree (video_id);

CREATE INDEX idx_video_shares_user_id ON public.video_shares USING btree (user_id);

ALTER TABLE public.video_shares
    ADD CONSTRAINT video_shares_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;

ALTER TABLE public.video_shares
    ADD CONSTRAINT video_shares_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- COLLABORATION SYSTEM TABLES
-- ===================================================================

-- Collaboration requests table (depends on videos table)
CREATE TABLE public.collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_pkey PRIMARY KEY (id);

ALTER TABLE public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;

-- Photo collaboration requests table
CREATE TABLE public.photo_collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_pkey PRIMARY KEY (id);

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Collaboration interests table
CREATE TABLE public.interets_collaboration (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    offre_id uuid NOT NULL,
    utilisateur_id uuid NOT NULL,
    date_interet timestamp with time zone DEFAULT now() NOT NULL,
    message_interet text
);

ALTER TABLE public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_offre_id_utilisateur_id_key UNIQUE (offre_id, utilisateur_id);

ALTER TABLE public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_pkey PRIMARY KEY (id);

ALTER TABLE public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_offre_id_fkey FOREIGN KEY (offre_id) REFERENCES public.offres_collaboration(id) ON DELETE CASCADE;

ALTER TABLE public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- PRODUCT INTEREST TABLES
-- ===================================================================

-- Product interest table
CREATE TABLE public.produit_interet (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    product_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_pkey PRIMARY KEY (id);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_product_id_key UNIQUE (user_id, product_id);

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;

ALTER TABLE public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- NOTIFICATION SYSTEM TABLES
-- ===================================================================

-- Notifications table
CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    recipient_id uuid,
    sender_id uuid,
    type text NOT NULL,
    is_read boolean DEFAULT false,
    content text,
    related_entity_id uuid,
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT check_no_self_notification CHECK ((recipient_id <> sender_id))
);

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at DESC);

CREATE INDEX idx_notifications_recipient_id ON public.notifications USING btree (recipient_id);

CREATE INDEX idx_notifications_recipient_unread ON public.notifications USING btree (recipient_id, is_read) WHERE (is_read = false);

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- DEVICE AND TOKEN MANAGEMENT TABLES
-- ===================================================================

-- Push tokens table
CREATE TABLE public.push_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    platform text DEFAULT 'android'::text NOT NULL
);

ALTER TABLE public.push_tokens
    ADD CONSTRAINT push_tokens_pkey PRIMARY KEY (id);

ALTER TABLE public.push_tokens
    ADD CONSTRAINT push_tokens_token_key UNIQUE (token);

ALTER TABLE public.push_tokens
    ADD CONSTRAINT push_tokens_user_id_key UNIQUE (user_id);

ALTER TABLE public.push_tokens
    ADD CONSTRAINT push_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- User devices table
CREATE TABLE public.user_devices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    fcm_token text NOT NULL,
    platform text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_fcm_token_key UNIQUE (fcm_token);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_pkey PRIMARY KEY (id);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- ===================================================================
-- STATUS AND TRACKING TABLES
-- ===================================================================

-- Presence table
CREATE TABLE public.presence (
    user_id uuid NOT NULL,
    online boolean,
    last_seen timestamp with time zone,
    updated_at timestamp with time zone
);

ALTER TABLE public.presence
    ADD CONSTRAINT presence_pkey PRIMARY KEY (user_id);

ALTER TABLE public.presence
    ADD CONSTRAINT presence_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Unread counts table
CREATE TABLE public.unread_counts (
    user_id uuid NOT NULL,
    count integer,
    updated_at timestamp with time zone
);

ALTER TABLE public.unread_counts
    ADD CONSTRAINT unread_counts_pkey PRIMARY KEY (user_id);

ALTER TABLE public.unread_counts
    ADD CONSTRAINT unread_counts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);

-- Profile views table
CREATE TABLE public.profile_views (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    viewer_id uuid NOT NULL,
    viewed_profile_id uuid NOT NULL,
    view_week date DEFAULT date_trunc('week'::text, (CURRENT_DATE)::timestamp with time zone) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_pkey PRIMARY KEY (id);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_viewer_id_viewed_profile_id_view_week_key UNIQUE (viewer_id, viewed_profile_id, view_week);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_viewed_profile_id_fkey FOREIGN KEY (viewed_profile_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


avoir tous les utilisateurs:
SELECT * FROM utilisateurs;


donne le badgebleu a un utilisateur:

rechercher d'abord l'utilisateur
1-SELECT *
FROM utilisateurs
WHERE nom = 'le nom de l'utilisateur';


2-UPDATE utilisateurs
SET badge_verified = TRUE
WHERE id = 'l'id de l'utilisateur';

suprimer une video :

SELECT * FROM videos;

SELECT * FROM videos;DELETE FROM videos
WHERE id = 'f855aa95-a224-4c23-be10-d77e1c455036';