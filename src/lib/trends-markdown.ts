export type TrendItem = { title: string; url: string; source: string };

export type TrendTopic = {
  title: string;
  itemCount: number;
  cohesion: number;
  sources: string[];
  items: TrendItem[];
};

// 한 주의 기록을 마크다운으로. 책 원고나 메모에 붙여 쓰기 좋게 단순하게 만듭니다.
export function topicsToMarkdown(weekStart: string, topics: TrendTopic[]): string {
  const lines = [`# ${weekStart} 주 트렌드 기록`, '', `주제 ${topics.length}개`, ''];
  for (const topic of topics) {
    lines.push(`## ${topic.title}`, '', `글 ${topic.itemCount}건, 묶음 유사도 ${topic.cohesion}, 출처 ${topic.sources.join(', ')}`, '');
    for (const item of topic.items) lines.push(`- [${item.title}](${item.url}) (${item.source})`);
    lines.push('');
  }
  return lines.join('\n');
}
