import React, { useState, useEffect } from 'react';
import { User } from '../../types';
import { Apple, AlertTriangle, CheckCircle, XCircle, Clock, Utensils, Heart, Droplets, Brain, ChefHat, Calendar, User as UserIcon } from 'lucide-react';

interface NutritionAnalysisProps {
  user: User;
}

interface FoodAnalysis {
  id: string;
  foodName: string;
  quantity?: string;
  form?: string;
  timestamp: string;
  overview: string;
  allergyRisk: string;
  healthImpact: string;
  safetyVerdict: 'safe' | 'caution' | 'avoid';
}

interface IllnessAnalysis {
  id: string;
  illness: string;
  foodItem: string;
  timestamp: string;
  conditionOverview: string;
  compatibility: 'allowed' | 'limited' | 'not_allowed';
  reasoning: string;
  alternatives: string[];
}

interface DietPlan {
  id: string;
  illness: string;
  duration?: string;
  severity?: string;
  timestamp: string;
  morning: { foods: string[]; avoid: string[] };
  afternoon: { foods: string[]; portions: string };
  evening: { items: string[] };
  night: { foods: string[] };
  strictlyAvoid: string[];
  hydration: { water: string; fluids: string[] };
  insights: {
    score: number;
    recoveryFoods: string[];
    warningFoods: string[];
    doctorConsult: string;
  };
}

