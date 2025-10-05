-- Migration: Création de la table typing_status
-- Cette table permet de suivre qui est en train d'écrire à qui en temps réel

-- Création de la table
CREATE TABLE IF NOT EXISTS public.typing_status (
    sender_id uuid NOT NULL,       -- L'utilisateur qui est en train d'écrire (Clé Primaire 1)
    receiver_id uuid NOT NULL,     -- L'utilisateur qui reçoit le statut (Clé Primaire 2)
    is_typing boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),

    -- La clé primaire est composite: un seul statut par paire (expéditeur, destinataire)
    CONSTRAINT typing_status_pkey PRIMARY KEY (sender_id, receiver_id)
);

-- Fonction pour mettre à jour updated_at si elle n'existe pas déjà
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
        CREATE OR REPLACE FUNCTION public.update_updated_at_column()
        RETURNS trigger AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$ language 'plpgsql';
    END IF;
END $$;

-- Déclencheur pour mettre à jour la colonne 'updated_at'
DROP TRIGGER IF EXISTS update_typing_status_updated_at ON public.typing_status;
CREATE TRIGGER update_typing_status_updated_at
    BEFORE UPDATE ON public.typing_status
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Clés étrangères vers la table des utilisateurs
ALTER TABLE ONLY public.typing_status
    DROP CONSTRAINT IF EXISTS typing_status_receiver_id_fkey;
ALTER TABLE ONLY public.typing_status
    ADD CONSTRAINT typing_status_receiver_id_fkey
    FOREIGN KEY (receiver_id)
    REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.typing_status
    DROP CONSTRAINT IF EXISTS typing_status_sender_id_fkey;
ALTER TABLE ONLY public.typing_status
    ADD CONSTRAINT typing_status_sender_id_fkey
    FOREIGN KEY (sender_id)
    REFERENCES public.utilisateurs(id) ON DELETE CASCADE;

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_typing_status_receiver_id ON public.typing_status(receiver_id);
CREATE INDEX IF NOT EXISTS idx_typing_status_updated_at ON public.typing_status(updated_at);

-- Message de confirmation
SELECT 'Table typing_status créée avec succès!' as message;