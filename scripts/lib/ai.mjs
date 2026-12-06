import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.mjs';

// Gemini를 OpenAI 호환 주소로 부릅니다. SDK 없이 fetch 한 번이면 됩니다.
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/';

// 모델 이름은 환경 변수로 바꿀 수 있습니다. 모델은 자주 바뀌니 코드에 박아 두지 않습니다.
export const MODELS = {
  write: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  light: process.env.GEMINI_LIGHT_MODEL || 'gemini-3.5-flash-lite',
};

// 무료 등급은 분당 요청 수가 정해져 있습니다. 실제 호출 사이에 최소 4초를 둡니다.
const MIN_GAP_MS = 4000;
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

// task: 무슨 일인지(pick, write ...). 연습 모드에서 어떤 고정 응답을 쓸지 고를 때도 씁니다.
export async function chat({ task, model, system, user }) {
  if (process.env.MOCK_AI === '1') return readFixture(task);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY 가 없습니다. 키 없이 해 보려면 MOCK_AI=1 로 실행하세요.');

  await waitTurn();
  const response = await fetch(`${BASE_URL}chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`Gemini ${model} 응답 ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? '';
}
