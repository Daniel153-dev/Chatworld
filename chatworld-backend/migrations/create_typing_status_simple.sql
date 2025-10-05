-- Migration: Création simple de la table typing_status

CREATE TABLE public.typing_status (
    sender_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    is_typing boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),

    CONSTRAINT typing_status_pkey PRIMARY KEY (sender_id, receiver_id),
    CONSTRAINT typing_status_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE,
    CONSTRAINT typing_status_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE
);

CREATE INDEX idx_typing_status_receiver_id ON public.typing_status(receiver_id);
CREATE INDEX idx_typing_status_updated_at ON public.typing_status(updated_at);