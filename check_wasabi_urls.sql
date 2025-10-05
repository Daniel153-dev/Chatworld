-- ===================================================================
-- Script pour regénérer les URLs signées des photos/vidéos existantes
-- ===================================================================

-- 1. Afficher les photos avec des URLs publiques qui ne fonctionnent pas
SELECT id, utilisateur_id, url, 
       CASE 
         WHEN url LIKE '%s3.eu-west-2.wasabisys.com%' AND url NOT LIKE '%X-Amz-%' THEN 'URL publique - à corriger'
         WHEN url LIKE '%X-Amz-%' THEN 'URL signée - OK'
         ELSE 'URL locale - OK'
       END as status
FROM photos 
WHERE url IS NOT NULL
ORDER BY date_creation DESC
LIMIT 10;

-- 2. Afficher les vidéos avec des URLs publiques qui ne fonctionnent pas  
SELECT id, utilisateur_id, url,
       CASE 
         WHEN url LIKE '%s3.eu-west-2.wasabisys.com%' AND url NOT LIKE '%X-Amz-%' THEN 'URL publique - à corriger'
         WHEN url LIKE '%X-Amz-%' THEN 'URL signée - OK'
         ELSE 'URL locale - OK'
       END as status
FROM videos 
WHERE url IS NOT NULL
ORDER BY date_creation DESC
LIMIT 10;

-- 3. Message : Les URLs devront être regénérées via l'API backend
SELECT 'Les URLs publiques devront être regénérées avec des URLs signées via l''API backend' as message;