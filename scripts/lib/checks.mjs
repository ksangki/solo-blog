// 비개발자판: 준비가 잘 됐는지 하나씩 판정하는 함수들입니다.
// 판정 결과는 { ok, label, fix } 한 덩어리입니다. label은 무엇을 봤는지, fix는 안 됐을 때 할 일입니다.
// 환경 변수의 값은 어디에도 담지 않습니다. 이름과 "있음/없음"만 다룹니다.
// 이 파일은 scripts/doctor.mjs 와 /setup 화면이 함께 씁니다. 그래서 다른 파일을 불러오지 않습니다.

export const MIN_NODE = [22, 18, 0];

function result(ok, label, fix = '') {
  return { ok, label, fix: ok ? '' : fix };
}

export function checkNode(version) {
  const [major, minor, patch] = version.replace(/^v/, '').split('.').map(Number);
  const [needMajor, needMinor, needPatch] = MIN_NODE;
  const ok = major > needMajor || (major === needMajor && (minor > needMinor || (minor === needMinor && patch >= needPatch)));
  return result(
    ok,
    `Node.js ${version} (22.18 이상 필요)`,
    'nodejs.org 에서 LTS 버전을 내려받아 설치한 뒤, 터미널을 새로 열고 다시 실행하세요.',
  );
}

export function checkInstalled(hasNextPackage) {
  return result(hasNextPackage, '필요한 패키지 설치(npm ci)', '저장소 폴더에서 npm ci 를 한 번 실행하세요.');
}

export function checkEnvFile(exists) {
  return result(
    exists,
    '.env.local 파일',
    '.env.example 을 복사해 이름을 .env.local 로 바꾸고, 빈칸에 값을 채우세요.',
  );
}

