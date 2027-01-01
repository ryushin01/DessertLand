import type { StorybookConfig } from "@storybook/nextjs-vite";

/** 앱과 함께 배포하는 빌드(pnpm build-storybook, pnpm build)인지. 환경 변수 대신 스크립트 이름으로 판단해 Windows에서도 동작합니다. */
const inApp = process.env.npm_lifecycle_event === "build-storybook";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y", "msw-storybook-addon"],
  framework: "@storybook/nextjs-vite",
  // 앱과 함께 배포할 때(pnpm build-storybook)는 public을 복사하지 않습니다. 같은 주소의 /images를 그대로 씁니다.
  // ./public에는 MSW 워커(mockServiceWorker.js)만 있습니다(npx msw init으로 갱신).
  // 함수로 둔 이유: Storybook 11은 Vite의 public 폴더를 이 목록에 스스로 더하는데, 앱 배포용 빌드에서는 출력이 public/storybook이라
  // 자기 안으로 복사하게 되어 실패합니다. 받은 목록을 쓰지 않고 필요한 폴더만 돌려줍니다.
  staticDirs: () => (inApp ? ["./public"] : ["../public", "./public"]),
};

export default config;
