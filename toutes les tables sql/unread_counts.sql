CREATE TABLE public.unread_counts (
    user_id uuid NOT NULL,
    count integer,
    updated_at timestamp with time zone
);

ALTER TABLE public.unread_counts
    ADD CONSTRAINT unread_counts_pkey PRIMARY KEY (user_id);

ALTER TABLE public.unread_counts
    ADD CONSTRAINT unread_counts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);
