/** 도메인을 연결하면 NEXT_PUBLIC_SITE_URL만 바꾸면 됩니다. */
// 환경 변수가 있으면 그 값을, 없으면(??) 기본 운영 주소를 씁니다.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://dessert-land-ryushin01.ryushin01.workers.dev"
)
  // 끝에 붙은 "/"를 하나 지웁니다. 나중에 `${SITE_URL}/ko`처럼 이어 붙일 때 "//"가 생기지 않게 하려는 것입니다.
  .replace(/\/$/, "");

// 화면 제목·공유 카드 등에 쓰는 사이트 이름입니다.
export const SITE_NAME = "Dessert Land";
