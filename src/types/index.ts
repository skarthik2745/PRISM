export interface User {
  id: string;
  name: string;
  phone: string;
  age?: number;
  gender?: string;
  emergencyContacts?: string[];
  doctorName?: string;
  doctorPhone?: string;
  bloodGroup?: string;
  allergies?: string[];
  specialization?: string;
}

export interface HealthData {
  id: string;
  date: string;
  bloodPressure: {
    systolic: number;
    diastolic: number;
  };
  bloodSugar: number;
  oxygenLevel: number;
  heartRate: number;
  temperature: number;
  weight: number;
  notes?: string;
}

export interface DatabaseUser {
  id: string;
  email: string;
  full_name: string;
  role: 'patient' | 'doctor';
  voice_login_name?: string;
  age?: number;
  gender?: string;
  hospital_contact?: string;
  blood_group?: string;
  allergies?: string[];
  specialization?: string;
  created_at?: string;
  updated_at?: string;
}

export interface EmergencyContact {
  id?: string;
  patient_id: string;
  contact_name: string;
  phone_number: string;
  relationship: string;
  created_at?: string;
}

export interface MedicineSchedule {
  id?: string;
  patient_id: string;
  medicine_name: string;
  dosage: string;
  scheduled_time: string;
  frequency: string;
  instructions?: string;
  is_active: boolean;
  created_at?: string;
}

export interface MedicineLog {
  id?: string;
  schedule_id: string;
  patient_id: string;
  taken_at?: string;
  status: 'pending' | 'taken' | 'missed' | 'skipped';
  notes?: string;
  created_at?: string;
}

export interface Appointment {
  id?: string;
  patient_id: string;
  doctor_id?: string;
  title: string;
  description?: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  type: 'checkup' | 'consultation' | 'follow_up' | 'emergency';
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  created_at?: string;
}

export interface MedicalReport {
  id?: string;
  patient_id: string;
  doctor_id?: string;
  report_type: string;
  title: string;
  content?: string;
  file_url?: string;
  report_date: string;
  created_at?: string;
}

export interface Prescription {
  id?: string;
  patient_id: string;
  doctor_id: string;
  prescription_data: any;
  status: 'active' | 'completed' | 'cancelled';
  created_at?: string;
}

export interface Consultation {
  id?: string;
  patient_id: string;
  doctor_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  meeting_link?: string;
  notes?: string;
  created_at?: string;
}

export interface ConnectionRequest {
  id?: string;
  patient_id: string;
  doctor_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
  created_at?: string;
}

export interface NutritionData {
  id?: string;
  patient_id: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  food_items: any;
  calories?: number;
  carbs?: number;
  protein?: number;
  fat?: number;
  fiber?: number;
  recorded_at?: string;
}

export interface EmergencyAlert {
  id?: string;
  patient_id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  location?: string;
  is_resolved: boolean;
  resolved_at?: string;
  created_at?: string;
}

export interface VoiceMessage {
  id: string;
  patient_id: string;
  doctor_id: string;
  audio_url?: string;
  transcription?: string;
  message_date: string;
  listened: boolean;
  created_at: string;
}

export interface SOSAlert {
  id: string;
  patient_id: string;
  alert_type: 'single' | 'double';
  latitude?: number;
  longitude?: number;
  status: 'active' | 'cancelled' | 'resolved';
  created_at: string;
  cancelled_at?: string;
  resolved_at?: string;
}

export interface DoctorPatientRelationship {
  id: string;
  doctor_id: string;
  patient_id: string;
  created_at: string;
}
