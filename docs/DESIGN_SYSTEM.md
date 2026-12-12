# 디자인 시스템

- 쇼핑몰은 Panda CSS(`panda.config.ts`, 생성물 `styled-system/`은 git에 올리지 않고 `prepare`가 만듦), 어드민은 CSS Modules(`src/shared/ui/admin-kit`, `src/_app/styles/admin.css`)입니다. 어드민 스타일은 쇼핑몰 CSS 예산에 섞이지 않습니다.
- 공용 UI는 `src/shared/ui`(`button`, `quantity-stepper`, `reveal-text`, `page-shell`, `logo`, `icon` 등)에 있고, 각 컴포넌트는 Storybook(`pnpm storybook`, 배포본 `/storybook/index.html`)에서 axe로 접근성을 검사합니다.
- 접근성 기준은 WCAG 2.2·KWCAG 2.2입니다. 텍스트 대비 4.5:1, 조작 크기 24px 이상, `prefers-reduced-motion`이면 모션을 끕니다.
- 번들 예산(gzip): 쇼핑몰 JS 367·CSS 21 kB, 어드민 JS 210·CSS 54 kB(`.size-limit.js`).
- 모션 규칙과 첫 화면 사진은 `docs/DEVELOPMENT.md`의 "모션 규칙"·"첫 화면 사진"을 따릅니다.
