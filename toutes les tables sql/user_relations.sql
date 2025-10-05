CREATE TABLE public.user_relations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    follower_id uuid,
    following_id uuid,
    status text,
    is_blocked boolean,
    blocked_by uuid,
    created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_pkey PRIMARY KEY (id);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.user_relations
    ADD CONSTRAINT user_relations_following_id_fkey FOREIGN KEY (following_id) REFERENCES public.utilisateurs(id);
