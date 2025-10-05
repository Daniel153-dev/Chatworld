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
