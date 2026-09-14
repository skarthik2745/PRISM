import { supabase } from '../lib/supabase';

export interface VoiceFolder {
  id: string;
  user_id: string;
  folder_name: string;
  created_at: string;
}

export interface VoicePhrase {
  id: string;
  folder_id: string;
  phrase_text: string;
  created_at: string;
}

export const voiceService = {
  async createFolder(userId: string, folderName: string): Promise<VoiceFolder> {
    const { data, error } = await supabase
      .from('voice_folders')
      .insert({
        user_id: userId,
        folder_name: folderName
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getFolders(userId: string): Promise<VoiceFolder[]> {
    const { data, error } = await supabase
      .from('voice_folders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async updateFolder(folderId: string, folderName: string): Promise<void> {
    const { error } = await supabase
      .from('voice_folders')
      .update({ folder_name: folderName })
      .eq('id', folderId);

    if (error) throw error;
  },

  async deleteFolder(folderId: string): Promise<void> {
    const { error } = await supabase
      .from('voice_folders')
      .delete()
      .eq('id', folderId);

    if (error) throw error;
  },

  async addPhrase(folderId: string, phraseText: string): Promise<VoicePhrase> {
    const { data, error } = await supabase
      .from('voice_phrases')
      .insert({
        folder_id: folderId,
        phrase_text: phraseText
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getPhrases(folderId: string): Promise<VoicePhrase[]> {
    const { data, error } = await supabase
      .from('voice_phrases')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async updatePhrase(phraseId: string, phraseText: string): Promise<void> {
    const { error } = await supabase
      .from('voice_phrases')
      .update({ phrase_text: phraseText })
      .eq('id', phraseId);

    if (error) throw error;
  },

  async deletePhrase(phraseId: string): Promise<void> {
    const { error } = await supabase
      .from('voice_phrases')
      .delete()
      .eq('id', phraseId);

    if (error) throw error;
  }
};