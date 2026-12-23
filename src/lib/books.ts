import { getSupabase } from './supabase';

export type Book = { month: string; title: string; url: string };

// 공개한 책 목록. 쓰는 중이거나 아직 읽지 않은 책은 RLS가 막아 여기까지 오지 않습니다.
export async function getBooks(): Promise<Book[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.from('books').select('month, title, url').order('month', { ascending: false });
  if (error) throw new Error(`책 목록을 읽지 못했습니다: ${error.message}`);
  return data as Book[];
}
