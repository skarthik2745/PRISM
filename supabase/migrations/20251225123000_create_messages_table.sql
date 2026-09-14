-- Create messages table for patient-doctor chat
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content text,
  type text NOT NULL CHECK (type IN ('text', 'file')),
  file_name text,
  file_url text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_patient_doctor_created_at_idx ON messages (patient_id, doctor_id, created_at);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Policy: allow patients and their doctors to read messages for their conversations
CREATE POLICY "Patients and doctors can read their conversation"
  ON messages FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = doctor_id);

-- Policy: allow patients and their doctors to insert messages for their conversations
CREATE POLICY "Patients and doctors can insert into conversation"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = doctor_id);
