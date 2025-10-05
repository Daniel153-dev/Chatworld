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
