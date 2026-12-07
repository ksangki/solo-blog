// 비개발자판: 에이전트 안내 파일과 커넥터 설정 예시가 약속을 지키는지 봅니다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('커넥터 설정 예시에는 토큰·키를 넣는 칸이 없고, 한 프로젝트로 묶여 있다', () => {
  for (const file of ['.agents/mcp_config.example.json', '.agents/mcp_config.readonly.example.json']) {
    const text = read(file);
    const config = JSON.parse(text);
    const server = config.mcpServers.supabase;
    assert.deepEqual(Object.keys(server), ['serverUrl']);
    assert.match(server.serverUrl, /^https:\/\/mcp\.supabase\.com\/mcp\?project_ref=YOUR_PROJECT_REF&/);
    assert.doesNotMatch(text, /headers|authorization|token|bearer|apikey/i);
  }
});

test('읽기 전용 예시만 read_only=true 이다', () => {
  assert.doesNotMatch(read('.agents/mcp_config.example.json'), /read_only/);
  assert.match(read('.agents/mcp_config.readonly.example.json'), /read_only=true/);
});

test('실제 커넥터 설정 파일과 AGENTS.md 는 저장소에 올리지 않는다', () => {
  const ignore = read('.gitignore').split('\n');
  assert.ok(ignore.includes('.agents/mcp_config.json'));
  assert.ok(ignore.includes('AGENTS.md'));
});

test('GEMINI.md 에 꼭 지킬 규칙이 들어 있다', () => {
  const text = read('GEMINI.md');
  for (const rule of ['npm run doctor', 'PUBLISH_MODE=draft', 'git push --force', 'git status', 'SUPABASE_SERVICE_ROLE_KEY', '.env.local']) {
    assert.ok(text.includes(rule), `${rule} 가 없습니다`);
  }
});
