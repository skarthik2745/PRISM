import React, { useState } from 'react';
import { User } from '../types';
import { UserPlus, LogIn, Stethoscope, Users, Mail, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { connectionService } from '../services/connectionService';

interface AuthPageProps {
  onLogin: (user: User, userType: 'patient' | 'doctor') => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [userType, setUserType] = useState<'patient' | 'doctor'>('patient');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    gender: '',
    emergencyContact1: '',
    emergencyContact2: '',
    emergencyContact3: '',
    doctorName: '',
    doctorEmail: '',
    specialization: '',
    bloodGroup: '',
    allergies: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Fallback: Create user directly in database without Supabase auth
      const userId = crypto.randomUUID();
      
      // Create user profile directly
      const { error: userError } = await supabase.from('users').insert({
        id: userId,
        email: formData.email,
        full_name: formData.name,
        role: userType,
        age: formData.age ? parseInt(formData.age) : null,
        gender: formData.gender,
        blood_group: formData.bloodGroup,
        doctor_email: userType === 'patient' ? formData.doctorEmail : null,
        specialization: userType === 'doctor' ? formData.specialization : null
      });

      if (userError) {
        alert('Error creating profile: ' + userError.message);
        setLoading(false);
        return;
      }

      // Send connection request if patient signup with doctor email
      if (userType === 'patient' && formData.doctorEmail) {
        try {
          await connectionService.sendConnectionRequest(userId, formData.doctorEmail);
        } catch (error) {
          console.error('Error sending connection request:', error);
          // Don't fail signup if connection request fails
        }
      }

      const user: User = {
        id: userId,
        name: formData.name,
        phone: formData.email,
        ...(userType === 'patient' && {
          age: parseInt(formData.age),
          gender: formData.gender,
          bloodGroup: formData.bloodGroup,
          allergies: formData.allergies.split(',').map(a => a.trim()).filter(Boolean)
        }),
        ...(userType === 'doctor' && {
          specialization: formData.specialization
        })
      };

      onLogin(user, userType);
    } catch (error) {
      console.error('Signup error:', error);
      alert('An error occurred during signup');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('email', formData.email)
        .single();

      if (userError || !userData) {
        alert('User not found. Please sign up first.');
        setLoading(false);
        return;
      }

      const user: User = {
        id: userData.id,
        name: userData.full_name,
        phone: userData.email,
        ...(userData.role === 'patient' && {
          age: userData.age,
          gender: userData.gender,
          bloodGroup: userData.blood_group,
          allergies: userData.allergies || []
        }),
        ...(userData.role === 'doctor' && {
          specialization: userData.specialization
        })
      };

      onLogin(user, userData.role);
    } catch (error) {
      console.error('Login error:', error);
      alert('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{
      background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #334155 100%)'
    }}>
      <div className="rounded-3xl p-8 w-full max-w-md" style={{
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        backdropFilter: 'blur(20px)',
        border: '2px solid rgba(255, 214, 10, 0.4)',
        boxShadow: '0 25px 70px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 214, 10, 0.2)'
      }}>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{
              background: 'linear-gradient(135deg, #FFD60A, #FFC857)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              filter: 'drop-shadow(0 0 20px rgba(255, 214, 10, 0.6))'
            }}>PRISM</h1>
          <p className="text-sm font-semibold mb-4" style={{ color: '#94A3B8' }}>Platform for Remote Integrated Smart Monitoring</p>
          <div className="flex justify-center">
            <img 
              src="/prism.jpeg" 
              alt="PRISM Logo" 
              className="w-36 h-36 object-cover rounded-xl border-2 border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.4)]"
            />
          </div>
        </div>

        <div className="flex mb-6 p-1 rounded-xl" style={{
          backgroundColor: 'rgba(30, 41, 59, 0.8)',
          border: '1px solid rgba(148, 163, 184, 0.3)'
        }}>
          <button
            onClick={() => setUserType('patient')}
            className="flex-1 flex items-center justify-center py-3 px-4 rounded-lg transition-all duration-400"
            style={{
              backgroundColor: userType === 'patient' ? 'rgba(255, 214, 10, 0.2)' : 'transparent',
              color: userType === 'patient' ? '#FFD60A' : '#94A3B8',
              border: userType === 'patient' ? '1px solid rgba(255, 214, 10, 0.4)' : '1px solid transparent',
              boxShadow: userType === 'patient' ? '0 0 20px rgba(255, 214, 10, 0.4)' : 'none'
            }}
          >
            <Users className="h-4 w-4 mr-2" />
            Patient
          </button>
          <button
            onClick={() => setUserType('doctor')}
            className="flex-1 flex items-center justify-center py-3 px-4 rounded-lg transition-all duration-400"
            style={{
              backgroundColor: userType === 'doctor' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
              color: userType === 'doctor' ? '#10B981' : '#94A3B8',
              border: userType === 'doctor' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid transparent',
              boxShadow: userType === 'doctor' ? '0 0 20px rgba(16, 185, 129, 0.4)' : 'none'
            }}
          >
            <Stethoscope className="h-4 w-4 mr-2" />
            Doctor
          </button>
        </div>

        <div className="flex mb-6">
          <button
            onClick={() => setIsLogin(true)}
            className="flex-1 py-3 px-4 text-sm font-medium transition-all duration-400"
            style={{
              borderBottom: isLogin ? '3px solid #FFD60A' : '2px solid transparent',
              color: isLogin ? '#FFD60A' : '#94A3B8',
              filter: isLogin ? 'drop-shadow(0 0 12px rgba(255, 214, 10, 0.5))' : 'none'
            }}
          >
            Login
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className="flex-1 py-3 px-4 text-sm font-medium transition-all duration-400"
            style={{
              borderBottom: !isLogin ? '3px solid #10B981' : '2px solid transparent',
              color: !isLogin ? '#10B981' : '#94A3B8',
              filter: !isLogin ? 'drop-shadow(0 0 12px rgba(16, 185, 129, 0.5))' : 'none'
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={isLogin ? handleLogin : handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ 
              color: '#E2E8F0',
              fontWeight: '600'
            }}>Full Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl transition-all duration-300"
              style={{
                backgroundColor: 'rgba(30, 41, 59, 0.9)',
                border: '2px solid rgba(148, 163, 184, 0.4)',
                color: '#F1F5F9',
                fontSize: '16px'
              }}
              onFocus={(e) => {
                e.target.style.border = '2px solid #FFD60A';
                e.target.style.boxShadow = '0 0 20px rgba(255, 214, 10, 0.4)';
              }}
              onBlur={(e) => {
                e.target.style.border = '2px solid rgba(148, 163, 184, 0.4)';
                e.target.style.boxShadow = 'none';
              }}
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ 
              color: '#E2E8F0',
              fontWeight: '600'
            }}>Email Address *</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-3 rounded-xl transition-all duration-300"
              style={{
                backgroundColor: 'rgba(30, 41, 59, 0.9)',
                border: '2px solid rgba(255, 214, 10, 0.5)',
                color: '#F1F5F9',
                fontSize: '16px',
                boxShadow: '0 0 15px rgba(255, 214, 10, 0.2)'
              }}
              onFocus={(e) => {
                e.target.style.border = '2px solid #FFD60A';
                e.target.style.boxShadow = '0 0 25px rgba(255, 214, 10, 0.5)';
              }}
              onBlur={(e) => {
                e.target.style.border = '2px solid rgba(59, 130, 246, 0.5)';
                e.target.style.boxShadow = '0 0 15px rgba(59, 130, 246, 0.2)';
              }}
              placeholder="Enter your email address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ 
              color: '#E2E8F0',
              fontWeight: '600'
            }}>Password *</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-3 rounded-xl transition-all duration-300"
              style={{
                backgroundColor: 'rgba(30, 41, 59, 0.9)',
                border: '2px solid rgba(16, 185, 129, 0.5)',
                color: '#F1F5F9',
                fontSize: '16px',
                boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)'
              }}
              onFocus={(e) => {
                e.target.style.border = '2px solid #10B981';
                e.target.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.5)';
              }}
              onBlur={(e) => {
                e.target.style.border = '2px solid rgba(16, 185, 129, 0.5)';
                e.target.style.boxShadow = '0 0 15px rgba(16, 185, 129, 0.2)';
              }}
              placeholder={isLogin ? "Enter your password" : "Create a secure password"}
            />
          </div>

          {!isLogin && (
            <>
              {userType === 'patient' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: '#E2E8F0', fontWeight: '600' }}>Age</label>
                      <input
                        type="number"
                        required
                        value={formData.age}
                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                        className="w-full px-3 py-3 rounded-xl transition-all duration-300"
                        style={{
                          backgroundColor: 'rgba(30, 41, 59, 0.9)',
                          border: '2px solid rgba(148, 163, 184, 0.4)',
                          color: '#F1F5F9'
                        }}
                        onFocus={(e) => {
                          e.target.style.border = '2px solid #FFD60A';
                          e.target.style.boxShadow = '0 0 20px rgba(255, 214, 10, 0.4)';
                        }}
                        onBlur={(e) => {
                          e.target.style.border = '2px solid rgba(148, 163, 184, 0.4)';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: '#E2E8F0', fontWeight: '600' }}>Gender</label>
                      <select
                        required
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full px-3 py-3 rounded-xl transition-all duration-300"
                        style={{
                          backgroundColor: 'rgba(30, 41, 59, 0.9)',
                          border: '2px solid rgba(148, 163, 184, 0.4)',
                          color: '#F1F5F9'
                        }}
                        onFocus={(e) => {
                          e.target.style.border = '2px solid #FFD60A';
                          e.target.style.boxShadow = '0 0 20px rgba(255, 214, 10, 0.4)';
                        }}
                        onBlur={(e) => {
                          e.target.style.border = '2px solid rgba(148, 163, 184, 0.4)';
                          e.target.style.boxShadow = 'none';
                        }}
                      >
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: '#E2E8F0', fontWeight: '600' }}>Blood Group</label>
                    <input
                      type="text"
                      value={formData.bloodGroup}
                      onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                      placeholder="e.g., A+, B-, O+"
                      className="w-full px-3 py-3 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(30, 41, 59, 0.9)',
                        border: '2px solid rgba(148, 163, 184, 0.4)',
                        color: '#F1F5F9'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '2px solid #FFD60A';
                        e.target.style.boxShadow = '0 0 20px rgba(255, 214, 10, 0.4)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '2px solid rgba(148, 163, 184, 0.4)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Allergies (comma separated)</label>
                    <input
                      type="text"
                      value={formData.allergies}
                      onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                      placeholder="e.g., Penicillin, Peanuts"
                      className="w-full px-3 py-2 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '1px solid rgba(161, 161, 170, 0.3)',
                        color: '#EAEAEA'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '1px solid #B87333';
                        e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Emergency Contact 1</label>
                    <input
                      type="tel"
                      required
                      value={formData.emergencyContact1}
                      onChange={(e) => setFormData({ ...formData, emergencyContact1: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '1px solid rgba(161, 161, 170, 0.3)',
                        color: '#EAEAEA'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '1px solid #B87333';
                        e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Emergency Contact 2</label>
                    <input
                      type="tel"
                      value={formData.emergencyContact2}
                      onChange={(e) => setFormData({ ...formData, emergencyContact2: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '1px solid rgba(161, 161, 170, 0.3)',
                        color: '#EAEAEA'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '1px solid #B87333';
                        e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Doctor Name</label>
                    <input
                      type="text"
                      value={formData.doctorName}
                      onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '1px solid rgba(161, 161, 170, 0.3)',
                        color: '#EAEAEA'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '1px solid #B87333';
                        e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: '#E2E8F0', fontWeight: '600' }}>Doctor Email</label>
                    <input
                      type="email"
                      value={formData.doctorEmail}
                      onChange={(e) => setFormData({ ...formData, doctorEmail: e.target.value })}
                      className="w-full px-3 py-3 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(30, 41, 59, 0.9)',
                        border: '2px solid rgba(148, 163, 184, 0.4)',
                        color: '#F1F5F9'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '2px solid #FFD60A';
                        e.target.style.boxShadow = '0 0 20px rgba(255, 214, 10, 0.4)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '2px solid rgba(148, 163, 184, 0.4)';
                        e.target.style.boxShadow = 'none';
                      }}
                      placeholder="doctor@example.com"
                    />
                  </div>
                </>
              )}

              {userType === 'doctor' && (
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: '#E2E8F0', fontWeight: '600' }}>Specialization</label>
                    <input
                      type="text"
                      required
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      placeholder="e.g., Cardiology, General Medicine"
                      className="w-full px-3 py-3 rounded-xl transition-all duration-300"
                      style={{
                        backgroundColor: 'rgba(30, 41, 59, 0.9)',
                        border: '2px solid rgba(16, 185, 129, 0.5)',
                        color: '#F1F5F9',
                        boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)'
                      }}
                      onFocus={(e) => {
                        e.target.style.border = '2px solid #10B981';
                        e.target.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.5)';
                      }}
                      onBlur={(e) => {
                        e.target.style.border = '2px solid rgba(16, 185, 129, 0.5)';
                        e.target.style.boxShadow = '0 0 15px rgba(16, 185, 129, 0.2)';
                      }}
                    />
                  </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-4 rounded-xl transition-all duration-400 flex items-center justify-center font-semibold text-lg"
            style={{
              background: loading 
                ? 'rgba(100, 100, 100, 0.5)'
                : isLogin 
                  ? 'linear-gradient(135deg, #FFD60A, #FFC857)' 
                  : 'linear-gradient(135deg, #10B981, #059669)',
              color: '#FFFFFF',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              boxShadow: loading 
                ? 'none'
                : isLogin 
                  ? '0 0 30px rgba(255, 214, 10, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 0 30px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.boxShadow = isLogin 
                  ? '0 0 40px rgba(255, 214, 10, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
                  : '0 0 40px rgba(16, 185, 129, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.3)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.boxShadow = isLogin 
                  ? '0 0 30px rgba(255, 214, 10, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                  : '0 0 30px rgba(16, 185, 129, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.2)';
                e.currentTarget.style.transform = 'translateY(0)';
              }
            }}
          >
            {loading ? (
              'Processing...'
            ) : isLogin ? (
              <>
                <LogIn className="h-5 w-5 mr-2" />
                Login
              </>
            ) : (
              <>
                <UserPlus className="h-5 w-5 mr-2" />
                Sign Up
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthPage;