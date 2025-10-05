CREATE TABLE public.user_devices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    fcm_token text NOT NULL,
    platform text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_fcm_token_key UNIQUE (fcm_token);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_pkey PRIMARY KEY (id);

ALTER TABLE public.user_devices
    ADD CONSTRAINT user_devices_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
