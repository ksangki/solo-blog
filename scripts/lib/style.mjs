// 6장: 문체 점검. AI 글에 자주 나오는 표현을 코드로 셉니다.
// 코드 블록과 인라인 코드 안은 보지 않습니다(명령어나 변수 이름이 걸리면 안 되니까요).

// 내용 없이 분위기만 띄우는 표현. 목록은 블로그를 운영하며 계속 늘려 갑니다.
export const BANNED_PHRASES = [
  '혁신적인',
  '획기적인',
  '게임 체인저',
  '패러다임 전환',
  '주목할 만합니다',
  '눈여겨볼 만합니다',
  '시사하는 바가 큽니다',
  '무궁무진',
  '새로운 지평',
];

// 글을 소개하는 문장(메타 선언). 독자는 글이 무엇을 할지가 아니라 사실을 읽고 싶어 합니다.
const META_PATTERNS = [/이번 글에서는/g, /이 글에서는/g, /오늘 (다룰|소개할|살펴볼)/g, /(살펴|알아|짚어)보겠습니다/g];

// "첫째, 둘째" 열거. 한 번은 봐주고 두 번부터 셉니다.
const ENUM_PATTERN = /(^|[\s(])(첫째|둘째|셋째|넷째|다섯째)(?=[,\s])/g;

// 엠대시(긴 줄표). 코드에 글자를 그대로 쓰지 않고 유니코드 번호로 적었습니다.
const EM_DASH = /\u2014/g;

// 종류별 허용 개수. 이 수를 넘으면 문제로 봅니다.
export const LIMITS = { banned: 0, meta: 0, enumeration: 1, emDash: 0 };

const LABELS = { banned: '금칙 표현', meta: '글 소개 문장', enumeration: '번호 열거', emDash: '엠대시' };

export function stripCode(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

export function checkStyle(markdown) {
  const text = stripCode(markdown);
  const found = {
    banned: BANNED_PHRASES.filter((phrase) => text.includes(phrase)),
    meta: META_PATTERNS.flatMap((pattern) => text.match(pattern) ?? []),
    enumeration: [...text.matchAll(ENUM_PATTERN)].map((m) => m[2]),
    emDash: text.match(EM_DASH) ?? [],
  };
  const problems = Object.entries(found)
    .filter(([kind, items]) => items.length > LIMITS[kind])
    .map(([kind, items]) => ({ kind, label: LABELS[kind], items }));
  return { ok: problems.length === 0, problems };
}

export function problemCount(result) {
  return result.problems.reduce((sum, problem) => sum + problem.items.length, 0);
}

export function describeProblems(problems) {
  return problems.map((p) => `${p.label} ${p.items.length}`).join(', ');
}

// 다시 쓰게 할 때 붙이는 교정 지시. 걸린 것만 적으면 다른 금칙으로 바꿔 쓰는 일이 있어서,
// 마지막 줄에서 네 가지를 모두 한 번 더 금지합니다.
export function buildFixInstruction(problems) {
  const lines = ['## 문체 교정 지시', '이전 초안의 주제와 주장, 링크는 그대로 두고 아래만 고쳐 다시 쓰세요.'];
  for (const problem of problems) {
    if (problem.kind === 'banned') lines.push(`- 다음 표현을 빼고 구체적인 사실로 바꾸세요: ${problem.items.join(', ')}`);
    if (problem.kind === 'meta') lines.push(`- 글을 소개하는 문장을 지우고 첫 문장부터 사실을 쓰세요: ${problem.items.join(', ')}`);
    if (problem.kind === 'enumeration') lines.push(`- "첫째/둘째" 대신 항목 이름으로 시작하는 문장으로 바꾸세요 (${problem.items.length}곳)`);
    if (problem.kind === 'emDash') lines.push('- 긴 줄표를 쉼표나 마침표로 바꾸세요');
  }
  lines.push('- 다시 쓸 때도 금칙 표현, 글 소개 문장, 번호 열거, 긴 줄표는 쓰지 마세요.');
  return lines.join('\n');
}
