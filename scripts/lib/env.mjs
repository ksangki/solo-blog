// .env.local 파일이 있으면 환경 변수로 읽어 옵니다(Node 22의 process.loadEnvFile).
// 이미 정해진 환경 변수는 덮어쓰지 않습니다. GitHub Actions에서는 파일 없이 Secrets가 그대로 쓰입니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const envFile = path.join(ROOT, '.env.local');
if (process.env.SKIP_ENV_FILE !== '1' && fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}
