import axios from 'axios';
import { HealthData } from '../types';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface AIAnalysis {
  overallSummary: string;
  parameterAnalysis: {
    systolicBP: { status: string; trend: string; risk: string; };
    diastolicBP: { status: string; trend: string; risk: string; };
    bloodSugar: { status: string; trend: string; risk: string; };
    oxygenLevel: { status: string; trend: string; risk: string; };
    heartRate: { status: string; trend: string; risk: string; };
    temperature: { status: string; trend: string; risk: string; };
    weight: { status: string; trend: string; risk: string; };
  };
  alerts: string[];
  suggestions: string[];
  doctorRecommendation: 'green' | 'yellow' | 'red';
  healthScore: number;
  timestamp: string;
}

export const analyzeHealthData = async (healthData: HealthData[]): Promise<AIAnalysis> => {
  if (healthData.length === 0) {
    return {
      overallSummary: "No health data available for analysis.",
      parameterAnalysis: {
        systolicBP: { status: "No data", trend: "No data", risk: "Unknown" },
        diastolicBP: { status: "No data", trend: "No data", risk: "Unknown" },
        bloodSugar: { status: "No data", trend: "No data", risk: "Unknown" },
        oxygenLevel: { status: "No data", trend: "No data", risk: "Unknown" },
        heartRate: { status: "No data", trend: "No data", risk: "Unknown" },
        temperature: { status: "No data", trend: "No data", risk: "Unknown" },
        weight: { status: "No data", trend: "No data", risk: "Unknown" }
      },
      alerts: [],
      suggestions: ["Please start recording your health data for analysis."],
      doctorRecommendation: 'yellow',
      healthScore: 0,
      timestamp: new Date().toISOString()
    };
  }

  const latest = healthData[0];
  const dataForAnalysis = healthData.slice(0, 7);

  const prompt = `Analyze this health data and provide structured analysis. Latest reading: BP ${latest.bloodPressure.systolic}/${latest.bloodPressure.diastolic}, Sugar ${latest.bloodSugar}mg/dL, HR ${latest.heartRate}bpm, SpO2 ${latest.oxygenLevel}%, Temp ${latest.temperature}°F, Weight ${latest.weight}lbs. 

Historical data (last 7 readings): ${JSON.stringify(dataForAnalysis.map(d => ({
    date: d.date,
    bp: `${d.bloodPressure.systolic}/${d.bloodPressure.diastolic}`,
    sugar: d.bloodSugar,
    hr: d.heartRate,
    spo2: d.oxygenLevel,
    temp: d.temperature,
    weight: d.weight
  })))}

Provide analysis in this exact JSON format:
{
  "overallSummary": "Brief paragraph about overall health status",
  "parameterAnalysis": {
    "systolicBP": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "diastolicBP": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "bloodSugar": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "oxygenLevel": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "heartRate": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "temperature": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"},
    "weight": {"status": "Normal/High/Low", "trend": "Increasing/Stable/Decreasing", "risk": "Low/Medium/High"}
  },
  "alerts": ["List of concerning findings"],
  "suggestions": ["List of actionable suggestions"],
  "doctorRecommendation": "green/yellow/red",
  "healthScore": 85
}`;

  try {
    const response = await axios.post(
      GROQ_API_URL,
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are a health data analyst. Provide only JSON responses. Do not give medical diagnoses, only health insights and suggestions.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1000
      },
      {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const aiResponse = response.data.choices[0].message.content;
    const analysis = JSON.parse(aiResponse);
    
    return {
      ...analysis,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('AI Analysis Error:', error);
    return generateFallbackAnalysis(latest);
  }
};

const generateFallbackAnalysis = (latest: HealthData): AIAnalysis => {
  const getStatus = (value: number, normal: [number, number]) => {
    if (value < normal[0]) return 'Low';
    if (value > normal[1]) return 'High';
    return 'Normal';
  };

  const systolicStatus = getStatus(latest.bloodPressure.systolic, [90, 120]);
  const diastolicStatus = getStatus(latest.bloodPressure.diastolic, [60, 80]);
  const sugarStatus = getStatus(latest.bloodSugar, [70, 140]);
  const hrStatus = getStatus(latest.heartRate, [60, 100]);
  const spo2Status = getStatus(latest.oxygenLevel, [95, 100]);

  const alerts = [];
  if (systolicStatus !== 'Normal') alerts.push(`Blood pressure systolic is ${systolicStatus.toLowerCase()}`);
  if (diastolicStatus !== 'Normal') alerts.push(`Blood pressure diastolic is ${diastolicStatus.toLowerCase()}`);
  if (sugarStatus !== 'Normal') alerts.push(`Blood sugar is ${sugarStatus.toLowerCase()}`);

  const hasAbnormal = alerts.length > 0;
  
  return {
    overallSummary: hasAbnormal 
      ? "Some of your health readings are outside normal ranges. Please monitor closely and consult your doctor if values remain abnormal."
      : "Your health readings are within normal ranges. Keep maintaining your current health routine.",
    parameterAnalysis: {
      systolicBP: { status: systolicStatus, trend: "Stable", risk: systolicStatus === 'Normal' ? 'Low' : 'Medium' },
      diastolicBP: { status: diastolicStatus, trend: "Stable", risk: diastolicStatus === 'Normal' ? 'Low' : 'Medium' },
      bloodSugar: { status: sugarStatus, trend: "Stable", risk: sugarStatus === 'Normal' ? 'Low' : 'Medium' },
      oxygenLevel: { status: spo2Status, trend: "Stable", risk: spo2Status === 'Normal' ? 'Low' : 'Medium' },
      heartRate: { status: hrStatus, trend: "Stable", risk: hrStatus === 'Normal' ? 'Low' : 'Medium' },
      temperature: { status: 'Normal', trend: "Stable", risk: 'Low' },
      weight: { status: 'Normal', trend: "Stable", risk: 'Low' }
    },
    alerts,
    suggestions: hasAbnormal 
      ? ["Monitor readings closely", "Maintain hydration", "Contact doctor if abnormal values persist"]
      : ["Continue current health routine", "Regular monitoring recommended"],
    doctorRecommendation: hasAbnormal ? 'yellow' : 'green',
    healthScore: hasAbnormal ? 75 : 90,
    timestamp: new Date().toISOString()
  };
};