// 4장: 최근 24시간 후보로 글 한 편을 써서 posts 표에 넣습니다.
//   node scripts/write.mjs            Gemini로 쓰고 DB에 저장
//   node scripts/write.mjs --dry-run  DB에 쓰지 않고 결과만 출력
//   MOCK_AI=1 이면 연습 모드: fixtures/ai 의 고정 응답을 씁니다.
import { chat, MODELS } from './lib/ai.mjs';
import { getServiceDb } from './lib/db.mjs';
import { fetchAllFeeds } from './lib/feeds.mjs';
import { makeSlug, parsePick, parsePost, publishMode } from './lib/post.mjs';
import { writeSummary } from './lib/summary.mjs';
import { buildPickPrompt, buildRewritePrompt, buildWritePrompt, PICK_SYSTEM, WRITE_SYSTEM } from './lib/prompts.mjs';
import { buildFixInstruction, checkStyle, describeProblems, problemCount } from './lib/style.mjs';

const dryRun = process.argv.includes('--dry-run');
// draft로 두면 글이 화면에 나가지 않고, npm run publish -- <슬러그> 로 직접 공개합니다.
const mode = publishMode(process.env.PUBLISH_MODE);
const DAY_MS = 24 * 3600 * 1000;

const db = getServiceDb();
if (!db && !dryRun) {
  console.error('DB 설정이 없습니다. .env.local 을 채우거나 --dry-run 으로 실행하세요.');
  process.exit(1);
}

// 1. 후보 읽기: 최근 24시간에 모은 글. DB가 없으면(연습) 피드를 바로 읽습니다.
let candidates;
if (db) {
  const { data, error } = await db
    .from('trends')
    .select('source, title, url, excerpt, has_excerpt')
    .gte('collected_at', new Date(Date.now() - DAY_MS).toISOString())
    .order('collected_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(60);
  if (error) throw new Error(`후보 읽기 실패: ${error.message}`);
  candidates = data;
} else {
  candidates = (await fetchAllFeeds({ useFixtures: process.env.MOCK_AI === '1' })).trends;
}

// 2. 발췌가 있는 글만 씁니다. 제목만 있는 글을 주면 AI가 내용을 지어냅니다.
const usable = candidates.filter((c) => c.has_excerpt).slice(0, 12);
console.log(`[작성] 후보 ${candidates.length}건 중 발췌 있는 글 ${usable.length}건`);
if (usable.length < 2) {
  console.log('[작성] 쓸 만한 후보가 2건 미만이라 오늘은 쉽니다.');
  writeSummary(['### 작성', `- 쉼: 발췌 있는 후보 ${usable.length}건`]);
  process.exit(0);
}

// 3. 최근 7일 동안 쓴 글 제목. 같은 주제를 다시 쓰지 않게 프롬프트에 넣습니다.
let recentTitles = [];
if (db) {
  const { data, error } = await db
    .from('posts')
    .select('title')
    .gte('published_at', new Date(Date.now() - 7 * DAY_MS).toISOString());
  if (error) throw new Error(`최근 글 읽기 실패: ${error.message}`);
  recentTitles = data.map((row) => row.title);
}
console.log(`[작성] 최근 7일 글 ${recentTitles.length}편과 겹치지 않게 씁니다`);

// 4. 고르기: 가벼운 모델에게 서로 이어지는 2~3건을 고르게 합니다.
const pickAnswer = await chat({
  task: 'pick',
  model: MODELS.light,
  system: PICK_SYSTEM,
  user: buildPickPrompt(usable, recentTitles),
});
let { picks, thesis } = parsePick(pickAnswer, usable.length);
if (picks.length < 2) {
  console.warn(`[작성] 고르기 답을 읽지 못해 앞의 두 건을 씁니다. 답: ${pickAnswer.slice(0, 200)}`);
  picks = [0, 1];
}
const picked = picks.map((i) => usable[i]);
console.log(`[작성] 고른 글: ${picked.map((c) => c.title).join(' / ')}`);
console.log(`[작성] 주장: ${thesis}`);

// 5. 쓰기: 고른 글의 발췌만 재료로 줍니다.
const writePrompt = buildWritePrompt(picked, thesis, recentTitles);
const writeAnswer = await chat({ task: 'write', model: MODELS.write, system: WRITE_SYSTEM, user: writePrompt });
let post = parsePost(writeAnswer);

// 6. 문체 점검: 기준을 넘으면 교정 지시를 붙여 딱 한 번 다시 씁니다.
let style = checkStyle(post.content);
const firstProblems = style.problems;
let rewritten = false;
if (style.ok) {
  console.log('[문체] 기준 통과');
} else {
  console.log(`[문체] 기준 초과: ${describeProblems(style.problems)}. 교정 지시를 붙여 한 번 다시 씁니다.`);
  const rewriteAnswer = await chat({
    task: 'rewrite',
    model: MODELS.write,
    system: WRITE_SYSTEM,
    user: buildRewritePrompt(writePrompt, post, buildFixInstruction(style.problems)),
  });
  const second = parsePost(rewriteAnswer);
  const secondStyle = checkStyle(second.content);
  console.log(`[문체] 다시 쓴 글: ${secondStyle.ok ? '기준 통과' : describeProblems(secondStyle.problems)}`);
  // 다시 쓴 글이 더 나쁘면 처음 글을 씁니다. 다시 쓰기가 늘 낫지는 않습니다.
  if (problemCount(secondStyle) <= problemCount(style)) {
    post = second;
    style = secondStyle;
    rewritten = true;
  }
}

const row = {
  slug: makeSlug(post.title),
  title: post.title,
  excerpt: post.excerpt,
  content: post.content,
  tags: post.tags,
  status: mode,
  published_at: mode === 'published' ? new Date().toISOString() : null,
  // 점검 결과를 글과 함께 남겨 두면, 나중에 어떤 표현이 자주 걸리는지 모아 볼 수 있습니다.
  style: { verdict: style.ok ? 'pass' : 'over-limit', rewritten, first: firstProblems, final: style.problems },
};
console.log(`[작성] 제목: ${row.title}`);
console.log(`[작성] 슬러그: ${row.slug} (${row.status})`);
console.log(`[작성] 태그: ${row.tags.join(', ')} / 본문 ${row.content.length}자`);

// 7. 저장. 같은 날 같은 제목이면 슬러그가 겹치므로 덮어쓰지 않고 실패로 알립니다.
if (dryRun) {
  console.log('[작성] --dry-run: DB에 쓰지 않았습니다. 본문 앞부분:');
  console.log(row.content.slice(0, 400));
} else {
  const { error } = await db.from('posts').insert(row);
  if (error) throw new Error(`저장 실패: ${error.message}`);
  console.log(`[작성] 저장했습니다: /blog/${row.slug}`);
  if (row.status === 'draft') console.log(`[작성] 초안입니다. 읽어 보고 공개하려면: npm run publish -- ${row.slug}`);
}

writeSummary([
  '### 작성',
  `- 제목: ${row.title}`,
  `- 주소: /blog/${row.slug} (${row.status})${dryRun ? ' (dry-run, 저장 안 함)' : ''}`,
  `- 고른 글: ${picked.map((c) => c.title).join(' / ')}`,
  `- 주장: ${thesis}`,
  `- 본문 ${row.content.length}자, 태그 ${row.tags.join(', ')}`,
  `- 문체: ${row.style.verdict}${rewritten ? ' (한 번 다시 씀)' : ''}${style.ok ? '' : `, 남은 문제 ${describeProblems(style.problems)}`}`,
]);
