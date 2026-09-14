import { supabase } from "../lib/supabase";

export const connectionService = {
  async sendConnectionRequest(
    patientId: string,
    doctorEmail: string
  ): Promise<void> {
    // Find doctor by email
    const { data: doctor, error: doctorError } = await supabase
      .from("users")
      .select("id")
      .eq("email", doctorEmail)
      .eq("role", "doctor")
      .single();

    if (doctorError || !doctor) {
      throw new Error("Doctor not found with this email");
    }

    // Create connection request
    const { error } = await supabase.from("connection_requests").insert({
      patient_id: patientId,
      doctor_id: doctor.id,
      status: "pending",
    });

    if (error) throw error;
  },

  async getConnectionRequests(doctorId: string) {
    const { data, error } = await supabase
      .from("connection_requests")
      .select(
        `
        *,
        patient:users!connection_requests_patient_id_fkey(id, full_name, email, age, gender, blood_group)
      `
      )
      .eq("doctor_id", doctorId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async approveConnection(requestId: string): Promise<void> {
    // Get request details
    const { data: request, error: requestError } = await supabase
      .from("connection_requests")
      .select("patient_id, doctor_id")
      .eq("id", requestId)
      .single();

    if (requestError || !request) throw new Error("Request not found");

    // Update request status
    const { error: updateError } = await supabase
      .from("connection_requests")
      .update({ status: "accepted" })
      .eq("id", requestId);

    if (updateError) throw updateError;

    // Create doctor-patient relationship
    const { error: relationError } = await supabase
      .from("doctor_patient_relationships")
      .insert({
        doctor_id: request.doctor_id,
        patient_id: request.patient_id,
      });

    if (relationError) throw relationError;
  },

  async rejectConnection(requestId: string): Promise<void> {
    const { error } = await supabase
      .from("connection_requests")
      .update({ status: "rejected" })
      .eq("id", requestId);

    if (error) throw error;
  },

  async getConnectedDoctors(patientId: string) {
    const { data, error } = await supabase
      .from("doctor_patient_relationships")
      .select(
        `
        doctor:doctor_id (
          id,
          full_name,
          specialization,
          hospital_contact
        )
      `
      )
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map((item: any) => item.doctor);
  },

  async getActiveConnections(doctorId: string) {
    const { data, error } = await supabase
      .from("connection_requests")
      .select(
        `
        *,
        patient:users!connection_requests_patient_id_fkey(id, full_name, email, age, gender, blood_group)
      `
      )
      .eq("doctor_id", doctorId)
      .eq("status", "accepted")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getConnectedPatients(doctorId: string) {
    const { data, error } = await supabase
      .from("doctor_patient_relationships")
      .select(
        `
        patient:patient_id (
          id,
          full_name
        )
      `
      )
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map((item: any) => item.patient);
  },
};
