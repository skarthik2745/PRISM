-- Medicine reports folders and reports tables
CREATE TABLE public.medicine_report_folders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.medicine_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  folder_id UUID REFERENCES public.medicine_report_folders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  report_name TEXT NOT NULL,
  doctor_name TEXT,
  hospital_name TEXT,
  report_date DATE,
  report_type TEXT,
  diagnosis TEXT,
  prescribed_medicines TEXT,
  dosage_instructions TEXT,
  notes TEXT,
  image_data TEXT, -- Base64 encoded image
  image_name TEXT,
  image_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.medicine_report_folders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_reports DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_medicine_report_folders_user_id ON public.medicine_report_folders(user_id);
CREATE INDEX idx_medicine_reports_folder_id ON public.medicine_reports(folder_id);
CREATE INDEX idx_medicine_reports_user_id ON public.medicine_reports(user_id);