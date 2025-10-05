-- Création de la table video_collaboration_requests
-- Note: Nous n'avons pas besoin de video_co_authors car la table videos a déjà co_author_id

CREATE TABLE IF NOT EXISTS public.video_collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    video_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.video_collaboration_requests OWNER TO postgres;

-- Définition de la clé primaire
ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_pkey PRIMARY KEY (id);

-- Clé étrangère vers la table 'videos'
ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_video_id_fkey
    FOREIGN KEY (video_id) REFERENCES public.videos(id) ON DELETE CASCADE;

-- Clé étrangère pour l'utilisateur qui fait la demande (requester_id)
ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_requester_id_fkey
    FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Clé étrangère pour l'utilisateur invité à devenir co-auteur (requested_co_author_id)
ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_requested_co_author_id_fkey
    FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_video_collaboration_requests_requested_co_author_id
    ON public.video_collaboration_requests(requested_co_author_id);
CREATE INDEX IF NOT EXISTS idx_video_collaboration_requests_status
    ON public.video_collaboration_requests(status);
CREATE INDEX IF NOT EXISTS idx_video_collaboration_requests_video_id
    ON public.video_collaboration_requests(video_id);

-- Contrainte unique pour éviter les doublons de demande
ALTER TABLE ONLY public.video_collaboration_requests
    ADD CONSTRAINT video_collaboration_requests_unique_request
    UNIQUE (video_id, requested_co_author_id);