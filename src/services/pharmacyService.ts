import axios from 'axios';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  phone: string;
  website?: string;
  latitude: number;
  longitude: number;
}

export const findPharmacies = async (location: string): Promise<Pharmacy[]> => {
  const prompt = `You are finding pharmacies in ${location}. Create 6 different pharmacies with COMPLETELY DIFFERENT street addresses. Each must be on a different street.

Example format:
- CVS Pharmacy, 123 Oak Street, ${location}
- Walgreens, 456 Pine Avenue, ${location} 
- Local Medical Store, 789 Maple Drive, ${location}

Return JSON array:
[{"name":"...","address":"...","phone":"...","website":null,"latitude":0,"longitude":0}]

Make each address unique with different street names, numbers, and areas within ${location}.`;

  try {
    const response = await axios.post(
      GROQ_API_URL,
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.9,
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
    let pharmacies;
    try {
      pharmacies = JSON.parse(aiResponse);
    } catch {
      const jsonMatch = aiResponse.match(/\[.*\]/s);
      pharmacies = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    }
    
    const uniquePharmacies = [];
    const usedAddresses = new Set();
    
    for (const pharmacy of pharmacies) {
      if (!usedAddresses.has(pharmacy.address)) {
        usedAddresses.add(pharmacy.address);
        uniquePharmacies.push(pharmacy);
      }
    }
    
    return uniquePharmacies.slice(0, 6).map((pharmacy: any, index: number) => ({
      id: `${Date.now()}-${index}`,
      ...pharmacy
    }));
  } catch (error) {
    console.error('Pharmacy search error:', error);
    return generateMockPharmacies(location);
  }
};

const generateMockPharmacies = (location: string): Pharmacy[] => {
  return [
    {
      id: '1',
      name: `${location} Pharmacy`,
      address: `123 Main St, ${location}`,
      phone: '(555) 111-2222',
      website: 'https://example-pharmacy.com',
      latitude: 40.7128,
      longitude: -74.0060
    },
    {
      id: '2',
      name: `${location} Medical Store`,
      address: `456 Health Ave, ${location}`,
      phone: '(555) 333-4444',
      latitude: 40.7589,
      longitude: -73.9851
    },
    {
      id: '3',
      name: `${location} Drug Mart`,
      address: `789 Care Blvd, ${location}`,
      phone: '(555) 555-6666',
      website: 'https://example-drugmart.com',
      latitude: 40.7505,
      longitude: -73.9934
    },
    {
      id: '4',
      name: `${location} Wellness Pharmacy`,
      address: `321 Wellness Dr, ${location}`,
      phone: '(555) 777-8888',
      latitude: 40.7282,
      longitude: -73.7949
    },
    {
      id: '5',
      name: `${location} Quick Meds`,
      address: `654 Quick St, ${location}`,
      phone: '(555) 999-0000',
      latitude: 40.7614,
      longitude: -73.9776
    },
    {
      id: '6',
      name: `${location} Family Pharmacy`,
      address: `987 Family Ave, ${location}`,
      phone: '(555) 222-3333',
      website: 'https://example-family.com',
      latitude: 40.7831,
      longitude: -73.9712
    }
  ];
};