// Preencha SUPABASE_URL com a URL do seu projeto (ex.: https://seuprojeto.supabase.co)
// Enquanto estiver vazio, o sistema usará o localStorage como fallback automático.
export const SUPABASE_URL = 'https://ijputmfreregfecupbwo.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_6dBf62_wjcdqMukXbSwKJA_ScZ3VBo9';

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL.trim() && SUPABASE_ANON_KEY.trim());
}
