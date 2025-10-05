-- Migration: Création de la table story_views pour enregistrer les vues détaillées des stories
-- Cette table permet de tracker qui a vu quelle story avec des informations démographiques

CREATE TABLE IF NOT EXISTS story_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    viewer_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Index pour optimiser les requêtes
    UNIQUE(story_id, viewer_id), -- Un utilisateur ne peut voir une story qu'une fois

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_story_views_story_id ON story_views(story_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON story_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewed_at ON story_views(viewed_at);

-- Commentaires
COMMENT ON TABLE story_views IS 'Table pour tracker les vues des stories avec détails démographiques';
COMMENT ON COLUMN story_views.story_id IS 'ID de la story qui a été vue';
COMMENT ON COLUMN story_views.viewer_id IS 'ID de l''utilisateur qui a vu la story';
COMMENT ON COLUMN story_views.viewed_at IS 'Timestamp exact de la vue (pour les stats par heure)';