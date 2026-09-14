import { supabase } from '../lib/supabase';

export interface EmergencyAlert {
  patientName: string;
  patientId: string;
  location: { lat: number; lng: number } | null;
  timestamp: string;
  contacts: string[];
  doctorEmail?: string;
}

export const emergencyAlertService = {
  async getDoctorPhone(patientId: string): Promise<string | null> {
    try {
      // Get patient's doctor email
      const { data: patient, error: patientError } = await supabase
        .from('users')
        .select('doctor_email')
        .eq('id', patientId)
        .single();

      if (patientError || !patient?.doctor_email) return null;

      // Get doctor's phone from users table (assuming phone stored in email field for demo)
      const { data: doctor, error: doctorError } = await supabase
        .from('users')
        .select('email')
        .eq('email', patient.doctor_email)
        .eq('role', 'doctor')
        .single();

      if (doctorError || !doctor) return null;

      // In real implementation, doctor would have a phone field
      // For demo, we'll use a mock phone number
      return '+1-555-DOCTOR';
    } catch (error) {
      console.error('Error getting doctor phone:', error);
      return null;
    }
  },

  async sendSMS(phoneNumber: string, message: string): Promise<boolean> {
    try {
      // In real implementation, integrate with Twilio, AWS SNS, or similar SMS service
      console.log(`SMS to ${phoneNumber}: ${message}`);
      
      // Mock SMS API call
      const response = await fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: phoneNumber, message })
      });

      return response.ok;
    } catch (error) {
      console.error('SMS send failed:', error);
      return false;
    }
  },

  async makeVoiceCall(phoneNumber: string, patientName: string): Promise<boolean> {
    try {
      const voiceMessage = `Emergency alert! ${patientName} is experiencing a medical emergency and needs immediate assistance. Please respond urgently.`;
      
      // In real implementation, integrate with Twilio Voice API
      console.log(`Voice call to ${phoneNumber}: ${voiceMessage}`);
      
      // Mock voice call API
      const response = await fetch('/api/make-voice-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          to: phoneNumber, 
          message: voiceMessage,
          voice: 'female',
          repeat: 2
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Voice call failed:', error);
      return false;
    }
  },

  async triggerEmergencyAlert(alert: EmergencyAlert): Promise<void> {
    console.log('Triggering emergency alert with data:', alert);
    
    const locationText = alert.location 
      ? `https://maps.google.com/?q=${alert.location.lat},${alert.location.lng}`
      : 'Location unavailable';
    
    const locationCoords = alert.location 
      ? `Coordinates: ${alert.location.lat.toFixed(6)}, ${alert.location.lng.toFixed(6)}`
      : 'Coordinates: Not available';

    const smsMessage = `🚨 EMERGENCY ALERT 🚨\n\nPatient: ${alert.patientName}\nTime: ${new Date(alert.timestamp).toLocaleString()}\nLocation: ${locationText}\n${locationCoords}\n\nThis is an automated emergency alert. Please respond immediately.`;

    console.log('SMS message with location:', smsMessage);

    // Get doctor phone
    const doctorPhone = await this.getDoctorPhone(alert.patientId);
    const allPhones = [...alert.contacts];
    if (doctorPhone) allPhones.push(doctorPhone);

    console.log('Sending alerts to phones:', allPhones);

    // Send SMS and make voice calls to all contacts
    const promises = allPhones.map(async (phone) => {
      try {
        // Send SMS
        await this.sendSMS(phone, smsMessage);
        
        // Make voice call
        await this.makeVoiceCall(phone, alert.patientName);
        
        return { phone, success: true };
      } catch (error) {
        console.error(`Failed to alert ${phone}:`, error);
        return { phone, success: false };
      }
    });

    const results = await Promise.all(promises);
    
    // Log emergency alert
    await this.logEmergencyAlert({
      ...alert,
      alertResults: results,
      doctorPhone
    });
  },

  async logEmergencyAlert(alertData: any): Promise<void> {
    try {
      await supabase
        .from('emergency_alerts')
        .insert({
          patient_id: alertData.patientId,
          alert_type: 'SOS_EMERGENCY',
          severity: 'critical',
          message: `Emergency alert for ${alertData.patientName}`,
          location: alertData.location ? `${alertData.location.lat},${alertData.location.lng}` : null,
          is_resolved: false
        });
    } catch (error) {
      console.error('Error logging emergency alert:', error);
    }
  }
};