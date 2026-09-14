import { supabase } from '../lib/supabase';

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

export const appointmentService = {
  // Get appointments for a patient
  async getPatientAppointments(patientId: string): Promise<Appointment[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('patient_id', patientId)
      .order('appointment_date', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  // Get appointments for a doctor
  async getDoctorAppointments(doctorId: string): Promise<Appointment[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        patient:users!appointments_patient_id_fkey(full_name, email)
      `)
      .eq('doctor_id', doctorId)
      .order('appointment_date', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  // Create appointment
  async createAppointment(appointment: Omit<Appointment, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .insert(appointment);

    if (error) throw error;
  },

  // Update appointment
  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Delete appointment
  async deleteAppointment(id: string): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};