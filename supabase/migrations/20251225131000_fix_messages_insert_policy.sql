-- Replace the insert policy to require sender to be authenticated and the sender to be a participant
DROP POLICY IF EXISTS "Patients and doctors can insert into conversation" ON messages;

CREATE POLICY "Participants can insert into messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND (auth.uid() = patient_id OR auth.uid() = doctor_id)
  );