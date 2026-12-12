# 아키텍처

## 구성

- Next.js 16(App Router), React 19.3, TypeScript 5.9. 쇼핑몰은 Panda CSS, 어드민은 CSS Modules입니다.
- 화면 축: 쇼핑몰(`src/app/[locale]/`, 10개 언어, next-intl)과 어드민(`/admin`, 한국어, 따로 된 루트 레이아웃).
- 별도 백엔드와 DB가 없습니다. 상품은 정적 카탈로그(`entities/product/model/catalog.ts`와 메시지 파일)이고, 주문 내역·장바구니·어드민 수정값은 브라우저 저장소에 남습니다.
- 서버 코드는 Route Handler(`src/app/api`)가 Stripe Checkout과 Claude API를 부릅니다. 개발·테스트의 API 목업은 MSW(`src/_app/mocks`) 한곳에 둡니다.
- 상태는 jotai, HTTP는 Wretch(`shared/api`), 모션은 GSAP·Lenis·OGL(GSAP은 `@/shared/lib/gsap`에서만 가져옴)입니다.
- React 19.3 API: 상품 목록 필터 전환은 `<ViewTransition>`(움직임 줄이기에서는 끔), 이펙트 안의 이벤트 함수는 `useEffectEvent`, 브라우저 값 구독은 `useSyncExternalStore`를 씁니다. 브라우저 저장소 읽기·쓰기는 `shared/lib/storage`에서만 합니다.

## 폴더 구조(Feature-Sliced Design)

`_app → _pages → widgets → features → entities → shared` 순서로 위 층은 아래 층만 가져옵니다. 같은 층끼리는 가져오지 않고(필요하면 `entities/<대상>/@x/<소비자>.ts`), 슬라이스는 `index.ts`(서버 전용은 `index.server.ts`)로만 가져옵니다. Steiger(`pnpm lint:fsd`)가 검사합니다. `src/app/` 라우트 파일은 `_pages`·`_app`을 다시 내보내기만 하고, `src/proxy.ts`는 언어 라우팅입니다.

## 외부 서비스가 없을 때

`.env` 없이 인터넷이 끊겨도 모든 화면이 떠야 합니다. Stripe 키가 없거나 세션 만들기가 실패하면 내장 테스트 결제창(`POST /api/payments`)으로, Claude 키가 없거나 실패·30초 초과면 규칙 기반 기본 추천으로 대신합니다. 자세한 표는 `docs/DEVELOPMENT.md`의 "오프라인·외부 서비스 대체"입니다.

## 주요 설계 결정

`docs/adr/`를 봅니다.
