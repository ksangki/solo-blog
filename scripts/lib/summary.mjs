import fs from 'node:fs';

// GitHub Actions 실행 화면의 요약(step summary)에 마크다운 줄을 덧붙입니다.
// Actions는 GITHUB_STEP_SUMMARY 에 파일 경로를 넣어 줍니다. 로컬에서는 이 값이 없으니 아무것도 하지 않습니다.
export function writeSummary(lines) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (!file) return;
  fs.appendFileSync(file, `${lines.join('\n')}\n\n`);
}
