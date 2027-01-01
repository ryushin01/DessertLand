# 배포

## 환경

| 환경 | 주소                                                 | 비고                                                                         |
| ---- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| 운영 | https://dessert-land-ryushin01.ryushin01.workers.dev | Cloudflare Workers(무료), 어드민 `/admin`, Storybook `/storybook/index.html` |
| 로컬 | http://localhost:3000                                | `pnpm dev`                                                                   |

2026-12-06 Vercel 팀(Hobby)이 무료 사용량 초과로 일시 중지되어(2027-01-05까지) Cloudflare Workers로 옮겼습니다(v1.3.6). `@opennextjs/cloudflare`가 Next.js 앱을 Worker 하나(정적 자산 + 서버 코드)로 묶습니다. 설정은 `wrangler.jsonc`(Worker 이름·자산·`nodejs_compat`), `open-next.config.ts`(미리 만든 페이지를 정적 자산 캐시로 읽음, R2·KV 없음), `public/_headers`(정적 파일 응답 헤더)입니다. 보안 헤더(CSP 등)는 `next.config.ts`가 Worker 응답에 붙입니다.

Workers 무료 한도: 요청 하루 10만, 요청당 CPU 10ms, 메모리 128MB, 정적 자산 파일 2만 개. 넘으면 오류(1102 등)로 실패할 뿐 자동 과금은 없습니다. v1.3.6 배포본은 주요 화면과 API(추천·결제·어드민 세션)가 반복 요청에서도 200이었습니다.

## 환경 변수(이름만)

