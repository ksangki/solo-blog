import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.mjs';

// Gemini를 OpenAI 호환 주소로 부릅니다. SDK 없이 fetch 한 번이면 됩니다.
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/';

// 모델 이름은 환경 변수로 바꿀 수 있습니다. 모델은 자주 바뀌니 코드에 박아 두지 않습니다.
export const MODELS = {
  write: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  // 첫 모델이 과부하(503)나 할당량 초과(429)로 실패하면 차례로 넘어갈 모델들입니다.
  fallbacks: (process.env.GEMINI_MODEL_FALLBACKS || 'gemini-3.6-flash,gemini-3.5-flash-lite')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean),
  light: process.env.GEMINI_LIGHT_MODEL || 'gemini-3.5-flash-lite',
};

// 무료 등급은 분당 요청 수가 정해져 있습니다. 실제 호출 사이에 최소 4초를 둡니다.
const MIN_GAP_MS = Number(process.env.AI_MIN_GAP_MS ?? 4000);
// 7장: 다시 해 볼 만한 오류일 때 기다리는 시간(서버가 Retry-After를 주면 그 값)과 상한.
const RETRY_BASE_MS = Number(process.env.AI_RETRY_BASE_MS ?? 10000);
const RETRY_MAX_MS = 60000;
const ATTEMPTS_PER_MODEL = 2;
// 응답 없이 멈춘 요청을 오래 기다리지 않습니다.
const REQUEST_TIMEOUT_MS = 120000;
// 429(할당량), 5xx(서버 사정)는 기다리거나 다른 모델로 가면 될 수 있습니다. 400, 401은 몇 번을 해도 같습니다.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

let lastCallAt = 0;

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitTurn() {
  const wait = lastCallAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastCallAt = Date.now();
}

// 연습 모드(MOCK_AI=1)에서는 fixtures/ai/<task>.txt 를 그대로 돌려줍니다. 키도 인터넷도 필요 없습니다.
function readFixture(task) {
  return fs.readFileSync(path.join(ROOT, 'fixtures', 'ai', `${task}.txt`), 'utf8');
}

// status 0은 응답을 받지 못한 경우(네트워크 오류, 시간 초과)입니다.
class AiError extends Error {
  constructor(message, status, retryAfterMs) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export function isRetryable(error) {
  return error.status === 0 || RETRYABLE_STATUS.has(error.status);
}

// 한 번 부릅니다.
async function callOnce({ model, system, user, apiKey }) {
  await waitTurn();
  let response;
  try {
    response = await fetch(`${BASE_URL}chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new AiError(`${model} 요청 실패: ${error.message}`, 0, null);
  }
  if (!response.ok) {
    // Retry-After는 "몇 초 뒤에 다시 오라"는 서버의 답입니다. 없으면 null.
    const header = response.headers.get('retry-after');
    const seconds = header === null ? NaN : Number(header);
    const body = (await response.text()).slice(0, 200);
    throw new AiError(`${model} 응답 ${response.status}: ${body}`, response.status, Number.isFinite(seconds) ? seconds * 1000 : null);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? '';
}

// 한 모델을 최대 ATTEMPTS_PER_MODEL 번 시도합니다.
async function callWithRetry(options) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await callOnce(options);
    } catch (error) {
      if (!isRetryable(error) || attempt >= ATTEMPTS_PER_MODEL) throw error;
      const wait = Math.min(error.retryAfterMs ?? RETRY_BASE_MS * attempt, RETRY_MAX_MS);
      console.warn(`[AI] ${error.message.slice(0, 120)} / ${Math.round(wait / 1000)}초 뒤 다시 시도`);
      await sleep(wait);
    }
  }
}

// task: 무슨 일인지(pick, write ...). 연습 모드에서 어떤 고정 응답을 쓸지 고를 때도 씁니다.
// fallbacks: model이 다시 해 볼 만한 오류로 끝내 실패하면 차례로 쓸 모델들.
export async function chat({ task, model, fallbacks = [], system, user }) {
  if (process.env.MOCK_AI === '1') return readFixture(task);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY 가 없습니다. 키 없이 해 보려면 MOCK_AI=1 로 실행하세요.');

  let lastError;
  for (const current of [model, ...fallbacks]) {
    try {
      return await callWithRetry({ model: current, system, user, apiKey });
    } catch (error) {
      lastError = error;
      // 키가 틀렸거나(401) 요청이 잘못됐으면(400) 다른 모델로 가도 같으니 바로 멈춥니다.
      if (!isRetryable(error)) throw error;
      console.warn(`[AI] ${current} 포기, 다음 모델로 넘어갑니다`);
    }
  }
  throw new Error(`모든 모델이 실패했습니다. 마지막 오류: ${lastError.message}`);
}
