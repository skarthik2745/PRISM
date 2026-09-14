type Row = Record<string, any>;
type Filter = { field: string; value: any; insensitive?: boolean };

const patientId = '00000000-0000-0000-0000-000000000001';
const doctorId = '00000000-0000-0000-0000-000000000002';
const now = new Date();
const isoDate = (daysAgo: number) => {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
};

const seedData: Record<string, Row[]> = {
  users: [
    {
      id: patientId,
      email: 'patient@prism.local',
      full_name: 'Demo Patient',
      role: 'patient',
      age: 35,
      gender: 'Not specified',
      blood_group: 'O+',
      allergies: [],
      doctor_email: 'doctor@prism.local',
      voice_login_name: 'demo patient',
    },
    {
      id: doctorId,
      email: 'doctor@prism.local',
      full_name: 'Alex Morgan',
      role: 'doctor',
      specialization: 'Cardiology',
      hospital_contact: '+1 (555) 010-2000',
    },
  ],
  emergency_contacts: [
    { id: 'contact-1', patient_id: patientId, contact_name: 'Jordan Morgan', phone_number: '+1 (555) 010-1000', relationship: 'Family' },
    { id: 'contact-2', patient_id: patientId, contact_name: 'PRISM Care Team', phone_number: '+1 (555) 010-1001', relationship: 'Care team' },
  ],
  doctor_patient_relationships: [
    { id: 'relationship-1', doctor_id: doctorId, patient_id: patientId, created_at: isoDate(10) },
  ],
  health_data: [
    { id: 'health-1', patient_id: patientId, systolic_bp: 122, diastolic_bp: 79, blood_sugar: 96, oxygen_level: 98, heart_rate: 72, temperature: 98.4, weight: 71, recorded_at: isoDate(0), notes: 'Feeling well' },
    { id: 'health-2', patient_id: patientId, systolic_bp: 126, diastolic_bp: 82, blood_sugar: 101, oxygen_level: 97, heart_rate: 76, temperature: 98.6, weight: 71.2, recorded_at: isoDate(1), notes: 'Morning reading' },
    { id: 'health-3', patient_id: patientId, systolic_bp: 119, diastolic_bp: 77, blood_sugar: 94, oxygen_level: 99, heart_rate: 70, temperature: 98.2, weight: 71.1, recorded_at: isoDate(2), notes: 'Resting' },
  ],
  medicine_schedules: [
    { id: 'medicine-1', patient_id: patientId, medicine_name: 'Lisinopril', dosage: '10 mg', scheduled_time: '08:00:00', frequency: 'daily', instructions: 'Take with water', active: true },
    { id: 'medicine-2', patient_id: patientId, medicine_name: 'Vitamin D3', dosage: '1000 IU', scheduled_time: '20:00:00', frequency: 'daily', instructions: 'Take after dinner', active: true },
  ],
  medical_reports: [
    { id: 'report-1', patient_id: patientId, doctor_id: doctorId, report_type: 'lab', title: 'Routine blood panel', content: 'Results are within the expected range.', report_date: isoDate(4) },
    { id: 'report-2', patient_id: patientId, doctor_id: doctorId, report_type: 'prescription', title: 'Cardiology prescription', content: 'Continue current medication schedule.', report_date: isoDate(12) },
  ],
  appointments: [
    { id: 'appointment-1', patient_id: patientId, doctor_id: doctorId, scheduled_at: new Date(now.getTime() + 86400000 * 2).toISOString(), duration_minutes: 30, status: 'scheduled', meeting_link: 'https://meet.jit.si/prism-demo' },
  ],
  voice_messages: [
    { id: 'voice-message-1', patient_id: patientId, doctor_id: doctorId, transcription: 'I have been feeling good today.', message_date: isoDate(0), listened: false, created_at: isoDate(0) },
  ],
  sos_alerts: [],
  emergency_alerts: [],
  connection_requests: [],
  messages: [],
  prescriptions: [],
  consultations: [],
  nutrition_data: [],
  medicine_logs: [],
  medicine_emergency_contacts: [
    { id: 'medicine-contact-1', user_id: patientId, contact_name: 'Jordan Morgan', phone_number: '+1 (555) 010-1000', relationship: 'Family', is_primary: true, created_at: isoDate(10), updated_at: isoDate(10) },
  ],
  medicine_details: [
    { id: 'medicine-detail-1', user_id: patientId, medicine_name: 'Lisinopril', dosage: '10 mg', frequency: '1', start_date: isoDate(30).slice(0, 10), instructions: 'Take with water', reminder_times: ['08:00'], times_per_day: 1, is_active: true, created_at: isoDate(30), updated_at: isoDate(0) },
    { id: 'medicine-detail-2', user_id: patientId, medicine_name: 'Vitamin D3', dosage: '1000 IU', frequency: '1', start_date: isoDate(30).slice(0, 10), instructions: 'Take after dinner', reminder_times: ['20:00'], times_per_day: 1, is_active: true, created_at: isoDate(30), updated_at: isoDate(0) },
  ],
  pharmacies: [],
  health_cards: [],
  health_card_updates: [],
  medical_documents: [],
  medical_document_folders: [],
  medicine_report_folders: [],
  medicine_reports: [],
  voice_folders: [],
  voice_phrases: [],
  custom_charts: [],
  custom_chart_data: [],
};