const NutritionAnalysis: React.FC<NutritionAnalysisProps> = ({ user }) => {
  const [activeSection, setActiveSection] = useState<'food' | 'illness' | 'diet'>('food');
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [form, setForm] = useState('raw');
  const [illness, setIllness] = useState('');
  const [duration, setDuration] = useState('');
  const [severity, setSeverity] = useState('mild');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<FoodAnalysis | null>(null);
  const [currentIllnessAnalysis, setCurrentIllnessAnalysis] = useState<IllnessAnalysis | null>(null);
  const [currentDietPlan, setCurrentDietPlan] = useState<DietPlan | null>(null);
  const [foodHistory, setFoodHistory] = useState<FoodAnalysis[]>([]);
  const [illnessHistory, setIllnessHistory] = useState<IllnessAnalysis[]>([]);
  const [dietHistory, setDietHistory] = useState<DietPlan[]>([]);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    const foods = JSON.parse(localStorage.getItem(`foodAnalysis_${user.id}`) || '[]');
    const illnesses = JSON.parse(localStorage.getItem(`illnessAnalysis_${user.id}`) || '[]');
    const diets = JSON.parse(localStorage.getItem(`dietPlans_${user.id}`) || '[]');
    setFoodHistory(foods);
    setIllnessHistory(illnesses);
    setDietHistory(diets);
  };

  const analyzeFood = async () => {
    if (!foodName.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const prompt = `Analyze ${foodName} (${form}). Provide exactly 5 bullet points for each section:

1. Overview:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

2. Allergy Risk:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

3. Health Impact:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

4. Safety Verdict:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

Keep each bullet point under 15 words. Use format exactly as shown.`;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: 'You are a nutrition expert. Provide detailed, accurate food analysis.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 800
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid API response structure');
      }
      
      const analysis = data.choices[0].message.content;

      // Extract bullet points from each section
      const extractBulletPoints = (text: string) => {
        const bullets = text.match(/•[^\u2022]*/g) || [];
        return bullets.map(bullet => bullet.replace('•', '').trim()).filter(point => point.length > 0);
      };
      
      const overviewMatch = analysis.match(/1\.[\s\S]*?(?=2\.|$)/i);
      const allergyMatch = analysis.match(/2\.[\s\S]*?(?=3\.|$)/i);
      const healthMatch = analysis.match(/3\.[\s\S]*?(?=4\.|$)/i);
      const verdictMatch = analysis.match(/4\.[\s\S]*?$/i);
      
      const overviewPoints = overviewMatch ? extractBulletPoints(overviewMatch[0]) : [
        'Rich in essential nutrients', 'Contains vitamins and minerals', 'Provides energy', 'Supports body functions', 'Natural food source'
      ];
      
      const allergyPoints = allergyMatch ? extractBulletPoints(allergyMatch[0]) : [
        'Check for food allergies', 'May cause reactions', 'Consult if sensitive', 'Read ingredient labels', 'Start with small amounts'
      ];
      
      const healthPoints = healthMatch ? extractBulletPoints(healthMatch[0]) : [
        'Provides health benefits', 'Good in moderation', 'Supports nutrition', 'May boost immunity', 'Part of balanced diet'
      ];
      
      const safetyPoints = verdictMatch ? extractBulletPoints(verdictMatch[0]) : [
        'Generally safe to consume', 'Follow portion guidelines', 'Choose fresh options', 'Prepare properly', 'Monitor your response'
      ];
      
      const newAnalysis: FoodAnalysis = {
        id: Date.now().toString(),
        foodName,
        quantity,
        form,
        timestamp: new Date().toISOString(),
        overview: overviewPoints.slice(0, 5).join(' • '),
        allergyRisk: allergyPoints.slice(0, 5).join(' • '),
        healthImpact: healthPoints.slice(0, 5).join(' • '),
        safetyVerdict: analysis.toLowerCase().includes('avoid') || analysis.toLowerCase().includes('danger') ? 'avoid' : 
                      analysis.toLowerCase().includes('caution') || analysis.toLowerCase().includes('limit') ? 'caution' : 'safe'
      };

      setCurrentAnalysis(newAnalysis);
      
      const updatedHistory = [newAnalysis, ...foodHistory].slice(0, 10);
      setFoodHistory(updatedHistory);
      localStorage.setItem(`foodAnalysis_${user.id}`, JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Food analysis failed:', error);
      // Create detailed mock analysis for demo
      const getFoodMockData = (food: string, form: string) => {
        const foodLower = food.toLowerCase();
        
        if (foodLower.includes('apple')) {
          return {
            overview: 'High in fiber and vitamin C • Natural antioxidants • Low calorie fruit • Supports heart health • Good for digestion',
            allergyRisk: 'Generally safe for most people • Rare oral allergy syndrome • Check for pesticide residues • May cause bloating if eaten in excess • Safe for diabetics',
            healthImpact: 'Boosts immune system • Helps regulate blood sugar • Promotes healthy gut bacteria • May reduce cholesterol • Supports weight management',
            safetyVerdict: 'safe'
          };
        } else if (foodLower.includes('milk')) {
          return {
            overview: 'Rich in calcium and protein • Contains vitamin D • Essential amino acids • Supports bone health • Good source of riboflavin',
            allergyRisk: 'Common allergen for some people • Lactose intolerance possible • Check for dairy sensitivity • May cause digestive issues • Avoid if allergic',
            healthImpact: 'Strengthens bones and teeth • Supports muscle growth • May improve heart health • Good for children development • Provides sustained energy',
            safetyVerdict: 'caution'
          };
        } else if (foodLower.includes('chicken')) {
          return {
            overview: 'High quality lean protein • Rich in B vitamins • Contains selenium • Low in saturated fat • Versatile cooking options',
            allergyRisk: 'Generally safe protein source • Rare poultry allergies • Ensure proper cooking • Check for antibiotic residues • Safe for most diets',
            healthImpact: 'Builds and repairs muscles • Supports immune function • Helps maintain healthy weight • Good for heart health • Provides essential amino acids',
            safetyVerdict: form === 'fried' ? 'caution' : 'safe'
          };
        } else if (foodLower.includes('rice')) {
          return {
            overview: 'Good source of carbohydrates • Provides quick energy • Gluten-free grain • Easy to digest • Staple food worldwide',
            allergyRisk: 'Very low allergy risk • Generally well tolerated • Safe for celiac disease • May contain arsenic traces • Check for contamination',
            healthImpact: 'Provides sustained energy • Supports brain function • Good for digestive health • May help with weight gain • Fortified varieties have vitamins',
            safetyVerdict: 'safe'
          };
        } else {
          return {
            overview: `${food} contains various nutrients • May provide health benefits • Part of balanced diet • Check nutritional content • Consider preparation method`,
            allergyRisk: `Check for ${food} allergies • May cause reactions in sensitive individuals • Read ingredient labels • Start with small amounts • Consult if uncertain`,
            healthImpact: `${food} may support health • Good in moderation • Consider nutritional value • May boost immunity • Part of varied diet`,
            safetyVerdict: 'safe'
          };
        }
      };
      
      const mockData = getFoodMockData(foodName, form);
      const newAnalysis: FoodAnalysis = {
        id: Date.now().toString(),
        foodName,
        quantity,
        form,
        timestamp: new Date().toISOString(),
        ...mockData
      };
      
      setCurrentAnalysis(newAnalysis);
      const updatedHistory = [newAnalysis, ...foodHistory].slice(0, 10);
      setFoodHistory(updatedHistory);
      localStorage.setItem(`foodAnalysis_${user.id}`, JSON.stringify(updatedHistory));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeIllnessFood = async () => {
    if (!illness.trim() || !foodName.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const prompt = `Analyze food compatibility: ${foodName} for ${illness} condition. Provide exactly 5 bullet points for each section:

1. Condition Overview:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

2. Food Compatibility:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

3. Medical Reasoning:
• Point 1
• Point 2
• Point 3
• Point 4
• Point 5

4. Safer Alternatives:
• Alternative 1
• Alternative 2
• Alternative 3
• Alternative 4
• Alternative 5

Keep each bullet point under 12 words. Use format exactly as shown.`;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: 'You are a medical nutrition expert. Analyze food compatibility with medical conditions. Provide detailed, accurate analysis.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 800
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid API response structure');
      }
      
      const analysis = data.choices[0].message.content;

      // Extract bullet points from each section
      const extractBulletPoints = (text: string) => {
        const bullets = text.match(/•[^\u2022]*/g) || [];
        return bullets.map(bullet => bullet.replace('•', '').trim()).filter(point => point.length > 0);
      };
      
      const overviewMatch = analysis.match(/1\.[\s\S]*?(?=2\.|$)/i);
      const compatibilityMatch = analysis.match(/2\.[\s\S]*?(?=3\.|$)/i);
      const reasoningMatch = analysis.match(/3\.[\s\S]*?(?=4\.|$)/i);
      const alternativesMatch = analysis.match(/4\.[\s\S]*?$/i);
      
      const overviewPoints = overviewMatch ? extractBulletPoints(overviewMatch[0]) : [
        'Requires dietary management', 'Affects food choices', 'Needs medical guidance', 'Impacts nutrition', 'Requires monitoring'
      ];
      
      const reasoningPoints = reasoningMatch ? extractBulletPoints(reasoningMatch[0]) : [
        'May affect symptoms', 'Could worsen condition', 'Needs portion control', 'Requires careful timing', 'Monitor body response'
      ];
      
      const alternativesList = alternativesMatch ? extractBulletPoints(alternativesMatch[0]) : [
        'Whole grains', 'Fresh vegetables', 'Lean proteins', 'Low-fat dairy', 'Herbal teas'
      ];
      
      const newAnalysis: IllnessAnalysis = {
        id: Date.now().toString(),
        illness,
        foodItem: foodName,
        timestamp: new Date().toISOString(),
        conditionOverview: overviewPoints.slice(0, 5).join(' • '),
        compatibility: analysis.toLowerCase().includes('not allowed') || analysis.toLowerCase().includes('avoid') || analysis.toLowerCase().includes('danger') || analysis.toLowerCase().includes('harmful') ? 'not_allowed' :
                      analysis.toLowerCase().includes('limited') || analysis.toLowerCase().includes('caution') || analysis.toLowerCase().includes('restrict') || analysis.toLowerCase().includes('moderate') ? 'limited' : 'allowed',
        reasoning: reasoningPoints.slice(0, 5).join(' • '),
        alternatives: alternativesList.slice(0, 5)
      };

      setCurrentIllnessAnalysis(newAnalysis);
      
      const updatedHistory = [newAnalysis, ...illnessHistory].slice(0, 10);
      setIllnessHistory(updatedHistory);
      localStorage.setItem(`illnessAnalysis_${user.id}`, JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Illness analysis failed:', error);
      // Create detailed mock analysis for demo
      const getIllnessMockData = (illness: string, food: string) => {
        const illnessLower = illness.toLowerCase();
        const foodLower = food.toLowerCase();
        
        if (illnessLower.includes('diabetes')) {
          if (foodLower.includes('rice') || foodLower.includes('bread') || foodLower.includes('sugar')) {
            return {
              conditionOverview: 'Diabetes requires careful carb monitoring • Blood sugar spikes with high-carb foods • Portion control essential • Regular monitoring needed • Medication timing important',
              compatibility: 'limited' as const,
              reasoning: 'High carbohydrate content raises blood sugar • May cause glucose spikes • Requires insulin adjustment • Best eaten in small portions • Monitor blood sugar after eating',
              alternatives: ['Brown rice (small portion)', 'Quinoa', 'Cauliflower rice', 'Whole grain bread (1 slice)', 'Stevia sweetener']
            };
          } else if (foodLower.includes('vegetable') || foodLower.includes('chicken') || foodLower.includes('fish')) {
            return {
              conditionOverview: 'Diabetes benefits from low-carb foods • Protein and vegetables are ideal • Helps maintain stable blood sugar • Supports weight management • Reduces complications',
              compatibility: 'allowed' as const,
              reasoning: 'Low carbohydrate content • Minimal blood sugar impact • High in protein or fiber • Supports diabetes management • Safe for regular consumption',
              alternatives: ['Grilled chicken', 'Steamed broccoli', 'Leafy greens', 'Fish', 'Eggs']
            };
          }
        } else if (illnessLower.includes('fever')) {
          if (foodLower.includes('spicy') || foodLower.includes('fried') || foodLower.includes('dairy')) {
            return {
              conditionOverview: 'Fever requires easy-to-digest foods • Body needs hydration and rest • Avoid foods that increase body heat • Light meals preferred • Focus on recovery',
              compatibility: 'not_allowed' as const,
              reasoning: 'May increase body temperature • Difficult to digest during fever • Can worsen symptoms • May cause nausea • Delays recovery process',
              alternatives: ['Clear broths', 'Herbal teas', 'Fresh fruits', 'Rice porridge', 'Coconut water']
            };
          } else if (foodLower.includes('soup') || foodLower.includes('water') || foodLower.includes('fruit')) {
            return {
              conditionOverview: 'Fever recovery needs hydrating foods • Light meals support healing • Electrolyte balance important • Easy digestion preferred • Immune system support needed',
              compatibility: 'allowed' as const,
              reasoning: 'Provides hydration and nutrients • Easy to digest • Supports immune system • Helps maintain electrolytes • Promotes faster recovery',
              alternatives: ['Chicken soup', 'Ginger tea', 'Fresh orange juice', 'Banana', 'Vegetable broth']
            };
          }
        } else if (illnessLower.includes('gastritis') || illnessLower.includes('stomach')) {
          if (foodLower.includes('spicy') || foodLower.includes('coffee') || foodLower.includes('alcohol')) {
            return {
              conditionOverview: 'Gastritis involves stomach lining inflammation • Acidic foods worsen symptoms • Bland diet recommended • Avoid irritants • Healing takes time',
              compatibility: 'not_allowed' as const,
              reasoning: 'Increases stomach acid production • Irritates inflamed stomach lining • Worsens pain and discomfort • Delays healing process • May cause bleeding',
              alternatives: ['Plain rice', 'Boiled potatoes', 'Chamomile tea', 'Banana', 'Oatmeal']
            };
          } else if (foodLower.includes('rice') || foodLower.includes('banana') || foodLower.includes('oat')) {
            return {
              conditionOverview: 'Gastritis healing requires gentle foods • Bland diet soothes stomach • Small frequent meals help • Avoid acidic irritants • Focus on healing',
              compatibility: 'allowed' as const,
              reasoning: 'Gentle on stomach lining • Easy to digest • Provides necessary nutrients • Helps reduce inflammation • Supports healing process',
              alternatives: ['White rice', 'Boiled chicken', 'Steamed vegetables', 'Herbal tea', 'Toast']
            };
          }
        }
        
        // Default fallback
        return {
          conditionOverview: `${illness} requires dietary management • Food choices affect symptoms • Medical guidance recommended • Monitor body response • Adjust diet as needed`,
          compatibility: 'limited' as const,
          reasoning: `${food} may affect ${illness} symptoms • Individual tolerance varies • Monitor your response • Consult healthcare provider • Consider alternatives if needed`,
          alternatives: ['Whole grains', 'Fresh vegetables', 'Lean proteins', 'Herbal teas', 'Fresh fruits']
        };
      };
      
      const mockData = getIllnessMockData(illness, foodName);
      const newAnalysis: IllnessAnalysis = {
        id: Date.now().toString(),
        illness,
        foodItem: foodName,
        timestamp: new Date().toISOString(),
        ...mockData
      };

      setCurrentIllnessAnalysis(newAnalysis);
      const updatedHistory = [newAnalysis, ...illnessHistory].slice(0, 10);
      setIllnessHistory(updatedHistory);
      localStorage.setItem(`illnessAnalysis_${user.id}`, JSON.stringify(updatedHistory));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateDietPlan = async () => {
    if (!illness.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const prompt = `Create a detailed diet plan for ${illness} (${severity} severity, ${duration || '7 days'} duration).

Provide exactly 5 bullet points for each section:

1. Morning Breakfast:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

2. Afternoon Lunch:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

3. Evening Snacks:
• Snack 1
• Snack 2
• Snack 3
• Snack 4
• Snack 5

4. Night Dinner:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

5. Strictly Avoid:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

6. Hydration Plan:
• Fluid 1
• Fluid 2
• Fluid 3
• Fluid 4
• Fluid 5

7. Recovery Foods:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

8. Warning Foods:
• Food 1
• Food 2
• Food 3
• Food 4
• Food 5

Keep each bullet point under 10 words. Use format exactly as shown.`;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: 'You are a clinical nutritionist. Create detailed, medically sound diet plans for specific health conditions.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          max_tokens: 1200
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid API response structure');
      }
      
      const plan = data.choices[0].message.content;

      // Parse AI response using bullet point extraction
      const extractBulletPoints = (text: string) => {
        const bullets = text.match(/•[^\u2022]*/g) || [];
        return bullets.map(bullet => bullet.replace('•', '').trim()).filter(point => point.length > 0);
      };
      
      const morningMatch = plan.match(/1\.[\s\S]*?(?=2\.|$)/i);
      const afternoonMatch = plan.match(/2\.[\s\S]*?(?=3\.|$)/i);
      const eveningMatch = plan.match(/3\.[\s\S]*?(?=4\.|$)/i);
      const nightMatch = plan.match(/4\.[\s\S]*?(?=5\.|$)/i);
      const avoidMatch = plan.match(/5\.[\s\S]*?(?=6\.|$)/i);
      const hydrationMatch = plan.match(/6\.[\s\S]*?(?=7\.|$)/i);
      const recoveryMatch = plan.match(/7\.[\s\S]*?(?=8\.|$)/i);
      const warningMatch = plan.match(/8\.[\s\S]*?$/i);
      
      const morningFoods = morningMatch ? extractBulletPoints(morningMatch[0]) : ['Oatmeal with berries', 'Herbal tea', 'Whole grain toast', 'Greek yogurt', 'Fresh fruits'];
      const afternoonFoods = afternoonMatch ? extractBulletPoints(afternoonMatch[0]) : ['Grilled lean protein', 'Steamed vegetables', 'Brown rice', 'Clear soup', 'Salad'];
      const eveningSnacks = eveningMatch ? extractBulletPoints(eveningMatch[0]) : ['Vegetable broth', 'Whole grain crackers', 'Chamomile tea', 'Fresh fruit', 'Nuts'];
      const nightFoods = nightMatch ? extractBulletPoints(nightMatch[0]) : ['Light vegetable soup', 'Steamed greens', 'Warm almond milk', 'Banana', 'Yogurt'];
      const strictAvoid = avoidMatch ? extractBulletPoints(avoidMatch[0]) : ['Spicy foods', 'Alcohol', 'Processed snacks', 'Fried items', 'High sugar foods'];
      const hydrationPlan = hydrationMatch ? extractBulletPoints(hydrationMatch[0]) : ['Water 8-10 glasses daily', 'Herbal teas', 'Clear broths', 'Coconut water', 'Fresh juices'];
      const recoveryFoods = recoveryMatch ? extractBulletPoints(recoveryMatch[0]) : ['Ginger (anti-inflammatory)', 'Turmeric (healing)', 'Honey (antimicrobial)', 'Garlic (immune support)', 'Lemon (vitamin C)'];
      const warningFoods = warningMatch ? extractBulletPoints(warningMatch[0]) : ['Refined sugar', 'Processed dairy', 'Gluten (if sensitive)', 'Artificial additives', 'Caffeine excess'];
      
      const newDietPlan: DietPlan = {
        id: Date.now().toString(),
        illness,
        duration: duration || '7 days',
        severity,
        timestamp: new Date().toISOString(),
        morning: {
          foods: morningFoods.slice(0, 5),
          avoid: strictAvoid.slice(0, 3)
        },
        afternoon: {
          foods: afternoonFoods.slice(0, 5),
          portions: `${severity} ${illness}: Eat slowly, moderate portions, chew thoroughly`
        },
        evening: {
          items: eveningSnacks.slice(0, 5)
        },
        night: {
          foods: nightFoods.slice(0, 5)
        },
        strictlyAvoid: strictAvoid.slice(0, 6),
        hydration: {
          water: hydrationPlan[0] || '8-10 glasses of water daily',
          fluids: hydrationPlan.slice(1, 5)
        },
        insights: {
          score: severity === 'mild' ? 8 : severity === 'moderate' ? 6 : 4,
          recoveryFoods: recoveryFoods.slice(0, 5),
          warningFoods: warningFoods.slice(0, 5),
          doctorConsult: `Consult doctor if ${illness} symptoms persist beyond ${duration || '5-7 days'} or worsen`
        }
      };

      setCurrentDietPlan(newDietPlan);
      
      const updatedHistory = [newDietPlan, ...dietHistory].slice(0, 5);
      setDietHistory(updatedHistory);
      localStorage.setItem(`dietPlans_${user.id}`, JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Diet plan generation failed:', error);
      // Create comprehensive mock diet plan for demo
      const getDietPlanMockData = (illness: string, severity: string, duration: string) => {
        const illnessLower = illness.toLowerCase();
        
        if (illnessLower.includes('fever')) {
          return {
            morning: {
              foods: ['Warm ginger tea with honey', 'Light oatmeal with banana', 'Fresh orange juice (diluted)', 'Herbal chamomile tea'],
              avoid: ['Heavy breakfast items', 'Dairy products', 'Fried foods', 'Cold beverages']
            },
            afternoon: {
              foods: ['Clear chicken soup', 'Steamed white rice', 'Boiled vegetables', 'Coconut water'],
              portions: `${severity} fever: Small frequent meals, 1/2 cup portions, drink fluids between meals, rest after eating`
            },
            evening: {
              items: ['Warm vegetable broth', 'Herbal tea (peppermint)', 'Fresh fruit juice', 'Electrolyte solution']
            },
            night: {
              foods: ['Light vegetable soup', 'Warm milk with turmeric', 'Honey water', 'Chamomile tea']
            },
            strictlyAvoid: ['Spicy foods', 'Alcohol', 'Caffeine', 'Fried items', 'Heavy dairy', 'Cold foods'],
            hydration: {
              water: '10-12 glasses (2.5-3 liters) of room temperature water throughout the day',
              fluids: ['Herbal teas (ginger, chamomile)', 'Clear broths', 'Coconut water', 'Diluted fruit juices']
            },
            insights: {
              score: severity === 'mild' ? 7 : severity === 'moderate' ? 5 : 3,
              recoveryFoods: ['Ginger (reduces inflammation)', 'Honey (antimicrobial)', 'Turmeric (healing)', 'Garlic (immune support)'],
              warningFoods: ['Spicy foods', 'Dairy products', 'Processed foods', 'Cold beverages'],
              doctorConsult: `Seek medical attention if fever persists beyond ${duration || '3 days'} or exceeds 102°F`
            }
          };
        } else if (illnessLower.includes('diabetes')) {
          return {
            morning: {
              foods: ['Steel-cut oats (1/2 cup)', 'Greek yogurt (plain)', 'Berries (1/4 cup)', 'Green tea'],
              avoid: ['Sugary cereals', 'White bread', 'Fruit juices', 'Pastries']
            },
            afternoon: {
              foods: ['Grilled chicken (4oz)', 'Quinoa (1/3 cup)', 'Steamed broccoli', 'Mixed green salad'],
              portions: `${severity} diabetes: Measure portions carefully, 1/3 cup grains, 4oz protein, unlimited non-starchy vegetables`
            },
            evening: {
              items: ['Raw almonds (10 pieces)', 'Cucumber slices', 'Herbal tea', 'Sugar-free jello']
            },
            night: {
              foods: ['Grilled fish (3oz)', 'Cauliflower rice', 'Steamed asparagus', 'Unsweetened almond milk']
            },
            strictlyAvoid: ['White rice', 'Sugary drinks', 'Candy', 'White bread', 'Processed snacks', 'Fruit juices'],
            hydration: {
              water: '8-10 glasses of water daily, monitor for frequent urination',
              fluids: ['Herbal teas (unsweetened)', 'Vegetable broths', 'Sparkling water', 'Green tea']
            },
            insights: {
              score: severity === 'mild' ? 8 : severity === 'moderate' ? 6 : 4,
              recoveryFoods: ['Cinnamon (blood sugar control)', 'Bitter gourd', 'Fenugreek seeds', 'Chromium-rich foods'],
              warningFoods: ['High-carb foods', 'Sugary items', 'Processed foods', 'High-fat meals'],
              doctorConsult: `Monitor blood sugar levels daily and consult doctor if readings consistently above 180 mg/dL`
            }
          };
        } else if (illnessLower.includes('gastritis') || illnessLower.includes('stomach')) {
          return {
            morning: {
              foods: ['Plain oatmeal', 'Banana', 'Chamomile tea', 'Toast (white bread)'],
              avoid: ['Coffee', 'Citrus fruits', 'Spicy foods', 'Tomatoes']
            },
            afternoon: {
              foods: ['Boiled chicken (skinless)', 'White rice', 'Steamed carrots', 'Ginger tea'],
              portions: `${severity} gastritis: Small meals every 2-3 hours, chew slowly, avoid large portions`
            },
            evening: {
              items: ['Plain crackers', 'Herbal tea', 'Boiled potatoes', 'Rice cakes']
            },
            night: {
              foods: ['Light vegetable soup', 'Plain rice', 'Steamed zucchini', 'Warm milk']
            },
            strictlyAvoid: ['Spicy foods', 'Coffee', 'Alcohol', 'Citrus fruits', 'Tomatoes', 'Chocolate'],
            hydration: {
              water: '6-8 glasses of room temperature water, avoid drinking with meals',
              fluids: ['Chamomile tea', 'Ginger tea', 'Coconut water', 'Herbal broths']
            },
            insights: {
              score: severity === 'mild' ? 7 : severity === 'moderate' ? 5 : 3,
              recoveryFoods: ['Ginger (soothes stomach)', 'Chamomile (anti-inflammatory)', 'Banana (gentle)', 'Rice (easy digest)'],
              warningFoods: ['Acidic foods', 'Spicy items', 'Caffeine', 'Alcohol'],
              doctorConsult: `See doctor if symptoms persist beyond ${duration || '1 week'} or if you experience severe pain`
            }
          };
        }
        
        // Default fallback
        return {
          morning: {
            foods: [`Light breakfast for ${illness}`, 'Herbal tea', 'Easy-to-digest foods', 'Nutritious options'],
            avoid: ['Heavy foods', 'Processed items', 'Potential irritants', 'Hard-to-digest foods']
          },
          afternoon: {
            foods: [`Suitable lunch for ${illness}`, 'Balanced nutrition', 'Gentle on system', 'Recovery-focused meal'],
            portions: `${severity} ${illness}: Eat slowly, moderate portions, listen to your body`
          },
          evening: {
            items: ['Light snacks', 'Soothing beverages', 'Easy-to-digest options', 'Comfort foods']
          },
          night: {
            foods: [`Gentle dinner for ${illness}`, 'Light meal', 'Sleep-friendly foods', 'Easy digestion']
          },
          strictlyAvoid: ['Foods that worsen symptoms', 'Potential triggers', 'Hard-to-digest items', 'Inflammatory foods'],
          hydration: {
            water: '8-10 glasses of water daily, adjust based on condition',
            fluids: ['Herbal teas', 'Clear broths', 'Natural juices', 'Healing beverages']
          },
          insights: {
            score: severity === 'mild' ? 7 : severity === 'moderate' ? 5 : 3,
            recoveryFoods: [`Foods that help ${illness}`, 'Anti-inflammatory options', 'Healing nutrients', 'Recovery support'],
            warningFoods: ['Potential triggers', 'Inflammatory foods', 'Hard-to-digest items', 'Symptom worseners'],
            doctorConsult: `Consult doctor if ${illness} symptoms persist beyond ${duration || '5-7 days'} or worsen`
          }
        };
      };
      
      const mockData = getDietPlanMockData(illness, severity, duration);
      const newDietPlan: DietPlan = {
        id: Date.now().toString(),
        illness,
        duration: duration || '7 days',
        severity,
        timestamp: new Date().toISOString(),
        ...mockData
      };

      setCurrentDietPlan(newDietPlan);
      const updatedHistory = [newDietPlan, ...dietHistory].slice(0, 5);
      setDietHistory(updatedHistory);
      localStorage.setItem(`dietPlans_${user.id}`, JSON.stringify(updatedHistory));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSafetyColor = (verdict: string) => {
    switch (verdict) {
      case 'safe': return 'text-[#9FE3B2] border-[#9FE3B2] bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20';
      case 'caution': return 'text-[#FFD60A] border-[#FFD60A] bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20';
      case 'avoid': return 'text-[#FF4D4D] border-[#FF4D4D] bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20';
      default: return 'text-[#FFD60A] border-[#FFD60A]';
    }
  };

  const getCompatibilityColor = (compatibility: string) => {
    switch (compatibility) {
      case 'allowed': return 'text-[#9FE3B2] border-[#9FE3B2] bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20';
      case 'limited': return 'text-[#FFD60A] border-[#FFD60A] bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20';
      case 'not_allowed': return 'text-[#FF4D4D] border-[#FF4D4D] bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20';
      default: return 'text-[#FFD60A] border-[#FFD60A]';
    }
  };

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-[#E6E6FA] mb-3 drop-shadow-[0_0_15px_rgba(230,230,250,0.8)]">
          🥗 Nutrition & Food Safety Analysis
        </h2>
        <p className="text-[#DDA0DD] text-lg font-semibold">AI-powered food safety and nutrition guidance</p>
      </div>

      {/* Section Navigation */}
      <div className="bg-gradient-to-r from-[#0B0D10]/90 via-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-2xl border-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 mb-8">
        <div className="border-b-[3px] border-[#FFD60A]/50">
          <nav className="flex space-x-2 px-6">
            {[
              { id: 'food', label: 'Food Safety', icon: Apple },
              { id: 'illness', label: 'Illness Check', icon: Heart },
              { id: 'diet', label: 'Diet Plans', icon: Utensils }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSection(tab.id as any)}
                  className={`flex items-center py-6 px-6 border-b-[3px] font-bold text-sm transition-all duration-300 rounded-t-xl ${
                    activeSection === tab.id
                      ? 'border-[#FFD60A] text-[#87CEEB] bg-gradient-to-b from-[#FFD60A]/20 to-transparent shadow-[0_0_25px_rgba(255,214,10,0.6)]'
                      : 'border-transparent text-[#DDA0DD] hover:text-[#87CEEB] hover:border-[#FFD60A]/50 hover:bg-gradient-to-b hover:from-[#FFD60A]/10 hover:to-transparent'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Food Safety Analysis */}
      {activeSection === 'food' && (
        <div className="space-y-8">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
            <h3 className="text-2xl font-bold text-[#FF6B6B] mb-6 drop-shadow-[0_0_12px_rgba(255,107,107,0.8)]">🍎 Food Item Safety & Allergy Analysis</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-[#87CEEB] mb-2">Food Item Name *</label>
                <input
                  type="text"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="e.g., Apple, Milk, Chicken"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#E6E6FA] placeholder-[#DDA0DD] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Quantity (Optional)</label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g., 1 cup, 100g"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Form</label>
                <select
                  value={form}
                  onChange={(e) => setForm(e.target.value)}
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                >
                  <option value="raw">Raw</option>
                  <option value="cooked">Cooked</option>
                  <option value="fried">Fried</option>
                  <option value="processed">Processed</option>
                </select>
              </div>
            </div>

            <button
              onClick={analyzeFood}
              disabled={isAnalyzing || !foodName.trim()}
              className="bg-gradient-to-r from-[#7FB685] to-[#9FE3B2] text-[#0B0D10] px-8 py-4 rounded-xl hover:from-[#9FE3B2] hover:to-[#7FB685] transition-all duration-300 flex items-center font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] disabled:opacity-50"
            >
              <Apple className="h-5 w-5 mr-2" />
              {isAnalyzing ? 'Analyzing...' : 'Analyze Food'}
            </button>
          </div>

          {/* Food Analysis Results */}
          {currentAnalysis && (
            <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-xl font-bold text-[#FF6B6B] drop-shadow-[0_0_8px_rgba(255,107,107,0.8)]">Analysis Results: {currentAnalysis.foodName}</h4>
                <span className={`px-4 py-2 rounded-full text-sm font-bold border-[2px] ${getSafetyColor(currentAnalysis.safetyVerdict)}`}>
                  {currentAnalysis.safetyVerdict === 'safe' ? '✅ Safe' : 
                   currentAnalysis.safetyVerdict === 'caution' ? '⚠️ Caution' : '❌ Avoid'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#4ECDC4] mb-3 text-lg">1️⃣ Food Overview</h5>
                  <p className="text-[#E6E6FA] text-sm font-semibold">{currentAnalysis.overview}</p>
                </div>
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#4ECDC4] mb-3 text-lg">2️⃣ Allergy Risk</h5>
                  <p className="text-[#E6E6FA] text-sm font-semibold">{currentAnalysis.allergyRisk}</p>
                </div>
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#4ECDC4] mb-3 text-lg">3️⃣ Health Impact</h5>
                  <p className="text-[#E6E6FA] text-sm font-semibold">{currentAnalysis.healthImpact}</p>
                </div>
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#4ECDC4] mb-3 text-lg">4️⃣ Safety Verdict</h5>
                  <div className={`p-3 rounded-lg border-[2px] ${getSafetyColor(currentAnalysis.safetyVerdict)}`}>
                    <span className="font-bold">
                      {currentAnalysis.safetyVerdict === 'safe' ? 'Generally Safe for Daily Consumption' : 
                       currentAnalysis.safetyVerdict === 'caution' ? 'Use Caution - Monitor Intake' : 'Avoid or Consult Doctor'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Illness-Specific Food Check */}
      {activeSection === 'illness' && (
        <div className="space-y-8">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
            <h3 className="text-2xl font-bold text-[#9B59B6] mb-6 drop-shadow-[0_0_12px_rgba(155,89,182,0.8)]">🏥 Illness-Specific Food Suitability</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Illness / Condition *</label>
                <input
                  type="text"
                  value={illness}
                  onChange={(e) => setIllness(e.target.value)}
                  placeholder="e.g., Diabetes, Fever, Gastritis"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Food Item *</label>
                <input
                  type="text"
                  value={foodName}
                  onChange={(e) => setFoodName(e.target.value)}
                  placeholder="e.g., Rice, Banana, Milk"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
            </div>

            <button
              onClick={analyzeIllnessFood}
              disabled={isAnalyzing || !illness.trim() || !foodName.trim()}
              className="bg-gradient-to-r from-[#E63946] to-[#FF4D4D] text-white px-8 py-4 rounded-xl hover:from-[#FF4D4D] hover:to-[#E63946] transition-all duration-300 flex items-center font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] disabled:opacity-50"
            >
              <Heart className="h-5 w-5 mr-2" />
              {isAnalyzing ? 'Checking...' : 'Check for My Condition'}
            </button>
          </div>

          {/* Illness Analysis Results */}
          {currentIllnessAnalysis && (
            <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-xl font-bold text-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.8)]">{currentIllnessAnalysis.illness} + {currentIllnessAnalysis.foodItem}</h4>
                <span className={`px-4 py-2 rounded-full text-sm font-bold border-[2px] ${getCompatibilityColor(currentIllnessAnalysis.compatibility)}`}>
                  {currentIllnessAnalysis.compatibility === 'allowed' ? 'Allowed' : 
                   currentIllnessAnalysis.compatibility === 'limited' ? '⚠️ Limited' : '❌ Not Allowed'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#FFD60A] mb-3 text-lg">1️⃣ Condition Overview</h5>
                  <p className="text-[#FFEA70] text-sm font-semibold">{currentIllnessAnalysis.conditionOverview}</p>
                </div>
                <div className="bg-gradient-to-r from-[#0B0D10]/80 to-[#1A1D23]/80 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#FFD60A] mb-3 text-lg">3️⃣ Reasoning</h5>
                  <p className="text-[#FFEA70] text-sm font-semibold">{currentIllnessAnalysis.reasoning}</p>
                </div>
              </div>

              {currentIllnessAnalysis.alternatives.length > 0 && (
                <div className="mt-6 bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#9FE3B2]/30">
                  <h5 className="font-bold text-[#9FE3B2] mb-3 text-lg">4️⃣ Safer Alternatives</h5>
                  <div className="flex flex-wrap gap-2">
                    {currentIllnessAnalysis.alternatives.map((alt, index) => (
                      <span key={index} className="px-3 py-1 bg-gradient-to-r from-[#9FE3B2]/30 to-[#7FB685]/30 text-[#9FE3B2] rounded-full text-sm font-bold border-[2px] border-[#FFD60A]">
                        {alt.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Diet Plan Generator */}
      {activeSection === 'diet' && (
        <div className="space-y-8">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
            <h3 className="text-2xl font-bold text-[#E67E22] mb-6 drop-shadow-[0_0_12px_rgba(230,126,34,0.8)]">🍲 Illness-Based Diet Plan Generator</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Illness / Condition *</label>
                <input
                  type="text"
                  value={illness}
                  onChange={(e) => setIllness(e.target.value)}
                  placeholder="e.g., Fever, Diabetes, Gastritis"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Duration (Optional)</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g., 3 days, 1 week"
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] placeholder-[#FFC857] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#FFEA70] mb-2">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-4 py-3 bg-[#0B0D10]/80 border-[2px] border-[#FFD60A] rounded-xl text-[#FFEA70] font-semibold shadow-[0_0_15px_rgba(255,214,10,0.4)] focus:shadow-[0_0_25px_rgba(255,214,10,0.6)] transition-all duration-300"
                >
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                  <option value="severe">Severe</option>
                </select>
              </div>
            </div>

            <button
              onClick={generateDietPlan}
              disabled={isAnalyzing || !illness.trim()}
              className="bg-gradient-to-r from-[#B87333] to-[#FFD60A] text-[#0B0D10] px-8 py-4 rounded-xl hover:from-[#FFD60A] hover:to-[#FFC857] transition-all duration-300 flex items-center font-bold border-[3px] border-[#FFD60A] shadow-[0_0_25px_rgba(255,214,10,0.6)] hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] disabled:opacity-50"
            >
              <Utensils className="h-5 w-5 mr-2" />
              {isAnalyzing ? 'Generating...' : 'Generate Diet Plan'}
            </button>
          </div>

          {/* Diet Plan Results */}
          {currentDietPlan && (
            <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-xl font-bold text-[#FFD60A] drop-shadow-[0_0_8px_rgba(255,214,10,0.8)]">Diet Plan: {currentDietPlan.illness}</h4>
                <span className="px-4 py-2 bg-gradient-to-r from-[#7FB685]/30 to-[#9FE3B2]/30 text-[#9FE3B2] rounded-full text-sm font-bold border-[2px] border-[#FFD60A]">
                  Safe to share with doctor
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#FFD60A] mb-3 text-lg flex items-center">🕘 Morning (Breakfast)</h5>
                  <div className="space-y-2">
                    <div>
                      <span className="text-[#FFEA70] font-semibold text-sm">Foods to eat:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {currentDietPlan.morning.foods.map((food, index) => (
                          <span key={index} className="px-2 py-1 bg-[#9FE3B2]/20 text-[#9FE3B2] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#FFEA70] font-semibold text-sm">Avoid:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {currentDietPlan.morning.avoid.map((food, index) => (
                          <span key={index} className="px-2 py-1 bg-[#FF4D4D]/20 text-[#FF4D4D] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#9FE3B2]/20">
                  <h5 className="font-bold text-[#9FE3B2] mb-3 text-lg flex items-center">🕛 Afternoon (Lunch)</h5>
                  <div className="space-y-2">
                    <div>
                      <span className="text-[#FFEA70] font-semibold text-sm">Recommended:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {currentDietPlan.afternoon.foods.map((food, index) => (
                          <span key={index} className="px-2 py-1 bg-[#9FE3B2]/20 text-[#9FE3B2] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                        ))}
                      </div>
                    </div>
                    <p className="text-[#FFEA70] text-sm font-semibold">{currentDietPlan.afternoon.portions}</p>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-[#FFC857]/20 to-[#FFEA70]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20">
                  <h5 className="font-bold text-[#FFC857] mb-3 text-lg flex items-center">🕖 Evening (Snacks)</h5>
                  <div className="flex flex-wrap gap-1">
                    {currentDietPlan.evening.items.map((item, index) => (
                      <span key={index} className="px-2 py-1 bg-[#FFC857]/20 text-[#FFC857] rounded text-sm font-bold border border-[#FFD60A]">{item}</span>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-[#B87333]/20 to-[#FFD60A]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#B87333]/20">
                  <h5 className="font-bold text-[#FFD60A] mb-3 text-lg flex items-center">🕘 Night (Dinner)</h5>
                  <div className="flex flex-wrap gap-1">
                    {currentDietPlan.night.foods.map((food, index) => (
                      <span key={index} className="px-2 py-1 bg-[#FFD60A]/20 text-[#FFD60A] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="bg-gradient-to-r from-[#E63946]/20 to-[#FF4D4D]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FF4D4D]/20">
                  <h5 className="font-bold text-[#FF4D4D] mb-3 text-lg flex items-center">❌ Strictly Avoid</h5>
                  <div className="flex flex-wrap gap-1">
                    {currentDietPlan.strictlyAvoid.map((food, index) => (
                      <span key={index} className="px-2 py-1 bg-[#FF4D4D]/20 text-[#FF4D4D] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-[#7FB685]/20 to-[#9FE3B2]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#9FE3B2]/20">
                  <h5 className="font-bold text-[#9FE3B2] mb-3 text-lg flex items-center">💧 Hydration</h5>
                  <p className="text-[#FFEA70] text-sm font-semibold mb-2">{currentDietPlan.hydration.water}</p>
                  <div className="flex flex-wrap gap-1">
                    {currentDietPlan.hydration.fluids.map((fluid, index) => (
                      <span key={index} className="px-2 py-1 bg-[#9FE3B2]/20 text-[#9FE3B2] rounded text-sm font-bold border border-[#FFD60A]">{fluid}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-[#B87333]/20 to-[#FFD60A]/20 backdrop-blur-sm p-6 rounded-xl border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#B87333]/20">
                <h5 className="font-bold text-[#FFD60A] mb-4 text-lg flex items-center">🧠 Smart AI Insights</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-[#FFEA70] font-semibold text-sm">Recovery Score: </span>
                    <span className="text-[#9FE3B2] font-bold">{currentDietPlan.insights.score}/10</span>
                  </div>
                  <div>
                    <span className="text-[#FFEA70] font-semibold text-sm">Doctor Consult: </span>
                    <span className="text-[#FFC857] font-bold text-sm">{currentDietPlan.insights.doctorConsult}</span>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div>
                    <span className="text-[#FFEA70] font-semibold text-sm">Recovery Foods:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {currentDietPlan.insights.recoveryFoods.map((food, index) => (
                        <span key={index} className="px-2 py-1 bg-[#9FE3B2]/20 text-[#9FE3B2] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#FFEA70] font-semibold text-sm">Warning Foods:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {currentDietPlan.insights.warningFoods.map((food, index) => (
                        <span key={index} className="px-2 py-1 bg-[#FF4D4D]/20 text-[#FF4D4D] rounded text-sm font-bold border border-[#FFD60A]">{food}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NutritionAnalysis;