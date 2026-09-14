-- Medicine reminder system tables
CREATE TABLE public.medicine_emergency_contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  relationship TEXT,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.pharmacies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  pharmacy_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone_number TEXT,
  email TEXT,
  is_preferred BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.medicine_details (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  medicine_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  instructions TEXT,
  side_effects TEXT,
  pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE SET NULL,
  emergency_contact_id UUID REFERENCES public.medicine_emergency_contacts(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.medicine_emergency_contacts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacies DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_details DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_medicine_emergency_contacts_user_id ON public.medicine_emergency_contacts(user_id);
CREATE INDEX idx_pharmacies_user_id ON public.pharmacies(user_id);
CREATE INDEX idx_medicine_details_user_id ON public.medicine_details(user_id);
CREATE INDEX idx_medicine_details_pharmacy_id ON public.medicine_details(pharmacy_id);
CREATE INDEX idx_medicine_details_emergency_contact_id ON public.medicine_details(emergency_contact_id);