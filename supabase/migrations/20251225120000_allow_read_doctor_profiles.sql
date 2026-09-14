-- Allow authenticated users to read public doctor profiles
-- This enables patients to fetch basic doctor details (full_name, specialization, email, fee, hospital_contact)

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read doctor profiles"
  ON users FOR SELECT
  TO authenticated
  USING (role = 'doctor');