- 서버 전용: `STRIPE_SECRET_KEY`(테스트 키만), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ADMIN_PASSWORD`(데모가 꺼진 빌드의 어드민, 12자 이상), `UPSTASH_REDIS_REST_URL`·`UPSTASH_REDIS_REST_TOKEN`(횟수 제한을 함께 세는 Redis. Worker 비밀값으로만 넣음: `pnpm exec wrangler secret put UPSTASH_REDIS_REST_URL`, 이어서 `UPSTASH_REDIS_REST_TOKEN`. 지우면 메모리 방식으로 돌아감)
- 공개: `NEXT_PUBLIC_DEMO`(비우거나 1이면 공개 데모, 0이면 끔. 빌드 때 값이 박힘), `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SITE_URL`(도메인 연결 시 사이트맵·대표 주소·공유 이미지에 씀)
- 값이 없어도 앱은 대체 동작으로 뜹니다(`docs/ARCHITECTURE.md`).

## 배포 전 점검

`pnpm check`(typecheck, lint, lint:fsd, lint:css, test:coverage, build, size, e2e, lhci). 번들 예산은 쇼핑몰 JS 367·CSS 21, 어드민 JS 210·CSS 54 kB(gzip)입니다.

## 배포 절차

1. PR을 병합합니다.
2. `main` 푸시로 `.github/workflows/deploy.yml`이 `pnpm cf:deploy`(= `opennextjs-cloudflare build` → `deploy`)를 돌립니다(`gh run list -w deploy.yml`로 확인). 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 무엇이 없는지 알리고 실패합니다. GitHub `production` 환경은 `main`에서만 쓸 수 있습니다. 손으로 올릴 때는 Deploy를 `main`에서 수동 실행하거나(다른 브랜치를 고르면 잡을 건너뜀) 이 Mac에서 `pnpm cf:deploy`(`wrangler login` 필요)를 돌립니다. 시크릿은 쓰지 않습니다(없으면 내장 테스트 결제·기본 추천으로 동작).
3. 운영 주소와 `/admin`, `/storybook/index.html`이 200이고 보안 헤더가 붙는지 확인합니다.
4. 태그·GitHub 릴리스(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

CI(`ci.yml`)는 검사, Deploy(`deploy.yml`)는 `main` 배포를 맡습니다.

## 서버·DB 변경 승인과 마이그레이션

### 배포 전 승인

서버·DB(app/api 서버 라우트 `src/app/api`와 그 구현 `src/features/*/api`)를 바꾸는 PR은 배포 전 대표(유신) 승인 대상입니다. `main`에 병합하면 바로 배포되므로 **승인 전에는 병합하지 않습니다.** PR 본문에 바꾸는 주소와 요청·응답, 되돌리는 방법을 적습니다. 다음 일도 승인을 받습니다.

- DB나 KV·R2 같은 서버 저장소를 새로 들이는 일
- 결제·AI 추천처럼 돈이나 바깥 서비스에 닿는 동작, Worker 비밀값을 바꾸는 일

### 마이그레이션

지금은 **서버 DB가 없어** 스키마·마이그레이션을 만들거나 운영에 적용하는 명령이 없습니다(`wrangler.jsonc`에 저장소 연결 없음, `package.json`에 `db:*` 없음). 데이터는 방문자 브라우저의 저장소(`dessert-land.*` 키: 장바구니, 주문 내역, 어드민에서 고친 값 등)에만 있습니다.

- **저장값의 모양을 바꿀 때:** 배포하면 다음에 여는 브라우저부터 새 코드가 옛 값을 읽습니다(자동, 따로 적용하는 명령 없음). 옛 값도 읽히는지 테스트로 확인합니다. 읽을 때는 모양을 검사해 맞지 않는 값을 버립니다(예: `src/entities/order/model/atoms.ts`).
- **되돌릴 때:** 이미 새 모양으로 저장된 브라우저의 값은 돌아가지 않습니다. 필드를 지우거나 뜻을 바꾸지 말고 더하기만 하면 이전 버전으로 돌려도 읽힙니다. 문제가 나면 옛 모양과 새 모양을 모두 읽는 코드로 앞으로 고칩니다.
- **DB를 들이게 되면:** 같은 PR에서 이 절에 만들기·적용 명령, 적용 시점, 백업, 되돌리는 방법을 채웁니다.

## 되돌리기

문제가 생기면 고치기보다 먼저 이전 버전으로 돌립니다. 이 Mac(`wrangler login`됨)의 저장소 루트에서 합니다.

1. `npx wrangler deployments list`로 최근 배포와 버전 ID를 봅니다.
2. `npx wrangler rollback <버전 ID> --message "<까닭>"`으로 돌립니다. 버전 ID를 빼면 바로 앞에 올린 버전입니다. 화면으로는 Cloudflare 대시보드 **Workers & Pages → `dessert-land-ryushin01` → Deployments**에서 돌아갈 버전의 점 세 개 메뉴 → **Rollback**입니다.
3. 운영 주소, `/admin`, `/storybook/index.html`이 200인지 확인합니다.
4. 바로 이어서 문제 커밋을 되돌리는 PR을 병합합니다. `main`에 문제 코드가 남아 있으면 다음 병합 때 다시 배포됩니다.

- 서버에 저장하는 데이터가 없어 데이터 복구는 필요 없습니다. 최근 버전 100개까지만 돌아갈 수 있습니다(Cloudflare 문서, 2026-12-25 확인).
- **Vercel로 되돌리기(2027-01-05 이후, 팀 중지가 풀린 뒤):** 마지막 Vercel 판은 태그 `v1.3.5`입니다. 서버 코드는 그대로 남아 있어 코드 변경 없이 같은 앱이 Vercel에서도 돕니다.
  1. `vercel.json`을 되살립니다: `{"$schema": "https://openapi.vercel.sh/vercel.json", "git": {"deploymentEnabled": {"**": false, "main": true}}}`
  2. `@vercel/speed-insights`를 다시 쓰려면 `pnpm add @vercel/speed-insights`, `LocaleLayout`에 `<SpeedInsights />`를 되돌리고 CSP에 `https://vercel.live`를 다시 엽니다(`git show v1.3.5:next.config.ts`).
  3. Vercel 프로젝트 `dessert-land`(팀 `ryushin0s-projects`)의 Git 연결과 환경 변수(`NEXT_PUBLIC_DEMO` 등)를 확인하고 `main`을 배포합니다.
  4. `NEXT_PUBLIC_SITE_URL`을 지우거나 `src/shared/config/site.ts`의 기본 주소를 `https://dessert-land-ryushin01.vercel.app`로 되돌립니다. Cloudflare Worker는 `npx wrangler delete --name dessert-land-ryushin01`로 지웁니다.
