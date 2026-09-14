import React, { useState } from 'react';
import PatientDashboard from './components/PatientDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import { AuthState, User } from './types';

const dummyPatient: User = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Demo Patient',
  age: 35,
  gender: 'Not specified',
  phone: 'patient@prism.local',
  bloodGroup: 'O+',
  allergies: [],
};

const dummyDoctor: User = {
  id: '00000000-0000-0000-0000-000000000002',
  name: 'Alex Morgan',
  phone: 'doctor@prism.local',
  specialization: 'Cardiology',
};

const createDummyAuthState = (userType: 'patient' | 'doctor'): AuthState => ({
  isAuthenticated: true,
  user: userType === 'patient' ? dummyPatient : dummyDoctor,
  userType,
});

function App() {
  const [authState, setAuthState] = useState<AuthState>(() => createDummyAuthState('patient'));

  const handleLogout = () => {
    setAuthState(createDummyAuthState(authState.userType || 'patient'));
  };

  const toggleDashboard = () => {
    setAuthState(createDummyAuthState(authState.userType === 'patient' ? 'doctor' : 'patient'));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <button
        type="button"
        onClick={toggleDashboard}
        className="fixed right-4 top-4 z-50 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-700"
      >
        Switch to {authState.userType === 'patient' ? 'Doctor' : 'Patient'} Dashboard
      </button>
      {authState.userType === 'patient' ? (
        <PatientDashboard user={authState.user!} onLogout={handleLogout} />
      ) : (
        <DoctorDashboard user={authState.user!} onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;
