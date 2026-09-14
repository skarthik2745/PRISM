-- Remove foreign key constraint from users table
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_id_fkey;

-- Modify users table to be independent
ALTER TABLE public.users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE public.users ALTER COLUMN id SET NOT NULL;