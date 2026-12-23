// 10장: 한 달의 트렌드 기록으로 책을 쓰는 일을 차례대로 넘깁니다. 글은 내 컴퓨터의 저술 하네스가 씁니다.
//   node scripts/book.mjs request [2026-11]            책 쓰기 요청(달을 안 적으면 지난달)
//   node scripts/book.mjs list                         달마다 어디까지 왔는지
//   node scripts/book.mjs next                         가장 오래 기다린 달
//   node scripts/book.mjs start 2026-11                맡았다고 표시하고 재료(books/2026-11/)를 만듦
//   node scripts/book.mjs check 2026-11 <책 폴더>      다 쓴 책을 점검
//   node scripts/book.mjs publish 2026-11 <책 주소>    읽어 본 뒤 공개
//   --dry-run 을 붙이면 DB에 쓰지 않습니다. MOCK_AI=1 이면 DB 없이 연습 기록(2026-11)을 씁니다.
import fs from 'node:fs';
import path from 'node:path';
import { briefText, checkBook, isMonth, isMonthOver, monthToMarkdown, previousMonthKST, weeksOfMonth } from './lib/book.mjs';
import { getServiceDb } from './lib/db.mjs';
import { ROOT } from './lib/env.mjs';
import { writeSummary } from './lib/summary.mjs';

const dryRun = process.argv.includes('--dry-run');
const [command, monthArg, target] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const month = command === 'request' ? (monthArg ?? previousMonthKST()) : monthArg;
const db = getServiceDb();

function stop(message) {
  console.error(`[책] ${message}`);
  process.exit(1);
}

if (!['request', 'list', 'next', 'start', 'check', 'publish'].includes(command)) stop('request, list, next, start, check, publish 중 하나를 적어 주세요.');
if (!['list', 'next'].includes(command) && !isMonth(month)) stop('달은 2026-11 처럼 적습니다.');
if (!db && !dryRun) stop('DB 설정이 없습니다. .env.local 을 채우거나 --dry-run 으로 실행하세요.');

// 그 달의 트렌드 기록. DB가 없으면 연습 기록을 읽습니다.
async function loadTopics() {
  const weeks = weeksOfMonth(month);
  if (!db) {
    if (process.env.MOCK_AI !== '1') stop('DB 없이 연습하려면 앞에 MOCK_AI=1 을 붙이세요.');
    const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'books', 'trend-topics.json'), 'utf8'));
    return rows.filter((row) => weeks.includes(row.week_start));
  }
  const { data, error } = await db
    .from('trend_topics')
    .select('week_start, title, item_count, cohesion, sources, items')
    .in('week_start', weeks)
    .order('week_start', { ascending: true })
    .order('item_count', { ascending: false })
    .order('cohesion', { ascending: false });
  if (error) throw new Error(`트렌드 기록 읽기 실패: ${error.message}`);
  return data;
}

// 지금 상태가 from 중 하나일 때만 바꿉니다. 두 곳에서 동시에 불러도 한쪽만 성공합니다.
async function changeStatus(from, values) {
  if (dryRun) {
    console.log(`[책] --dry-run: DB에 쓰지 않았습니다(${month} → ${values.status}).`);
    return;
  }
  const { data, error } = await db
    .from('books')
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq('month', month)
    .in('status', from)
    .select('month');
  if (error) throw new Error(`상태 바꾸기 실패: ${error.message}`);
  if (data.length === 0) stop(`${month} 책은 지금 할 수 있는 상태가 아닙니다(필요한 상태: ${from.join(', ')}). npm run book -- list 로 확인하세요.`);
}

async function readBooks() {
  if (!db) return [];
  const { data, error } = await db.from('books').select('month, status, title, url, note').order('month', { ascending: true });
  if (error) throw new Error(`책 목록 읽기 실패: ${error.message}`);
  return data;
}

