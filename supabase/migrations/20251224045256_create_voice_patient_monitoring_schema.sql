/*
  # Voice-First Remote Patient Monitoring System Schema

  1. New Tables
    - `users`
      - `id` (uuid, primary key)
      - `role` (text) - 'patient' or 'doctor'
      - `full_name` (text)
      - `voice_login_name` (text, unique) - unique voice identifier
      - `age` (integer)
      - `gender` (text)
      - `hospital_contact` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `doctor_patient_relationships`
      - `id` (uuid, primary key)
      - `doctor_id` (uuid, foreign key)
      - `patient_id` (uuid, foreign key)
      - `created_at` (timestamptz)
    
    - `emergency_contacts`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, foreign key)
      - `contact_name` (text)
      - `phone_number` (text)
      - `relationship` (text)
      - `created_at` (timestamptz)
    
    - `medicine_schedules`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, foreign key)
      - `medicine_name` (text)
      - `dosage` (text)
      - `scheduled_time` (time)
      - `frequency` (text) - 'daily', 'weekly', etc.
      - `instructions` (text)
      - `active` (boolean)
      - `created_at` (timestamptz)
    
    - `voice_messages`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, foreign key)
      - `doctor_id` (uuid, foreign key)
      - `audio_url` (text) - URL to stored audio file
      - `transcription` (text)
      - `message_date` (date)
      - `listened` (boolean)
      - `created_at` (timestamptz)
    
    - `sos_alerts`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, foreign key)
      - `alert_type` (text) - 'single' or 'double'
      - `latitude` (decimal)
      - `longitude` (decimal)
      - `status` (text) - 'active', 'cancelled', 'resolved'
      - `created_at` (timestamptz)
      - `cancelled_at` (timestamptz)
      - `resolved_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Patients can read/update their own data
    - Doctors can read their assigned patients' data
    - Emergency contacts are readable by patient and their doctors
    - Medicine schedules are manageable by doctors and readable by patients
    - Voice messages are shared between patient and their doctor
    - SOS alerts are readable by patient and their doctors
*/

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('patient', 'doctor')),
  full_name text NOT NULL,
  voice_login_name text UNIQUE NOT NULL,
  age integer,
  gender text,
  hospital_contact text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Doctor-Patient Relationships
CREATE TABLE IF NOT EXISTS doctor_patient_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(doctor_id, patient_id)
);

ALTER TABLE doctor_patient_relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Doctors can view their patient relationships"
  ON doctor_patient_relationships FOR SELECT
  TO authenticated
  USING (auth.uid() = doctor_id);

CREATE POLICY "Patients can view their doctor relationships"
  ON doctor_patient_relationships FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can create patient relationships"
  ON doctor_patient_relationships FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = doctor_id);

-- Emergency Contacts
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_name text NOT NULL,
  phone_number text NOT NULL,
  relationship text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own emergency contacts"
  ON emergency_contacts FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id OR
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = emergency_contacts.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Patients can manage own emergency contacts"
  ON emergency_contacts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update own emergency contacts"
  ON emergency_contacts FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can delete own emergency contacts"
  ON emergency_contacts FOR DELETE
  TO authenticated
  USING (auth.uid() = patient_id);

-- Medicine Schedules
CREATE TABLE IF NOT EXISTS medicine_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  medicine_name text NOT NULL,
  dosage text NOT NULL,
  scheduled_time time NOT NULL,
  frequency text NOT NULL DEFAULT 'daily',
  instructions text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE medicine_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own medicine schedules"
  ON medicine_schedules FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id OR
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = medicine_schedules.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can manage patient medicine schedules"
  ON medicine_schedules FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = medicine_schedules.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can update patient medicine schedules"
  ON medicine_schedules FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = medicine_schedules.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = medicine_schedules.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can delete patient medicine schedules"
  ON medicine_schedules FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = medicine_schedules.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

-- Voice Messages
CREATE TABLE IF NOT EXISTS voice_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  audio_url text,
  transcription text,
  message_date date DEFAULT CURRENT_DATE,
  listened boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE voice_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own voice messages"
  ON voice_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can view their patients' voice messages"
  ON voice_messages FOR SELECT
  TO authenticated
  USING (auth.uid() = doctor_id);

CREATE POLICY "Patients can create voice messages"
  ON voice_messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Doctors can update voice message status"
  ON voice_messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = doctor_id)
  WITH CHECK (auth.uid() = doctor_id);

-- SOS Alerts
CREATE TABLE IF NOT EXISTS sos_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('single', 'double')),
  latitude decimal,
  longitude decimal,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'resolved')),
  created_at timestamptz DEFAULT now(),
  cancelled_at timestamptz,
  resolved_at timestamptz
);

ALTER TABLE sos_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own SOS alerts"
  ON sos_alerts FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id OR
    EXISTS (
      SELECT 1 FROM doctor_patient_relationships
      WHERE doctor_patient_relationships.patient_id = sos_alerts.patient_id
      AND doctor_patient_relationships.doctor_id = auth.uid()
    )
  );

CREATE POLICY "Patients can create SOS alerts"
  ON sos_alerts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update own SOS alerts"
  ON sos_alerts FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_voice_login_name ON users(voice_login_name);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_doctor_id ON doctor_patient_relationships(doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_patient_patient_id ON doctor_patient_relationships(patient_id);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_patient_id ON emergency_contacts(patient_id);
CREATE INDEX IF NOT EXISTS idx_medicine_schedules_patient_id ON medicine_schedules(patient_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_patient_id ON voice_messages(patient_id);
CREATE INDEX IF NOT EXISTS idx_voice_messages_doctor_id ON voice_messages(doctor_id);
CREATE INDEX IF NOT EXISTS idx_sos_alerts_patient_id ON sos_alerts(patient_id);
CREATE INDEX IF NOT EXISTS idx_sos_alerts_status ON sos_alerts(status);
