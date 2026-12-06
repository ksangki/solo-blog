import { getSupabase } from './supabase';
import type { TrendItem, TrendTopic } from './trends-markdown';

export { topicsToMarkdown, type TrendTopic } from './trends-markdown';

type TopicRow = {
  title: string;
  item_count: number;
  cohesion: number;
  sources: string[];
  items: TrendItem[];
};

// 기록이 있는 주(월요일 날짜) 목록. 최근 주가 먼저 옵니다.
export async function getTrendWeeks(): Promise<string[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('trend_topics')
    .select('week_start')
    .order('week_start', { ascending: false })
    .limit(1000);
  if (error) throw new Error(`주 목록을 읽지 못했습니다: ${error.message}`);
  return [...new Set((data as { week_start: string }[]).map((row) => row.week_start))];
}

export async function getTrendTopics(weekStart: string): Promise<TrendTopic[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('trend_topics')
    .select('title, item_count, cohesion, sources, items')
    .eq('week_start', weekStart)
    .order('item_count', { ascending: false })
    .order('cohesion', { ascending: false });
  if (error) throw new Error(`주제를 읽지 못했습니다: ${error.message}`);
  return (data as TopicRow[]).map((row) => ({
    title: row.title,
    itemCount: row.item_count,
    cohesion: row.cohesion,
    sources: row.sources,
    items: row.items,
  }));
}
