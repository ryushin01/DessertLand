# 배포

## 환경

| 환경 | 주소                                      | 비고                                                       |
| ---- | ----------------------------------------- | ---------------------------------------------------------- |
| 운영 | https://dessert-land-ryushin01.vercel.app | Vercel, 어드민 `/admin`, Storybook `/storybook/index.html` |
| 로컬 | http://localhost:3000                     | `pnpm dev`                                                 |

`vercel.json`의 `git.deploymentEnabled`로 `main`만 배포하고 PR 미리보기는 끕니다. `main`에 병합하면 Vercel이 운영에 자동 배포합니다.

## 환경 변수(이름만)

- 서버 전용: `STRIPE_SECRET_KEY`(테스트 키만), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ADMIN_PASSWORD`(데모가 꺼진 빌드의 어드민, 12자 이상)
- 공개: `NEXT_PUBLIC_DEMO`(비우거나 1이면 공개 데모, 0이면 끔. 빌드 때 값이 박힘), `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SITE_URL`(도메인 연결 시 사이트맵·대표 주소·공유 이미지에 씀)
- 값이 없어도 앱은 대체 동작으로 뜹니다(`docs/ARCHITECTURE.md`).

## 배포 전 점검

`pnpm check`(typecheck, lint, lint:fsd, lint:css, test:coverage, build, size, e2e, lhci). 번들 예산은 쇼핑몰 JS 367·CSS 21, 어드민 JS 210·CSS 54 kB(gzip)입니다.

## 배포 절차

1. PR을 병합하면 Vercel이 `main`을 배포합니다.
2. 병합 커밋의 배포가 READY인지, 운영 주소와 `/admin`, `/storybook/index.html`이 200인지 확인합니다.
3. 태그·GitHub 릴리스(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 절)를 만듭니다.

Vercel Hobby는 계정 전체 하루 100회 배포 한도가 있습니다. 걸리면 병합·릴리스까지만 하고 다음 날 반영합니다.

## 되돌리기

Vercel 대시보드에서 이전 배포를 운영으로 승격(Promote)하거나, 문제를 되돌리는 PR을 병합합니다. 서버에 저장하는 데이터가 없어 데이터 복구는 필요 없습니다.
