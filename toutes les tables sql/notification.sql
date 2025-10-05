CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    recipient_id uuid,
    sender_id uuid,
    type text NOT NULL,
    is_read boolean DEFAULT false,
    content text,
    related_entity_id uuid,
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT check_no_self_notification CHECK ((recipient_id <> sender_id))
);

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);

CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at DESC);

CREATE INDEX idx_notifications_recipient_id ON public.notifications USING btree (recipient_id);

CREATE INDEX idx_notifications_recipient_unread ON public.notifications USING btree (recipient_id, is_read) WHERE (is_read = false);

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;
