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
