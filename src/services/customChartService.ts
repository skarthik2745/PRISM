import { supabase } from '../lib/supabase';

export interface CustomChart {
  id: string;
  patient_id: string;
  chart_name: string;
  metrics: string[];
  chart_type: 'line' | 'area' | 'bar' | 'scatter';
  created_at: string;
}

export interface CustomChartData {
  id: string;
  chart_id: string;
  data_values: Record<string, number>;
  recorded_at: string;
}

export const customChartService = {
  async createChart(patientId: string, chartName: string, metrics: string[], chartType: string = 'line'): Promise<CustomChart> {
    const { data, error } = await supabase
      .from('custom_charts')
      .insert({
        patient_id: patientId,
        chart_name: chartName,
        metrics,
        chart_type: chartType
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getCharts(patientId: string): Promise<CustomChart[]> {
    const { data, error } = await supabase
      .from('custom_charts')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async deleteChart(chartId: string): Promise<void> {
    const { error } = await supabase
      .from('custom_charts')
      .delete()
      .eq('id', chartId);

    if (error) throw error;
  },

  async addChartData(chartId: string, dataValues: Record<string, number>): Promise<CustomChartData> {
    const { data, error } = await supabase
      .from('custom_chart_data')
      .insert({
        chart_id: chartId,
        data_values: dataValues
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getChartData(chartId: string): Promise<CustomChartData[]> {
    const { data, error } = await supabase
      .from('custom_chart_data')
      .select('*')
      .eq('chart_id', chartId)
      .order('recorded_at', { ascending: false })
      .limit(10);

    if (error) throw error;
    return data || [];
  },

  async updateChartType(chartId: string, chartType: string): Promise<void> {
    const { error } = await supabase
      .from('custom_charts')
      .update({ chart_type: chartType })
      .eq('id', chartId);

    if (error) throw error;
  }
};