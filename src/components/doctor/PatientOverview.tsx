import React, { useEffect, useState, useCallback } from "react";
import {
  QrCode,
  Clock,
  ChevronUp,
  ChevronDown,
  Activity,
  BarChart3,
  TrendingUp,
  Table,
  FileText,
  File,
  Image as LucideImage,
  Phone,
  Calendar,
  Eye,
  Download,
  X,
} from "lucide-react";
import {
  BarChart,
  AreaChart,
  ScatterChart,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Area,
  Scatter,
  Line,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { connectionService } from "../../services/connectionService";
import {
  healthCardService,
  HealthCard,
} from "../../services/healthCardService";
import { databaseService } from "../../services/databaseService";

interface PatientOverviewProps {
  user: any;
}

interface HealthData {
  patientId?: string;
  patient_id?: string;
  date?: string;
  recorded_at?: string;
  bloodPressure?: { systolic: number; diastolic: number };
  bloodSugar: number;
  heartRate: number;
  oxygenLevel: number;
  temperature: number;
  weight: number;
  notes?: string;
}

interface CustomChart {
  id: string;
  chart_name: string;
  metrics: string[];
  chart_type?: string;
}

interface CustomChartData {
  recorded_at: string;
  data_values: Record<string, number>;
}

type ChartType = "line" | "bar" | "area" | "scatter";
type ViewMode = "charts" | "tables" | "documents";

const PatientOverview: React.FC<PatientOverviewProps> = ({ user }) => {
  const [mainSection, setMainSection] = useState<"patients" | "healthCards">(
    "patients"
  );
  const [healthCards, setHealthCards] = useState<HealthCard[]>([]);
  const [healthCardsLoading, setHealthCardsLoading] = useState(false);
  const [previewCard, setPreviewCard] = useState<HealthCard | null>(null);
  const [connectedPatients, setConnectedPatients] = useState<any[]>([]);
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null);
  const [filter, setFilter] = useState<
    "all" | "critical" | "needs_attention" | "stable"
  >("all");
  const [viewMode, setViewMode] = useState<ViewMode>("charts");
  const [patientHealthData, setPatientHealthData] = useState<HealthData[]>([]);
  const [patientCustomCharts, setPatientCustomCharts] = useState<CustomChart[]>(
    []
  );
  const [patientDocuments, setPatientDocuments] = useState<any[]>([]);
  const [customChartData, setCustomChartData] = useState<
    Record<string, CustomChartData[]>
  >({});
  const [healthChartTypes, setHealthChartTypes] = useState<
    Record<string, ChartType>
  >({});
  const [customChartTypes, setCustomChartTypes] = useState<
    Record<string, ChartType>
  >({});

  useEffect(() => {
    if (mainSection === "healthCards") loadHealthCards();
  }, [mainSection, user?.id]);

  useEffect(() => {
    const loadPatients = async () => {
      if (!user?.id) return;
      try {
        const patients = await connectionService.getConnectedPatients(user.id);
        const mapped = patients.map((p: any) => ({
          patientId: p.id,
          patientName: p.full_name || p.name,
          patientPhone: p.phone || 'N/A'
        }));
        setConnectedPatients(mapped);
      } catch (err) {
        console.error("Failed to load patients", err);
      }
    };
    loadPatients();
  }, [user?.id]);

  useEffect(() => {
    const loadPatientData = async () => {
      if (expandedPatient) {
        try {
          // Fetch Health Metrics
          const metrics = await databaseService.getHealthMetrics(expandedPatient);
          const formattedMetrics = metrics.map((m: any) => ({
            ...m,
            date: m.recorded_at,
            bloodPressure: {
              systolic: m.systolic_bp || 0,
              diastolic: m.diastolic_bp || 0
            },
            bloodSugar: m.blood_sugar,
            heartRate: m.heart_rate,
            oxygenLevel: m.oxygen_level,
            temperature: m.temperature,
            weight: m.weight
          }));
          setPatientHealthData(formattedMetrics);

          // Fetch Custom Charts
          const charts = await databaseService.getCustomCharts(expandedPatient);
          setPatientCustomCharts(charts);

          const cDataMap: any = {};
          const cTypes: any = {};
          
          await Promise.all(charts.map(async (chart: any) => {
            const data = await databaseService.getCustomChartData(chart.id);
            cDataMap[chart.id] = data;
            cTypes[chart.id] = chart.chart_type;
          }));
          
          setCustomChartData(cDataMap);
          setCustomChartTypes(cTypes);

          // Fetch Medical Documents
          const docs = await databaseService.getMedicalDocuments(expandedPatient);
          setPatientDocuments(docs);
        } catch (error) {
          console.error("Error loading patient data:", error);
        }
      }
    };
    loadPatientData();
  }, [expandedPatient]);

  const loadHealthCards = useCallback(async () => {
    if (!user?.id) return;
    setHealthCardsLoading(true);
    try {
      const connections = await connectionService.getConnectedPatients(user.id);
      const ids = (connections || [])
        .map((c: any) => c.id || c.patientId || c.patient_id)
        .filter(Boolean);
      const all: HealthCard[] = [];
      for (const pid of ids) {
        const res = await healthCardService.getHealthCard(pid);
        if (res) all.push(res);
      }
      setHealthCards(all);
    } catch (err) {
      console.error("Failed to load health cards", err);
      setHealthCards([]);
    } finally {
      setHealthCardsLoading(false);
    }
  }, [user?.id]);

  const getHealthScore = useCallback((patientId: string): number => {
    const allHealthData = JSON.parse(
      localStorage.getItem("healthData") || "[]"
    );
    let patientData = allHealthData.filter(
      (data: HealthData) => data.patientId === patientId
    );
    if (patientData.length === 0) {
      patientData = allHealthData.filter(
        (data: HealthData) => data.patient_id === patientId
      );
    }
    if (patientData.length === 0) return 0;
    const latest = patientData[0] as any;
    let score = 100;
    if (latest.bloodPressure?.systolic > 140) score -= 20;
    if (latest.bloodSugar > 200) score -= 15;
    if (latest.oxygenLevel < 95) score -= 25;
    if (latest.heartRate > 100 || latest.heartRate < 60) score -= 10;
    return Math.max(0, score);
  }, []);

  const getPatientStatus = useCallback((patientId: string): string => {
    const allHealthData = JSON.parse(
      localStorage.getItem("healthData") || "[]"
    );
    let patientData = allHealthData.filter(
      (data: HealthData) => data.patientId === patientId
    );
    if (patientData.length === 0) {
      patientData = allHealthData.filter(
        (data: HealthData) => data.patient_id === patientId
      );
    }
    if (patientData.length === 0) return "no_data";
    const latestData = patientData.sort(
      (a: HealthData, b: HealthData) =>
        new Date((b as any).date || (b as any).recorded_at).getTime() -
        new Date((a as any).date || (a as any).recorded_at).getTime()
    )[0] as any;

    if (
      latestData.bloodPressure?.systolic >= 140 ||
      latestData.bloodPressure?.diastolic >= 90 ||
      latestData.bloodSugar > 200 ||
      latestData.heartRate > 120 ||
      latestData.heartRate < 50 ||
      latestData.oxygenLevel < 90
    )
      return "critical";
    if (
      latestData.bloodPressure?.systolic >= 120 ||
      latestData.bloodPressure?.diastolic >= 80 ||
      latestData.bloodSugar > 140 ||
      latestData.heartRate > 100 ||
      latestData.heartRate < 60 ||
      latestData.oxygenLevel < 95
    )
      return "needs_attention";
    return "stable";
  }, []);

  const filteredPatients = connectedPatients.filter((patient) => {
    if (filter === "all") return true;
    const status = getPatientStatus(patient.patientId);
    return status === filter;
  });

  const renderHealthChart = (
    title: string,
    data: any[],
    color: string,
    dataKey: string,
    unit: string
  ) => {
    if (!data || data.length === 0) return null;
    const chartType = healthChartTypes[title] || "line";
    
    const getValue = (obj: any, path: string) => {
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    };

    const chartData = [...data]
      .slice(0, 8)
      .reverse()
      .map((d) => ({
        ...d,
        displayDate: new Date(d.date).toLocaleDateString(undefined, {
          weekday: "short",
        }),
        value: getValue(d, dataKey),
      }));

    const ChartComponent =
      chartType === "bar"
        ? BarChart
        : chartType === "area"
        ? AreaChart
        : chartType === "scatter"
        ? ScatterChart
        : LineChart;

    return (
      <div className="bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-3xl border border-[#333] p-6 shadow-2xl hover:shadow-[#FFD60A]/10 transition-all duration-300 group">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h5 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-2">
              {title}
            </h5>
            <div className="text-2xl font-bold" style={{ color, textShadow: `0 0 20px ${color}40` }}>
              {chartData[chartData.length - 1]?.value}
              <span className="text-xs text-gray-500 ml-1 font-normal">
                {unit}
              </span>
            </div>
          </div>
          <div className="flex gap-1 bg-[#0B0D10] p-1 rounded-lg border border-[#333]">
            {(['line', 'bar', 'area'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setHealthChartTypes(prev => ({ ...prev, [title]: type }))}
                className={`p-1.5 rounded-md transition-all ${
                  chartType === type 
                    ? 'bg-[#FFD60A] text-black shadow-lg' 
                    : 'text-gray-500 hover:text-gray-300 hover:bg-[#333]'
                }`}
                title={`${type.charAt(0).toUpperCase() + type.slice(1)} Chart`}
              >
                {type === 'line' && <TrendingUp size={14} />}
                {type === 'bar' && <BarChart3 size={14} />}
                {type === 'area' && <Activity size={14} />}
              </button>
            ))}
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ChartComponent
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id={`gradient-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#333"
                vertical={false}
              />
              <XAxis
                dataKey="displayDate"
                stroke="#666"
                tick={{ fill: "#999", fontSize: 12 }}
              />
              <YAxis stroke="#666" tick={{ fill: "#999", fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0B0D10', border: `1px solid ${color}`, borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
              {chartType === "bar" && <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />}
              {chartType === "area" && (
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  fill={`url(#gradient-${title.replace(/\s+/g, '')})`}
                  strokeWidth={3}
                />
              )}
              {chartType === "scatter" && (
                <Scatter name={title} dataKey="value" fill={color} />
              )}
              {chartType === "line" && (
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke={color} 
                  strokeWidth={3}
                  dot={{ fill: color, r: 4, strokeWidth: 2, stroke: '#0B0D10' }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              )}
            </ChartComponent>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderCustomChart = (chart: CustomChart) => {
    const data = customChartData[chart.id] || [];
    if (data.length === 0) return null;
    const colors = ['#FF0080', '#00FF80', '#8000FF', '#FF8000', '#0080FF', '#FF4080', '#80FF00', '#4000FF'];
    const chartType = customChartTypes[chart.id] || chart.chart_type || "line";

    const chartData = [...data].slice(0, 8).reverse().map(d => {
      const item: any = {
        displayDate: new Date(d.recorded_at).toLocaleDateString(undefined, { weekday: 'short' }),
      };
      chart.metrics.forEach(m => {
        item[m] = d.data_values[m];
      });
      return item;
    });

    const ChartComponent = chartType === "bar" ? BarChart : chartType === "area" ? AreaChart : chartType === "scatter" ? ScatterChart : LineChart;

    return (
      <div key={chart.id} className="bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-3xl border border-[#333] p-6 shadow-2xl hover:shadow-[#FFD60A]/10 transition-all duration-300 group">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h5 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-2">{chart.chart_name}</h5>
            <div className="flex flex-wrap gap-4">
              {chart.metrics.map((metric, idx) => (
                <div key={metric} className="flex flex-col">
                  <span className="text-xs text-gray-500 uppercase">{metric}</span>
                  <span className="text-xl font-bold" style={{ color: colors[idx % colors.length], textShadow: `0 0 20px ${colors[idx % colors.length]}40` }}>
                    {chartData[chartData.length - 1]?.[metric]}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-1 bg-[#0B0D10] p-1 rounded-lg border border-[#333]">
            {(['line', 'bar', 'area'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setCustomChartTypes(prev => ({ ...prev, [chart.id]: type }))}
                className={`p-1.5 rounded-md transition-all ${
                  chartType === type 
                    ? 'bg-[#FFD60A] text-black shadow-lg' 
                    : 'text-gray-500 hover:text-gray-300 hover:bg-[#333]'
                }`}
                title={`${type.charAt(0).toUpperCase() + type.slice(1)} Chart`}
              >
                {type === 'line' && <TrendingUp size={14} />}
                {type === 'bar' && <BarChart3 size={14} />}
                {type === 'area' && <Activity size={14} />}
              </button>
            ))}
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ChartComponent data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              {chartType === 'area' && (
                <defs>
                  {chart.metrics.map((metric, index) => (
                    <linearGradient key={metric} id={`gradient-${chart.id}-${metric}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={colors[index % colors.length]} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={colors[index % colors.length]} stopOpacity={0}/>
                    </linearGradient>
                  ))}
                </defs>
              )}
              <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
              <XAxis dataKey="displayDate" stroke="#666" tick={{ fill: "#999", fontSize: 12 }} />
              <YAxis stroke="#666" tick={{ fill: "#999", fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0B0D10', border: `1px solid #333`, borderRadius: '8px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Legend />
              {chart.metrics.map((metric, index) => {
                const color = colors[index % colors.length];
                if (chartType === "bar") {
                  return <Bar key={metric} dataKey={metric} fill={color} radius={[4, 4, 0, 0]} />;
                } else if (chartType === "area") {
                  return <Area key={metric} type="monotone" dataKey={metric} stroke={color} fill={`url(#gradient-${chart.id}-${metric})`} strokeWidth={3} />;
                } else if (chartType === "scatter") {
                  return <Scatter key={metric} name={metric} dataKey={metric} fill={color} />;
                } else {
                  return (
                    <Line 
                      key={metric}
                      type="monotone" 
                      dataKey={metric} 
                      stroke={color} 
                      strokeWidth={3}
                      dot={{ fill: color, r: 4, strokeWidth: 2, stroke: '#0B0D10' }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  );
                }
              })}
            </ChartComponent>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const renderTables = () => (
    <div className="overflow-x-auto bg-[#1A1D23] rounded-2xl border border-[#333] p-4">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[#333] text-gray-400 text-sm">
            <th className="p-4">Date</th>
            <th className="p-4">Blood Pressure</th>
            <th className="p-4">Heart Rate</th>
            <th className="p-4">Blood Sugar</th>
            <th className="p-4">SpO2</th>
            <th className="p-4">Temp</th>
            <th className="p-4">Weight</th>
            <th className="p-4">Notes</th>
          </tr>
        </thead>
        <tbody className="text-gray-300">
          {patientHealthData.map((row, i) => (
            <tr key={i} className="border-b border-[#333]/50 hover:bg-[#ffffff]/5 transition-colors">
              <td className="p-4">{new Date(row.date || '').toLocaleDateString()} {new Date(row.date || '').toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
              <td className="p-4">{row.bloodPressure?.systolic}/{row.bloodPressure?.diastolic} mmHg</td>
              <td className="p-4">{row.heartRate} bpm</td>
              <td className="p-4">{row.bloodSugar} mg/dL</td>
              <td className="p-4">{row.oxygenLevel}%</td>
              <td className="p-4">{row.temperature}°F</td>
              <td className="p-4">{row.weight} kg</td>
              <td className="p-4 text-sm text-gray-400 max-w-xs truncate" title={row.notes}>{row.notes || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const getFilePreview = (doc: any) => {
    const ext = doc.file_name?.split('.').pop()?.toLowerCase();
    
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext || '') && (doc.file_data || doc.file_url)) {
      return (
        <img 
          src={doc.file_data || doc.file_url} 
          alt={doc.title}
          className="w-full h-40 object-cover rounded-xl border-2 border-[#FF9F43]"
        />
      );
    }
    
    if (ext === 'pdf') {
      return (
        <div className="w-full h-40 bg-gradient-to-br from-[#FF4D4D]/20 to-[#E63946]/20 border-2 border-[#FF4D4D] rounded-xl flex items-center justify-center backdrop-blur-sm">
          <FileText className="h-16 w-16 text-[#FF4D4D] drop-shadow-[0_0_15px_rgba(255,77,77,0.4)]" />
          <span className="ml-2 text-[#FF4D4D] font-medium drop-shadow-[0_0_10px_rgba(255,77,77,0.3)]">PDF</span>
        </div>
      );
    }
    
    return (
      <div className="w-full h-40 bg-gradient-to-br from-[#1A1D23]/60 to-[#0B0D10]/60 border-2 border-[#9FE3B2] rounded-xl flex items-center justify-center backdrop-blur-sm">
        <File className="h-16 w-16 text-[#9FE3B2] drop-shadow-[0_0_15px_rgba(159,227,178,0.4)]" />
        <span className="ml-2 text-[#9FE3B2] font-medium drop-shadow-[0_0_10px_rgba(159,227,178,0.3)]">{ext?.toUpperCase() || 'FILE'}</span>
      </div>
    );
  };

  const renderDocuments = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {patientDocuments.length === 0 ? (
        <div className="col-span-full text-center text-gray-500 py-12 bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 rounded-2xl border-[3px] border-[#FF1493] shadow-[0_0_20px_rgba(255,20,147,0.3)]">
          <FileText className="h-16 w-16 mx-auto mb-4 text-[#FF1493] opacity-50" />
          <p className="text-[#EAEAEA] text-lg">No medical reports found for this patient.</p>
        </div>
      ) : (
        patientDocuments.map((doc) => (
          <div key={doc.id} className="rounded-2xl transition-all duration-300 hover:scale-105" style={{
            backgroundColor: 'rgba(17, 20, 24, 0.9)',
            backdropFilter: 'blur(20px)',
            border: '3px solid #FF1493',
            boxShadow: '0 0 30px rgba(255,20,147,0.6)'
          }}>
            <div className="p-4">
              {getFilePreview(doc)}
            </div>
            
            <div className="p-4 pt-0">
              <div className="flex items-start justify-between mb-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full border backdrop-blur-sm ${
                  doc.document_type === 'prescription' ? 'bg-[#7FB685]/20 text-[#9FE3B2] border-[#9FE3B2]' :
                  doc.document_type === 'lab' ? 'bg-[#9FE3B2]/20 text-[#7FB685] border-[#7FB685]' :
                  doc.document_type === 'xray' ? 'bg-[#FF9F43]/20 text-[#FF9F43] border-[#FF9F43]' :
                  'bg-[#B87333]/20 text-[#B87333] border-[#B87333]'
                }`}>
                  {(doc.document_type || 'Document').toUpperCase()}
                </span>
                <span className="text-xs text-gray-400">{new Date(doc.upload_date || doc.created_at).toLocaleDateString()}</span>
              </div>

              <h4 className="font-bold text-lg mb-1 line-clamp-1" style={{ color: '#00FFFF', textShadow: '0 0 10px rgba(0,255,255,0.5)' }} title={doc.title}>
                {doc.title}
              </h4>
              
              {doc.caption && <p className="text-sm text-gray-400 mb-3 line-clamp-2">{doc.caption}</p>}
              
              <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                <span>{doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : 'Unknown Size'}</span>
                {doc.tags && doc.tags.length > 0 && (
                  <span className="text-[#FFD700]">{doc.tags.slice(0, 2).join(', ')}{doc.tags.length > 2 ? '...' : ''}</span>
                )}
              </div>

              <button 
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = doc.file_data || doc.file_url;
                  link.download = doc.file_name || `${doc.title}.pdf`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="w-full py-2 bg-gradient-to-r from-[#FF1493] to-[#FF69B4] text-white rounded-lg font-bold flex items-center justify-center gap-2 hover:from-[#FF69B4] hover:to-[#FF1493] transition-all duration-300 shadow-[0_0_15px_rgba(255,20,147,0.4)]"
              >
                <Download className="h-4 w-4" /> Download
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="p-8 bg-gradient-to-br from-[#0B0D10] via-[#1A1D23] to-[#0B0D10] min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-[#FF1493] via-[#FF69B4] to-[#FFD700] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,20,147,0.8)]">
          Patient Overview
        </h2>
        <div className="flex gap-3">
          {mainSection === 'patients' && (
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="px-4 py-3 bg-gradient-to-r from-[#0B0D10]/90 to-[#1A1D23]/90 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-xl focus:ring-2 focus:ring-[#FFEA70] text-[#FFD60A] font-semibold shadow-[0_0_20px_rgba(255,214,10,0.6)] hover:shadow-[0_0_30px_rgba(255,214,10,0.8)] transition-all duration-300"
            >
              <option value="all">All Patients</option>
              <option value="critical">Critical</option>
              <option value="needs_attention">Needs Attention</option>
              <option value="stable">Stable</option>
            </select>
          )}
          <button
            onClick={() => setMainSection("patients")}
            className={`px-4 py-2 rounded-lg font-bold text-sm ${
              mainSection === "patients"
                ? "bg-[#FFD60A] text-[#0B0D10]"
                : "text-[#FFD60A] hover:bg-[#FFD60A]/10"
            }`}
          >
            Patients
          </button>
          <button
            onClick={() => setMainSection("healthCards")}
            className={`px-4 py-2 rounded-lg font-bold text-sm ${
              mainSection === "healthCards"
                ? "bg-[#FFD60A] text-[#0B0D10]"
                : "text-[#FFD60A] hover:bg-[#FFD60A]/10"
            }`}
          >
            Health Cards
          </button>
        </div>
      </div>

      {mainSection === "patients" && (
        <div>
          {connectedPatients.length === 0 ? (
            <div className="text-center py-16">
              <div className="bg-gradient-to-r from-[#0B0D10]/95 via-[#1A1D23]/95 to-[#0B0D10]/95 backdrop-blur-xl border-[3px] border-[#FFD60A] rounded-2xl p-12 shadow-[0_0_35px_rgba(255,214,10,0.6)] ring-2 ring-[#FFEA70]/30 mx-auto max-w-2xl">
                <Clock
                  className="h-20 w-20 mx-auto mb-6"
                  style={{ color: "#FF1493" }}
                />
                <h3
                  className="text-2xl font-bold mb-3"
                  style={{
                    background: "linear-gradient(135deg, #FF1493, #FF69B4)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    filter: "drop-shadow(0 0 15px rgba(255, 20, 147, 0.8))",
                  }}
                >
                  No Connected Patients
                </h3>
                <p
                  className="text-lg font-semibold"
                  style={{
                    background: "linear-gradient(135deg, #00FFFF, #40E0D0)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  Patients will appear here once they connect with you.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredPatients.map((patient) => {
                const status = getPatientStatus(patient.patientId);
                const isExpanded = expandedPatient === patient.patientId;
                return (
                  <div
                    key={patient.patientId}
                    className={`border-[3px] rounded-2xl transition-all duration-300 backdrop-blur-xl ${
                      isExpanded
                        ? "ring-3 ring-[#FFEA70] bg-gradient-to-r from-[#FFD60A]/20 to-[#FFC857]/20 border-[#FFD60A] shadow-[0_0_40px_rgba(255,214,10,0.8)]"
                        : "bg-gradient-to-r from-[#0B0D10]/90 to-[#1A1D23]/90 border-[#FFD60A] hover:border-[#FFEA70] shadow-[0_0_25px_rgba(255,214,10,0.6)]"
                    }`}
                  >
                    <div
                      onClick={() =>
                        setExpandedPatient(
                          isExpanded ? null : patient.patientId
                        )
                      }
                      className="p-6 cursor-pointer hover:shadow-[0_0_35px_rgba(255,214,10,0.8)] transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center">
                          <h4
                            className="font-bold text-lg"
                            style={{
                              background:
                                "linear-gradient(135deg, #8A2BE2, #9370DB)",
                              WebkitBackgroundClip: "text",
                              WebkitTextFillColor: "transparent",
                              backgroundClip: "text",
                            }}
                          >
                            {patient.patientName}
                          </h4>
                          <QrCode className="h-5 w-5 ml-3 text-[#9FE3B2]" />
                        </div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border-2 ${
                              status === "critical"
                                ? "bg-gradient-to-r from-[#E63946]/30 to-[#FF4D4D]/30 text-[#FF4D4D] border-[#FF4D4D]"
                                : status === "needs_attention"
                                ? "bg-gradient-to-r from-[#FFD60A]/30 to-[#B87333]/30 text-[#FFD60A] border-[#FFD60A]"
                                : "bg-gradient-to-r from-[#7FB685]/30 to-[#9FE3B2]/30 text-[#9FE3B2] border-[#9FE3B2]"
                            }`}
                          >
                            {status === "critical"
                              ? "Critical"
                              : status === "needs_attention"
                              ? "Warning"
                              : "Stable"}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5 text-[#FFD60A]" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-[#FFD60A]" />
                          )}
                        </div>
                      </div>
                      <div
                        className="text-sm mb-3 font-semibold"
                        style={{
                          background:
                            "linear-gradient(135deg, #00FFFF, #40E0D0)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          backgroundClip: "text",
                        }}
                      >
                        <Phone className="h-4 w-4 inline mr-2" />
                        {patient.patientPhone}
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className="text-sm font-bold"
                          style={{
                            background:
                              "linear-gradient(135deg, #FF1493, #FF69B4)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                            backgroundClip: "text",
                          }}
                        >
                          Health Score:{" "}
                          <span
                            className={
                              getHealthScore(patient.patientId) >= 80
                                ? "text-[#9FE3B2]"
                                : getHealthScore(patient.patientId) >= 60
                                ? "text-[#FFD60A]"
                                : "text-[#FF4D4D]"
                            }
                          >
                            {getHealthScore(patient.patientId)}/100
                          </span>
                        </div>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="border-t border-[#FFD60A]/30 p-6">
                        <div className="flex space-x-2 mb-8 bg-[#0B0D10]/40 p-1 rounded-xl w-fit border border-[#FFD60A]/30">
                          <button
                            onClick={() => setViewMode("charts")}
                            className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300 ${
                              viewMode === "charts"
                                ? "bg-[#FFD60A] text-[#0B0D10]"
                                : "text-[#FFD60A] hover:bg-[#FFD60A]/10"
                            }`}
                          >
                            <BarChart3 className="w-4 h-4 mr-2" /> Charts
                          </button>
                          <button
                            onClick={() => setViewMode("tables")}
                            className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300 ${
                              viewMode === "tables"
                                ? "bg-[#FFD60A] text-[#0B0D10]"
                                : "text-[#FFD60A] hover:bg-[#FFD60A]/10"
                            }`}
                          >
                            <Table className="w-4 h-4 mr-2" /> Tables
                          </button>
                          <button
                            onClick={() => setViewMode("documents")}
                            className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300 ${
                              viewMode === "documents"
                                ? "bg-[#FFD60A] text-[#0B0D10]"
                                : "text-[#FFD60A] hover:bg-[#FFD60A]/10"
                            }`}
                          >
                            <FileText className="w-4 h-4 mr-2" /> Documents
                          </button>
                        </div>
                        {viewMode === "charts" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {renderHealthChart("Systolic BP", patientHealthData, "#FF00FF", "bloodPressure.systolic", "mmHg")}
                            {renderHealthChart("Diastolic BP", patientHealthData, "#00FFFF", "bloodPressure.diastolic", "mmHg")}
                            {renderHealthChart("Heart Rate", patientHealthData, "#FFFF00", "heartRate", "bpm")}
                            {renderHealthChart("Blood Sugar", patientHealthData, "#00FF00", "bloodSugar", "mg/dL")}
                            {renderHealthChart("Oxygen Level", patientHealthData, "#FF4500", "oxygenLevel", "%")}
                            {renderHealthChart("Temperature", patientHealthData, "#9D00FF", "temperature", "°F")}
                            {renderHealthChart("Weight", patientHealthData, "#0080FF", "weight", "kg")}
                            {patientCustomCharts.map(chart => renderCustomChart(chart))}
                          </div>
                        )}
                        {viewMode === "tables" && renderTables()}
                        {viewMode === "documents" && renderDocuments()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {mainSection === "healthCards" && (
        <div className="mt-8">
          {healthCardsLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin h-12 w-12 border-4 border-[#FFD60A] border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-lg font-semibold text-[#FFD60A]">
                Loading health cards...
              </p>
            </div>
          ) : healthCards.length === 0 ? (
            <div className="text-center py-12">
              <QrCode className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-400 text-lg">
                No health cards available for connected patients
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {healthCards.map((card) => (
                <div
                  key={card.id}
                  className="bg-gradient-to-br from-[#1A1D23]/90 to-[#0B0D10]/90 backdrop-blur-xl rounded-2xl border border-[#333] p-6 shadow-2xl"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="font-bold text-white text-lg">
                        {card.full_name}
                      </h4>
                      <div className="text-sm text-gray-400">
                        DOB: {card.date_of_birth || "N/A"}
                      </div>
                    </div>
                    <div className="text-right">
                      {card.risk_level && (
                        <span className={`inline-block px-2 py-1 rounded text-xs font-bold mb-1 ${
                          card.risk_level === 'critical' ? 'bg-red-500/20 text-red-500 border border-red-500' :
                          card.risk_level === 'attention' ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500' :
                          'bg-green-500/20 text-green-500 border border-green-500'
                        }`}>
                          {card.risk_level.toUpperCase()}
                        </span>
                      )}
                      <div>Blood: {card.blood_type || "N/A"}</div>
                      <div>Gender: {card.gender || "N/A"}</div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-300 mb-4">
                    <div>
                      <strong>Allergies:</strong>{" "}
                      {card.allergies?.join(", ") || "None"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setPreviewCard(card)}
                      className="px-4 py-2 rounded-lg bg-[#FFD60A] font-bold"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {previewCard && (
            <div
              className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
              onClick={() => setPreviewCard(null)}
            >
              <div
                className="bg-[#0B0D10] rounded-2xl p-8 max-w-4xl w-full border-[3px] border-[#FFD60A] shadow-[0_0_50px_rgba(255,214,10,0.5)] max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6 border-b border-[#333] pb-4">
                  <div>
                    <h3 className="text-3xl font-bold text-[#FFD60A]">
                      {previewCard.full_name}
                    </h3>
                    <p className="text-gray-400">Digital Health Card Details</p>
                  </div>
                  <button
                    onClick={() => setPreviewCard(null)}
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    <X className="h-8 w-8" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Personal Info */}
                  <div>
                    <h4 className="text-xl font-bold text-[#00FFFF] mb-4 border-b border-[#333] pb-2">Personal Information</h4>
                    <div className="space-y-2 text-gray-300">
                      <div className="flex justify-between"><span className="text-gray-500">DOB:</span> <span>{previewCard.date_of_birth || "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Gender:</span> <span>{previewCard.gender || "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Blood Type:</span> <span className="text-[#FF4D4D] font-bold">{previewCard.blood_type || "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Height:</span> <span>{previewCard.height ? `${previewCard.height} cm` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Weight:</span> <span>{previewCard.weight ? `${previewCard.weight} kg` : "N/A"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Phone:</span> <span>{previewCard.phone_number || "N/A"}</span></div>
                    </div>
                  </div>

                  {/* Emergency Contacts */}
                  <div>
                    <h4 className="text-xl font-bold text-[#FF4D4D] mb-4 border-b border-[#333] pb-2">Emergency Contacts</h4>
                    <div className="space-y-2 text-gray-300">
                       {previewCard.emergency_contacts && previewCard.emergency_contacts.length > 0 ? (
                         previewCard.emergency_contacts.map((contact, idx) => (
                           <div key={idx} className="bg-[#1A1D23] p-3 rounded-lg mb-2">
                             <div className="font-bold text-white">{contact.name}</div>
                             <div className="text-sm text-gray-400">{contact.phone}</div>
                             {contact.relationship && <div className="text-xs text-[#FFD60A]">{contact.relationship}</div>}
                           </div>
                         ))
                       ) : (
                         <div className="text-gray-500">
                           {previewCard.emergency_contact_name ? (
                             <div className="bg-[#1A1D23] p-3 rounded-lg">
                               <div className="font-bold text-white">{previewCard.emergency_contact_name}</div>
                               <div className="text-sm text-gray-400">{previewCard.emergency_contact_phone}</div>
                             </div>
                           ) : "No emergency contacts listed"}
                         </div>
                       )}
                    </div>
                  </div>

                  {/* Medical Info */}
                  <div className="md:col-span-2">
                    <h4 className="text-xl font-bold text-[#9FE3B2] mb-4 border-b border-[#333] pb-2">Medical Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h5 className="font-bold text-[#FFD60A] mb-2">Allergies</h5>
                        {previewCard.allergies && previewCard.allergies.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {previewCard.allergies.map((a, i) => (
                              <span key={i} className="px-3 py-1 bg-[#FF4D4D]/20 text-[#FF4D4D] rounded-full text-sm border border-[#FF4D4D]/50">{a}</span>
                            ))}
                          </div>
                        ) : <span className="text-gray-500">None</span>}
                      </div>
                      
                      <div>
                        <h5 className="font-bold text-[#FFD60A] mb-2">Chronic Conditions</h5>
                        {previewCard.chronic_conditions && previewCard.chronic_conditions.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {previewCard.chronic_conditions.map((c, i) => (
                              <span key={i} className="px-3 py-1 bg-[#FFD60A]/20 text-[#FFD60A] rounded-full text-sm border border-[#FFD60A]/50">{c}</span>
                            ))}
                          </div>
                        ) : <span className="text-gray-500">None</span>}
                      </div>

                      <div className="md:col-span-2">
                         <h5 className="font-bold text-[#FFD60A] mb-2">Current Medications</h5>
                         {previewCard.current_medications && previewCard.current_medications.length > 0 ? (
                           <ul className="list-disc list-inside text-gray-300">
                             {previewCard.current_medications.map((m, i) => (
                               <li key={i}>{m}</li>
                             ))}
                           </ul>
                         ) : <span className="text-gray-500">None listed</span>}
                      </div>

                      {previewCard.medical_notes && (
                        <div className="md:col-span-2 mt-2">
                          <h5 className="font-bold text-[#FFD60A] mb-2">Medical Notes</h5>
                          <p className="text-gray-300 bg-[#1A1D23] p-4 rounded-lg border border-[#333]">{previewCard.medical_notes}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Insurance & Doctor */}
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h4 className="text-xl font-bold text-[#8A2BE2] mb-4 border-b border-[#333] pb-2">Insurance Details</h4>
                      <div className="space-y-2 text-gray-300">
                        <div className="flex justify-between"><span className="text-gray-500">Provider:</span> <span>{previewCard.insurance_provider || "N/A"}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Policy No:</span> <span>{previewCard.insurance_policy_number || "N/A"}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Group No:</span> <span>{previewCard.insurance_group_number || "N/A"}</span></div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-xl font-bold text-[#FF69B4] mb-4 border-b border-[#333] pb-2">Primary Doctor</h4>
                      <div className="space-y-2 text-gray-300">
                        <div className="flex justify-between"><span className="text-gray-500">Name:</span> <span>{previewCard.primary_doctor_name || "N/A"}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Specialty:</span> <span>{previewCard.primary_doctor_specialty || "N/A"}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Hospital:</span> <span>{previewCard.primary_doctor_hospital || "N/A"}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Phone:</span> <span>{previewCard.primary_doctor_phone || "N/A"}</span></div>
                      </div>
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

export default PatientOverview;
