-- Migration: Ajouter support des réponses aux commentaires
-- Date: 2025-09-24
-- Description: Ajouter la colonne parent_id à la table commentaires pour supporter les réponses aux commentaires

-- Ajouter la colonne parent_id à la table commentaires
ALTER TABLE public.commentaires 
ADD COLUMN parent_id uuid;

-- Ajouter une contrainte de clé étrangère pour parent_id
ALTER TABLE public.commentaires
ADD CONSTRAINT commentaires_parent_id_fkey 
FOREIGN KEY (parent_id) 
REFERENCES public.commentaires(id) 
ON DELETE CASCADE;

-- Index pour améliorer les performances des requêtes sur parent_id
CREATE INDEX idx_commentaires_parent_id ON public.commentaires(parent_id);
CREATE INDEX idx_commentaires_photo_parent ON public.commentaires(photo_id, parent_id);
CREATE INDEX idx_commentaires_video_parent ON public.commentaires(video_id, parent_id);

-- Vérification de la structure
\d commentaires;