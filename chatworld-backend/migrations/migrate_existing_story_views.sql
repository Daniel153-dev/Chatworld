-- Migration: Copier les vues existantes de stories vers la nouvelle table story_views
-- Cette migration permet de récupérer les données historiques des vues de stories

-- S'assurer que la table story_views existe
CREATE TABLE IF NOT EXISTS story_views (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    viewer_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(story_id, viewer_id)
);

-- Créer les index si ils n'existent pas
CREATE INDEX IF NOT EXISTS idx_story_views_story_id ON story_views(story_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewer_id ON story_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_story_views_viewed_at ON story_views(viewed_at);

-- Migrer les données existantes depuis le champ viewer_ids de la table stories
-- Pour chaque story qui a des viewer_ids, créer une entrée dans story_views
INSERT INTO story_views (story_id, viewer_id, viewed_at)
SELECT
    s.id as story_id,
    viewer_id::UUID as viewer_id,
    s.created_at + INTERVAL '1 hour' as viewed_at -- Simuler des vues 1h après la création
FROM stories s
CROSS JOIN LATERAL unnest(s.viewer_ids) as viewer_id
WHERE s.viewer_ids IS NOT NULL
  AND array_length(s.viewer_ids, 1) > 0
  AND viewer_id::TEXT ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' -- Valider UUID
ON CONFLICT (story_id, viewer_id) DO NOTHING;

-- Afficher les résultats de la migration
SELECT
    COUNT(*) as total_vues_migrees,
    COUNT(DISTINCT story_id) as stories_avec_vues,
    COUNT(DISTINCT viewer_id) as utilisateurs_uniques
FROM story_views;