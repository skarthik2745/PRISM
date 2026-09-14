import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { Plus, Trash2, Copy, FileText, Download, Send, Eye, Pill, Clock, Calendar, UserCheck } from 'lucide-react';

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

interface SmartPrescriptionProps {
  user: User;
  selectedPatient?: any;
}

const SmartPrescription: React.FC<SmartPrescriptionProps> = ({ user, selectedPatient }) => {
  const [medicines, setMedicines] = useState<Medicine[]>([{
    id: '1',
    name: '',
    dosage: '',
    frequency: '',
    duration: '',
    timing: {
      beforeBreakfast: false,
      afterBreakfast: false,
      beforeLunch: false,
      afterLunch: false,
      beforeDinner: false,
      afterDinner: false,
    },
    notes: ''
  }]);

  const [prescription, setPrescription] = useState<Prescription>({
    id: '',
    patientName: selectedPatient?.name || '',
    patientId: selectedPatient?.id || '',
    age: selectedPatient?.age || '',
    gender: selectedPatient?.gender || '',
    doctorName: user.name,
    doctorRegNo: user.registrationNumber || 'REG123456',
    consultationDate: new Date().toISOString().split('T')[0],
    diagnosis: '',
    medicines: medicines,
    generalNotes: '',
    digitalSignature: `Dr. ${user.name}`,
    status: 'draft'
  });

  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<{ [key: string]: boolean }>({});

  const medicineDatabase = [
    'Paracetamol 500mg', 'Ibuprofen 400mg', 'Amoxicillin 250mg', 'Azithromycin 500mg',
    'Omeprazole 20mg', 'Metformin 500mg', 'Amlodipine 5mg', 'Atorvastatin 20mg',
    'Levothyroxine 50mcg', 'Pantoprazole 40mg', 'Cetirizine 10mg', 'Montelukast 10mg',
    'Salbutamol 100mcg', 'Prednisolone 5mg', 'Diclofenac 50mg', 'Ranitidine 150mg'
  ];

  const getMedicineSuggestions = async (query: string) => {
    if (query.length < 2) return [];
    
    // Filter from local database
    const localSuggestions = medicineDatabase.filter(med => 
      med.toLowerCase().includes(query.toLowerCase())
    );

    // In a real implementation, you would call Grok API here
    // For now, we'll use the local suggestions
    return localSuggestions.slice(0, 5);
  };

  const handleMedicineNameChange = async (id: string, value: string) => {
    setMedicines(prev => prev.map(med => 
      med.id === id ? { ...med, name: value } : med
    ));

    if (value.length >= 2) {
      const suggestions = await getMedicineSuggestions(value);
      setSuggestions(suggestions);
      setShowSuggestions({ ...showSuggestions, [id]: true });
    } else {
      setShowSuggestions({ ...showSuggestions, [id]: false });
    }
  };

  const selectSuggestion = (id: string, suggestion: string) => {
    setMedicines(prev => prev.map(med => 
      med.id === id ? { ...med, name: suggestion } : med
    ));
    setShowSuggestions({ ...showSuggestions, [id]: false });
  };

  const addMedicine = () => {
    const newMedicine: Medicine = {
      id: Date.now().toString(),
      name: '',
      dosage: '',
      frequency: '',
      duration: '',
      timing: {
        beforeBreakfast: false,
        afterBreakfast: false,
        beforeLunch: false,
        afterLunch: false,
        beforeDinner: false,
        afterDinner: false,
      },
      notes: ''
    };
    setMedicines([...medicines, newMedicine]);
  };

  const removeMedicine = (id: string) => {
    if (medicines.length > 1) {
      setMedicines(medicines.filter(med => med.id !== id));
    }
  };

  const duplicateMedicine = (id: string) => {
    const medicine = medicines.find(med => med.id === id);
    if (medicine) {
      const newMedicine = { ...medicine, id: Date.now().toString() };
      setMedicines([...medicines, newMedicine]);
    }
  };

  const updateMedicine = (id: string, field: keyof Medicine, value: any) => {
    setMedicines(prev => prev.map(med => 
      med.id === id ? { ...med, [field]: value } : med
    ));
  };

  const updateTiming = (id: string, timing: string, checked: boolean) => {
    setMedicines(prev => prev.map(med => 
      med.id === id ? { 
        ...med, 
        timing: { ...med.timing, [timing]: checked }
      } : med
    ));
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSignatureImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const generatePrescription = () => {
    const newPrescription = {
      ...prescription,
      id: Date.now().toString(),
      medicines: medicines,
      signatureImage: signatureImage,
      status: 'sent' as const
    };

    // Save to localStorage
    const prescriptions = JSON.parse(localStorage.getItem('prescriptions') || '[]');
    prescriptions.push(newPrescription);
    localStorage.setItem('prescriptions', JSON.stringify(prescriptions));

    // Auto-add to patient's medicine reminders
    const patientReminders = JSON.parse(localStorage.getItem(`medicineReminders_${selectedPatient?.id}`) || '[]');
    medicines.forEach(med => {
      if (med.name && med.dosage && med.frequency) {
        patientReminders.push({
          id: Date.now().toString() + Math.random(),
          name: med.name,
          dosage: med.dosage,
          frequency: med.frequency,
          duration: med.duration,
          timing: med.timing,
          notes: med.notes,
          prescriptionId: newPrescription.id,
          startDate: new Date().toISOString().split('T')[0],
          status: 'active'
        });
      }
    });
    localStorage.setItem(`medicineReminders_${selectedPatient?.id}`, JSON.stringify(patientReminders));

    alert('Prescription generated and sent to patient successfully!');
    
    // Reset form
    setMedicines([{
      id: '1',
      name: '',
      dosage: '',
      frequency: '',
      duration: '',
      timing: {
        beforeBreakfast: false,
        afterBreakfast: false,
        beforeLunch: false,
        afterLunch: false,
        beforeDinner: false,
        afterDinner: false,
      },
      notes: ''
    }]);
    setPrescription(prev => ({ ...prev, diagnosis: '', generalNotes: '' }));
    setSignatureImage(null);
  };

  const downloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const prescriptionHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Prescription - ${prescription.patientName}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-center; margin-bottom: 30px; }
            .header h1 { color: #000080; font-size: 24px; margin: 0; }
            .header h2 { font-size: 18px; margin: 5px 0; }
            .header p { font-size: 12px; margin: 2px 0; }
            .patient-info { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
            .diagnosis { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { background-color: #f0f0f0; font-weight: bold; }
            .notes { margin-bottom: 20px; }
            .signature { text-align: right; margin-top: 40px; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>MEDICAL PRESCRIPTION</h1>
            <h2>Dr. ${prescription.doctorName}</h2>
            <p>Reg. No: ${prescription.doctorRegNo}</p>
          </div>
          
          <div class="patient-info">
            <div><strong>Patient:</strong> ${prescription.patientName}</div>
            <div><strong>Age/Gender:</strong> ${prescription.age} / ${prescription.gender}</div>
            <div><strong>Date:</strong> ${prescription.consultationDate}</div>
            <div><strong>Patient ID:</strong> ${prescription.patientId}</div>
          </div>
          
          ${prescription.diagnosis ? `<div class="diagnosis"><strong>Diagnosis:</strong> ${prescription.diagnosis}</div>` : ''}
          
          <h3>Prescribed Medicines:</h3>
          <table>
            <thead>
              <tr>
                <th>S.No</th>
                <th>Medicine Name</th>
                <th>Dosage</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th>Timing</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${medicines.map((med, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><strong>${med.name}</strong></td>
                  <td>${med.dosage}</td>
                  <td>${med.frequency}</td>
                  <td>${med.duration}</td>
                  <td>${Object.entries(med.timing)
                    .filter(([_, value]) => value)
                    .map(([key, _]) => key.replace(/([A-Z])/g, ' $1').toLowerCase())
                    .join(', ')}</td>
                  <td>${med.notes}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          ${prescription.generalNotes ? `<div class="notes"><strong>General Notes:</strong> ${prescription.generalNotes}</div>` : ''}
          
          <div class="signature">
            ${signatureImage ? `<img src="${signatureImage}" alt="Signature" style="max-height: 60px; margin-bottom: 10px;">` : `<div style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">${prescription.digitalSignature}</div>`}
            <div>Date: ${new Date().toLocaleDateString()}</div>
          </div>
        </body>
        </html>
      `;
      
      printWindow.document.write(prescriptionHTML);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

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
          <Pill className="inline h-8 w-8 mr-3" style={{ color: '#FF1493' }} />
          Smart E-Prescription System
        </h2>
        <p style={{
          background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>AI-Powered Prescription Generation</p>
      </div>

      {/* Patient & Doctor Info Card */}
      <div className="rounded-2xl p-6" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        border: '3px solid #FFD60A',
        boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
      }}>
        <h3 className="text-xl font-semibold mb-4" style={{
          background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          <UserCheck className="inline h-6 w-6 mr-2" style={{ color: '#8A2BE2' }} />
          Consultation Details
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2" style={{
              background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Patient Name</label>
            <input
              type="text"
              value={prescription.patientName}
              onChange={(e) => setPrescription({...prescription, patientName: e.target.value})}
              className="w-full px-4 py-3 rounded-xl"
              style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '3px solid #FFD60A',
                color: '#EAEAEA'
              }}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2" style={{
              background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Age / Gender</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prescription.age}
                onChange={(e) => setPrescription({...prescription, age: e.target.value})}
                placeholder="Age"
                className="flex-1 px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '3px solid #FFD60A',
                  color: '#EAEAEA'
                }}
              />
              <select
                value={prescription.gender}
                onChange={(e) => setPrescription({...prescription, gender: e.target.value})}
                className="flex-1 px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '3px solid #FFD60A',
                  color: '#EAEAEA'
                }}
              >
                <option value="">Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{
              background: 'linear-gradient(135deg, #32CD32, #00FF00)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Consultation Date</label>
            <input
              type="date"
              value={prescription.consultationDate}
              onChange={(e) => setPrescription({...prescription, consultationDate: e.target.value})}
              className="w-full px-4 py-3 rounded-xl"
              style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '3px solid #FFD60A',
                color: '#EAEAEA'
              }}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium mb-2" style={{
            background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Diagnosis Summary</label>
          <textarea
            value={prescription.diagnosis}
            onChange={(e) => setPrescription({...prescription, diagnosis: e.target.value})}
            rows={3}
            className="w-full px-4 py-3 rounded-xl"
            style={{
              backgroundColor: 'rgba(26, 30, 36, 0.8)',
              border: '3px solid #FFD60A',
              color: '#EAEAEA'
            }}
            placeholder="Enter diagnosis and symptoms..."
          />
        </div>
      </div>

      {/* Medicine Entry Grid */}
      <div className="rounded-2xl p-6" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        border: '3px solid #FFD60A',
        boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
      }}>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold" style={{
            background: 'linear-gradient(135deg, #32CD32, #00FF00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            <Pill className="inline h-6 w-6 mr-2" style={{ color: '#32CD32' }} />
            Medicine Prescription
          </h3>
          
          <button
            onClick={addMedicine}
            className="px-4 py-2 rounded-xl flex items-center"
            style={{
              background: 'linear-gradient(135deg, #32CD32, #00FF00)',
              color: '#000000',
              border: '2px solid #FFD60A'
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Medicine
          </button>
        </div>

        <div className="space-y-4">
          {medicines.map((medicine, index) => (
            <div key={medicine.id} className="rounded-xl p-4" style={{
              backgroundColor: 'rgba(26, 30, 36, 0.6)',
              border: '2px solid rgba(255, 214, 10, 0.3)'
            }}>
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-semibold" style={{
                  background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Medicine #{index + 1}</h4>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => duplicateMedicine(medicine.id)}
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: 'rgba(0, 255, 255, 0.2)', color: '#00FFFF' }}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeMedicine(medicine.id)}
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: 'rgba(255, 0, 0, 0.2)', color: '#FF0000' }}
                    disabled={medicines.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div className="relative">
                  <label className="block text-sm font-medium mb-2" style={{
                    background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Medicine Name</label>
                  <input
                    type="text"
                    value={medicine.name}
                    onChange={(e) => handleMedicineNameChange(medicine.id, e.target.value)}
                    className="w-full px-4 py-3 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                    placeholder="Start typing medicine name..."
                  />
                  
                  {showSuggestions[medicine.id] && suggestions.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 rounded-xl" style={{
                      backgroundColor: 'rgba(17, 20, 24, 0.95)',
                      border: '2px solid #FFD60A',
                      maxHeight: '200px',
                      overflowY: 'auto'
                    }}>
                      {suggestions.map((suggestion, idx) => (
                        <div
                          key={idx}
                          onClick={() => selectSuggestion(medicine.id, suggestion)}
                          className="px-4 py-2 cursor-pointer hover:bg-opacity-20"
                          style={{ 
                            background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            backgroundClip: 'text',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 214, 10, 0.2)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          {suggestion}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2" style={{
                    background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Dosage</label>
                  <input
                    type="text"
                    value={medicine.dosage}
                    onChange={(e) => updateMedicine(medicine.id, 'dosage', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                    placeholder="e.g., 1 tablet, 5ml"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2" style={{
                    background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Frequency</label>
                  <input
                    type="text"
                    value={medicine.frequency}
                    onChange={(e) => updateMedicine(medicine.id, 'frequency', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                    placeholder="e.g., 1-1-1, 0-1-0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2" style={{
                    background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Duration</label>
                  <input
                    type="text"
                    value={medicine.duration}
                    onChange={(e) => updateMedicine(medicine.id, 'duration', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl"
                    style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)',
                      border: '2px solid #FFD60A',
                      color: '#EAEAEA'
                    }}
                    placeholder="e.g., 5 days, 2 weeks"
                  />
                </div>
              </div>

              {/* Timing Checkboxes */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-3" style={{
                  background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>
                  <Clock className="inline h-4 w-4 mr-2" style={{ color: '#32CD32' }} />
                  Timing Instructions
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { key: 'beforeBreakfast', label: 'Before Breakfast' },
                    { key: 'afterBreakfast', label: 'After Breakfast' },
                    { key: 'beforeLunch', label: 'Before Lunch' },
                    { key: 'afterLunch', label: 'After Lunch' },
                    { key: 'beforeDinner', label: 'Before Dinner' },
                    { key: 'afterDinner', label: 'After Dinner' }
                  ].map(timing => (
                    <label key={timing.key} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={medicine.timing[timing.key as keyof typeof medicine.timing]}
                        onChange={(e) => updateTiming(medicine.id, timing.key, e.target.checked)}
                        className="rounded"
                        style={{ accentColor: '#FFD60A' }}
                      />
                      <span style={{
                        background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        fontSize: '14px'
                      }}>{timing.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Additional Notes */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{
                  background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Additional Notes</label>
                <input
                  type="text"
                  value={medicine.notes}
                  onChange={(e) => updateMedicine(medicine.id, 'notes', e.target.value)}
                  className="w-full px-4 py-3 rounded-xl"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '2px solid #FFD60A',
                    color: '#EAEAEA'
                  }}
                  placeholder="e.g., Take with warm water, Avoid driving"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* General Notes */}
      <div className="rounded-2xl p-6" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        border: '3px solid #FFD60A',
        boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
      }}>
        <h3 className="text-xl font-semibold mb-4" style={{
          background: 'linear-gradient(135deg, #FF4500, #FF6347)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          <FileText className="inline h-6 w-6 mr-2" style={{ color: '#FF4500' }} />
          General Prescription Notes
        </h3>
        
        <textarea
          value={prescription.generalNotes}
          onChange={(e) => setPrescription({...prescription, generalNotes: e.target.value})}
          rows={4}
          className="w-full px-4 py-3 rounded-xl"
          style={{
            backgroundColor: 'rgba(26, 30, 36, 0.8)',
            border: '3px solid #FFD60A',
            color: '#EAEAEA'
          }}
          placeholder="Lifestyle advice, food restrictions, follow-up instructions..."
        />
      </div>

      {/* Digital Signature */}
      <div className="rounded-2xl p-6" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        border: '3px solid #FFD60A',
        boxShadow: '0 0 30px rgba(255, 214, 10, 0.4)'
      }}>
        <h3 className="text-xl font-semibold mb-4" style={{
          background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          <UserCheck className="inline h-6 w-6 mr-2" style={{ color: '#8A2BE2' }} />
          Digital Signature
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium mb-2" style={{
              background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Upload Signature Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleSignatureUpload}
              className="w-full px-4 py-3 rounded-xl"
              style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '3px solid #FFD60A',
                color: '#EAEAEA'
              }}
            />
          </div>
          
          <div className="text-center p-6 rounded-xl" style={{
            backgroundColor: 'rgba(138, 43, 226, 0.1)',
            border: '2px dashed #8A2BE2'
          }}>
            {signatureImage ? (
              <img 
                src={signatureImage} 
                alt="Digital Signature" 
                className="max-h-20 mx-auto mb-2"
                style={{ objectFit: 'contain' }}
              />
            ) : (
              <div className="text-2xl font-bold mb-2" style={{
                background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>
                {prescription.digitalSignature}
              </div>
            )}
            <div style={{
              background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '14px'
            }}>
              Reg. No: {prescription.doctorRegNo}
            </div>
            <div style={{
              background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '12px'
            }}>
              Digitally signed on {new Date().toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center">
        <button
          onClick={generatePrescription}
          className="px-8 py-4 rounded-xl flex items-center text-lg font-semibold"
          style={{
            background: 'linear-gradient(135deg, #32CD32, #00FF00)',
            color: '#000000',
            border: '3px solid #FFD60A',
            boxShadow: '0 0 30px rgba(50, 205, 50, 0.6)'
          }}
        >
          <Send className="h-6 w-6 mr-3" />
          Generate & Send Prescription
        </button>

        <button
          onClick={() => setShowPreview(true)}
          className="px-6 py-4 rounded-xl flex items-center"
          style={{
            background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
            color: '#FFFFFF',
            border: '3px solid #FFD60A',
            boxShadow: '0 0 30px rgba(255, 20, 147, 0.6)'
          }}
        >
          <Eye className="h-5 w-5 mr-2" />
          Preview
        </button>

        <button
          onClick={downloadPDF}
          className="px-6 py-4 rounded-xl flex items-center"
          style={{
            background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
            color: '#000000',
            border: '3px solid #FFD60A',
            boxShadow: '0 0 30px rgba(255, 215, 0, 0.6)'
          }}
        >
          <Download className="h-5 w-5 mr-2" />
          Download PDF
        </button>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-2xl" style={{
            backgroundColor: 'rgba(17, 20, 24, 0.95)',
            border: '3px solid #FFD60A'
          }}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold" style={{
                  background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Prescription Preview</h3>
                <button
                  onClick={() => setShowPreview(false)}
                  className="px-4 py-2 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                    color: '#FFFFFF'
                  }}
                >
                  Close
                </button>
              </div>
              
              <div className="bg-white text-black p-8 rounded-xl">
                <div className="text-center mb-6">
                  <h1 className="text-3xl font-bold text-blue-800">MEDICAL PRESCRIPTION</h1>
                  <div className="text-lg mt-2">Dr. {prescription.doctorName}</div>
                  <div className="text-sm text-gray-600">Reg. No: {prescription.doctorRegNo}</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                  <div><strong>Patient:</strong> {prescription.patientName}</div>
                  <div><strong>Age/Gender:</strong> {prescription.age} / {prescription.gender}</div>
                  <div><strong>Date:</strong> {prescription.consultationDate}</div>
                  <div><strong>Patient ID:</strong> {prescription.patientId}</div>
                </div>
                
                {prescription.diagnosis && (
                  <div className="mb-6">
                    <strong>Diagnosis:</strong> {prescription.diagnosis}
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Prescribed Medicines:</h3>
                  <table className="w-full border-collapse border border-gray-400 text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-gray-400 px-3 py-2 text-left">S.No</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Medicine Name</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Dosage</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Frequency</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Duration</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Timing</th>
                        <th className="border border-gray-400 px-3 py-2 text-left">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {medicines.map((med, idx) => (
                        <tr key={med.id}>
                          <td className="border border-gray-400 px-3 py-2">{idx + 1}</td>
                          <td className="border border-gray-400 px-3 py-2 font-semibold">{med.name}</td>
                          <td className="border border-gray-400 px-3 py-2">{med.dosage}</td>
                          <td className="border border-gray-400 px-3 py-2">{med.frequency}</td>
                          <td className="border border-gray-400 px-3 py-2">{med.duration}</td>
                          <td className="border border-gray-400 px-3 py-2 text-xs">
                            {Object.entries(med.timing)
                              .filter(([_, value]) => value)
                              .map(([key, _]) => key.replace(/([A-Z])/g, ' $1').toLowerCase())
                              .join(', ')}
                          </td>
                          <td className="border border-gray-400 px-3 py-2 text-xs">{med.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {prescription.generalNotes && (
                  <div className="mb-6">
                    <strong>General Notes:</strong> {prescription.generalNotes}
                  </div>
                )}
                
                <div className="text-right mt-8">
                  {signatureImage ? (
                    <img src={signatureImage} alt="Signature" className="max-h-16 ml-auto mb-2" />
                  ) : (
                    <div className="text-lg font-bold mb-2">{prescription.digitalSignature}</div>
                  )}
                  <div className="text-sm text-gray-600">Date: {new Date().toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartPrescription;