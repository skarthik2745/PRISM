import { supabase } from '../lib/supabase';
import { HealthData } from '../types';

export interface HealthDataRecord {
  id?: string;
  patient_id: string;
  systolic_bp: number;
  diastolic_bp: number;
  blood_sugar: number;
  oxygen_level: number;
  heart_rate: number;
  temperature: number;
  weight: number;
  recorded_at?: string;
  notes?: string;
}

export const healthDataService = {
  // Get all health data for a patient
  async getHealthData(patientId: string): Promise<HealthData[]> {
    const { data, error } = await supabase
      .from('health_data')
      .select('*')
      .eq('patient_id', patientId)
      .order('recorded_at', { ascending: false });

    if (error) throw error;

    return data.map(record => ({
      id: record.id,
      date: record.recorded_at,
      bloodPressure: {
        systolic: record.systolic_bp,
        diastolic: record.diastolic_bp
      },
      bloodSugar: record.blood_sugar,
      oxygenLevel: record.oxygen_level,
      heartRate: record.heart_rate,
      temperature: record.temperature,
      weight: record.weight,
      notes: record.notes
    }));
  },

  // Add new health data
  async addHealthData(patientId: string, data: Omit<HealthData, 'id' | 'date'>): Promise<void> {
    const { error } = await supabase
      .from('health_data')
      .insert({
        patient_id: patientId,
        systolic_bp: data.bloodPressure.systolic,
        diastolic_bp: data.bloodPressure.diastolic,
        blood_sugar: data.bloodSugar,
        oxygen_level: data.oxygenLevel,
        heart_rate: data.heartRate,
        temperature: data.temperature,
        weight: data.weight,
        notes: data.notes
      });

    if (error) throw error;
  },

  // Update health data
  async updateHealthData(id: string, data: Partial<HealthData>): Promise<void> {
    const updateData: any = {};
    
    if (data.bloodPressure) {
      updateData.systolic_bp = data.bloodPressure.systolic;
      updateData.diastolic_bp = data.bloodPressure.diastolic;
    }
    if (data.bloodSugar !== undefined) updateData.blood_sugar = data.bloodSugar;
    if (data.oxygenLevel !== undefined) updateData.oxygen_level = data.oxygenLevel;
    if (data.heartRate !== undefined) updateData.heart_rate = data.heartRate;
    if (data.temperature !== undefined) updateData.temperature = data.temperature;
    if (data.weight !== undefined) updateData.weight = data.weight;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const { error } = await supabase
      .from('health_data')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  },

  // Delete health data
  async deleteHealthData(id: string): Promise<void> {
    const { error } = await supabase
      .from('health_data')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};