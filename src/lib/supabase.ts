import { createClient } from '@supabase/supabase-js'

// Kunci "publishable" memang dirancang untuk dipakai di browser. Keamanan data diatur oleh aturan (RLS) di database.
export const SUPABASE_URL = 'https://mvzruglydsikdpetlqur.supabase.co'
const PUBLISHABLE_KEY = 'sb_publishable_mbKpohIFj_1v0fv-Gp12lA_aj9DDGab'

export const supabase = createClient(SUPABASE_URL, PUBLISHABLE_KEY)
