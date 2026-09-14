import React, { useState, useEffect } from "react";
import { User } from "../../types";
import {
  MessageCircle,
  FileText,
  Download,
  Users,
  Pill,
  Upload,
} from "lucide-react";
import SmartPrescription from "./SmartPrescription";
import { messageService } from "../../services/messageService";
import { connectionService } from "../../services/connectionService";

interface VirtualConsultationsDoctorProps {
  user: User;
}

interface AppointmentRequest {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  type: "video" | "chat";
  reason: string;
  status: "pending" | "approved" | "rejected";
  paymentStatus: "pending" | "paid" | "verified";
  fee: number;
}

interface Patient {
  id: string;
  name: string;
  lastMessage: string;
  unreadCount: number;
  appointmentId: string;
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

interface ConsultationNote {
  id: string;
  appointmentId: string;
  patientName: string;
  date: string;
  notes: string;
  diagnosis: string;
  prescription: string;
}

const VirtualConsultationsDoctor: React.FC<VirtualConsultationsDoctorProps> = ({
  user,
}) => {
  const [activeSection, setActiveSection] = useState<
    "messages" | "prescriptions"
  >("messages");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [messagesSubscription, setMessagesSubscription] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await connectionService.getConnectedPatients(user.id);
        const mapped = (data || []).map((p: any) => ({
          id: p.id,
          name: p.full_name || p.name || "Patient",
          lastMessage: "",
          unreadCount: 0,
          appointmentId: "",
        }));
        setPatients(mapped);
      } catch (err) {
        console.error("Failed to load connected patients:", err);
      }
    };
    load();
    // cleanup
    return () => {
      if (messagesSubscription) messagesSubscription.unsubscribe();
    };
  }, [messagesSubscription, user.id]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedPatient) return;
    try {
      await messageService.sendMessage({
        patientId: selectedPatient.id,
        doctorId: user.id,
        senderId: user.id,
        content: newMessage,
        type: "text",
      });
      setNewMessage("");
    } catch (err: any) {
      console.error("Error sending message (doctor):", err);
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
        alert("Error sending message: " + (err?.message || "Unknown error"));
      }
    }
  };

  const uploadFileForPatient = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPatient) return;
    setIsUploading(true);
    try {
      const path = `messages/${selectedPatient.id}_${user.id}_${Date.now()}_${
        file.name
      }`;
      const publicUrl = await messageService.uploadFile(
        "attachments",
        path,
        file
      );
      await messageService.sendMessage({
        patientId: selectedPatient.id,
        doctorId: user.id,
        senderId: user.id,
        type: "file",
        fileName: file.name,
        fileUrl: publicUrl,
      });
    } catch (err) {
      console.error("Error uploading file (doctor):", err);
    } finally {
      setIsUploading(false);
    }
  };

  const openPatientChat = async (patient: Patient) => {
    setSelectedPatient(patient);
    if (messagesSubscription) messagesSubscription.unsubscribe();
    const msgs = await messageService.getMessages(patient.id, user.id);
    setMessages(msgs as Message[]);
    const sub = messageService.subscribeToMessages(
      patient.id,
      user.id,
      (m: any) => {
        setMessages((prev) => [
          ...prev,
          {
            id: m.id,
            senderId: m.sender_id,
            senderName: m.sender_id === user.id ? user.name : patient.name,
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

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#E6E6FA] mb-3 drop-shadow-[0_0_15px_rgba(230,230,250,0.8)]">
          🩺 Virtual Consultations
        </h2>
        <p className="text-[#DDA0DD] text-lg font-semibold">
          Manage patient consultations, video calls, and medical records
        </p>
      </div>

      {/* Section Navigation */}
      <div className="bg-gradient-to-r from-[#0B0D10]/90 via-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-2xl border-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 mb-8">
        <div className="border-b-[3px] border-[#FFD60A]/50">
          <nav className="flex space-x-2 px-6">
            {[
              { id: "messages", label: "Messages", icon: MessageCircle },
              {
                id: "prescriptions",
                label: "Smart E-Prescription",
                icon: Pill,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSection(tab.id as any)}
                  className={`flex items-center py-6 px-6 border-b-[3px] font-bold text-sm transition-all duration-300 rounded-t-xl ${
                    activeSection === tab.id
                      ? "border-[#FFD60A] text-[#00FF00] bg-gradient-to-b from-[#FFD60A]/20 to-transparent shadow-[0_0_25px_rgba(255,214,10,0.6)] drop-shadow-[0_0_8px_rgba(0,255,0,0.8)]"
                      : "border-transparent text-[#FF4500] hover:text-[#00BFFF] hover:border-[#FFD60A]/50 hover:bg-gradient-to-b hover:from-[#FFD60A]/10 hover:to-transparent hover:drop-shadow-[0_0_6px_rgba(0,191,255,0.6)]"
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

      {activeSection === "messages" && (
        <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Messages List */}
            <div className="lg:col-span-1">
              <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
                <h3 className="text-xl font-bold text-[#FF6B6B] mb-4">
                  Messages
                </h3>
                <div className="space-y-3">
                  {patients.map((patient) => (
                    <div
                      key={patient.id}
                      onClick={() => openPatientChat(patient)}
                      className={`p-4 rounded-xl border-[2px] cursor-pointer transition-all duration-300 ${
                        selectedPatient?.id === patient.id
                          ? "border-[#FFD60A] bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20"
                          : "border-[#FFD60A]/30 hover:border-[#FFD60A]/60 bg-[#0B0D10]/30"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-[#87CEEB]">
                          {patient.name}
                        </h4>
                        {patient.unreadCount > 0 && (
                          <span className="bg-[#FF4D4D] text-white text-xs px-2 py-1 rounded-full font-bold">
                            {patient.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[#FFEA70] text-sm truncate">
                        {patient.lastMessage}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat Panel */}
            <div className="lg:col-span-2">
              {selectedPatient ? (
                <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 h-[600px] flex flex-col">
                  <div className="p-6 border-b-[3px] border-[#FFD60A]/50">
                    <h3 className="text-xl font-bold text-[#FF6B6B]">
                      Chat with {selectedPatient.name}
                    </h3>
                  </div>

                  <div className="flex-1 p-6 overflow-y-auto space-y-4">
                    {messages.map((message) => (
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
                              ? "bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 text-[#FFD60A]"
                              : "bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 text-[#9FE3B2]"
                          }`}
                        >
                          {message.type === "file" ? (
                            <div className="flex items-center">
                              <FileText className="h-4 w-4 mr-2" />
                              {message.fileUrl ? (
                                <a
                                  className="font-semibold underline"
                                  href={message.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {message.fileName}
                                </a>
                              ) : (
                                <span className="font-semibold">
                                  {message.fileName}
                                </span>
                              )}
                              <Download className="h-4 w-4 ml-2 cursor-pointer" />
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

                  <div className="p-6 border-t-[3px] border-[#FFD60A]/50">
                    <div className="flex space-x-4">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold"
                      />
                      <label className="bg-gradient-to-r from-[#B87333] to-[#FFD60A] text-[#0B0D10] px-4 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] cursor-pointer flex items-center">
                        <Upload className="h-5 w-5" />
                        <input
                          type="file"
                          className="hidden"
                          onChange={uploadFileForPatient}
                          accept=".pdf,.jpg,.jpeg,.png"
                        />
                      </label>
                      <button
                        onClick={sendMessage}
                        disabled={isUploading}
                        className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] disabled:opacity-60 text-[#0B0D10] px-6 py-3 rounded-xl font-bold border-[3px] border-[#FFD60A]"
                      >
                        {isUploading ? "Uploading..." : "Send"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 h-[600px] flex items-center justify-center">
                  <div className="text-center">
                    <MessageCircle className="h-16 w-16 mx-auto mb-4 text-[#FFD60A]" />
                    <h3 className="text-xl font-bold text-[#FFD60A] mb-2">
                      Select a Patient
                    </h3>
                    <p className="text-[#FFEA70]">
                      Choose a patient to view chat history and documents
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Smart E-Prescription */}
      {activeSection === "prescriptions" && (
        <SmartPrescription user={user} selectedPatient={selectedPatient} />
      )}
    </div>
  );
};

export default VirtualConsultationsDoctor;
