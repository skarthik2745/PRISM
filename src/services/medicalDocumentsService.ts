import { supabase } from '../lib/supabase';

export interface MedicalDocumentFolder {
  id: string;
  user_id: string;
  folder_name: string;
  created_at: string;
}

export interface MedicalDocument {
  id: string;
  user_id: string;
  folder_id?: string;
  title: string;
  caption: string;
  document_type: 'prescription' | 'lab' | 'xray' | 'other';
  tags: string[];
  file_data: string;
  file_name: string;
  file_size: number;
  file_type?: string;
  shared_with_doctor: boolean;
  upload_date: string;
  updated_at: string;
}

export const medicalDocumentsService = {
  // Folder operations
  async getFolders(userId: string): Promise<MedicalDocumentFolder[]> {
    const { data, error } = await supabase
      .from('medical_document_folders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createFolder(userId: string, folderName: string): Promise<MedicalDocumentFolder> {
    const { data, error } = await supabase
      .from('medical_document_folders')
      .insert({
        user_id: userId,
        folder_name: folderName
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteFolder(folderId: string): Promise<void> {
    const { error } = await supabase
      .from('medical_document_folders')
      .delete()
      .eq('id', folderId);

    if (error) throw error;
  },

  // Document operations
  async getDocuments(userId: string, folderId?: string): Promise<MedicalDocument[]> {
    let query = supabase
      .from('medical_documents')
      .select('*')
      .eq('user_id', userId);

    if (folderId) {
      query = query.eq('folder_id', folderId);
    }

    const { data, error } = await query.order('upload_date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createDocument(documentData: Omit<MedicalDocument, 'id' | 'upload_date' | 'updated_at'>): Promise<MedicalDocument> {
    const { data, error } = await supabase
      .from('medical_documents')
      .insert({
        ...documentData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateDocument(documentId: string, updates: Partial<MedicalDocument>): Promise<void> {
    const { error } = await supabase
      .from('medical_documents')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', documentId);

    if (error) throw error;
  },

  async deleteDocument(documentId: string): Promise<void> {
    const { error } = await supabase
      .from('medical_documents')
      .delete()
      .eq('id', documentId);

    if (error) throw error;
  },

  // Utility functions
  convertFileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};