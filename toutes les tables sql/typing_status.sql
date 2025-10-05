CREATE TABLE public.typing_status (
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    is_typing boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_pkey PRIMARY KEY (sender_id, receiver_id);

CREATE TRIGGER update_typing_status_updated_at BEFORE UPDATE ON public.typing_status FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id);

ALTER TABLE public.typing_status
    ADD CONSTRAINT typing_status_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id);
