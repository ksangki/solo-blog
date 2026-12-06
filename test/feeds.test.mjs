import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupe, fetchAllFeeds, normalizeUrl, toTrend } from '../scripts/lib/feeds.mjs';

test('주소에서 해시와 utm_ 파라미터만 뗀다', () => {
  assert.equal(
    normalizeUrl('https://blog.example.com/a?utm_source=rss&utm_medium=feed#comments'),
    'https://blog.example.com/a',
  );
  // 글을 가리키는 쿼리는 남긴다
  assert.equal(normalizeUrl('https://news.example.org/topic?id=101&utm_source=x'), 'https://news.example.org/topic?id=101');
});

test('발췌가 80자 미만이거나 확인 페이지면 발췌 없음으로 표시한다', () => {
  assert.equal(toTrend({ title: 'a', link: 'https://x.example/1', contentSnippet: '짧음' }, 's').has_excerpt, false);
  const blocked = 'Just a moment... Enable JavaScript and cookies to continue. '.repeat(3);
  assert.equal(toTrend({ title: 'b', link: 'https://x.example/2', contentSnippet: blocked }, 's').has_excerpt, false);
  assert.equal(toTrend({ title: 'c', link: 'https://x.example/3', contentSnippet: '가'.repeat(80) }, 's').has_excerpt, true);
});

test('주소나 제목이 같으면 하나만 남긴다', () => {
  const items = [
    { title: '같은 글', url: 'https://a.example/1' },
    { title: '다른 제목', url: 'https://a.example/1' },
    { title: '같은  글!', url: 'https://b.example/9' },
    { title: '새 글', url: 'https://c.example/2' },
  ];
  assert.deepEqual(dedupe(items).map((item) => item.title), ['같은 글', '새 글']);
});

test('연습용 피드를 읽으면 중복 1건이 합쳐져 11건이 남는다', async () => {
  const { trends, failures } = await fetchAllFeeds({ useFixtures: true });
  assert.equal(failures.length, 0);
  assert.equal(trends.length, 11);
  assert.equal(trends.filter((trend) => !trend.has_excerpt).length, 3);
});
