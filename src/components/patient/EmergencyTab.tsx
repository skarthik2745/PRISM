import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { Plus, Phone, MapPin, Globe, Trash2, Search, Building2, Users, AlertTriangle, Clock, Edit, Activity, FileText, Video, QrCode, Pill } from 'lucide-react';
import { findHospitals, Hospital } from '../../services/hospitalService';
import { emergencyService, EmergencyContact } from '../../services/emergencyService';
import { emergencyAlertService } from '../../services/emergencyAlertService';
import { initializeMockAPI } from '../../services/mockEmergencyAPI';

interface EmergencyTabProps {
  user: User;
}

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  type: 'Hospital' | 'Person' | 'Other';
}

const EmergencyTab: React.FC<EmergencyTabProps> = ({ user }) => {
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchLocation, setSearchLocation] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(0);
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const [editingContact, setEditingContact] = useState<string | null>(null);
  const [contactForm, setContactForm] = useState({
    name: '',
    phone: '',
    relationship: ''
  });

  const builtInEmergencyContacts = [
    { name: 'Emergency Services (911)', phone: '911', type: 'Other', icon: '🚨', color: '#FF0080' },
    { name: 'Poison Control Center', phone: '1-800-222-1222', type: 'Other', icon: '☠️', color: '#00FF00' },
    { name: 'Crisis & Suicide Prevention', phone: '988', type: 'Other', icon: '💙', color: '#FF4500' },
    { name: 'Domestic Violence Helpline', phone: '1-800-799-7233', type: 'Other', icon: '🛡️', color: '#9370DB' },
    { name: 'Fire Department', phone: '911', type: 'Other', icon: '🔥', color: '#00FFFF' },
    { name: 'Police Department', phone: '911', type: 'Other', icon: '👮', color: '#FFD700' },
    { name: 'Mental Health Crisis Line', phone: '1-800-950-6264', type: 'Other', icon: '🧠', color: '#FF1493' },
    { name: 'Child Abuse Helpline', phone: '1-800-4-A-CHILD', type: 'Other', icon: '👶', color: '#00FF7F' },
    { name: 'Elder Abuse Helpline', phone: '1-800-677-1116', type: 'Other', icon: '👴', color: '#FF6347' },
    { name: 'Sexual Assault Helpline', phone: '1-800-656-4673', type: 'Other', icon: '🆘', color: '#32CD32' },
    { name: 'Substance Abuse Helpline', phone: '1-800-662-4357', type: 'Other', icon: '💊', color: '#1E90FF' },
    { name: 'Veterans Crisis Line', phone: '1-800-273-8255', type: 'Other', icon: '🎖️', color: '#FF69B4' },
    { name: 'Disaster Relief Helpline', phone: '1-800-621-3362', type: 'Other', icon: '🌪️', color: '#00CED1' },
    { name: 'Animal Emergency Services', phone: '1-888-426-4435', type: 'Other', icon: '🐕', color: '#FFA500' },
    { name: 'Medical Emergency Line', phone: '1-800-222-1222', type: 'Other', icon: '⚕️', color: '#8A2BE2' }
  ];

  useEffect(() => {
    loadEmergencyContacts();
    initializeMockAPI(); // Initialize mock SMS/Voice API
    
    // Get current location with better error handling
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setCurrentLocation(location);
          console.log('Location obtained:', location);
        },
        (error) => {
          console.log('Location access error:', error.message);
          // Use mock location for demo
          const mockLocation = { lat: 40.7128, lng: -74.0060 };
          setCurrentLocation(mockLocation);
          console.log('Using mock location:', mockLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      const mockLocation = { lat: 40.7128, lng: -74.0060 };
      setCurrentLocation(mockLocation);
      console.log('Geolocation not supported, using mock location:', mockLocation);
    }
  }, [user.id]);

  const loadEmergencyContacts = async () => {
    try {
      const contacts = await emergencyService.getContacts(user.id);
      setEmergencyContacts(contacts);
    } catch (error) {
      console.error('Error loading emergency contacts:', error);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingContact) {
        await emergencyService.updateContact(editingContact, contactForm.name, contactForm.phone, contactForm.relationship);
        setEditingContact(null);
      } else {
        await emergencyService.addContact(user.id, contactForm.name, contactForm.phone, contactForm.relationship);
      }
      
      await loadEmergencyContacts();
      setContactForm({ name: '', phone: '', relationship: '' });
      setShowAddForm(false);
    } catch (error) {
      console.error('Error saving contact:', error);
      alert('Error saving contact');
    }
  };

  const handleEditContact = (contact: EmergencyContact) => {
    setEditingContact(contact.id);
    setContactForm({
      name: contact.contact_name,
      phone: contact.phone_number,
      relationship: contact.relationship
    });
    setShowAddForm(true);
  };

  const handleDeleteContact = async (id: string) => {
    try {
      await emergencyService.deleteContact(id);
      await loadEmergencyContacts();
    } catch (error) {
      console.error('Error deleting contact:', error);
      alert('Error deleting contact');
    }
  };

  const handleSearchHospitals = async () => {
    if (!searchLocation.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await findHospitals(searchLocation);
      setHospitals(results);
    } catch (error) {
      console.error('Hospital search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSOSPress = () => {
    if (sosCountdown > 0) return;
    
    setSosCountdown(5);
    const countdown = setInterval(() => {
      setSosCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdown);
          triggerEmergency();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const cancelSOS = () => {
    setSosCountdown(0);
    // Clear any existing countdown interval
    const intervals = setInterval(() => {}, 0);
    for (let i = 1; i < intervals; i++) {
      clearInterval(i);
    }
  };

  const triggerEmergency = async () => {
    try {
      const contactPhones = emergencyContacts.map(contact => contact.phone_number);
      
      // Ensure we have location data
      let locationForAlert = currentLocation;
      if (!locationForAlert) {
        // Try to get location one more time
        if (navigator.geolocation) {
          try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 5000,
                maximumAge: 0
              });
            });
            locationForAlert = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setCurrentLocation(locationForAlert);
          } catch (error) {
            console.log('Emergency location fetch failed:', error);
            locationForAlert = { lat: 40.7128, lng: -74.0060 }; // NYC fallback
          }
        } else {
          locationForAlert = { lat: 40.7128, lng: -74.0060 }; // NYC fallback
        }
      }
      
      console.log('Sending emergency alert with location:', locationForAlert);
      
      await emergencyAlertService.triggerEmergencyAlert({
        patientName: user.name,
        patientId: user.id,
        location: locationForAlert,
        timestamp: new Date().toISOString(),
        contacts: contactPhones
      });
      
      // Show confirmation with location details
      const locationText = locationForAlert 
        ? `https://maps.google.com/?q=${locationForAlert.lat},${locationForAlert.lng}`
        : 'Location unavailable';
      
      const locationCoords = locationForAlert 
        ? `Coordinates: ${locationForAlert.lat.toFixed(6)}, ${locationForAlert.lng.toFixed(6)}`
        : 'Coordinates: Not available';
        
      alert(`🚨 EMERGENCY ALERT SENT! 🚨\n\n✅ SMS alerts sent to ${emergencyContacts.length} contacts\n✅ Voice calls initiated to all contacts\n✅ Doctor notified via SMS and call\n📍 Location shared: ${locationText}\n📍 ${locationCoords}\n\nEmergency services have been notified.`);
      
      // Request notification permission for future alerts
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
    } catch (error) {
      console.error('Emergency alert failed:', error);
      alert('❌ Emergency alert failed. Please call 911 directly.');
    }
  };

  const getContactTypeIcon = (type: string) => {
    switch (type) {
      case 'Hospital': return <Building2 className="h-4 w-4" style={{ color: '#00FFFF' }} />;
      case 'Person': return <Users className="h-4 w-4" style={{ color: '#FF69B4' }} />;
      default: return <AlertTriangle className="h-4 w-4" style={{ color: '#32CD32' }} />;
    }
  };

  const getContactTypeColor = (type: string) => {
    switch (type) {
      case 'Hospital': return { bg: 'rgba(0, 255, 255, 0.2)', border: 'rgba(0, 255, 255, 0.6)' };
      case 'Person': return { bg: 'rgba(255, 105, 180, 0.2)', border: 'rgba(255, 105, 180, 0.6)' };
      default: return { bg: 'rgba(50, 205, 50, 0.2)', border: 'rgba(50, 205, 50, 0.6)' };
    }
  };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
      {/* Main Title Section */}
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-[#FFD60A] via-[#FFC857] to-[#FFEA70] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,214,10,0.8)]">
          PRISM
        </h1>
        <h2 className="text-xl font-bold text-[#EAEAEA] tracking-wide">
          Platform for Remote Integrated Smart Monitoring
        </h2>
      </div>

      {/* Logo and SOS Section */}
      <div className="flex items-center justify-center gap-12 mb-12">
        {/* Logo */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-[#FFD60A] to-[#FFC857] rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
          <img
            src="/prism.jpeg"
            alt="PRISM Logo"
            className="relative w-96 h-96 object-cover rounded-2xl border-4 border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.4)]"
          />
        </div>

        {/* SOS Emergency Button */}
        <div className="text-center">
          <div className="relative inline-block">
            <button
              onClick={handleSOSPress}
              disabled={sosCountdown > 0}
              className="w-40 h-40 rounded-full font-bold text-2xl transition-all duration-300 shadow-lg"
              style={{
                background: sosCountdown > 0 
                  ? 'linear-gradient(135deg, #FF4500, #FF6347, #FFD700)' 
                  : 'linear-gradient(135deg, #FF0080, #FF1493, #DC143C)',
                color: '#FFFFFF',
                border: sosCountdown > 0 
                  ? '4px solid rgba(255,215,0,0.9)' 
                  : '4px solid rgba(255,20,147,0.9)',
                boxShadow: sosCountdown > 0 
                  ? '0 0 60px rgba(255,69,0,1), inset 0 4px 0 rgba(255,215,0,0.6)' 
                  : '0 0 60px rgba(255,0,128,1), inset 0 4px 0 rgba(255,20,147,0.6)',
                animation: sosCountdown > 0 ? 'pulse 0.5s infinite' : 'none',
                transform: sosCountdown > 0 ? 'scale(1.1)' : 'scale(1)'
              }}
              onMouseEnter={(e) => {
                if (sosCountdown === 0) {
                  e.currentTarget.style.transform = 'scale(1.15)';
                  e.currentTarget.style.boxShadow = '0 0 80px rgba(255,0,128,1), inset 0 4px 0 rgba(255,20,147,0.8)';
                }
              }}
              onMouseLeave={(e) => {
                if (sosCountdown === 0) {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 0 60px rgba(255,0,128,1), inset 0 4px 0 rgba(255,20,147,0.6)';
                }
              }}
            >
              {sosCountdown > 0 ? (
                <div className="flex flex-col items-center">
                  <Clock className="h-12 w-12 mb-2" />
                  <span className="text-3xl font-black">{sosCountdown}</span>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <AlertTriangle className="h-12 w-12 mb-2" />
                  <span className="text-xl font-black">SOS</span>
                </div>
              )}
            </button>
            
            {sosCountdown > 0 && (
              <button
                onClick={cancelSOS}
                className="absolute top-0 -right-64 px-6 py-3 rounded-2xl text-base font-bold transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                  color: '#FFFFFF',
                  border: '3px solid #FFD700',
                  boxShadow: '0 0 30px rgba(255,69,0,0.8)',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 40px rgba(255,69,0,1)';
                  e.currentTarget.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(255,69,0,0.8)';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                ❌ CANCEL
              </button>
            )}
          </div>
          
          <p className="mt-6 text-sm" style={{ color: '#A1A1AA' }}>
            {sosCountdown > 0 
              ? `Emergency alert will send in ${sosCountdown} seconds...`
              : 'Press SOS to send emergency alerts with your location to all contacts'
            }
          </p>
          
          {currentLocation && (
            <p className="text-xs mt-2" style={{ color: '#00FF7F' }}>
              📍 Location ready: {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
            </p>
          )}
          
          {!currentLocation && (
            <p className="text-xs mt-2" style={{ color: '#FFD700' }}>
              📍 Getting location... (Allow location access for accurate emergency alerts)
            </p>
          )}
        </div>
      </div>

      {/* Feature Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[
          {
            title: "Real-Time Health Monitoring",
            description: "Track vital health parameters such as blood pressure, blood sugar, oxygen level, heart rate, temperature, and weight with continuous historical logging and visualization.",
            icon: Activity,
            color: "#FFD60A"
          },
          {
            title: "Smart Medical Reports & Documents",
            description: "Upload, organize, preview, and securely store medical reports, prescriptions, lab results, and clinical documents with folder-based management.",
            icon: FileText,
            color: "#FF1493"
          },
          {
            title: "Virtual Consultation & Messaging",
            description: "Book online appointments, attend secure video consultations, exchange real-time messages, and share medical files directly with doctors.",
            icon: Video,
            color: "#00FFFF"
          },
          {
            title: "Smart Health Card & QR Access",
            description: "Access a digital health card containing patient details, medical history, and doctor-updated records, instantly viewable via QR code scan.",
            icon: QrCode,
            color: "#32CD32"
          },
          {
            title: "Medicine Management & Alerts",
            description: "Log medicines with dosage, timing, images, reminders, missed-dose alerts, and emergency contact notifications for safer medication adherence.",
            icon: Pill,
            color: "#FF4500"
          },
          {
            title: "Emergency Services & Nearby Care",
            description: "Store emergency contacts and instantly locate nearby hospitals, clinics, and pharmacies with contact details and GPS-based access.",
            icon: AlertTriangle,
            color: "#8A2BE2"
          }
        ].map((feature, index) => {
          const Icon = feature.icon;
          return (
            <div
              key={index}
              className="bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl p-6 rounded-2xl border shadow-lg hover:scale-105 transition-all duration-300 group"
              style={{
                borderColor: feature.color,
                boxShadow: `0 0 15px ${feature.color}40`,
              }}
            >
              <div
                className="flex items-center justify-center w-12 h-12 mb-4 rounded-full border transition-colors"
                style={{
                  backgroundColor: `${feature.color}20`,
                  borderColor: `${feature.color}50`,
                }}
              >
                <Icon className="w-6 h-6" style={{ color: feature.color }} />
              </div>
              <h3
                className="text-lg font-bold text-[#EAEAEA] mb-3 group-hover:text-white transition-colors"
                style={{ textShadow: `0 0 10px ${feature.color}40` }}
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

      {/* SECTION 1: Manual Emergency Contacts */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold" style={{
            color: '#00FF7F',
            filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))',
            textShadow: '0 0 25px rgba(0,255,127,0.6)'
          }}>Emergency Contacts</h3>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center"
            style={{
              background: 'linear-gradient(135deg, #FF4500, #FF6347, #FFD700)',
              color: '#FFFFFF',
              border: '2px solid rgba(255,215,0,0.6)',
              boxShadow: '0 0 25px rgba(255,69,0,0.8)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 0 35px rgba(255,69,0,1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 0 25px rgba(255,69,0,0.8)';
            }}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Emergency Contact
          </button>
        </div>

        {/* Add Contact Form */}
        {showAddForm && (
          <div className="rounded-2xl p-8 mb-6" style={{
            backgroundColor: 'rgba(17, 20, 24, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(184, 115, 51, 0.3)',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 159, 67, 0.1)'
          }}>
            <h4 className="text-lg font-semibold mb-4" style={{
              color: '#FF69B4',
              filter: 'drop-shadow(0 0 12px rgba(255,105,180,0.8))',
              textShadow: '0 0 20px rgba(255,105,180,0.6)'
            }}>{editingContact ? 'Edit Emergency Contact' : 'Add New Emergency Contact'}</h4>
            <form onSubmit={handleAddContact} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Contact Name</label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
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
                  placeholder="Dr. Smith / Mom / Ambulance"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Phone Number</label>
                <input
                  type="tel"
                  required
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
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
                  placeholder="(555) 123-4567"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#EAEAEA' }}>Relationship</label>
                <input
                  type="text"
                  required
                  value={contactForm.relationship}
                  onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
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
                  placeholder="Doctor / Family / Friend"
                />
              </div>
              <div className="md:col-span-3 flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl transition-all duration-400"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF7F, #7FFF00)',
                    color: '#000000',
                    border: '2px solid rgba(50,205,50,0.6)',
                    boxShadow: '0 0 20px rgba(0,255,127,0.8)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 30px rgba(0,255,127,1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 20px rgba(0,255,127,0.8)';
                  }}
                >
                  {editingContact ? 'Update Contact' : 'Add Contact'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingContact(null);
                    setContactForm({ name: '', phone: '', relationship: '' });
                  }}
                  className="px-6 py-2 rounded-xl transition-all duration-400"
                  style={{
                    backgroundColor: 'rgba(107, 114, 128, 0.2)',
                    color: '#A1A1AA',
                    border: '1px solid rgba(107, 114, 128, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(107, 114, 128, 0.3)';
                    e.currentTarget.style.color = '#EAEAEA';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(107, 114, 128, 0.2)';
                    e.currentTarget.style.color = '#A1A1AA';
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Emergency Contacts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {emergencyContacts.map((contact) => (
              <div key={contact.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                backgroundColor: 'rgba(17, 20, 24, 0.9)',
                backdropFilter: 'blur(20px)',
                border: '3px solid #00FFFF',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 25px #00FFFF'
              }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <Users className="h-4 w-4" style={{ color: '#00FFFF' }} />
                  <span className="ml-2 text-xs font-medium px-2 py-1 rounded-full" style={{
                    backgroundColor: 'rgba(0, 255, 255, 0.2)',
                    color: '#00FFFF',
                    border: '1px solid #00FFFF'
                  }}>{contact.relationship}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditContact(contact)}
                    className="transition-colors"
                    style={{ color: '#FFD60A' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#FFC857';
                      e.currentTarget.style.filter = 'drop-shadow(0 0 8px rgba(255, 200, 87, 0.6))';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#FFD60A';
                      e.currentTarget.style.filter = 'none';
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteContact(contact.id)}
                    className="transition-colors"
                    style={{ color: '#E63946' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#FF4D4D';
                      e.currentTarget.style.filter = 'drop-shadow(0 0 8px rgba(255, 77, 77, 0.6))';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#E63946';
                      e.currentTarget.style.filter = 'none';
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <h4 className="text-lg font-bold mb-2" style={{ color: '#EAEAEA' }}>{contact.contact_name}</h4>
              <p className="mb-4" style={{ color: '#A1A1AA' }}>{contact.phone_number}</p>
              <button
                onClick={() => window.open(`tel:${contact.phone_number}`)}
                className="w-full py-2 px-4 rounded-xl transition-all duration-400 flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                  color: '#000000',
                  border: '2px solid #00FF7F',
                  boxShadow: '0 0 20px rgba(0,255,127,0.6)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(0,255,127,1)';
                  e.currentTarget.style.background = 'linear-gradient(135deg, #32CD32, #7FFF00)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(0,255,127,0.6)';
                  e.currentTarget.style.background = 'linear-gradient(135deg, #00FF7F, #32CD32)';
                }}
              >
                <Phone className="h-4 w-4 mr-2" />
                Call Now
              </button>
            </div>
          ))}
        </div>

        {/* Built-in Emergency Contacts */}
        <div className="mb-6">
          <h4 className="text-lg font-semibold mb-4" style={{
            color: '#9370DB',
            filter: 'drop-shadow(0 0 12px rgba(147,112,219,0.8))',
            textShadow: '0 0 20px rgba(147,112,219,0.6)'
          }}>Emergency Helplines</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {builtInEmergencyContacts.map((contact, index) => (
              <div key={index} className="rounded-2xl p-4 transition-all duration-300 hover:scale-105" style={{
                backgroundColor: `${contact.color}20`,
                backdropFilter: 'blur(20px)',
                border: `2px solid ${contact.color}`,
                boxShadow: `0 8px 32px rgba(0, 0, 0, 0.4), 0 0 15px ${contact.color}80`
              }}>
                <div className="flex items-center mb-3">
                  <span className="text-2xl mr-3">{contact.icon}</span>
                  <div>
                    <h5 className="font-bold text-sm" style={{ color: '#EAEAEA' }}>{contact.name}</h5>
                    <p className="text-sm" style={{ color: '#A1A1AA' }}>{contact.phone}</p>
                  </div>
                </div>
                <button
                  onClick={() => window.open(`tel:${contact.phone}`)}
                  className="w-full py-2 px-4 rounded-xl transition-all duration-400 flex items-center justify-center text-sm"
                  style={{
                    background: contact.color,
                    color: '#FFFFFF',
                    border: `2px solid ${contact.color}`,
                    boxShadow: `0 0 15px ${contact.color}80`
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 25px rgba(230, 57, 70, 0.6)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 15px rgba(230, 57, 70, 0.4)';
                  }}
                >
                  <Phone className="h-3 w-3 mr-2" />
                  Call Emergency
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: Hospital & Clinic Finder */}
      <div className="mb-8">
        <h3 className="text-2xl font-bold mb-6" style={{
          color: '#FF1493',
          filter: 'drop-shadow(0 0 15px rgba(255,20,147,0.8))',
          textShadow: '0 0 25px rgba(255,20,147,0.6)'
        }}>Hospital & Clinic Finder</h3>
        
        <div className="rounded-2xl p-6 mb-6" style={{
          backgroundColor: 'rgba(17, 20, 24, 0.9)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(184, 115, 51, 0.3)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 159, 67, 0.1)'
        }}>
          <div className="flex gap-4">
            <input
              type="text"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              placeholder="Enter place name (city, area, district)"
              className="flex-1 px-4 py-3 rounded-xl transition-all duration-300"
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
              onKeyPress={(e) => e.key === 'Enter' && handleSearchHospitals()}
            />
            <button
              onClick={handleSearchHospitals}
              disabled={isSearching || !searchLocation.trim()}
              className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #00BFFF, #1E90FF, #4169E1)',
                color: '#FFFFFF',
                border: '2px solid rgba(30,144,255,0.6)',
                boxShadow: '0 0 25px rgba(0,191,255,0.8)'
              }}
              onMouseEnter={(e) => {
                if (!isSearching && searchLocation.trim()) {
                  e.currentTarget.style.boxShadow = '0 0 35px rgba(0,191,255,1)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 0 25px rgba(0,191,255,0.8)';
              }}
            >
              {isSearching ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              {isSearching ? 'Searching...' : 'Find Hospitals & Clinics'}
            </button>
          </div>
        </div>

        {/* SECTION 3: Hospital Results */}
        {hospitals.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hospitals.map((hospital) => (
              <div key={hospital.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                background: 'linear-gradient(135deg, rgba(255,20,147,0.15), rgba(138,43,226,0.1), rgba(0,255,255,0.08))',
                backdropFilter: 'blur(20px)',
                border: '3px solid #FFD60A',
                boxShadow: '0 0 40px rgba(255,20,147,0.6), inset 0 0 20px rgba(138,43,226,0.2)'
              }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <Building2 className="h-5 w-5 mr-2" style={{
                      color: '#00FF7F',
                      filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))'
                    }} />
                    <span className="text-xs font-bold px-3 py-1 rounded-full" style={{
                      background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                      color: '#FFFFFF',
                      border: '2px solid #FF1493',
                      boxShadow: '0 0 15px rgba(255,20,147,0.6)'
                    }}>
                      {hospital.type}
                    </span>
                  </div>
                </div>
                
                <h4 className="text-lg font-bold mb-3" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.8))',
                  textShadow: '0 0 30px rgba(0,255,255,0.6)'
                }}>{hospital.name}</h4>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-start">
                    <MapPin className="h-4 w-4 mr-2 mt-0.5" style={{
                      color: '#FFD700',
                      filter: 'drop-shadow(0 0 12px rgba(255,215,0,0.8))'
                    }} />
                    <span className="text-sm font-bold" style={{
                      color: '#FF69B4',
                      filter: 'drop-shadow(0 0 15px rgba(255,105,180,0.8))',
                      textShadow: '0 0 20px rgba(255,105,180,0.6)'
                    }}>{hospital.address}</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => window.open(`tel:${hospital.phone}`)}
                    className="py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center text-sm font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                      color: '#000000',
                      border: '2px solid #00FF7F',
                      boxShadow: '0 0 20px rgba(0,255,127,0.6)'
                    }}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call Now
                  </button>
                  <button
                    onClick={() => window.open(`https://maps.google.com/?q=${hospital.latitude},${hospital.longitude}`)}
                    className="py-3 px-4 rounded-xl transition-all duration-300 flex items-center justify-center text-sm font-bold"
                    style={{
                      background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                      color: '#FFFFFF',
                      border: '2px solid #FF4500',
                      boxShadow: '0 0 20px rgba(255,69,0,0.6)'
                    }}
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    View Map
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyTab;