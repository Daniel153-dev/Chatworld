-- Migration pour ajouter le support des tokens push Expo
-- Date: 2024-10-05

-- Ajouter la colonne pour stocker le token push Expo
ALTER TABLE utilisateurs
ADD COLUMN expo_push_token VARCHAR(255) DEFAULT NULL,
ADD COLUMN push_notifications_enabled BOOLEAN DEFAULT true,
ADD COLUMN last_push_sent_at TIMESTAMP DEFAULT NULL;

-- Créer un index pour optimiser les recherches par token
CREATE INDEX idx_utilisateurs_expo_push_token ON utilisateurs(expo_push_token) WHERE expo_push_token IS NOT NULL;

-- Créer une table pour stocker l'historique des notifications push
CREATE TABLE push_notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    push_token VARCHAR(255) NOT NULL,
    notification_type VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'sent', -- sent, delivered, failed
    expo_ticket_id VARCHAR(255),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    delivered_at TIMESTAMP
);

-- Créer les index pour optimiser les performances
CREATE INDEX idx_push_logs_user_id ON push_notification_logs(user_id);
CREATE INDEX idx_push_logs_created_at ON push_notification_logs(created_at);
CREATE INDEX idx_push_logs_status ON push_notification_logs(status);

-- Créer une table pour gérer les tokens push invalides
CREATE TABLE invalid_push_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    push_token VARCHAR(255) NOT NULL,
    error_reason TEXT,
    marked_invalid_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT unique_user_push_token UNIQUE(user_id, push_token)
);