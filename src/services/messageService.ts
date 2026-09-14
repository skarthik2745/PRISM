import { supabase } from "../lib/supabase";

export const messageService = {
  async getMessages(patientId: string, doctorId: string) {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("patient_id", patientId)
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async sendMessage({
    patientId,
    doctorId,
    senderId,
    content,
    type = "text",
    fileName,
    fileUrl,
  }: any) {
    // Ensure sender is authenticated and matches auth.uid()
    const { data: sessionData } = await supabase.auth.getSession();
    let authUser: any = sessionData?.session?.user;

    // fallback: try getUser (some environments return user via getUser)
    if (!authUser) {
      const { data: userData } = await supabase.auth.getUser();
      authUser = userData?.user ?? undefined;
    }

    console.debug(
      "messageService.sendMessage - authenticated user present:",
      !!authUser,
      authUser?.id
    );

    if (!authUser) throw { status: 401, message: "User not authenticated" };
    const realSenderId = authUser.id;

    if (senderId && senderId !== realSenderId) {
      throw {
        status: 403,
        message: "senderId must match the authenticated user",
      };
    }

    const { error } = await supabase.from("messages").insert({
      patient_id: patientId,
      doctor_id: doctorId,
      sender_id: realSenderId,
      content: content ?? null,
      type,
      file_name: fileName ?? null,
      file_url: fileUrl ?? null,
    });

    if (error) throw error;
  },

  async uploadFile(bucket: string, path: string, file: File) {
    // Note: Ensure a bucket named 'attachments' or the chosen bucket exists in Supabase Storage
    const uploadRes = await supabase.storage.from(bucket).upload(path, file);
    if (uploadRes.error) throw uploadRes.error;
    const { data: publicData } = supabase.storage
      .from(bucket)
      .getPublicUrl(uploadRes.data.path);
    return publicData?.publicUrl ?? null;
  },

  subscribeToMessages(
    patientId: string,
    doctorId: string,
    cb: (msg: any) => void
  ) {
    const channel = supabase
      .channel(`messages:patient=${patientId}:doctor=${doctorId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `patient_id=eq.${patientId},doctor_id=eq.${doctorId}`,
        },
        (payload) => {
          cb(payload.new);
        }
      )
      .subscribe();

    return {
      unsubscribe: () => channel.unsubscribe(),
    };
  },
};
