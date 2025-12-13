--
-- PostgreSQL database dump
--

\restrict 3SEOrrUPIboMNXlcmFMku2bnFEZn82AYlO4pxOv0lMZCDsWavkD2uaViIaZRVnw

-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: chatworld; Type: DATABASE; Schema: -; Owner: postgres
--

CREATE DATABASE chatworld WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'French_France.1252';


ALTER DATABASE chatworld OWNER TO postgres;

\unrestrict 3SEOrrUPIboMNXlcmFMku2bnFEZn82AYlO4pxOv0lMZCDsWavkD2uaViIaZRVnw
\connect chatworld
\restrict 3SEOrrUPIboMNXlcmFMku2bnFEZn82AYlO4pxOv0lMZCDsWavkD2uaViIaZRVnw

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: calculate_commission(numeric, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.calculate_commission(p_original_amount numeric, p_commission_rate numeric DEFAULT 50.00) RETURNS TABLE(original_amount numeric, recipient_amount numeric, commission_amount numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p_original_amount,
        ROUND(p_original_amount * (100 - p_commission_rate) / 100, 2),
        ROUND(p_original_amount * p_commission_rate / 100, 2);
END;
$$;


ALTER FUNCTION public.calculate_commission(p_original_amount numeric, p_commission_rate numeric) OWNER TO postgres;

--
-- Name: FUNCTION calculate_commission(p_original_amount numeric, p_commission_rate numeric); Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON FUNCTION public.calculate_commission(p_original_amount numeric, p_commission_rate numeric) IS 'Calcule la r├®partition: montant destinataire et commission plateforme';


--
-- Name: create_user_wallet_on_signup(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.create_user_wallet_on_signup() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO user_wallets (user_id, balance, currency)
    VALUES (NEW.id, 0.00, 'USD')
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.create_user_wallet_on_signup() OWNER TO postgres;

--
-- Name: deactivate_expired_sponsorships(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.deactivate_expired_sponsorships() RETURNS void
    LANGUAGE plpgsql
    AS $$

BEGIN

  UPDATE sponsored_videos

  SET is_active = FALSE

  WHERE is_active = TRUE

  AND sponsor_end_date < CURRENT_TIMESTAMP;

END;

$$;


ALTER FUNCTION public.deactivate_expired_sponsorships() OWNER TO postgres;

--
-- Name: deactivate_expired_video_sponsorships(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.deactivate_expired_video_sponsorships() RETURNS void
    LANGUAGE plpgsql
    AS $$

BEGIN

  UPDATE videos

  SET is_sponsored = FALSE,

      sponsored_until = NULL

  WHERE is_sponsored = TRUE

  AND sponsored_until < CURRENT_TIMESTAMP;

END;

$$;


ALTER FUNCTION public.deactivate_expired_video_sponsorships() OWNER TO postgres;

--
-- Name: get_platform_revenue_by_period(date, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_platform_revenue_by_period(p_start_date date, p_end_date date) RETURNS TABLE(total_revenue numeric, total_transactions bigint, avg_commission numeric)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(amount), 0) as total_revenue,
        COUNT(*) as total_transactions,
        COALESCE(AVG(amount), 0) as avg_commission
    FROM platform_earnings
    WHERE status = 'completed'
    AND DATE(created_at) BETWEEN p_start_date AND p_end_date;
END;
$$;


ALTER FUNCTION public.get_platform_revenue_by_period(p_start_date date, p_end_date date) OWNER TO postgres;

--
-- Name: get_total_platform_revenue(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_total_platform_revenue() RETURNS numeric
    LANGUAGE sql
    AS $$
    SELECT COALESCE(SUM(amount), 0) 
    FROM platform_earnings 
    WHERE status = 'completed';
$$;


ALTER FUNCTION public.get_total_platform_revenue() OWNER TO postgres;

--
-- Name: get_user_story_visibility_settings(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_user_story_visibility_settings(p_user_id uuid) RETURNS TABLE(visibility_mode character varying, hidden_user_ids uuid[], allowed_user_ids uuid[])
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(svs.visibility_mode, 'everyone'::VARCHAR(20)) as visibility_mode,
        COALESCE(svs.hidden_user_ids, '{}'::UUID[]) as hidden_user_ids,
        COALESCE(svs.allowed_user_ids, '{}'::UUID[]) as allowed_user_ids
    FROM story_visibility_settings svs
    WHERE svs.user_id = p_user_id
    UNION ALL
    SELECT 
        'everyone'::VARCHAR(20) as visibility_mode,
        '{}'::UUID[] as hidden_user_ids,
        '{}'::UUID[] as allowed_user_ids
    WHERE NOT EXISTS (
        SELECT 1 FROM story_visibility_settings WHERE user_id = p_user_id
    )
    LIMIT 1;
END;
$$;


ALTER FUNCTION public.get_user_story_visibility_settings(p_user_id uuid) OWNER TO postgres;

--
-- Name: increment_video_view_count(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.increment_video_view_count() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

    -- Incrementer le view_count dans la table videos

    UPDATE public.videos

    SET view_count = view_count + 1

    WHERE id = NEW.video_id;



    RETURN NEW;

END;

$$;


ALTER FUNCTION public.increment_video_view_count() OWNER TO postgres;

--
-- Name: update_business_space_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_business_space_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

  NEW.updated_at = CURRENT_TIMESTAMP;

  RETURN NEW;

END;

$$;


ALTER FUNCTION public.update_business_space_updated_at() OWNER TO postgres;

--
-- Name: update_education_space_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_education_space_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

  NEW.updated_at = CURRENT_TIMESTAMP;

  RETURN NEW;

END;

$$;


ALTER FUNCTION public.update_education_space_updated_at() OWNER TO postgres;

--
-- Name: update_education_timestamp(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_education_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

    NEW.updated_at = CURRENT_TIMESTAMP;

    RETURN NEW;

END;

$$;


ALTER FUNCTION public.update_education_timestamp() OWNER TO postgres;

--
-- Name: update_product_promotion_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_product_promotion_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

  NEW.updated_at = CURRENT_TIMESTAMP;

  RETURN NEW;

END;

$$;


ALTER FUNCTION public.update_product_promotion_updated_at() OWNER TO postgres;

--
-- Name: update_product_purchases_timestamp(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_product_purchases_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    
    -- Automatically set completed_at when status changes to completed
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        NEW.completed_at = CURRENT_TIMESTAMP;
    END IF;
    
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_product_purchases_timestamp() OWNER TO postgres;

--
-- Name: update_sponsored_videos_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_sponsored_videos_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

BEGIN

  NEW.updated_at = CURRENT_TIMESTAMP;

  RETURN NEW;

END;

$$;


ALTER FUNCTION public.update_sponsored_videos_updated_at() OWNER TO postgres;

--
-- Name: update_story_visibility_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_story_visibility_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_story_visibility_updated_at() OWNER TO postgres;

--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
  BEGIN
      NEW.updated_at = now();
      RETURN NEW;
  END;
  $$;


ALTER FUNCTION public.update_updated_at_column() OWNER TO postgres;

--
-- Name: update_user_statistics(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_user_statistics() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Compter le nombre total d'utilisateurs
    INSERT INTO public.user_statistics (metric_name, metric_value, last_updated)
    VALUES ('total_users', (SELECT COUNT(*) FROM public.utilisateurs), now())
    ON CONFLICT (metric_name) 
    DO UPDATE SET 
        metric_value = (SELECT COUNT(*) FROM public.utilisateurs),
        last_updated = now();
        
    -- Compter les nouveaux utilisateurs du jour
    INSERT INTO public.user_statistics (metric_name, metric_value, last_updated)
    VALUES ('new_users_today', 
            (SELECT COUNT(*) FROM public.utilisateurs 
             WHERE DATE(created_at) = CURRENT_DATE), 
            now())
    ON CONFLICT (metric_name) 
    DO UPDATE SET 
        metric_value = (SELECT COUNT(*) FROM public.utilisateurs 
                       WHERE DATE(created_at) = CURRENT_DATE),
        last_updated = now();

    RETURN NULL;
END;
$$;


ALTER FUNCTION public.update_user_statistics() OWNER TO postgres;

--
-- Name: update_wallet_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_wallet_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_wallet_updated_at() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: blocages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.blocages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    bloqueur_id uuid NOT NULL,
    bloque_id uuid NOT NULL,
    date_blocage timestamp with time zone DEFAULT now()
);


ALTER TABLE public.blocages OWNER TO postgres;

--
-- Name: business_space_access; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.business_space_access (
    id integer NOT NULL,
    utilisateur_id uuid NOT NULL,
    trial_start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    trial_end_date timestamp without time zone,
    has_paid boolean DEFAULT false,
    payment_date timestamp without time zone,
    subscription_end_date timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.business_space_access OWNER TO postgres;

--
-- Name: TABLE business_space_access; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.business_space_access IS 'G├¿re l''acc├¿s ├á l''espace entreprise avec p├®riode d''essai gratuite de 2 semaines et paiement de 37 dollars';


--
-- Name: COLUMN business_space_access.trial_start_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.business_space_access.trial_start_date IS 'Date de d├®but de la p├®riode d''essai gratuite';


--
-- Name: COLUMN business_space_access.trial_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.business_space_access.trial_end_date IS 'Date de fin de la p├®riode d''essai (automatiquement 14 jours apr├¿s trial_start_date)';


--
-- Name: COLUMN business_space_access.has_paid; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.business_space_access.has_paid IS 'Indique si l''utilisateur a pay├® pour l''acc├¿s ├á l''espace entreprise';


--
-- Name: COLUMN business_space_access.payment_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.business_space_access.payment_date IS 'Date du paiement de 37 dollars';


--
-- Name: COLUMN business_space_access.subscription_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.business_space_access.subscription_end_date IS 'Date de fin de l''abonnement apr├¿s paiement';


--
-- Name: business_space_access_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.business_space_access_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.business_space_access_id_seq OWNER TO postgres;

--
-- Name: business_space_access_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.business_space_access_id_seq OWNED BY public.business_space_access.id;


--
-- Name: collaboration_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.collaboration_requests OWNER TO postgres;

--
-- Name: commentaires; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.commentaires (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid,
    photo_id uuid,
    utilisateur_id uuid,
    contenu text NOT NULL,
    date_creation timestamp with time zone DEFAULT now(),
    creator_id uuid,
    parent_id uuid
);


ALTER TABLE public.commentaires OWNER TO postgres;

--
-- Name: conversations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.conversations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user1_id uuid NOT NULL,
    user2_id uuid NOT NULL,
    last_message_id uuid,
    last_message_content text,
    last_message_timestamp timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    last_message_sender_id uuid,
    status text DEFAULT 'active'::text
);


ALTER TABLE public.conversations OWNER TO postgres;

--
-- Name: demandes_verification_professeur; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.demandes_verification_professeur (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    utilisateur_id uuid NOT NULL,
    nom_complet character varying(255) NOT NULL,
    photo_carte_nationale text NOT NULL,
    photo_avec_carte text NOT NULL,
    capture_ecran_compte text NOT NULL,
    document_profession text NOT NULL,
    statut character varying(20) DEFAULT 'en_attente'::character varying,
    raison_refus text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    verifie_par uuid,
    verifie_at timestamp without time zone,
    CONSTRAINT demandes_verification_professeur_statut_check CHECK (((statut)::text = ANY (ARRAY[('en_attente'::character varying)::text, ('accepte'::character varying)::text, ('refuse'::character varying)::text])))
);


ALTER TABLE public.demandes_verification_professeur OWNER TO postgres;

--
-- Name: TABLE demandes_verification_professeur; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.demandes_verification_professeur IS 'Demandes de v├®rification pour devenir professeur';


--
-- Name: documents_educatifs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.documents_educatifs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    professeur_id uuid NOT NULL,
    titre character varying(255) NOT NULL,
    description text,
    type_document character varying(20) NOT NULL,
    url_document text NOT NULL,
    classe character varying(50) NOT NULL,
    pays character varying(100) NOT NULL,
    matiere character varying(100),
    nombre_vues integer DEFAULT 0,
    nombre_telechargements integer DEFAULT 0,
    est_publie boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT documents_educatifs_type_document_check CHECK (((type_document)::text = ANY (ARRAY[('pdf'::character varying)::text, ('photo'::character varying)::text, ('video'::character varying)::text])))
);


ALTER TABLE public.documents_educatifs OWNER TO postgres;

--
-- Name: TABLE documents_educatifs; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.documents_educatifs IS 'Documents PDF, photos et vid├®os ├®ducatifs';


--
-- Name: education_space_access; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.education_space_access (
    id integer NOT NULL,
    utilisateur_id uuid NOT NULL,
    trial_start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    trial_end_date timestamp without time zone,
    has_paid boolean DEFAULT false,
    payment_date timestamp without time zone,
    subscription_end_date timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.education_space_access OWNER TO postgres;

--
-- Name: TABLE education_space_access; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.education_space_access IS 'G├¿re l''acc├¿s ├á l''espace ├®ducatif avec p├®riode d''essai gratuite de 14 jours et abonnement mensuel de 37$/mois (30 jours)';


--
-- Name: COLUMN education_space_access.trial_start_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.education_space_access.trial_start_date IS 'Date de d├®but de la p├®riode d''essai gratuite (14 jours)';


--
-- Name: COLUMN education_space_access.trial_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.education_space_access.trial_end_date IS 'Date de fin de la p├®riode d''essai (automatiquement 14 jours apr├¿s trial_start_date)';


--
-- Name: COLUMN education_space_access.has_paid; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.education_space_access.has_paid IS 'Indique si l''utilisateur a un abonnement actif';


--
-- Name: COLUMN education_space_access.payment_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.education_space_access.payment_date IS 'Date du dernier paiement de 37 dollars';


--
-- Name: COLUMN education_space_access.subscription_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.education_space_access.subscription_end_date IS 'Date de fin de l''abonnement mensuel (30 jours apr├¿s payment_date). L''utilisateur doit renouveler chaque mois.';


--
-- Name: education_space_access_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.education_space_access_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.education_space_access_id_seq OWNER TO postgres;

--
-- Name: education_space_access_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.education_space_access_id_seq OWNED BY public.education_space_access.id;


--
-- Name: followers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.followers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    date_creation timestamp with time zone DEFAULT now()
);


ALTER TABLE public.followers OWNER TO postgres;

--
-- Name: interets_collaboration; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.interets_collaboration (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    offre_id uuid NOT NULL,
    utilisateur_id uuid NOT NULL,
    date_interet timestamp with time zone DEFAULT now() NOT NULL,
    message_interet text
);


ALTER TABLE public.interets_collaboration OWNER TO postgres;

--
-- Name: invalid_push_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.invalid_push_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    push_token character varying(255) NOT NULL,
    error_reason text,
    marked_invalid_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.invalid_push_tokens OWNER TO postgres;

--
-- Name: messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    is_read boolean DEFAULT false,
    deleted_for_user_id uuid,
    story_id character varying(255),
    story_media_url text,
    story_media_type character varying(10),
    story_caption text,
    message_type character varying(50) DEFAULT 'text'::character varying,
    product_data jsonb,
    CONSTRAINT messages_story_media_type_check CHECK (((story_media_type)::text = ANY (ARRAY[('image'::character varying)::text, ('video'::character varying)::text])))
);


ALTER TABLE public.messages OWNER TO postgres;

--
-- Name: COLUMN messages.message_type; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.messages.message_type IS 'Type of message: text, product_inquiry, product_purchase_confirmation, image, etc.';


--
-- Name: COLUMN messages.product_data; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.messages.product_data IS 'JSON data for product-related messages';


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: offres_collaboration; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.offres_collaboration (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    titre text NOT NULL,
    description text NOT NULL,
    image_url text,
    utilisateur_id uuid NOT NULL,
    date_creation timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.offres_collaboration OWNER TO postgres;

--
-- Name: photo_collaboration_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.photo_collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.photo_collaboration_requests OWNER TO postgres;

--
-- Name: photo_ratings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.photo_ratings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    user_id uuid NOT NULL,
    rating smallint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.photo_ratings OWNER TO postgres;

--
-- Name: photo_reports; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.photo_reports OWNER TO postgres;

--
-- Name: photo_views; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.photo_views (
    id integer NOT NULL,
    photo_id uuid NOT NULL,
    user_id uuid NOT NULL,
    viewed_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.photo_views OWNER TO postgres;

--
-- Name: photo_views_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.photo_views_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photo_views_id_seq OWNER TO postgres;

--
-- Name: photo_views_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.photo_views_id_seq OWNED BY public.photo_views.id;


--
-- Name: photos; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.photos OWNER TO postgres;

--
-- Name: platform_earnings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.platform_earnings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    donation_id uuid,
    amount numeric(10,2) NOT NULL,
    commission_rate numeric(5,2) DEFAULT 50.00 NOT NULL,
    stripe_transfer_id character varying(255),
    stripe_balance_transaction_id character varying(255),
    status character varying(50) DEFAULT 'completed'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    withdrawn boolean DEFAULT false,
    CONSTRAINT platform_earnings_amount_check CHECK ((amount >= (0)::numeric))
);


ALTER TABLE public.platform_earnings OWNER TO postgres;

--
-- Name: TABLE platform_earnings; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.platform_earnings IS 'Revenus de commission de la plateforme ChatWorld sur les donations';


--
-- Name: points_educatifs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.points_educatifs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    utilisateur_id uuid NOT NULL,
    classe character varying(50) NOT NULL,
    total_points integer DEFAULT 0,
    nombre_quiz_termines integer DEFAULT 0,
    moyenne_reussite numeric(5,2) DEFAULT 0.00,
    derniere_activite timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.points_educatifs OWNER TO postgres;

--
-- Name: TABLE points_educatifs; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.points_educatifs IS 'Points accumul├®s par les utilisateurs pour le classement';


--
-- Name: presence; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.presence (
    user_id uuid NOT NULL,
    is_online boolean DEFAULT false,
    last_seen timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.presence OWNER TO postgres;

--
-- Name: product_promotion_access; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_promotion_access (
    id integer NOT NULL,
    utilisateur_id uuid NOT NULL,
    trial_start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    trial_end_date timestamp without time zone,
    has_paid boolean DEFAULT false,
    payment_date timestamp without time zone,
    subscription_end_date timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.product_promotion_access OWNER TO postgres;

--
-- Name: TABLE product_promotion_access; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.product_promotion_access IS 'G├¿re l''acc├¿s ├á la mise en avant de produits avec p├®riode d''essai gratuite de 14 jours et abonnement mensuel de 37$/mois (30 jours)';


--
-- Name: COLUMN product_promotion_access.trial_start_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_promotion_access.trial_start_date IS 'Date de d├®but de la p├®riode d''essai gratuite (14 jours)';


--
-- Name: COLUMN product_promotion_access.trial_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_promotion_access.trial_end_date IS 'Date de fin de la p├®riode d''essai (automatiquement 14 jours apr├¿s trial_start_date)';


--
-- Name: COLUMN product_promotion_access.has_paid; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_promotion_access.has_paid IS 'Indique si l''utilisateur a un abonnement actif';


--
-- Name: COLUMN product_promotion_access.payment_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_promotion_access.payment_date IS 'Date du dernier paiement de 37 dollars';


--
-- Name: COLUMN product_promotion_access.subscription_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_promotion_access.subscription_end_date IS 'Date de fin de l''abonnement mensuel (30 jours apr├¿s payment_date). L''utilisateur doit renouveler chaque mois.';


--
-- Name: product_promotion_access_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_promotion_access_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.product_promotion_access_id_seq OWNER TO postgres;

--
-- Name: product_promotion_access_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.product_promotion_access_id_seq OWNED BY public.product_promotion_access.id;


--
-- Name: product_purchases; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_purchases (
    id integer NOT NULL,
    product_id uuid NOT NULL,
    buyer_id uuid NOT NULL,
    seller_id uuid NOT NULL,
    product_price numeric(10,2) NOT NULL,
    seller_amount numeric(10,2) NOT NULL,
    commission_amount numeric(10,2) NOT NULL,
    payment_intent_id character varying(255),
    payment_status character varying(50) DEFAULT 'completed'::character varying,
    currency character varying(3) DEFAULT 'EUR'::character varying,
    product_name character varying(255) NOT NULL,
    product_snapshot jsonb,
    conversation_id uuid,
    confirmation_message_id uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    commission_rate numeric(5,2) DEFAULT 20.00,
    CONSTRAINT check_buyer_not_seller CHECK ((buyer_id <> seller_id))
);


ALTER TABLE public.product_purchases OWNER TO postgres;

--
-- Name: TABLE product_purchases; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.product_purchases IS 'Stores all product purchase transactions with commission tracking';


--
-- Name: COLUMN product_purchases.seller_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_purchases.seller_amount IS 'Amount received by seller after commission (80% of total)';


--
-- Name: COLUMN product_purchases.commission_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_purchases.commission_amount IS 'Platform commission amount (20% of total)';


--
-- Name: COLUMN product_purchases.product_snapshot; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_purchases.product_snapshot IS 'Snapshot JSON du produit au moment de l''achat';


--
-- Name: COLUMN product_purchases.commission_rate; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.product_purchases.commission_rate IS 'Taux de commission en pourcentage (ex: 20.00 pour 20%)';


--
-- Name: product_purchases_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.product_purchases_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.product_purchases_id_seq OWNER TO postgres;

--
-- Name: product_purchases_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.product_purchases_id_seq OWNED BY public.product_purchases.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: produit_interet; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.produit_interet (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    product_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.produit_interet OWNER TO postgres;

--
-- Name: professeurs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.professeurs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    utilisateur_id uuid NOT NULL,
    nom_complet character varying(255) NOT NULL,
    est_verifie boolean DEFAULT false,
    nombre_quiz_publies integer DEFAULT 0,
    nombre_documents_publies integer DEFAULT 0,
    note_moyenne numeric(3,2) DEFAULT 0.00,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.professeurs OWNER TO postgres;

--
-- Name: TABLE professeurs; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.professeurs IS 'Professeurs v├®rifi├®s pouvant publier du contenu ├®ducatif';


--
-- Name: profile_views; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.profile_views (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    viewer_id uuid NOT NULL,
    viewed_profile_id uuid NOT NULL,
    view_week date DEFAULT date_trunc('week'::text, (CURRENT_DATE)::timestamp with time zone) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.profile_views OWNER TO postgres;

--
-- Name: push_notification_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.push_notification_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    push_token character varying(255) NOT NULL,
    notification_type character varying(50) NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    data jsonb DEFAULT '{}'::jsonb,
    status character varying(20) DEFAULT 'sent'::character varying,
    expo_ticket_id character varying(255),
    error_message text,
    created_at timestamp without time zone DEFAULT now(),
    delivered_at timestamp without time zone
);


ALTER TABLE public.push_notification_logs OWNER TO postgres;

--
-- Name: push_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.push_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    platform text DEFAULT 'android'::text NOT NULL
);


ALTER TABLE public.push_tokens OWNER TO postgres;

--
-- Name: quiz; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    professeur_id uuid NOT NULL,
    titre character varying(255) NOT NULL,
    description text,
    classe character varying(50) NOT NULL,
    pays character varying(100) NOT NULL,
    matiere character varying(100),
    duree_minutes integer DEFAULT 10,
    points_par_question integer DEFAULT 1,
    nombre_questions integer NOT NULL,
    nombre_participants integer DEFAULT 0,
    note_moyenne numeric(5,2) DEFAULT 0.00,
    est_publie boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz OWNER TO postgres;

--
-- Name: TABLE quiz; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.quiz IS 'Quiz cr├®├®s par les professeurs';


--
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    numero_question integer NOT NULL,
    question text NOT NULL,
    choix jsonb NOT NULL,
    reponse_correcte integer NOT NULL,
    points integer DEFAULT 1,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_questions OWNER TO postgres;

--
-- Name: TABLE quiz_questions; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.quiz_questions IS 'Questions des quiz avec r├®ponses correctes';


--
-- Name: quiz_resultats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_resultats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    utilisateur_id uuid NOT NULL,
    score integer DEFAULT 0,
    score_max integer NOT NULL,
    temps_pris_secondes integer,
    pourcentage numeric(5,2),
    reponses_donnees jsonb,
    termine_a timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.quiz_resultats OWNER TO postgres;

--
-- Name: TABLE quiz_resultats; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.quiz_resultats IS 'R├®sultats des quiz compl├®t├®s par les utilisateurs';


--
-- Name: stories; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.stories OWNER TO postgres;

--
-- Name: story_views; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.story_views (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    story_id uuid NOT NULL,
    viewer_id uuid NOT NULL,
    viewed_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.story_views OWNER TO postgres;

--
-- Name: TABLE story_views; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.story_views IS 'Table pour tracker les vues des stories avec d├®tails d├®mographiques et horodatage pr├®cis';


--
-- Name: COLUMN story_views.story_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.story_views.story_id IS 'ID de la story qui a ├®t├® vue';


--
-- Name: COLUMN story_views.viewer_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.story_views.viewer_id IS 'ID de l''utilisateur qui a vu la story';


--
-- Name: COLUMN story_views.viewed_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.story_views.viewed_at IS 'Timestamp exact de la vue (pour les statistiques par heure)';


--
-- Name: story_visibility_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.story_visibility_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    visibility_mode character varying(20) DEFAULT 'everyone'::character varying NOT NULL,
    hidden_user_ids uuid[] DEFAULT '{}'::uuid[],
    allowed_user_ids uuid[] DEFAULT '{}'::uuid[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT story_visibility_settings_visibility_mode_check CHECK (((visibility_mode)::text = ANY (ARRAY[('everyone'::character varying)::text, ('hide_from'::character varying)::text, ('show_only'::character varying)::text])))
);


ALTER TABLE public.story_visibility_settings OWNER TO postgres;

--
-- Name: typing_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.typing_status (
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    is_typing boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.typing_status OWNER TO postgres;

--
-- Name: unread_counts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.unread_counts (
    user_id uuid NOT NULL,
    count integer,
    updated_at timestamp with time zone
);


ALTER TABLE public.unread_counts OWNER TO postgres;

--
-- Name: user_devices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_devices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    fcm_token text NOT NULL,
    platform text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.user_devices OWNER TO postgres;

--
-- Name: user_donations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_donations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    from_user_id uuid NOT NULL,
    to_user_id uuid NOT NULL,
    amount numeric(10,2),
    currency character varying(3) DEFAULT 'USD'::character varying NOT NULL,
    stripe_payment_intent_id character varying(255),
    status character varying(50) DEFAULT 'completed'::character varying NOT NULL,
    message text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    original_amount numeric(10,2) DEFAULT 0.00,
    recipient_amount numeric(10,2) DEFAULT 0.00,
    commission_amount numeric(10,2) DEFAULT 0.00,
    commission_rate numeric(5,2) DEFAULT 50.00,
    CONSTRAINT check_amounts_sum CHECK ((abs((original_amount - (recipient_amount + commission_amount))) < 0.01)),
    CONSTRAINT check_positive_amounts CHECK (((original_amount >= (0)::numeric) AND (recipient_amount >= (0)::numeric) AND (commission_amount >= (0)::numeric))),
    CONSTRAINT user_donations_amount_check CHECK ((amount > (0)::numeric))
);


ALTER TABLE public.user_donations OWNER TO postgres;

--
-- Name: TABLE user_donations; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.user_donations IS 'Historique des dons entre utilisateurs';


--
-- Name: COLUMN user_donations.original_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.user_donations.original_amount IS 'Montant total pay├® par le donateur (100%)';


--
-- Name: COLUMN user_donations.recipient_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.user_donations.recipient_amount IS 'Montant re├ºu par le destinataire (50%)';


--
-- Name: COLUMN user_donations.commission_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.user_donations.commission_amount IS 'Montant de commission pour ChatWorld (50%)';


--
-- Name: COLUMN user_donations.commission_rate; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.user_donations.commission_rate IS 'Taux de commission appliqu├® (%)';


--
-- Name: user_relations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_relations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    status text,
    is_blocked boolean,
    blocked_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_relations OWNER TO postgres;

--
-- Name: user_statistics; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_statistics (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    metric_name text NOT NULL,
    metric_value bigint DEFAULT 0,
    last_updated timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.user_statistics OWNER TO postgres;

--
-- Name: user_wallets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_wallets (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    balance numeric(10,2) DEFAULT 0.00 NOT NULL,
    currency character varying(3) DEFAULT 'USD'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT user_wallets_balance_check CHECK ((balance >= (0)::numeric))
);


ALTER TABLE public.user_wallets OWNER TO postgres;

--
-- Name: TABLE user_wallets; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.user_wallets IS 'Portefeuilles des utilisateurs pour stocker les dons re├ºus';


--
-- Name: utilisateurs; Type: TABLE; Schema: public; Owner: postgres
--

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
    phone_verified boolean DEFAULT false,
    fcm_token text,
    push_notifications_enabled boolean DEFAULT true,
    last_push_sent_at timestamp without time zone,
    is_admin boolean DEFAULT false
);


ALTER TABLE public.utilisateurs OWNER TO postgres;

--
-- Name: COLUMN utilisateurs.is_admin; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.utilisateurs.is_admin IS 'Indique si l''utilisateur est administrateur (acc├¿s aux fonctions admin)';


--
-- Name: v_donations_with_commission; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_donations_with_commission AS
 SELECT d.id AS donation_id,
    d.original_amount,
    d.recipient_amount,
    d.commission_amount,
    d.commission_rate,
    d.status AS donation_status,
    d.created_at AS donation_date,
    donor.id AS donor_id,
    donor.username AS donor_username,
    donor.email AS donor_email,
    recip.id AS recipient_id,
    recip.username AS recipient_username,
    recip.email AS recipient_email,
    pe.id AS earning_id,
    pe.status AS earning_status,
    pe.stripe_balance_transaction_id
   FROM (((public.user_donations d
     LEFT JOIN public.utilisateurs donor ON ((d.from_user_id = donor.id)))
     LEFT JOIN public.utilisateurs recip ON ((d.to_user_id = recip.id)))
     LEFT JOIN public.platform_earnings pe ON ((d.id = pe.donation_id)))
  ORDER BY d.created_at DESC;


ALTER VIEW public.v_donations_with_commission OWNER TO postgres;

--
-- Name: VIEW v_donations_with_commission; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_donations_with_commission IS 'Vue compl├¿te des donations avec d├®tails commission pour admin';


--
-- Name: v_platform_revenue_stats; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_platform_revenue_stats AS
 SELECT date(created_at) AS date,
    count(id) AS total_transactions,
    sum(amount) AS total_revenue,
    avg(amount) AS avg_commission,
    min(amount) AS min_commission,
    max(amount) AS max_commission,
    count(
        CASE
            WHEN ((status)::text = 'completed'::text) THEN 1
            ELSE NULL::integer
        END) AS completed_count,
    count(
        CASE
            WHEN ((status)::text = 'pending'::text) THEN 1
            ELSE NULL::integer
        END) AS pending_count,
    count(
        CASE
            WHEN ((status)::text = 'failed'::text) THEN 1
            ELSE NULL::integer
        END) AS failed_count
   FROM public.platform_earnings pe
  GROUP BY (date(created_at))
  ORDER BY (date(created_at)) DESC;


ALTER VIEW public.v_platform_revenue_stats OWNER TO postgres;

--
-- Name: VIEW v_platform_revenue_stats; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_platform_revenue_stats IS 'Statistiques quotidiennes des revenus de la plateforme';


--
-- Name: verification_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.verification_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    status text DEFAULT 'pending'::text,
    created_at timestamp with time zone DEFAULT now(),
    reviewed_at timestamp with time zone,
    reviewed_by uuid
);


ALTER TABLE public.verification_requests OWNER TO postgres;

--
-- Name: video_collaboration_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.video_collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.video_collaboration_requests OWNER TO postgres;

--
-- Name: video_reports; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.video_reports OWNER TO postgres;

--
-- Name: video_shares; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.video_shares (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    user_id uuid NOT NULL,
    shared_via text DEFAULT 'app'::text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.video_shares OWNER TO postgres;

--
-- Name: video_sponsorship_payments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.video_sponsorship_payments (
    id integer NOT NULL,
    video_id uuid NOT NULL,
    utilisateur_id uuid NOT NULL,
    sponsor_start_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    sponsor_end_date timestamp without time zone NOT NULL,
    amount_paid numeric(10,2) DEFAULT 100.00,
    payment_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.video_sponsorship_payments OWNER TO postgres;

--
-- Name: TABLE video_sponsorship_payments; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.video_sponsorship_payments IS 'Historique des paiements de sponsorisation de vid├®os (100$ pour 7 jours en haut du fil d''actualit├®)';


--
-- Name: COLUMN video_sponsorship_payments.sponsor_start_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.video_sponsorship_payments.sponsor_start_date IS 'Date de d├®but de la sponsorisation';


--
-- Name: COLUMN video_sponsorship_payments.sponsor_end_date; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.video_sponsorship_payments.sponsor_end_date IS 'Date de fin de la sponsorisation (7 jours apr├¿s sponsor_start_date)';


--
-- Name: COLUMN video_sponsorship_payments.amount_paid; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.video_sponsorship_payments.amount_paid IS 'Montant pay├® pour la sponsorisation (100$)';


--
-- Name: video_sponsorship_payments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.video_sponsorship_payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.video_sponsorship_payments_id_seq OWNER TO postgres;

--
-- Name: video_sponsorship_payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.video_sponsorship_payments_id_seq OWNED BY public.video_sponsorship_payments.id;


--
-- Name: video_views; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.video_views (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    utilisateur_id uuid NOT NULL,
    date_vue timestamp with time zone DEFAULT now(),
    duree_visionnage integer DEFAULT 0
);


ALTER TABLE public.video_views OWNER TO postgres;

--
-- Name: TABLE video_views; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.video_views IS 'Table pour suivre les vues vid├®o par utilisateur, ├®vite les doublons et track la dur├®e de visionnage';


--
-- Name: videos; Type: TABLE; Schema: public; Owner: postgres
--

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
    rating_count integer DEFAULT 0 NOT NULL,
    thumbnail_url text
);


ALTER TABLE public.videos OWNER TO postgres;

--
-- Name: votes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.votes (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    voter_id uuid NOT NULL,
    voted_for_id uuid NOT NULL,
    vote_month date NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.votes OWNER TO postgres;

--
-- Name: wallet_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.wallet_transactions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    wallet_id uuid NOT NULL,
    user_id uuid NOT NULL,
    transaction_type character varying(50) NOT NULL,
    amount numeric(10,2) NOT NULL,
    balance_before numeric(10,2) NOT NULL,
    balance_after numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'USD'::character varying NOT NULL,
    reference_id uuid,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.wallet_transactions OWNER TO postgres;

--
-- Name: TABLE wallet_transactions; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.wallet_transactions IS 'Historique d├®taill├® de toutes les transactions du portefeuille';


--
-- Name: withdrawal_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.withdrawal_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    amount numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'USD'::character varying NOT NULL,
    status character varying(50) DEFAULT 'pending'::character varying NOT NULL,
    bank_name character varying(255),
    account_holder_name character varying(255),
    account_number character varying(100),
    routing_number character varying(50),
    iban character varying(50),
    swift_code character varying(20),
    admin_id uuid,
    admin_notes text,
    processed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    requested_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    stripe_account_id character varying(255),
    address text,
    paid_at timestamp without time zone,
    CONSTRAINT withdrawal_requests_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT withdrawal_requests_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('approved'::character varying)::text, ('rejected'::character varying)::text, ('completed'::character varying)::text, ('paid'::character varying)::text])))
);


ALTER TABLE public.withdrawal_requests OWNER TO postgres;

--
-- Name: TABLE withdrawal_requests; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.withdrawal_requests IS 'Demandes de retrait soumises par les utilisateurs';


--
-- Name: business_space_access id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.business_space_access ALTER COLUMN id SET DEFAULT nextval('public.business_space_access_id_seq'::regclass);


--
-- Name: education_space_access id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.education_space_access ALTER COLUMN id SET DEFAULT nextval('public.education_space_access_id_seq'::regclass);


--
-- Name: photo_views id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_views ALTER COLUMN id SET DEFAULT nextval('public.photo_views_id_seq'::regclass);


--
-- Name: product_promotion_access id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_promotion_access ALTER COLUMN id SET DEFAULT nextval('public.product_promotion_access_id_seq'::regclass);


--
-- Name: product_purchases id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases ALTER COLUMN id SET DEFAULT nextval('public.product_purchases_id_seq'::regclass);


--
-- Name: video_sponsorship_payments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_sponsorship_payments ALTER COLUMN id SET DEFAULT nextval('public.video_sponsorship_payments_id_seq'::regclass);


--
-- Name: blocages blocages_bloqueur_id_bloque_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_bloque_id_key UNIQUE (bloqueur_id, bloque_id);


--
-- Name: blocages blocages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_pkey PRIMARY KEY (id);


--
-- Name: business_space_access business_space_access_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.business_space_access
    ADD CONSTRAINT business_space_access_pkey PRIMARY KEY (id);


--
-- Name: business_space_access business_space_access_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.business_space_access
    ADD CONSTRAINT business_space_access_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: collaboration_requests collaboration_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_pkey PRIMARY KEY (id);


--
-- Name: commentaires commentaires_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.commentaires
    ADD CONSTRAINT commentaires_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_user1_id_user2_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_user1_id_user2_id_key UNIQUE (user1_id, user2_id);


--
-- Name: demandes_verification_professeur demandes_verification_professeur_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demandes_verification_professeur
    ADD CONSTRAINT demandes_verification_professeur_pkey PRIMARY KEY (id);


--
-- Name: demandes_verification_professeur demandes_verification_professeur_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demandes_verification_professeur
    ADD CONSTRAINT demandes_verification_professeur_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: documents_educatifs documents_educatifs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_educatifs
    ADD CONSTRAINT documents_educatifs_pkey PRIMARY KEY (id);


--
-- Name: education_space_access education_space_access_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.education_space_access
    ADD CONSTRAINT education_space_access_pkey PRIMARY KEY (id);


--
-- Name: education_space_access education_space_access_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.education_space_access
    ADD CONSTRAINT education_space_access_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: followers followers_follower_id_following_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT followers_follower_id_following_id_key UNIQUE (follower_id, following_id);


--
-- Name: followers followers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT followers_pkey PRIMARY KEY (id);


--
-- Name: interets_collaboration interets_collaboration_offre_id_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_offre_id_utilisateur_id_key UNIQUE (offre_id, utilisateur_id);


--
-- Name: interets_collaboration interets_collaboration_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_pkey PRIMARY KEY (id);


--
-- Name: invalid_push_tokens invalid_push_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invalid_push_tokens
    ADD CONSTRAINT invalid_push_tokens_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: offres_collaboration offres_collaboration_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offres_collaboration
    ADD CONSTRAINT offres_collaboration_pkey PRIMARY KEY (id);


--
-- Name: photo_collaboration_requests photo_collaboration_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_pkey PRIMARY KEY (id);


--
-- Name: photo_ratings photo_ratings_photo_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_ratings
    ADD CONSTRAINT photo_ratings_photo_id_user_id_key UNIQUE (photo_id, user_id);


--
-- Name: photo_ratings photo_ratings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_ratings
    ADD CONSTRAINT photo_ratings_pkey PRIMARY KEY (id);


--
-- Name: photo_reports photo_reports_photo_id_reporter_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_reporter_id_key UNIQUE (photo_id, reporter_id);


--
-- Name: photo_reports photo_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_pkey PRIMARY KEY (id);


--
-- Name: photo_views photo_views_photo_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_views
    ADD CONSTRAINT photo_views_photo_id_user_id_key UNIQUE (photo_id, user_id);


--
-- Name: photo_views photo_views_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_views
    ADD CONSTRAINT photo_views_pkey PRIMARY KEY (id);


--
-- Name: photos photos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT photos_pkey PRIMARY KEY (id);


--
-- Name: platform_earnings platform_earnings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.platform_earnings
    ADD CONSTRAINT platform_earnings_pkey PRIMARY KEY (id);


--
-- Name: points_educatifs points_educatifs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_educatifs
    ADD CONSTRAINT points_educatifs_pkey PRIMARY KEY (id);


--
-- Name: points_educatifs points_educatifs_utilisateur_id_classe_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_educatifs
    ADD CONSTRAINT points_educatifs_utilisateur_id_classe_key UNIQUE (utilisateur_id, classe);


--
-- Name: presence presence_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.presence
    ADD CONSTRAINT presence_pkey PRIMARY KEY (user_id);


--
-- Name: product_promotion_access product_promotion_access_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_promotion_access
    ADD CONSTRAINT product_promotion_access_pkey PRIMARY KEY (id);


--
-- Name: product_promotion_access product_promotion_access_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_promotion_access
    ADD CONSTRAINT product_promotion_access_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: product_purchases product_purchases_payment_intent_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_payment_intent_id_key UNIQUE (payment_intent_id);


--
-- Name: product_purchases product_purchases_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: produit_interet produit_interet_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.produit_interet
    ADD CONSTRAINT produit_interet_pkey PRIMARY KEY (id);


--
-- Name: produit_interet produit_interet_user_id_product_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_product_id_key UNIQUE (user_id, product_id);


--
-- Name: professeurs professeurs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professeurs
    ADD CONSTRAINT professeurs_pkey PRIMARY KEY (id);


--
-- Name: professeurs professeurs_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professeurs
    ADD CONSTRAINT professeurs_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: profile_views profile_views_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_views
    ADD CONSTRAINT profile_views_pkey PRIMARY KEY (id);


--
-- Name: profile_views profile_views_viewer_id_viewed_profile_id_view_week_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_views
    ADD CONSTRAINT profile_views_viewer_id_viewed_profile_id_view_week_key UNIQUE (viewer_id, viewed_profile_id, view_week);


--
-- Name: push_notification_logs push_notification_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_notification_logs
    ADD CONSTRAINT push_notification_logs_pkey PRIMARY KEY (id);


--
-- Name: push_tokens push_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_pkey PRIMARY KEY (id);


--
-- Name: push_tokens push_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_token_key UNIQUE (token);


--
-- Name: push_tokens push_tokens_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_user_id_key UNIQUE (user_id);


--
-- Name: quiz quiz_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz
    ADD CONSTRAINT quiz_pkey PRIMARY KEY (id);


--
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- Name: quiz_questions quiz_questions_quiz_id_numero_question_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_numero_question_key UNIQUE (quiz_id, numero_question);


--
-- Name: quiz_resultats quiz_resultats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_resultats
    ADD CONSTRAINT quiz_resultats_pkey PRIMARY KEY (id);


--
-- Name: quiz_resultats quiz_resultats_quiz_id_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_resultats
    ADD CONSTRAINT quiz_resultats_quiz_id_utilisateur_id_key UNIQUE (quiz_id, utilisateur_id);


--
-- Name: stories stories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stories
    ADD CONSTRAINT stories_pkey PRIMARY KEY (id);


--
-- Name: story_views story_views_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_views
    ADD CONSTRAINT story_views_pkey PRIMARY KEY (id);


--
-- Name: story_views story_views_story_id_viewer_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_views
    ADD CONSTRAINT story_views_story_id_viewer_id_key UNIQUE (story_id, viewer_id);


--
-- Name: story_visibility_settings story_visibility_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_visibility_settings
    ADD CONSTRAINT story_visibility_settings_pkey PRIMARY KEY (id);


--
-- Name: story_visibility_settings story_visibility_settings_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_visibility_settings
    ADD CONSTRAINT story_visibility_settings_user_id_key UNIQUE (user_id);


--
-- Name: typing_status typing_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.typing_status
    ADD CONSTRAINT typing_status_pkey PRIMARY KEY (sender_id, receiver_id);


--
-- Name: invalid_push_tokens unique_user_push_token; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invalid_push_tokens
    ADD CONSTRAINT unique_user_push_token UNIQUE (user_id, push_token);


--
-- Name: unread_counts unread_counts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unread_counts
    ADD CONSTRAINT unread_counts_pkey PRIMARY KEY (user_id);


--
-- Name: user_devices user_devices_fcm_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT user_devices_fcm_token_key UNIQUE (fcm_token);


--
-- Name: user_devices user_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT user_devices_pkey PRIMARY KEY (id);


--
-- Name: user_donations user_donations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_donations
    ADD CONSTRAINT user_donations_pkey PRIMARY KEY (id);


--
-- Name: user_relations user_relations_follower_following_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_relations
    ADD CONSTRAINT user_relations_follower_following_unique UNIQUE (follower_id, following_id);


--
-- Name: user_relations user_relations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_relations
    ADD CONSTRAINT user_relations_pkey PRIMARY KEY (id);


--
-- Name: user_statistics user_statistics_metric_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_statistics
    ADD CONSTRAINT user_statistics_metric_name_key UNIQUE (metric_name);


--
-- Name: user_statistics user_statistics_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_statistics
    ADD CONSTRAINT user_statistics_pkey PRIMARY KEY (id);


--
-- Name: user_wallets user_wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_wallets
    ADD CONSTRAINT user_wallets_pkey PRIMARY KEY (id);


--
-- Name: user_wallets user_wallets_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_wallets
    ADD CONSTRAINT user_wallets_user_id_key UNIQUE (user_id);


--
-- Name: utilisateurs utilisateurs_email_numero_de_telephone_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_email_numero_de_telephone_key UNIQUE (email, numero_de_telephone);


--
-- Name: utilisateurs utilisateurs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_pkey PRIMARY KEY (id);


--
-- Name: utilisateurs utilisateurs_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_username_key UNIQUE (username);


--
-- Name: verification_requests verification_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_pkey PRIMARY KEY (id);


--
-- Name: video_collaboration_requests video_collaboration_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_pkey PRIMARY KEY (id);


--
-- Name: video_collaboration_requests video_collaboration_requests_unique_request; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_unique_request UNIQUE (video_id, requested_co_author_id);


--
-- Name: video_reports video_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_pkey PRIMARY KEY (id);


--
-- Name: video_reports video_reports_video_id_reporter_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_video_id_reporter_id_key UNIQUE (video_id, reporter_id);


--
-- Name: video_shares video_shares_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_shares
    ADD CONSTRAINT video_shares_pkey PRIMARY KEY (id);


--
-- Name: video_sponsorship_payments video_sponsorship_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_sponsorship_payments
    ADD CONSTRAINT video_sponsorship_payments_pkey PRIMARY KEY (id);


--
-- Name: video_views video_views_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_views
    ADD CONSTRAINT video_views_pkey PRIMARY KEY (id);


--
-- Name: video_views video_views_video_id_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_views
    ADD CONSTRAINT video_views_video_id_utilisateur_id_key UNIQUE (video_id, utilisateur_id);


--
-- Name: videos videos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.videos
    ADD CONSTRAINT videos_pkey PRIMARY KEY (id);


--
-- Name: votes votes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_pkey PRIMARY KEY (id);


--
-- Name: votes votes_voter_id_voted_for_id_vote_month_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_voter_id_voted_for_id_vote_month_key UNIQUE (voter_id, voted_for_id, vote_month);


--
-- Name: wallet_transactions wallet_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT wallet_transactions_pkey PRIMARY KEY (id);


--
-- Name: withdrawal_requests withdrawal_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.withdrawal_requests
    ADD CONSTRAINT withdrawal_requests_pkey PRIMARY KEY (id);


--
-- Name: idx_business_space_paid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_business_space_paid ON public.business_space_access USING btree (has_paid);


--
-- Name: idx_business_space_trial_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_business_space_trial_end ON public.business_space_access USING btree (trial_end_date);


--
-- Name: idx_business_space_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_business_space_user ON public.business_space_access USING btree (utilisateur_id);


--
-- Name: idx_commentaires_parent_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_commentaires_parent_id ON public.commentaires USING btree (parent_id);


--
-- Name: idx_commentaires_photo_parent; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_commentaires_photo_parent ON public.commentaires USING btree (photo_id, parent_id);


--
-- Name: idx_commentaires_video_parent; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_commentaires_video_parent ON public.commentaires USING btree (video_id, parent_id);


--
-- Name: idx_demandes_professeur_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_demandes_professeur_statut ON public.demandes_verification_professeur USING btree (statut);


--
-- Name: idx_demandes_professeur_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_demandes_professeur_utilisateur ON public.demandes_verification_professeur USING btree (utilisateur_id);


--
-- Name: idx_documents_classe; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_classe ON public.documents_educatifs USING btree (classe);


--
-- Name: idx_documents_pays; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_pays ON public.documents_educatifs USING btree (pays);


--
-- Name: idx_documents_professeur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_professeur ON public.documents_educatifs USING btree (professeur_id);


--
-- Name: idx_documents_publie; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_publie ON public.documents_educatifs USING btree (est_publie);


--
-- Name: idx_education_space_paid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_education_space_paid ON public.education_space_access USING btree (has_paid);


--
-- Name: idx_education_space_trial_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_education_space_trial_end ON public.education_space_access USING btree (trial_end_date);


--
-- Name: idx_education_space_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_education_space_user ON public.education_space_access USING btree (utilisateur_id);


--
-- Name: idx_messages_conversation; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_conversation ON public.messages USING btree (sender_id, receiver_id);


--
-- Name: idx_messages_message_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_message_type ON public.messages USING btree (message_type);


--
-- Name: idx_messages_product_data; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_product_data ON public.messages USING gin (product_data);


--
-- Name: idx_messages_timestamp; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messages_timestamp ON public.messages USING btree (created_at DESC);


--
-- Name: idx_notifications_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at DESC);


--
-- Name: idx_notifications_recipient_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_recipient_id ON public.notifications USING btree (recipient_id);


--
-- Name: idx_notifications_recipient_unread; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_recipient_unread ON public.notifications USING btree (recipient_id, is_read) WHERE (is_read = false);


--
-- Name: idx_photo_reports_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_photo_reports_created_at ON public.photo_reports USING btree (created_at);


--
-- Name: idx_photo_reports_photo_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_photo_reports_photo_id ON public.photo_reports USING btree (photo_id);


--
-- Name: idx_photo_reports_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_photo_reports_status ON public.photo_reports USING btree (status);


--
-- Name: idx_photos_date_creation; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_photos_date_creation ON public.photos USING btree (date_creation DESC);


--
-- Name: idx_photos_utilisateur_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_photos_utilisateur_id ON public.photos USING btree (utilisateur_id);


--
-- Name: idx_platform_earnings_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_platform_earnings_created_at ON public.platform_earnings USING btree (created_at);


--
-- Name: idx_platform_earnings_donation_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_platform_earnings_donation_id ON public.platform_earnings USING btree (donation_id);


--
-- Name: idx_platform_earnings_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_platform_earnings_status ON public.platform_earnings USING btree (status);


--
-- Name: idx_points_classe; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_points_classe ON public.points_educatifs USING btree (classe);


--
-- Name: idx_points_total; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_points_total ON public.points_educatifs USING btree (total_points DESC);


--
-- Name: idx_points_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_points_utilisateur ON public.points_educatifs USING btree (utilisateur_id);


--
-- Name: idx_presence_last_seen; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_presence_last_seen ON public.presence USING btree (last_seen DESC);


--
-- Name: idx_presence_online; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_presence_online ON public.presence USING btree (is_online);


--
-- Name: idx_product_promotion_paid; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_promotion_paid ON public.product_promotion_access USING btree (has_paid);


--
-- Name: idx_product_promotion_trial_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_promotion_trial_end ON public.product_promotion_access USING btree (trial_end_date);


--
-- Name: idx_product_promotion_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_promotion_user ON public.product_promotion_access USING btree (utilisateur_id);


--
-- Name: idx_product_purchases_buyer_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_purchases_buyer_id ON public.product_purchases USING btree (buyer_id);


--
-- Name: idx_product_purchases_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_purchases_created_at ON public.product_purchases USING btree (created_at);


--
-- Name: idx_product_purchases_payment_intent; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_purchases_payment_intent ON public.product_purchases USING btree (payment_intent_id);


--
-- Name: idx_product_purchases_product_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_purchases_product_id ON public.product_purchases USING btree (product_id);


--
-- Name: idx_product_purchases_seller_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_product_purchases_seller_id ON public.product_purchases USING btree (seller_id);


--
-- Name: idx_professeurs_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_professeurs_utilisateur ON public.professeurs USING btree (utilisateur_id);


--
-- Name: idx_professeurs_verifie; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_professeurs_verifie ON public.professeurs USING btree (est_verifie);


--
-- Name: idx_push_logs_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_push_logs_created_at ON public.push_notification_logs USING btree (created_at);


--
-- Name: idx_push_logs_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_push_logs_status ON public.push_notification_logs USING btree (status);


--
-- Name: idx_push_logs_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_push_logs_user_id ON public.push_notification_logs USING btree (user_id);


--
-- Name: idx_quiz_classe; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_classe ON public.quiz USING btree (classe);


--
-- Name: idx_quiz_pays; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_pays ON public.quiz USING btree (pays);


--
-- Name: idx_quiz_professeur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_professeur ON public.quiz USING btree (professeur_id);


--
-- Name: idx_quiz_publie; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_publie ON public.quiz USING btree (est_publie);


--
-- Name: idx_quiz_questions_quiz; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_questions_quiz ON public.quiz_questions USING btree (quiz_id);


--
-- Name: idx_quiz_resultats_quiz; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_resultats_quiz ON public.quiz_resultats USING btree (quiz_id);


--
-- Name: idx_quiz_resultats_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_resultats_utilisateur ON public.quiz_resultats USING btree (utilisateur_id);


--
-- Name: idx_story_views_story_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_views_story_id ON public.story_views USING btree (story_id);


--
-- Name: idx_story_views_viewed_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_views_viewed_at ON public.story_views USING btree (viewed_at);


--
-- Name: idx_story_views_viewer_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_views_viewer_id ON public.story_views USING btree (viewer_id);


--
-- Name: idx_story_visibility_allowed_users; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_visibility_allowed_users ON public.story_visibility_settings USING gin (allowed_user_ids);


--
-- Name: idx_story_visibility_hidden_users; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_visibility_hidden_users ON public.story_visibility_settings USING gin (hidden_user_ids);


--
-- Name: idx_story_visibility_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_story_visibility_user_id ON public.story_visibility_settings USING btree (user_id);


--
-- Name: idx_typing_status_receiver_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_typing_status_receiver_id ON public.typing_status USING btree (receiver_id);


--
-- Name: idx_typing_status_updated_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_typing_status_updated_at ON public.typing_status USING btree (updated_at);


--
-- Name: idx_user_donations_from_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_donations_from_user ON public.user_donations USING btree (from_user_id, created_at DESC);


--
-- Name: idx_user_donations_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_donations_status ON public.user_donations USING btree (status);


--
-- Name: idx_user_donations_to_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_donations_to_user ON public.user_donations USING btree (to_user_id, created_at DESC);


--
-- Name: idx_user_statistics_metric_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_statistics_metric_name ON public.user_statistics USING btree (metric_name);


--
-- Name: idx_user_wallets_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_wallets_user_id ON public.user_wallets USING btree (user_id);


--
-- Name: idx_utilisateurs_expo_push_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_utilisateurs_expo_push_token ON public.utilisateurs USING btree (expo_push_token) WHERE (expo_push_token IS NOT NULL);


--
-- Name: idx_utilisateurs_is_admin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_utilisateurs_is_admin ON public.utilisateurs USING btree (is_admin) WHERE (is_admin = true);


--
-- Name: idx_video_collaboration_requests_requested_co_author_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_collaboration_requests_requested_co_author_id ON public.video_collaboration_requests USING btree (requested_co_author_id);


--
-- Name: idx_video_collaboration_requests_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_collaboration_requests_status ON public.video_collaboration_requests USING btree (status);


--
-- Name: idx_video_collaboration_requests_video_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_collaboration_requests_video_id ON public.video_collaboration_requests USING btree (video_id);


--
-- Name: idx_video_reports_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_reports_created_at ON public.video_reports USING btree (created_at);


--
-- Name: idx_video_reports_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_reports_status ON public.video_reports USING btree (status);


--
-- Name: idx_video_reports_video_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_reports_video_id ON public.video_reports USING btree (video_id);


--
-- Name: idx_video_shares_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_shares_user_id ON public.video_shares USING btree (user_id);


--
-- Name: idx_video_shares_video_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_shares_video_id ON public.video_shares USING btree (video_id);


--
-- Name: idx_video_sponsorship_end_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_sponsorship_end_date ON public.video_sponsorship_payments USING btree (sponsor_end_date);


--
-- Name: idx_video_sponsorship_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_sponsorship_user ON public.video_sponsorship_payments USING btree (utilisateur_id);


--
-- Name: idx_video_sponsorship_video; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_sponsorship_video ON public.video_sponsorship_payments USING btree (video_id);


--
-- Name: idx_video_views_date_vue; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_views_date_vue ON public.video_views USING btree (date_vue DESC);


--
-- Name: idx_video_views_utilisateur_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_views_utilisateur_id ON public.video_views USING btree (utilisateur_id);


--
-- Name: idx_video_views_video_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_video_views_video_id ON public.video_views USING btree (video_id);


--
-- Name: idx_videos_date_creation; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_videos_date_creation ON public.videos USING btree (date_creation DESC);


--
-- Name: idx_videos_utilisateur_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_videos_utilisateur_id ON public.videos USING btree (utilisateur_id);


--
-- Name: idx_wallet_transactions_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_wallet_transactions_type ON public.wallet_transactions USING btree (transaction_type);


--
-- Name: idx_wallet_transactions_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_wallet_transactions_user_id ON public.wallet_transactions USING btree (user_id, created_at DESC);


--
-- Name: idx_wallet_transactions_wallet_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_wallet_transactions_wallet_id ON public.wallet_transactions USING btree (wallet_id, created_at DESC);


--
-- Name: idx_withdrawal_requests_paid_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_paid_at ON public.withdrawal_requests USING btree (paid_at) WHERE (paid_at IS NOT NULL);


--
-- Name: idx_withdrawal_requests_pending; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_pending ON public.withdrawal_requests USING btree (status, created_at) WHERE ((status)::text = 'pending'::text);


--
-- Name: idx_withdrawal_requests_requested_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_requested_at ON public.withdrawal_requests USING btree (requested_at DESC);


--
-- Name: idx_withdrawal_requests_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_status ON public.withdrawal_requests USING btree (status);


--
-- Name: idx_withdrawal_requests_status_paid_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_status_paid_at ON public.withdrawal_requests USING btree (status, paid_at);


--
-- Name: idx_withdrawal_requests_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_withdrawal_requests_user_id ON public.withdrawal_requests USING btree (user_id, created_at DESC);


--
-- Name: business_space_access trigger_business_space_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_business_space_updated_at BEFORE UPDATE ON public.business_space_access FOR EACH ROW EXECUTE FUNCTION public.update_business_space_updated_at();


--
-- Name: utilisateurs trigger_create_wallet_on_user_creation; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_create_wallet_on_user_creation AFTER INSERT ON public.utilisateurs FOR EACH ROW EXECUTE FUNCTION public.create_user_wallet_on_signup();


--
-- Name: education_space_access trigger_education_space_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_education_space_updated_at BEFORE UPDATE ON public.education_space_access FOR EACH ROW EXECUTE FUNCTION public.update_education_space_updated_at();


--
-- Name: video_views trigger_increment_video_view; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_increment_video_view AFTER INSERT ON public.video_views FOR EACH ROW EXECUTE FUNCTION public.increment_video_view_count();


--
-- Name: product_promotion_access trigger_product_promotion_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_product_promotion_updated_at BEFORE UPDATE ON public.product_promotion_access FOR EACH ROW EXECUTE FUNCTION public.update_product_promotion_updated_at();


--
-- Name: product_purchases trigger_update_product_purchases_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_product_purchases_timestamp BEFORE UPDATE ON public.product_purchases FOR EACH ROW EXECUTE FUNCTION public.update_product_purchases_timestamp();


--
-- Name: story_visibility_settings trigger_update_story_visibility_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_story_visibility_updated_at BEFORE UPDATE ON public.story_visibility_settings FOR EACH ROW EXECUTE FUNCTION public.update_story_visibility_updated_at();


--
-- Name: user_donations trigger_update_user_donations_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_user_donations_updated_at BEFORE UPDATE ON public.user_donations FOR EACH ROW EXECUTE FUNCTION public.update_wallet_updated_at();


--
-- Name: utilisateurs trigger_update_user_statistics; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_user_statistics AFTER INSERT OR DELETE OR UPDATE ON public.utilisateurs FOR EACH STATEMENT EXECUTE FUNCTION public.update_user_statistics();


--
-- Name: user_wallets trigger_update_user_wallets_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_user_wallets_updated_at BEFORE UPDATE ON public.user_wallets FOR EACH ROW EXECUTE FUNCTION public.update_wallet_updated_at();


--
-- Name: withdrawal_requests trigger_update_withdrawal_requests_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trigger_update_withdrawal_requests_updated_at BEFORE UPDATE ON public.withdrawal_requests FOR EACH ROW EXECUTE FUNCTION public.update_wallet_updated_at();


--
-- Name: demandes_verification_professeur update_demandes_professeur_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_demandes_professeur_timestamp BEFORE UPDATE ON public.demandes_verification_professeur FOR EACH ROW EXECUTE FUNCTION public.update_education_timestamp();


--
-- Name: documents_educatifs update_documents_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_documents_timestamp BEFORE UPDATE ON public.documents_educatifs FOR EACH ROW EXECUTE FUNCTION public.update_education_timestamp();


--
-- Name: notifications update_notifications_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: photo_reports update_photo_reports_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_photo_reports_updated_at BEFORE UPDATE ON public.photo_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: points_educatifs update_points_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_points_timestamp BEFORE UPDATE ON public.points_educatifs FOR EACH ROW EXECUTE FUNCTION public.update_education_timestamp();


--
-- Name: professeurs update_professeurs_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_professeurs_timestamp BEFORE UPDATE ON public.professeurs FOR EACH ROW EXECUTE FUNCTION public.update_education_timestamp();


--
-- Name: quiz update_quiz_timestamp; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_quiz_timestamp BEFORE UPDATE ON public.quiz FOR EACH ROW EXECUTE FUNCTION public.update_education_timestamp();


--
-- Name: typing_status update_typing_status_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_typing_status_updated_at BEFORE UPDATE ON public.typing_status FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: utilisateurs update_utilisateurs_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_utilisateurs_updated_at BEFORE UPDATE ON public.utilisateurs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: video_reports update_video_reports_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER update_video_reports_updated_at BEFORE UPDATE ON public.video_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: blocages blocages_bloque_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloque_id_fkey FOREIGN KEY (bloque_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: blocages blocages_bloqueur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_fkey FOREIGN KEY (bloqueur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: business_space_access business_space_access_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.business_space_access
    ADD CONSTRAINT business_space_access_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: collaboration_requests collaboration_requests_requested_co_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: collaboration_requests collaboration_requests_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: collaboration_requests collaboration_requests_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collaboration_requests
    ADD CONSTRAINT collaboration_requests_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: commentaires commentaires_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.commentaires
    ADD CONSTRAINT commentaires_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.commentaires(id) ON DELETE CASCADE;


--
-- Name: commentaires commentaires_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.commentaires
    ADD CONSTRAINT commentaires_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;


--
-- Name: commentaires commentaires_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.commentaires
    ADD CONSTRAINT commentaires_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: commentaires commentaires_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.commentaires
    ADD CONSTRAINT commentaires_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: conversations conversations_last_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_last_message_id_fkey FOREIGN KEY (last_message_id) REFERENCES public.messages(id);


--
-- Name: conversations conversations_user1_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_user1_id_fkey FOREIGN KEY (user1_id) REFERENCES public.utilisateurs(id);


--
-- Name: conversations conversations_user2_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_user2_id_fkey FOREIGN KEY (user2_id) REFERENCES public.utilisateurs(id);


--
-- Name: demandes_verification_professeur demandes_verification_professeur_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demandes_verification_professeur
    ADD CONSTRAINT demandes_verification_professeur_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: demandes_verification_professeur demandes_verification_professeur_verifie_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demandes_verification_professeur
    ADD CONSTRAINT demandes_verification_professeur_verifie_par_fkey FOREIGN KEY (verifie_par) REFERENCES public.utilisateurs(id);


--
-- Name: documents_educatifs documents_educatifs_professeur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_educatifs
    ADD CONSTRAINT documents_educatifs_professeur_id_fkey FOREIGN KEY (professeur_id) REFERENCES public.professeurs(id) ON DELETE CASCADE;


--
-- Name: education_space_access education_space_access_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.education_space_access
    ADD CONSTRAINT education_space_access_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: followers followers_follower_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT followers_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: followers followers_following_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.followers
    ADD CONSTRAINT followers_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: interets_collaboration interets_collaboration_offre_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_offre_id_fkey FOREIGN KEY (offre_id) REFERENCES public.offres_collaboration(id) ON DELETE CASCADE;


--
-- Name: interets_collaboration interets_collaboration_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.interets_collaboration
    ADD CONSTRAINT interets_collaboration_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: invalid_push_tokens invalid_push_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invalid_push_tokens
    ADD CONSTRAINT invalid_push_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: messages messages_receiver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id);


--
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id);


--
-- Name: notifications notifications_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: offres_collaboration offres_collaboration_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offres_collaboration
    ADD CONSTRAINT offres_collaboration_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_collaboration_requests photo_collaboration_requests_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;


--
-- Name: photo_collaboration_requests photo_collaboration_requests_requested_co_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_collaboration_requests photo_collaboration_requests_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_ratings photo_ratings_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_ratings
    ADD CONSTRAINT photo_ratings_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;


--
-- Name: photo_ratings photo_ratings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_ratings
    ADD CONSTRAINT photo_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_reports photo_reports_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;


--
-- Name: photo_reports photo_reports_reported_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_reports photo_reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: photo_reports photo_reports_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_reports
    ADD CONSTRAINT photo_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.utilisateurs(id);


--
-- Name: photo_views photo_views_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photo_views
    ADD CONSTRAINT photo_views_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;


--
-- Name: photos photos_co_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT photos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: photos photos_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.photos
    ADD CONSTRAINT photos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: platform_earnings platform_earnings_donation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.platform_earnings
    ADD CONSTRAINT platform_earnings_donation_id_fkey FOREIGN KEY (donation_id) REFERENCES public.user_donations(id) ON DELETE CASCADE;


--
-- Name: points_educatifs points_educatifs_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_educatifs
    ADD CONSTRAINT points_educatifs_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: presence presence_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.presence
    ADD CONSTRAINT presence_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);


--
-- Name: product_promotion_access product_promotion_access_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_promotion_access
    ADD CONSTRAINT product_promotion_access_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: product_purchases product_purchases_buyer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: product_purchases product_purchases_confirmation_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_confirmation_message_id_fkey FOREIGN KEY (confirmation_message_id) REFERENCES public.messages(id) ON DELETE SET NULL;


--
-- Name: product_purchases product_purchases_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;


--
-- Name: product_purchases product_purchases_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_purchases product_purchases_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_purchases
    ADD CONSTRAINT product_purchases_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: products products_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);


--
-- Name: produit_interet produit_interet_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.produit_interet
    ADD CONSTRAINT produit_interet_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: produit_interet produit_interet_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.produit_interet
    ADD CONSTRAINT produit_interet_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: professeurs professeurs_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.professeurs
    ADD CONSTRAINT professeurs_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: profile_views profile_views_viewed_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profile_views
    ADD CONSTRAINT profile_views_viewed_profile_id_fkey FOREIGN KEY (viewed_profile_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: push_notification_logs push_notification_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_notification_logs
    ADD CONSTRAINT push_notification_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: push_tokens push_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: quiz quiz_professeur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz
    ADD CONSTRAINT quiz_professeur_id_fkey FOREIGN KEY (professeur_id) REFERENCES public.professeurs(id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quiz(id) ON DELETE CASCADE;


--
-- Name: quiz_resultats quiz_resultats_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_resultats
    ADD CONSTRAINT quiz_resultats_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quiz(id) ON DELETE CASCADE;


--
-- Name: quiz_resultats quiz_resultats_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_resultats
    ADD CONSTRAINT quiz_resultats_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: stories stories_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stories
    ADD CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);


--
-- Name: story_views story_views_story_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_views
    ADD CONSTRAINT story_views_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.stories(id) ON DELETE CASCADE;


--
-- Name: story_views story_views_viewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_views
    ADD CONSTRAINT story_views_viewer_id_fkey FOREIGN KEY (viewer_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: story_visibility_settings story_visibility_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.story_visibility_settings
    ADD CONSTRAINT story_visibility_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: typing_status typing_status_receiver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.typing_status
    ADD CONSTRAINT typing_status_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: typing_status typing_status_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.typing_status
    ADD CONSTRAINT typing_status_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: unread_counts unread_counts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unread_counts
    ADD CONSTRAINT unread_counts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);


--
-- Name: user_devices user_devices_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT user_devices_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: user_donations user_donations_from_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_donations
    ADD CONSTRAINT user_donations_from_user_id_fkey FOREIGN KEY (from_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: user_donations user_donations_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_donations
    ADD CONSTRAINT user_donations_to_user_id_fkey FOREIGN KEY (to_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: user_relations user_relations_follower_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_relations
    ADD CONSTRAINT user_relations_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id);


--
-- Name: user_relations user_relations_following_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_relations
    ADD CONSTRAINT user_relations_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id);


--
-- Name: user_wallets user_wallets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_wallets
    ADD CONSTRAINT user_wallets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: verification_requests verification_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verification_requests
    ADD CONSTRAINT verification_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_collaboration_requests video_collaboration_requests_requested_co_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_collaboration_requests video_collaboration_requests_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_collaboration_requests video_collaboration_requests_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: video_reports video_reports_reported_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_reported_user_id_fkey FOREIGN KEY (reported_user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_reports video_reports_reporter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_reports video_reports_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.utilisateurs(id);


--
-- Name: video_reports video_reports_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_reports
    ADD CONSTRAINT video_reports_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: video_shares video_shares_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_shares
    ADD CONSTRAINT video_shares_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_shares video_shares_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_shares
    ADD CONSTRAINT video_shares_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: video_sponsorship_payments video_sponsorship_payments_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_sponsorship_payments
    ADD CONSTRAINT video_sponsorship_payments_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_sponsorship_payments video_sponsorship_payments_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_sponsorship_payments
    ADD CONSTRAINT video_sponsorship_payments_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: video_views video_views_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_views
    ADD CONSTRAINT video_views_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: video_views video_views_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.video_views
    ADD CONSTRAINT video_views_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;


--
-- Name: videos videos_co_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.videos
    ADD CONSTRAINT videos_co_author_id_fkey FOREIGN KEY (co_author_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: videos videos_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.videos
    ADD CONSTRAINT videos_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: votes votes_voted_for_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_voted_for_id_fkey FOREIGN KEY (voted_for_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: votes votes_voter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_voter_id_fkey FOREIGN KEY (voter_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: wallet_transactions wallet_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT wallet_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: wallet_transactions wallet_transactions_wallet_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wallet_transactions
    ADD CONSTRAINT wallet_transactions_wallet_id_fkey FOREIGN KEY (wallet_id) REFERENCES public.user_wallets(id) ON DELETE CASCADE;


--
-- Name: withdrawal_requests withdrawal_requests_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.withdrawal_requests
    ADD CONSTRAINT withdrawal_requests_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: withdrawal_requests withdrawal_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.withdrawal_requests
    ADD CONSTRAINT withdrawal_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 3SEOrrUPIboMNXlcmFMku2bnFEZn82AYlO4pxOv0lMZCDsWavkD2uaViIaZRVnw

