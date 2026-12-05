# API

별도 API 서버는 없고, Route Handler(`src/app/api`)가 전부입니다. 개발·테스트에서는 MSW(`src/_app/mocks`)가 같은 경로를 목업합니다.

| 경로                       | 메서드          | 내용                                                                                                  |
| -------------------------- | --------------- | ----------------------------------------------------------------------------------------------------- |
| `/api/checkout-session`    | POST            | 서버 가격으로 Stripe Checkout 세션을 만듭니다. 예상 금액이 다르면 거절합니다.                         |
| `/api/payments`            | POST            | 내장 테스트 결제(Stripe 키가 없거나 세션 만들기가 실패할 때).                                         |
| `/api/orders`              | POST            | 브라우저가 가진 Stripe 세션 ID들의 주문 번호·금액·상태를 조회합니다.                                  |
| `/api/recommend`           | POST            | Claude API를 스트리밍으로 불러 한 줄씩 JSON으로 추천을 보냅니다. 키가 없거나 실패하면 규칙 기반 추천. |
| `/api/monitoring`          | POST            | 브라우저 Sentry 터널.                                                                                 |
| `/api/admin/session`       | GET·POST·DELETE | 어드민 세션 확인·로그인·로그아웃(쿠키 `dl_admin`).                                                    |
| `/api/admin/orders`        | GET             | 어드민 주문 목록(데모는 시드 주문 72건).                                                              |
| `/api/admin/refunds`       | POST            | 환불(데모는 내장 테스트 결제 환불, 그 밖은 Stripe 테스트 모드 환불 API).                              |
| `/api/admin/product-texts` | GET             | 상품 편집용 언어별 원문.                                                                              |

어드민 API는 요청마다 세션을 다시 확인합니다. 응답·요청 모양은 각 슬라이스의 검사 함수(`isSessionId`, `parseRecommendEvent` 등)와 `docs/development.md`의 해당 절을 따릅니다.
