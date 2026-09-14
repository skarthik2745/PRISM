import { supabase } from '../lib/supabase';

export interface HealthCard {
  id: string;
  user_id: string;
  full_name: string;
  date_of_birth?: string;
  gender?: string;
  blood_type?: string;
  height?: number;
  weight?: number;
  phone_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contacts?: Array<{name: string; phone: string; relationship?: string}>;
  allergies?: string[];
  chronic_conditions?: string[];
  current_medications?: string[];
  medical_notes?: string;
  primary_diagnosis?: string;
  risk_level?: string;
  primary_doctor_name?: string;
  primary_doctor_phone?: string;
  primary_doctor_specialty?: string;
  primary_doctor_hospital?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  insurance_group_number?: string;
  qr_code_data?: string;
  created_at?: string;
  updated_at?: string;
}

export interface HealthCardUpdate {
  id: string;
  health_card_id: string;
  updated_by: string;
  update_type: string;
  update_details: string;
  visit_date?: string;
  created_at?: string;
}

export const healthCardService = {
  async getHealthCard(userId: string): Promise<HealthCard | null> {
    const { data, error } = await supabase
      .from('health_cards')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    return data;
  },

  async createHealthCard(healthCard: Omit<HealthCard, 'id' | 'created_at' | 'updated_at'>): Promise<HealthCard> {
    const { data, error } = await supabase
      .from('health_cards')
      .insert([healthCard])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateHealthCard(id: string, updates: Partial<HealthCard>): Promise<HealthCard> {
    const { data, error } = await supabase
      .from('health_cards')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getHealthCardUpdates(healthCardId: string): Promise<HealthCardUpdate[]> {
    const { data, error } = await supabase
      .from('health_card_updates')
      .select('*')
      .eq('health_card_id', healthCardId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addHealthCardUpdate(update: Omit<HealthCardUpdate, 'id' | 'created_at'>): Promise<HealthCardUpdate> {
    const { data, error } = await supabase
      .from('health_card_updates')
      .insert([update])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  generateQRCodeData(healthCard: HealthCard): string {
    const qrData = {
      name: healthCard.full_name,
      dob: healthCard.date_of_birth,
      blood: healthCard.blood_type,
      allergies: healthCard.allergies,
      conditions: healthCard.chronic_conditions,
      medications: healthCard.current_medications,
      emergency: {
        name: healthCard.emergency_contact_name,
        phone: healthCard.emergency_contact_phone
      },
      doctor: {
        name: healthCard.primary_doctor_name,
        phone: healthCard.primary_doctor_phone,
        specialty: healthCard.primary_doctor_specialty,
        hospital: healthCard.primary_doctor_hospital
      },
      insurance: {
        provider: healthCard.insurance_provider,
        policy: healthCard.insurance_policy_number
      }
    };
    return JSON.stringify(qrData);
  }
};