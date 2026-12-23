// 비개발자판: 준비가 잘 됐는지 한 번에 점검합니다.
//   npm run doctor               설치, 설정, DB, GitHub 연결을 점검
//   npm run doctor -- --step 1   1단계까지 필요한 것만 점검(아직 할 차례가 아닌 항목은 건너뜀)
//   npm run doctor -- --online   Gemini 키도 실제로 한 번 물어봄(연습 모드 MOCK_AI=1 이면 건너뜀)
// 환경 변수의 값은 출력하지 않습니다. 이름과 있음/없음만 보여 줍니다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { ROOT } from './lib/env.mjs';
import {
  checkEnvFile,
  checkEnvNames,
  checkGitRemote,
  checkInstalled,
  checkNode,
  checkWorkflow,
  formatResult,
  judgeGemini,
  nextStep,
  parseStep,
  probeDatabase,
  SCRIPT_ENV,
  STEP,
} from './lib/checks.mjs';

const online = process.argv.includes('--online');
const mock = process.env.MOCK_AI === '1';
let step;
try {
  step = parseStep(process.argv);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const results = [];
let later = 0;
// from: 이 항목을 챙기기 시작하는 단계. 아직 그 단계가 아니면 세기만 합니다.
const show = (r, from) => {
  if (from > step) {
    later += 1;
    return;
  }
  results.push(r);
  console.log(formatResult(r));
};

console.log('준비 점검을 시작합니다.\n');

show(checkNode(process.version), STEP.node);
show(checkInstalled(fs.existsSync(path.join(ROOT, 'node_modules', 'next', 'package.json'))), STEP.node);
show(checkEnvFile(fs.existsSync(path.join(ROOT, '.env.local'))), STEP.env);
for (const r of checkEnvNames(process.env, SCRIPT_ENV, { mock })) show(r, r.label.startsWith('GEMINI') ? STEP.gemini : STEP.env);

// DB: 화면과 같은 anon 키로 물어봅니다. 주소나 키가 없으면 건너뜁니다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (step < STEP.env) {
  later += 1;
} else if (url && anonKey) {
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  for (const r of await probeDatabase(supabase)) show(r, STEP.env);
} else {
  show({ ok: false, label: 'Supabase 연결: 확인 못 함', fix: '위에서 없다고 나온 Supabase 값을 먼저 .env.local 에 넣으세요.' }, STEP.env);
}

if (online && !mock && process.env.GEMINI_API_KEY) {
  let status = 0;
  try {
    // 모델 목록 조회: 글을 쓰지 않는 가벼운 요청입니다.
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/models', {
      headers: { Authorization: `Bearer ${process.env.GEMINI_API_KEY}` },
      signal: AbortSignal.timeout(15000),
    });
    status = response.status;
  } catch {
    status = 0;
  }
  show(judgeGemini(status), STEP.gemini);
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}
show(checkGitRemote(git(['remote', 'get-url', 'origin']), git(['branch', '--show-current'])), STEP.remote);
show(checkWorkflow(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'daily.yml'))), STEP.workflow);

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${failed === 0 ? '모두 통과했습니다.' : `고칠 것이 ${failed}개 있습니다.`}`);
if (later > 0) console.log(`아직 할 차례가 아닌 항목 ${later}개는 보지 않았습니다(${step}단계까지 점검).`);
if (!online && !mock && step >= STEP.gemini) console.log('(Gemini 키를 실제로 확인하려면 npm run doctor -- --online)');
console.log(failed === 0 && step < 10 ? `다음에 할 일: ${step + 1}단계로 가세요.` : nextStep(results));
process.exit(failed === 0 ? 0 : 1);