const storageKey = 'prism-local-data';
const savedData = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null;
const tables: Record<string, Row[]> = savedData ? JSON.parse(savedData) : structuredClone(seedData);

const persist = () => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(storageKey, JSON.stringify(tables));
  }
};

const idFor = (table: string) => `${table}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

class LocalQuery implements PromiseLike<{ data: any; error: null | Error }> {
  private filters: Filter[] = [];
  private selected = '*';
  private sortField?: string;
  private sortAscending = true;
  private maxRows?: number;
  private operation: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: Row | Row[] = {};
  private result: Row[] = [];

  constructor(private readonly tableName: string) {}

  select(columns = '*') { this.selected = columns; return this; }
  eq(field: string, value: any) { this.filters.push({ field, value }); return this; }
  ilike(field: string, value: string) { this.filters.push({ field, value: value.toLowerCase(), insensitive: true }); return this; }
  order(field: string, options?: { ascending?: boolean }) { this.sortField = field; this.sortAscending = options?.ascending !== false; return this; }
  limit(count: number) { this.maxRows = count; return this; }
  insert(payload: Row | Row[]) { this.operation = 'insert'; this.payload = payload; return this; }
  update(payload: Row) { this.operation = 'update'; this.payload = payload; return this; }
  delete() { this.operation = 'delete'; return this; }

  single() { return this.execute(true); }
  maybeSingle() { return this.execute(true, true); }
  then<TResult1 = { data: any; error: null | Error }, TResult2 = never>(onfulfilled?: ((value: { data: any; error: null | Error }) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(single = false, allowEmpty = false): Promise<{ data: any; error: null | Error }> {
    try {
      const rows = tables[this.tableName] || (tables[this.tableName] = []);
      if (this.operation === 'insert') {
        const items = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((item) => ({ id: item.id || idFor(this.tableName), created_at: item.created_at || new Date().toISOString(), ...item }));
        rows.push(...items);
        this.result = items;
        persist();
      } else {
        this.result = rows.filter((row) => this.filters.every((filter) => filter.insensitive
          ? String(row[filter.field] || '').toLowerCase() === filter.value
          : row[filter.field] === filter.value));
        if (this.operation === 'update') {
          this.result.forEach((row) => Object.assign(row, this.payload));
          persist();
        } else if (this.operation === 'delete') {
          this.result.forEach((row) => rows.splice(rows.indexOf(row), 1));
          persist();
        }
      }

      if (this.sortField) {
        this.result.sort((a, b) => String(a[this.sortField!] || '').localeCompare(String(b[this.sortField!] || '')) * (this.sortAscending ? 1 : -1));
      }
      if (this.maxRows !== undefined) this.result = this.result.slice(0, this.maxRows);
      const joinedResult = this.result.map((row) => {
        if (this.tableName !== 'doctor_patient_relationships' || !this.selected.includes(':')) return row;
        if (this.selected.includes('patient:patient_id')) {
          return { ...row, patient: tables.users.find((user) => user.id === row.patient_id) || null };
        }
        if (this.selected.includes('doctor:doctor_id')) {
          return { ...row, doctor: tables.users.find((user) => user.id === row.doctor_id) || null };
        }
        return row;
      });
      const data = this.operation === 'delete' ? null : single ? (joinedResult[0] || null) : joinedResult;
      if (single && !data && !allowEmpty) return { data: null, error: new Error('No rows found') };
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  }
}

const localAuth = {
  async getSession() { return { data: { session: { user: { id: patientId, email: 'patient@prism.local' } } }, error: null }; },
  async getUser() { return { data: { user: { id: patientId, email: 'patient@prism.local' } }, error: null }; },
  async signInWithPassword({ email }: { email: string; password: string }) {
    const user = tables.users.find((candidate) => candidate.email === email) || tables.users[0];
    return { data: { user }, error: null };
  },
  async signUp({ email }: { email: string; password: string }) { return { data: { user: { id: idFor('user'), email } }, error: null }; },
  async signOut() { return { error: null }; },
  onAuthStateChange(callback: (event: string, session: any) => void) {
    callback('SIGNED_IN', { user: { id: patientId, email: 'patient@prism.local' } });
    return { data: { subscription: { unsubscribe: () => undefined } } };
  },
};

export const localSupabase = {
  from: (table: string) => new LocalQuery(table),
  auth: localAuth,
  storage: {
    from: () => ({
      async upload() { return { data: { path: 'local-file' }, error: null }; },
      getPublicUrl(path: string) { return { data: { publicUrl: path } }; },
    }),
  },
  channel: () => ({ on: () => ({ subscribe: () => undefined }), subscribe: () => undefined, unsubscribe: () => undefined }),
};

export { patientId, doctorId };
