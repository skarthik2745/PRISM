import React, { useState, useEffect } from "react";
import { User } from "../../types";
import {
  MessageCircle,
  Upload,
  Calendar,
  FileText,
  CreditCard,
  CheckCircle,
  XCircle,
  AlertCircle,
  Pill,
  Stethoscope,
  Mail,
  Building2,
} from "lucide-react";
import PrescriptionViewer from "./PrescriptionViewer";
import { supabase } from "../../lib/supabase";
import { connectionService } from "../../services/connectionService";
import { messageService } from "../../services/messageService";

interface VirtualConsultationProps {
  user: User;
}

interface ConnectedDoctor {
  id: string;
  full_name: string;
  specialization: string;
  email: string;
  fee?: number;
  hospital_contact?: string;
}

interface Appointment {
  id: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  type: "video" | "chat";
  reason: string;
  status: "pending" | "approved" | "rejected";
  paymentStatus: "pending" | "paid" | "verified";
  fee: number;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  type: "text" | "file";
  fileName?: string;
  fileUrl?: string;
}

const VirtualConsultation: React.FC<VirtualConsultationProps> = ({ user }) => {
  const [activeSection, setActiveSection] = useState<
    "doctors" | "chat" | "prescriptions"
  >("doctors");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [selectedChatDoctor, setSelectedChatDoctor] =
    useState<ConnectedDoctor | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [messagesSubscription, setMessagesSubscription] = useState<any>(null);
  const [connectedDoctors, setConnectedDoctors] = useState<ConnectedDoctor[]>(
    []
  );
  const [connectedDoctorsLoading, setConnectedDoctorsLoading] = useState(false);
  const doctorEmailRef = React.useRef<HTMLInputElement | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] =
    useState<ConnectedDoctor | null>(null);
  const [bookingForm, setBookingForm] = useState({
    date: "",
    time: "",
    type: "video" as "video" | "chat",
    reason: "",
  });
  const [doctorEmail, setDoctorEmail] = useState("");
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  useEffect(() => {
    loadAppointments();
    loadConnectedDoctors();
  }, [user.id]);

  const loadConnectedDoctors = async () => {
    setConnectedDoctorsLoading(true);
    try {
      const docs = await connectionService.getConnectedDoctors(user.id);
      console.debug("Fetched connected doctors:", docs);

      const normalized = (docs || []).map((d: any) => ({
        id: d?.id || d?.doctor_id || "",
        full_name: d?.full_name || d?.fullName || "Unknown Doctor",
        specialization: d?.specialization || "",
        email: d?.email || "",
        fee: d?.fee,
        hospital_contact: d?.hospital_contact || "",
      }));

      setConnectedDoctors(normalized.filter((d) => d.id));
    } catch (error) {
      console.error("Error loading connected doctors:", error);
    } finally {
      setConnectedDoctorsLoading(false);
    }
  };

  const loadAppointments = async () => {
    try {
      const { data } = await supabase
        .from("appointments")
        .select(
          `
          *,
          doctor:doctor_id (full_name, specialization)
        `
        )
        .eq("patient_id", user?.id)
        .order("appointment_date", { ascending: false });

      if (data && data.length > 0) {
        const formattedAppointments = data.map((apt: any) => ({
          id: apt.id,
          doctorId: apt.doctor_id,
          doctorName: apt.doctor?.full_name || "Unknown Doctor",
          date: apt.appointment_date,
          time: apt.appointment_time,
          type: apt.type,
          reason: apt.reason,
          status: apt.status,
          paymentStatus: apt.payment_status,
          fee: apt.fee,
        }));
        setAppointments(formattedAppointments);
      } else {
        const saved = JSON.parse(
          localStorage.getItem(`appointments_${user.id}`) || "[]"
        );
        setAppointments(saved);
      }
    } catch (error) {
      console.error("Error loading appointments:", error);
    }
  };

  const makePayment = (appointment: Appointment) => {
    const updated = appointments.map((apt) =>
      apt.id === appointment.id
        ? { ...apt, paymentStatus: "paid" as const }
        : apt
    );
    setAppointments(updated);
    localStorage.setItem(`appointments_${user.id}`, JSON.stringify(updated));
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorForBooking) return;

    try {
      const { error } = await supabase.from("appointments").insert({
        patient_id: user.id,
        doctor_id: selectedDoctorForBooking.id,
        appointment_date: bookingForm.date,
        appointment_time: bookingForm.time,
        type: bookingForm.type,
        reason: bookingForm.reason,
        status: "pending",
        fee: selectedDoctorForBooking.fee || 500,
      });

      if (error) throw error;

      alert("Appointment booked successfully!");
      setShowBookingModal(false);
      setBookingForm({ date: "", time: "", type: "video", reason: "" });
      loadAppointments();
    } catch (error: any) {
      alert("Error booking appointment: " + error.message);
    }
  };

  const handleSendConnectionRequest = async () => {
    if (!doctorEmail.trim()) {
      alert("Please enter a doctor's email.");
      return;
    }
    setIsSendingRequest(true);
    try {
      await connectionService.sendConnectionRequest(user.id, doctorEmail);
      alert("Connection request sent successfully!");
      setDoctorEmail("");
    } catch (error: any) {
      alert(`Error sending connection request: ${error.message}`);
    } finally {
      setIsSendingRequest(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "text-[#9FE3B2] border-[#9FE3B2] bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20";
      case "pending":
        return "text-[#FFD60A] border-[#FFD60A] bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20";
      case "rejected":
        return "text-[#FF4D4D] border-[#FF4D4D] bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20";
      default:
        return "text-[#FFD60A] border-[#FFD60A]";
    }
  };

  // Chat helpers
  const sendChatMessage = async () => {
    if (!selectedChatDoctor || !newMessage.trim()) return;
    try {
      await messageService.sendMessage({
        patientId: user.id,
        doctorId: selectedChatDoctor.id,
        senderId: user.id,
        content: newMessage,
        type: "text",
      });
      setNewMessage("");
    } catch (err: any) {
      console.error("Error sending chat message:", err);
      if (err?.status === 401) {
        const shouldReload = confirm(
          "Your session may have expired. Reload and sign in again?"
        );
        if (shouldReload) window.location.href = "/login";
      } else if (err?.code === "42501") {
        alert(
          "Permission denied by database policy. Make sure your account is a participant of this conversation."
        );
      } else {
        alert(
          "Error sending chat message: " + (err?.message || "Unknown error")
        );
      }
    }
  };

  const uploadChatFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChatDoctor) return;
    setIsUploading(true);
    try {
      // try upload to 'attachments' bucket
      const path = `messages/${user.id}_${
        selectedChatDoctor.id
      }_${Date.now()}_${file.name}`;
      const publicUrl = await messageService.uploadFile(
        "attachments",
        path,
        file
      );
      await messageService.sendMessage({
        patientId: user.id,
        doctorId: selectedChatDoctor.id,
        senderId: user.id,
        type: "file",
        fileName: file.name,
        fileUrl: publicUrl,
      });
    } catch (err) {
      console.error("Error uploading file:", err);
    } finally {
      setIsUploading(false);
    }
  };

  // Cleanup subscription on unmount or doctor change
  useEffect(() => {
    return () => {
      if (messagesSubscription) messagesSubscription.unsubscribe();
    };
  }, [messagesSubscription]);

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#E6E6FA] mb-3 drop-shadow-[0_0_15px_rgba(230,230,250,0.8)]">
          🩺 Virtual Consultation
        </h2>
        <p className="text-[#DDA0DD] text-lg font-semibold">
          Consult doctors from home with video calls and messaging
        </p>
      </div>

      {/* Section Navigation */}
      <div className="bg-gradient-to-r from-[#0B0D10]/90 via-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-2xl border-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 mb-8">
        <div className="border-b-[3px] border-[#FFD60A]/50">
          <nav className="flex space-x-2 px-6">
            {(
              [
                {
                  id: "doctors",
                  label: "My doctors",
                  icon: Stethoscope,
                },
                { id: "prescriptions", label: "My Prescriptions", icon: Pill },
                { id: "chat", label: "Messages", icon: MessageCircle },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSection(tab.id)}
                  className={`flex items-center py-6 px-6 border-b-[3px] font-bold text-sm transition-all duration-300 rounded-t-xl ${
                    activeSection === tab.id
                      ? "border-[#FFD60A] text-[#FF1493] bg-gradient-to-b from-[#FFD60A]/20 to-transparent shadow-[0_0_25px_rgba(255,214,10,0.6)] drop-shadow-[0_0_8px_rgba(255,20,147,0.8)]"
                      : "border-transparent text-[#00FFFF] hover:text-[#FF69B4] hover:border-[#FFD60A]/50 hover:bg-gradient-to-b hover:from-[#FFD60A]/10 hover:to-transparent hover:drop-shadow-[0_0_6px_rgba(255,105,180,0.6)]"
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Doctors */}
      {activeSection === "doctors" && (
        <div className="space-y-6">
          {/* Connect with a New Doctor */}
          <div className="mb-8">
            <h3 className="text-xl font-bold text-[#FFD700] mb-4 flex items-center">
              <Mail className="h-5 w-5 mr-2" />
              Connect with a New Doctor
            </h3>
            <div className="bg-gradient-to-br from-[#1A1D23] to-[#0B0D10] p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.3)]">
              <p className="text-gray-400 mb-4">
                Enter the email address of the doctor you wish to connect with.
                They will receive a request to approve the connection.
              </p>
              <div className="flex gap-4">
                <input
                  ref={doctorEmailRef}
                  type="email"
                  value={doctorEmail}
                  onChange={(e) => setDoctorEmail(e.target.value)}
                  placeholder="doctor@example.com"
                  className="flex-1 bg-[#0B0D10] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-[#FFD60A] focus:outline-none"
                />
                <button
                  onClick={handleSendConnectionRequest}
                  disabled={isSendingRequest}
                  className="bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-black font-bold py-3 px-6 rounded-lg hover:from-[#FFC857] hover:to-[#FFD60A] transition-all duration-300 disabled:opacity-50"
                >
                  {isSendingRequest ? "Sending..." : "Send Request"}
                </button>
              </div>
            </div>
          </div>

          {/* Connected Doctors for Booking */}
          <div className="mb-8">
            {connectedDoctorsLoading ? (
              <div className="text-center text-gray-400">
                Loading connected doctors...
              </div>
            ) : connectedDoctors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {connectedDoctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="bg-gradient-to-br from-[#1A1D23] to-[#0B0D10] p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.3)] hover:shadow-[0_0_25px_rgba(255,214,10,0.5)] transition-all duration-300"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="font-bold text-lg text-white">
                          {doctor.full_name}
                        </h4>
                        <p className="text-[#87CEEB] text-sm">
                          {doctor.specialization}
                        </p>
                        <div className="mt-3 space-y-1.5">
                          <p className="text-gray-400 text-xs flex items-center">
                            <Mail className="h-3 w-3 mr-2 text-[#FFD60A]" />{" "}
                            {doctor.email}
                          </p>
                          {doctor.hospital_contact && (
                            <p className="text-gray-400 text-xs flex items-center">
                              <Building2 className="h-3 w-3 mr-2 text-[#FFD60A]" />{" "}
                              {doctor.hospital_contact}
                            </p>
                          )}
                          {doctor.fee && (
                            <p className="text-[#9FE3B2] text-xs font-bold flex items-center">
                              <CreditCard className="h-3 w-3 mr-2" /> Fee: ₹
                              {doctor.fee}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="bg-[#FFD60A]/20 p-2 rounded-full">
                        <Stethoscope className="h-6 w-6 text-[#FFD60A]" />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedDoctorForBooking(doctor);
                        setShowBookingModal(true);
                      }}
                      className="w-full bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-black font-bold py-2 rounded-lg hover:from-[#FFC857] hover:to-[#FFD60A] transition-all duration-300"
                    >
                      Book Appointment
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gradient-to-br from-[#1A1D23] to-[#0B0D10] p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.3)] text-center">
                <p className="text-gray-400 mb-4">
                  You don't have any connected doctors yet.
                </p>
                <button
                  onClick={() => doctorEmailRef.current?.focus()}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-black font-bold py-2 px-4 rounded-lg"
                >
                  Connect Now
                </button>
              </div>
            )}
          </div>

          {appointments.length === 0 ? (
            <div className="text-center py-12 bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
              <Calendar className="h-16 w-16 mx-auto mb-4 text-[#FFD60A]" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {appointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-gradient-to-br from-[#1A1D23] to-[#0B0D10] p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.3)] hover:shadow-[0_0_25px_rgba(255,214,10,0.5)] transition-all duration-300"
                >
                  <h4 className="font-bold text-lg text-white">
                    {appointment.doctorName}
                  </h4>
                  <p className="text-[#87CEEB] text-sm">
                    {appointment.date} at {appointment.time}
                  </p>
                  <p className="text-gray-400 mt-2">
                    Reason: {appointment.reason}
                  </p>
                  <div className="mt-4">
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] flex items-center w-fit ${getStatusColor(
                        appointment.status
                      )}`}
                    >
                      {appointment.status === "pending" && (
                        <>
                          <AlertCircle className="h-3 w-3 inline mr-1.5" />
                          Pending
                        </>
                      )}
                      {appointment.status === "approved" && (
                        <>
                          <CheckCircle className="h-3 w-3 inline mr-1.5" />
                          Approved
                        </>
                      )}
                      {appointment.status === "rejected" && (
                        <>
                          <XCircle className="h-3 w-3 inline mr-1.5" />
                          Rejected
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[#9FE3B2] font-bold mt-2">
                    Fee: ₹{appointment.fee}
                  </p>
                  <div className="flex items-center justify-end space-x-2 mt-4">
                    {appointment.paymentStatus === "pending" &&
                      appointment.status === "approved" && (
                        <button
                          onClick={() => makePayment(appointment)}
                          className="bg-gradient-to-r from-[#B87333] to-[#FFD60A] text-[#0B0D10] px-3 py-1.5 rounded-lg font-bold border-[2px] border-[#FFD60A] flex items-center text-xs hover:from-[#FFD60A] hover:to-[#B87333] transition-all"
                          title="Make Payment"
                        >
                          <CreditCard className="h-4 w-4 mr-1" />
                          Pay
                        </button>
                      )}
                    {appointment.paymentStatus === "paid" && (
                      <span className="text-[#9FE3B2] font-bold flex items-center text-xs px-3 py-1.5 bg-green-900/50 border border-green-700 rounded-lg">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Paid
                      </span>
                    )}
                    {appointment.status === "approved" && (
                      <button
                        onClick={async () => {
                          const doc = connectedDoctors.find(
                            (d) => d.id === appointment.doctorId
                          );
                          if (doc) {
                            if (messagesSubscription)
                              messagesSubscription.unsubscribe();
                            setSelectedChatDoctor(doc);
                            const msgs = await messageService.getMessages(
                              user.id,
                              doc.id
                            );
                            setChatMessages(msgs as Message[]);
                            const sub = messageService.subscribeToMessages(
                              user.id,
                              doc.id,
                              (m: any) => {
                                setChatMessages((prev) => [
                                  ...prev,
                                  {
                                    id: m.id,
                                    senderId: m.sender_id,
                                    senderName:
                                      m.sender_id === user.id
                                        ? user.name
                                        : doc.full_name,
                                    content: m.content,
                                    timestamp: m.created_at,
                                    type: m.type,
                                    fileName: m.file_name,
                                    fileUrl: m.file_url,
                                  },
                                ]);
                              }
                            );
                            setMessagesSubscription(sub);
                          }
                          setActiveSection("chat");
                        }}
                        className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] text-[#0B0D10] px-3 py-1.5 rounded-lg font-bold border-[2px] border-[#FFD60A] flex items-center text-xs hover:from-[#9FE3B2] hover:to-[#7FB685] transition-all"
                        title="Open Chat"
                      >
                        <MessageCircle className="h-4 w-4 mr-1" />
                        Chat
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedDoctorForBooking && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1A1D23] rounded-2xl p-8 max-w-md w-full border-[3px] border-[#FFD60A] shadow-[0_0_50px_rgba(255,214,10,0.5)]">
            <h3 className="text-2xl font-bold text-[#FFD60A] mb-6">
              Book Appointment
            </h3>
            <p className="text-white mb-4">
              With{" "}
              <span className="text-[#00FFFF] font-bold">
                {selectedDoctorForBooking.full_name}
              </span>
            </p>

            <form onSubmit={handleBookAppointment} className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm font-bold mb-2">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={bookingForm.date}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, date: e.target.value })
                  }
                  className="w-full bg-[#0B0D10] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-[#FFD60A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-bold mb-2">
                  Time
                </label>
                <input
                  type="time"
                  required
                  value={bookingForm.time}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, time: e.target.value })
                  }
                  className="w-full bg-[#0B0D10] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-[#FFD60A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-bold mb-2">
                  Type
                </label>
                <select
                  value={bookingForm.type}
                  onChange={(e) =>
                    setBookingForm({
                      ...bookingForm,
                      type: e.target.value as "video" | "chat",
                    })
                  }
                  className="w-full bg-[#0B0D10] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-[#FFD60A] focus:outline-none"
                >
                  <option value="video">Video Consultation</option>
                  <option value="chat">Chat Consultation</option>
                </select>
              </div>
              <div>
                <label className="block text-gray-400 text-sm font-bold mb-2">
                  Reason
                </label>
                <textarea
                  required
                  value={bookingForm.reason}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, reason: e.target.value })
                  }
                  className="w-full bg-[#0B0D10] border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-[#FFD60A] focus:outline-none h-24 resize-none"
                  placeholder="Describe your symptoms..."
                />
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="flex-1 py-3 rounded-lg border border-gray-600 text-gray-300 font-bold hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-lg bg-[#FFD60A] text-black font-bold hover:bg-[#FFC857]"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* My Prescriptions */}
      {activeSection === "prescriptions" && <PrescriptionViewer user={user} />}

      {/* Chat & File Sharing */}
      {activeSection === "chat" && (
        <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 h-[600px] flex">
          {/* Left: doctors list */}
          <div className="w-1/3 p-6 border-r-[2px] border-[#FFD60A]/30 overflow-y-auto">
            <h4 className="text-lg font-bold text-[#FFD60A] mb-4">Chats</h4>
            <div className="space-y-3">
              {connectedDoctors.length === 0 ? (
                <p className="text-gray-400">
                  No connected doctors to chat with.
                </p>
              ) : (
                connectedDoctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    onClick={async () => {
                      if (messagesSubscription)
                        messagesSubscription.unsubscribe();
                      setSelectedChatDoctor(doctor);
                      const msgs = await messageService.getMessages(
                        user.id,
                        doctor.id
                      );
                      setChatMessages(msgs as Message[]);
                      const sub = messageService.subscribeToMessages(
                        user.id,
                        doctor.id,
                        (m: any) => {
                          setChatMessages((prev) => [
                            ...prev,
                            {
                              id: m.id,
                              senderId: m.sender_id,
                              senderName:
                                m.sender_id === user.id
                                  ? user.name
                                  : doctor.full_name,
                              content: m.content,
                              timestamp: m.created_at,
                              type: m.type,
                              fileName: m.file_name,
                              fileUrl: m.file_url,
                            },
                          ]);
                        }
                      );
                      setMessagesSubscription(sub);
                    }}
                    className={`p-4 rounded-xl cursor-pointer transition-all duration-200 border-[2px] ${
                      selectedChatDoctor?.id === doctor.id
                        ? "border-[#FFD60A] bg-gradient-to-r from-[#FFD60A]/10 to-transparent"
                        : "border-[#FFD60A]/30 hover:border-[#FFD60A]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-bold text-white">
                          {doctor.full_name}
                        </h5>
                        <p className="text-sm text-gray-400">
                          {doctor.specialization}
                        </p>
                      </div>
                      <div className="text-xs text-gray-400">
                        {doctor.hospital_contact}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: chat panel */}
          <div className="flex-1 p-6 flex flex-col">
            {selectedChatDoctor ? (
              <>
                <div className="border-b-[3px] border-[#FFD60A]/50 pb-4 mb-4">
                  <h3 className="text-xl font-bold text-[#FF6B6B]">
                    Chat with {selectedChatDoctor.full_name}
                  </h3>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pb-4">
                  {chatMessages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderId === user.id
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-xs px-4 py-2 rounded-xl border-[2px] border-[#FFD60A] ${
                          message.senderId === user.id
                            ? "bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 text-[#9FE3B2]"
                            : "bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 text-[#FFD60A]"
                        }`}
                      >
                        {message.type === "file" ? (
                          <div className="flex items-center">
                            <FileText className="h-4 w-4 mr-2" />
                            <a
                              className="font-semibold underline"
                              href={message.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {message.fileName}
                            </a>
                          </div>
                        ) : (
                          <p className="font-semibold">{message.content}</p>
                        )}
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t-[3px] border-[#FFD60A]/50">
                  <div className="flex items-center gap-4">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && sendChatMessage()}
                      placeholder="Type a message..."
                      className="flex-1 px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold"
                    />
                    <label className="bg-gradient-to-r from-[#B87333] to-[#FFD60A] text-[#0B0D10] px-4 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] cursor-pointer flex items-center">
                      <Upload className="h-5 w-5" />
                      <input
                        type="file"
                        className="hidden"
                        onChange={uploadChatFile}
                        accept=".pdf,.jpg,.jpeg,.png"
                      />
                    </label>
                    <button
                      onClick={sendChatMessage}
                      disabled={isUploading}
                      className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] disabled:opacity-60 text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A]"
                    >
                      {isUploading ? "Uploading..." : "Send"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageCircle className="h-16 w-16 mx-auto mb-4 text-[#FFD60A]" />
                  <h3 className="text-xl font-bold text-[#FFD60A] mb-2">
                    Select a doctor to start chatting
                  </h3>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VirtualConsultation;
