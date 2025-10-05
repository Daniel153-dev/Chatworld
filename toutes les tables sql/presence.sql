CREATE TABLE public.presence (
    user_id uuid NOT NULL,
    online boolean,
    last_seen timestamp with time zone,
    updated_at timestamp with time zone
);

ALTER TABLE public.presence
    ADD CONSTRAINT presence_pkey PRIMARY KEY (user_id);

ALTER TABLE public.presence
    ADD CONSTRAINT presence_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
