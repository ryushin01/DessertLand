# 디자인 시스템

- 쇼핑몰은 Panda CSS(`panda.config.ts`, 생성물 `styled-system/`은 git에 올리지 않고 `prepare`가 만듦), 어드민은 CSS Modules(`src/shared/ui/admin-kit`, `src/_app/styles/admin.css`)입니다. 어드민 스타일은 쇼핑몰 CSS 예산에 섞이지 않습니다.
- 공용 UI는 `src/shared/ui`(`button`, `quantity-stepper`, `reveal-text`, `page-shell`, `logo`, `icon` 등)에 있고, 각 컴포넌트는 Storybook(`pnpm storybook`, 배포본 `/storybook/index.html`)에서 axe로 접근성을 검사합니다.
- 접근성 기준은 WCAG 2.2·KWCAG 2.2입니다. 텍스트 대비 4.5:1, 조작 크기 24px 이상, `prefers-reduced-motion`이면 모션을 끕니다.
- 번들 예산(gzip): 쇼핑몰 JS 367·CSS 21 kB, 어드민 JS 210·CSS 54 kB(`.size-limit.js`).
- 모션 규칙과 첫 화면 사진은 `docs/DEVELOPMENT.md`의 "모션 규칙"·"첫 화면 사진"을 따릅니다.

## 색 토큰(쇼핑몰)

`panda.config.ts`의 `theme.extend.tokens.colors`에 있습니다. 밤하늘 남색 바탕에 흰 선과 붉은 신호색을 씁니다.

| 토큰         | 값        | 쓰임                   |
| ------------ | --------- | ---------------------- |
| `cocoa.950`  | `#00020e` | 화면 바탕              |
| `cocoa.900`  | `#060a1c` | 한 단계 밝은 면        |
| `cocoa.800`  | `#10162e` | 두 단계 밝은 면        |
| `cocoa.700`  | `#1f2846` | 세 단계 밝은 면        |
| `cream`      | `#ffffff` | 글자, 선               |
| `muted`      | `#a9afc2` | 보조 글자              |
| `strawberry` | `#ff3e50` | 붉은 강조 글자, 선택   |
| `signal`     | `#e41313` | 붉은 신호색            |
| `caramel`    | `#a1f3fb` | 초점 외곽선, 보조 강조 |
| `pistachio`  | `#b9e6a1` | 연두 보조색            |

## 글꼴과 움직임 토큰

- `fonts.display`(제목)·`fonts.body`(본문): 영문은 Gilda Display, 한국어·중국어·일본어는 언어마다의 글꼴 변수(`--font-cjk-serif`, `--font-cjk-sans`)와 운영체제 글꼴입니다. 제목은 굵기 300, 자간 0.08em입니다.
- `easings.silk`: `cubic-bezier(0.16, 1, 0.3, 1)`
- 초점: `:focus-visible`에 `caramel` 3px 외곽선, 간격 3px
