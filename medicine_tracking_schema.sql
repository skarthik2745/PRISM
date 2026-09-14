-- Medicine tracking table for dose history
CREATE TABLE public.medicine_dose_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  medicine_id UUID REFERENCES public.medicine_details(id) ON DELETE CASCADE,
  scheduled_time TIME NOT NULL,
  scheduled_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('taken', 'missed', 'skipped')),
  actual_time TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.medicine_dose_history DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_medicine_dose_history_user_id ON public.medicine_dose_history(user_id);
CREATE INDEX idx_medicine_dose_history_medicine_id ON public.medicine_dose_history(medicine_id);
CREATE INDEX idx_medicine_dose_history_date ON public.medicine_dose_history(scheduled_date);
CREATE INDEX idx_medicine_dose_history_status ON public.medicine_dose_history(status);