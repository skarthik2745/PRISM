import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { User as UserIcon, Heart, Phone, AlertTriangle, Stethoscope, Edit, Save, Download } from 'lucide-react';
import { healthCardService, HealthCard, HealthCardUpdate } from '../../services/healthCardService';
import jsPDF from 'jspdf';

interface HealthCardProps {
  user: User;
}

const HealthCardTab: React.FC<HealthCardProps> = ({ user }) => {
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [healthCard, setHealthCard] = useState<HealthCard | null>(null);
  const [editData, setEditData] = useState<Partial<HealthCard>>({});
  const [emergencyContacts, setEmergencyContacts] = useState<Array<{name: string; phone: string; relationship?: string}>>([{name: '', phone: '', relationship: ''}]);

  useEffect(() => {
    loadHealthCard();
  }, [user.id]);

  const loadHealthCard = async () => {
    try {
      const card = await healthCardService.getHealthCard(user.id);
      if (card) {
        setHealthCard(card);
      } else {
        const defaultCard = {
          user_id: user.id,
          full_name: user.name,
          date_of_birth: user.dateOfBirth || null,
          gender: user.gender || null,
          blood_type: user.bloodGroup || null,
          phone_number: user.phone || null,
          allergies: user.allergies || [],
          chronic_conditions: [],
          current_medications: [],
          medical_notes: null
        };
        const newCard = await healthCardService.createHealthCard(defaultCard);
        setHealthCard(newCard);
      }
    } catch (error) {
      console.error('Error loading health card:', error);
    }
  };

  const saveHealthCard = async () => {
    if (!healthCard) return;
    
    try {
      const updatedCard = await healthCardService.updateHealthCard(healthCard.id, {
        ...editData,
        emergency_contacts: emergencyContacts.filter(contact => contact.name && contact.phone)
      });
      setHealthCard(updatedCard);
      setShowDoctorForm(false);
      setEditData({});
      setEmergencyContacts([{name: '', phone: '', relationship: ''}]);
      alert('Health card updated successfully!');
    } catch (error) {
      console.error('Error saving health card:', error);
      alert('Error saving health card: ' + error.message);
    }
  };

  const startEditing = () => {
    if (healthCard) {
      setEditData(healthCard);
      setEmergencyContacts(healthCard.emergency_contacts || [{name: '', phone: '', relationship: ''}]);
      setShowDoctorForm(true);
    }
  };

  const addEmergencyContact = () => {
    setEmergencyContacts([...emergencyContacts, {name: '', phone: '', relationship: ''}]);
  };

  const removeEmergencyContact = (index: number) => {
    if (emergencyContacts.length > 1) {
      setEmergencyContacts(emergencyContacts.filter((_, i) => i !== index));
    }
  };

  const updateEmergencyContact = (index: number, field: string, value: string) => {
    const updated = [...emergencyContacts];
    updated[index] = {...updated[index], [field]: value};
    setEmergencyContacts(updated);
  };

  const downloadHealthCardPDF = () => {
    if (!healthCard) return;

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yPosition = 20;

    const checkPageBreak = (requiredSpace: number) => {
      if (yPosition + requiredSpace > pageHeight - 30) {
        pdf.addPage();
        yPosition = 20;
      }
    };

    // Header
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(220, 20, 60); // Crimson
    pdf.text('DIGITAL HEALTH CARD', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    // Patient Name
    pdf.setFontSize(18);
    pdf.setTextColor(0, 100, 200); // Blue
    pdf.text(healthCard.full_name || user.name, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 20;

    // Personal Information Section
    checkPageBreak(50);
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text('PERSONAL INFORMATION', 20, yPosition);
    yPosition += 10;

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Date of Birth: ${healthCard.date_of_birth || 'Not specified'}`, 20, yPosition);
    yPosition += 8;
    pdf.text(`Gender: ${healthCard.gender || 'Not specified'}`, 20, yPosition);
    yPosition += 8;
    pdf.text(`Blood Type: ${healthCard.blood_type || 'Not specified'}`, 20, yPosition);
    yPosition += 8;
    pdf.text(`Phone: ${healthCard.phone_number || 'Not specified'}`, 20, yPosition);
    yPosition += 15;

    // Emergency Contact Section
    const emergencyContacts = healthCard.emergency_contacts?.length > 0 ? 
      healthCard.emergency_contacts : 
      (healthCard.emergency_contact_name ? [{name: healthCard.emergency_contact_name, phone: healthCard.emergency_contact_phone}] : []);
    
    if (emergencyContacts.length > 0) {
      checkPageBreak(30 + emergencyContacts.length * 20);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(255, 69, 0); // Red-Orange
      pdf.text('EMERGENCY CONTACTS', 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      
      emergencyContacts.forEach((contact, index) => {
        checkPageBreak(20);
        pdf.text(`${index + 1}. ${contact.name}`, 20, yPosition);
        yPosition += 6;
        pdf.text(`   Phone: ${contact.phone}`, 20, yPosition);
        yPosition += 6;
        if (contact.relationship) {
          pdf.text(`   Relationship: ${contact.relationship}`, 20, yPosition);
          yPosition += 6;
        }
        yPosition += 3;
      });
      yPosition += 10;
    }

    // Medical Information Section
    checkPageBreak(50);
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(138, 43, 226); // Blue-Violet
    pdf.text('MEDICAL INFORMATION', 20, yPosition);
    yPosition += 10;

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(0, 0, 0);

    if (healthCard.primary_diagnosis) {
      checkPageBreak(10);
      pdf.text(`Primary Diagnosis: ${healthCard.primary_diagnosis}`, 20, yPosition);
      yPosition += 8;
    }

    if (healthCard.risk_level) {
      checkPageBreak(10);
      if (healthCard.risk_level === 'critical') {
        pdf.setTextColor(230, 57, 70); // Red
      } else if (healthCard.risk_level === 'attention') {
        pdf.setTextColor(255, 140, 0); // Dark Orange
      } else {
        pdf.setTextColor(50, 205, 50); // Green
      }
      pdf.text(`Risk Level: ${healthCard.risk_level.toUpperCase()}`, 20, yPosition);
      pdf.setTextColor(0, 0, 0);
      yPosition += 8;
    }

    if (healthCard.chronic_conditions?.length) {
      checkPageBreak(20 + healthCard.chronic_conditions.length * 8);
      pdf.text('Chronic Conditions:', 20, yPosition);
      yPosition += 6;
      healthCard.chronic_conditions.forEach(condition => {
        checkPageBreak(8);
        pdf.text(`• ${condition}`, 25, yPosition);
        yPosition += 6;
      });
      yPosition += 5;
    }

    if (healthCard.current_medications?.length) {
      checkPageBreak(20 + healthCard.current_medications.length * 8);
      pdf.text('Current Medications:', 20, yPosition);
      yPosition += 6;
      healthCard.current_medications.forEach(medication => {
        checkPageBreak(8);
        pdf.text(`• ${medication}`, 25, yPosition);
        yPosition += 6;
      });
      yPosition += 5;
    }

    if (healthCard.allergies?.length) {
      checkPageBreak(20 + healthCard.allergies.length * 10);
      pdf.setTextColor(230, 57, 70); // Red for allergies
      pdf.setFont('helvetica', 'bold');
      pdf.text('ALLERGIES:', 20, yPosition);
      pdf.setFont('helvetica', 'normal');
      yPosition += 8;
      healthCard.allergies.forEach(allergy => {
        checkPageBreak(10);
        pdf.text(`⚠ ${allergy}`, 25, yPosition);
        yPosition += 8;
      });
      pdf.setTextColor(0, 0, 0);
      yPosition += 10;
    }

    // Doctor Information Section
    if (healthCard.primary_doctor_name) {
      checkPageBreak(60);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(50, 205, 50); // Lime Green
      pdf.text('PRIMARY DOCTOR', 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      pdf.text(`Dr. ${healthCard.primary_doctor_name}`, 20, yPosition);
      yPosition += 8;
      if (healthCard.primary_doctor_specialty) {
        checkPageBreak(10);
        pdf.text(`Specialty: ${healthCard.primary_doctor_specialty}`, 20, yPosition);
        yPosition += 8;
      }
      if (healthCard.primary_doctor_phone) {
        checkPageBreak(10);
        pdf.text(`Phone: ${healthCard.primary_doctor_phone}`, 20, yPosition);
        yPosition += 8;
      }
      if (healthCard.primary_doctor_hospital) {
        checkPageBreak(10);
        pdf.text(`Hospital: ${healthCard.primary_doctor_hospital}`, 20, yPosition);
        yPosition += 8;
      }
      yPosition += 10;
    }

    // Medical Notes Section
    if (healthCard.medical_notes) {
      const splitNotes = pdf.splitTextToSize(healthCard.medical_notes, pageWidth - 40);
      checkPageBreak(30 + splitNotes.length * 6);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(0, 191, 255); // Deep Sky Blue
      pdf.text('MEDICAL NOTES', 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      pdf.text(splitNotes, 20, yPosition);
      yPosition += splitNotes.length * 6 + 10;
    }

    // Insurance Information Section
    if (healthCard.insurance_provider) {
      checkPageBreak(50);
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(75, 0, 130); // Indigo
      pdf.text('INSURANCE INFORMATION', 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(0, 0, 0);
      pdf.text(`Provider: ${healthCard.insurance_provider}`, 20, yPosition);
      yPosition += 8;
      if (healthCard.insurance_policy_number) {
        checkPageBreak(10);
        pdf.text(`Policy Number: ${healthCard.insurance_policy_number}`, 20, yPosition);
        yPosition += 8;
      }
      if (healthCard.insurance_group_number) {
        checkPageBreak(10);
        pdf.text(`Group Number: ${healthCard.insurance_group_number}`, 20, yPosition);
        yPosition += 8;
      }
      yPosition += 10;
    }

    // Footer
    yPosition = pageHeight - 20;
    pdf.setFontSize(10);
    pdf.setTextColor(128, 128, 128);
    pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, yPosition);
    pdf.text('Keep this document secure and up-to-date', pageWidth / 2, yPosition, { align: 'center' });

    // Save PDF
    pdf.save(`${healthCard.full_name || user.name}_Health_Card.pdf`);
  };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-4xl font-bold mb-2" style={{ 
            background: 'linear-gradient(135deg, #FF1493, #FF69B4)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 20px rgba(255, 20, 147, 0.8))'
          }}>Digital Health Card</h2>
          <p className="text-lg" style={{ 
            background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>Your comprehensive medical information at a glance</p>
        </div>
        <div className="flex gap-4">
          <button
            onClick={startEditing}
            className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center text-lg font-semibold"
            style={{
              background: 'linear-gradient(135deg, #32CD32, #00FF00)',
              color: '#000000',
              border: '3px solid #FFD60A',
              boxShadow: '0 0 35px rgba(50, 205, 50, 0.7)'
            }}
          >
            <Edit className="h-5 w-5 mr-2" />
            Update Health Card
          </button>
          <button
            onClick={downloadHealthCardPDF}
            className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center text-lg font-semibold"
            style={{
              background: 'linear-gradient(135deg, #FF4500, #FF6347)',
              color: '#FFFFFF',
              border: '3px solid #FFD60A',
              boxShadow: '0 0 35px rgba(255, 69, 0, 0.7)'
            }}
          >
            <Download className="h-5 w-5 mr-2" />
            Download PDF
          </button>
        </div>
      </div>
      {/* Health Card Display */}
      <div className="rounded-3xl p-8" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.95)',
        backdropFilter: 'blur(20px)',
        border: '3px solid rgba(255, 105, 180, 0.6)',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(255, 20, 147, 0.4)'
      }}>
        {/* Header with Risk Level */}
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-bold" style={{
            background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 15px rgba(255, 215, 0, 0.8))'
          }}>Health Information</h3>
          {healthCard?.risk_level && (
            <span className="px-6 py-3 rounded-full text-lg font-bold" style={{
              backgroundColor: healthCard.risk_level === 'critical' ? 'rgba(230, 57, 70, 0.3)' : 
                             healthCard.risk_level === 'attention' ? 'rgba(255, 214, 10, 0.3)' : 'rgba(127, 182, 133, 0.3)',
              color: healthCard.risk_level === 'critical' ? '#E63946' : 
                     healthCard.risk_level === 'attention' ? '#FFD60A' : '#7FB685',
              border: `3px solid ${healthCard.risk_level === 'critical' ? '#E63946' : 
                                   healthCard.risk_level === 'attention' ? '#FFD60A' : '#7FB685'}`,
              boxShadow: `0 0 25px ${healthCard.risk_level === 'critical' ? 'rgba(230, 57, 70, 0.5)' : 
                                     healthCard.risk_level === 'attention' ? 'rgba(255, 214, 10, 0.5)' : 'rgba(127, 182, 133, 0.5)'}`
            }}>
              {healthCard.risk_level.charAt(0).toUpperCase() + healthCard.risk_level.slice(1)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Personal Information */}
          <div className="space-y-6">
            <div className="flex items-start">
              <UserIcon className="h-8 w-8 mr-4 mt-1" style={{
                color: '#00FFFF',
                filter: 'drop-shadow(0 0 10px rgba(0, 255, 255, 0.6))'
              }} />
              <div className="flex-1">
                <h4 className="text-xl font-bold mb-4" style={{ 
                  background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Personal Information</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Name:</span>
                    <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard?.full_name || user.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Age:</span>
                    <span className="text-lg" style={{ color: '#32CD32' }}>{user.age || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Gender:</span>
                    <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard?.gender || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Blood Type:</span>
                    <span className="text-lg font-bold" style={{ color: '#FFD700' }}>{healthCard?.blood_type || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Phone:</span>
                    <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard?.phone_number || 'Not specified'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="flex items-start">
              <Phone className="h-8 w-8 mr-4 mt-1" style={{
                color: '#FF4500',
                filter: 'drop-shadow(0 0 10px rgba(255, 69, 0, 0.6))'
              }} />
              <div className="flex-1">
                <h4 className="text-xl font-bold mb-4" style={{ 
                  background: 'linear-gradient(135deg, #FF4500, #FF6347)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Emergency Contacts</h4>
                <div className="space-y-3">
                  {(healthCard?.emergency_contacts?.length > 0 ? healthCard.emergency_contacts : 
                    healthCard?.emergency_contact_name ? [{name: healthCard.emergency_contact_name, phone: healthCard.emergency_contact_phone}] : []
                  ).map((contact, index) => (
                    <div key={index} className="p-3 rounded-lg" style={{ backgroundColor: 'rgba(255, 69, 0, 0.1)', border: '1px solid rgba(255, 69, 0, 0.3)' }}>
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Name:</span>
                        <span className="text-lg" style={{ color: '#32CD32' }}>{contact.name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Phone:</span>
                        <span className="text-lg" style={{ color: '#32CD32' }}>{contact.phone}</span>
                      </div>
                      {contact.relationship && (
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Relationship:</span>
                          <span className="text-lg" style={{ color: '#FFD700' }}>{contact.relationship}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {(!healthCard?.emergency_contacts?.length && !healthCard?.emergency_contact_name) && (
                    <div className="text-lg" style={{ color: '#A1A1AA' }}>No emergency contacts added</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Medical Information */}
          <div className="space-y-6">
            {/* Primary Diagnosis */}
            {healthCard?.primary_diagnosis && (
              <div className="flex items-start">
                <Stethoscope className="h-8 w-8 mr-4 mt-1" style={{
                  color: '#8A2BE2',
                  filter: 'drop-shadow(0 0 10px rgba(138, 43, 226, 0.6))'
                }} />
                <div className="flex-1">
                  <h4 className="text-xl font-bold mb-4" style={{ 
                    background: 'linear-gradient(135deg, #8A2BE2, #9370DB)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Primary Diagnosis</h4>
                  <p className="text-lg" style={{ color: '#FFD700' }}>{healthCard.primary_diagnosis}</p>
                </div>
              </div>
            )}

            {/* Chronic Conditions */}
            {healthCard?.chronic_conditions?.length > 0 && (
              <div className="flex items-start">
                <Heart className="h-8 w-8 mr-4 mt-1" style={{
                  color: '#32CD32',
                  filter: 'drop-shadow(0 0 10px rgba(50, 205, 50, 0.6))'
                }} />
                <div className="flex-1">
                  <h4 className="text-xl font-bold mb-4" style={{ 
                    background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Chronic Conditions</h4>
                  <div className="space-y-2">
                    {healthCard.chronic_conditions.map((condition, index) => (
                      <div key={index} className="text-lg" style={{ color: '#00FFFF' }}>• {condition}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Current Medications */}
            {healthCard?.current_medications?.length > 0 && (
              <div className="flex items-start">
                <div className="w-8 h-8 mr-4 mt-1 rounded-full flex items-center justify-center" style={{
                  backgroundColor: 'rgba(255, 215, 0, 0.3)',
                  border: '2px solid #FFD700'
                }}>
                  <span className="text-sm font-bold" style={{ color: '#FFD700' }}>Rx</span>
                </div>
                <div className="flex-1">
                  <h4 className="text-xl font-bold mb-4" style={{ 
                    background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Current Medications</h4>
                  <div className="space-y-2">
                    {healthCard.current_medications.map((medication, index) => (
                      <div key={index} className="text-lg" style={{ color: '#FF69B4' }}>• {medication}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Allergies */}
            {healthCard?.allergies?.length > 0 && (
              <div className="flex items-start">
                <AlertTriangle className="h-8 w-8 mr-4 mt-1" style={{
                  color: '#E63946',
                  filter: 'drop-shadow(0 0 10px rgba(230, 57, 70, 0.6))'
                }} />
                <div className="flex-1">
                  <h4 className="text-xl font-bold mb-4" style={{ 
                    background: 'linear-gradient(135deg, #FF0000, #DC143C)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>Allergies</h4>
                  <div className="space-y-2">
                    {healthCard.allergies.map((allergy, index) => (
                      <div key={index} className="text-lg font-semibold" style={{ color: '#FF4500' }}>⚠ {allergy}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Doctor Information */}
        {healthCard?.primary_doctor_name && (
          <div className="mt-8 pt-8" style={{ borderTop: '3px solid rgba(255, 105, 180, 0.3)' }}>
            <div className="flex items-start">
              <Stethoscope className="h-8 w-8 mr-4 mt-1" style={{
                color: '#9370DB',
                filter: 'drop-shadow(0 0 10px rgba(147, 112, 219, 0.6))'
              }} />
              <div className="flex-1">
                <h4 className="text-xl font-bold mb-4" style={{ 
                  background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>Primary Doctor</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Name:</span>
                      <span className="text-lg" style={{ color: '#32CD32' }}>Dr. {healthCard.primary_doctor_name}</span>
                    </div>
                    {healthCard.primary_doctor_specialty && (
                      <div className="flex justify-between">
                        <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Specialty:</span>
                        <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard.primary_doctor_specialty}</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-3">
                    {healthCard.primary_doctor_phone && (
                      <div className="flex justify-between">
                        <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Phone:</span>
                        <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard.primary_doctor_phone}</span>
                      </div>
                    )}
                    {healthCard.primary_doctor_hospital && (
                      <div className="flex justify-between">
                        <span className="font-semibold text-lg" style={{ color: '#FF69B4' }}>Hospital:</span>
                        <span className="text-lg" style={{ color: '#32CD32' }}>{healthCard.primary_doctor_hospital}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Medical Notes */}
        {healthCard?.medical_notes && (
          <div className="mt-8 pt-8" style={{ borderTop: '3px solid rgba(255, 105, 180, 0.3)' }}>
            <h4 className="text-xl font-bold mb-4" style={{ 
              background: 'linear-gradient(135deg, #00FFFF, #40E0D0)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Medical Notes</h4>
            <p className="text-lg leading-relaxed" style={{ color: '#FFD700' }}>{healthCard.medical_notes}</p>
          </div>
        )}

        {/* Last Updated */}
        {healthCard?.updated_at && (
          <div className="mt-8 pt-6 text-center" style={{ borderTop: '2px solid rgba(255, 105, 180, 0.2)' }}>
            <p className="text-sm" style={{ color: '#A1A1AA' }}>
              Last updated: {new Date(healthCard.updated_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
        )}
      </div>

      {/* Doctor Medical Form */}
      {showDoctorForm && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="rounded-3xl p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto" style={{
            backgroundColor: 'rgba(17, 20, 24, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '3px solid rgba(255, 105, 180, 0.6)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(255, 20, 147, 0.4)'
          }}>
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-3xl font-bold" style={{
                background: 'linear-gradient(135deg, #FFD700, #FFFF00)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                filter: 'drop-shadow(0 0 20px rgba(255, 215, 0, 0.8))'
              }}>Update Health Information</h3>
              <button
                onClick={() => setShowDoctorForm(false)}
                className="text-3xl transition-colors font-bold"
                style={{ color: '#A1A1AA' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#E63946';
                  e.currentTarget.style.filter = 'drop-shadow(0 0 8px rgba(230, 57, 70, 0.5))';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#A1A1AA';
                  e.currentTarget.style.filter = 'none';
                }}
              >
                ×
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Date of Birth</label>
                <input
                  type="date"
                  value={editData.date_of_birth || ''}
                  onChange={(e) => setEditData({...editData, date_of_birth: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Primary Diagnosis</label>
                <input
                  type="text"
                  value={editData.primary_diagnosis || ''}
                  onChange={(e) => setEditData({...editData, primary_diagnosis: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Main medical condition"
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Risk Level</label>
                <select
                  value={editData.risk_level || 'stable'}
                  onChange={(e) => setEditData({...editData, risk_level: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                >
                  <option value="stable">Stable</option>
                  <option value="attention">Needs Attention</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Chronic Conditions</label>
                <input
                  type="text"
                  value={editData.chronic_conditions?.join(', ') || ''}
                  onChange={(e) => setEditData({...editData, chronic_conditions: e.target.value.split(', ').filter(c => c.trim())})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Diabetes, Hypertension, etc."
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Current Medications</label>
                <input
                  type="text"
                  value={editData.current_medications?.join(', ') || ''}
                  onChange={(e) => setEditData({...editData, current_medications: e.target.value.split(', ').filter(m => m.trim())})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Metformin, Lisinopril, etc."
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Allergies</label>
                <input
                  type="text"
                  value={editData.allergies?.join(', ') || ''}
                  onChange={(e) => setEditData({...editData, allergies: e.target.value.split(', ').filter(a => a.trim())})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Penicillin, Peanuts, etc."
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Doctor Name</label>
                <input
                  type="text"
                  value={editData.primary_doctor_name || ''}
                  onChange={(e) => setEditData({...editData, primary_doctor_name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Dr. Smith"
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Doctor Specialty</label>
                <input
                  type="text"
                  value={editData.primary_doctor_specialty || ''}
                  onChange={(e) => setEditData({...editData, primary_doctor_specialty: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="Cardiologist, General Medicine, etc."
                />
              </div>
              <div>
                <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Doctor Phone</label>
                <input
                  type="text"
                  value={editData.primary_doctor_phone || ''}
                  onChange={(e) => setEditData({...editData, primary_doctor_phone: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                  style={{
                    backgroundColor: 'rgba(26, 30, 36, 0.8)',
                    border: '3px solid rgba(255, 105, 180, 0.4)',
                    color: '#FFFFFF'
                  }}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
            </div>
            
            {/* Emergency Contacts Section */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-lg font-semibold" style={{ color: '#FF4500' }}>Emergency Contacts</label>
                <button
                  type="button"
                  onClick={addEmergencyContact}
                  className="px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{
                    background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                    color: '#000000',
                    border: '2px solid #FFD60A'
                  }}
                >
                  + Add Contact
                </button>
              </div>
              
              {emergencyContacts.map((contact, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 rounded-xl" style={{
                  backgroundColor: 'rgba(255, 69, 0, 0.1)',
                  border: '2px solid rgba(255, 69, 0, 0.3)'
                }}>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: '#FFD700' }}>Name</label>
                    <input
                      type="text"
                      value={contact.name}
                      onChange={(e) => updateEmergencyContact(index, 'name', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '2px solid rgba(255, 105, 180, 0.4)',
                        color: '#FFFFFF'
                      }}
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: '#FFD700' }}>Phone</label>
                    <input
                      type="text"
                      value={contact.phone}
                      onChange={(e) => updateEmergencyContact(index, 'phone', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '2px solid rgba(255, 105, 180, 0.4)',
                        color: '#FFFFFF'
                      }}
                      placeholder="+1 (555) 987-6543"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: '#FFD700' }}>Relationship</label>
                    <input
                      type="text"
                      value={contact.relationship || ''}
                      onChange={(e) => updateEmergencyContact(index, 'relationship', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm"
                      style={{
                        backgroundColor: 'rgba(26, 30, 36, 0.8)',
                        border: '2px solid rgba(255, 105, 180, 0.4)',
                        color: '#FFFFFF'
                      }}
                      placeholder="Spouse, Parent, etc."
                    />
                  </div>
                  <div className="flex items-end">
                    {emergencyContacts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEmergencyContact(index)}
                        className="px-3 py-2 rounded-lg text-sm font-semibold"
                        style={{
                          backgroundColor: 'rgba(230, 57, 70, 0.3)',
                          color: '#E63946',
                          border: '2px solid #E63946'
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-8">
              <label className="block text-lg font-semibold mb-3" style={{ color: '#00FFFF' }}>Medical Notes</label>
              <textarea
                value={editData.medical_notes || ''}
                onChange={(e) => setEditData({...editData, medical_notes: e.target.value})}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300 text-lg"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '3px solid rgba(255, 105, 180, 0.4)',
                  color: '#FFFFFF'
                }}
                rows={6}
                placeholder="Additional medical information, care instructions, special notes..."
              />
            </div>
            
            <div className="flex gap-4 mt-8">
              <button
                onClick={saveHealthCard}
                className="px-8 py-4 rounded-xl transition-all duration-400 flex items-center text-lg font-bold"
                style={{
                  background: 'linear-gradient(135deg, #32CD32, #00FF00)',
                  color: '#000000',
                  border: '3px solid #FFD60A',
                  boxShadow: '0 0 35px rgba(50, 205, 50, 0.7)'
                }}
              >
                <Save className="h-5 w-5 mr-2" />
                Save Health Card
              </button>
              <button
                onClick={() => setShowDoctorForm(false)}
                className="px-8 py-4 rounded-xl transition-all duration-400 text-lg font-bold"
                style={{
                  backgroundColor: 'rgba(107, 114, 128, 0.3)',
                  color: '#A1A1AA',
                  border: '3px solid rgba(107, 114, 128, 0.4)'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthCardTab;