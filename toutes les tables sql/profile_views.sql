CREATE TABLE public.profile_views (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    viewer_id uuid NOT NULL,
    viewed_profile_id uuid NOT NULL,
    view_week date DEFAULT date_trunc('week'::text, (CURRENT_DATE)::timestamp with time zone) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_pkey PRIMARY KEY (id);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_viewer_id_viewed_profile_id_view_week_key UNIQUE (viewer_id, viewed_profile_id, view_week);

ALTER TABLE public.profile_views
    ADD CONSTRAINT profile_views_viewed_profile_id_fkey FOREIGN KEY (viewed_profile_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
