import { getTrendTopics, getTrendWeeks } from '@/lib/trends';

export const metadata = { title: '트렌드 기록 | 혼자 운영되는 블로그' };

type Props = { searchParams: Promise<{ week?: string }> };

export default async function TrendsPage({ searchParams }: Props) {
  // 주소의 ?week=2026-11-30 으로 주를 고릅니다. 없거나 모르는 주면 가장 최근 주.
  const { week } = await searchParams;
  const weeks = await getTrendWeeks();
  const selected = week && weeks.includes(week) ? week : weeks[0];

  if (!selected) {
    return (
      <>
        <h1>트렌드 기록</h1>
        <p>
          아직 기록이 없습니다. <code>npm run trends</code>를 돌리면 이번 주 기록이 생깁니다.
        </p>
      </>
    );
  }

  const topics = await getTrendTopics(selected);

  return (
    <>
      <h1>트렌드 기록</h1>
      <form method="get" className="week-picker">
        <label htmlFor="week">주</label>
        <select id="week" name="week" defaultValue={selected}>
          {weeks.map((w) => (
            <option key={w} value={w}>
              {w} 주
            </option>
          ))}
        </select>
        <button type="submit">보기</button>
        <a href={`/trends/export?week=${selected}`}>마크다운으로 받기</a>
      </form>

      <p className="meta">
        {selected} 주에 비슷한 글끼리 묶인 주제 {topics.length}개. 글이 많이 모인 주제가 먼저 옵니다.
      </p>

      <ul className="post-list">
        {topics.map((topic) => (
          <li key={topic.title}>
            <h2>{topic.title}</h2>
            <div className="meta">
              글 {topic.itemCount}건 · 묶음 유사도 {topic.cohesion} · {topic.sources.join(', ')}
            </div>
            <ul>
              {topic.items.map((item) => (
                <li key={item.url}>
                  <a href={item.url}>{item.title}</a> <span className="meta">({item.source})</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
