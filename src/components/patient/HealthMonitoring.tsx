import React, { useState, useEffect } from 'react';
import { User, HealthData } from '../../types';
import { Plus, TrendingUp, Heart, Droplets, Thermometer, Weight, Activity, Brain, RefreshCw, BarChart3, LineChart, PieChart, Radar } from 'lucide-react';
import { LineChart as RechartsLine, AreaChart, BarChart, PieChart as RechartsPie, RadarChart, ScatterChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Line, Area, Bar, Cell, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Scatter } from 'recharts';
import { analyzeHealthData, AIAnalysis } from '../../services/aiService';
import { healthDataService } from '../../services/healthDataService';
import { customChartService, CustomChart, CustomChartData } from '../../services/customChartService';

interface HealthMonitoringProps {
  user: User;
}

type ChartType = 'line' | 'area' | 'bar' | 'scatter';

const HealthMonitoring: React.FC<HealthMonitoringProps> = ({ user }) => {
  const [healthData, setHealthData] = useState<HealthData[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [combinedChartType, setCombinedChartType] = useState<ChartType>('line');
  const [chartTypes, setChartTypes] = useState<Record<string, ChartType>>({
    systolic: 'line',
    diastolic: 'line',
    bloodSugar: 'line',
    heartRate: 'line',
    oxygenLevel: 'line',
    temperature: 'line',
    weight: 'line'
  });
  const [showCustomChartModal, setShowCustomChartModal] = useState(false);
  const [customCharts, setCustomCharts] = useState<CustomChart[]>([]);
  const [customChartData, setCustomChartData] = useState<Record<string, CustomChartData[]>>({});
  const [newChart, setNewChart] = useState({
    name: '',
    metrics: ''
  });
  const [showDataLogModal, setShowDataLogModal] = useState(false);
  const [selectedChart, setSelectedChart] = useState<string>('');
  const [customData, setCustomData] = useState<{[key: string]: string}>({});
  const [formData, setFormData] = useState({
    systolic: '',
    diastolic: '',
    bloodSugar: '',
    heartRate: '',
    oxygenLevel: '',
    temperature: '',
    weight: '',
    symptoms: ''
  });

  useEffect(() => {
    loadHealthData();
    loadCustomCharts();
  }, [user.id]);

  const loadHealthData = async () => {
    try {
      const data = await healthDataService.getHealthData(user.id);
      setHealthData(data);
      
      if (data.length > 0) {
        performAIAnalysis(data);
      }
    } catch (error) {
      console.error('Error loading health data:', error);
    }
  };

  const loadCustomCharts = async () => {
    try {
      const charts = await customChartService.getCharts(user.id);
      setCustomCharts(charts);
      
      const chartDataMap: Record<string, CustomChartData[]> = {};
      for (const chart of charts) {
        const data = await customChartService.getChartData(chart.id);
        chartDataMap[chart.id] = data;
      }
      setCustomChartData(chartDataMap);
    } catch (error) {
      console.error('Error loading custom charts:', error);
    }
  };

  const performAIAnalysis = async (data: HealthData[]) => {
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeHealthData(data);
      setAiAnalysis(analysis);
    } catch (error) {
      console.error('AI Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const newHealthData = {
        bloodPressure: {
          systolic: parseInt(formData.systolic),
          diastolic: parseInt(formData.diastolic)
        },
        bloodSugar: parseInt(formData.bloodSugar),
        heartRate: parseInt(formData.heartRate),
        oxygenLevel: parseInt(formData.oxygenLevel),
        temperature: parseFloat(formData.temperature),
        weight: parseFloat(formData.weight),
        notes: formData.symptoms
      };

      await healthDataService.addHealthData(user.id, newHealthData);
      await loadHealthData();
      
      setFormData({
        systolic: '',
        diastolic: '',
        bloodSugar: '',
        heartRate: '',
        oxygenLevel: '',
        temperature: '',
        weight: '',
        symptoms: ''
      });
      setShowForm(false);
    } catch (error) {
      console.error('Error saving health data:', error);
      alert('Error saving health data');
    }
  };

  const getHealthStatus = (value: number, type: string) => {
    switch (type) {
      case 'systolic':
        if (value < 120) return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
        if (value >= 120 && value <= 139) return { status: 'warning', color: '#FFD60A', glow: '#FFC857' };
        return { status: 'critical', color: '#E63946', glow: '#FF4D4D' };
      case 'diastolic':
        if (value < 80) return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
        if (value >= 80 && value <= 89) return { status: 'warning', color: '#FFD60A', glow: '#FFC857' };
        return { status: 'critical', color: '#E63946', glow: '#FF4D4D' };
      case 'bloodSugar':
        if (value >= 70 && value <= 139) return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
        if (value >= 140 && value <= 199) return { status: 'warning', color: '#FFD60A', glow: '#FFC857' };
        return { status: 'critical', color: '#E63946', glow: '#FF4D4D' };
      case 'heartRate':
        if (value >= 60 && value <= 100) return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
        if ((value >= 50 && value <= 59) || (value >= 101 && value <= 120)) return { status: 'warning', color: '#FFD60A', glow: '#FFC857' };
        return { status: 'critical', color: '#E63946', glow: '#FF4D4D' };
      case 'oxygenLevel':
        if (value >= 95) return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
        if (value >= 90 && value <= 94) return { status: 'warning', color: '#FFD60A', glow: '#FFC857' };
        return { status: 'critical', color: '#E63946', glow: '#FF4D4D' };
      default:
        return { status: 'normal', color: '#00FF7F', glow: '#32FF8A' };
    }
  };

  const prepareChartData = (metric: string) => {
    return healthData.slice(0, 10).reverse().map((data, index) => {
      const date = new Date(data.date);
      let value;
      switch (metric) {
        case 'systolic': value = data.bloodPressure.systolic; break;
        case 'diastolic': value = data.bloodPressure.diastolic; break;
        case 'bloodSugar': value = data.bloodSugar; break;
        case 'heartRate': value = data.heartRate; break;
        case 'oxygenLevel': value = data.oxygenLevel; break;
        case 'temperature': value = data.temperature; break;
        case 'weight': value = data.weight; break;
        default: value = 0;
      }
      return {
        date: date.toLocaleDateString(),
        time: date.toLocaleTimeString(),
        value,
        name: `Reading ${index + 1}`,
        fill: getHealthStatus(value, metric).color
      };
    });
  };

  const prepareCombinedChartData = () => {
    return healthData.slice(0, 10).reverse().map(data => {
      const date = new Date(data.date);
      return {
        date: date.toLocaleDateString(),
        time: date.toLocaleTimeString(),
        systolic: data.bloodPressure.systolic,
        diastolic: data.bloodPressure.diastolic,
        bloodSugar: data.bloodSugar,
        heartRate: data.heartRate,
        oxygenLevel: data.oxygenLevel,
        temperature: data.temperature,
        weight: data.weight
      };
    });
  };

  const getChartTitleColor = (metric: string) => {
    const colors = {
      systolic: '#FF1493',     // Deep Pink
      diastolic: '#00CED1',    // Dark Turquoise
      bloodSugar: '#FF4500',   // Orange Red
      heartRate: '#32CD32',    // Lime Green
      oxygenLevel: '#9370DB',  // Medium Purple
      temperature: '#FFD700',  // Gold
      weight: '#FF69B4'       // Hot Pink
    };
    return colors[metric as keyof typeof colors] || '#EAEAEA';
  };

  const renderChart = (metric: string, title: string, icon: React.ReactNode, unit: string) => {
    const chartData = prepareChartData(metric);
    const chartType = chartTypes[metric];
    const latestValue = healthData[0] ? (() => {
      switch (metric) {
        case 'systolic': return healthData[0].bloodPressure.systolic;
        case 'diastolic': return healthData[0].bloodPressure.diastolic;
        case 'bloodSugar': return healthData[0].bloodSugar;
        case 'heartRate': return healthData[0].heartRate;
        case 'oxygenLevel': return healthData[0].oxygenLevel;
        case 'temperature': return healthData[0].temperature;
        case 'weight': return healthData[0].weight;
        default: return 0;
      }
    })() : 0;

    const status = getHealthStatus(latestValue, metric);
    const titleColor = getChartTitleColor(metric);

    return (
      <div key={metric} className="rounded-2xl p-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 hover:shadow-[0_0_40px_rgba(255,214,10,0.8)] transition-all duration-300" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        backdropFilter: 'blur(20px)'
      }}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <div style={{ color: status.color, filter: `drop-shadow(0 0 8px ${status.glow})` }}>
              {icon}
            </div>
            <h3 className="text-lg font-semibold ml-3" style={{ 
              color: titleColor,
              filter: `drop-shadow(0 0 12px ${titleColor}80)`,
              textShadow: `0 0 20px ${titleColor}60`
            }}>{title}</h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold" style={{ 
              color: status.color,
              filter: `drop-shadow(0 0 12px ${status.glow})`,
              textShadow: `0 0 20px ${status.glow}`
            }}>
              {latestValue}{unit}
            </span>
            <select
              value={chartType}
              onChange={(e) => setChartTypes(prev => ({ ...prev, [metric]: e.target.value as ChartType }))}
              className="text-sm rounded px-2 py-1"
              style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '1px solid rgba(161, 161, 170, 0.3)',
                color: '#EAEAEA'
              }}
            >
              <option value="line">Line</option>
              <option value="area">Area</option>
              <option value="bar">Bar</option>
              <option value="scatter">Scatter</option>
            </select>
          </div>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'line' && (
              <RechartsLine data={chartData}>
                <defs>
                  <linearGradient id="greenGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#00FF00" />
                    <stop offset="100%" stopColor="#32CD32" />
                  </linearGradient>
                  <linearGradient id="redGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF0000" />
                    <stop offset="100%" stopColor="#DC143C" />
                  </linearGradient>
                  <linearGradient id="yellowGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFF00" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Line type="monotone" dataKey="value" stroke={status.color} strokeWidth={3} 
                      dot={{ fill: status.color, strokeWidth: 2, r: 4, filter: `drop-shadow(0 0 6px ${status.glow})` }} />
              </RechartsLine>
            )}
            {chartType === 'area' && (
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="greenGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#00FF00" />
                    <stop offset="100%" stopColor="#32CD32" />
                  </linearGradient>
                  <linearGradient id="redGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF0000" />
                    <stop offset="100%" stopColor="#DC143C" />
                  </linearGradient>
                  <linearGradient id="yellowGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFF00" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Area type="monotone" dataKey="value" stroke={status.color} fill="url(#greenGradient)" />
              </AreaChart>
            )}
            {chartType === 'bar' && (
              <BarChart data={chartData}>
                <defs>
                  <linearGradient id="greenGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#00FF00" />
                    <stop offset="100%" stopColor="#32CD32" />
                  </linearGradient>
                  <linearGradient id="redGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF0000" />
                    <stop offset="100%" stopColor="#DC143C" />
                  </linearGradient>
                  <linearGradient id="yellowGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFF00" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Bar dataKey="value" fill="url(#greenGradient)" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
            {chartType === 'scatter' && (
              <ScatterChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis dataKey="value" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Scatter dataKey="value" fill={status.color} />
              </ScatterChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const getHealthScoreEmoji = (score: number) => {
    if (score >= 90) return '😊';
    if (score >= 75) return '😐';
    if (score >= 60) return '⚠️';
    return '🚨';
  };

  const getDoctorRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'green': return { bg: 'rgba(127, 182, 133, 0.2)', border: 'rgba(159, 227, 178, 0.6)', text: '#9FE3B2' };
      case 'yellow': return { bg: 'rgba(255, 214, 10, 0.2)', border: 'rgba(255, 200, 87, 0.6)', text: '#FFC857' };
      case 'red': return { bg: 'rgba(230, 57, 70, 0.2)', border: 'rgba(255, 77, 77, 0.6)', text: '#FF4D4D' };
      default: return { bg: 'rgba(161, 161, 170, 0.2)', border: 'rgba(161, 161, 170, 0.6)', text: '#E6A15C' };
    }
  };

  const availableMetrics = [
    'systolic', 'diastolic', 'bloodSugar', 'heartRate', 'oxygenLevel', 'temperature', 'weight',
    'steps', 'sleep', 'water', 'calories', 'mood', 'stress', 'energy', 'pain'
  ];

  const createCustomChart = async () => {
    if (!newChart.name || !newChart.metrics.trim()) return;
    
    try {
      const metricsArray = newChart.metrics.split(',').map(m => m.trim()).filter(m => m);
      const chart = await customChartService.createChart(user.id, newChart.name, metricsArray);
      
      await loadCustomCharts();
      setNewChart({ name: '', metrics: '' });
      setShowCustomChartModal(false);
    } catch (error) {
      console.error('Error creating custom chart:', error);
      alert('Error creating custom chart');
    }
  };

  const deleteCustomChart = async (chartId: string) => {
    try {
      await customChartService.deleteChart(chartId);
      await loadCustomCharts();
    } catch (error) {
      console.error('Error deleting custom chart:', error);
      alert('Error deleting custom chart');
    }
  };

  const logCustomData = async () => {
    if (!selectedChart) return;
    
    try {
      const dataValues: Record<string, number> = {};
      Object.entries(customData).forEach(([key, value]) => {
        dataValues[key] = parseFloat(value) || 0;
      });
      
      await customChartService.addChartData(selectedChart, dataValues);
      await loadCustomCharts();
      
      setCustomData({});
      setShowDataLogModal(false);
    } catch (error) {
      console.error('Error logging custom data:', error);
      alert('Error logging custom data');
    }
  };

  const prepareCustomChartData = (chart: CustomChart) => {
    const chartData = customChartData[chart.id] || [];
    return chartData.slice(0, 10).reverse().map((entry, index) => {
      const date = new Date(entry.recorded_at);
      const result: any = {
        date: date.toLocaleDateString(),
        time: date.toLocaleTimeString(),
        name: `Entry ${index + 1}`
      };
      
      chart.metrics.forEach((metric: string) => {
        result[metric] = entry.data_values[metric] || 0;
      });
      
      return result;
    });
  };

  const updateChartType = async (chartId: string, newType: ChartType) => {
    try {
      await customChartService.updateChartType(chartId, newType);
      await loadCustomCharts();
    } catch (error) {
      console.error('Error updating chart type:', error);
    }
  };

  const renderCustomChart = (chart: CustomChart) => {
    const chartData = prepareCustomChartData(chart);
    const colors = ['#FF0080', '#00FF80', '#8000FF', '#FF8000', '#0080FF', '#FF4080', '#80FF00', '#4000FF'];
    
    return (
      <div key={chart.id} className="rounded-2xl p-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
        backgroundColor: 'rgba(17, 20, 24, 0.9)',
        backdropFilter: 'blur(20px)'
      }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold" style={{ color: '#00BFFF' }}>{chart.chart_name}</h3>
          <div className="flex items-center gap-3">
            <select
              value={chart.chart_type}
              onChange={(e) => updateChartType(chart.id, e.target.value as ChartType)}
              className="text-sm rounded px-2 py-1" style={{
                backgroundColor: 'rgba(26, 30, 36, 0.8)',
                border: '1px solid rgba(161, 161, 170, 0.3)',
                color: '#EAEAEA'
              }}
            >
              <option value="line">Line</option>
              <option value="area">Area</option>
              <option value="bar">Bar</option>
              <option value="scatter">Scatter</option>
            </select>
            <button
              onClick={() => {
                setSelectedChart(chart.id);
                setShowDataLogModal(true);
              }}
              className="px-4 py-2 rounded-lg text-sm font-bold" style={{
                background: 'linear-gradient(135deg, #32CD32, #228B22)',
                color: 'white',
                border: '2px solid #FFD60A'
              }}
            >
              Log Data
            </button>
            <button
              onClick={() => deleteCustomChart(chart.id)}
              className="px-4 py-2 rounded-lg text-sm font-bold" style={{
                background: 'linear-gradient(135deg, #E74C3C, #C0392B)',
                color: 'white',
                border: '2px solid #FFD60A'
              }}
            >
              Delete
            </button>
          </div>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            {chart.chart_type === 'line' && (
              <RechartsLine data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Legend />
                {chart.metrics.map((metric: string, index: number) => (
                  <Line key={metric} type="monotone" dataKey={metric} stroke={colors[index % colors.length]} strokeWidth={3} name={metric} />
                ))}
              </RechartsLine>
            )}
            {chart.chart_type === 'area' && (
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Legend />
                {chart.metrics.map((metric: string, index: number) => (
                  <Area key={metric} type="monotone" dataKey={metric} stackId="1" stroke={colors[index % colors.length]} fill={`${colors[index % colors.length]}40`} name={metric} />
                ))}
              </AreaChart>
            )}
            {chart.chart_type === 'bar' && (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Legend />
                {chart.metrics.map((metric: string, index: number) => (
                  <Bar key={metric} dataKey={metric} fill={colors[index % colors.length]} name={metric} />
                ))}
              </BarChart>
            )}
            {chart.chart_type === 'scatter' && (
              <ScatterChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                <Tooltip contentStyle={{
                  backgroundColor: 'rgba(17, 20, 24, 0.95)',
                  border: '1px solid rgba(184, 115, 51, 0.3)',
                  borderRadius: '12px',
                  color: '#EAEAEA'
                }} />
                <Legend />
                {chart.metrics.map((metric: string, index: number) => (
                  <Scatter key={metric} dataKey={metric} fill={colors[index % colors.length]} name={metric} />
                ))}
              </ScatterChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    );
  };
  const getDoctorRecommendationText = (recommendation: string) => {
    switch (recommendation) {
      case 'green': return '🟢 No immediate action required';
      case 'yellow': return '🟡 Inform doctor during next consultation';
      case 'red': return '🔴 Strongly recommended to contact doctor';
      default: return 'Recommendation pending';
    }
  };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#0B0D10' }}>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-5xl font-bold mb-3" style={{ 
            color: '#00FFFF', 
            filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))',
            textShadow: '0 0 25px rgba(0,255,255,0.6)'
          }}>Daily Health Tracker</h2>
          <p className="text-xl" style={{ 
            color: '#FF69B4',
            filter: 'drop-shadow(0 0 10px rgba(255,105,180,0.6))',
            textShadow: '0 0 15px rgba(255,105,180,0.4)'
          }}>Advanced monitoring with AI-powered insights</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCustomChartModal(true)}
            className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center"
            style={{
              background: 'linear-gradient(135deg, #9370DB, #8A2BE2)',
              color: '#EAEAEA',
              border: '1px solid rgba(147, 112, 219, 0.3)',
              boxShadow: '0 0 20px rgba(147, 112, 219, 0.4)'
            }}
          >
            <BarChart3 className="h-5 w-5 mr-2" />
            Create Chart
          </button>
          {healthData.length > 0 && (
            <button
              onClick={() => performAIAnalysis(healthData)}
              disabled={isAnalyzing}
              className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #B87333, #FF9F43)',
                color: '#EAEAEA',
                border: '1px solid rgba(255, 159, 67, 0.3)',
                boxShadow: '0 0 20px rgba(255, 159, 67, 0.4), inset 0 1px 0 rgba(255, 216, 168, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 0 30px rgba(255, 159, 67, 0.6), inset 0 1px 0 rgba(255, 216, 168, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 0 20px rgba(255, 159, 67, 0.4), inset 0 1px 0 rgba(255, 216, 168, 0.2)';
              }}
            >
              {isAnalyzing ? (
                <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
              ) : (
                <Brain className="h-5 w-5 mr-2" />
              )}
              {isAnalyzing ? 'Analyzing...' : 'Re-analyze'}
            </button>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-6 py-3 rounded-xl transition-all duration-400 flex items-center"
            style={{
              background: 'linear-gradient(135deg, #7FB685, #9FE3B2)',
              color: '#0B0D10',
              border: '1px solid rgba(159, 227, 178, 0.3)',
              boxShadow: '0 0 20px rgba(159, 227, 178, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 0 30px rgba(42, 245, 197, 0.6)';
              e.currentTarget.style.background = 'linear-gradient(135deg, #9FE3B2, #2AF5C5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 0 20px rgba(159, 227, 178, 0.4)';
              e.currentTarget.style.background = 'linear-gradient(135deg, #7FB685, #9FE3B2)';
            }}
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Add Entry Form */}
      {showForm && (
        <div className="rounded-2xl p-8 mb-8 border-[3px] border-[#FFD60A] shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
          backgroundColor: 'rgba(17, 20, 24, 0.95)',
          backdropFilter: 'blur(20px)'
        }}>
          <h3 className="text-2xl font-semibold mb-8" style={{
            color: '#B87333',
            filter: 'drop-shadow(0 0 12px rgba(255, 159, 67, 0.5))'
          }}>Add Health Data</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Blood Pressure (Systolic)</label>
              <input
                type="number"
                required
                value={formData.systolic}
                onChange={(e) => setFormData({ ...formData, systolic: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="120"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Blood Pressure (Diastolic)</label>
              <input
                type="number"
                required
                value={formData.diastolic}
                onChange={(e) => setFormData({ ...formData, diastolic: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="80"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Blood Sugar (mg/dL)</label>
              <input
                type="number"
                required
                value={formData.bloodSugar}
                onChange={(e) => setFormData({ ...formData, bloodSugar: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="100"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Heart Rate (bpm)</label>
              <input
                type="number"
                required
                value={formData.heartRate}
                onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="72"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Oxygen Level (SpO₂ %)</label>
              <input
                type="number"
                required
                value={formData.oxygenLevel}
                onChange={(e) => setFormData({ ...formData, oxygenLevel: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="98"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Temperature (°F)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="98.6"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Weight (lbs)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="150"
              />
            </div>
            <div className="md:col-span-2 space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#EAEAEA' }}>Symptoms & Notes</label>
              <textarea
                value={formData.symptoms}
                onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                className="w-full px-4 py-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
                onFocus={(e) => {
                  e.target.style.border = '1px solid #B87333';
                  e.target.style.boxShadow = '0 0 15px rgba(184, 115, 51, 0.3)';
                }}
                onBlur={(e) => {
                  e.target.style.border = '1px solid rgba(161, 161, 170, 0.3)';
                  e.target.style.boxShadow = 'none';
                }}
                rows={3}
                placeholder="How are you feeling today? Any symptoms or concerns..."
              />
            </div>
            <div className="md:col-span-2 flex gap-4">
              <button
                type="submit"
                className="px-8 py-4 rounded-xl font-medium transition-all duration-400"
                style={{
                  background: 'linear-gradient(135deg, #7FB685, #9FE3B2)',
                  color: '#0B0D10',
                  border: '1px solid rgba(159, 227, 178, 0.3)',
                  boxShadow: '0 0 20px rgba(159, 227, 178, 0.4)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(42, 245, 197, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(159, 227, 178, 0.4)';
                }}
              >
                Save Entry
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-8 py-4 rounded-xl font-medium transition-all duration-400"
                style={{
                  backgroundColor: 'rgba(107, 114, 128, 0.2)',
                  color: '#A1A1AA',
                  border: '1px solid rgba(107, 114, 128, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(107, 114, 128, 0.3)';
                  e.currentTarget.style.color = '#EAEAEA';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(107, 114, 128, 0.2)';
                  e.currentTarget.style.color = '#A1A1AA';
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Charts */}
      {customCharts.length > 0 && (
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-6" style={{
            color: '#00FF7F',
            filter: 'drop-shadow(0 0 15px rgba(0,255,127,0.8))',
            textShadow: '0 0 25px rgba(0,255,127,0.6)'
          }}>Custom Health Charts</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {customCharts.map(chart => renderCustomChart(chart))}
          </div>
        </div>
      )}
      {healthData.length > 0 && (
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-6" style={{
            color: '#FF4500',
            filter: 'drop-shadow(0 0 15px rgba(255,69,0,0.8))',
            textShadow: '0 0 25px rgba(255,69,0,0.6)'
          }}>Individual Health Metrics</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderChart('systolic', 'Systolic Blood Pressure', <Heart className="h-6 w-6" />, ' mmHg')}
            {renderChart('diastolic', 'Diastolic Blood Pressure', <Heart className="h-6 w-6" />, ' mmHg')}
            {renderChart('bloodSugar', 'Blood Sugar', <Droplets className="h-6 w-6" />, ' mg/dL')}
            {renderChart('heartRate', 'Heart Rate', <Activity className="h-6 w-6" />, ' bpm')}
            {renderChart('oxygenLevel', 'Oxygen Level', <TrendingUp className="h-6 w-6" />, '%')}
            {renderChart('temperature', 'Temperature', <Thermometer className="h-6 w-6" />, '°F')}
            {renderChart('weight', 'Weight', <Weight className="h-6 w-6" />, ' lbs')}
          </div>
        </div>
      )}

      {/* Combined Chart */}
      {healthData.length > 0 && (
        <div className="mb-8">
          <div className="rounded-2xl p-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
            backgroundColor: 'rgba(17, 20, 24, 0.9)',
            backdropFilter: 'blur(20px)'
          }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{
                color: '#B87333',
                filter: 'drop-shadow(0 0 12px rgba(255, 159, 67, 0.5))'
              }}>Complete Health Overview</h3>
              <select
                value={combinedChartType}
                onChange={(e) => setCombinedChartType(e.target.value as ChartType)}
                className="rounded px-3 py-2"
                style={{
                  backgroundColor: 'rgba(26, 30, 36, 0.8)',
                  border: '1px solid rgba(161, 161, 170, 0.3)',
                  color: '#EAEAEA'
                }}
              >
                <option value="line">Line Chart</option>
                <option value="area">Area Chart</option>
                <option value="bar">Bar Chart</option>
                <option value="scatter">Scatter Plot</option>
              </select>
            </div>
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                {combinedChartType === 'line' && (
                  <RechartsLine data={prepareCombinedChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <Tooltip contentStyle={{
                      backgroundColor: 'rgba(17, 20, 24, 0.95)',
                      border: '1px solid rgba(184, 115, 51, 0.3)',
                      borderRadius: '12px',
                      color: '#EAEAEA'
                    }} />
                    <Legend />
                    <Line type="monotone" dataKey="systolic" stroke="#FF0080" strokeWidth={3} name="Systolic BP" />
                    <Line type="monotone" dataKey="diastolic" stroke="#00FF80" strokeWidth={3} name="Diastolic BP" />
                    <Line type="monotone" dataKey="bloodSugar" stroke="#8000FF" strokeWidth={3} name="Blood Sugar" />
                    <Line type="monotone" dataKey="heartRate" stroke="#FF8000" strokeWidth={3} name="Heart Rate" />
                    <Line type="monotone" dataKey="oxygenLevel" stroke="#0080FF" strokeWidth={3} name="Oxygen Level" />
                  </RechartsLine>
                )}
                {combinedChartType === 'area' && (
                  <AreaChart data={prepareCombinedChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <Tooltip contentStyle={{
                      backgroundColor: 'rgba(17, 20, 24, 0.95)',
                      border: '1px solid rgba(184, 115, 51, 0.3)',
                      borderRadius: '12px',
                      color: '#EAEAEA'
                    }} />
                    <Legend />
                    <Area type="monotone" dataKey="systolic" stackId="1" stroke="#FF0080" fill="#FF008040" name="Systolic BP" />
                    <Area type="monotone" dataKey="diastolic" stackId="2" stroke="#00FF80" fill="#00FF8040" name="Diastolic BP" />
                    <Area type="monotone" dataKey="bloodSugar" stackId="3" stroke="#8000FF" fill="#8000FF40" name="Blood Sugar" />
                    <Area type="monotone" dataKey="heartRate" stackId="4" stroke="#FF8000" fill="#FF800040" name="Heart Rate" />
                    <Area type="monotone" dataKey="oxygenLevel" stackId="5" stroke="#0080FF" fill="#0080FF40" name="Oxygen Level" />
                  </AreaChart>
                )}
                {combinedChartType === 'bar' && (
                  <BarChart data={prepareCombinedChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <Tooltip contentStyle={{
                      backgroundColor: 'rgba(17, 20, 24, 0.95)',
                      border: '1px solid rgba(184, 115, 51, 0.3)',
                      borderRadius: '12px',
                      color: '#EAEAEA'
                    }} />
                    <Legend />
                    <Bar dataKey="systolic" fill="#FF0080" name="Systolic BP" />
                    <Bar dataKey="diastolic" fill="#00FF80" name="Diastolic BP" />
                    <Bar dataKey="bloodSugar" fill="#8000FF" name="Blood Sugar" />
                    <Bar dataKey="heartRate" fill="#FF8000" name="Heart Rate" />
                    <Bar dataKey="oxygenLevel" fill="#0080FF" name="Oxygen Level" />
                  </BarChart>
                )}
                {combinedChartType === 'scatter' && (
                  <ScatterChart data={prepareCombinedChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(26, 30, 36, 0.8)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#A1A1AA' }} />
                    <Tooltip contentStyle={{
                      backgroundColor: 'rgba(17, 20, 24, 0.95)',
                      border: '1px solid rgba(184, 115, 51, 0.3)',
                      borderRadius: '12px',
                      color: '#EAEAEA'
                    }} />
                    <Legend />
                    <Scatter dataKey="systolic" fill="#FF0080" name="Systolic BP" />
                    <Scatter dataKey="diastolic" fill="#00FF80" name="Diastolic BP" />
                    <Scatter dataKey="bloodSugar" fill="#8000FF" name="Blood Sugar" />
                    <Scatter dataKey="heartRate" fill="#FF8000" name="Heart Rate" />
                    <Scatter dataKey="oxygenLevel" fill="#0080FF" name="Oxygen Level" />
                  </ScatterChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced AI Analysis Section */}
      {aiAnalysis && (
        <div className="space-y-8">
          {/* Main AI Analysis */}
          <div className="rounded-2xl p-8 border-[3.5px] border-[#FFD60A] shadow-[0_0_40px_rgba(255,214,10,0.8)] ring-2 ring-[#FFEA70]/40" style={{
            background: 'linear-gradient(135deg, rgba(255, 214, 10, 0.15), rgba(255, 200, 87, 0.1))',
            backdropFilter: 'blur(20px)'
          }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <Brain className="h-8 w-8 mr-3" style={{
                  color: '#FFD700',
                  filter: 'drop-shadow(0 0 15px rgba(255,215,0,0.9))'
                }} />
                <h3 className="text-2xl font-bold" style={{
                  color: '#FFD700',
                  filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.9))',
                  textShadow: '0 0 35px rgba(255,215,0,0.7)'
                }}>AI Health Analysis</h3>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold flex items-center" style={{
                  color: '#FFD700',
                  filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.9))',
                  textShadow: '0 0 35px rgba(255,215,0,0.7)'
                }}>
                  {getHealthScoreEmoji(aiAnalysis.healthScore)} {aiAnalysis.healthScore}/100
                </div>
                <div className="text-sm" style={{ 
                  color: '#FFD60A',
                  filter: 'drop-shadow(0 0 8px rgba(255, 214, 10, 0.5))'
                }}>Health Score</div>
              </div>
            </div>

            <div className="text-sm mb-6" style={{ 
              color: '#FFC857',
              filter: 'drop-shadow(0 0 6px rgba(255, 200, 87, 0.4))'
            }}>
              Last analyzed: {new Date(aiAnalysis.timestamp).toLocaleString()}
            </div>

            {/* Overall Summary */}
            <div className="rounded-xl p-6 mb-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
              backgroundColor: 'rgba(17, 20, 24, 0.9)'
            }}>
              <h4 className="text-lg font-semibold mb-3" style={{
                color: '#00FFFF',
                filter: 'drop-shadow(0 0 15px rgba(0,255,255,0.8))',
                textShadow: '0 0 25px rgba(0,255,255,0.6)'
              }}>1️⃣ Overall Health Summary</h4>
              <p style={{ 
                color: '#FFFFFF',
                lineHeight: '1.6',
                filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.5))'
              }}>{aiAnalysis.overallSummary}</p>
            </div>

            {/* Parameter Analysis */}
            <div className="rounded-xl p-6 mb-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
              backgroundColor: 'rgba(17, 20, 24, 0.9)'
            }}>
              <h4 className="text-lg font-semibold mb-4" style={{ 
                color: '#FF1493',
                filter: 'drop-shadow(0 0 15px rgba(255,20,147,0.8))',
                textShadow: '0 0 25px rgba(255,20,147,0.6)'
              }}>2️⃣ Parameter-wise Analysis</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(aiAnalysis.parameterAnalysis).map(([key, analysis]) => {
                  const titles = {
                    systolicBP: 'Systolic BP',
                    diastolicBP: 'Diastolic BP',
                    bloodSugar: 'Blood Sugar',
                    oxygenLevel: 'Oxygen Level',
                    heartRate: 'Heart Rate',
                    temperature: 'Temperature',
                    weight: 'Weight'
                  };
                  return (
                    <div key={key} className="p-4 rounded-lg border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/20" style={{
                      backgroundColor: 'rgba(26, 30, 36, 0.8)'
                    }}>
                      <h5 className="font-medium mb-2" style={{ 
                        color: '#FFD8A8',
                        filter: 'drop-shadow(0 0 6px rgba(255, 216, 168, 0.4))'
                      }}>{titles[key as keyof typeof titles]}</h5>
                      <div className="space-y-1 text-sm">
                        <div style={{ color: '#3B82F6' }}>Status: <span className="font-medium" style={{
                          color: analysis.status === 'Normal' ? '#10B981' :
                                 analysis.status === 'High' || analysis.status === 'Low' ? '#F59E0B' :
                                 '#EF4444',
                          filter: `drop-shadow(0 0 6px ${analysis.status === 'Normal' ? 'rgba(16, 185, 129, 0.6)' :
                                   analysis.status === 'High' || analysis.status === 'Low' ? 'rgba(245, 158, 11, 0.6)' :
                                   'rgba(239, 68, 68, 0.6)'})`
                        }}>{analysis.status}</span></div>
                        <div style={{ color: '#8B5CF6' }}>Trend: <span style={{ 
                          color: '#06B6D4',
                          filter: 'drop-shadow(0 0 6px rgba(6, 182, 212, 0.6))'
                        }}>{analysis.trend}</span></div>
                        <div style={{ color: '#F59E0B' }}>Risk: <span className="font-medium" style={{
                          color: analysis.risk === 'Low' ? '#10B981' :
                                 analysis.risk === 'Medium' ? '#F59E0B' :
                                 '#EF4444',
                          filter: `drop-shadow(0 0 6px ${analysis.risk === 'Low' ? 'rgba(16, 185, 129, 0.6)' :
                                   analysis.risk === 'Medium' ? 'rgba(245, 158, 11, 0.6)' :
                                   'rgba(239, 68, 68, 0.6)'})`
                        }}>{analysis.risk}</span></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Alerts & Warnings */}
            {aiAnalysis.alerts.length > 0 && (
              <div className="rounded-xl p-6 mb-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
                backgroundColor: 'rgba(17, 20, 24, 0.9)'
              }}>
                <h4 className="text-lg font-semibold mb-4" style={{ 
                  color: '#FF6347',
                  filter: 'drop-shadow(0 0 15px rgba(255,99,71,0.8))',
                  textShadow: '0 0 25px rgba(255,99,71,0.6)'
                }}>3️⃣ Alerts & Warnings</h4>
                <div className="space-y-3">
                  {aiAnalysis.alerts.map((alert, index) => (
                    <div key={index} className="flex items-center p-4 rounded-lg border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#FFEA70]/30" style={{
                      backgroundColor: 'rgba(255, 214, 10, 0.15)'
                    }}>
                      <div className="w-3 h-3 rounded-full mr-4" style={{
                        backgroundColor: '#FFD60A',
                        boxShadow: '0 0 12px rgba(255, 214, 10, 0.7)'
                      }}></div>
                      <span style={{ 
                        color: '#FFFFFF',
                        filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.6))'
                      }}>{alert}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suggested Actions */}
            <div className="rounded-xl p-6 mb-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#9FE3B2]/30" style={{
              backgroundColor: 'rgba(17, 20, 24, 0.9)'
            }}>
              <h4 className="text-lg font-semibold mb-4" style={{ 
                color: '#32CD32',
                filter: 'drop-shadow(0 0 15px rgba(50,205,50,0.8))',
                textShadow: '0 0 25px rgba(50,205,50,0.6)'
              }}>4️⃣ Suggested Actions</h4>
              <div className="space-y-3">
                {aiAnalysis.suggestions.map((suggestion, index) => (
                  <div key={index} className="flex items-center p-4 rounded-lg border-[2px] border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.5)] ring-1 ring-[#9FE3B2]/30" style={{
                    backgroundColor: 'rgba(127, 182, 133, 0.15)'
                  }}>
                    <div className="w-3 h-3 rounded-full mr-4" style={{
                      backgroundColor: '#7FB685',
                      boxShadow: '0 0 12px rgba(127, 182, 133, 0.7)'
                    }}></div>
                    <span style={{ 
                      color: '#FFFFFF',
                      filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.6))'
                    }}>{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Doctor Recommendation */}
            <div className="rounded-xl p-6 border-[3px] border-[#FFD60A] shadow-[0_0_30px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30" style={{
              backgroundColor: getDoctorRecommendationColor(aiAnalysis.doctorRecommendation).bg
            }}>
              <h4 className="text-lg font-semibold mb-3" style={{ 
                color: '#9370DB',
                filter: 'drop-shadow(0 0 15px rgba(147,112,219,0.8))',
                textShadow: '0 0 25px rgba(147,112,219,0.6)'
              }}>5️⃣ Doctor Recommendation</h4>
              <div className="text-lg font-medium" style={{
                color: getDoctorRecommendationColor(aiAnalysis.doctorRecommendation).text,
                filter: `drop-shadow(0 0 8px ${getDoctorRecommendationColor(aiAnalysis.doctorRecommendation).text}60)`
              }}>
                {getDoctorRecommendationText(aiAnalysis.doctorRecommendation)}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Create Custom Chart Modal */}
      {showCustomChartModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold mb-6 text-[#9370DB]">Create Custom Chart</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[#EAEAEA] font-semibold mb-2">Chart Name</label>
                <input
                  type="text"
                  value={newChart.name}
                  onChange={(e) => setNewChart({...newChart, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border border-[#FFD60A] text-[#EAEAEA]"
                  placeholder="My Custom Chart"
                />
              </div>
              
              <div>
                <label className="block text-[#EAEAEA] font-semibold mb-2">Metrics (comma-separated)</label>
                <input
                  type="text"
                  value={newChart.metrics}
                  onChange={(e) => setNewChart({...newChart, metrics: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border border-[#FFD60A] text-[#EAEAEA]"
                  placeholder="blood_pressure, heart_rate, temperature"
                />
                <p className="text-xs text-[#A1A1AA] mt-1">Enter metric names separated by commas</p>
              </div>
            </div>
            
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowCustomChartModal(false)}
                className="flex-1 px-4 py-3 rounded-xl bg-gray-600 text-white"
              >
                Cancel
              </button>
              <button
                onClick={createCustomChart}
                className="flex-1 px-4 py-3 rounded-xl bg-[#9370DB] text-white"
              >
                Create Chart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Data Modal */}
      {showDataLogModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold mb-6 text-[#32CD32]">Log Chart Data</h3>
            
            <div className="space-y-4">
              {customCharts.find(c => c.id === selectedChart)?.metrics.map((metric: string) => (
                <div key={metric}>
                  <label className="block text-[#EAEAEA] font-semibold mb-2">{metric}</label>
                  <input
                    type="number"
                    step="0.1"
                    value={customData[metric] || ''}
                    onChange={(e) => setCustomData({...customData, [metric]: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl bg-[#1A1E24] border border-[#FFD60A] text-[#EAEAEA]"
                    placeholder={`Enter ${metric} value`}
                  />
                </div>
              ))}
            </div>
            
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowDataLogModal(false)}
                className="flex-1 px-4 py-3 rounded-xl bg-gray-600 text-white"
              >
                Cancel
              </button>
              <button
                onClick={logCustomData}
                className="flex-1 px-4 py-3 rounded-xl bg-[#32CD32] text-white"
              >
                Log Data
              </button>
            </div>
          </div>
        </div>
      )}
      {healthData.length === 0 && (
        <div className="text-center py-16">
          <Activity className="h-20 w-20 mx-auto mb-6" style={{
            color: '#6B7280',
            filter: 'drop-shadow(0 0 8px rgba(107, 114, 128, 0.3))'
          }} />
          <h3 className="text-2xl font-medium mb-4" style={{ color: '#EAEAEA' }}>No health data recorded yet</h3>
          <p className="mb-8" style={{ color: '#A1A1AA' }}>Start tracking your health by adding your first entry</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-8 py-4 rounded-xl font-medium transition-all duration-400"
            style={{
              background: 'linear-gradient(135deg, #7FB685, #9FE3B2)',
              color: '#0B0D10',
              border: '1px solid rgba(159, 227, 178, 0.3)',
              boxShadow: '0 0 20px rgba(159, 227, 178, 0.4)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 0 30px rgba(42, 245, 197, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 0 20px rgba(159, 227, 178, 0.4)';
            }}
          >
            Add Your First Entry
          </button>
        </div>
      )}
    </div>
  );
};

export default HealthMonitoring;