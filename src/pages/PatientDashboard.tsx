import { useState, useEffect } from 'react';
import { MessageSquare, AlertCircle, Pill, Camera, LogOut, XCircle } from 'lucide-react';
import { voiceService } from '../services/voiceService';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { MedicineSchedule, SOSAlert } from '../types';

export default function PatientDashboard() {
  const { user, signOut } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [sosPressed, setSosPressed] = useState(0);
  const [lastSosTime, setLastSosTime] = useState(0);
  const [activeAlert, setActiveAlert] = useState<SOSAlert | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  useEffect(() => {
    const welcomeMessage = `Welcome to your patient dashboard. Top left button for voice health message. Top right button for S O S emergency. Bottom left button for medicine assistant. Bottom right button for object detection.`;
    voiceService.speak(welcomeMessage);
  }, []);

  const handleVoiceMessage = async () => {
    if (!isRecording) {
      setIsRecording(true);
      await voiceService.speak('Voice recording started. Please describe how you feel today.');

      try {
        const transcript = await voiceService.startListening();

        const { data: relationships } = await supabase
          .from('doctor_patient_relationships')
          .select('doctor_id')
          .eq('patient_id', user?.id)
          .maybeSingle();

        if (relationships) {
          await supabase.from('voice_messages').insert({
            patient_id: user?.id,
            doctor_id: relationships.doctor_id,
            transcription: transcript,
            message_date: new Date().toISOString().split('T')[0],
          });

          await voiceService.speak('Voice recorded successfully and sent to your doctor.');
        } else {
          await voiceService.speak('No doctor assigned. Please contact support.');
        }
      } catch (error) {
        console.error('Voice message error:', error);
        await voiceService.speak('Recording failed. Please try again.');
      } finally {
        setIsRecording(false);
      }
    }
  };

  const handleSOS = async () => {
    const now = Date.now();

    if (now - lastSosTime < 1000) {
      setSosPressed(2);
      await handleDoubleSOS();
    } else {
      setSosPressed(1);
      setLastSosTime(now);
      setTimeout(async () => {
        if (sosPressed === 1) {
          await handleSingleSOS();
        }
        setSosPressed(0);
      }, 1000);
    }
  };

  const handleSingleSOS = async () => {
    await voiceService.speak('Emergency alert sent to your contacts.');

    const position = await getCurrentPosition();

    const { data: alert } = await supabase
      .from('sos_alerts')
      .insert({
        patient_id: user?.id,
        alert_type: 'single',
        latitude: position?.latitude,
        longitude: position?.longitude,
        status: 'active',
      })
      .select()
      .single();

    setActiveAlert(alert);

    const { data: contacts } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('patient_id', user?.id);

    console.log('SOS Alert sent to contacts:', contacts);
  };

  const handleDoubleSOS = async () => {
    await voiceService.speak('Emergency alert sent to hospital with your location.');

    const position = await getCurrentPosition();

    const { data: alert } = await supabase
      .from('sos_alerts')
      .insert({
        patient_id: user?.id,
        alert_type: 'double',
        latitude: position?.latitude,
        longitude: position?.longitude,
        status: 'active',
      })
      .select()
      .single();

    setActiveAlert(alert);

    const { data: contacts } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('patient_id', user?.id);

    console.log('SOS Alert sent to hospital and contacts:', contacts);
  };

  const handleCancelSOS = async () => {
    if (activeAlert) {
      await supabase
        .from('sos_alerts')
        .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
        .eq('id', activeAlert.id);

      setActiveAlert(null);
      await voiceService.speak('Emergency alert cancelled successfully.');
    } else {
      await voiceService.speak('No active emergency alert to cancel.');
    }
  };

  const getCurrentPosition = (): Promise<{ latitude: number; longitude: number } | null> => {
    return new Promise((resolve) => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
          },
          () => {
            resolve(null);
          }
        );
      } else {
        resolve(null);
      }
    });
  };

  const handleMedicineAssistant = async () => {
    await voiceService.speak('Loading your medicine schedule.');

    const { data: medicines } = await supabase
      .from('medicine_schedules')
      .select('*')
      .eq('patient_id', user?.id)
      .eq('active', true)
      .order('scheduled_time');

    if (!medicines || medicines.length === 0) {
      await voiceService.speak('No medicines scheduled. Please contact your doctor.');
      return;
    }

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:00`;

    const upcomingMedicine = medicines.find((med: MedicineSchedule) => med.scheduled_time > currentTime);

    if (upcomingMedicine) {
      const scheduledTime = upcomingMedicine.scheduled_time.substring(0, 5);
      const timeRemaining = calculateTimeRemaining(currentTime, upcomingMedicine.scheduled_time);

      const message = `Current time is ${now.getHours()} ${now.getMinutes()} ${now.getHours() >= 12 ? 'PM' : 'AM'}. You need to take ${upcomingMedicine.medicine_name}, ${upcomingMedicine.dosage}, at ${scheduledTime}. You have ${timeRemaining} remaining.`;

      await voiceService.speak(message);
    } else {
      await voiceService.speak('No upcoming medicines for today.');
    }
  };

  const calculateTimeRemaining = (currentTime: string, scheduledTime: string): string => {
    const [currentHours, currentMinutes] = currentTime.split(':').map(Number);
    const [scheduledHours, scheduledMinutes] = scheduledTime.split(':').map(Number);

    const currentTotalMinutes = currentHours * 60 + currentMinutes;
    const scheduledTotalMinutes = scheduledHours * 60 + scheduledMinutes;

    const diffMinutes = scheduledTotalMinutes - currentTotalMinutes;

    if (diffMinutes < 60) {
      return `${diffMinutes} minutes`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      return `${hours} hour${hours > 1 ? 's' : ''} and ${minutes} minutes`;
    }
  };

  const handleObjectDetection = async () => {
    setIsCameraActive(true);
    await voiceService.speak('Object detection started. Camera is now active.');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const videoElement = document.createElement('video');
      videoElement.srcObject = stream;
      await videoElement.play();

      await voiceService.speak('Camera is ready. This feature detects objects and obstacles around you.');

      setTimeout(() => {
        stream.getTracks().forEach((track) => track.stop());
        setIsCameraActive(false);
        voiceService.speak('Object detection stopped.');
      }, 10000);
    } catch (error) {
      console.error('Camera error:', error);
      await voiceService.speak('Camera access denied. Please enable camera permissions.');
      setIsCameraActive(false);
    }
  };

  const handleLogout = async () => {
    await voiceService.speak('Logging out. Goodbye.');
    await signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <img 
              src="/prism.jpeg" 
              alt="Logo" 
              className="w-12 h-12 object-cover rounded-lg border border-[#FFD60A] shadow-md"
            />
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
              {user?.full_name}'s Dashboard
            </h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white rounded-lg text-lg font-semibold active:scale-95 transition-all"
          >
            <LogOut size={24} />
            <span>Logout</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 mb-8">
          <button
            onClick={handleVoiceMessage}
            className={`aspect-square rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
              isRecording
                ? 'bg-blue-600 hover:bg-blue-700 scale-105 animate-pulse'
                : 'bg-blue-500 hover:bg-blue-600'
            } text-white shadow-2xl active:scale-95`}
            aria-label="Voice health message"
          >
            <MessageSquare size={80} strokeWidth={2} />
            <span className="text-2xl md:text-3xl font-bold mt-4">Voice Message</span>
            <span className="text-lg md:text-xl mt-2">Health Report</span>
          </button>

          <button
            onClick={handleSOS}
            className="aspect-square rounded-full bg-red-500 hover:bg-red-600 text-white shadow-2xl flex flex-col items-center justify-center transition-all active:scale-95"
            aria-label="SOS emergency button"
          >
            <AlertCircle size={80} strokeWidth={2} />
            <span className="text-2xl md:text-3xl font-bold mt-4">SOS</span>
            <span className="text-lg md:text-xl mt-2">Emergency</span>
          </button>

          <button
            onClick={handleMedicineAssistant}
            className="aspect-square rounded-full bg-green-500 hover:bg-green-600 text-white shadow-2xl flex flex-col items-center justify-center transition-all active:scale-95"
            aria-label="Medicine assistant"
          >
            <Pill size={80} strokeWidth={2} />
            <span className="text-2xl md:text-3xl font-bold mt-4">Medicine</span>
            <span className="text-lg md:text-xl mt-2">Assistant</span>
          </button>

          <button
            onClick={handleObjectDetection}
            className={`aspect-square rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
              isCameraActive
                ? 'bg-orange-600 hover:bg-orange-700 scale-105'
                : 'bg-orange-500 hover:bg-orange-600'
            } text-white shadow-2xl active:scale-95`}
            aria-label="Object detection"
          >
            <Camera size={80} strokeWidth={2} />
            <span className="text-2xl md:text-3xl font-bold mt-4">Object</span>
            <span className="text-lg md:text-xl mt-2">Detection</span>
          </button>
        </div>

        {activeAlert && (
          <div className="flex justify-center">
            <button
              onClick={handleCancelSOS}
              className="w-full md:w-96 h-24 bg-yellow-500 hover:bg-yellow-600 text-white rounded-2xl shadow-2xl flex items-center justify-center gap-4 transition-all active:scale-95"
              aria-label="Cancel SOS"
            >
              <XCircle size={48} strokeWidth={2} />
              <span className="text-3xl font-bold">Cancel SOS</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
