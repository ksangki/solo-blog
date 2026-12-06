import { createClient } from '@supabase/supabase-js';
import './env.mjs';

// 스크립트용 DB 연결입니다. 서비스 롤 키는 RLS를 거치지 않으므로 화면 코드에는 두지 않습니다.
// 설정이 없으면 null을 돌려줍니다. 부르는 쪽에서 "DB 없이 할 수 있는 일"만 하도록 고릅니다.
export function getServiceDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

// 화면과 같은 권한(anon)으로 연결합니다. RLS가 잘 걸렸는지 확인할 때만 씁니다.
export function getAnonDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false } });
}
