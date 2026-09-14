import axios from 'axios';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface Hospital {
  id: string;
  name: string;
  type: 'Hospital' | 'Clinic';
  phone: string;
  website?: string;
  address: string;
  latitude: number;
  longitude: number;
}

export const findHospitals = async (placeName: string): Promise<Hospital[]> => {
  const prompt = `Find hospitals and clinics in ${placeName}. Provide a JSON array with exactly this format:
[
  {
    "name": "Hospital/Clinic Name",
    "type": "Hospital" or "Clinic",
    "phone": "Phone number",
    "website": "Website URL or null",
    "address": "Full address",
    "latitude": 0.0,
    "longitude": 0.0
  }
]

Provide real hospitals and clinics for ${placeName}. Include 8-12 results. Use actual coordinates and real data.`;

  try {
    const response = await axios.post(
      GROQ_API_URL,
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are a location service API. Provide only valid JSON arrays with hospital and clinic data. No explanations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1500
      },
      {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const aiResponse = response.data.choices[0].message.content;
    const hospitals = JSON.parse(aiResponse);
    
    return hospitals.map((hospital: any, index: number) => ({
      id: `${Date.now()}-${index}`,
      ...hospital
    }));
  } catch (error) {
    console.error('Hospital search error:', error);
    
    // Fallback mock data
    return generateMockHospitals(placeName);
  }
};

const generateMockHospitals = (placeName: string): Hospital[] => {
  return [
    {
      id: '1',
      name: `${placeName} General Hospital`,
      type: 'Hospital',
      phone: '(555) 123-4567',
      website: 'https://example-hospital.com',
      address: `123 Main St, ${placeName}`,
      latitude: 40.7128,
      longitude: -74.0060
    },
    {
      id: '2',
      name: `${placeName} Medical Center`,
      type: 'Hospital',
      phone: '(555) 234-5678',
      website: 'https://example-medical.com',
      address: `456 Health Ave, ${placeName}`,
      latitude: 40.7589,
      longitude: -73.9851
    },
    {
      id: '3',
      name: `${placeName} Family Clinic`,
      type: 'Clinic',
      phone: '(555) 345-6789',
      address: `789 Care Blvd, ${placeName}`,
      latitude: 40.7505,
      longitude: -73.9934
    },
    {
      id: '4',
      name: `${placeName} Emergency Care`,
      type: 'Clinic',
      phone: '(555) 456-7890',
      website: 'https://example-emergency.com',
      address: `321 Emergency Dr, ${placeName}`,
      latitude: 40.7282,
      longitude: -73.7949
    },
    {
      id: '5',
      name: `${placeName} Children's Hospital`,
      type: 'Hospital',
      phone: '(555) 567-8901',
      website: 'https://example-children.com',
      address: `654 Kids Way, ${placeName}`,
      latitude: 40.7614,
      longitude: -73.9776
    },
    {
      id: '6',
      name: `${placeName} Urgent Care`,
      type: 'Clinic',
      phone: '(555) 678-9012',
      address: `987 Quick St, ${placeName}`,
      latitude: 40.7831,
      longitude: -73.9712
    },
    {
      id: '7',
      name: `${placeName} Heart Institute`,
      type: 'Hospital',
      phone: '(555) 789-0123',
      website: 'https://example-heart.com',
      address: `147 Cardiac Ave, ${placeName}`,
      latitude: 40.7484,
      longitude: -73.9857
    },
    {
      id: '8',
      name: `${placeName} Walk-in Clinic`,
      type: 'Clinic',
      phone: '(555) 890-1234',
      address: `258 Fast Care Rd, ${placeName}`,
      latitude: 40.7549,
      longitude: -73.9840
    },
    {
      id: '9',
      name: `${placeName} Trauma Center`,
      type: 'Hospital',
      phone: '(555) 901-2345',
      website: 'https://example-trauma.com',
      address: `369 Emergency Blvd, ${placeName}`,
      latitude: 40.7690,
      longitude: -73.9781
    },
    {
      id: '10',
      name: `${placeName} Community Health`,
      type: 'Clinic',
      phone: '(555) 012-3456',
      address: `741 Community Dr, ${placeName}`,
      latitude: 40.7420,
      longitude: -73.9896
    }
  ];
};