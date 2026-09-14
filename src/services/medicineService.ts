import { supabase } from '../lib/supabase';

export interface MedicineSchedule {
  id?: string;
  patient_id: string;
  medicine_name: string;
  dosage: string;
  frequency: string;
  scheduled_time: string;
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

export const medicineService = {
  // Get medicine schedules for a patient
  async getMedicineSchedules(patientId: string): Promise<MedicineSchedule[]> {
    const { data, error } = await supabase
      .from('medicine_schedules')
      .select('*')
      .eq('patient_id', patientId)
      .eq('is_active', true)
      .order('scheduled_time');

    if (error) throw error;
    return data || [];
  },

  // Add medicine schedule
  async addMedicineSchedule(schedule: Omit<MedicineSchedule, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('medicine_schedules')
      .insert(schedule);

    if (error) throw error;
  },

  // Update medicine schedule
  async updateMedicineSchedule(id: string, updates: Partial<MedicineSchedule>): Promise<void> {
    const { error } = await supabase
      .from('medicine_schedules')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  // Delete medicine schedule
  async deleteMedicineSchedule(id: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_schedules')
      .update({ is_active: false })
      .eq('id', id);

    if (error) throw error;
  },

  // Get medicine logs
  async getMedicineLogs(patientId: string, limit = 50): Promise<MedicineLog[]> {
    const { data, error } = await supabase
      .from('medicine_logs')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  // Log medicine intake
  async logMedicineIntake(log: Omit<MedicineLog, 'id' | 'created_at'>): Promise<void> {
    const { error } = await supabase
      .from('medicine_logs')
      .insert(log);

    if (error) throw error;
  },

  // Update medicine log
  async updateMedicineLog(id: string, updates: Partial<MedicineLog>): Promise<void> {
    const { error } = await supabase
      .from('medicine_logs')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  }
};