// AI 답을 읽어 글 모양으로 바꾸는 함수들입니다. AI 답은 형식을 어길 수 있으니 확인하며 읽습니다.

// "PICK: 1, 3" 과 "THESIS: ..." 두 줄을 읽습니다. 없는 번호와 중복은 버립니다.
export function parsePick(text, candidateCount) {
  const pickLine = text.match(/PICK:\s*([0-9,\s]+)/i);
  const thesisLine = text.match(/THESIS:\s*(.+)/i);
  const numbers = (pickLine?.[1] ?? '')
    .split(/[,\s]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= candidateCount);
  const picks = [...new Set(numbers)].slice(0, 3).map((n) => n - 1);
  return { picks, thesis: thesisLine?.[1].trim() ?? '' };
}

// ===TITLE=== 같은 구분선으로 나눈 답을 읽습니다.
export function parsePost(text) {
  const section = (name) => {
    const match = text.match(new RegExp(`===${name}===\\s*\\n([\\s\\S]*?)(?=\\n===[A-Z]+===|$)`));
    return match ? match[1].trim() : '';
  };
  const post = {
    title: section('TITLE').split('\n')[0].trim(),
    tags: section('TAGS')
      .split(/[,\n]/)
      .map((tag) => tag.replace(/^#/, '').trim())
      .filter(Boolean)
      .slice(0, 5),
    excerpt: section('EXCERPT'),
    content: section('BODY'),
  };
  if (!post.title || !post.content) throw new Error('AI 답에서 제목이나 본문을 찾지 못했습니다');
  return post;
}

// 주소에 쓸 슬러그: 날짜 + 제목. 한글과 영문, 숫자만 남기고 나머지는 - 로 바꿉니다.
export function makeSlug(title, date = new Date()) {
  const day = new Date(date.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10); // 한국 날짜
  const words = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '');
  return `${day}-${words || 'post'}`;
}

// 공개 방식(PUBLISH_MODE): published면 바로 공개, draft면 초안으로 저장하고 사람이 보고 공개합니다.
// 비워 두면 published. 오타를 조용히 published로 처리하지 않도록 다른 값은 오류로 알립니다.
export function publishMode(value) {
  const mode = value || 'published';
  if (mode !== 'published' && mode !== 'draft') {
    throw new Error(`PUBLISH_MODE 는 published 또는 draft 입니다(지금 값: ${value})`);
  }
  return mode;
}
