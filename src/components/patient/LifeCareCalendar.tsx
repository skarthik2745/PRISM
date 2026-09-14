import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { Calendar, Plus, AlertTriangle, Pill, Stethoscope, FileText, ChevronLeft, ChevronRight, Clock, Heart, Shield, Bell, Mail, Phone, Brain, Activity, Eye } from 'lucide-react';

interface LifeCareCalendarProps {
  user: User;
}

interface HealthEvent {
  id: string;
  date: string;
  title: string;
  type: 'hospital' | 'appointment' | 'test' | 'medicine' | 'checkup' | 'vaccination' | 'followup';
  time?: string;
  doctor?: string;
  notes?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  reminder?: boolean;
  reminderType?: 'push' | 'email' | 'sms' | 'emergency';
}

interface HealthDay {
  date: string;
  events: HealthEvent[];
  vitals?: {
    heartRate?: number;
    bloodPressure?: string;
    temperature?: number;
  };
  memory?: string;
}

interface HealthMemory {
  date: string;
  event: string;
  doctor?: string;
  outcome?: string;
}

const LifeCareCalendar: React.FC<LifeCareCalendarProps> = ({ user }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [healthDays, setHealthDays] = useState<{ [key: string]: HealthDay }>({});
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<HealthEvent>>({
    type: 'appointment',
    priority: 'medium',
    reminder: true,
    reminderType: 'push'
  });
  const [healthMemories] = useState<HealthMemory[]>([
    { date: '2023-01-15', event: 'Fever consultation', doctor: 'Dr. Smith', outcome: 'Recovered in 3 days' },
    { date: '2023-03-22', event: 'Blood pressure check', doctor: 'Dr. Johnson', outcome: 'Normal readings' },
    { date: '2023-06-10', event: 'Annual checkup', doctor: 'Dr. Brown', outcome: 'All tests normal' },
    { date: '2023-09-05', event: 'Vaccination', doctor: 'Dr. Wilson', outcome: 'No side effects' }
  ]);
  const [healthTimeline] = useState([
    { date: '2024-01-15', event: 'Blood Pressure Check', type: 'checkup', status: 'normal' },
    { date: '2024-01-10', event: 'Medicine Started - Aspirin', type: 'medicine', status: 'ongoing' },
    { date: '2024-01-05', event: 'Lab Test - Glucose', type: 'test', status: 'normal' },
    { date: '2023-12-20', event: 'Emergency Visit - Chest Pain', type: 'emergency', status: 'resolved' },
    { date: '2023-12-15', event: 'Vaccination - Flu Shot', type: 'vaccination', status: 'completed' }
  ]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const eventTypes = [
    { id: 'hospital', label: 'Hospital Visit', icon: Heart, color: 'from-[#E91E63] to-[#AD1457]', iconColor: '#E91E63' },
    { id: 'appointment', label: 'Doctor Appointment', icon: Stethoscope, color: 'from-[#2196F3] to-[#1565C0]', iconColor: '#2196F3' },
    { id: 'test', label: 'Lab Test', icon: FileText, color: 'from-[#FF9800] to-[#E65100]', iconColor: '#FF9800' },
    { id: 'medicine', label: 'Medicine Refill', icon: Pill, color: 'from-[#4CAF50] to-[#2E7D32]', iconColor: '#4CAF50' },
    { id: 'checkup', label: 'Health Checkup', icon: Activity, color: 'from-[#9C27B0] to-[#6A1B9A]', iconColor: '#9C27B0' },
    { id: 'vaccination', label: 'Vaccination', icon: Shield, color: 'from-[#FFC107] to-[#F57F17]', iconColor: '#FFC107' },
    { id: 'followup', label: 'Follow-up', icon: Eye, color: 'from-[#00BCD4] to-[#00838F]', iconColor: '#00BCD4' }
  ];

  const reminderTypes = [
    { id: 'push', label: 'Push Notification', icon: Bell, color: '#4CAF50' },
    { id: 'email', label: 'Email', icon: Mail, color: '#2196F3' },
    { id: 'sms', label: 'SMS', icon: Phone, color: '#FF9800' },
    { id: 'emergency', label: 'Emergency Contact', icon: AlertTriangle, color: '#F44336' }
  ];

  const sendReminder = (event: HealthEvent) => {
    if (!event.reminder) return;
    
    const message = `Reminder: ${event.title} ${event.time ? `at ${event.time}` : ''} ${event.doctor ? `with Dr. ${event.doctor}` : ''}`;
    
    switch (event.reminderType) {
      case 'email':
        const emailSubject = `Health Reminder: ${event.title}`;
        const emailBody = `Dear ${user.name},\n\nThis is a reminder for your upcoming health event:\n\nEvent: ${event.title}\nType: ${eventTypes.find(t => t.id === event.type)?.label}\nDate: ${new Date(event.date).toLocaleDateString()}\n${event.time ? `Time: ${event.time}\n` : ''}${event.doctor ? `Doctor: Dr. ${event.doctor}\n` : ''}${event.notes ? `Notes: ${event.notes}\n` : ''}\n\nBest regards,\nLifeCare Smart Calendar`;
        const mailtoLink = `mailto:${user.email || 'user@example.com'}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
        window.open(mailtoLink, '_blank');
        break;
        
      case 'sms':
        const smsMessage = `LifeCare Reminder: ${event.title} on ${new Date(event.date).toLocaleDateString()}${event.time ? ` at ${event.time}` : ''}${event.doctor ? ` with Dr. ${event.doctor}` : ''}. Reply STOP to opt out.`;
        const smsLink = `sms:${user.phone || '+1234567890'}?body=${encodeURIComponent(smsMessage)}`;
        window.open(smsLink, '_blank');
        break;
        
      case 'emergency':
        const emergencyMessage = `URGENT: Health reminder for ${user.name} - ${event.title} on ${new Date(event.date).toLocaleDateString()}${event.time ? ` at ${event.time}` : ''}. Please ensure they attend this appointment.`;
        const emergencyLink = `sms:+1234567890?body=${encodeURIComponent(emergencyMessage)}`;
        window.open(emergencyLink, '_blank');
        break;
        
      case 'push':
      default:
        if ('Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification('LifeCare Health Reminder', {
              body: message,
              icon: '/favicon.ico'
            });
          } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
              if (permission === 'granted') {
                new Notification('LifeCare Health Reminder', {
                  body: message,
                  icon: '/favicon.ico'
                });
              }
            });
          }
        }
        break;
    }
  };

  useEffect(() => {
    loadHealthData();
    importEventsFromOtherTabs();
  }, [currentDate]);
  const loadHealthData = () => {
    const saved = JSON.parse(localStorage.getItem(`healthCalendar_${user.id}`) || '{}');
    setHealthDays(saved);
  };

  const saveHealthData = (data: { [key: string]: HealthDay }) => {
    setHealthDays(data);
    localStorage.setItem(`healthCalendar_${user.id}`, JSON.stringify(data));
  };

  const importEventsFromOtherTabs = () => {
    // Import from virtual consultations
    const consultations = JSON.parse(localStorage.getItem('virtualConsultations') || '[]');
    const medicineReminders = JSON.parse(localStorage.getItem('medicineReminders') || '[]');
    const reports = JSON.parse(localStorage.getItem('medicalReports') || '[]');
    
    const importedEvents: { [key: string]: HealthDay } = {};
    
    // Add consultation bookings
    consultations.forEach((consultation: any) => {
      if (consultation.date) {
        const dateStr = consultation.date;
        if (!importedEvents[dateStr]) {
          importedEvents[dateStr] = { date: dateStr, events: [] };
        }
        importedEvents[dateStr].events.push({
          id: `consultation_${consultation.id}`,
          date: dateStr,
          title: `Virtual Consultation - ${consultation.doctorName}`,
          type: 'appointment',
          time: consultation.time,
          doctor: consultation.doctorName,
          priority: 'medium',
          reminder: true,
          reminderType: 'push'
        });
      }
    });

    setHealthDays(prev => ({ ...prev, ...importedEvents }));
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const getWeekColor = (day: number) => {
    const weekNumber = Math.ceil(day / 7);
    switch (weekNumber) {
      case 1: return 'from-[#32CD32] to-[#228B22]'; // Emerald Green
      case 2: return 'from-[#FFD700] to-[#FFA500]'; // Amber Yellow
      case 3: return 'from-[#DC143C] to-[#B22222]'; // Crimson Red
      case 4: return 'from-[#4169E1] to-[#0000FF]'; // Electric Blue
      case 5: return 'from-[#9370DB] to-[#8A2BE2]'; // Royal Purple
      default: return 'from-[#20B2AA] to-[#008B8B]'; // Rich Teal
    }
  };

  const getDayColor = (dateStr: string, day: number) => {
    const dayData = healthDays[dateStr];
    if (dayData && dayData.events.length > 0) {
      const hasEmergency = dayData.events.some(e => e.priority === 'critical');
      const hasHigh = dayData.events.some(e => e.priority === 'high');
      
      if (hasEmergency) return 'from-[#FF0000] to-[#8B0000]';
      if (hasHigh) return 'from-[#FF4500] to-[#FF6347]';
    }
    return getWeekColor(day);
  };

  const getHealthMemoryForDate = (dateStr: string) => {
    const selectedYear = new Date(dateStr).getFullYear();
    const lastYear = selectedYear - 1;
    const memoryDate = dateStr.replace(selectedYear.toString(), lastYear.toString());
    
    return healthMemories.find(memory => 
      memory.date === memoryDate || 
      memory.date.substring(5) === dateStr.substring(5)
    );
  };

  const addEvent = () => {
    if (!selectedDate || !newEvent.title) return;

    const event: HealthEvent = {
      id: Date.now().toString(),
      date: selectedDate,
      title: newEvent.title!,
      type: newEvent.type!,
      time: newEvent.time,
      doctor: newEvent.doctor,
      notes: newEvent.notes,
      priority: newEvent.priority!,
      reminder: newEvent.reminder,
      reminderType: newEvent.reminderType
    };

    const updated = { ...healthDays };
    if (!updated[selectedDate]) {
      updated[selectedDate] = {
        date: selectedDate,
        events: []
      };
    }
    updated[selectedDate].events.push(event);
    
    saveHealthData(updated);
    setShowEventModal(false);
    setNewEvent({ type: 'appointment', priority: 'medium', reminder: true, reminderType: 'push' });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    setCurrentDate(newDate);
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-24"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dateStr = formatDate(date);
      const dayData = healthDays[dateStr];
      const isSelected = selectedDate === dateStr;
      const isToday = dateStr === formatDate(new Date());

      days.push(
        <div
          key={day}
          onClick={() => setSelectedDate(dateStr)}
          className={`h-24 p-2 border-[3px] border-[#FFD60A] rounded-xl cursor-pointer transition-all duration-300 relative bg-gradient-to-br ${
            getDayColor(dateStr, day)
          } ${
            isSelected ? 'ring-4 ring-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.8)]' : 'hover:shadow-[0_0_15px_rgba(255,214,10,0.5)]'
          } ${
            isToday ? 'ring-2 ring-white' : ''
          }`}
        >
          <div className="flex justify-between items-start mb-1">
            <span className="text-white font-bold text-lg drop-shadow-[0_0_4px_rgba(0,0,0,0.8)]">{day}</span>
          </div>
          
          {dayData?.events && dayData.events.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-1">
              {dayData.events.slice(0, 2).map((event, idx) => {
                const eventType = eventTypes.find(t => t.id === event.type);
                const Icon = eventType?.icon || Calendar;
                return (
                  <div key={idx} className="p-1 rounded bg-black/80 border border-[#FFD60A]/30">
                    <Icon className="h-3 w-3" style={{ color: eventTypes.find(t => t.id === event.type)?.iconColor }} />
                  </div>
                );
              })}
              {dayData.events.length > 2 && (
                <div className="bg-white/30 p-1 rounded">
                  <span className="text-white text-xs">+{dayData.events.length - 2}</span>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const getSelectedDayData = () => {
    if (!selectedDate) return null;
    return healthDays[selectedDate] || {
      date: selectedDate,
      events: []
    };
  };

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#4169E1] mb-3 drop-shadow-[0_0_15px_rgba(65,105,225,0.8)]">
          🗓️ LifeCare Smart Calendar
        </h2>
        <p className="text-[#9370DB] text-lg font-semibold">Normal reminder calendar with health memory</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Main Calendar */}
        <div className="xl:col-span-3">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => navigateMonth('prev')}
                className="bg-gradient-to-r from-[#9370DB] to-[#8A2BE2] text-white p-3 rounded-xl border-[3px] border-[#FFD60A] hover:shadow-[0_0_20px_rgba(255,214,10,0.6)] transition-all duration-300"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              
              <h3 className="text-2xl font-bold text-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.8)]">
                {months[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h3>
              
              <button
                onClick={() => navigateMonth('next')}
                className="bg-gradient-to-r from-[#9370DB] to-[#8A2BE2] text-white p-3 rounded-xl border-[3px] border-[#FFD60A] hover:shadow-[0_0_20px_rgba(255,214,10,0.6)] transition-all duration-300"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>

            {/* Days of Week */}
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center py-3 bg-gradient-to-r from-[#20B2AA] to-[#008B8B] text-white font-bold rounded-xl border-[2px] border-[#FFD60A]">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2">
              {renderCalendar()}
            </div>

            {/* Add Event Button */}
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => setShowEventModal(true)}
                className="bg-gradient-to-r from-[#32CD32] to-[#228B22] text-white px-8 py-4 rounded-xl font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] transition-all duration-300 flex items-center"
              >
                <Plus className="h-6 w-6 mr-2" />
                Add Health Event
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Smart Insights Panel */}
        <div className="xl:col-span-1 space-y-6">
          {/* Health Memory Feature */}
          {selectedDate && (() => {
            const memory = getHealthMemoryForDate(selectedDate);
            return memory ? (
              <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
                <h3 className="text-xl font-bold text-[#FF69B4] mb-4 drop-shadow-[0_0_8px_rgba(255,105,180,0.8)] flex items-center">
                  <Brain className="h-6 w-6 mr-2" />
                  Health Memory 🧠
                </h3>
                <div className="bg-gradient-to-r from-[#FF69B4]/20 to-[#FF1493]/20 p-4 rounded-xl border-[2px] border-[#FFD60A]">
                  <p className="text-[#FFD60A] font-semibold text-sm mb-2">
                    On this day last year:
                  </p>
                  <p className="text-[#E6E6FA] text-sm mb-2">{memory.event}</p>
                  {memory.doctor && <p className="text-[#87CEEB] text-xs">with {memory.doctor}</p>}
                  {memory.outcome && <p className="text-[#98FB98] text-xs">Outcome: {memory.outcome}</p>}
                </div>
              </div>
            ) : null;
          })()}

          {/* Selected Day Details */}
          {selectedDate && (
            <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
              <h3 className="text-xl font-bold text-[#00FFFF] mb-4 drop-shadow-[0_0_8px_rgba(0,255,255,0.8)]">
                📅 {new Date(selectedDate).toLocaleDateString()}
              </h3>
              
              {(() => {
                const dayData = getSelectedDayData();
                if (!dayData) return null;
                
                return (
                  <div className="space-y-4">
                    {/* All Events with Full Details */}
                    <div>
                      <h4 className="text-[#87CEEB] font-semibold mb-3 text-lg">📋 All Events Details</h4>
                      {dayData.events && dayData.events.length > 0 ? (
                        <div className="space-y-3">
                          {dayData.events.map((event, idx) => {
                            const eventType = eventTypes.find(t => t.id === event.type);
                            const Icon = eventType?.icon || Calendar;
                            const reminderIcon = reminderTypes.find(r => r.id === event.reminderType)?.icon || Bell;
                            const ReminderIcon = reminderIcon;
                            return (
                              <div key={idx} className="p-4 rounded-xl border-[3px] border-[#FFD60A] bg-[#0B0D10]/95 shadow-[0_0_15px_rgba(255,214,10,0.4)]">
                                <div className="space-y-3">
                                  {/* Event Header */}
                                  <div className="flex items-center gap-3 border-b border-[#FFD60A]/50 pb-2">
                                    <div className="p-2 rounded-full bg-black/90 border-2" style={{ borderColor: eventType?.iconColor }}>
                                      <Icon className="h-5 w-5" style={{ color: eventType?.iconColor }} />
                                    </div>
                                    <div className="flex-1">
                                      <h5 className="text-[#E6E6FA] font-bold text-base">{event.title}</h5>
                                      <p className="text-[#87CEEB] text-sm font-semibold">{eventType?.label}</p>
                                    </div>
                                    <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                                      event.priority === 'critical' ? 'bg-[#FF0000] text-white' :
                                      event.priority === 'high' ? 'bg-[#FF4500] text-white' :
                                      event.priority === 'medium' ? 'bg-[#FFD700] text-black' :
                                      'bg-[#32CD32] text-white'
                                    }`}>
                                      {event.priority.toUpperCase()}
                                    </div>
                                  </div>
                                  
                                  {/* Event Details */}
                                  <div className="grid grid-cols-1 gap-2">
                                    {event.time && (
                                      <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 text-[#FFD60A]" />
                                        <span className="text-[#DDA0DD] font-semibold">Time: {event.time}</span>
                                      </div>
                                    )}
                                    {event.doctor && (
                                      <div className="flex items-center gap-2">
                                        <Stethoscope className="h-4 w-4 text-[#FFD60A]" />
                                        <span className="text-[#87CEEB] font-semibold">Doctor: Dr. {event.doctor}</span>
                                      </div>
                                    )}
                                    {event.notes && (
                                      <div className="flex items-start gap-2">
                                        <FileText className="h-4 w-4 text-[#FFD60A] mt-0.5" />
                                        <span className="text-[#E6E6FA] text-sm">Notes: {event.notes}</span>
                                      </div>
                                    )}
                                    {event.reminder && (
                                      <div className="flex items-center justify-between gap-2 bg-[#FFD60A]/20 p-3 rounded-lg">
                                        <div className="flex items-center gap-2">
                                        <div className="p-1 rounded-full bg-black/90 border" style={{ borderColor: reminderTypes.find(r => r.id === event.reminderType)?.color }}>
                                          <ReminderIcon className="h-4 w-4" style={{ color: reminderTypes.find(r => r.id === event.reminderType)?.color }} />
                                          </div>
                                          <span className="text-[#FFD60A] font-semibold text-sm">
                                            Reminder: {event.reminderType?.toUpperCase()}
                                          </span>
                                        </div>
                                        <button
                                          onClick={() => sendReminder(event)}
                                          className="bg-gradient-to-r from-[#32CD32] to-[#228B22] text-white px-3 py-1 rounded-lg text-xs font-bold hover:shadow-[0_0_10px_rgba(50,205,50,0.5)] transition-all duration-300"
                                        >
                                          Send Now
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-8 bg-gradient-to-r from-[#0B0D10]/50 to-[#1A1D23]/50 rounded-xl border-[2px] border-[#FFD60A]/30">
                          <Calendar className="h-12 w-12 text-[#FFD60A]/50 mx-auto mb-3" />
                          <p className="text-[#FFD60A]/70 font-semibold">No events scheduled for this day</p>
                          <p className="text-[#87CEEB] text-sm mt-1">Click "Add Health Event" to schedule</p>
                        </div>
                      )}
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-gradient-to-r from-[#4169E1]/20 to-[#0000FF]/20 p-4 rounded-xl border-[2px] border-[#FFD60A]">
                      <h4 className="text-[#4169E1] font-semibold mb-2 flex items-center">
                        <Activity className="h-4 w-4 mr-2" />
                        Day Summary
                      </h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="text-[#E6E6FA]">Total Events: <span className="font-bold text-[#FFD60A]">{dayData.events?.length || 0}</span></div>
                        <div className="text-[#E6E6FA]">High Priority: <span className="font-bold text-[#FF4500]">{dayData.events?.filter(e => e.priority === 'high' || e.priority === 'critical').length || 0}</span></div>
                        <div className="text-[#E6E6FA]">With Reminders: <span className="font-bold text-[#32CD32]">{dayData.events?.filter(e => e.reminder).length || 0}</span></div>
                        <div className="text-[#E6E6FA]">Doctors: <span className="font-bold text-[#87CEEB]">{new Set(dayData.events?.filter(e => e.doctor).map(e => e.doctor)).size || 0}</span></div>
                      </div>
                    </div>

                    {/* Vitals Summary */}
                    {dayData.vitals && (
                      <div className="bg-gradient-to-r from-[#20B2AA]/20 to-[#008B8B]/20 p-4 rounded-xl border-[2px] border-[#FFD60A]">
                        <h4 className="text-[#20B2AA] font-semibold mb-3 flex items-center">
                          <Heart className="h-4 w-4 mr-2" />
                          Vitals Summary
                        </h4>
                        <div className="space-y-2">
                          {dayData.vitals.heartRate && (
                            <div className="flex justify-between">
                              <span className="text-[#E6E6FA]">Heart Rate:</span>
                              <span className="text-[#FFD60A] font-bold">{dayData.vitals.heartRate} bpm</span>
                            </div>
                          )}
                          {dayData.vitals.bloodPressure && (
                            <div className="flex justify-between">
                              <span className="text-[#E6E6FA]">Blood Pressure:</span>
                              <span className="text-[#FFD60A] font-bold">{dayData.vitals.bloodPressure}</span>
                            </div>
                          )}
                          {dayData.vitals.temperature && (
                            <div className="flex justify-between">
                              <span className="text-[#E6E6FA]">Temperature:</span>
                              <span className="text-[#FFD60A] font-bold">{dayData.vitals.temperature}°F</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Health Timeline */}
      <div className="mt-8 bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-6 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
        <h3 className="text-xl font-bold text-[#20B2AA] mb-4 drop-shadow-[0_0_8px_rgba(32,178,170,0.8)] flex items-center">
          <Activity className="h-6 w-6 mr-2" />
          Health Timeline - Visual Story
        </h3>
        
        <div className="flex gap-4 overflow-x-auto pb-4">
          {healthTimeline.map((item, index) => (
            <div key={index} className={`flex-shrink-0 w-48 p-4 rounded-xl border-[2px] border-[#FFD60A] ${
              item.type === 'emergency' ? 'bg-gradient-to-r from-[#DC143C]/20 to-[#B22222]/20' :
              item.type === 'medicine' ? 'bg-gradient-to-r from-[#32CD32]/20 to-[#228B22]/20' :
              item.type === 'test' ? 'bg-gradient-to-r from-[#FF8C00]/20 to-[#FF4500]/20' :
              item.type === 'vaccination' ? 'bg-gradient-to-r from-[#FFD700]/20 to-[#FFA500]/20' :
              'bg-gradient-to-r from-[#4169E1]/20 to-[#0000FF]/20'
            }`}>
              <div className="text-[#87CEEB] font-semibold text-sm mb-2">
                {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <div className="space-y-1">
                <p className="text-[#E6E6FA] text-sm font-semibold">{item.event}</p>
                <div className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${
                  item.status === 'normal' || item.status === 'completed' ? 'bg-[#32CD32] text-white' :
                  item.status === 'ongoing' ? 'bg-[#FFD700] text-black' :
                  item.status === 'resolved' ? 'bg-[#4169E1] text-white' :
                  'bg-[#DC143C] text-white'
                }`}>
                  {item.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 max-w-md w-full mx-4 shadow-[0_0_35px_rgba(255,214,10,0.6)]">
            <h3 className="text-2xl font-bold text-[#FFD60A] mb-6">Add Health Event</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[#FFEA70] font-semibold mb-2">Event Type</label>
                <select
                  value={newEvent.type}
                  onChange={(e) => setNewEvent({...newEvent, type: e.target.value as any})}
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold"
                >
                  {eventTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#FFEA70] font-semibold mb-2">Title</label>
                <input
                  type="text"
                  value={newEvent.title || ''}
                  onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                  placeholder="Event title..."
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold"
                />
              </div>

              <div>
                <label className="block text-[#FFEA70] font-semibold mb-2">Time</label>
                <input
                  type="time"
                  value={newEvent.time || ''}
                  onChange={(e) => setNewEvent({...newEvent, time: e.target.value})}
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold"
                />
              </div>

              <div>
                <label className="block text-[#FFEA70] font-semibold mb-2">Doctor</label>
                <input
                  type="text"
                  value={newEvent.doctor || ''}
                  onChange={(e) => setNewEvent({...newEvent, doctor: e.target.value})}
                  placeholder="Doctor name..."
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold"
                />
              </div>

              <div>
                <label className="block text-[#FFEA70] font-semibold mb-2">Priority</label>
                <select
                  value={newEvent.priority}
                  onChange={(e) => setNewEvent({...newEvent, priority: e.target.value as any})}
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-[#FFEA70] font-semibold">
                  <input
                    type="checkbox"
                    checked={newEvent.reminder || false}
                    onChange={(e) => setNewEvent({...newEvent, reminder: e.target.checked})}
                    className="w-4 h-4"
                  />
                  Enable Reminder
                </label>
              </div>

              {newEvent.reminder && (
                <div>
                  <label className="block text-[#FFEA70] font-semibold mb-2">Reminder Type</label>
                  <select
                    value={newEvent.reminderType}
                    onChange={(e) => setNewEvent({...newEvent, reminderType: e.target.value as any})}
                    className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold"
                  >
                    {reminderTypes.map(type => (
                      <option key={type.id} value={type.id}>{type.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowEventModal(false)}
                className="flex-1 bg-gradient-to-r from-[#DC143C] to-[#B22222] text-white py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] hover:shadow-[0_0_20px_rgba(255,214,10,0.6)] transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={addEvent}
                className="flex-1 bg-gradient-to-r from-[#32CD32] to-[#228B22] text-white py-3 rounded-xl font-bold border-[3px] border-[#FFD60A] hover:shadow-[0_0_20px_rgba(255,214,10,0.6)] transition-all duration-300"
              >
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LifeCareCalendar;