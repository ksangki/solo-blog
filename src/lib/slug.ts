// 주소의 [slug] 조각을 글 찾기에 쓸 수 있는 글자로 되돌립니다.
// 한국어 슬러그는 주소에서 %EC%B2%AB... 처럼 인코딩되어 들어올 수 있습니다.
// 이미 풀린 값이 와도 다시 풀어서 손해 볼 것이 없고, 잘못된 % 표기가 오면 원래 값을 씁니다.
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
