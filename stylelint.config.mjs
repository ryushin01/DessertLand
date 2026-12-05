/** @type {import("stylelint").Config} */
const config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // CSS 모듈 클래스는 camelCase(styles.topBar)로 씁니다.
    "selector-class-pattern": null,
    // 애니메이션 이름도 camelCase를 씁니다.
    "keyframes-name-pattern": null,
    // CSS 모듈의 :global()을 허용합니다.
    "selector-pseudo-class-no-unknown": [true, { ignorePseudoClasses: ["global", "local"] }],
  },
  ignoreFiles: [
    "**/node_modules/**",
    ".next/**",
    ".open-next/**",
    ".wrangler/**",
    "styled-system/**",
    "public/**",
    "storybook-static/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    ".lighthouseci/**",
    // pnpm fonts가 만드는 글꼴 CSS(한 줄에 한 글꼴 정의, --check가 줄 단위로 읽음)
    "src/_app/styles/fonts/**",
    // 아이콘 글꼴 부분 집합(내려받은 파일)
    "src/shared/ui/icon/uicons-subset.css",
  ],
};

export default config;
