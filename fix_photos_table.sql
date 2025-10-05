-- ===================================================================
-- Script de correction pour la table photos
-- À exécuter dans PostgreSQL pour corriger les problèmes d'upload photos
-- ===================================================================

-- Se connecter à la base de données postgres
\c postgres;

-- 1. Vérifier la structure actuelle de la table photos
\d public.photos;

-- 2. Ajouter des index pour améliorer les performances si pas déjà présents
CREATE INDEX IF NOT EXISTS idx_photos_utilisateur_id ON public.photos(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_photos_date_creation ON public.photos(date_creation DESC);

-- 3. Afficher le nombre de photos actuelles
SELECT COUNT(*) as total_photos FROM public.photos;

-- 4. Afficher les 5 dernières photos si elles existent
SELECT id, utilisateur_id, description, date_creation, url, urls 
FROM public.photos 
ORDER BY date_creation DESC 
LIMIT 5;

-- 5. Vérifier que les contraintes de clés étrangères sont bien en place
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name='photos';

-- 6. Message de confirmation
SELECT 'Table photos vérifiée avec succès!' as message;