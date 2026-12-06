// 2장: DB 연결과 RLS를 확인합니다.
// 같은 posts 표를 anon 키와 서비스 롤 키로 각각 세어 봅니다. anon 쪽 숫자가 더 작으면 RLS가 일하고 있는 것입니다.
import { getAnonDb, getServiceDb } from './lib/db.mjs';

const service = getServiceDb();
const anon = getAnonDb();
if (!service || !anon) {
  console.error('NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY 를 .env.local 에 넣어 주세요.');
  process.exit(1);
}

const all = await service.from('posts').select('slug, status');
const visible = await anon.from('posts').select('slug, status');
if (all.error) throw new Error(`서비스 롤로 읽기 실패: ${all.error.message}`);
if (visible.error) throw new Error(`anon으로 읽기 실패: ${visible.error.message}`);

console.log(`서비스 롤: ${all.data.length}편 (초안 포함)`);
console.log(`anon     : ${visible.data.length}편 (화면에 보이는 글)`);
const leaked = visible.data.filter((row) => row.status !== 'published');
if (leaked.length > 0) {
  console.error(`anon에게 초안이 보입니다: ${leaked.map((row) => row.slug).join(', ')}`);
  process.exit(1);
}
console.log('RLS 확인: anon에게는 published 글만 보입니다.');
