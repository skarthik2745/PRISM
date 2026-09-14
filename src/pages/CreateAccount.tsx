import { useState, FormEvent } from 'react';
import { UserPlus, ArrowLeft, Mail, Lock, User, Stethoscope, Phone, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { voiceService } from '../services/voiceService';
import { useNavigate } from '../hooks/useNavigate';

interface EmergencyContactForm {
  contact_name: string;
  phone_number: string;
  relationship: string;
}

interface MedicineForm {
  medicine_name: string;
  dosage: string;
  scheduled_time: string;
  frequency: string;
  instructions: string;
}

export default function CreateAccount() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'patient' | 'doctor'>('patient');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    voice_login_name: '',
    age: '',
    gender: '',
    hospital_contact: '',
    doctor_id: '',
  });
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContactForm[]>([
    { contact_name: '', phone_number: '', relationship: '' },
  ]);
  const [medicines, setMedicines] = useState<MedicineForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<any[]>([]);

  const loadDoctors = async () => {
    const { data } = await supabase.from('users').select('*').eq('role', 'doctor');
    setDoctors(data || []);
  };

  const handleAddEmergencyContact = () => {
    setEmergencyContacts([
      ...emergencyContacts,
      { contact_name: '', phone_number: '', relationship: '' },
    ]);
  };

  const handleRemoveEmergencyContact = (index: number) => {
    setEmergencyContacts(emergencyContacts.filter((_, i) => i !== index));
  };

  const handleUpdateEmergencyContact = (
    index: number,
    field: keyof EmergencyContactForm,
    value: string
  ) => {
    const updated = [...emergencyContacts];
    updated[index][field] = value;
    setEmergencyContacts(updated);
  };

  const handleAddMedicine = () => {
    setMedicines([
      ...medicines,
      {
        medicine_name: '',
        dosage: '',
        scheduled_time: '',
        frequency: 'daily',
        instructions: '',
      },
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines(medicines.filter((_, i) => i !== index));
  };

  const handleUpdateMedicine = (index: number, field: keyof MedicineForm, value: string) => {
    const updated = [...medicines];
    updated[index][field] = value;
    setMedicines(updated);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (signUpError) {
        alert('Error creating account: ' + signUpError.message);
        setLoading(false);
        return;
      }

      const { error: userError } = await supabase.from('users').insert({
        id: authData.user?.id,
        role,
        full_name: formData.full_name,
        email: formData.email,
        voice_login_name: formData.voice_login_name.toLowerCase(),
        age: formData.age ? parseInt(formData.age) : null,
        gender: formData.gender,
        hospital_contact: formData.hospital_contact,
      });

      if (userError) {
        alert('Error saving user profile: ' + userError.message);
        setLoading(false);
        return;
      }

      if (role === 'patient') {
        if (formData.doctor_id) {
          await supabase.from('doctor_patient_relationships').insert({
            doctor_id: formData.doctor_id,
            patient_id: authData.user?.id,
          });
        }

        const validContacts = emergencyContacts.filter(
          (c) => c.contact_name && c.phone_number && c.relationship
        );
        if (validContacts.length > 0) {
          await supabase.from('emergency_contacts').insert(
            validContacts.map((contact) => ({
              patient_id: authData.user?.id,
              ...contact,
            }))
          );
        }

        const validMedicines = medicines.filter(
          (m) => m.medicine_name && m.dosage && m.scheduled_time
        );
        if (validMedicines.length > 0) {
          await supabase.from('medicine_schedules').insert(
            validMedicines.map((medicine) => ({
              patient_id: authData.user?.id,
              ...medicine,
            }))
          );
        }
      }

      await voiceService.speak(
        `Account successfully created for ${formData.full_name}. Please proceed to login.`
      );

      setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (error) {
      console.error('Account creation error:', error);
      alert('An error occurred during account creation');
    } finally {
      setLoading(false);
    }
  };

  if (step === 1) {
    return (
      <div className="min-h-screen p-4 md:p-8" style={{
        background: 'linear-gradient(135deg, #0F172A, #1E293B, #334155)'
      }}>
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 mb-6 px-6 py-3 rounded-xl transition-all duration-300"
            style={{
              background: 'linear-gradient(135deg, #FF4500, #FF6347)',
              color: '#FFFFFF',
              border: '3px solid #FFD60A',
              boxShadow: '0 0 25px rgba(255, 69, 0, 0.6)'
            }}
          >
            <ArrowLeft size={20} />
            Back to Login
          </button>

          <div className="rounded-2xl p-8" style={{
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            border: '3px solid #3B82F6',
            boxShadow: '0 0 40px rgba(59, 130, 246, 0.6)'
          }}>
            <h1 className="text-4xl font-bold mb-8 flex items-center gap-4" style={{
              background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              <UserPlus size={40} style={{ color: '#3B82F6' }} />
              Create New Account
            </h1>

            <div className="space-y-6">
              <div>
                <label className="block text-xl font-bold mb-4" style={{
                  background: 'linear-gradient(135deg, #10B981, #059669)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Account Type</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setRole('patient')}
                    className={`p-6 rounded-xl text-xl font-bold transition-all duration-300 flex items-center justify-center ${
                      role === 'patient' ? 'border-3 border-[#FFD60A]' : 'border-2 border-gray-600'
                    }`}
                    style={{
                      background: role === 'patient'
                        ? 'linear-gradient(135deg, #3B82F6, #1D4ED8)'
                        : 'rgba(30, 41, 59, 0.8)',
                      color: '#FFFFFF',
                      border: role === 'patient' ? '2px solid #06B6D4' : '2px solid #64748B'
                    }}
                  >
                    <User className="h-6 w-6 mr-3" />
                    Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('doctor')}
                    className={`p-6 rounded-xl text-xl font-bold transition-all duration-300 flex items-center justify-center ${
                      role === 'doctor' ? 'border-3 border-[#FFD60A]' : 'border-2 border-gray-600'
                    }`}
                    style={{
                      background: role === 'doctor'
                        ? 'linear-gradient(135deg, #10B981, #059669)'
                        : 'rgba(30, 41, 59, 0.8)',
                      color: '#FFFFFF',
                      border: role === 'doctor' ? '2px solid #34D399' : '2px solid #64748B'
                    }}
                  >
                    <Stethoscope className="h-6 w-6 mr-3" />
                    Doctor
                  </button>
                </div>
              </div>

              <button
                onClick={() => {
                  if (role === 'patient') {
                    loadDoctors();
                  }
                  setStep(2);
                }}
                className="w-full py-4 rounded-xl text-xl font-bold transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                  color: '#FFFFFF',
                  border: '3px solid #06B6D4',
                  boxShadow: '0 0 35px rgba(59, 130, 246, 0.6)'
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{
      background: 'linear-gradient(135deg, #0F172A, #1E293B, #334155)'
    }}>
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setStep(1)}
          className="flex items-center gap-2 mb-6 px-6 py-3 rounded-xl transition-all duration-300"
          style={{
            background: 'linear-gradient(135deg, #FF4500, #FF6347)',
            color: '#FFFFFF',
            border: '3px solid #FFD60A',
            boxShadow: '0 0 25px rgba(255, 69, 0, 0.6)'
          }}
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <div className="rounded-2xl p-8" style={{
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          border: '3px solid #3B82F6',
          boxShadow: '0 0 40px rgba(59, 130, 246, 0.6)'
        }}>
          <h1 className="text-4xl font-bold mb-8" style={{
            background: 'linear-gradient(135deg, #10B981, #059669)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            {role === 'patient' ? 'Patient' : 'Doctor'} Registration
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-lg font-bold mb-3" style={{
                background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                <User className="inline h-5 w-5 mr-2" style={{ color: '#3B82F6' }} />
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="w-full px-4 py-4 text-lg rounded-xl"
                style={{
                  backgroundColor: 'rgba(30, 41, 59, 0.9)',
                  border: '3px solid #3B82F6',
                  color: '#F1F5F9'
                }}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="block text-lg font-bold mb-3" style={{
                background: 'linear-gradient(135deg, #10B981, #059669)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                <Mail className="inline h-5 w-5 mr-2" style={{ color: '#10B981' }} />
                Email Address *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-4 text-lg rounded-xl"
                style={{
                  backgroundColor: 'rgba(30, 41, 59, 0.9)',
                  border: '3px solid #10B981',
                  color: '#F1F5F9',
                  boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)'
                }}
                placeholder="Enter your email address"
              />
            </div>

            <div>
              <label className="block text-lg font-bold mb-3" style={{
                background: 'linear-gradient(135deg, #F59E0B, #D97706)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                <Lock className="inline h-5 w-5 mr-2" style={{ color: '#F59E0B' }} />
                Password *
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-4 py-4 text-lg rounded-xl"
                style={{
                  backgroundColor: 'rgba(30, 41, 59, 0.9)',
                  border: '3px solid #F59E0B',
                  color: '#F1F5F9',
                  boxShadow: '0 0 20px rgba(245, 158, 11, 0.3)'
                }}
                placeholder="Create a secure password"
              />
            </div>

            <div>
              <label className="block text-lg font-bold mb-3" style={{
                background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                Unique Voice Login Name (optional)
              </label>
              <input
                type="text"
                value={formData.voice_login_name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    voice_login_name: e.target.value.toLowerCase().replace(/\s/g, ''),
                  })
                }
                className="w-full px-4 py-4 text-lg rounded-xl"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '3px solid #FFD60A',
                  color: '#EAEAEA'
                }}
                placeholder="For voice login (lowercase, no spaces)"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-lg font-bold mb-3" style={{
                  background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-4 py-4 text-lg rounded-xl"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid #FFD60A',
                    color: '#EAEAEA'
                  }}
                  placeholder="Enter age"
                />
              </div>

              <div>
                <label className="block text-lg font-bold mb-3" style={{
                  background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full px-4 py-4 text-lg rounded-xl"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid #FFD60A',
                    color: '#EAEAEA'
                  }}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {role === 'patient' && (
              <>
                <div>
                  <label className="block text-lg font-bold mb-3" style={{
                    background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>
                    <Phone className="inline h-5 w-5 mr-2" style={{ color: '#FF1493' }} />
                    Hospital Contact Number
                  </label>
                  <input
                    type="tel"
                    value={formData.hospital_contact}
                    onChange={(e) =>
                      setFormData({ ...formData, hospital_contact: e.target.value })
                    }
                    className="w-full px-4 py-4 text-lg rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '3px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                    placeholder="Enter hospital contact number"
                  />
                </div>

                <div>
                  <label className="block text-lg font-bold mb-3" style={{
                    background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Assign Doctor</label>
                  <select
                    value={formData.doctor_id}
                    onChange={(e) => setFormData({ ...formData, doctor_id: e.target.value })}
                    className="w-full px-4 py-4 text-lg rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '3px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        Dr. {doctor.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-lg font-bold" style={{
                      background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}>Emergency Contacts</label>
                    <button
                      type="button"
                      onClick={handleAddEmergencyContact}
                      className="px-4 py-2 rounded-xl flex items-center transition-all duration-300"
                      style={{
                        background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                        color: '#000000',
                        border: '2px solid #FFD60A'
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Contact
                    </button>
                  </div>
                  <div className="space-y-4">
                    {emergencyContacts.map((contact, index) => (
                      <div key={index} className="p-4 rounded-xl space-y-3" style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.6)',
                        border: '2px solid rgba(255, 214, 10, 0.3)'
                      }}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            placeholder="Name"
                            value={contact.contact_name}
                            onChange={(e) =>
                              handleUpdateEmergencyContact(index, 'contact_name', e.target.value)
                            }
                            className="px-3 py-3 rounded-xl"
                            style={{
                              backgroundColor: 'rgba(26, 30, 36, 0.8)',
                              border: '2px solid #FFD60A',
                              color: '#EAEAEA'
                            }}
                          />
                          <input
                            type="tel"
                            placeholder="Phone Number"
                            value={contact.phone_number}
                            onChange={(e) =>
                              handleUpdateEmergencyContact(index, 'phone_number', e.target.value)
                            }
                            className="px-3 py-3 rounded-xl"
                            style={{
                              backgroundColor: 'rgba(26, 30, 36, 0.8)',
                              border: '2px solid #FFD60A',
                              color: '#EAEAEA'
                            }}
                          />
                          <input
                            type="text"
                            placeholder="Relationship"
                            value={contact.relationship}
                            onChange={(e) =>
                              handleUpdateEmergencyContact(index, 'relationship', e.target.value)
                            }
                            className="px-3 py-3 rounded-xl"
                            style={{
                              backgroundColor: 'rgba(26, 30, 36, 0.8)',
                              border: '2px solid #FFD60A',
                              color: '#EAEAEA'
                            }}
                          />
                        </div>
                        {emergencyContacts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEmergencyContact(index)}
                            className="flex items-center px-3 py-2 rounded-lg transition-all duration-300"
                            style={{
                              background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                              color: '#FFFFFF'
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl text-xl font-bold transition-all duration-300"
              style={{
                background: loading 
                  ? 'rgba(100, 100, 100, 0.5)' 
                  : 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                color: '#FFFFFF',
                border: '3px solid #06B6D4',
                boxShadow: '0 0 35px rgba(59, 130, 246, 0.6)'
              }}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
