import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { expect, test, type APIRequestContext } from "./fixtures";

/**
 * 첫 화면 HTML이 요구하는 JS의 압축 크기(KB) 상한입니다.
 * 넘으면 먼저 `pnpm analyze`로 원인을 확인하고, 올려야 한다면 docs/DEVELOPMENT.md의 기준 수치도 고칩니다.
 * 링크 프리페치로 나중에 받는 코드는 첫 화면을 막지 않으므로 세지 않습니다.
 */
const JS_BUDGET_KB: Record<string, number> = {
  "/ko": 250,
  "/ko/shop": 245,
  "/ko/shop/baklava": 245,
  "/ko/checkout": 200,
};
const CSS_BUDGET_KB = 25;

type Asset = { size: number; body: string };

async function loadAssets(
  request: APIRequestContext,
  html: string,
  pattern: RegExp,
): Promise<Asset[]> {
  const urls = new Set<string>();
  for (const [tag, url] of html.matchAll(pattern)) {
    // nomodule 스크립트는 구형 브라우저용 폴리필이라 지금 브라우저는 받지 않습니다.
    if (url && !/\bnomodule\b/i.test(tag)) urls.add(url.replaceAll("&amp;", "&"));
  }
  return Promise.all(
    Array.from(urls, async (url) => {
      const response = await request.get(url);
      expect(response.ok(), `${url} 응답 ${response.status()}`).toBe(true);
      const body = await response.body();
      return { size: gzipSync(body).length, body: body.toString("utf8") };
    }),
  );
}

async function loadHtml(request: APIRequestContext, path: string): Promise<string> {
  const response = await request.get(path);
  expect(response.ok(), `${path} 응답 ${response.status()}`).toBe(true);
  return response.text();
}

const toKb = (assets: Asset[]) =>
  Math.round(assets.reduce((sum, asset) => sum + asset.size, 0) / 1024);

for (const [path, budget] of Object.entries(JS_BUDGET_KB)) {
  test(`${path} 첫 화면이 전송량 예산을 지킵니다`, async ({ request }) => {
    const html = await loadHtml(request, path);
    const scripts = await loadAssets(request, html, /<script[^>]*\bsrc="([^"]+\.js[^"]*)"[^>]*>/g);
    const styles = await loadAssets(
      request,
      html,
      /<link[^>]*rel="stylesheet"[^>]*href="(\/_next[^"]+)"[^>]*>/g,
    );
    test.info().annotations.push({
      type: "size",
      description: `js ${toKb(scripts)}KB, css ${toKb(styles)}KB`,
    });
    // 찾은 파일이 없으면 0KB로 통과해 버리므로, 측정이 실제로 됐는지 먼저 확인합니다.
    expect(scripts.length).toBeGreaterThan(0);
    expect(styles.length).toBeGreaterThan(0);
    expect(toKb(scripts)).toBeLessThanOrEqual(budget);
    expect(toKb(styles)).toBeLessThanOrEqual(CSS_BUDGET_KB);
  });
}

test("화면에 쓰지 않는 상품 설명은 보내지 않습니다", async ({ request }) => {
  const ko = JSON.parse(readFileSync("src/shared/i18n/messages/ko.json", "utf8")) as {
    products: Record<string, { name: string; description: string }>;
  };
  const tiramisu = ko.products.tiramisu?.description ?? "";
  const baklava = ko.products.baklava?.description ?? "";
  expect(tiramisu.length).toBeGreaterThan(0);
  // 주문·목록 화면에는 상품 설명이 없습니다.
  for (const path of ["/ko/checkout", "/ko/shop"]) {
    expect(await loadHtml(request, path), path).not.toContain(tiramisu);
  }
  // 상품 상세는 그 상품의 설명만 싣습니다.
  const detail = await loadHtml(request, "/ko/shop/tiramisu");
  expect(detail).toContain(tiramisu);
  expect(detail).not.toContain(baklava);
});

test("서버가 번역해 넘긴 상품 설명이 상세 화면에 보입니다", async ({ page }) => {
  const ko = JSON.parse(readFileSync("src/shared/i18n/messages/ko.json", "utf8")) as {
    products: Record<string, { description: string }>;
  };
  await page.goto("/ko/shop/tiramisu");
  // 메타데이터에도 같은 설명이 있으므로, HTML이 아니라 화면의 문단으로 확인합니다.
  await expect(
    page.locator("main p").filter({ hasText: ko.products.tiramisu?.description ?? "-" }),
  ).toBeVisible();
});

test("상품 목록은 분류마다 미리 만든 정적 페이지로 보냅니다", async ({ request }) => {
  for (const path of ["/ko/shop", "/ko/shop/category/cake", "/en/shop/category/drink"]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    // 요청마다 그리는 페이지는 no-store로 옵니다.
    expect(response.headers()["cache-control"] ?? "", path).not.toContain("no-store");
  }
});

test("모션이 없는 페이지의 첫 화면에는 GSAP이 없습니다", async ({ request }) => {
  for (const path of ["/ko/checkout"]) {
    const html = await loadHtml(request, path);
    const scripts = await loadAssets(request, html, /<script[^>]*\bsrc="([^"]+\.js[^"]*)"[^>]*>/g);
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.some(({ body }) => body.includes("GreenSock"))).toBe(false);
  }
});

test("움직임 코드는 필요한 기기에서만 동작합니다", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/ko");
  await page.waitForTimeout(3000);
  await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  if (isMobile) {
    await expect(page.locator("[data-baker] canvas")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
  } else {
    // WebGL을 못 쓰는 환경에서는 컷아웃 이미지가 대신 보이는 것이 정상입니다.
    const hasWebgl = await page.evaluate(
      () => document.createElement("canvas").getContext("webgl") !== null,
    );
    if (hasWebgl) await expect(page.locator("[data-baker] canvas")).toHaveCount(1);
    else await expect(page.locator("[data-baker] img")).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/lenis/);
    await expect(page.locator("html")).toHaveAttribute("data-custom-cursor", "on");
  }
  expect(errors).toEqual([]);
});

test("Sentry DSN 없이 빌드하면 브라우저 코드에 Sentry를 싣지 않습니다", () => {
  // 조건부 건너뜀(환경): DSN을 넣은 빌드는 Sentry를 일부러 실으므로, DSN이 없는 빌드(CI·오프라인)에서만 검사합니다.
  test.skip(Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN), "DSN이 있는 빌드는 Sentry를 싣습니다");
  // 값이 없는 NEXT_PUBLIC_* 는 빌드 때 박히지 않고 실행 때 검사로 남아, 쓰지 않는 Sentry 청크(약 30 kB)가 번들 예산에 들어갔습니다.
  const chunks = readdirSync(".next/static/chunks").filter((name) => name.endsWith(".js"));
  expect(chunks.length).toBeGreaterThan(0);
  const withSentry = chunks.filter((name) =>
    readFileSync(`.next/static/chunks/${name}`, "utf8").includes("Sentry syntheticException"),
  );
  expect(withSentry).toEqual([]);
});
