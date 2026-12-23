import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import {
  checkEnvNames,
  checkNode,
  formatResult,
  judgeConnection,
  judgeGemini,
  judgeProbe,
  nextStep,
  parseStep,
  SCRIPT_ENV,
} from '../scripts/lib/checks.mjs';

test('Node 버전은 22.18 이상이어야 한다', () => {
  assert.equal(checkNode('v22.18.0').ok, true);
  assert.equal(checkNode('v26.1.0').ok, true);
  assert.equal(checkNode('v22.17.9').ok, false);
  assert.equal(checkNode('v20.19.0').ok, false);
});

test('환경 변수는 있음/없음만 판정하고, 연습 모드면 Gemini 키가 없어도 된다', () => {
  const env = { NEXT_PUBLIC_SUPABASE_URL: 'x', NEXT_PUBLIC_SUPABASE_ANON_KEY: ' ', SUPABASE_SERVICE_ROLE_KEY: 'y' };
  const real = checkEnvNames(env, SCRIPT_ENV);
  assert.deepEqual(real.map((r) => r.ok), [true, false, true, false]);
  const mock = checkEnvNames(env, SCRIPT_ENV, { mock: true });
  assert.equal(mock[3].ok, true);
  assert.match(mock[3].label, /연습 모드/);
});

test('없는 표와 열은 실행할 마이그레이션 파일을 알려 준다', () => {
  const probe = { label: 'trend_topics 표', file: '004_trend_topics.sql' };
  assert.match(judgeProbe(probe, { code: 'PGRST205' }).fix, /004_trend_topics\.sql/);
  assert.match(judgeProbe({ label: 'posts.style 열', file: '003_post_style.sql' }, { code: '42703' }).fix, /003_post_style\.sql/);
  assert.equal(judgeProbe(probe, null).ok, true);
});

test('연결 오류는 키 문제와 주소 문제를 나눠 안내한다', () => {
  assert.match(judgeConnection({ code: 'PGRST301', message: 'JWT invalid' }).fix, /anon 키/);
  assert.match(judgeConnection({ code: '', message: 'TypeError: fetch failed' }).fix, /NEXT_PUBLIC_SUPABASE_URL/);
});

test('Gemini 응답 코드에 따라 안내가 다르다', () => {
  assert.equal(judgeGemini(200).ok, true);
  assert.match(judgeGemini(401).fix, /새로 만들어/);
  assert.match(judgeGemini(503).fix, /잠시 뒤/);
});

test('출력 형식과 다음에 할 일', () => {
  assert.equal(formatResult({ ok: true, label: 'A', fix: '' }), '✅ A');
  assert.equal(formatResult({ ok: false, label: 'B', fix: '이렇게' }), '❌ B\n   → 이렇게');
  assert.equal(nextStep([{ ok: true }, { ok: false, fix: '첫 번째 할 일' }, { ok: false, fix: '두 번째' }]), '다음에 할 일: 첫 번째 할 일');
});

test('단계 번호를 읽고, 없으면 모두 본다', () => {
  assert.equal(parseStep(['node', 'doctor.mjs']), Infinity);
  assert.equal(parseStep(['node', 'doctor.mjs', '--step', '3']), 3);
  assert.throws(() => parseStep(['node', 'doctor.mjs', '--step']), /단계 번호/);
  assert.throws(() => parseStep(['node', 'doctor.mjs', '--step', '11']), /단계 번호/);
});

test('--step 1 이면 아직 할 차례가 아닌 항목은 ❌로 보이지 않는다', () => {
  const run = spawnSync(process.execPath, ['scripts/doctor.mjs', '--step', '1'], {
    cwd: path.join(import.meta.dirname, '..'),
    env: { PATH: process.env.PATH, SKIP_ENV_FILE: '1' },
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(run.status, 0);
  assert.doesNotMatch(run.stdout, /❌/);
  assert.match(run.stdout, /아직 할 차례가 아닌 항목/);
});

test('doctor는 환경 변수의 값을 어디에도 출력하지 않는다', () => {
  const secrets = {
    NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:9/secret-url-marker',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-secret-marker-123456',
    SUPABASE_SERVICE_ROLE_KEY: 'service-secret-marker-abcdef',
    GEMINI_API_KEY: 'gemini-secret-marker-zzz',
  };
  const root = path.join(import.meta.dirname, '..');
  const run = spawnSync(process.execPath, ['scripts/doctor.mjs'], {
    cwd: root,
    env: { PATH: process.env.PATH, SKIP_ENV_FILE: '1', ...secrets },
    encoding: 'utf8',
    timeout: 30000,
  });
  const output = run.stdout + run.stderr;
  assert.match(output, /NEXT_PUBLIC_SUPABASE_ANON_KEY: 있음/);
  for (const value of Object.values(secrets)) {
    assert.equal(output.includes(value), false, '값이 출력에 나왔습니다');
  }
  assert.doesNotMatch(output, /marker/);
  assert.equal(run.status, 1); // DB에 닿지 않으므로 ❌가 있고 종료 코드는 1
});
