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
