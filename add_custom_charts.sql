-- Voice assistant custom folders and phrases
CREATE TABLE public.voice_folders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.voice_phrases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  folder_id UUID REFERENCES public.voice_folders(id) ON DELETE CASCADE,
  phrase_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add custom charts tables
CREATE TABLE public.custom_charts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  chart_name TEXT NOT NULL,
  metrics TEXT[] NOT NULL,
  chart_type TEXT DEFAULT 'line' CHECK (chart_type IN ('line', 'area', 'bar', 'scatter')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.custom_chart_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chart_id UUID REFERENCES public.custom_charts(id) ON DELETE CASCADE,
  data_values JSONB NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.voice_folders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_phrases DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_charts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_chart_data DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_voice_folders_user_id ON public.voice_folders(user_id);
CREATE INDEX idx_voice_phrases_folder_id ON public.voice_phrases(folder_id);
CREATE INDEX idx_custom_charts_patient_id ON public.custom_charts(patient_id);
CREATE INDEX idx_custom_chart_data_chart_id ON public.custom_chart_data(chart_id);