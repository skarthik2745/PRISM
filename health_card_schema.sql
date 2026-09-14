-- Health Card system tables
CREATE TABLE public.health_cards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  
  -- Personal Information
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  blood_type TEXT,
  height DECIMAL(5,2), -- in cm
  weight DECIMAL(5,2), -- in kg
  phone_number TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  
  -- Medical Information
  allergies TEXT[],
  chronic_conditions TEXT[],
  current_medications TEXT[],
  medical_notes TEXT,
  primary_diagnosis TEXT,
  risk_level TEXT DEFAULT 'stable', -- stable, attention, critical
  
  -- Doctor Information
  primary_doctor_name TEXT,
  primary_doctor_phone TEXT,
  primary_doctor_specialty TEXT,
  primary_doctor_hospital TEXT,
  
  -- Insurance Information
  insurance_provider TEXT,
  insurance_policy_number TEXT,
  insurance_group_number TEXT,
  
  -- QR Code Data
  qr_code_data TEXT, -- JSON string with all health info
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Health card updates/visits log
CREATE TABLE public.health_card_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  health_card_id UUID REFERENCES public.health_cards(id) ON DELETE CASCADE,
  updated_by TEXT, -- doctor name or user
  update_type TEXT, -- 'doctor_visit', 'medication_change', 'condition_update', etc.
  update_details TEXT,
  visit_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.health_cards DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_card_updates DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_health_cards_user_id ON public.health_cards(user_id);
CREATE INDEX idx_health_card_updates_health_card_id ON public.health_card_updates(health_card_id);