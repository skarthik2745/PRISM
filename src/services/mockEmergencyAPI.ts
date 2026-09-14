// Mock API endpoints for emergency services
// In production, these would be actual backend endpoints

export const mockEmergencyAPI = {
  // Mock SMS API endpoint
  sendSMS: async (phoneNumber: string, message: string) => {
    console.log(`📱 SMS API Call:`);
    console.log(`To: ${phoneNumber}`);
    console.log(`Message: ${message}`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Show browser notification as SMS confirmation
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`SMS Sent to ${phoneNumber}`, {
        body: 'Emergency alert SMS delivered',
        icon: '/sms-icon.png'
      });
    }
    
    return { success: true, messageId: `sms_${Date.now()}` };
  },

  // Mock Voice Call API endpoint  
  makeVoiceCall: async (phoneNumber: string, patientName: string) => {
    const voiceMessage = `Emergency alert! ${patientName} is experiencing a medical emergency and needs immediate assistance. Please respond urgently.`;
    
    console.log(`📞 Voice Call API:`);
    console.log(`To: ${phoneNumber}`);
    console.log(`Message: ${voiceMessage}`);
    console.log(`Voice: Female, Repeat: 2 times`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Show browser notification as call confirmation
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`Voice Call to ${phoneNumber}`, {
        body: `Emergency voice alert initiated for ${patientName}`,
        icon: '/phone-icon.png'
      });
    }
    
    return { success: true, callId: `call_${Date.now()}`, duration: '30s' };
  }
};

// Replace the fetch calls in emergencyAlertService with these mock functions
export const initializeMockAPI = () => {
  // Override fetch for SMS endpoint
  const originalFetch = window.fetch;
  window.fetch = async (url: any, options?: any) => {
    if (typeof url === 'string' && url.includes('/api/send-sms')) {
      const body = JSON.parse(options?.body || '{}');
      await mockEmergencyAPI.sendSMS(body.to, body.message);
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    
    if (typeof url === 'string' && url.includes('/api/make-voice-call')) {
      const body = JSON.parse(options?.body || '{}');
      await mockEmergencyAPI.makeVoiceCall(body.to, body.message.split(' ')[2]); // Extract patient name
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    
    return originalFetch(url, options);
  };
};