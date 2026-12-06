// 7장: 코드 블록 속 주소와 명령 옵션이 원문에 있는지 봅니다.
// 발췌가 짧은 신제품을 다루면 AI가 그럴듯한 주소와 옵션을 지어내곤 합니다. 문장보다 코드가 더 그럴듯해 보여 위험합니다.

// 예시용으로 정해 둔 주소는 원문에 없어도 괜찮습니다.
const PLACEHOLDER_HOST = /(^|\.)(example\.(com|org|net)|localhost)$|^127\.0\.0\.1$|\.(example|test|local|internal)$/;

// 널리 쓰는 도구의 옵션은 원문에 없어도 지어낸 것이 아닐 가능성이 큽니다. 처음 보는 도구의 옵션만 봅니다.
const COMMON_TOOLS = new Set([
  'git', 'npm', 'npx', 'node', 'pnpm', 'yarn', 'curl', 'wget', 'docker', 'kubectl',
  'python', 'python3', 'pip', 'psql', 'gh', 'bash', 'sh', 'cd', 'ls', 'cat', 'echo',
  'export', 'sudo', 'brew', 'apt', 'apt-get', 'make', 'go', 'cargo', 'java', 'mvn', 'gradle',
]);

// 옵션은 셸 코드 블록에서만 봅니다. SQL의 -- 주석 같은 것을 옵션으로 잘못 보지 않으려고요.
const SHELL_LANGS = new Set(['', 'bash', 'sh', 'shell', 'zsh', 'console']);

export function codeBlocks(markdown) {
  return [...markdown.matchAll(/```([\w+#-]*)[^\n]*\n([\s\S]*?)```/g)].map((m) => ({ lang: m[1].toLowerCase(), code: m[2] }));
}

// sourceText: 고른 글의 제목, 주소, 발췌를 이어 붙인 글
export function findUngrounded(markdown, sourceText) {
  const source = sourceText.toLowerCase();
  const issues = new Map();

  for (const { lang, code } of codeBlocks(markdown)) {
    for (const rawLine of code.split('\n')) {
      const line = rawLine.trim().replace(/^\$\s+/, '');

      for (const match of line.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
        const host = match[1].toLowerCase();
        if (!PLACEHOLDER_HOST.test(host) && !source.includes(host)) {
          issues.set(`host:${host}`, { kind: 'host', value: host, line });
        }
      }

      if (!SHELL_LANGS.has(lang)) continue;
      const command = (line.split(/\s+/)[0] ?? '').toLowerCase();
      if (!command || COMMON_TOOLS.has(command)) continue;
      for (const match of line.matchAll(/(?:^|\s)(--[a-z][a-z0-9-]*)/gi)) {
        const flag = match[1].toLowerCase();
        if (!source.includes(flag)) issues.set(`flag:${command} ${flag}`, { kind: 'flag', value: `${command} ${flag}`, line });
      }
    }
  }
  return [...issues.values()];
}

export function buildGroundingInstruction(issues) {
  if (issues.length === 0) return '';
  const lines = ['## 원문에 없는 코드', '아래 값은 원문 발췌에 없습니다. 지어내지 말고, 동작을 문장으로 설명하거나 example.com 같은 자리표시자를 쓰세요.'];
  for (const issue of issues) lines.push(`- ${issue.kind === 'host' ? '주소' : '옵션'}: ${issue.value}`);
  return lines.join('\n');
}
