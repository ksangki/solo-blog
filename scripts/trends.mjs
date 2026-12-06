// 8장: 한 주 동안 모은 소식을 임베딩으로 비슷한 것끼리 묶어 trend_topics 표에 남깁니다.
//   node scripts/trends.mjs                     이번 주(한국 시간, 월요일 시작)
//   node scripts/trends.mjs --week 2026-11-30   그 날짜가 든 주
//   node scripts/trends.mjs --dry-run           DB에 쓰지 않고 결과만 출력
//   MOCK_AI=1 이면 연습 모드: 가짜 임베딩을 씁니다.
import { embed } from './lib/ai.mjs';
import { clusterAverage, cohesion, representative, similarityMatrix } from './lib/cluster.mjs';
import { getServiceDb } from './lib/db.mjs';
import { fetchAllFeeds } from './lib/feeds.mjs';
import { writeSummary } from './lib/summary.mjs';
import { weekRange, weekStartKST } from './lib/week.mjs';

const dryRun = process.argv.includes('--dry-run');
const weekArg = process.argv[process.argv.indexOf('--week') + 1];
const hasWeekArg = process.argv.includes('--week');
// 묶는 기준. 임베딩 모델을 바꾸면 유사도의 크기가 달라지니 기준도 다시 잡아야 합니다.
const THRESHOLD = Number(process.env.TREND_SIMILARITY ?? 0.66);
const MAX_ITEMS = Number(process.env.TREND_MAX_ITEMS ?? 12);

if (hasWeekArg && !/^\d{4}-\d{2}-\d{2}$/.test(weekArg ?? '')) {
  console.error('--week 뒤에는 2026-11-30 같은 날짜를 씁니다.');
  process.exit(1);
}
const weekStart = weekStartKST(hasWeekArg ? new Date(`${weekArg}T12:00:00+09:00`) : new Date());
const { start, end } = weekRange(weekStart);

const db = getServiceDb();
if (!db && !dryRun) {
  console.error('DB 설정이 없습니다. .env.local 을 채우거나 --dry-run 으로 실행하세요.');
  process.exit(1);
}

// 1. 그 주에 모은 글. DB가 없으면(연습) 피드를 바로 읽습니다.
let trends;
if (db) {
  const { data, error } = await db
    .from('trends')
    .select('id, source, title, url, excerpt, embedding')
    .gte('collected_at', start.toISOString())
    .lt('collected_at', end.toISOString())
    .order('id', { ascending: true })
    .limit(2000);
  if (error) throw new Error(`글 읽기 실패: ${error.message}`);
  // DB는 벡터를 '[0.1,0.2,...]' 글자로 돌려줍니다.
  trends = data.map((row) => ({ ...row, embedding: typeof row.embedding === 'string' ? JSON.parse(row.embedding) : row.embedding }));
} else {
  trends = (await fetchAllFeeds({ useFixtures: process.env.MOCK_AI === '1' })).trends.map((t, i) => ({ ...t, id: i, embedding: null }));
}
console.log(`[트렌드] ${weekStart} 주: 글 ${trends.length}건`);
if (trends.length < 2) {
  console.log('[트렌드] 묶을 글이 2건 미만입니다.');
  process.exit(0);
}

// 2. 임베딩이 없는 글만 새로 만듭니다. 한 번 만든 임베딩은 DB에 두고 다시 씁니다.
// 묶음마다 바로 저장하므로, 한도에 걸려 중간에 멈춰도 다음 실행이 나머지만 만듭니다.
const missing = trends.filter((t) => !t.embedding);
let embedStopped = null;
if (missing.length > 0) {
  console.log(`[트렌드] 임베딩 새로 만들기: ${missing.length}건`);
  try {
    await embed(
      missing.map((t) => `${t.title}\n${t.excerpt.slice(0, 500)}`),
      {
        onBatch: async (startIndex, vectors) => {
          for (let j = 0; j < vectors.length; j++) {
            const trend = missing[startIndex + j];
            trend.embedding = vectors[j];
            if (db && !dryRun) {
              const { error } = await db.from('trends').update({ embedding: vectors[j] }).eq('id', trend.id);
              if (error) throw new Error(`임베딩 저장 실패: ${error.message}`);
            }
          }
        },
      },
    );
  } catch (error) {
    embedStopped = error.message;
    const done = missing.filter((t) => t.embedding).length;
    console.warn(`[트렌드] 임베딩이 ${done}/${missing.length}건에서 멈췄습니다: ${error.message.slice(0, 160)}`);
    console.warn('[트렌드] 만든 것은 저장했습니다. 나머지는 다음 실행에서 이어서 만듭니다.');
  }
}

// 임베딩이 있는 글만 묶습니다.
const ready = trends.filter((t) => t.embedding);
if (ready.length < 2) {
  console.log('[트렌드] 임베딩이 있는 글이 2건 미만이라 오늘은 묶지 않습니다.');
  process.exit(0);
}

// 3. 묶기. 글이 둘 이상인 묶음만 주제로 남깁니다.
const sim = similarityMatrix(ready.map((t) => t.embedding));
const groups = clusterAverage(sim, { threshold: THRESHOLD, maxSize: MAX_ITEMS });
const topics = groups
  .filter((group) => group.length >= 2)
  .map((group) => ({
    week_start: weekStart,
    title: ready[representative(sim, group)].title,
    item_count: group.length,
    cohesion: Number(cohesion(sim, group).toFixed(3)),
    sources: [...new Set(group.map((i) => ready[i].source))],
    items: group.map((i) => ({ title: ready[i].title, url: ready[i].url, source: ready[i].source })),
  }))
  .sort((a, b) => b.item_count - a.item_count || b.cohesion - a.cohesion);

const singles = groups.filter((group) => group.length === 1).length;
console.log(`[트렌드] 묶음 ${topics.length}개, 혼자인 글 ${singles}건 (기준 ${THRESHOLD}, 묶음 최대 ${MAX_ITEMS}건)`);
for (const topic of topics) {
  console.log(`  ${topic.item_count}건 (유사도 ${topic.cohesion}) ${topic.title}`);
  for (const item of topic.items) console.log(`    - [${item.source}] ${item.title}`);
}

// 4. 저장. 같은 주를 다시 만들면 그 주의 기록을 지우고 새로 넣습니다.
if (dryRun) {
  console.log('[트렌드] --dry-run: DB에 쓰지 않았습니다.');
} else {
  const removed = await db.from('trend_topics').delete().eq('week_start', weekStart);
  if (removed.error) throw new Error(`이전 기록 지우기 실패: ${removed.error.message}`);
  if (topics.length > 0) {
    const { error } = await db.from('trend_topics').insert(topics);
    if (error) throw new Error(`기록 저장 실패: ${error.message}`);
  }
  console.log(`[트렌드] ${weekStart} 주 기록 ${topics.length}개를 저장했습니다.`);
}

writeSummary([
  '### 트렌드 기록',
  `- ${weekStart} 주: 글 ${trends.length}건(임베딩 있음 ${ready.length}), 묶음 ${topics.length}개${dryRun ? ' (dry-run)' : ''}`,
  ...(embedStopped ? [`- 임베딩이 중간에 멈춤, 다음 실행에서 이어 감: ${embedStopped.slice(0, 120)}`] : []),
  ...topics.slice(0, 5).map((topic) => `- ${topic.item_count}건: ${topic.title}`),
]);
