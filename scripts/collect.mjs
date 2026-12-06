// 3장: 피드에서 새 소식을 모아 trends 표에 넣습니다.
//   node scripts/collect.mjs            인터넷의 피드를 읽어 DB에 저장
//   node scripts/collect.mjs --dry-run  DB에 쓰지 않고 결과만 출력
//   MOCK_AI=1 이면 연습 모드: 인터넷 대신 fixtures/rss 의 파일을 읽습니다.
import { getServiceDb } from './lib/db.mjs';
import { fetchAllFeeds } from './lib/feeds.mjs';
import { writeSummary } from './lib/summary.mjs';

const dryRun = process.argv.includes('--dry-run');
const useFixtures = process.env.MOCK_AI === '1';

const db = getServiceDb();
if (!db && !dryRun) {
  console.error('DB 설정이 없습니다. .env.local 을 채우거나 --dry-run 으로 실행하세요.');
  process.exit(1);
}

const { trends, failures } = await fetchAllFeeds({ useFixtures });
for (const failure of failures) console.warn(`[수집] ${failure.feed} 실패: ${failure.message}`);

// 이미 저장한 주소는 빼고 새 글만 남깁니다.
let fresh = trends;
if (db && trends.length > 0) {
  const { data, error } = await db
    .from('trends')
    .select('url')
    .in('url', trends.map((trend) => trend.url));
  if (error) throw new Error(`기존 주소 확인 실패: ${error.message}`);
  const known = new Set(data.map((row) => row.url));
  fresh = trends.filter((trend) => !known.has(trend.url));
}

const withExcerpt = fresh.filter((trend) => trend.has_excerpt).length;
console.log(`[수집] ${useFixtures ? '연습 모드(fixtures) ' : ''}중복 제거 후 ${trends.length}건, 새 글 ${fresh.length}건 (발췌 있음 ${withExcerpt}, 발췌 없음 ${fresh.length - withExcerpt})`);
for (const trend of fresh) {
  console.log(`  ${trend.has_excerpt ? '○' : '×'} [${trend.source}] ${trend.title}`);
}

if (dryRun) {
  console.log('[수집] --dry-run: DB에 쓰지 않았습니다.');
} else if (fresh.length > 0) {
  const { error } = await db.from('trends').insert(fresh);
  if (error) throw new Error(`저장 실패: ${error.message}`);
  console.log(`[수집] ${fresh.length}건 저장했습니다.`);
}

// Actions 실행 화면에 결과를 남깁니다.
writeSummary([
  '### 수집',
  `- 새 글 ${fresh.length}건 (발췌 있음 ${withExcerpt}, 발췌 없음 ${fresh.length - withExcerpt})${dryRun ? ' (dry-run, 저장 안 함)' : ''}`,
  ...failures.map((failure) => `- 실패: ${failure.feed} (${failure.message})`),
]);

// 피드가 모두 실패했다면 실패로 끝냅니다. 일부만 실패했다면 경고만 남깁니다.
if (failures.length > 0 && trends.length === 0) process.exit(1);
