import { supabase } from '../lib/supabase';

export interface EmergencyContact {
  id: string;
  patient_id: string;
  contact_name: string;
  phone_number: string;
  relationship: string;
  created_at: string;
}

export const emergencyService = {
  async addContact(patientId: string, contactName: string, phoneNumber: string, relationship: string): Promise<EmergencyContact> {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .insert({
        patient_id: patientId,
        contact_name: contactName,
        phone_number: phoneNumber,
        relationship: relationship
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getContacts(patientId: string): Promise<EmergencyContact[]> {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async updateContact(contactId: string, contactName: string, phoneNumber: string, relationship: string): Promise<void> {
    const { error } = await supabase
      .from('emergency_contacts')
      .update({
        contact_name: contactName,
        phone_number: phoneNumber,
        relationship: relationship
      })
      .eq('id', contactId);

    if (error) throw error;
  },

  async deleteContact(contactId: string): Promise<void> {
    const { error } = await supabase
      .from('emergency_contacts')
      .delete()
      .eq('id', contactId);

    if (error) throw error;
  }
};