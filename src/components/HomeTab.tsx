import React from "react";
import {
  Activity,
  FileText,
  Brain,
  Video,
  QrCode,
  Pill,
  Ambulance,
  Apple,
  Mic,
  Calendar,
} from "lucide-react";

const HomeTab: React.FC = () => {
  const features = [
    {
      title: "Real-Time Health Monitoring",
      description:
        "Track vital health parameters such as blood pressure, blood sugar, oxygen level, heart rate, temperature, and weight with continuous historical logging and visualization.",
      icon: Activity,
    },
    {
      title: "Smart Medical Reports & Documents",
      description:
        "Upload, organize, preview, and securely store medical reports, prescriptions, lab results, and clinical documents with folder-based management.",
      icon: FileText,
    },
    {
      title: "AI-Powered Health Analysis",
      description:
        "Automatically analyze health data using AI to identify normal, abnormal, high-risk, and warning conditions with structured insights and medical recommendations.",
      icon: Brain,
    },
    {
      title: "Virtual Consultation & Messaging",
      description:
        "Book online appointments, attend secure video consultations, exchange real-time messages, and share medical files directly with doctors.",
      icon: Video,
    },
    {
      title: "Smart Health Card & QR Access",
      description:
        "Access a digital health card containing patient details, medical history, and doctor-updated records, instantly viewable via QR code scan.",
      icon: QrCode,
    },
    {
      title: "Medicine Management & Alerts",
      description:
        "Log medicines with dosage, timing, images, reminders, missed-dose alerts, and emergency contact notifications for safer medication adherence.",
      icon: Pill,
    },
    {
      title: "Emergency Services & Nearby Care",
      description:
        "Store emergency contacts and instantly locate nearby hospitals, clinics, and pharmacies with contact details and GPS-based access.",
      icon: Ambulance,
    },
    {
      title: "Nutrition, Allergy & Diet Intelligence",
      description:
        "Analyze food items for nutrition value, allergy risks, illness compatibility, and receive AI-generated diet plans based on health conditions.",
      icon: Apple,
    },
    {
      title: "Accessibility & Voice Assistance",
      description:
        "Support mute and deaf users with text-to-speech, speech-to-text, predefined phrases, and custom voice folders for inclusive healthcare access.",
      icon: Mic,
    },
  ];

  const cardColors = [
    "#FFD60A", // Gold
    "#FF1493", // Deep Pink
    "#00FFFF", // Cyan
    "#32CD32", // Lime Green
    "#FF4500", // Orange Red
    "#8A2BE2", // Blue Violet
    "#FFD700", // Yellow
    "#00BFFF", // Deep Sky Blue
    "#FF69B4", // Hot Pink
    "#9370DB", // Medium Purple
  ];

  return (
    <div className="p-6 min-h-screen">
      {/* Main Title Section */}
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-[#FFD60A] via-[#FFC857] to-[#FFEA70] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,214,10,0.8)]">
          PRISM
        </h1>
        <h2 className="text-xl font-bold text-[#EAEAEA] tracking-wide">
          Platform for Remote Integrated Smart Monitoring
        </h2>
      </div>

      {/* Logo Section */}
      <div className="flex justify-center mb-12">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-[#FFD60A] to-[#FFC857] rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <img
            src="/prism.jpeg"
            alt="PRISM Logo"
            className="relative w-96 h-96 object-cover rounded-2xl border-4 border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.4)]"
          />
        </div>
      </div>

      {/* Feature Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          const color = cardColors[index % cardColors.length];
          return (
            <div
              key={index}
              className="bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl p-6 rounded-2xl border shadow-lg hover:scale-105 transition-all duration-300 group"
              style={{
                borderColor: color,
                boxShadow: `0 0 15px ${color}40`,
              }}
            >
              <div
                className="flex items-center justify-center w-12 h-12 mb-4 rounded-full border transition-colors"
                style={{
                  backgroundColor: `${color}20`,
                  borderColor: `${color}50`,
                }}
              >
                <Icon className="w-6 h-6" style={{ color: color }} />
              </div>
              <h3
                className="text-lg font-bold text-[#EAEAEA] mb-3 group-hover:text-white transition-colors"
                style={{ textShadow: `0 0 10px ${color}40` }}
              >
                {feature.title}
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HomeTab;
