-- Medical documents folders and documents tables
CREATE TABLE public.medical_document_folders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  folder_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.medical_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES public.medical_document_folders(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  document_type TEXT DEFAULT 'other' CHECK (document_type IN ('prescription', 'lab', 'xray', 'other')),
  tags TEXT[],
  file_data TEXT NOT NULL, -- Base64 encoded file
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT,
  shared_with_doctor BOOLEAN DEFAULT false,
  upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disable RLS
ALTER TABLE public.medical_document_folders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_documents DISABLE ROW LEVEL SECURITY;

-- Add indexes
CREATE INDEX idx_medical_document_folders_user_id ON public.medical_document_folders(user_id);
CREATE INDEX idx_medical_documents_user_id ON public.medical_documents(user_id);
CREATE INDEX idx_medical_documents_folder_id ON public.medical_documents(folder_id);
CREATE INDEX idx_medical_documents_type ON public.medical_documents(document_type);
CREATE INDEX idx_medical_documents_upload_date ON public.medical_documents(upload_date DESC);