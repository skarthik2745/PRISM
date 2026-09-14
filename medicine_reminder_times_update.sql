-- Add reminder times fields to medicine_details table
ALTER TABLE public.medicine_details 
ADD COLUMN reminder_times TEXT[], -- Array of reminder times like ['08:00', '14:00', '20:00']
ADD COLUMN times_per_day INTEGER DEFAULT 1;