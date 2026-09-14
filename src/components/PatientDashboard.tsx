import React, { useState } from 'react';
import { User } from '../types';
import { Activity, AlertTriangle, FileText, Pill, LogOut, QrCode, Apple, Video, Volume2, Calendar, Home } from 'lucide-react';
import HealthMonitoring from './patient/HealthMonitoring';
import EmergencyTab from './patient/EmergencyTab';
import MedicalReports from './patient/MedicalReports';
import MedicineReminder from './patient/MedicineReminder';
import QRCodeGenerator from './patient/QRCodeGenerator';
import NutritionAnalysis from './patient/NutritionAnalysis';
import VirtualConsultation from './patient/VirtualConsultation';
import AssistiveVoice from './patient/AssistiveVoice';
import LifeCareCalendar from './patient/LifeCareCalendar';
import HomeTab from './HomeTab';

interface PatientDashboardProps {
  user: User;
  onLogout: () => void;
}

const PatientDashboard: React.FC<PatientDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('emergency');

  const tabs = [
    { id: 'emergency', label: 'Home', icon: Home },
    { id: 'health', label: 'Health Tracker', icon: Activity },
    { id: 'qr', label: 'Health Card', icon: QrCode },
    { id: 'reports', label: 'Medical Reports', icon: FileText },
    { id: 'medicine', label: 'Medicine', icon: Pill },
    { id: 'consultation', label: 'Virtual Consultation', icon: Video }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeTab />;
      case 'health':
        return <HealthMonitoring user={user} />;
      case 'nutrition':
        return <NutritionAnalysis user={user} />;
      case 'consultation':
        return <VirtualConsultation user={user} />;
      case 'voice':
        return <AssistiveVoice user={user} />;
      case 'calendar':
        return <LifeCareCalendar user={user} />;
      case 'emergency':
        return <EmergencyTab user={user} />;
      case 'reports':
        return <MedicalReports user={user} />;
      case 'medicine':
        return <MedicineReminder user={user} />;
      case 'qr':
        return <QRCodeGenerator user={user} />;
      default:
        return <HealthMonitoring user={user} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-[#FFEA70]/10 to-[#FFD60A]/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-b-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-1 ring-[#FFEA70]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-[#FFD60A] via-[#FFC857] to-[#FFEA70] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,214,10,0.8)]">
                Welcome, {user.name}
              </h1>
              <p className="text-[#FFEA70] text-lg font-semibold">Patient Dashboard</p>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center px-6 py-3 bg-gradient-to-r from-[#E63946]/80 to-[#FF4D4D]/80 text-white rounded-xl hover:from-[#E63946] hover:to-[#FF4D4D] transition-all duration-300 border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] backdrop-blur-sm"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-[98%] mx-auto px-8 sm:px-10 lg:px-16 py-8">
        {/* Tab Navigation */}
        <div className="bg-gradient-to-r from-[#0B0D10]/90 via-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-3xl border-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 mb-8 overflow-hidden">
          <div className="border-b-[3px] border-[#FFD60A]/50">
            <nav className="px-4 py-2">
              <div className="grid grid-cols-6 gap-3">
                {tabs.map((tab, index) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const gradients = [
                    'text-[#FFD60A]', // Gold for Home
                    'text-[#FF1493]', // Hot Pink
                    'text-[#00FFFF]', // Cyan
                    'text-[#32CD32]', // Lime Green
                    'text-[#FFD700]', // Gold
                    'text-[#FF4500]', // Orange Red
                    'text-[#8A2BE2]', // Blue Violet
                    'text-[#FF69B4]', // Hot Pink
                    'text-[#00FF00]', // Lime
                    'text-[#FF6347]'  // Tomato
                  ];
                  const hoverGradients = [
                    'hover:text-[#FFD60A]', // Gold
                    'hover:text-[#00FFFF]', // Cyan
                    'hover:text-[#FF1493]', // Hot Pink
                    'hover:text-[#FFD700]', // Gold
                    'hover:text-[#32CD32]', // Lime Green
                    'hover:text-[#8A2BE2]', // Blue Violet
                    'hover:text-[#FF69B4]', // Hot Pink
                    'hover:text-[#00FF00]', // Lime
                    'hover:text-[#FF6347]', // Tomato
                    'hover:text-[#FF4500]'  // Orange Red
                  ];
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex flex-col items-center py-4 px-2 border-b-[3px] font-bold text-xs transition-all duration-300 rounded-t-2xl ${
                        isActive
                          ? `border-[#FFD60A] ${gradients[index]} bg-gradient-to-b from-[#FFD60A]/20 to-transparent shadow-[0_0_25px_rgba(255,214,10,0.6)] drop-shadow-[0_0_8px_rgba(255,20,147,0.8)] transform scale-105`
                          : `border-transparent ${gradients[index]} ${hoverGradients[index]} hover:border-[#FFD60A]/50 hover:bg-gradient-to-b hover:from-[#FFD60A]/10 hover:to-transparent hover:drop-shadow-[0_0_6px_rgba(255,105,180,0.6)] hover:transform hover:scale-102`
                      }`}
                    >
                      <Icon className="h-5 w-5 mb-1" />
                      <span className="text-center leading-tight">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-gradient-to-br from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl rounded-2xl border-[3px] border-[#FFD60A] shadow-[0_0_40px_rgba(255,214,10,0.7)] ring-2 ring-[#FFEA70]/30">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;