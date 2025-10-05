CREATE TABLE public.blocages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    bloqueur_id uuid NOT NULL,
    bloque_id uuid NOT NULL,
    date_blocage timestamp with time zone DEFAULT now()
);

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_bloque_id_key UNIQUE (bloqueur_id, bloque_id);

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloque_id_fkey FOREIGN KEY (bloque_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.blocages
    ADD CONSTRAINT blocages_bloqueur_id_fkey FOREIGN KEY (bloqueur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
