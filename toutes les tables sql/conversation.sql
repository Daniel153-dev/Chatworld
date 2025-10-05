CREATE TABLE public.conversations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user1_id uuid,
    user2_id uuid,
    status text DEFAULT 'active'::text,
    last_message_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    unread_count integer DEFAULT 0 NOT NULL,
    last_message_receiver_id text,
    last_message_content text,
    last_message_timestamp timestamp with time zone,
    last_message_sender_id text,
    participants uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    CONSTRAINT conversations_status_check CHECK ((status = ANY (ARRAY['active'::text, 'archived'::text, 'pending'::text])))
);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user1_id_user2_id_key UNIQUE (user1_id, user2_id);

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user1_id_fkey FOREIGN KEY (user1_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_user2_id_fkey FOREIGN KEY (user2_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
