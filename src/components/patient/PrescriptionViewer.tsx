import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { FileText, Download, Share, Eye, Pill, Clock, Calendar, Plus, CheckCircle } from 'lucide-react';

interface Medicine {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  timing: {
    beforeBreakfast: boolean;
    afterBreakfast: boolean;
    beforeLunch: boolean;
    afterLunch: boolean;
    beforeDinner: boolean;
    afterDinner: boolean;
  };
  notes: string;
}

interface Prescription {
  id: string;
  patientName: string;
  patientId: string;
  age: string;
  gender: string;
  doctorName: string;
  doctorRegNo: string;
  consultationDate: string;
  diagnosis: string;
  medicines: Medicine[];
  generalNotes: string;
  digitalSignature: string;
  status: 'draft' | 'sent';
}

interface PrescriptionViewerProps {
  user: User;
}

const PrescriptionViewer: React.FC<PrescriptionViewerProps> = ({ user }) => {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [showFullscreen, setShowFullscreen] = useState(false);

  useEffect(() => {
    // Load prescriptions for this patient
    const allPrescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
    const patientPrescriptions = allPrescriptions.filter((p: Prescription) => 
      p.patientId === user.id || p.patientName === user.name
    );
    setPrescriptions(patientPrescriptions);
    
    if (patientPrescriptions.length > 0) {
      setSelectedPrescription(patientPrescriptions[0]);
    }
  }, [user.id, user.name]);

  const getTimingText = (timing: Medicine['timing']) => {
    const timings = [];
    if (timing.beforeBreakfast) timings.push('Before Breakfast');
    if (timing.afterBreakfast) timings.push('After Breakfast');
    if (timing.beforeLunch) timings.push('Before Lunch');
    if (timing.afterLunch) timings.push('After Lunch');
    if (timing.beforeDinner) timings.push('Before Dinner');
    if (timing.afterDinner) timings.push('After Dinner');
    return timings.join(', ') || 'As directed';
  };

  const addToMedicineReminder = (prescription: Prescription) => {
    const reminders = JSON.parse(localStorage.getItem(`medicineReminders_${user.id}`) || '[]');
    
    prescription.medicines.forEach(med => {
      if (med.name && med.dosage && med.frequency) {
        const existingReminder = reminders.find((r: any) => 
          r.name === med.name && r.prescriptionId === prescription.id
        );
        
        if (!existingReminder) {
          reminders.push({
            id: Date.now().toString() + Math.random(),
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            timing: med.timing,
            notes: med.notes,
            prescriptionId: prescription.id,
            startDate: new Date().toISOString().split('T')[0],
            status: 'active'
          });
        }
      }
    });
    
    localStorage.setItem(`medicineReminders_${user.id}`, JSON.stringify(reminders));
    alert('Medicines added to your reminder system successfully!');
  };

  const downloadPrescription = (prescription: Prescription) => {
    // In a real implementation, this would generate a PDF
    const prescriptionText = `
PRESCRIPTION

Doctor: ${prescription.doctorName}
Registration: ${prescription.doctorRegNo}
Date: ${prescription.consultationDate}

Patient: ${prescription.patientName}
Age: ${prescription.age} | Gender: ${prescription.gender}

Diagnosis: ${prescription.diagnosis}

MEDICINES:
${prescription.medicines.map((med, index) => `
${index + 1}. ${med.name}
   Dosage: ${med.dosage}
   Frequency: ${med.frequency}
   Duration: ${med.duration}
   Timing: ${getTimingText(med.timing)}
   ${med.notes ? `Notes: ${med.notes}` : ''}
`).join('')}

General Notes: ${prescription.generalNotes}

Digital Signature: ${prescription.digitalSignature}
    `;

    const blob = new Blob([prescriptionText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prescription_${prescription.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sharePrescription = (prescription: Prescription) => {
    if (navigator.share) {
      navigator.share({
        title: 'Medical Prescription',
        text: `Prescription from Dr. ${prescription.doctorName} dated ${prescription.consultationDate}`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(`Prescription from Dr. ${prescription.doctorName} dated ${prescription.consultationDate}`);
      alert('Prescription details copied to clipboard!');
    }
  };

  if (prescriptions.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="rounded-2xl p-12" style={{
          backgroundColor: 'rgba(17, 20, 24, 0.9)',
          border: '3px solid #FFD60A',
          boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
        }}>
          <Pill className="h-16 w-16 mx-auto mb-4" style={{ color: '#FFD60A' }} />
          <h3 className="text-xl font-semibold mb-2" style={{ color: '#EAEAEA' }}>
            No Prescriptions Yet
          </h3>
          <p style={{ color: '#A1A1AA' }}>
            Your prescriptions from doctors will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2" style={{
          background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 20px rgba(255, 20, 147, 0.8))',
          textShadow: '0 0 30px rgba(255, 105, 180, 0.6)'
        }}>
          <FileText className="inline h-8 w-8 mr-3" style={{ color: '#FF1493' }} />
          My Prescriptions
        </h2>
        <p style={{
          background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>View and manage your medical prescriptions</p>
      </div>

      {/* Prescription List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <h3 className="text-lg font-semibold mb-4" style={{
            background: 'linear-gradient(135deg, #32CD32, #00FF00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Recent Prescriptions</h3>
          
          <div className="space-y-3">
            {prescriptions.map((prescription) => (
              <div
                key={prescription.id}
                onClick={() => setSelectedPrescription(prescription)}
                className={`p-4 rounded-xl cursor-pointer transition-all duration-300 ${
                  selectedPrescription?.id === prescription.id ? 'ring-2 ring-[#FFD60A]' : ''
                }`}
                style={{
                  backgroundColor: 'rgba(17, 20, 24, 0.9)',
                  border: '2px solid #FFD60A',
                  boxShadow: selectedPrescription?.id === prescription.id 
                    ? '0 0 25px rgba(255, 214, 10, 0.6)' 
                    : '0 0 15px rgba(255, 214, 10, 0.3)'
                }}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold" style={{ color: '#EAEAEA' }}>
                    Dr. {prescription.doctorName}
                  </h4>
                  <span className="text-xs px-2 py-1 rounded-full" style={{
                    backgroundColor: 'rgba(50, 205, 50, 0.2)',
                    color: '#32CD32'
                  }}>
                    {prescription.medicines.length} medicines
                  </span>
                </div>
                <p className="text-sm mb-2" style={{ color: '#A1A1AA' }}>
                  {prescription.consultationDate}
                </p>
                <p className="text-sm" style={{ color: '#FFD60A' }}>
                  {prescription.diagnosis.substring(0, 50)}...
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Prescription Details */}
        <div className="lg:col-span-2">
          {selectedPrescription && (
            <div className="rounded-2xl p-6" style={{
              backgroundColor: 'rgba(17, 20, 24, 0.9)',
              border: '3px solid #FFD60A',
              boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
            }}>
              {/* Prescription Header */}
              <div className="text-center mb-6 pb-6" style={{
                borderBottom: '2px solid rgba(255, 214, 10, 0.3)'
              }}>
                <h3 className="text-2xl font-bold mb-2" style={{
                  background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>PRESCRIPTION</h3>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="text-left">
                    <p className="text-sm" style={{ color: '#A1A1AA' }}>Doctor</p>
                    <p className="font-semibold" style={{ color: '#EAEAEA' }}>
                      Dr. {selectedPrescription.doctorName}
                    </p>
                    <p className="text-xs" style={{ color: '#FFD60A' }}>
                      Reg. No: {selectedPrescription.doctorRegNo}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-sm" style={{ color: '#A1A1AA' }}>Date</p>
                    <p className="font-semibold" style={{ color: '#EAEAEA' }}>
                      {selectedPrescription.consultationDate}
                    </p>
                    <p className="text-xs" style={{ color: '#FFD60A' }}>
                      ID: {selectedPrescription.id.substring(0, 8)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-xl" style={{
                  backgroundColor: 'rgba(255, 214, 10, 0.1)',
                  border: '1px solid rgba(255, 214, 10, 0.3)'
                }}>
                  <p className="text-sm" style={{ color: '#A1A1AA' }}>Patient</p>
                  <p className="font-semibold" style={{ color: '#EAEAEA' }}>
                    {selectedPrescription.patientName} • {selectedPrescription.age} • {selectedPrescription.gender}
                  </p>
                </div>
              </div>

              {/* Diagnosis */}
              <div className="mb-6">
                <h4 className="font-semibold mb-2" style={{
                  background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Diagnosis</h4>
                <p className="p-3 rounded-xl" style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.6)',
                  color: '#EAEAEA',
                  border: '1px solid rgba(255, 214, 10, 0.3)'
                }}>
                  {selectedPrescription.diagnosis}
                </p>
              </div>

              {/* Medicines */}
              <div className="mb-6">
                <h4 className="font-semibold mb-4" style={{
                  background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>
                  <Pill className="inline h-5 w-5 mr-2" style={{ color: '#32CD32' }} />
                  Prescribed Medicines
                </h4>
                
                <div className="space-y-4">
                  {selectedPrescription.medicines.map((medicine, index) => (
                    <div key={medicine.id} className="p-4 rounded-xl" style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.6)',
                      border: '2px solid rgba(255, 214, 10, 0.3)'
                    }}>
                      <div className="flex justify-between items-start mb-3">
                        <h5 className="font-semibold text-lg" style={{ color: '#EAEAEA' }}>
                          {index + 1}. {medicine.name}
                        </h5>
                        <span className="text-xs px-2 py-1 rounded-full" style={{
                          backgroundColor: 'rgba(255, 214, 10, 0.2)',
                          color: '#FFD60A'
                        }}>
                          {medicine.duration}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-3">
                        <div>
                          <p className="text-xs" style={{ color: '#A1A1AA' }}>Dosage</p>
                          <p className="font-medium" style={{ color: '#EAEAEA' }}>{medicine.dosage}</p>
                        </div>
                        <div>
                          <p className="text-xs" style={{ color: '#A1A1AA' }}>Frequency</p>
                          <p className="font-medium" style={{ color: '#EAEAEA' }}>{medicine.frequency}</p>
                        </div>
                        <div>
                          <p className="text-xs" style={{ color: '#A1A1AA' }}>Duration</p>
                          <p className="font-medium" style={{ color: '#EAEAEA' }}>{medicine.duration}</p>
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <p className="text-xs mb-1" style={{ color: '#A1A1AA' }}>
                          <Clock className="inline h-3 w-3 mr-1" />
                          Timing
                        </p>
                        <p className="text-sm" style={{ color: '#00FFFF' }}>
                          {getTimingText(medicine.timing)}
                        </p>
                      </div>
                      
                      {medicine.notes && (
                        <div className="p-2 rounded-lg" style={{
                          backgroundColor: 'rgba(255, 214, 10, 0.1)',
                          border: '1px solid rgba(255, 214, 10, 0.3)'
                        }}>
                          <p className="text-xs" style={{ color: '#A1A1AA' }}>Special Instructions</p>
                          <p className="text-sm" style={{ color: '#FFD60A' }}>{medicine.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* General Notes */}
              {selectedPrescription.generalNotes && (
                <div className="mb-6">
                  <h4 className="font-semibold mb-2" style={{
                    background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>General Instructions</h4>
                  <p className="p-3 rounded-xl" style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.6)',
                    color: '#EAEAEA',
                    border: '1px solid rgba(255, 214, 10, 0.3)'
                  }}>
                    {selectedPrescription.generalNotes}
                  </p>
                </div>
              )}

              {/* Digital Signature */}
              <div className="text-center p-4 rounded-xl mb-6" style={{
                backgroundColor: 'rgba(138, 43, 226, 0.1)',
                border: '2px dashed #8A2BE2'
              }}>
                <div className="text-lg font-bold mb-1" style={{
                  background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>
                  {selectedPrescription.digitalSignature}
                </div>
                <div style={{ color: '#A1A1AA', fontSize: '12px' }}>
                  Digitally signed prescription
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4 justify-center">
                <button
                  onClick={() => addToMedicineReminder(selectedPrescription)}
                  className="px-6 py-3 rounded-xl flex items-center"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                    color: '#000000',
                    border: '2px solid #FFD60A',
                    boxShadow: '0 0 25px rgba(50, 205, 50, 0.6)'
                  }}
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add to Reminders
                </button>

                <button
                  onClick={() => downloadPrescription(selectedPrescription)}
                  className="px-6 py-3 rounded-xl flex items-center"
                  style={{
                    background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                    color: '#000000',
                    border: '2px solid #FFD60A',
                    boxShadow: '0 0 25px rgba(255, 215, 0, 0.6)'
                  }}
                >
                  <Download className="h-5 w-5 mr-2" />
                  Download PDF
                </button>

                <button
                  onClick={() => setShowFullscreen(true)}
                  className="px-6 py-3 rounded-xl flex items-center"
                  style={{
                    background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                    color: '#FFFFFF',
                    border: '2px solid #FFD60A',
                    boxShadow: '0 0 25px rgba(255, 20, 147, 0.6)'
                  }}
                >
                  <Eye className="h-5 w-5 mr-2" />
                  Fullscreen
                </button>

                <button
                  onClick={() => sharePrescription(selectedPrescription)}
                  className="px-6 py-3 rounded-xl flex items-center"
                  style={{
                    background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                    color: '#000000',
                    border: '2px solid #FFD60A',
                    boxShadow: '0 0 25px rgba(0, 255, 255, 0.6)'
                  }}
                >
                  <Share className="h-5 w-5 mr-2" />
                  Share
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PrescriptionViewer;