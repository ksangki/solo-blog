// 7장: 가짜 fetch로 폴백과 재시도를 확인합니다. 실제 Gemini에는 요청하지 않습니다.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.MOCK_AI = '';
process.env.GEMINI_API_KEY = 'test-key-not-real';
process.env.AI_MIN_GAP_MS = '0';
process.env.AI_RETRY_BASE_MS = '1';
delete process.env.GEMINI_MODEL_FALLBACKS;
const { chat, MODELS } = await import('../scripts/lib/ai.mjs');

let calls = [];
function fakeFetch(responses) {
  globalThis.fetch = async (_url, options) => {
    calls.push(JSON.parse(options.body).model);
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next;
  };
}
const ok = (text) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status: 200 });
const fail = (status, headers = {}) => new Response('error', { status, headers });

beforeEach(() => {
  calls = [];
});

test('503이 두 번 나면 다음 모델로 넘어간다', async () => {
  fakeFetch([fail(503), fail(503), ok('두 번째 모델의 답')]);
  const text = await chat({ task: 't', model: 'm1', fallbacks: ['m2'], system: 's', user: 'u' });
  assert.equal(text, '두 번째 모델의 답');
  assert.deepEqual(calls, ['m1', 'm1', 'm2']);
});

test('429는 Retry-After 만큼 기다렸다가 같은 모델로 다시 한다', async () => {
  fakeFetch([fail(429, { 'retry-after': '0' }), ok('같은 모델의 답')]);
  const text = await chat({ task: 't', model: 'm1', fallbacks: ['m2'], system: 's', user: 'u' });
  assert.equal(text, '같은 모델의 답');
  assert.deepEqual(calls, ['m1', 'm1']);
});

test('네트워크 오류도 다시 해 볼 만한 오류로 본다', async () => {
  fakeFetch([new TypeError('fetch failed'), ok('답')]);
  assert.equal(await chat({ task: 't', model: 'm1', system: 's', user: 'u' }), '답');
});

test('400은 다른 모델로 가도 같으니 바로 멈춘다', async () => {
  fakeFetch([fail(400)]);
  await assert.rejects(chat({ task: 't', model: 'm1', fallbacks: ['m2'], system: 's', user: 'u' }), /응답 400/);
  assert.deepEqual(calls, ['m1']);
});

test('모든 모델이 실패하면 마지막 오류를 알려 준다', async () => {
  fakeFetch([fail(503), fail(503), fail(503), fail(503)]);
  await assert.rejects(chat({ task: 't', model: 'm1', fallbacks: ['m2'], system: 's', user: 'u' }), /모든 모델이 실패했습니다/);
  assert.deepEqual(calls, ['m1', 'm1', 'm2', 'm2']);
});

test('폴백 기본값은 무료 등급으로 확인한 모델이다(2026-12-05 가격 페이지 기준)', () => {
  assert.deepEqual(MODELS.fallbacks, ['gemini-3.6-flash', 'gemini-3.5-flash-lite']);
});
