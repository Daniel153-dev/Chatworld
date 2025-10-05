CREATE TABLE public.photo_collaboration_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    photo_id uuid NOT NULL,
    requester_id uuid NOT NULL,
    requested_co_author_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_pkey PRIMARY KEY (id);

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_photo_id_fkey FOREIGN KEY (photo_id) REFERENCES public.photos(id) ON DELETE CASCADE;

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requested_co_author_id_fkey FOREIGN KEY (requested_co_author_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.photo_collaboration_requests
    ADD CONSTRAINT photo_collaboration_requests_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
