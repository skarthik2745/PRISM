import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { UserCheck, UserX, Clock, Mail, User as UserIcon, Users, Phone } from 'lucide-react';
import { connectionService } from '../../services/connectionService';

interface ConnectionRequestsProps {
  user: User;
}

interface ConnectionRequest {
  id: string;
  patient_id: string;
  doctor_id: string;
  status: string;
  created_at: string;
  patient: {
    id: string;
    full_name: string;
    email: string;
    age: number;
    gender: string;
    blood_group: string;
  };
}

interface ActiveConnection {
  id: string;
  patient_id: string;
  doctor_id: string;
  status: string;
  created_at: string;
  patient: {
    id: string;
    full_name: string;
    email: string;
    age: number;
    gender: string;
    blood_group: string;
    phone: string;
  };
}

const ConnectionRequests: React.FC<ConnectionRequestsProps> = ({ user }) => {
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [activeConnections, setActiveConnections] = useState<ActiveConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'active'>('active');

  useEffect(() => {
    loadData();
  }, [user.id]);

  const loadData = async () => {
    try {
      console.log('Loading data for doctor ID:', user.id);
      const [requestsData, connectionsData] = await Promise.all([
        connectionService.getConnectionRequests(user.id),
        connectionService.getActiveConnections(user.id)
      ]);
      console.log('Requests data:', requestsData);
      console.log('Connections data:', connectionsData);
      setRequests(requestsData);
      setActiveConnections(connectionsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    try {
      await connectionService.approveConnection(requestId);
      await loadData();
      alert('Connection approved successfully!');
    } catch (error) {
      console.error('Error approving connection:', error);
      alert('Error approving connection');
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      await connectionService.rejectConnection(requestId);
      await loadData();
      alert('Connection rejected');
    } catch (error) {
      console.error('Error rejecting connection:', error);
      alert('Error rejecting connection');
    }
  };

  if (loading) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
        <div className="text-center py-16">
          <Clock className="h-12 w-12 mx-auto mb-4 animate-spin" style={{ color: '#3B82F6' }} />
          <p style={{ color: '#EAEAEA' }}>Loading connection requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
      <div className="mb-8">
        <h2 className="text-4xl font-bold mb-3" style={{ 
          color: '#3B82F6', 
          filter: 'drop-shadow(0 0 15px rgba(59,130,246,0.8))'
        }}>Patient Connections</h2>
        <p className="text-xl" style={{ color: '#94A3B8' }}>
          Manage your patient connections and requests
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
            activeTab === 'active' ? 'text-white' : 'text-gray-400'
          }`}
          style={{
            background: activeTab === 'active' 
              ? 'linear-gradient(135deg, #10B981, #059669)' 
              : 'rgba(107, 114, 128, 0.2)',
            border: activeTab === 'active' 
              ? '2px solid rgba(16, 185, 129, 0.5)' 
              : '2px solid rgba(107, 114, 128, 0.3)',
            boxShadow: activeTab === 'active' 
              ? '0 0 20px rgba(16, 185, 129, 0.4)' 
              : 'none'
          }}
        >
          <Users className="h-5 w-5 mr-2 inline" />
          Active Connections ({activeConnections.length})
        </button>
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
            activeTab === 'pending' ? 'text-white' : 'text-gray-400'
          }`}
          style={{
            background: activeTab === 'pending' 
              ? 'linear-gradient(135deg, #F59E0B, #D97706)' 
              : 'rgba(107, 114, 128, 0.2)',
            border: activeTab === 'pending' 
              ? '2px solid rgba(245, 158, 11, 0.5)' 
              : '2px solid rgba(107, 114, 128, 0.3)',
            boxShadow: activeTab === 'pending' 
              ? '0 0 20px rgba(245, 158, 11, 0.4)' 
              : 'none'
          }}
        >
          <Clock className="h-5 w-5 mr-2 inline" />
          Pending Requests ({requests.length})
        </button>
      </div>

      {/* Active Connections Tab */}
      {activeTab === 'active' && (
        <div>
          {activeConnections.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-20 w-20 mx-auto mb-6" style={{ color: '#6B7280' }} />
              <h3 className="text-2xl font-medium mb-4" style={{ color: '#EAEAEA' }}>
                No active connections
              </h3>
              <p style={{ color: '#A1A1AA' }}>
                Your approved patient connections will appear here
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {activeConnections.map((connection) => (
                <div
                  key={connection.id}
                  className="rounded-2xl p-6 border-[3px] border-[#10B981] shadow-[0_0_30px_rgba(16,185,129,0.6)]"
                  style={{
                    backgroundColor: 'rgba(17, 20, 24, 0.9)',
                    backdropFilter: 'blur(20px)'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-4">
                        <UserIcon className="h-8 w-8 mr-3" style={{ color: '#10B981' }} />
                        <div>
                          <h3 className="text-xl font-semibold" style={{ color: '#EAEAEA' }}>
                            {connection.patient.full_name}
                          </h3>
                          <p className="text-sm" style={{ color: '#94A3B8' }}>
                            Connected since {new Date(connection.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Email</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{connection.patient.email}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Age</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{connection.patient.age}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Gender</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{connection.patient.gender}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Blood Group</p>
                          <p className="text-sm font-bold" style={{ color: '#F59E0B' }}>{connection.patient.blood_group}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="ml-6">
                      <span className="px-4 py-2 rounded-full text-sm font-semibold" style={{
                        backgroundColor: 'rgba(16, 185, 129, 0.2)',
                        color: '#10B981',
                        border: '2px solid rgba(16, 185, 129, 0.3)'
                      }}>
                        Active
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pending Requests Tab */}
      {activeTab === 'pending' && (
        <div>
          {requests.length === 0 ? (
            <div className="text-center py-16">
              <Clock className="h-20 w-20 mx-auto mb-6" style={{ color: '#6B7280' }} />
              <h3 className="text-2xl font-medium mb-4" style={{ color: '#EAEAEA' }}>
                No pending requests
              </h3>
              <p style={{ color: '#A1A1AA' }}>
                You'll see patient connection requests here when they sign up with your email
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {requests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-2xl p-6 border-[3px] border-[#F59E0B] shadow-[0_0_30px_rgba(245,158,11,0.6)]"
                  style={{
                    backgroundColor: 'rgba(17, 20, 24, 0.9)',
                    backdropFilter: 'blur(20px)'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-4">
                        <UserIcon className="h-8 w-8 mr-3" style={{ color: '#F59E0B' }} />
                        <div>
                          <h3 className="text-xl font-semibold" style={{ color: '#EAEAEA' }}>
                            {request.patient.full_name}
                          </h3>
                          <p className="text-sm" style={{ color: '#94A3B8' }}>
                            Requested on {new Date(request.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Email</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{request.patient.email}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Age</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{request.patient.age}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Gender</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{request.patient.gender}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Blood Group</p>
                          <p className="text-sm" style={{ color: '#EAEAEA' }}>{request.patient.blood_group}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex gap-3 ml-6">
                      <button
                        onClick={() => handleApprove(request.id)}
                        className="px-6 py-3 rounded-xl flex items-center transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, #10B981, #059669)',
                          color: '#FFFFFF',
                          border: '2px solid rgba(16, 185, 129, 0.3)',
                          boxShadow: '0 0 20px rgba(16, 185, 129, 0.4)'
                        }}
                      >
                        <UserCheck className="h-5 w-5 mr-2" />
                        Approve
                      </button>
                      
                      <button
                        onClick={() => handleReject(request.id)}
                        className="px-6 py-3 rounded-xl flex items-center transition-all duration-300"
                        style={{
                          background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                          color: '#FFFFFF',
                          border: '2px solid rgba(239, 68, 68, 0.3)',
                          boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)'
                        }}
                      >
                        <UserX className="h-5 w-5 mr-2" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConnectionRequests;