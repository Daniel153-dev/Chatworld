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
