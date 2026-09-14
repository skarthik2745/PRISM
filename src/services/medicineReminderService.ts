import { supabase } from '../lib/supabase';

export interface MedicineEmergencyContact {
  id: string;
  user_id: string;
  contact_name: string;
  phone_number: string;
  relationship?: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface Pharmacy {
  id: string;
  user_id: string;
  pharmacy_name: string;
  address: string;
  phone_number?: string;
  email?: string;
  is_preferred: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicineDetail {
  id: string;
  user_id: string;
  medicine_name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date?: string;
  instructions?: string;
  side_effects?: string;
  pharmacy_id?: string;
  emergency_contact_id?: string;
  medicine_image?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const medicineReminderService = {
  // Emergency Contacts
  async getEmergencyContacts(userId: string): Promise<MedicineEmergencyContact[]> {
    const { data, error } = await supabase
      .from('medicine_emergency_contacts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createEmergencyContact(contactData: Omit<MedicineEmergencyContact, 'id' | 'created_at' | 'updated_at'>): Promise<MedicineEmergencyContact> {
    const { data, error } = await supabase
      .from('medicine_emergency_contacts')
      .insert({
        ...contactData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateEmergencyContact(contactId: string, updates: Partial<MedicineEmergencyContact>): Promise<void> {
    const { error } = await supabase
      .from('medicine_emergency_contacts')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', contactId);

    if (error) throw error;
  },

  async deleteEmergencyContact(contactId: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_emergency_contacts')
      .delete()
      .eq('id', contactId);

    if (error) throw error;
  },

  // Pharmacies
  async getPharmacies(userId: string): Promise<Pharmacy[]> {
    const { data, error } = await supabase
      .from('pharmacies')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createPharmacy(pharmacyData: Omit<Pharmacy, 'id' | 'created_at' | 'updated_at'>): Promise<Pharmacy> {
    const { data, error } = await supabase
      .from('pharmacies')
      .insert({
        ...pharmacyData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updatePharmacy(pharmacyId: string, updates: Partial<Pharmacy>): Promise<void> {
    const { error } = await supabase
      .from('pharmacies')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', pharmacyId);

    if (error) throw error;
  },

  async deletePharmacy(pharmacyId: string): Promise<void> {
    const { error } = await supabase
      .from('pharmacies')
      .delete()
      .eq('id', pharmacyId);

    if (error) throw error;
  },

  // Medicine Details
  async getMedicineDetails(userId: string): Promise<MedicineDetail[]> {
    const { data, error } = await supabase
      .from('medicine_details')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createMedicineDetail(medicineData: Omit<MedicineDetail, 'id' | 'created_at' | 'updated_at'>): Promise<MedicineDetail> {
    const { data, error } = await supabase
      .from('medicine_details')
      .insert({
        ...medicineData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateMedicineDetail(medicineId: string, updates: Partial<MedicineDetail>): Promise<void> {
    const { error } = await supabase
      .from('medicine_details')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', medicineId);

    if (error) throw error;
  },

  async deleteMedicineDetail(medicineId: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_details')
      .delete()
      .eq('id', medicineId);

    if (error) throw error;
  }
};