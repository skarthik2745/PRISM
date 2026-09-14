-- Add emergency_contacts array field to health_cards table
ALTER TABLE public.health_cards 
ADD COLUMN IF NOT EXISTS emergency_contacts JSONB DEFAULT '[]';