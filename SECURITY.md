# 보안 정책

## 취약점 제보

- GitHub의 **Security → Report a vulnerability**(비공개 보안 권고)로 알려 주세요. 공개 이슈에는 올리지 마세요.
- 재현 방법과 영향 범위를 적어 주시면 확인한 뒤 수정 버전을 릴리스하고 `CHANGELOG.md`에 남깁니다.

## 지원 버전

가장 최근에 릴리스한 버전(`package.json`의 `version`)만 고칩니다.

## 비밀값 관리

- `.env.local`은 커밋하지 않습니다. 이름만 `.env.example`에 둡니다.
- 서버 전용: `STRIPE_SECRET_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ADMIN_PASSWORD`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. 공개 값: `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_DEMO`, `NEXT_PUBLIC_SITE_URL`.
- 운영 값은 배포 환경의 비밀값(Cloudflare `wrangler secret`, Vercel 환경 변수)에만 둡니다.
- Stripe는 **테스트 키만** 받습니다. `stripe.server.ts`가 운영 키(`sk_live_` 등)를 거부하므로 실제 청구가 일어나지 않습니다.

## 인증과 서버 검증

- 어드민(`/admin`)은 `proxy.ts`가 세션 쿠키(`dl_admin`, HttpOnly)로 막고, 어드민 API도 요청마다 다시 확인합니다. 실제 인증은 `ADMIN_PASSWORD`로 서명한 만료 시각(8시간)이며, 비밀번호가 없으면 잠깁니다. 공개 데모의 "관리자로 둘러보기"는 데모 빌드(`NEXT_PUBLIC_DEMO`)에서만 인정합니다.
- 결제 금액은 서버가 카탈로그로 다시 계산해 예상 금액과 다르면 결제를 시작하지 않습니다. 한 주문은 99종까지입니다.
- 주문 조회는 추측할 수 없는 Stripe 세션 ID(`isSessionId`로 모양 확인)를 가진 브라우저만 할 수 있고, `app: "dessert-land"` 메타데이터가 있는 세션만 받습니다.
- AI 추천 입력은 200자로 제한하고 지시가 아닌 데이터로 다루며, 응답은 서버에서 카탈로그와 다시 대조합니다. 사람당 분당 8회, 하루 300회로 제한합니다.
- 횟수 제한(추천 하루 상한, 어드민 로그인 1분 10번, 결제)은 Redis 비밀값이 있으면 모든 서버 인스턴스가 함께 세고, 없거나 Redis가 1초 안에 답하지 않으면 인스턴스마다 메모리로 셉니다. 메모리 제한은 Redis가 있어도 늘 먼저 적용됩니다. 사용자 주소(IP)는 해시로 바꿔 보냅니다.
- 이름·이메일·주소 같은 개인정보는 이 사이트가 저장하지 않습니다.

## 응답 헤더와 서드파티

- `next.config.ts`가 CSP(`object-src 'none'`, `frame-ancestors 'none'` 등), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`를 붙입니다(Storybook만 `X-Frame-Options: SAMEORIGIN`).
- 외부 글꼴 서버는 쓰지 않고 모든 글꼴을 같은 출처에서 냅니다.
- 의존성은 Dependabot(npm 주 1회, Actions 월 1회)이 PR로 올리고, 검사를 통과한 것만 ryushin01 커밋으로 병합합니다.
