// AI에게 보내는 글은 모두 이 파일에 모아 둡니다. 글이 마음에 들지 않으면 여기부터 고칩니다.

export const PICK_SYSTEM = `당신은 개발 블로그의 편집자입니다. 오늘 들어온 소식 중에서 한 편의 글로 묶을 수 있는 것을 고릅니다.`;

export function buildPickPrompt(candidates, recentTitles) {
  const list = candidates
    .map((c, i) => `${i + 1}. [${c.source}] ${c.title}\n   ${c.excerpt.slice(0, 300)}`)
    .join('\n');
  const recent = recentTitles.length > 0 ? recentTitles.map((t) => `- ${t}`).join('\n') : '- (없음)';

  return `## 오늘의 후보
${list}

## 최근 7일 동안 이미 쓴 글 (같은 주제는 피합니다)
${recent}

## 할 일
서로 직접 이어지는 후보를 2~3건 고르고, 그 글들을 묶는 주장을 한 문장으로 쓰세요.
이미 쓴 글과 주제가 겹치는 후보는 고르지 마세요.

## 답 형식 (이 두 줄만)
PICK: 번호, 번호
THESIS: 한 문장`;
}

export const WRITE_SYSTEM = `당신은 한국어 개발 블로그를 쓰는 기자입니다.
- 독자는 현업 개발자입니다. 존댓말(~합니다)로 씁니다.
- 원문 발췌에 있는 사실만 씁니다. 원문에 없는 수치, 명령어, 옵션, 주소를 지어내지 않습니다.
- 각 소식의 원문 링크를 본문에 넣습니다.
- 코드 블록에는 언어 이름을 붙입니다(\`\`\`bash, \`\`\`sql 처럼).`;

export function buildWritePrompt(picked, thesis, recentTitles) {
  const sources = picked
    .map((c, i) => `### 소식 ${i + 1}: ${c.title}\n원문: ${c.url}\n발췌: ${c.excerpt}`)
    .join('\n\n');
  const recent = recentTitles.length > 0 ? recentTitles.map((t) => `- ${t}`).join('\n') : '- (없음)';

  return `## 오늘의 주장
${thesis}

## 고른 소식
${sources}

## 최근 7일 동안 쓴 글 (제목과 내용이 겹치지 않게)
${recent}

## 할 일
위 소식으로 블로그 글 한 편을 쓰세요. 본문은 2,500~4,000자, 소제목(##) 3개 이상.

## 답 형식 (구분선을 그대로 지킵니다)
===TITLE===
제목 한 줄
===TAGS===
태그1, 태그2, 태그3
===EXCERPT===
목록에 보일 요약 한두 문장
===BODY===
마크다운 본문`;
}

// 6장: 다시 쓰기. 처음 프롬프트에 이전 초안과 교정 지시를 덧붙입니다.
// 주제를 통째로 바꾸지 않도록 "주제와 주장은 그대로"라고 교정 지시에 적습니다.
export function buildRewritePrompt(writePrompt, draft, fixInstruction) {
  return `${writePrompt}

## 이전 초안
===TITLE===
${draft.title}
===BODY===
${draft.content}

${fixInstruction}`;
}
