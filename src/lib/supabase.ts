import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// 화면은 anon 키로만 읽습니다. 어떤 글을 보여 줄지는 DB의 RLS 정책이 정합니다(published만).
// 서비스 롤 키는 RLS를 거치지 않으므로 화면 코드에 두지 않고, scripts/ 에서만 씁니다.
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false } });
}
