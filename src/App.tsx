import React, { useState } from 'react';
import PatientDashboard from './components/PatientDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import { AuthState } from './types';

const dummyAuthState: AuthState = {
  isAuthenticated: true,
  user: {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Demo Patient',
    age: 35,
    gender: 'Not specified',
    phone: 'demo@prism.local',
    bloodGroup: 'O+',
    allergies: [],
  },
  userType: 'patient',
};

function App() {
  const [authState, setAuthState] = useState<AuthState>(dummyAuthState);

  const handleLogout = () => {
    setAuthState(dummyAuthState);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {authState.userType === 'patient' ? (
        <PatientDashboard user={authState.user!} onLogout={handleLogout} />
      ) : (
        <DoctorDashboard user={authState.user!} onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;
