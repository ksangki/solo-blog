// 날짜는 한국 시간으로 계산합니다. 주는 월요일에 시작합니다.
const KST_OFFSET_MS = 9 * 3600 * 1000;

// date가 든 주의 월요일을 'YYYY-MM-DD'로 돌려줍니다.
export function weekStartKST(date = new Date()) {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const daysSinceMonday = (kst.getUTCDay() + 6) % 7; // 일요일 0 → 6, 월요일 1 → 0
  kst.setUTCDate(kst.getUTCDate() - daysSinceMonday);
  return kst.toISOString().slice(0, 10);
}

// 그 주의 시작(월요일 00:00 KST)과 끝(다음 월요일 00:00 KST)을 Date로 돌려줍니다.
export function weekRange(weekStart) {
  const start = new Date(`${weekStart}T00:00:00+09:00`);
  const end = new Date(start.getTime() + 7 * 24 * 3600 * 1000);
  return { start, end };
}
