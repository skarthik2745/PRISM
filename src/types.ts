export interface User {
  id: string;
  name: string;
  age?: number;
  gender?: string;
  phone: string;
  emergencyContacts?: string[];
  doctorName?: string;
  doctorPhone?: string;
  specialization?: string;
  bloodGroup?: string;
  allergies?: string[];
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  userType: 'patient' | 'doctor' | null;
}

export interface HealthData {
  id: string;
  patientId: string;
  date: string;
  bloodPressure: {
    systolic: number;
    diastolic: number;
  };
  bloodSugar: number;
  heartRate: number;
  oxygenLevel: number;
  temperature: number;
  weight: number;
  symptoms: string;
}

export interface ConnectionRequest {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  timesPerDay: number;
  duration: string;
  reminderTimes: string[];
}

export interface MedicalReport {
  id: string;
  patientId: string;
  type: 'prescription' | 'lab' | 'xray' | 'other';
  title: string;
  uploadDate: string;
  fileUrl: string;
  doctorRemarks?: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}