if (command === 'request') {
  const topics = await loadTopics();
  if (topics.length === 0) stop(`${month} 트렌드 기록이 없습니다. npm run trends 로 기록이 쌓인 달만 책으로 쓸 수 있습니다.`);
  if (!isMonthOver(month)) console.warn(`[책] ${month} 은 마지막 주가 아직 끝나지 않았습니다. 지금까지의 기록만 들어갑니다.`);
  let queued = true;
  if (dryRun) {
    console.log(`[책] --dry-run: DB에 쓰지 않았습니다(${month} → queued).`);
  } else {
    // 이미 있는 달은 건드리지 않습니다. 쓰는 중이거나 공개한 책을 되돌리지 않기 위해서입니다.
    const { data, error } = await db.from('books').upsert({ month }, { onConflict: 'month', ignoreDuplicates: true }).select('month');
    if (error) throw new Error(`요청 저장 실패: ${error.message}`);
    queued = data.length > 0;
  }
  const message = queued ? `${month} 책 쓰기를 요청했습니다. 주제 ${topics.length}개` : `${month} 은 이미 요청한 달이라 그대로 둡니다.`;
  console.log(`[책] ${message}`);
  writeSummary(['### 이달의 책', `- ${message}${dryRun ? ' (dry-run)' : ''}`]);
}

if (command === 'list') {
  const books = await readBooks();
  console.log(`[책] ${books.length}권`);
  for (const book of books) console.log(`  ${book.month}  ${book.status}  ${book.title ?? ''}${book.url ? `  ${book.url}` : ''}${book.note ? `  (${book.note})` : ''}`);
}

if (command === 'next') {
  const waiting = (await readBooks()).find((book) => book.status === 'queued');
  console.log(waiting ? waiting.month : '[책] 기다리는 달이 없습니다.');
}

if (command === 'start') {
  const topics = await loadTopics();
  if (topics.length === 0) stop(`${month} 트렌드 기록이 없습니다.`);
  await changeStatus(['queued', 'failed'], { status: 'writing', note: '' });

  const dir = path.join(ROOT, 'books', month);
  const brief = path.join(dir, 'brief.md');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'trends.md'), monthToMarkdown(month, topics));
  if (!fs.existsSync(brief)) fs.writeFileSync(brief, briefText(month)); // 사람이 고친 요청서는 덮어쓰지 않습니다
  console.log(`[책] 재료를 만들었습니다: books/${month}/trends.md (주제 ${topics.length}개), books/${month}/brief.md`);
  console.log('[책] brief.md 의 저자와 독자를 고친 뒤, 저술 하네스 폴더에서 Claude Code를 열고 이렇게 부탁하세요.');
  console.log(`\n  ${brief} 를 읽고 그 요청대로 책을 써 줘. 책 폴더 이름은 trend-${month} 로 하고, 기획안이 나오면 내 승인을 기다려 줘.\n`);
}

if (command === 'check') {
  if (!target || !fs.existsSync(target)) stop('다 쓴 책의 폴더를 적어 주세요. 예: npm run book -- check 2026-11 ../book-writer/trend-2026-11');
  const { title, links, images, problems } = checkBook(target);
  console.log(`[책] ${title || '(제목 없음)'}: 출처 링크 ${links}개, 그림 ${images}개`);
  for (const problem of problems) console.log(`  × ${problem}`);
  const from = ['writing', 'failed', 'review'];
  if (problems.length > 0) {
    await changeStatus(from, { status: 'failed', note: problems[0] });
    stop(`고칠 것이 ${problems.length}가지 있습니다. 고친 뒤 check 를 다시 돌리세요.`);
  }
  await changeStatus(from, { status: 'review', title, note: '' });
  console.log('[책] 점검을 통과했습니다. 이제 사람이 처음부터 끝까지 읽을 차례입니다.');
}

if (command === 'publish') {
  if (!/^https:\/\/\S+$/.test(target ?? '')) stop('공개한 책의 주소를 https:// 부터 적어 주세요.');
  await changeStatus(['review'], { status: 'published', url: target });
  console.log(`[책] ${month} 책을 /books 에 올렸습니다: ${target}`);
}
