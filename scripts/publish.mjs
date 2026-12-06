// 4장: 초안(draft)을 공개합니다. PUBLISH_MODE=draft 로 쓴 글을 사람이 읽어 본 뒤에 씁니다.
//   node scripts/publish.mjs           초안 목록
//   node scripts/publish.mjs <슬러그>  그 글을 공개(status를 published로, 공개 시각은 지금)
// Supabase 화면의 Table Editor에서 posts 의 status 칸을 published 로 바꿔도 같습니다(그때는 published_at도 채웁니다).
import { getServiceDb } from './lib/db.mjs';

const db = getServiceDb();
if (!db) {
  console.error('DB 설정이 없습니다. .env.local 을 채워 주세요.');
  process.exit(1);
}

const slug = process.argv[2];
if (!slug) {
  const { data, error } = await db.from('posts').select('slug, title, created_at').eq('status', 'draft').order('created_at', { ascending: false });
  if (error) throw new Error(`초안 읽기 실패: ${error.message}`);
  console.log(`[공개] 초안 ${data.length}편`);
  for (const post of data) console.log(`  ${post.slug}  ${post.title}`);
  process.exit(0);
}

const { data, error } = await db
  .from('posts')
  .update({ status: 'published', published_at: new Date().toISOString() })
  .eq('slug', slug)
  .eq('status', 'draft')
  .select('slug, title');
if (error) throw new Error(`공개 실패: ${error.message}`);
if (data.length === 0) {
  console.error(`[공개] 초안 중에 ${slug} 가 없습니다. 슬러그를 확인하거나, 이미 공개된 글인지 보세요.`);
  process.exit(1);
}
console.log(`[공개] ${data[0].title} → /blog/${data[0].slug}`);