// 스크립트(수집·작성)에 필요한 이름들. 연습 모드에서는 Gemini 키가 없어도 됩니다.
export const SCRIPT_ENV = [
  { name: 'NEXT_PUBLIC_SUPABASE_URL', where: 'Supabase 프로젝트 설정의 API 화면(Project URL)' },
  { name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', where: 'Supabase 프로젝트 설정의 API 화면(anon 또는 publishable 키)' },
  { name: 'SUPABASE_SERVICE_ROLE_KEY', where: 'Supabase 프로젝트 설정의 API 화면(service_role 또는 secret 키)' },
  { name: 'GEMINI_API_KEY', where: 'Google AI Studio의 API 키 화면', optionalInMock: true },
];

// 화면(Vercel)에 필요한 이름들. 서비스 롤 키와 Gemini 키는 화면에 두지 않습니다.
export const APP_ENV = SCRIPT_ENV.slice(0, 2);

export function checkEnvNames(env, list, { mock = false } = {}) {
  return list.map(({ name, where, optionalInMock }) => {
    const present = typeof env[name] === 'string' && env[name].trim() !== '';
    if (!present && optionalInMock && mock) return result(true, `${name}: 없음 (연습 모드라 괜찮습니다)`);
    return result(present, `${name}: ${present ? '있음' : '없음'}`, `${where}에서 값을 복사해 .env.local 의 ${name}= 뒤에 붙여 넣으세요.`);
  });
}

// DB에 물어볼 것들. 표나 열이 없으면 그 마이그레이션 파일을 실행하라고 안내합니다.
export const DB_PROBES = [
  { table: 'posts', columns: 'slug', label: 'posts 표', file: '001_posts.sql' },
  { table: 'trends', columns: 'id', label: 'trends 표', file: '002_trends.sql' },
  { table: 'posts', columns: 'style', label: 'posts.style 열', file: '003_post_style.sql' },
  { table: 'trends', columns: 'embedding', label: 'vector 확장과 trends.embedding 열', file: '004_trend_topics.sql' },
  { table: 'trend_topics', columns: 'id', label: 'trend_topics 표', file: '004_trend_topics.sql' },
  // anon은 공개한 책만 읽지만, 표가 있으면 빈 목록이 돌아오므로 있는지 확인할 수 있습니다.
  { table: 'books', columns: 'month', label: 'books 표', file: '005_books.sql' },
];

// Supabase가 돌려준 오류를 사람 말로 바꿉니다. 오류 내용에 값이 섞일 수 있어 그대로 내보내지 않습니다.
export function judgeProbe(probe, error) {
  if (!error) return result(true, probe.label);
  const missing = error.code === 'PGRST205' || error.code === '42P01' || error.code === '42703' || error.code === 'PGRST204';
  if (missing) {
    return result(false, `${probe.label}: 없음`, `Supabase의 SQL Editor에서 supabase/migrations/${probe.file} 내용을 붙여 넣고 Run 을 누르세요.`);
  }
  return result(false, `${probe.label}: 확인 못 함 (오류 코드 ${error.code ?? '없음'})`, '아래 DB 연결 안내를 먼저 따라 해 보세요.');
}

export function judgeConnection(error) {
  if (!error) return result(true, 'Supabase 연결(anon 키로 공개 글 읽기)');
  const keyProblem = error.code === 'PGRST301' || /api key|jwt|apikey/i.test(error.message ?? '');
  return result(
    false,
    'Supabase 연결',
    keyProblem
      ? 'anon 키가 맞지 않습니다. Supabase API 화면에서 anon 키를 다시 복사해 .env.local 에 넣으세요.'
      : '주소에 닿지 않습니다. NEXT_PUBLIC_SUPABASE_URL 이 https:// 로 시작하는 프로젝트 주소인지, 인터넷이 되는지 확인하세요.',
  );
}

// supabase: anon 키로 만든 클라이언트. 연결이 안 되면 표 검사는 건너뜁니다.
export async function probeDatabase(supabase) {
  const first = await supabase.from('posts').select('slug').limit(1);
  const connectionError = first.error && first.error.code === 'PGRST205' ? null : first.error;
  const connection = judgeConnection(connectionError);
  if (!connection.ok) return [connection];
  const results = [connection];
  for (const probe of DB_PROBES) {
    const { error } = await supabase.from(probe.table).select(probe.columns).limit(1);
    results.push(judgeProbe(probe, error));
  }
  return results;
}

export function checkGitRemote(remoteUrl, branch) {
  return result(
    Boolean(remoteUrl),
    remoteUrl ? `GitHub 원격 저장소 연결됨 (지금 브랜치 ${branch || '알 수 없음'})` : 'GitHub 원격 저장소',
    'GitHub에서 빈 공개 저장소를 만들고, 그 화면에 나오는 git remote add origin ... 줄을 그대로 실행하세요.',
  );
}

export function checkWorkflow(exists) {
  return result(exists, '.github/workflows/daily.yml (매일 자동 실행)', '5장 태그(git checkout ch05) 이후의 코드인지 확인하세요. 파일이 없으면 매일 실행이 되지 않습니다.');
}

export function judgeGemini(status) {
  if (status === 200) return result(true, 'Gemini API 키 (실제로 물어봄)');
  const fix =
    status === 400 || status === 401 || status === 403
      ? 'Google AI Studio에서 키를 새로 만들어 .env.local 의 GEMINI_API_KEY 를 바꾸세요.'
      : '잠시 뒤 다시 해 보세요. 계속 안 되면 인터넷 연결을 확인하세요.';
  return result(false, `Gemini API 키 (응답 ${status || '없음'})`, fix);
}

// 단계별 안내(GEMINI.md)에서 각 항목을 처음 챙기는 단계. --step 1 이면 2단계 뒤의 항목은 아직 보지 않습니다.
export const STEP = { node: 1, env: 3, gemini: 5, remote: 6, workflow: 8 };

// '--step 3' 을 읽습니다. 없으면 모든 항목을 봅니다.
export function parseStep(argv) {
  const at = argv.indexOf('--step');
  if (at === -1) return Infinity;
  const step = Number(argv[at + 1]);
  if (!Number.isInteger(step) || step < 1 || step > 10) throw new Error('--step 뒤에는 1부터 10까지의 단계 번호를 적어 주세요.');
  return step;
}

export function formatResult(r) {
  return r.ok ? `✅ ${r.label}` : `❌ ${r.label}\n   → ${r.fix}`;
}

// 처음 걸린 항목의 고칠 방법이 곧 다음에 할 일입니다.
export function nextStep(results) {
  const failed = results.find((r) => !r.ok);
  if (!failed) return '다음에 할 일: 모두 준비됐습니다. MOCK_AI=1 npm run collect 로 연습을 시작하세요.';
  return `다음에 할 일: ${failed.fix}`;
}
