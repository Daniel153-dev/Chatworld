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
