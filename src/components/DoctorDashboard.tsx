import React, { useState, useEffect } from 'react';
import { User, ConnectionRequest } from '../types';
import { Users, LogOut, CheckCircle, XCircle, Phone, Video, Home } from 'lucide-react';
import PatientOverview from './doctor/PatientOverview';
import ConnectionRequests from './doctor/ConnectionRequests';
import VirtualConsultationsDoctor from './doctor/VirtualConsultationsDoctor';
import { connectionService } from '../services/connectionService';
import HomeTab from './HomeTab';

interface DoctorDashboardProps {
  user: User;
  onLogout: () => void;
}

const DoctorDashboard: React.FC<DoctorDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [pendingRequests, setPendingRequests] = useState<ConnectionRequest[]>([]);

  useEffect(() => {
    // Load pending connection requests
    const loadRequests = async () => {
      try {
        const requests = await connectionService.getConnectionRequests(user.id);
        setPendingRequests(requests);
      } catch (error) {
        console.error('Error loading requests:', error);
      }
    };
    loadRequests();
  }, [user.id]);

  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'requests', label: 'Connection Requests', icon: Users, count: pendingRequests.length },
    { id: 'patients', label: 'Patient Overview', icon: Users },
    { id: 'consultations', label: 'Virtual Consultations', icon: Video }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeTab />;
      case 'requests':
        return <ConnectionRequests user={user} />;
      case 'patients':
        return <PatientOverview user={user} />;
      case 'consultations':
        return <VirtualConsultationsDoctor user={user} />;
      default:
        return <ConnectionRequests user={user} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-[#B87333]/20 to-[#FF9F43]/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-[#FFD60A]/10 to-[#B87333]/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-b-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-1 ring-[#FFEA70]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-[#FF1493] via-[#FF69B4] to-[#FFD700] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,20,147,0.8)]">
                Dr. {user.name}
              </h1>
              <p className="text-[#00FFFF] text-lg font-semibold">{user.specialization} • Medical Interface</p>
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
            <nav className="px-6 py-2">
              <div className="grid grid-cols-4 gap-2">
                {tabs.map((tab, index) => {
                  const Icon = tab.icon;
                  const gradients = [
                    'text-[#FFD60A]', // Gold for Home
                    'text-[#FF1493]', // Hot Pink
                    'text-[#00FFFF]', // Cyan
                    'text-[#32CD32]', // Lime Green
                    'text-[#FFD700]'  // Gold
                  ];
                  const hoverGradients = [
                    'hover:text-[#FFD60A]', // Gold
                    'hover:text-[#00FFFF]', // Cyan
                    'hover:text-[#FF1493]', // Hot Pink
                    'hover:text-[#FFD700]', // Gold
                    'hover:text-[#32CD32]'  // Lime Green
                  ];
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex flex-col items-center py-5 px-4 border-b-[3px] font-bold text-sm transition-all duration-300 rounded-t-2xl ${
                        activeTab === tab.id
                          ? `border-[#FFD60A] ${gradients[index]} bg-gradient-to-b from-[#FFD60A]/20 to-transparent shadow-[0_0_25px_rgba(255,214,10,0.6)] drop-shadow-[0_0_8px_rgba(255,20,147,0.8)] transform scale-105`
                          : `border-transparent ${gradients[index]} ${hoverGradients[index]} hover:border-[#FFD60A]/50 hover:bg-gradient-to-b hover:from-[#FFD60A]/10 hover:to-transparent hover:drop-shadow-[0_0_6px_rgba(255,105,180,0.6)] hover:transform hover:scale-102`
                      }`}
                    >
                      <Icon className="h-6 w-6 mb-2" />
                      <span className="text-center leading-tight">{tab.label}</span>
                      {tab.count !== undefined && tab.count > 0 && (
                        <span className="mt-1 bg-gradient-to-r from-[#E63946] to-[#FF4D4D] text-white text-xs px-2 py-1 rounded-full border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] animate-pulse">
                          {tab.count}
                        </span>
                      )}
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

export default DoctorDashboard;