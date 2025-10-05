CREATE TABLE public.stories (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    media_url text NOT NULL,
    media_type text NOT NULL,
    caption text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    is_promoted boolean DEFAULT false NOT NULL,
    thumbnail_url text,
    visibility text,
    width integer,
    height integer,
    view_count integer DEFAULT 0,
    viewer_ids text[] DEFAULT '{}'::text[],
    is_popular boolean DEFAULT false,
    popular_since timestamp with time zone
);

ALTER TABLE public.stories
    ADD CONSTRAINT stories_pkey PRIMARY KEY (id);

ALTER TABLE public.stories
    ADD CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id);
