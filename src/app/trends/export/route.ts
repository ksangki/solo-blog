import { getTrendTopics, topicsToMarkdown } from '@/lib/trends';

// GET /trends/export?week=2026-11-30 → 그 주의 기록을 마크다운 파일로 내려 줍니다.
export async function GET(request: Request) {
  const week = new URL(request.url).searchParams.get('week') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) {
    return new Response('week=YYYY-MM-DD 가 필요합니다', { status: 400 });
  }
  const topics = await getTrendTopics(week);
  return new Response(topicsToMarkdown(week, topics), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="trends-${week}.md"`,
    },
  });
}
