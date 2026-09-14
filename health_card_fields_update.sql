-- Add missing fields to health_cards table
ALTER TABLE public.health_cards 
ADD COLUMN IF NOT EXISTS primary_diagnosis TEXT,
ADD COLUMN IF NOT EXISTS risk_level TEXT DEFAULT 'stable';