import { supabase } from '../lib/supabase';

export interface MedicineReportFolder {
  id: string;
  user_id: string;
  folder_name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicineReport {
  id: string;
  folder_id: string;
  user_id: string;
  report_name: string;
  doctor_name?: string;
  hospital_name?: string;
  report_date?: string;
  report_type?: string;
  diagnosis?: string;
  prescribed_medicines?: string;
  dosage_instructions?: string;
  notes?: string;
  image_data?: string;
  image_name?: string;
  image_type?: string;
  created_at: string;
  updated_at: string;
}

export const medicineReportsService = {
  // Folder operations
  async getFolders(userId: string): Promise<MedicineReportFolder[]> {
    const { data, error } = await supabase
      .from('medicine_report_folders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createFolder(userId: string, folderName: string, description?: string): Promise<MedicineReportFolder> {
    const { data, error } = await supabase
      .from('medicine_report_folders')
      .insert({
        user_id: userId,
        folder_name: folderName,
        description,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateFolder(folderId: string, folderName: string, description?: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_report_folders')
      .update({
        folder_name: folderName,
        description,
        updated_at: new Date().toISOString()
      })
      .eq('id', folderId);

    if (error) throw error;
  },

  async deleteFolder(folderId: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_report_folders')
      .delete()
      .eq('id', folderId);

    if (error) throw error;
  },

  // Report operations
  async getReports(folderId: string): Promise<MedicineReport[]> {
    const { data, error } = await supabase
      .from('medicine_reports')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createReport(reportData: Omit<MedicineReport, 'id' | 'created_at' | 'updated_at'>): Promise<MedicineReport> {
    const { data, error } = await supabase
      .from('medicine_reports')
      .insert({
        ...reportData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateReport(reportId: string, reportData: Partial<MedicineReport>): Promise<void> {
    const { error } = await supabase
      .from('medicine_reports')
      .update({
        ...reportData,
        updated_at: new Date().toISOString()
      })
      .eq('id', reportId);

    if (error) throw error;
  },

  async deleteReport(reportId: string): Promise<void> {
    const { error } = await supabase
      .from('medicine_reports')
      .delete()
      .eq('id', reportId);

    if (error) throw error;
  },

  // Image handling
  convertImageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};