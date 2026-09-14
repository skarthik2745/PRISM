import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bfxvvwbnhcfwbbmcvtlw.supabase.co';
const supabaseAnonKey = 'sb_publishable_hJsrhB-FrmH4NRATIuwUqQ_br7VG8Zt';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);