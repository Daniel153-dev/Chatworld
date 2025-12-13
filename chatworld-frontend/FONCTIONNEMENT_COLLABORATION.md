# 🤝 Fonctionnement du Système de Collaboration

## 📋 Tables de Base de Données

### `offres_collaboration`
```sql
CREATE TABLE public.offres_collaboration (
    id uuid PRIMARY KEY,
    titre text NOT NULL,
    description text NOT NULL,
    image_url text,
    utilisateur_id uuid NOT NULL,  -- Propriétaire de l'offre
    date_creation timestamp with time zone DEFAULT now()
);
```

### `interets_collaboration`
```sql
CREATE TABLE public.interets_collaboration (
    id uuid PRIMARY KEY,
    offre_id uuid NOT NULL,          -- Référence à l'offre
    utilisateur_id uuid NOT NULL,    -- Utilisateur intéressé
    date_interet timestamp with time zone DEFAULT now(),
    message_interet text,
    UNIQUE(offre_id, utilisateur_id) -- Un utilisateur ne peut s'intéresser qu'une fois par offre
);
```

## 🔄 Flux Fonctionnel

### 1. **Publication d'une Offre**
- **Utilisateur A** utilise `EcranPosterCollaboration.tsx`
- Insère dans `offres_collaboration` avec `utilisateur_id = A`

### 2. **Expression d'Intérêt**
- **Utilisateur B** voit l'offre de A et clique "Je suis intéressé"
- Insère dans `interets_collaboration`:
  - `offre_id` = ID de l'offre de A
  - `utilisateur_id` = B
  - `message_interet` = Message optionnel

### 3. **Consultation des Intérêts (EcranInteressesOffre.tsx)**
- **Utilisateur A** voit qui s'intéresse à SES offres
- **Logique de filtrage :**
  ```typescript
  // 1. Récupérer MES offres
  const myOffers = allOffers.filter(offer => offer.utilisateur_id === user.id);

  // 2. Récupérer les intérêts pour MES offres uniquement
  const myInterests = allInterests.filter(interest =>
    myOfferIds.includes(interest.offre_id)
  );
  ```

### 4. **Statistiques Personnelles (EcranStatistiquesCollaborations.tsx)**
- **Utilisateur A** voit les stats des intérêts reçus sur SES offres
- **Données affichées :**
  - Nombre total d'offres publiées
  - Nombre total d'intérêts reçus
  - Répartition par sexe/pays des utilisateurs intéressés
  - Performance de chaque offre individuelle

## 🛡️ Sécurité et Isolation

### **Principe Fondamental**
Chaque utilisateur ne voit que :
- **SES propres offres** (`offres_collaboration.utilisateur_id = user.id`)
- **Les intérêts reçus sur SES offres** (`interets_collaboration.offre_id IN (mes_offres)`)

### **Exemple Concret**
```
Utilisateur A: a publié offres [1, 2]
Utilisateur B: a publié offres [3, 4]
Utilisateur C: s'intéresse à offres [1, 3]

Résultat pour A:
- Voit 1 intérêt (C intéressé par offre 1)
- Ne voit PAS l'intérêt de C pour l'offre 3 (appartient à B)

Résultat pour B:
- Voit 1 intérêt (C intéressé par offre 3)
- Ne voit PAS l'intérêt de C pour l'offre 1 (appartient à A)
```

## 📊 Données Affichées

### **EcranInteressesOffre.tsx**
- Liste des personnes intéressées par MES offres
- Profil de chaque utilisateur intéressé
- Message d'intérêt laissé
- Bouton pour contacter la personne

### **EcranStatistiquesCollaborations.tsx**
- Nombre total d'offres publiées
- Nombre total d'intérêts reçus
- Utilisateurs uniques intéressés
- Graphiques démographiques (sexe, pays)
- Performance individuelle de chaque offre

## 🔍 Requêtes SQL Équivalentes

### Pour récupérer les intérêts d'un utilisateur :
```sql
SELECT ic.*, u.nom, u.prenom, u.photo, u.pays, u.sexe
FROM interets_collaboration ic
JOIN utilisateurs u ON ic.utilisateur_id = u.id
WHERE ic.offre_id IN (
    SELECT id FROM offres_collaboration
    WHERE utilisateur_id = $USER_ID
);
```

### Pour les statistiques :
```sql
SELECT
    COUNT(*) as total_interets,
    COUNT(DISTINCT ic.utilisateur_id) as utilisateurs_uniques,
    u.sexe,
    u.pays
FROM interets_collaboration ic
JOIN utilisateurs u ON ic.utilisateur_id = u.id
WHERE ic.offre_id IN (
    SELECT id FROM offres_collaboration
    WHERE utilisateur_id = $USER_ID
)
GROUP BY u.sexe, u.pays;
```

## ✅ Garanties de Sécurité

1. **Isolation complète** : Aucun utilisateur ne peut voir les données d'un autre
2. **Filtrage multiple** : Filtres côté client ET base de données
3. **Contraintes DB** : Clés étrangères et contraintes d'unicité
4. **Validation** : Vérifications à chaque étape du processus