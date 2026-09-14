import React, { useState, useEffect } from 'react';
import { User, HealthData } from '../../types';
import { Activity, RefreshCw, Phone, AlertTriangle, TrendingUp } from 'lucide-react';

interface LivePatientStatusProps {
  user: User;
}

interface PatientConnection {
  doctorId: string;
  doctorPhone: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  connectedAt: string;
}

const LivePatientStatus: React.FC<LivePatientStatusProps> = ({ user }) => {
  const [connectedPatients, setConnectedPatients] = useState<PatientConnection[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadConnectedPatients();
  }, [user.phone]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (autoRefresh) {
      interval = setInterval(() => {
        setLastUpdate(new Date());
      }, 5000); // Refresh every 5 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const loadConnectedPatients = () => {
    const connections = JSON.parse(localStorage.getItem('doctorPatientConnections') || '[]');
    const doctorConnections = connections.filter((conn: PatientConnection) => 
      conn.doctorPhone === user.phone
    );
    setConnectedPatients(doctorConnections);
  };

  const getLatestHealthData = (patientId: string) => {
    const allHealthData = JSON.parse(localStorage.getItem('healthData') || '[]');
    const patientData = allHealthData.filter((data: HealthData) => data.patientId === patientId);
    
    if (patientData.length === 0) return null;
    
    return patientData.sort((a: HealthData, b: HealthData) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    )[0];
  };

  const getPatientStatus = (patientId: string) => {
    const latestData = getLatestHealthData(patientId);
    
    if (!latestData) return 'no_data';

    // Check for critical values
    if (
      latestData.bloodPressure.systolic >= 140 ||
      latestData.bloodPressure.diastolic >= 90 ||
      latestData.bloodSugar > 200 ||
      latestData.heartRate > 120 ||
      latestData.heartRate < 50 ||
      latestData.oxygenLevel < 90
    ) {
      return 'critical';
    }

    // Check for warning values
    if (
      latestData.bloodPressure.systolic >= 120 ||
      latestData.bloodPressure.diastolic >= 80 ||
      latestData.bloodSugar > 140 ||
      latestData.heartRate > 100 ||
      latestData.heartRate < 60 ||
      latestData.oxygenLevel < 95
    ) {
      return 'needs_attention';
    }

    return 'stable';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical':
        return 'bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20';
      case 'needs_attention':
        return 'bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20';
      case 'stable':
        return 'bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20';
      default:
        return 'bg-gradient-to-r from-[#FFC857]/20 to-[#FFD60A]/20';
    }
  };

  const getStatusIndicator = (status: string) => {
    switch (status) {
      case 'critical':
        return <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>;
      case 'needs_attention':
        return <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>;
      case 'stable':
        return <div className="w-3 h-3 bg-green-500 rounded-full"></div>;
      default:
        return <div className="w-3 h-3 bg-gray-400 rounded-full"></div>;
    }
  };

  const criticalPatients = connectedPatients.filter(p => getPatientStatus(p.patientId) === 'critical');

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold mb-2" style={{
            background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 20px rgba(255, 20, 147, 0.8))',
            textShadow: '0 0 30px rgba(255, 105, 180, 0.6)'
          }}>
            Live Patient Status
          </h2>
          <p style={{
            background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Real-time monitoring of patient vitals</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="mr-3 w-5 h-5 text-[#FFD60A] bg-[#0B0D10] border-[3px] border-[#FFD60A] rounded focus:ring-[#FFD60A] focus:ring-2"
              />
              <span style={{
                background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>Auto-refresh</span>
            </label>
          </div>
          <button
            onClick={() => setLastUpdate(new Date())}
            className="bg-gradient-to-r from-[#FFC857] to-[#FFD60A] text-[#0B0D10] px-6 py-3 rounded-xl hover:from-[#FFD60A] hover:to-[#FFEA70] transition-all duration-300 flex items-center font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)]"
          >
            <RefreshCw className="h-5 w-5 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      <div className="mb-6" style={{
        background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        Last updated: {lastUpdate.toLocaleTimeString()}
      </div>

      {/* Critical Alerts */}
      {criticalPatients.length > 0 && (
        <div className="mb-8 bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20 backdrop-blur-xl border-[3.5px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_40px_rgba(255,214,10,0.8),0_0_60px_rgba(255,77,77,0.4)] ring-2 ring-[#FF4D4D]/50">
          <div className="flex items-center mb-4">
            <AlertTriangle className="h-6 w-6 text-[#FF4D4D] mr-3 drop-shadow-[0_0_15px_rgba(255,77,77,0.8)]" />
            <h3 style={{
              background: 'linear-gradient(135deg, #FF0000, #DC143C)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Critical Patients Requiring Attention</h3>
          </div>
          <div className="space-y-3">
            {criticalPatients.map((patient) => {
              const latestData = getLatestHealthData(patient.patientId);
              return (
                <div key={patient.patientId} className="flex items-center justify-between bg-gradient-to-r from-[#0B0D10]/90 to-[#1A1D23]/90 backdrop-blur-xl p-4 rounded-xl border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] ring-1 ring-[#FF4D4D]/30">
                  <div>
                    <span style={{
                      background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}>{patient.patientName}</span>
                    {latestData && (
                      <div style={{
                        background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        fontSize: '14px'
                      }}>
                        BP: {latestData.bloodPressure.systolic}/{latestData.bloodPressure.diastolic} | 
                        Sugar: {latestData.bloodSugar} | 
                        SpO₂: {latestData.oxygenLevel}%
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => window.open(`tel:${patient.patientPhone}`)}
                    className="bg-gradient-to-r from-[#E63946] to-[#FF4D4D] text-white px-4 py-2 rounded-xl hover:from-[#FF4D4D] hover:to-[#E63946] transition-all duration-300 flex items-center text-sm font-bold border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)]"
                  >
                    <Phone className="h-4 w-4 mr-1" />
                    Call
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Patient Status Grid */}
      {connectedPatients.length === 0 ? (
        <div className="text-center py-16">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-12 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
            <Activity className="h-20 w-20 mx-auto mb-6 text-[#FFD60A] drop-shadow-[0_0_20px_rgba(255,214,10,0.8)]" />
            <h3 style={{
              background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>No Connected Patients</h3>
            <p style={{
              background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Patient status will appear here once they connect with you.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {connectedPatients.map((patient) => {
            const status = getPatientStatus(patient.patientId);
            const latestData = getLatestHealthData(patient.patientId);
            
            return (
              <div
                key={patient.patientId}
                className={`border-[3px] border-[#FFD60A] rounded-2xl p-6 transition-all duration-300 backdrop-blur-xl shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 ${getStatusColor(status)} ${
                  status === 'critical' ? 'animate-pulse ring-[#FF4D4D]/50' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    {getStatusIndicator(status)}
                    <h4 style={{
                      background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}>{patient.patientName}</h4>
                  </div>
                  <button
                    onClick={() => window.open(`tel:${patient.patientPhone}`)}
                    className="text-[#FFD60A] hover:text-[#FFEA70] transition-colors p-2 rounded-lg border-[2px] border-[#FFD60A] hover:border-[#FFEA70] shadow-[0_0_15px_rgba(255,214,10,0.5)] hover:shadow-[0_0_25px_rgba(255,214,10,0.7)]"
                  >
                    <Phone className="h-5 w-5" />
                  </button>
                </div>

                {latestData ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-3 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.5)]">
                        <div style={{
                          background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '12px'
                        }}>Blood Pressure</div>
                        <div style={{
                          background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '18px',
                          fontWeight: 'bold'
                        }}>
                          {latestData.bloodPressure.systolic}/{latestData.bloodPressure.diastolic}
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-3 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.5)]">
                        <div style={{
                          background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '12px'
                        }}>Blood Sugar</div>
                        <div style={{
                          background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '18px',
                          fontWeight: 'bold'
                        }}>{latestData.bloodSugar} mg/dL</div>
                      </div>
                      <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-3 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.5)]">
                        <div style={{
                          background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '12px'
                        }}>Heart Rate</div>
                        <div style={{
                          background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '18px',
                          fontWeight: 'bold'
                        }}>{latestData.heartRate} bpm</div>
                      </div>
                      <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-3 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.5)]">
                        <div style={{
                          background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '12px'
                        }}>SpO₂</div>
                        <div style={{
                          background: 'linear-gradient(135deg, #FFC857, #FFD700)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '18px',
                          fontWeight: 'bold'
                        }}>{latestData.oxygenLevel}%</div>
                      </div>
                    </div>
                    
                    <div style={{
                      background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      fontSize: '12px'
                    }}>
                      Last reading: {new Date(latestData.date).toLocaleString()}
                    </div>

                    {latestData.symptoms && (
                      <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-3 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.5)] mt-3">
                        <div style={{
                          background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '12px'
                        }}>Recent Symptoms:</div>
                        <div style={{
                          background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                          fontSize: '14px'
                        }}>{latestData.symptoms}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6 text-[#FFC857]">
                    <TrendingUp className="h-10 w-10 mx-auto mb-3 text-[#FFD60A] drop-shadow-[0_0_12px_rgba(255,214,10,0.8)]" />
                    <div style={{
                      background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      fontSize: '14px'
                    }}>No recent data</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Status Summary */}
      {connectedPatients.length > 0 && (
        <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_40px_rgba(255,214,10,0.7)] ring-2 ring-[#FFEA70]/30">
          <h3 style={{
            background: 'linear-gradient(135deg, #32CD32, #00FF00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Current Status Overview</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-gradient-to-r from-[#8A2BE2]/20 to-[#9370DB]/20 rounded-xl border-[2.5px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] ring-1 ring-[#9370DB]/30">
              <div style={{
                background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '30px',
                fontWeight: 'bold'
              }}>
                {connectedPatients.length}
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '14px'
              }}>Total Patients</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-r from-[#32CD32]/20 to-[#00FF00]/20 rounded-xl border-[2.5px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] ring-1 ring-[#00FF00]/30">
              <div style={{
                background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '30px',
                fontWeight: 'bold'
              }}>
                {connectedPatients.filter(p => getPatientStatus(p.patientId) === 'stable').length}
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '14px'
              }}>Stable</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-r from-[#FF4500]/20 to-[#FF6347]/20 rounded-xl border-[2.5px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] ring-1 ring-[#FF6347]/30">
              <div style={{
                background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '30px',
                fontWeight: 'bold'
              }}>
                {connectedPatients.filter(p => getPatientStatus(p.patientId) === 'needs_attention').length}
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '14px'
              }}>Needs Attention</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20 rounded-xl border-[2.5px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6),0_0_35px_rgba(255,77,77,0.4)] ring-1 ring-[#FF4D4D]/30">
              <div style={{
                background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '30px',
                fontWeight: 'bold'
              }}>
                {connectedPatients.filter(p => getPatientStatus(p.patientId) === 'critical').length}
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontSize: '14px'
              }}>Critical</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LivePatientStatus;