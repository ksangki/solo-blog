import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clusterAverage, cohesion, cosine, representative, similarityMatrix } from '../scripts/lib/cluster.mjs';
import { weekRange, weekStartKST } from '../scripts/lib/week.mjs';
import { topicsToMarkdown } from '../src/lib/trends-markdown.ts';

test('코사인 유사도: 같은 방향 1, 직각 0', () => {
  assert.equal(cosine([1, 0], [2, 0]), 1);
  assert.equal(cosine([1, 0], [0, 3]), 0);
});

test('평균 유사도가 기준 이상인 것끼리 묶는다', () => {
  const vectors = [[1, 0, 0], [0.9, 0.1, 0], [0, 1, 0], [0, 0.95, 0.05], [0, 0, 1]];
  const groups = clusterAverage(similarityMatrix(vectors), { threshold: 0.66 });
  assert.deepEqual(groups.map((g) => [...g].sort()), [[0, 1], [2, 3], [4]]);
});

test('묶음이 최대 크기를 넘지 않는다', () => {
  const same = Array.from({ length: 5 }, () => [1, 0]);
  const groups = clusterAverage(similarityMatrix(same), { threshold: 0.5, maxSize: 2 });
  assert.ok(groups.every((g) => g.length <= 2));
  assert.equal(groups.flat().length, 5);
});

test('대표 글은 묶음의 다른 글과 가장 비슷한 글이다', () => {
  const sim = similarityMatrix([[1, 0], [0.8, 0.6], [0.6, 0.8]]);
  assert.equal(representative(sim, [0, 1, 2]), 1);
  assert.equal(cohesion(sim, [0, 1, 2]).toFixed(3), "0.787"); // (0.8 + 0.6 + 0.96) / 3
});

test('주는 한국 시간 월요일에 시작한다', () => {
  // 2026-12-06(일) 23:30 KST = 14:30 UTC → 그 주 월요일은 11-30
  assert.equal(weekStartKST(new Date('2026-12-06T14:30:00Z')), '2026-11-30');
  // 2026-12-07(월) 00:30 KST = 2026-12-06 15:30 UTC → 새 주
  assert.equal(weekStartKST(new Date('2026-12-06T15:30:00Z')), '2026-12-07');
  const { start, end } = weekRange('2026-11-30');
  assert.equal(start.toISOString(), '2026-11-29T15:00:00.000Z');
  assert.equal(end.toISOString(), '2026-12-06T15:00:00.000Z');
});

test('한 주의 기록을 마크다운으로 바꾼다', () => {
  const md = topicsToMarkdown('2026-11-30', [
    { title: '벡터 검색', itemCount: 2, cohesion: 0.9, sources: ['a'], items: [{ title: '글', url: 'https://a.example/1', source: 'a' }] },
  ]);
  assert.match(md, /^# 2026-11-30 주 트렌드 기록/);
  assert.match(md, /- \[글\]\(https:\/\/a\.example\/1\) \(a\)/);
});
