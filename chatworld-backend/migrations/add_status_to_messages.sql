-- Migration: Ajouter la colonne status à la table messages
-- Cette colonne permettra de suivre le statut des messages (sending, sent, delivered, read, failed)

-- Vérifier si la colonne existe déjà et l'ajouter si nécessaire
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'messages'
        AND column_name = 'status'
    ) THEN
        ALTER TABLE messages
        ADD COLUMN status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sending', 'sent', 'delivered', 'read', 'failed'));

        -- Mettre à jour les messages existants en fonction de leur statut is_read
        UPDATE messages SET status = 'read' WHERE is_read = true;

        RAISE NOTICE 'Colonne status ajoutée à la table messages';
    ELSE
        RAISE NOTICE 'Colonne status existe déjà dans la table messages';
    END IF;
END $$;