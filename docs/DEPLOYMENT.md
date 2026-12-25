# 배포

## 환경

| 환경 | 주소                                                 | 비고                                                                         |
| ---- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| 운영 | https://dessert-land-ryushin01.ryushin01.workers.dev | Cloudflare Workers(무료), 어드민 `/admin`, Storybook `/storybook/index.html` |
| 로컬 | http://localhost:3000                                | `pnpm dev`                                                                   |

2026-12-06 Vercel 팀(Hobby)이 무료 사용량 초과로 일시 중지되어(2027-01-05까지) Cloudflare Workers로 옮겼습니다(v1.3.6). `@opennextjs/cloudflare`가 Next.js 앱을 Worker 하나(정적 자산 + 서버 코드)로 묶습니다. 설정은 `wrangler.jsonc`(Worker 이름·자산·`nodejs_compat`), `open-next.config.ts`(미리 만든 페이지를 정적 자산 캐시로 읽음, R2·KV 없음), `public/_headers`(정적 파일 응답 헤더)입니다. 보안 헤더(CSP 등)는 `next.config.ts`가 Worker 응답에 붙입니다.

Workers 무료 한도: 요청 하루 10만, 요청당 CPU 10ms, 메모리 128MB, 정적 자산 파일 2만 개. 넘으면 오류(1102 등)로 실패할 뿐 자동 과금은 없습니다. v1.3.6 배포본은 주요 화면과 API(추천·결제·어드민 세션)가 반복 요청에서도 200이었습니다.

## 환경 변수(이름만)

- 서버 전용: `STRIPE_SECRET_KEY`(테스트 키만), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ADMIN_PASSWORD`(데모가 꺼진 빌드의 어드민, 12자 이상)
- 공개: `NEXT_PUBLIC_DEMO`(비우거나 1이면 공개 데모, 0이면 끔. 빌드 때 값이 박힘), `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SITE_URL`(도메인 연결 시 사이트맵·대표 주소·공유 이미지에 씀)
- 값이 없어도 앱은 대체 동작으로 뜹니다(`docs/ARCHITECTURE.md`).

## 배포 전 점검

`pnpm check`(typecheck, lint, lint:fsd, lint:css, test:coverage, build, size, e2e, lhci). 번들 예산은 쇼핑몰 JS 367·CSS 21, 어드민 JS 210·CSS 54 kB(gzip)입니다.

## 배포 절차

1. PR을 병합합니다.
2. `main` 푸시로 `.github/workflows/deploy.yml`이 `pnpm cf:deploy`(= `opennextjs-cloudflare build` → `deploy`)를 돌립니다(`gh run list -w deploy.yml`로 확인). 저장소 시크릿 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한)·`CLOUDFLARE_ACCOUNT_ID`를 쓰고, 없으면 건너뛰고 실행 요약·경고에 "배포하지 않음"을 남깁니다. 손으로 올릴 때는 Deploy를 `main`에서 수동 실행하거나(다른 브랜치를 고르면 잡을 건너뜀) 이 Mac에서 `pnpm cf:deploy`(`wrangler login` 필요)를 돌립니다. 시크릿은 쓰지 않습니다(없으면 내장 테스트 결제·기본 추천으로 동작).
3. 운영 주소와 `/admin`, `/storybook/index.html`이 200이고 보안 헤더가 붙는지 확인합니다.
4. 태그·GitHub 릴리스(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

CI(`ci.yml`)는 검사, Deploy(`deploy.yml`)는 `main` 배포를 맡습니다.

## 되돌리기

- Workers에서 문제가 생기면 `npx wrangler rollback`으로 이전 버전으로 되돌리거나, 문제를 되돌리는 PR을 병합한 뒤 다시 배포합니다. 서버에 저장하는 데이터가 없어 데이터 복구는 필요 없습니다.
- **Vercel로 되돌리기(2027-01-05 이후, 팀 중지가 풀린 뒤):** 마지막 Vercel 판은 태그 `v1.3.5`입니다. 서버 코드는 그대로 남아 있어 코드 변경 없이 같은 앱이 Vercel에서도 돕니다.
  1. `vercel.json`을 되살립니다: `{"$schema": "https://openapi.vercel.sh/vercel.json", "git": {"deploymentEnabled": {"**": false, "main": true}}}`
  2. `@vercel/speed-insights`를 다시 쓰려면 `pnpm add @vercel/speed-insights`, `LocaleLayout`에 `<SpeedInsights />`를 되돌리고 CSP에 `https://vercel.live`를 다시 엽니다(`git show v1.3.5:next.config.ts`).
  3. Vercel 프로젝트 `dessert-land`(팀 `ryushin0s-projects`)의 Git 연결과 환경 변수(`NEXT_PUBLIC_DEMO` 등)를 확인하고 `main`을 배포합니다.
  4. `NEXT_PUBLIC_SITE_URL`을 지우거나 `src/shared/config/site.ts`의 기본 주소를 `https://dessert-land-ryushin01.vercel.app`로 되돌립니다. Cloudflare Worker는 `npx wrangler delete --name dessert-land-ryushin01`로 지웁니다.
