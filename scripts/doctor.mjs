// 비개발자판: 준비가 잘 됐는지 한 번에 점검합니다.
//   npm run doctor               설치, 설정, DB, GitHub 연결을 점검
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
  probeDatabase,
  SCRIPT_ENV,
} from './lib/checks.mjs';

const online = process.argv.includes('--online');
const mock = process.env.MOCK_AI === '1';
const results = [];
const show = (r) => {
  results.push(r);
  console.log(formatResult(r));
};

console.log('준비 점검을 시작합니다.\n');

show(checkNode(process.version));
show(checkInstalled(fs.existsSync(path.join(ROOT, 'node_modules', 'next', 'package.json'))));
show(checkEnvFile(fs.existsSync(path.join(ROOT, '.env.local'))));
for (const r of checkEnvNames(process.env, SCRIPT_ENV, { mock })) show(r);

// DB: 화면과 같은 anon 키로 물어봅니다. 주소나 키가 없으면 건너뜁니다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (url && anonKey) {
  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  for (const r of await probeDatabase(supabase)) show(r);
} else {
  show({ ok: false, label: 'Supabase 연결: 확인 못 함', fix: '위에서 없다고 나온 Supabase 값을 먼저 .env.local 에 넣으세요.' });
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
  show(judgeGemini(status));
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}
show(checkGitRemote(git(['remote', 'get-url', 'origin']), git(['branch', '--show-current'])));
show(checkWorkflow(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'daily.yml'))));

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${failed === 0 ? '모두 통과했습니다.' : `고칠 것이 ${failed}개 있습니다.`}`);
if (!online && !mock) console.log('(Gemini 키를 실제로 확인하려면 npm run doctor -- --online)');
console.log(nextStep(results));
process.exit(failed === 0 ? 0 : 1);
