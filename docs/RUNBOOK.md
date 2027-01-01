# 운영 매뉴얼

## 확인할 곳

- 운영 화면 `https://dessert-land-ryushin01.ryushin01.workers.dev`, `/admin`, `/storybook/index.html`
- GitHub Actions의 CI 실행 결과(`gh run list`), Cloudflare Workers 배포 상태와 로그(`npx wrangler deployments list`, `npx wrangler tail`)
- Sentry(`NEXT_PUBLIC_SENTRY_DSN`을 켰을 때, 브라우저는 `/api/monitoring` 터널로 보냄)

## 시나리오별 조치

### 결제가 안 됨

1. Stripe 세션 만들기가 실패(502·네트워크 오류)하면 앱이 내장 테스트 결제창(`POST /api/payments`)으로 바꾸고 `role="status"`로 알립니다. 화면이 비지는 않아야 합니다.
2. `STRIPE_SECRET_KEY`가 테스트 키(`sk_test_`·`rk_test_`)인지 확인합니다. 운영 키는 코드가 거부합니다.
3. 결제 뒤 장바구니가 비지 않았다면 다음 방문 때 `OrderSync`가 48시간 안의 주문을 조회해 반영합니다.

### AI 추천이 "기본 추천 (AI 미사용)"으로만 나옴

`ANTHROPIC_API_KEY` 누락, API 오류·거절·응답 잘림, 30초 시간 초과, 일일 호출 상한(300회. Redis가 있으면 전체, 없으면 서버 인스턴스마다) 초과 때 규칙 기반으로 대신합니다. 키와 `ANTHROPIC_MODEL`, Claude Console의 사용 한도를 확인합니다.

### 로그에 "공유 요청 제한 실패"가 보임

Redis로 잘 세고 있으면 인스턴스마다 처음 한 번 "공유 요청 제한 사용 중"이 남습니다. "공유 요청 제한 사용 안 함"이면 그 이름의 비밀값이 비어 있으니 다시 넣습니다. 비용 없이 확인하려면 `pnpm exec wrangler tail`을 켜고 `POST /api/payments`에 빈 본문 `{}`을 한 번 보냅니다(400으로 끝나고 결제는 없음).

Redis(Upstash)가 답하지 않아 메모리로 세고 있다는 뜻입니다. 화면은 그대로 동작합니다. Upstash 콘솔에서 이달 명령 수(무료 50만 건)와 토큰을 확인하고, 급하면 두 비밀값을 지워(`pnpm exec wrangler secret delete UPSTASH_REDIS_REST_URL`) 1초 기다림을 없앱니다.

### 어드민에 들어갈 수 없음

데모가 꺼진 빌드(`NEXT_PUBLIC_DEMO=0`)는 `ADMIN_PASSWORD`(12자 이상)가 없으면 잠깁니다. 세션은 8시간 뒤 만료됩니다.

### 이미지가 안 나옴(이미지 최적화 한도)

`next/image` 변형 폭을 늘리면 호스팅 무료 한도(Workers에는 이미지 변환 서비스가 없어 원본 그대로 냅니다)를 넘길 수 있습니다. 같은 파일 이름으로 사진만 바꾸면 캐시(31일) 때문에 이전 사진이 보이므로 파일 이름도 바꿉니다.

## 사후 정리

원인과 조치를 `CHANGELOG.md`의 수정 항목에 남깁니다. 버그는 고치기 전에 실패하는 테스트를 먼저 넣습니다.
