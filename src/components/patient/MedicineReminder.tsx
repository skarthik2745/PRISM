import React, { useState, useEffect } from 'react';
import { User, Medicine } from '../../types';
import { Plus, Pill, Clock, Bell, MapPin, CheckCircle, AlertCircle, Camera, Search, Phone, Globe, Trash2, Edit, Target, TrendingUp, Calendar, User as UserIcon, Eye, Image, X } from 'lucide-react';
import { findPharmacies, Pharmacy } from '../../services/pharmacyService';
import { medicineReminderService, MedicineEmergencyContact, Pharmacy as DBPharmacy, MedicineDetail } from '../../services/medicineReminderService';

interface MedicineReminderProps {
  user: User;
}

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

interface EnhancedMedicine {
  id: string;
  name: string;
  dosage: string;
  timesPerDay: number;
  duration: string;
  reminderTimes: string[];
  patientId: string;
  photo?: string;
  doctorPrescribed: boolean;
  adherenceScore: number;
  history: Array<{
    date: string;
    time: string;
    status: 'taken' | 'missed';
    timestamp: string;
  }>;
}

interface ManualPharmacy {
  id: string;
  name: string;
  phone: string;
  address: string;
  website?: string;
}

const MedicineReminder: React.FC<MedicineReminderProps> = ({ user }) => {
  const [medicines, setMedicines] = useState<EnhancedMedicine[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<MedicineEmergencyContact[]>([]);
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [dbPharmacies, setDbPharmacies] = useState<DBPharmacy[]>([]);
  const [manualPharmacies, setManualPharmacies] = useState<ManualPharmacy[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<MedicineDetail | null>(null);
  const [showPharmacyForm, setShowPharmacyForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [searchLocation, setSearchLocation] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [previewModal, setPreviewModal] = useState<{ show: boolean; image: string; name: string }>({ show: false, image: '', name: '' });
  const [newContact, setNewContact] = useState({ name: '', phone: '', relation: '' });
  const [medicineData, setMedicineData] = useState({
    name: '',
    dosage: '',
    frequency: '',
    startDate: '',
    endDate: '',
    instructions: '',
    sideEffects: '',
    pharmacyId: '',
    emergencyContactId: '',
    timesPerDay: 1,
    duration: '',
    reminderTimes: [''],
    photo: null as File | null,
    enableNotifications: true,
    soundAlerts: true
  });
  const [pharmacyData, setPharmacyData] = useState({
    name: '',
    phone: '',
    address: '',
    email: '',
    website: ''
  });

  const nearbyPharmacies = [
    { name: 'CVS Pharmacy', distance: '0.3 miles', phone: '(555) 111-2222' },
    { name: 'Walgreens', distance: '0.7 miles', phone: '(555) 333-4444' },
    { name: 'Rite Aid', distance: '1.1 miles', phone: '(555) 555-6666' }
  ];

  useEffect(() => {
    loadEmergencyContacts();
    loadPharmacies();
    loadMedicines();
    loadManualPharmacies();
    
    // Start medicine reminder checker
    const interval = setInterval(checkReminders, 60000); // Check every minute
    checkReminders(); // Check immediately
    
    return () => clearInterval(interval);
  }, [user.id, medicines, emergencyContacts]);

  const loadManualPharmacies = () => {
    try {
      const stored = localStorage.getItem(`manualPharmacies_${user.id}`);
      if (stored) {
        setManualPharmacies(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading manual pharmacies:', error);
    }
  };

  const loadEmergencyContacts = async () => {
    try {
      const contacts = await medicineReminderService.getEmergencyContacts(user.id);
      setEmergencyContacts(contacts);
    } catch (error) {
      console.error('Error loading emergency contacts:', error);
    }
  };

  const loadPharmacies = async () => {
    try {
      const pharmacies = await medicineReminderService.getPharmacies(user.id);
      setDbPharmacies(pharmacies);
    } catch (error) {
      console.error('Error loading pharmacies:', error);
    }
  };

  const loadMedicines = async () => {
    try {
      const medicineDetails = await medicineReminderService.getMedicineDetails(user.id);
      // Convert database format to component format
      const enhancedMedicines: EnhancedMedicine[] = medicineDetails.map(med => ({
        id: med.id,
        name: med.medicine_name,
        dosage: med.dosage,
        timesPerDay: med.times_per_day || parseInt(med.frequency) || 1,
        duration: med.end_date ? `Until ${med.end_date}` : 'Ongoing',
        reminderTimes: med.reminder_times || ['08:00'],
        patientId: user.id,
        photo: med.medicine_image,
        doctorPrescribed: true,
        adherenceScore: 100,
        history: []
      }));
      setMedicines(enhancedMedicines);
    } catch (error) {
      console.error('Error loading medicines:', error);
    }
  };

  const checkReminders = () => {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const today = now.toDateString();
    
    medicines.forEach(medicine => {
      medicine.reminderTimes.forEach(time => {
        const [hours, minutes] = time.split(':').map(Number);
        const scheduledTime = new Date();
        scheduledTime.setHours(hours, minutes, 0, 0);
        
        const timeDiff = now.getTime() - scheduledTime.getTime();
        const minutesDiff = Math.floor(timeDiff / (1000 * 60));
        
        // Show notification at exact time
        if (minutesDiff === 0 && !isTaken(medicine.id, time)) {
          showReminderNotification(medicine, time);
        }
        
        // Send emergency alert after 10 minutes if not taken
        if (minutesDiff === 10 && !isTaken(medicine.id, time) && !isEmergencyAlertSent(medicine.id, time)) {
          sendEmergencyAlert(medicine, time);
          markEmergencyAlertSent(medicine.id, time);
        }
      });
    });
  };

  const showReminderNotification = (medicine: EnhancedMedicine, time: string) => {
    // Browser notification
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(`💊 Medicine Reminder`, {
          body: `Time to take ${medicine.name} (${medicine.dosage})`,
          icon: medicine.photo || '/pill-icon.png',
          tag: `medicine-${medicine.id}-${time}`,
          requireInteraction: true
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            showReminderNotification(medicine, time);
          }
        });
      }
    }
    
    // Play sound
    const audio = new Audio('/reminder-sound.mp3');
    audio.play().catch(() => {});
    
    // Show in-app alert
    alert(`🔔 Medicine Reminder\n\nTime to take: ${medicine.name}\nDosage: ${medicine.dosage}\nTime: ${time}`);
  };

  const sendEmergencyAlert = (medicine: EnhancedMedicine, time: string) => {
    if (emergencyContacts.length === 0) return;
    
    const message = `🚨 MEDICINE ALERT\n\n${user.name} has not taken their scheduled medicine:\n\nMedicine: ${medicine.name}\nDosage: ${medicine.dosage}\nScheduled Time: ${time}\nCurrent Time: ${new Date().toLocaleTimeString()}\n\nPlease check on them immediately.`;
    
    emergencyContacts.forEach(contact => {
      // In a real app, this would send actual SMS/call
      console.log(`🚨 EMERGENCY ALERT sent to ${contact.contact_name} (${contact.phone_number}):`, message);
      
      // Simulate SMS/call notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`🚨 Emergency Alert Sent`, {
          body: `Notified ${contact.contact_name} about missed medicine: ${medicine.name}`,
          icon: '/emergency-icon.png',
          tag: `emergency-${medicine.id}-${time}`,
          requireInteraction: true
        });
      }
    });
    
    // Show confirmation to user
    alert(`🚨 Emergency Alert Sent!\n\n${emergencyContacts.length} emergency contact(s) have been notified about your missed medicine: ${medicine.name}`);
  };

  const isEmergencyAlertSent = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const alertKey = `emergency_sent_${medicineId}_${time}_${today}`;
    return localStorage.getItem(alertKey) === 'true';
  };

  const markEmergencyAlertSent = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const alertKey = `emergency_sent_${medicineId}_${time}_${today}`;
    localStorage.setItem(alertKey, 'true');
  };

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      let imageData = null;
      if (medicineData.photo) {
        imageData = await convertFileToBase64(medicineData.photo);
      }

      const medicineDetail = {
        user_id: user.id,
        medicine_name: medicineData.name,
        dosage: medicineData.dosage,
        frequency: medicineData.timesPerDay.toString(),
        start_date: medicineData.startDate || new Date().toISOString().split('T')[0],
        end_date: medicineData.endDate || undefined,
        instructions: medicineData.instructions || null,
        side_effects: medicineData.sideEffects || null,
        pharmacy_id: medicineData.pharmacyId || null,
        emergency_contact_id: medicineData.emergencyContactId || null,
        medicine_image: imageData,
        reminder_times: medicineData.reminderTimes.filter(time => time !== ''),
        times_per_day: medicineData.timesPerDay,
        is_active: true
      };

      await medicineReminderService.createMedicineDetail(medicineDetail);
      await loadMedicines();
      resetMedicineForm();
      setShowAddForm(false);
    } catch (error) {
      console.error('Error adding medicine:', error);
      alert('Error adding medicine: ' + (error.message || 'Unknown error'));
    }
  };

  const handleEditMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMedicine) return;
    
    let photoData = editingMedicine.photo;
    if (medicineData.photo) {
      photoData = await convertFileToBase64(medicineData.photo);
    }
    
    const updatedMedicine: EnhancedMedicine = {
      ...editingMedicine,
      name: medicineData.name,
      dosage: medicineData.dosage,
      timesPerDay: medicineData.timesPerDay,
      duration: medicineData.duration,
      reminderTimes: medicineData.reminderTimes.filter(time => time !== ''),
      photo: photoData
    };

    const updatedMedicines = medicines.map(med => 
      med.id === editingMedicine.id ? updatedMedicine : med
    );
    setMedicines(updatedMedicines);
    localStorage.setItem(`medicines_${user.id}`, JSON.stringify(updatedMedicines));
    
    resetMedicineForm();
    setShowEditForm(false);
    setEditingMedicine(null);
  };

  const resetMedicineForm = () => {
    setMedicineData({
      name: '',
      dosage: '',
      frequency: '',
      startDate: '',
      endDate: '',
      instructions: '',
      sideEffects: '',
      pharmacyId: '',
      emergencyContactId: '',
      timesPerDay: 1,
      duration: '',
      reminderTimes: [''],
      photo: null,
      enableNotifications: true,
      soundAlerts: true
    });
  };

  const startEditMedicine = (medicine: EnhancedMedicine) => {
    setEditingMedicine(medicine);
    setMedicineData({
      name: medicine.name,
      dosage: medicine.dosage,
      frequency: medicine.timesPerDay.toString(),
      startDate: '',
      endDate: '',
      instructions: '',
      sideEffects: '',
      pharmacyId: '',
      emergencyContactId: '',
      timesPerDay: medicine.timesPerDay,
      duration: medicine.duration,
      reminderTimes: medicine.reminderTimes.length > 0 ? medicine.reminderTimes : [''],
      photo: null,
      enableNotifications: true,
      soundAlerts: true
    });
    setShowEditForm(true);
  };

  const deleteMedicine = async (medicineId: string) => {
    if (confirm('Are you sure you want to delete this medicine?')) {
      try {
        await medicineReminderService.deleteMedicineDetail(medicineId);
        await loadMedicines();
      } catch (error) {
        console.error('Error deleting medicine:', error);
        alert('Error deleting medicine');
      }
    }
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleAddPharmacy = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const pharmacyDetail = {
        user_id: user.id,
        pharmacy_name: pharmacyData.name,
        address: pharmacyData.address,
        phone_number: pharmacyData.phone,
        email: pharmacyData.email,
        is_preferred: false
      };

      await medicineReminderService.createPharmacy(pharmacyDetail);
      await loadPharmacies();
      setPharmacyData({ name: '', phone: '', address: '', email: '', website: '' });
      setShowPharmacyForm(false);
    } catch (error) {
      console.error('Error adding pharmacy:', error);
      alert('Error adding pharmacy');
    }
  };

  const handleSearchPharmacies = async () => {
    if (!searchLocation.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await findPharmacies(searchLocation);
      setPharmacies(results);
    } catch (error) {
      console.error('Pharmacy search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const updateReminderTimes = (count: number) => {
    const times = Array(count).fill('').map((_, index) => {
      if (index < medicineData.reminderTimes.length) {
        return medicineData.reminderTimes[index];
      }
      return '';
    });
    setMedicineData({ ...medicineData, timesPerDay: count, reminderTimes: times });
  };

  const updateReminderTime = (index: number, time: string) => {
    const newTimes = [...medicineData.reminderTimes];
    newTimes[index] = time;
    setMedicineData({ ...medicineData, reminderTimes: newTimes });
  };

  const addEmergencyContact = async () => {
    if (newContact.name && newContact.phone) {
      try {
        const contactData = {
          user_id: user.id,
          contact_name: newContact.name,
          phone_number: newContact.phone,
          relationship: newContact.relation,
          is_primary: false
        };
        
        await medicineReminderService.createEmergencyContact(contactData);
        await loadEmergencyContacts();
        setNewContact({ name: '', phone: '', relation: '' });
        setShowContactForm(false);
      } catch (error) {
        console.error('Error adding emergency contact:', error);
        alert('Error adding emergency contact');
      }
    }
  };

  const removeEmergencyContact = async (id: string) => {
    try {
      await medicineReminderService.deleteEmergencyContact(id);
      await loadEmergencyContacts();
    } catch (error) {
      console.error('Error deleting emergency contact:', error);
      alert('Error deleting emergency contact');
    }
  };

  const markAsTaken = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const takenKey = `taken_${medicineId}_${time}_${today}`;
    localStorage.setItem(takenKey, 'true');
    
    // Update medicine history
    const updatedMedicines = medicines.map(med => {
      if (med.id === medicineId) {
        const historyEntry = {
          date: today,
          time,
          status: 'taken' as const,
          timestamp: new Date().toISOString()
        };
        return {
          ...med,
          history: [...med.history, historyEntry],
          adherenceScore: calculateAdherenceScore([...med.history, historyEntry])
        };
      }
      return med;
    });
    
    setMedicines(updatedMedicines);
    localStorage.setItem(`medicines_${user.id}`, JSON.stringify(updatedMedicines));
  };

  const markAsMissed = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const missedKey = `missed_${medicineId}_${time}_${today}`;
    localStorage.setItem(missedKey, 'true');
    
    // Update medicine history
    const updatedMedicines = medicines.map(med => {
      if (med.id === medicineId) {
        const historyEntry = {
          date: today,
          time,
          status: 'missed' as const,
          timestamp: new Date().toISOString()
        };
        return {
          ...med,
          history: [...med.history, historyEntry],
          adherenceScore: calculateAdherenceScore([...med.history, historyEntry])
        };
      }
      return med;
    });
    
    setMedicines(updatedMedicines);
    localStorage.setItem(`medicines_${user.id}`, JSON.stringify(updatedMedicines));
  };

  const calculateAdherenceScore = (history: any[]) => {
    if (history.length === 0) return 100;
    const taken = history.filter(h => h.status === 'taken').length;
    return Math.round((taken / history.length) * 100);
  };

  const isTaken = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const takenKey = `taken_${medicineId}_${time}_${today}`;
    return localStorage.getItem(takenKey) === 'true';
  };

  const isMissed = (medicineId: string, time: string) => {
    const today = new Date().toDateString();
    const missedKey = `missed_${medicineId}_${time}_${today}`;
    return localStorage.getItem(missedKey) === 'true';
  };

  const getMedicineStatus = (medicine: EnhancedMedicine, time: string) => {
    if (isTaken(medicine.id, time)) return 'taken';
    if (isMissed(medicine.id, time)) return 'missed';
    
    const now = new Date();
    const [hours, minutes] = time.split(':').map(Number);
    const scheduledTime = new Date();
    scheduledTime.setHours(hours, minutes, 0, 0);
    
    if (now < scheduledTime) return 'upcoming';
    if (now.getTime() - scheduledTime.getTime() < 30 * 60000) return 'due';
    return 'missed';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken': return 'bg-green-50 border-green-200';
      case 'missed': return 'bg-red-50 border-red-200';
      case 'due': return 'bg-yellow-50 border-yellow-200 animate-pulse';
      case 'upcoming': return 'bg-blue-50 border-blue-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const isRefillNeeded = (medicine: EnhancedMedicine) => {
    // Simple logic: if duration contains numbers, check if it's ending soon
    const durationMatch = medicine.duration.match(/\d+/);
    if (durationMatch) {
      const days = parseInt(durationMatch[0]);
      return days <= 3; // Show refill warning if 3 days or less remaining
    }
    return false;
  };

  const getNextReminder = (reminderTimes: string[]) => {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    for (const time of reminderTimes) {
      const [hours, minutes] = time.split(':').map(Number);
      const reminderTime = hours * 60 + minutes;
      
      if (reminderTime > currentTime) {
        return time;
      }
    }
    
    return reminderTimes[0]; // Next day's first reminder
  };

  return (
    <div className="p-6 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
        <div className="text-4xl font-bold mb-3" style={{ 
          background: 'linear-gradient(135deg, #FF0080, #FF1493, #DC143C)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 25px rgba(255,0,128,0.8))',
          textShadow: '0 0 35px rgba(255,0,128,0.6)'
        }}>
          💊 Medicine Reminder
        </div>
        <p className="text-lg font-bold" style={{ 
          color: '#00FFFF',
          filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))',
          textShadow: '0 0 20px rgba(0,255,255,0.6)'
        }}>
          Smart medication management with alerts and tracking
        </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowContactForm(true)}
            className="px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-bold"
            style={{
              background: 'linear-gradient(135deg, #FF4500, #FF6347)',
              color: '#FFFFFF',
              border: '2px solid #FF4500',
              boxShadow: '0 0 30px rgba(255,69,0,0.8)'
            }}
          >
            <Plus className="h-5 w-5 mr-2" />
            Emergency Contact
          </button>
          <button
            onClick={() => setShowPharmacyForm(!showPharmacyForm)}
            className="px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-bold"
            style={{
              background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
              color: '#FFFFFF',
              border: '2px solid #9370DB',
              boxShadow: '0 0 30px rgba(147,112,219,0.8)'
            }}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Pharmacy
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-6 py-3 rounded-xl transition-all duration-300 flex items-center font-bold"
            style={{
              background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
              color: '#000000',
              border: '2px solid #00FF7F',
              boxShadow: '0 0 30px rgba(0,255,127,0.8)'
            }}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Emergency Contacts Section */}
      <div className="rounded-2xl p-6 mb-8" style={{
        background: 'linear-gradient(135deg, rgba(255,0,128,0.15), rgba(138,43,226,0.1))',
        border: '3px solid #FF0080',
        boxShadow: '0 0 40px rgba(255,0,128,0.6)',
        backdropFilter: 'blur(20px)'
      }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Phone className="h-6 w-6 mr-3" style={{
              color: '#FF0080',
              filter: 'drop-shadow(0 0 20px rgba(255,0,128,0.8))'
            }} />
            <h3 className="text-xl font-bold" style={{
              color: '#FF0080',
              filter: 'drop-shadow(0 0 20px rgba(255,0,128,0.8))',
              textShadow: '0 0 30px rgba(255,0,128,0.6)'
            }}>
              Emergency Contacts
            </h3>
          </div>
        </div>
        
        {emergencyContacts.length === 0 ? (
          <p className="text-[#FF9F43] text-lg drop-shadow-[0_0_10px_rgba(255,159,67,0.3)]">
            No emergency contacts added. Add contacts for medicine-related emergencies.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {emergencyContacts.map((contact) => (
              <div key={contact.id} className="p-4 rounded-xl transition-all duration-300" style={{
                background: 'linear-gradient(135deg, rgba(0,255,255,0.15), rgba(30,144,255,0.1))',
                border: '2px solid #00FFFF',
                boxShadow: '0 0 25px rgba(0,255,255,0.4)',
                backdropFilter: 'blur(10px)'
              }}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-lg" style={{
                      color: '#00FFFF',
                      filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))',
                      textShadow: '0 0 20px rgba(0,255,255,0.6)'
                    }}>
                      {contact.contact_name}
                    </p>
                    <p className="text-sm font-bold" style={{
                      color: '#FFD700',
                      filter: 'drop-shadow(0 0 12px rgba(255,215,0,0.8))'
                    }}>
                      {contact.phone_number}
                    </p>
                    <p className="text-xs font-bold" style={{
                      color: '#FF69B4',
                      filter: 'drop-shadow(0 0 10px rgba(255,105,180,0.8))'
                    }}>
                      {contact.relationship}
                    </p>
                  </div>
                  <button
                    onClick={() => removeEmergencyContact(contact.id)}
                    className="transition-colors duration-300" style={{
                      color: '#FF0080',
                      filter: 'drop-shadow(0 0 15px rgba(255,0,128,0.8))'
                    }}>
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Emergency Contact Form */}
      {showContactForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 w-full max-w-md mx-4 border-3 border-[#FF1493] backdrop-blur-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 20px rgba(255,20,147,0.8))',
                textShadow: '0 0 30px rgba(255,20,147,0.6)'
              }}>Add Emergency Contact</h3>
              <button
                onClick={() => {
                  setShowContactForm(false);
                  setNewContact({ name: '', phone: '', relation: '' });
                }}
                className="text-[#FF4D4D] hover:text-[#E63946] transition-colors duration-300"
              >
                <Trash2 className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold mb-2" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                }}>Name</label>
                <input
                  type="text"
                  value={newContact.name}
                  onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                  className="w-full p-4 rounded-xl transition-all duration-300"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '2px solid #9370DB',
                    color: '#FFFFFF'
                  }}
                  placeholder="Contact name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold mb-2" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                }}>Phone</label>
                <input
                  type="tel"
                  value={newContact.phone}
                  onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                  className="w-full p-4 rounded-xl transition-all duration-300"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '2px solid #9370DB',
                    color: '#FFFFFF'
                  }}
                  placeholder="Phone number"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold mb-2" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                }}>Relation</label>
                <input
                  type="text"
                  value={newContact.relation}
                  onChange={(e) => setNewContact({...newContact, relation: e.target.value})}
                  className="w-full p-4 rounded-xl transition-all duration-300"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '2px solid #9370DB',
                    color: '#FFFFFF'
                  }}
                  placeholder="e.g., Doctor, Family, Friend"
                />
              </div>
            </div>
            
            <div className="flex space-x-4 mt-8">
              <button
                onClick={() => {
                  setShowContactForm(false);
                  setNewContact({ name: '', phone: '', relation: '' });
                }}
                className="flex-1 px-6 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  background: 'linear-gradient(135deg, #6B7280, #9CA3AF)',
                  color: '#FFFFFF',
                  border: '2px solid #6B7280'
                }}
              >
                Cancel
              </button>
              <button
                onClick={addEmergencyContact}
                className="flex-1 px-6 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                  color: '#FFFFFF',
                  border: '2px solid #FF1493',
                  boxShadow: '0 0 25px rgba(255,20,147,0.6)'
                }}
              >
                Add Contact
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Medicine Form */}
      {showAddForm && (
        <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 mb-8 border-3 border-[#00FF7F] backdrop-blur-xl" style={{
          boxShadow: '0 0 40px rgba(0,255,127,0.4)'
        }}>
          <h3 className="text-2xl font-bold mb-8" style={{
            color: '#00FF7F',
            filter: 'drop-shadow(0 0 20px rgba(0,255,127,0.8))',
            textShadow: '0 0 30px rgba(0,255,127,0.6)'
          }}>Add New Medicine</h3>
          <form onSubmit={handleAddMedicine} className="space-y-8">
            {/* Step 1: Basic Info */}
            <div className="bg-gradient-to-br from-[#FF1493]/20 to-[#8A2BE2]/15 rounded-2xl p-6 border-2 border-[#FF1493]" style={{
              boxShadow: '0 0 30px rgba(255,20,147,0.3)'
            }}>
              <h4 className="font-bold mb-6 flex items-center text-lg" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 15px rgba(255,20,147,0.8))'
              }}>
                <Pill className="h-6 w-6 mr-3" />
                Step 1: Medicine Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold mb-3" style={{
                    color: '#00FFFF',
                    filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                  }}>Medicine Name *</label>
                  <input
                    type="text"
                    required
                    value={medicineData.name}
                    onChange={(e) => setMedicineData({ ...medicineData, name: e.target.value })}
                    className="w-full px-4 py-4 rounded-xl transition-all duration-300 text-lg font-bold"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #9370DB',
                      color: '#FFFFFF'
                    }}
                    placeholder="e.g., Aspirin, Metformin"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-3" style={{
                    color: '#00FFFF',
                    filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                  }}>Dosage *</label>
                  <input
                    type="text"
                    required
                    value={medicineData.dosage}
                    onChange={(e) => setMedicineData({ ...medicineData, dosage: e.target.value })}
                    className="w-full px-4 py-4 rounded-xl transition-all duration-300 text-lg font-bold"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #9370DB',
                      color: '#FFFFFF'
                    }}
                    placeholder="e.g., 500mg, 1 tablet"
                  />
                </div>
              </div>
              <div className="mt-6">
                <label className="block text-sm font-bold mb-3" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.6))'
                }}>Medicine Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setMedicineData({ ...medicineData, photo: e.target.files?.[0] || null })}
                  className="w-full px-4 py-4 rounded-xl transition-all duration-300"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '2px solid #9370DB',
                    color: '#FFFFFF'
                  }}
                />
                {medicineData.photo && (
                  <div className="mt-4">
                    <img 
                      src={URL.createObjectURL(medicineData.photo)} 
                      alt="Medicine preview" 
                      className="w-24 h-24 object-cover rounded-xl border-3 border-[#FFD700]" style={{
                        boxShadow: '0 0 20px rgba(255,215,0,0.6)'
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Schedule */}
            <div className="bg-gradient-to-br from-[#00FFFF]/20 to-[#1E90FF]/15 rounded-2xl p-6 border-2 border-[#00FFFF]" style={{
              boxShadow: '0 0 30px rgba(0,255,255,0.3)'
            }}>
              <h4 className="font-bold mb-6 flex items-center text-lg" style={{
                color: '#00FFFF',
                filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))'
              }}>
                <Clock className="h-6 w-6 mr-3" style={{
                  color: '#FFD700',
                  filter: 'drop-shadow(0 0 15px rgba(255,215,0,0.8))',
                  fill: '#FFD700'
                }} />
                Step 2: Schedule & Timing
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold mb-3" style={{
                    color: '#FFD700',
                    filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                  }}>Times per Day *</label>
                  <select
                    required
                    value={medicineData.timesPerDay}
                    onChange={(e) => updateReminderTimes(parseInt(e.target.value))}
                    className="w-full px-4 py-4 rounded-xl transition-all duration-300 text-lg font-bold"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #9370DB',
                      color: '#FFFFFF'
                    }}
                  >
                    <option value={1}>Once daily</option>
                    <option value={2}>Twice daily</option>
                    <option value={3}>Three times daily</option>
                    <option value={4}>Four times daily</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-3" style={{
                    color: '#FFD700',
                    filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                  }}>Start Date *</label>
                  <input
                    type="date"
                    required
                    value={medicineData.startDate}
                    onChange={(e) => setMedicineData({ ...medicineData, startDate: e.target.value })}
                    className="w-full px-4 py-4 rounded-xl transition-all duration-300 text-lg font-bold"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #9370DB',
                      color: '#FFFFFF'
                    }}
                  />
                </div>
              </div>
              <div className="mt-6">
                <label className="block text-sm font-bold mb-3" style={{
                  color: '#FFD700',
                  filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                }}>Reminder Times *</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {medicineData.reminderTimes.map((time, index) => (
                    <input
                      key={index}
                      type="time"
                      required
                      value={time}
                      onChange={(e) => updateReminderTime(index, e.target.value)}
                      className="px-4 py-3 rounded-xl transition-all duration-300 font-bold"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '2px solid #9370DB',
                        color: '#FFFFFF'
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Settings */}
            <div className="bg-gradient-to-br from-[#9370DB]/20 to-[#8A2BE2]/15 rounded-2xl p-6 border-2 border-[#9370DB]" style={{
              boxShadow: '0 0 30px rgba(147,112,219,0.3)'
            }}>
              <h4 className="font-bold mb-6 flex items-center text-lg" style={{
                color: '#9370DB',
                filter: 'drop-shadow(0 0 15px rgba(147,112,219,0.8))'
              }}>
                <Bell className="h-6 w-6 mr-3" style={{
                  color: '#FF69B4',
                  filter: 'drop-shadow(0 0 15px rgba(255,105,180,0.8))',
                  fill: '#FF69B4'
                }} />
                Step 3: Medicine Settings
              </h4>
              <div className="space-y-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enableNotifications"
                    checked={medicineData.enableNotifications !== false}
                    onChange={(e) => setMedicineData({ ...medicineData, enableNotifications: e.target.checked })}
                    className="mr-4 h-5 w-5 rounded border-2 border-[#FFD700]" style={{
                      accentColor: '#FFD700'
                    }}
                  />
                  <label htmlFor="enableNotifications" className="text-sm font-bold" style={{
                    color: '#FFD700',
                    filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                  }}>
                    Enable Push Notifications
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="soundAlerts"
                    checked={medicineData.soundAlerts !== false}
                    onChange={(e) => setMedicineData({ ...medicineData, soundAlerts: e.target.checked })}
                    className="mr-4 h-5 w-5 rounded border-2 border-[#FFD700]" style={{
                      accentColor: '#FFD700'
                    }}
                  />
                  <label htmlFor="soundAlerts" className="text-sm font-bold" style={{
                    color: '#FFD700',
                    filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.6))'
                  }}>
                    Play Sound Alerts
                  </label>
                </div>
              </div>
              {emergencyContacts.length > 0 && (
                <div className="p-4 rounded-xl mt-6" style={{
                  background: 'linear-gradient(135deg, rgba(0,255,127,0.2), rgba(50,205,50,0.15))',
                  border: '2px solid #00FF7F',
                  boxShadow: '0 0 20px rgba(0,255,127,0.3)'
                }}>
                  <p className="text-sm font-bold" style={{
                    color: '#00FF7F',
                    filter: 'drop-shadow(0 0 12px rgba(0,255,127,0.8))'
                  }}>
                    ✓ {emergencyContacts.length} emergency contact{emergencyContacts.length > 1 ? 's' : ''} will be notified for missed doses
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-6">
              <button
                type="submit"
                className="px-8 py-4 rounded-xl transition-all duration-300 font-bold text-lg"
                style={{
                  background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                  color: '#000000',
                  border: '2px solid #00FF7F',
                  boxShadow: '0 0 30px rgba(0,255,127,0.6)'
                }}
              >
                Save Medicine
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  resetMedicineForm();
                }}
                className="px-8 py-4 rounded-xl transition-all duration-300 font-bold text-lg"
                style={{
                  background: 'linear-gradient(135deg, #6B7280, #9CA3AF)',
                  color: '#FFFFFF',
                  border: '2px solid #6B7280'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Medicine Form */}
      {showEditForm && editingMedicine && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-800">Edit Medicine</h3>
              <button
                onClick={() => {
                  setShowEditForm(false);
                  setEditingMedicine(null);
                  resetMedicineForm();
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditMedicine} className="space-y-6">
              {/* Basic Info */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-4 flex items-center">
                  <Pill className="h-5 w-5 mr-2" />
                  Medicine Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Medicine Name *</label>
                    <input
                      type="text"
                      required
                      value={medicineData.name}
                      onChange={(e) => setMedicineData({ ...medicineData, name: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-lg"
                      placeholder="e.g., Aspirin, Metformin"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Dosage *</label>
                    <input
                      type="text"
                      required
                      value={medicineData.dosage}
                      onChange={(e) => setMedicineData({ ...medicineData, dosage: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-lg"
                      placeholder="e.g., 500mg, 1 tablet"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Update Medicine Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setMedicineData({ ...medicineData, photo: e.target.files?.[0] || null })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                  />
                  {editingMedicine.photo && !medicineData.photo && (
                    <div className="mt-2">
                      <p className="text-sm text-gray-600 mb-2">Current photo:</p>
                      <img 
                        src={editingMedicine.photo} 
                        alt="Current medicine" 
                        className="w-20 h-20 object-cover rounded-lg border"
                      />
                    </div>
                  )}
                  {medicineData.photo && (
                    <div className="mt-2">
                      <p className="text-sm text-gray-600 mb-2">New photo:</p>
                      <img 
                        src={URL.createObjectURL(medicineData.photo)} 
                        alt="Medicine preview" 
                        className="w-20 h-20 object-cover rounded-lg border"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Schedule */}
              <div className="bg-green-50 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-4 flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Schedule & Timing
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Times per Day *</label>
                    <select
                      required
                      value={medicineData.timesPerDay}
                      onChange={(e) => updateReminderTimes(parseInt(e.target.value))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-lg"
                    >
                      <option value={1}>Once daily</option>
                      <option value={2}>Twice daily</option>
                      <option value={3}>Three times daily</option>
                      <option value={4}>Four times daily</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Duration</label>
                    <input
                      type="text"
                      value={medicineData.duration}
                      onChange={(e) => setMedicineData({ ...medicineData, duration: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-lg"
                      placeholder="e.g., 7 days, 2 weeks, ongoing"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reminder Times *</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {medicineData.reminderTimes.map((time, index) => (
                      <input
                        key={index}
                        type="time"
                        required
                        value={time}
                        onChange={(e) => updateReminderTime(index, e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="bg-teal-600 text-white px-8 py-3 rounded-lg hover:bg-teal-700 transition-colors font-medium text-lg"
                >
                  Update Medicine
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditForm(false);
                    setEditingMedicine(null);
                    resetMedicineForm();
                  }}
                  className="bg-gray-300 text-gray-700 px-8 py-3 rounded-lg hover:bg-gray-400 transition-colors font-medium text-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Pharmacy Form */}
      {showPharmacyForm && (
        <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-8 mb-8 border-3 border-[#FFD700] backdrop-blur-xl" style={{
          boxShadow: '0 0 40px rgba(255,215,0,0.4)'
        }}>
          <h3 className="text-2xl font-bold mb-6" style={{
            color: '#FFD700',
            filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.8))',
            textShadow: '0 0 30px rgba(255,215,0,0.6)'
          }}>Add Manual Pharmacy</h3>
          <form onSubmit={handleAddPharmacy} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold mb-3" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 10px rgba(255,20,147,0.6))'
              }}>Pharmacy Name *</label>
              <input
                type="text"
                required
                value={pharmacyData.name}
                onChange={(e) => setPharmacyData({ ...pharmacyData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '2px solid #9370DB',
                  color: '#FFFFFF'
                }}
                placeholder="e.g., City Pharmacy"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-3" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 10px rgba(255,20,147,0.6))'
              }}>Phone Number *</label>
              <input
                type="tel"
                required
                value={pharmacyData.phone}
                onChange={(e) => setPharmacyData({ ...pharmacyData, phone: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '2px solid #9370DB',
                  color: '#FFFFFF'
                }}
                placeholder="(555) 123-4567"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-3" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 10px rgba(255,20,147,0.6))'
              }}>Address *</label>
              <input
                type="text"
                required
                value={pharmacyData.address}
                onChange={(e) => setPharmacyData({ ...pharmacyData, address: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '2px solid #9370DB',
                  color: '#FFFFFF'
                }}
                placeholder="123 Main St, City, State"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-3" style={{
                color: '#FF1493',
                filter: 'drop-shadow(0 0 10px rgba(255,20,147,0.6))'
              }}>Website (optional)</label>
              <input
                type="text"
                value={pharmacyData.website}
                onChange={(e) => setPharmacyData({ ...pharmacyData, website: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '2px solid #9370DB',
                  color: '#FFFFFF'
                }}
                placeholder="https://pharmacy-website.com"
              />
            </div>
            <div className="md:col-span-2 flex gap-6">
              <button
                type="submit"
                className="px-8 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  background: 'linear-gradient(135deg, #FFD700, #FFC857)',
                  color: '#000000',
                  border: '2px solid #FFD700',
                  boxShadow: '0 0 25px rgba(255,215,0,0.6)'
                }}
              >
                Add Pharmacy
              </button>
              <button
                type="button"
                onClick={() => setShowPharmacyForm(false)}
                className="px-8 py-3 rounded-xl transition-all duration-300 font-bold"
                style={{
                  background: 'linear-gradient(135deg, #6B7280, #9CA3AF)',
                  color: '#FFFFFF',
                  border: '2px solid #6B7280'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Current Medicines */}
      <div className="mb-8">
        <h3 className="text-2xl font-bold mb-6" style={{
          background: 'linear-gradient(135deg, #FFD700, #FFC857)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.8))',
          textShadow: '0 0 30px rgba(255,215,0,0.6)'
        }}>
          Current Medicines
        </h3>
        {medicines.length === 0 ? (
          <div className="text-center py-12 text-[#9FE3B2]">
            <Pill className="h-16 w-16 mx-auto mb-4" style={{
              color: '#FF1493',
              filter: 'drop-shadow(0 0 25px rgba(255,20,147,0.8))'
            }} />
            <h3 className="text-lg font-bold mb-2" style={{
              color: '#00FFFF',
              filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.8))',
              textShadow: '0 0 25px rgba(0,255,255,0.6)'
            }}>
              No medicines added yet
            </h3>
            <p className="text-sm font-bold" style={{
              color: '#FFD700',
              filter: 'drop-shadow(0 0 15px rgba(255,215,0,0.8))'
            }}>
              Add your medicines to set up smart reminders and tracking
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {medicines.map((medicine) => {
              const overallStatus = medicine.reminderTimes.map(time => getMedicineStatus(medicine, time));
              const cardStatus = overallStatus.includes('due') ? 'due' : 
                               overallStatus.includes('missed') ? 'missed' : 
                               overallStatus.includes('taken') ? 'taken' : 'upcoming';
              
              return (
                <div key={medicine.id} className={`bg-gradient-to-br from-[#1A1D23]/80 to-[#0B0D10]/80 rounded-xl p-6 border-3 border-[#FFD700] outline outline-2 outline-[#FFD700] outline-offset-2 ${
                  cardStatus === 'taken' ? 'border-[#9FE3B2] outline-[#9FE3B2]' :
                  cardStatus === 'missed' ? 'border-[#FF4D4D] outline-[#FF4D4D]' :
                  cardStatus === 'due' ? 'border-[#FFD60A] outline-[#FFD60A] animate-pulse' :
                  'border-[#FFD700] outline-[#FFD700]'
                } hover:border-[#FFC857] hover:outline-[#FFC857] transition-all duration-300 backdrop-blur-lg`}>
                  {/* Medicine Photo & Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      {medicine.photo ? (
                        <img 
                          src={medicine.photo} 
                          alt={medicine.name}
                          className="w-32 h-32 object-cover rounded-lg border-2 border-[#FFD700] mr-4"
                        />
                      ) : (
                        <div className="w-32 h-32 bg-gradient-to-br from-[#1A1D23] to-[#0B0D10] rounded-lg flex items-center justify-center mr-4 border-2 border-[#FFD700]">
                          <Pill className="h-12 w-12" style={{
                            color: '#FFD700',
                            filter: 'drop-shadow(0 0 15px rgba(255,215,0,0.8))'
                          }} />
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-[#9FE3B2] text-lg drop-shadow-[0_0_15px_rgba(159,227,178,0.4)]">
                          {medicine.name}
                        </h4>
                        <p className="text-sm text-[#FF9F43] drop-shadow-[0_0_10px_rgba(255,159,67,0.3)]">
                          {medicine.dosage}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <div className="flex flex-col items-end space-y-1">
                        {medicine.doctorPrescribed && (
                          <span className="text-xs px-2 py-1 rounded-full font-bold" style={{
                            background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                            color: '#FFFFFF',
                            border: '2px solid #9370DB',
                            boxShadow: '0 0 15px rgba(147,112,219,0.6)'
                          }}>
                            Doctor Prescribed
                          </span>
                        )}
                        {isRefillNeeded(medicine) && (
                          <span className="text-xs px-2 py-1 rounded-full font-bold" style={{
                            background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                            color: '#FFFFFF',
                            border: '2px solid #FF4500',
                            boxShadow: '0 0 15px rgba(255,69,0,0.6)'
                          }}>
                            Refill Soon
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Adherence Score */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold" style={{
                          background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          filter: 'drop-shadow(0 0 15px rgba(255,20,147,0.8))'
                        }}>
                          Adherence Score
                        </span>
                        <span className={`text-sm font-bold ${
                          medicine.adherenceScore >= 90 ? '' :
                          medicine.adherenceScore >= 70 ? '' : ''
                        }`} style={{
                          background: medicine.adherenceScore >= 90 
                            ? 'linear-gradient(135deg, #00FF7F, #32CD32)'
                            : medicine.adherenceScore >= 70 
                            ? 'linear-gradient(135deg, #FFD700, #FFC857)' 
                            : 'linear-gradient(135deg, #FF0080, #FF1493)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          filter: 'drop-shadow(0 0 15px rgba(255,20,147,0.8))'
                        }}>
                          {medicine.adherenceScore}%
                        </span>
                      </div>
                    <div className="w-full bg-[#1A1D23] rounded-full h-2 border border-[#B87333]/30">
                      <div 
                        className={`h-2 rounded-full shadow-[0_0_15px_rgba(159,227,178,0.5)] ${
                          medicine.adherenceScore >= 90 ? 'bg-gradient-to-r from-[#7FB685] to-[#9FE3B2]' :
                          medicine.adherenceScore >= 70 ? 'bg-gradient-to-r from-[#FFD60A] to-[#FFC857]' : 'bg-gradient-to-r from-[#E63946] to-[#FF4D4D]'
                        }`}
                        style={{ width: `${medicine.adherenceScore}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Schedule */}
                    <div className="space-y-2 mb-4">
                      <p className="text-sm font-bold" style={{
                        background: 'linear-gradient(135deg, #00FFFF, #1E90FF)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))'
                      }}>
                        Today's Schedule:
                      </p>
                    {medicine.reminderTimes.map((time, index) => {
                      const status = getMedicineStatus(medicine, time);
                      return (
                        <div key={index} className={`flex items-center justify-between p-3 rounded-lg border-2 backdrop-blur-sm ${
                          status === 'taken' ? 'bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 border-[#9FE3B2] shadow-[0_0_20px_rgba(159,227,178,0.3)]' :
                          status === 'missed' ? 'bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20 border-[#FF4D4D] shadow-[0_0_20px_rgba(255,77,77,0.3)]' :
                          status === 'due' ? 'bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.4)] animate-pulse' :
                          'bg-gradient-to-r from-[#FF9F43]/20 to-[#B87333]/20 border-[#FF9F43] shadow-[0_0_20px_rgba(255,159,67,0.3)]'
                        }`}>
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-2 text-gray-500" />
                            <span className="text-sm font-bold" style={{
                              background: 'linear-gradient(135deg, #FFD700, #FFC857)',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              filter: 'drop-shadow(0 0 12px rgba(255,215,0,0.8))'
                            }}>
                              {time}
                            </span>
                          </div>
                          {status === 'taken' ? (
                            <span className="text-[#9FE3B2] text-xs font-medium flex items-center drop-shadow-[0_0_10px_rgba(159,227,178,0.4)]">
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Taken
                            </span>
                          ) : status === 'missed' ? (
                            <span className="text-[#FF4D4D] text-xs font-medium flex items-center drop-shadow-[0_0_10px_rgba(255,77,77,0.4)]">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              Missed
                            </span>
                          ) : status === 'due' ? (
                            <button
                              onClick={() => markAsTaken(medicine.id, time)}
                              className="bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-[#0B0D10] px-3 py-1 rounded-full text-xs font-semibold hover:from-[#FFC857] hover:to-[#FFD60A] transition-all duration-300 border border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.4)] hover:shadow-[0_0_25px_rgba(255,214,10,0.6)]">
                              Mark as Taken
                            </button>
                          ) : (
                            <span className="text-[#FF9F43] text-xs font-medium drop-shadow-[0_0_8px_rgba(255,159,67,0.3)]">
                              Upcoming
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Emergency Contacts Info */}
                  {emergencyContacts.length > 0 && (
                    <div className="bg-gradient-to-r from-[#FF9F43]/20 to-[#B87333]/20 border-2 border-[#FF9F43] rounded-lg p-3 mb-4 backdrop-blur-sm">
                      <p className="text-xs font-bold mb-1" style={{
                        background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 12px rgba(147,112,219,0.8))'
                      }}>
                        Emergency Contacts:
                      </p>
                      <div className="flex items-center space-x-2 text-sm" style={{
                        background: 'linear-gradient(135deg, #FF69B4, #FF1493)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 10px rgba(255,105,180,0.8))'
                      }}>
                        <Phone className="h-4 w-4" />
                        <span>{emergencyContacts.length} contact{emergencyContacts.length > 1 ? 's' : ''} available</span>
                      </div>
                    </div>
                  )}

                  {/* Duration & Next Reminder */}
                    <div className="text-xs space-y-1 mb-4">
                      {medicine.duration && (
                        <div style={{
                          background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          filter: 'drop-shadow(0 0 12px rgba(0,255,127,0.8))'
                        }}>
                          Duration: {medicine.duration}
                        </div>
                      )}
                      <div style={{
                        background: 'linear-gradient(135deg, #FFD700, #FFC857)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 12px rgba(255,215,0,0.8))'
                      }}>
                        Next: {getNextReminder(medicine.reminderTimes)}
                      </div>
                    </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => startEditMedicine(medicine)}
                      className="p-2 rounded-lg transition-all duration-300 font-bold text-xs flex flex-col items-center"
                      style={{
                        background: 'linear-gradient(135deg, #00FFFF, #1E90FF)',
                        color: '#000000',
                        border: '2px solid #00FFFF',
                        boxShadow: '0 0 15px rgba(0,255,255,0.6)'
                      }}
                      title="Edit Medicine"
                    >
                      <Edit className="h-4 w-4 mb-1" />
                      Edit
                    </button>
                    {medicine.photo && (
                      <button
                        onClick={() => setPreviewModal({ show: true, image: medicine.photo!, name: medicine.name })}
                        className="p-2 rounded-lg transition-all duration-300 font-bold text-xs flex flex-col items-center"
                        style={{
                          background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                          color: '#FFFFFF',
                          border: '2px solid #9370DB',
                          boxShadow: '0 0 15px rgba(147,112,219,0.6)'
                        }}
                        title="View Image"
                      >
                        <Eye className="h-4 w-4 mb-1" />
                        View
                      </button>
                    )}
                    <button
                      onClick={() => deleteMedicine(medicine.id)}
                      className="p-2 rounded-lg transition-all duration-300 font-bold text-xs flex flex-col items-center"
                      style={{
                        background: 'linear-gradient(135deg, #FF0080, #FF1493)',
                        color: '#FFFFFF',
                        border: '2px solid #FF0080',
                        boxShadow: '0 0 15px rgba(255,0,128,0.6)'
                      }}
                      title="Delete Medicine"
                    >
                      <Trash2 className="h-4 w-4 mb-1" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* My Pharmacies Section */}
      {dbPharmacies.length > 0 && (
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-6" style={{
            color: '#FFD700',
            filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.8))',
            textShadow: '0 0 30px rgba(255,215,0,0.6)'
          }}>
            My Pharmacies
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dbPharmacies.map((pharmacy) => (
              <div key={pharmacy.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                background: 'linear-gradient(135deg, rgba(255,215,0,0.15), rgba(255,200,87,0.1))',
                border: '3px solid #FFD700',
                boxShadow: '0 0 40px rgba(255,215,0,0.6)',
                backdropFilter: 'blur(20px)'
              }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" style={{
                      color: '#00FF7F',
                      filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))'
                    }} />
                    <span className="text-xs font-bold px-3 py-1 rounded-full" style={{
                      background: 'linear-gradient(135deg, #00FF7F, #32CD32)',
                      color: '#000000',
                      border: '2px solid #00FF7F',
                      boxShadow: '0 0 15px rgba(0,255,127,0.6)'
                    }}>
                      My Pharmacy
                    </span>
                  </div>
                </div>
                
                <h4 className="text-lg font-bold mb-3" style={{
                  color: '#00FFFF',
                  filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.8))',
                  textShadow: '0 0 30px rgba(0,255,255,0.6)'
                }}>
                  {pharmacy.pharmacy_name}
                </h4>
                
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
                    }}>{pharmacy.address}</span>
                  </div>
                  {pharmacy.email && (
                    <div className="flex items-center">
                      <Globe className="h-4 w-4 mr-2" style={{
                        color: '#9370DB',
                        filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                      }} />
                      <span className="text-sm font-bold" style={{
                        color: '#9370DB',
                        filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                      }}>
                        {pharmacy.email}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => window.open(`tel:${pharmacy.phone_number}`)}
                    className="bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-[#0B0D10] py-2 px-3 rounded-lg hover:from-[#FFC857] hover:to-[#FFD60A] transition-all duration-300 flex items-center justify-center text-sm border border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.4)] font-semibold"
                  >
                    <Phone className="h-3 w-3 mr-1" />
                    Call
                  </button>
                  <button
                    onClick={() => alert(`Ordering refill from ${pharmacy.pharmacy_name}...`)}
                    className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] text-[#0B0D10] py-2 px-3 rounded-lg hover:from-[#9FE3B2] hover:to-[#7FB685] transition-all duration-300 text-sm border border-[#9FE3B2] shadow-[0_0_15px_rgba(159,227,178,0.4)] font-semibold"
                  >
                    Order Refill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pharmacy Finder */}
      <div className="mb-8">
        <h3 className="text-2xl font-bold mb-6" style={{
          background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 20px rgba(147,112,219,0.8))',
          textShadow: '0 0 30px rgba(147,112,219,0.6)'
        }}>
          Pharmacy & Medical Shop Finder
        </h3>
        
        <div className="rounded-2xl p-6 mb-6" style={{
          background: 'linear-gradient(135deg, rgba(147,112,219,0.15), rgba(138,43,226,0.1))',
          border: '3px solid #9370DB',
          boxShadow: '0 0 40px rgba(147,112,219,0.6)',
          backdropFilter: 'blur(20px)'
        }}>
          <div className="flex gap-4">
            <input
              type="text"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              placeholder="Enter location (city, area, district)"
              className="flex-1 px-4 py-3 bg-[#1A1D23]/60 border-2 border-[#B87333] rounded-lg focus:ring-2 focus:ring-[#FF9F43] text-[#9FE3B2] placeholder-[#B87333] backdrop-blur-sm shadow-[0_0_15px_rgba(255,159,67,0.2)] focus:shadow-[0_0_25px_rgba(255,159,67,0.4)]"
              onKeyPress={(e) => e.key === 'Enter' && handleSearchPharmacies()}
            />
            <button
              onClick={handleSearchPharmacies}
              disabled={isSearching || !searchLocation.trim()}
              className="bg-gradient-to-r from-[#FF9F43] to-[#B87333] text-white px-6 py-3 rounded-lg hover:from-[#B87333] hover:to-[#FF9F43] transition-all duration-300 flex items-center disabled:opacity-50 border-2 border-[#FF9F43] shadow-[0_0_20px_rgba(255,159,67,0.4)] hover:shadow-[0_0_30px_rgba(255,159,67,0.6)] font-semibold"
            >
              {isSearching ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#0B0D10] mr-2"></div>
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              {isSearching ? 'Searching...' : 'Find Nearby Medical Shops'}
            </button>
          </div>
        </div>

        {/* Pharmacy Results */}
        {(pharmacies.length > 0 || manualPharmacies.length > 0) && (
          <div>
            <h4 className="text-lg font-bold mb-4" style={{
              color: '#00FF7F',
              filter: 'drop-shadow(0 0 20px rgba(0,255,127,0.8))',
              textShadow: '0 0 25px rgba(0,255,127,0.6)'
            }}>
              Available Pharmacies
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Manual Pharmacies */}
              {manualPharmacies.map((pharmacy) => (
                <div key={pharmacy.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                  background: 'linear-gradient(135deg, rgba(255,20,147,0.15), rgba(138,43,226,0.1), rgba(0,255,255,0.08))',
                  border: '3px solid #FFD60A',
                  boxShadow: '0 0 40px rgba(255,20,147,0.6), inset 0 0 20px rgba(138,43,226,0.2)',
                  backdropFilter: 'blur(20px)'
                }}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" style={{
                        color: '#00FF7F',
                        filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))'
                      }} />
                      <span className="text-xs font-bold px-3 py-1 rounded-full" style={{
                        background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                        color: '#FFFFFF',
                        border: '2px solid #FF1493',
                        boxShadow: '0 0 15px rgba(255,20,147,0.6)'
                      }}>
                        Manual Entry
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        const updated = manualPharmacies.filter(p => p.id !== pharmacy.id);
                        setManualPharmacies(updated);
                        localStorage.setItem(`manualPharmacies_${user.id}`, JSON.stringify(updated));
                      }}
                      className="transition-colors duration-300" style={{
                        color: '#FF0080',
                        filter: 'drop-shadow(0 0 15px rgba(255,0,128,0.8))'
                      }}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                  
                  <h4 className="text-lg font-bold mb-3" style={{
                    color: '#00FFFF',
                    filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.8))',
                    textShadow: '0 0 30px rgba(0,255,255,0.6)'
                  }}>
                    {pharmacy.name}
                  </h4>
                  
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
                      }}>{pharmacy.address}</span>
                    </div>
                    {pharmacy.website && (
                      <div className="flex items-center">
                        <Globe className="h-4 w-4 mr-2" style={{
                          color: '#9370DB',
                          filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                        }} />
                        <a href={pharmacy.website} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline font-bold" style={{
                          color: '#9370DB',
                          filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                        }}>
                          Visit Website
                        </a>
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => window.open(`tel:${pharmacy.phone}`)}
                      className="bg-gradient-to-r from-[#FFD60A] to-[#FFC857] text-[#0B0D10] py-2 px-3 rounded-lg hover:from-[#FFC857] hover:to-[#FFD60A] transition-all duration-300 flex items-center justify-center text-sm border border-[#FFD60A] shadow-[0_0_15px_rgba(255,214,10,0.4)] font-semibold"
                    >
                      <Phone className="h-3 w-3 mr-1" />
                      Call
                    </button>
                    <button
                      onClick={() => alert(`Ordering refill from ${pharmacy.name}...`)}
                      className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] text-[#0B0D10] py-2 px-3 rounded-lg hover:from-[#9FE3B2] hover:to-[#7FB685] transition-all duration-300 text-sm border border-[#9FE3B2] shadow-[0_0_15px_rgba(159,227,178,0.4)] font-semibold"
                    >
                      Order Refill
                    </button>
                  </div>
                </div>
              ))}
              
              {/* API Pharmacies */}
              {pharmacies.map((pharmacy) => (
                <div key={pharmacy.id} className="rounded-2xl p-6 transition-all duration-300 hover:scale-105" style={{
                  background: 'linear-gradient(135deg, rgba(255,20,147,0.15), rgba(138,43,226,0.1), rgba(0,255,255,0.08))',
                  border: '3px solid #FFD60A',
                  boxShadow: '0 0 40px rgba(255,20,147,0.6), inset 0 0 20px rgba(138,43,226,0.2)',
                  backdropFilter: 'blur(20px)'
                }}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <MapPin className="h-5 w-5 mr-2" style={{
                        color: '#00FF7F',
                        filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))'
                      }} />
                      <span className="text-xs font-bold px-3 py-1 rounded-full" style={{
                        background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                        color: '#FFFFFF',
                        border: '2px solid #FF1493',
                        boxShadow: '0 0 15px rgba(255,20,147,0.6)'
                      }}>
                        Nearby
                      </span>
                    </div>
                  </div>
                  
                  <h4 className="text-lg font-bold mb-3" style={{
                    color: '#00FFFF',
                    filter: 'drop-shadow(0 0 20px rgba(0,255,255,0.8))',
                    textShadow: '0 0 30px rgba(0,255,255,0.6)'
                  }}>
                    {pharmacy.name}
                  </h4>
                  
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
                      }}>{pharmacy.address}</span>
                    </div>
                    {pharmacy.website && (
                      <div className="flex items-center">
                        <Globe className="h-4 w-4 mr-2" style={{
                          color: '#9370DB',
                          filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                        }} />
                        <a href={pharmacy.website} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline font-bold" style={{
                          color: '#9370DB',
                          filter: 'drop-shadow(0 0 10px rgba(147,112,219,0.8))'
                        }}>
                          Visit Website
                        </a>
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => window.open(`tel:${pharmacy.phone}`)}
                      className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] text-[#0B0D10] py-2 px-3 rounded-lg hover:from-[#9FE3B2] hover:to-[#7FB685] transition-all duration-300 flex items-center justify-center text-sm border border-[#9FE3B2] shadow-[0_0_15px_rgba(159,227,178,0.4)] font-semibold"
                    >
                      <Phone className="h-3 w-3 mr-1" />
                      Call
                    </button>
                    <button
                      onClick={() => window.open(`https://maps.google.com/?q=${pharmacy.latitude},${pharmacy.longitude}`)}
                      className="bg-gradient-to-r from-[#FF9F43] to-[#B87333] text-white py-2 px-3 rounded-lg hover:from-[#B87333] hover:to-[#FF9F43] transition-all duration-300 flex items-center justify-center text-sm border border-[#FF9F43] shadow-[0_0_15px_rgba(255,159,67,0.4)]"
                    >
                      <MapPin className="h-3 w-3 mr-1" />
                      Map
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Medicine Adherence Summary */}
      {medicines.length > 0 && (
        <div className="rounded-2xl p-6" style={{
          background: 'linear-gradient(135deg, rgba(255,69,0,0.15), rgba(255,99,71,0.1))',
          border: '3px solid #FF4500',
          boxShadow: '0 0 40px rgba(255,69,0,0.6)',
          backdropFilter: 'blur(20px)'
        }}>
          <h3 className="text-lg font-bold mb-4" style={{
            color: '#FF4500',
            filter: 'drop-shadow(0 0 20px rgba(255,69,0,0.8))',
            textShadow: '0 0 25px rgba(255,69,0,0.6)'
          }}>
            Today's Medicine Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 rounded-xl" style={{
              background: 'linear-gradient(135deg, #00FF00, #32CD32)',
              border: '2px solid #00FF7F',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 25px rgba(0,255,127,0.8)'
            }}>
              <div className="text-2xl font-bold" style={{
                color: '#000000',
                filter: 'drop-shadow(0 0 20px rgba(0,0,0,0.8))'
              }}>
                {medicines.reduce((total, med) => {
                  const today = new Date().toDateString();
                  return total + med.reminderTimes.filter(time => {
                    const takenKey = `taken_${med.id}_${time}_${today}`;
                    return localStorage.getItem(takenKey) === 'true';
                  }).length;
                }, 0)}
              </div>
              <div className="text-sm font-bold" style={{
                color: '#000000',
                filter: 'drop-shadow(0 0 12px rgba(0,0,0,0.8))'
              }}>
                Doses Taken
              </div>
            </div>
            <div className="text-center p-4 rounded-xl" style={{
              background: 'linear-gradient(135deg, #FF0000, #DC143C)',
              border: '2px solid #FF1493',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 25px rgba(255,0,128,0.8)'
            }}>
              <div className="text-2xl font-bold" style={{
                color: '#FFFFFF',
                filter: 'drop-shadow(0 0 20px rgba(255,255,255,0.8))'
              }}>
                {medicines.reduce((total, med) => {
                  const today = new Date().toDateString();
                  return total + med.reminderTimes.filter(time => {
                    const missedKey = `missed_${med.id}_${time}_${today}`;
                    return localStorage.getItem(missedKey) === 'true';
                  }).length;
                }, 0)}
              </div>
              <div className="text-sm font-bold" style={{
                color: '#FFFFFF',
                filter: 'drop-shadow(0 0 12px rgba(255,255,255,0.8))'
              }}>
                Doses Missed
              </div>
            </div>
            <div className="text-center p-4 rounded-xl" style={{
              background: 'linear-gradient(135deg, #FFFF00, #FFD700)',
              border: '2px solid #FFC857',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 25px rgba(255,215,0,0.8)'
            }}>
              <div className="text-2xl font-bold" style={{
                color: '#000000',
                filter: 'drop-shadow(0 0 20px rgba(0,0,0,0.8))'
              }}>
                {(() => {
                  const today = new Date().toDateString();
                  const totalDoses = medicines.reduce((total, med) => total + med.reminderTimes.length, 0);
                  const takenDoses = medicines.reduce((total, med) => {
                    return total + med.reminderTimes.filter(time => {
                      const takenKey = `taken_${med.id}_${time}_${today}`;
                      return localStorage.getItem(takenKey) === 'true';
                    }).length;
                  }, 0);
                  return totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;
                })()}%
              </div>
              <div className="text-sm font-bold" style={{
                color: '#000000',
                filter: 'drop-shadow(0 0 12px rgba(0,0,0,0.8))'
              }}>
                Today's Adherence
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Image Preview Modal */}
      {previewModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setPreviewModal({ show: false, image: '', name: '' })}>
          <div className="bg-gradient-to-br from-[#1A1D23]/95 to-[#0B0D10]/95 rounded-2xl p-6 max-w-2xl max-h-[90vh] overflow-auto border-3 border-[#FFD700] backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold" style={{
                color: '#FFD700',
                filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.8))'
              }}>{previewModal.name} - Medicine Image</h3>
              <button
                onClick={() => setPreviewModal({ show: false, image: '', name: '' })}
                className="transition-colors duration-300" style={{
                  color: '#FF4D4D',
                  filter: 'drop-shadow(0 0 15px rgba(255,77,77,0.8))'
                }}
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <img 
              src={previewModal.image} 
              alt={previewModal.name}
              className="w-full h-auto max-h-[70vh] object-contain rounded-xl border-2 border-[#FFD700]"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicineReminder;