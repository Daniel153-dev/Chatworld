-- Migration: Supprimer la colonne status de la table messages
-- Revenir à l'ancien système

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'messages'
        AND column_name = 'status'
    ) THEN
        ALTER TABLE messages DROP COLUMN status;
        RAISE NOTICE 'Colonne status supprimée de la table messages';
    ELSE
        RAISE NOTICE 'Colonne status n''existe pas dans la table messages';
    END IF;
END $$;