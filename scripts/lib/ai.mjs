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
  const file = task === 'embed-topics' ? 'embed-topics.json' : `${task}.txt`;
  return fs.readFileSync(path.join(ROOT, 'fixtures', 'ai', file), 'utf8');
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

// 한 번 부릅니다. endpoint는 'chat/completions' 나 'embeddings'.
async function postOnce(endpoint, body, apiKey) {
  await waitTurn();
  let response;
  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new AiError(`${body.model} 요청 실패: ${error.message}`, 0, null);
  }
  if (!response.ok) {
    // Retry-After는 "몇 초 뒤에 다시 오라"는 서버의 답입니다. 없으면 null.
    const header = response.headers.get('retry-after');
    const seconds = header === null ? NaN : Number(header);
    const text = (await response.text()).slice(0, 200);
    throw new AiError(`${body.model} 응답 ${response.status}: ${text}`, response.status, Number.isFinite(seconds) ? seconds * 1000 : null);
  }
  return response.json();
}

// 한 모델을 최대 ATTEMPTS_PER_MODEL 번 시도합니다.
async function postWithRetry(endpoint, body, apiKey) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await postOnce(endpoint, body, apiKey);
    } catch (error) {
      if (!isRetryable(error) || attempt >= ATTEMPTS_PER_MODEL) throw error;
      const wait = Math.min(error.retryAfterMs ?? RETRY_BASE_MS * attempt, RETRY_MAX_MS);
      console.warn(`[AI] ${error.message.slice(0, 120)} / ${Math.round(wait / 1000)}초 뒤 다시 시도`);
      await sleep(wait);
    }
  }
}

// API 키는 하나만 씁니다. 키를 여러 개 돌려 무료 한도를 늘리지 않습니다(약관 위반이 될 수 있습니다).
// 한도에 걸리면 기다렸다 다시 하고(Retry-After), 그래도 안 되면 멈추고 다음 실행에서 이어 갑니다.
function requireKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY 가 없습니다. 키 없이 해 보려면 MOCK_AI=1 로 실행하세요.');
  return apiKey;
}

// task: 무슨 일인지(pick, write ...). 연습 모드에서 어떤 고정 응답을 쓸지 고를 때도 씁니다.
// fallbacks: model이 다시 해 볼 만한 오류로 끝내 실패하면 차례로 쓸 모델들.
export async function chat({ task, model, fallbacks = [], system, user }) {
  if (process.env.MOCK_AI === '1') return readFixture(task);
  const apiKey = requireKey();

  let lastError;
  for (const current of [model, ...fallbacks]) {
    try {
      const messages = [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ];
      const data = await postWithRetry('chat/completions', { model: current, messages }, apiKey);
      return data.choices?.[0]?.message?.content ?? '';
    } catch (error) {
      lastError = error;
      // 키가 틀렸거나(401) 요청이 잘못됐으면(400) 다른 모델로 가도 같으니 바로 멈춥니다.
      if (!isRetryable(error)) throw error;
      console.warn(`[AI] ${current} 포기, 다음 모델로 넘어갑니다`);
    }
  }
  throw new Error(`모든 모델이 실패했습니다. 마지막 오류: ${lastError.message}`);
}

// 8장: 임베딩. 글을 숫자 1536개로 바꿔, 뜻이 가까운 글끼리 가까운 숫자가 되게 합니다.
export const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL || 'gemini-embedding-001';
// DB의 vector(1536) 열과 같아야 합니다. 모델을 바꾸면 예전 임베딩과 비교할 수 없으니 모두 다시 만듭니다.
export const EMBED_DIMENSIONS = 1536;
// 무료 등급은 글 하나를 요청 하나로 셉니다(묶어 보내도). 분당 한도보다 조금 낮게 보냅니다.
const EMBED_PER_MINUTE = Number(process.env.EMBED_PER_MINUTE ?? 90);
const EMBED_BATCH = 20;

// onBatch(시작 번호, 벡터들): 묶음 하나가 끝날 때마다 부릅니다. 부르는 쪽이 바로 저장해 두면,
// 중간에 한도에 걸려 멈춰도 만든 것까지는 남고 다음 실행이 나머지만 만듭니다.
export async function embed(texts, { onBatch } = {}) {
  if (process.env.MOCK_AI === '1') {
    const vectors = texts.map(mockEmbedding);
    if (onBatch) await onBatch(0, vectors);
    return vectors;
  }
  const apiKey = requireKey();

  const vectors = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH) {
    const batch = texts.slice(i, i + EMBED_BATCH);
    // 앞 묶음을 보낸 뒤에는, 앞 묶음 글 수만큼의 시간을 기다립니다(20건이면 약 13초).
    if (i > 0) await sleep((EMBED_BATCH * 60000) / EMBED_PER_MINUTE);
    const data = await postWithRetry('embeddings', { model: EMBED_MODEL, input: batch, dimensions: EMBED_DIMENSIONS }, apiKey);
    const batchVectors = [...data.data].sort((a, b) => a.index - b.index).map((item) => item.embedding);
    if (batchVectors.some((vector) => vector.length !== EMBED_DIMENSIONS)) {
      throw new Error(`임베딩 차원이 ${EMBED_DIMENSIONS}이 아닙니다. dimensions 설정을 확인하세요.`);
    }
    if (onBatch) await onBatch(i, batchVectors);
    vectors.push(...batchVectors);
    console.log(`[임베딩] ${Math.min(i + EMBED_BATCH, texts.length)}/${texts.length}`);
  }
  return vectors;
}

// 연습 모드의 임베딩은 진짜 뜻을 재지 않습니다. 첫 줄(제목)에 fixtures/ai/embed-topics.json 의 낱말이 있으면
// 그 주제 쪽을 가리키게 만든 가짜 벡터입니다. 같은 입력이면 늘 같은 값이 나옵니다.
let mockTopics;
function mockEmbedding(text) {
  mockTopics ??= Object.values(JSON.parse(readFixture('embed-topics')));
  const title = text.split('\n')[0].toLowerCase();
  const vector = new Array(EMBED_DIMENSIONS).fill(0);
  mockTopics.forEach((words, i) => {
    if (words.some((word) => title.includes(word))) vector[i] += 1;
  });
  // 낱말마다 작은 값을 흩어 둡니다. 주제 낱말이 없는 글끼리 똑같은 벡터가 되지 않게요.
  for (const word of title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1)) {
    let hash = 0;
    for (const ch of word) hash = (hash * 31 + ch.codePointAt(0)) % 100003;
    vector[64 + (hash % (EMBED_DIMENSIONS - 64))] += 0.15;
  }
  const norm = Math.hypot(...vector) || 1;
  return vector.map((value) => value / norm);
}
