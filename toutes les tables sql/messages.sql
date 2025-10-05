CREATE TABLE public.messages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    content text,
    created_at timestamp with time zone DEFAULT now(),
    status text DEFAULT 'sent'::text NOT NULL,
    video_url text,
    deleted_for_user_id uuid,
    conversation_status text DEFAULT 'active'::text,
    story_id uuid,
    story_owner_id uuid,
    story_media_url text,
    story_media_type text,
    story_caption text,
    is_read boolean DEFAULT false NOT NULL,
    conversation_id text,
    temp_id text,
    CONSTRAINT messages_conversation_status_check CHECK ((conversation_status = ANY (ARRAY['active'::text, 'pending_acceptance'::text, 'blocked'::text])))
);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);

CREATE INDEX idx_messages_created_at_desc ON public.messages USING btree (created_at DESC);

CREATE INDEX idx_messages_receiver_id ON public.messages USING btree (receiver_id);

CREATE INDEX idx_messages_receiver_sender_created ON public.messages USING btree (receiver_id, sender_id, created_at DESC);

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);

CREATE INDEX idx_messages_sender_receiver_created ON public.messages USING btree (sender_id, receiver_id, created_at DESC);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id);
