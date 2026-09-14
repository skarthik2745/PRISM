import { supabase } from '../lib/supabase';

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

export const databaseService = {
  // Users
  async getUser(id: string): Promise<DatabaseUser | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return null;
    return data;
  },

  async updateUser(id: string, updates: Partial<DatabaseUser>): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },

  async getAllDoctors(): Promise<DatabaseUser[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'doctor');

    if (error) throw error;
    return data || [];
  },

  // Emergency Contacts
  async getEmergencyContacts(patientId: string): Promise<EmergencyContact[]> {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('patient_id', patientId);

    if (error) throw error;
    return data || [];
  },

  async addEmergencyContact(contact: Omit<EmergencyContact, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('emergency_contacts')
      .insert(contact);

    if (error) throw error;
  },

  async updateEmergencyContact(id: string, updates: Partial<EmergencyContact>): Promise<void> {
    const { error } = await supabase
      .from('emergency_contacts')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async deleteEmergencyContact(id: string): Promise<void> {
    const { error } = await supabase
      .from('emergency_contacts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Medical Reports
  async getMedicalReports(patientId: string): Promise<MedicalReport[]> {
    const { data, error } = await supabase
      .from('medical_reports')
      .select('*')
      .eq('patient_id', patientId)
      .order('report_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addMedicalReport(report: Omit<MedicalReport, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('medical_reports')
      .insert(report);

    if (error) throw error;
  },

  async updateMedicalReport(id: string, updates: Partial<MedicalReport>): Promise<void> {
    const { error } = await supabase
      .from('medical_reports')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async deleteMedicalReport(id: string): Promise<void> {
    const { error } = await supabase
      .from('medical_reports')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Prescriptions
  async getPrescriptions(patientId: string): Promise<Prescription[]> {
    const { data, error } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctor:users!prescriptions_doctor_id_fkey(full_name, specialization)
      `)
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addPrescription(prescription: Omit<Prescription, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('prescriptions')
      .insert(prescription);

    if (error) throw error;
  },

  async updatePrescription(id: string, updates: Partial<Prescription>): Promise<void> {
    const { error } = await supabase
      .from('prescriptions')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Consultations
  async getConsultations(userId: string, role: 'patient' | 'doctor'): Promise<Consultation[]> {
    const column = role === 'patient' ? 'patient_id' : 'doctor_id';
    const { data, error } = await supabase
      .from('consultations')
      .select(`
        *,
        patient:users!consultations_patient_id_fkey(full_name, email),
        doctor:users!consultations_doctor_id_fkey(full_name, specialization)
      `)
      .eq(column, userId)
      .order('scheduled_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async addConsultation(consultation: Omit<Consultation, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('consultations')
      .insert(consultation);

    if (error) throw error;
  },

  async updateConsultation(id: string, updates: Partial<Consultation>): Promise<void> {
    const { error } = await supabase
      .from('consultations')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Connection Requests
  async getConnectionRequests(userId: string, role: 'patient' | 'doctor'): Promise<ConnectionRequest[]> {
    const column = role === 'patient' ? 'patient_id' : 'doctor_id';
    const { data, error } = await supabase
      .from('connection_requests')
      .select(`
        *,
        patient:users!connection_requests_patient_id_fkey(full_name, email),
        doctor:users!connection_requests_doctor_id_fkey(full_name, specialization)
      `)
      .eq(column, userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addConnectionRequest(request: Omit<ConnectionRequest, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('connection_requests')
      .insert(request);

    if (error) throw error;
  },

  async updateConnectionRequest(id: string, updates: Partial<ConnectionRequest>): Promise<void> {
    const { error } = await supabase
      .from('connection_requests')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Nutrition Data
  async getNutritionData(patientId: string): Promise<NutritionData[]> {
    const { data, error } = await supabase
      .from('nutrition_data')
      .select('*')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addNutritionData(nutrition: Omit<NutritionData, 'id' | 'recorded_at'>): Promise<void> {
    const { error } = await supabase
      .from('nutrition_data')
      .insert({ ...nutrition, recorded_at: new Date().toISOString() });

    if (error) throw error;
  },

  async updateNutritionData(id: string, updates: Partial<NutritionData>): Promise<void> {
    const { error } = await supabase
      .from('nutrition_data')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async deleteNutritionData(id: string): Promise<void> {
    const { error } = await supabase
      .from('nutrition_data')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Emergency Alerts
  async getEmergencyAlerts(patientId: string): Promise<EmergencyAlert[]> {
    const { data, error } = await supabase
      .from('emergency_alerts')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addEmergencyAlert(alert: Omit<EmergencyAlert, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('emergency_alerts')
      .insert(alert);

    if (error) throw error;
  },

  async updateEmergencyAlert(id: string, updates: Partial<EmergencyAlert>): Promise<void> {
    const { error } = await supabase
      .from('emergency_alerts')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Doctor-Patient Relationships
  async getDoctorPatients(doctorId: string): Promise<DatabaseUser[]> {
    const { data, error } = await supabase
      .from('doctor_patient_relationships')
      .select(`
        patient:users!doctor_patient_relationships_patient_id_fkey(*)
      `)
      .eq('doctor_id', doctorId)
      .eq('status', 'active');

    if (error) throw error;
    return data?.map(item => item.patient) || [];
  },

  async getPatientDoctors(patientId: string): Promise<DatabaseUser[]> {
    const { data, error } = await supabase
      .from('doctor_patient_relationships')
      .select(`
        doctor:users!doctor_patient_relationships_doctor_id_fkey(*)
      `)
      .eq('patient_id', patientId)
      .eq('status', 'active');

    if (error) throw error;
    return data?.map(item => item.doctor) || [];
  },

  // Health Metrics
  async getHealthMetrics(patientId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('health_data')
      .select('*')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false });

    if (error) {
      console.error('Error fetching health metrics:', error);
      return [];
    }
    return data || [];
  },

  // Custom Charts
  async getCustomCharts(patientId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('custom_charts')
      .select('*')
      .eq('patient_id', patientId);

    if (error) return [];
    return data || [];
  },

  async getCustomChartData(chartId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('custom_chart_data')
      .select('*')
      .eq('chart_id', chartId)
      .order('recorded_at', { ascending: false });

    if (error) return [];
    return data || [];
  },

  // Medical Documents
  async getMedicalDocuments(patientId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('medical_documents')
      .select('*')
      .eq('user_id', patientId)
      .order('upload_date', { ascending: false });

    if (error) return [];
    return data || [];
  }
};