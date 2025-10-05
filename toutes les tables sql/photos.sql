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
