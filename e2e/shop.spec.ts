import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fixtures";

import { LOCALES } from "../src/shared/i18n/routing";

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function scan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.target}`)).toEqual([]);
}

test.describe("언어", () => {
  for (const locale of LOCALES) {
    test(`${locale} 홈은 언어 속성과 소개 문구를 제공합니다`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1, name: "Dessert Land" })).toBeVisible();
      await expect(page.locator("main")).toContainText("10");
      await expectNoHorizontalOverflow(page);
    });
  }

  test.describe("지원하지 않는 언어의 브라우저", () => {
    test.use({ locale: "ar-EG" });

    test("/ 는 기본 언어인 한국어로 이동합니다", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(/\/ko$/);
    });
  });

  test.describe("지원하는 언어의 브라우저", () => {
    test.use({ locale: "ja-JP" });

    test("/ 는 브라우저 언어로 이동합니다", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(/\/ja$/);
    });
  });
});

test.describe("모션 켜짐 접근성", () => {
  test("홈", async ({ page }) => {
    await page.goto("/ko");
    await page.waitForTimeout(3200);
    await scan(page);
  });

  test("상품 목록", async ({ page }) => {
    await page.goto("/ko/shop");
    await page.waitForTimeout(1500);
    await scan(page);
    await expectNoHorizontalOverflow(page);
  });

  test("상품 상세", async ({ page }) => {
    await page.goto("/ja/shop/baklava");
    await page.waitForTimeout(2000);
    await scan(page);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("움직임 줄이기", () => {
  test.use({ reducedMotion: "reduce" });

  test("홈 전체를 스크롤해도 넘치지 않고 접근성 위반이 없습니다", async ({ page }) => {
    await page.goto("/en");
    await page.waitForTimeout(500);
    await scan(page);
    await expectNoHorizontalOverflow(page);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  });
});

test.describe("넓은 화면 SWEET 줌", () => {
  // 화면을 찍은 PNG를 페이지 안 캔버스로 읽으려고 data: 주소 fetch를 CSP에서 풉니다(테스트 전용).
  test.use({ viewport: { width: 1440, height: 900 }, bypassCSP: true });

  test("줌이 시작될 때 사진이 SWEET 글자 면적을 충분히 채우고, 다섯 글자는 서로 닿지 않습니다", async ({
    page,
  }) => {
    // 사진을 흰 단색으로 돌려줘, 화면에 밝게 남는 곳이 곧 글자 마스크가 사진을 보여 주는 곳이 되게 합니다.
    await page.route("**/*black-forest-cake*", (route) =>
      route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#fff"/></svg>',
      }),
    );
    // 첫 방문 숫자 로더(막)가 화면을 덮은 채 찍히지 않게, 이미 본 것으로 표시해 건너뜁니다.
    await page.addInitScript(() => sessionStorage.setItem("dessert-land.intro-seen", "1"));
    await page.goto("/ko");
    await page.evaluate(() => document.fonts.ready);
    // 구역 맨 위(진행도 0)로 옮겨 마스크가 원래 크기일 때를 잽니다.
    await page.evaluate(() => {
      const section = document.getElementById("zoom");
      if (section) window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY);
    });
    // 지연 로딩 사진이 다 그려진 뒤에 찍습니다.
    await expect
      .poll(() =>
        page
          .locator("#zoom img")
          .evaluate(
            (image) =>
              image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
          ),
      )
      .toBe(true);
    // 장식용 마스크(aria-hidden)라 역할이 없어 data 속성으로 찾습니다. 스크롤 연출이 원래 크기로 돌아올 때까지 기다립니다.
    const mask = page.locator("#zoom [data-mask]");
    // 부드러운 스크롤이 구역 맨 위에 닿은 뒤에 잽니다.
    await expect
      .poll(() =>
        page.locator("#zoom").evaluate((element) => Math.abs(element.getBoundingClientRect().top)),
      )
      .toBeLessThan(1);
    await expect
      .poll(() => mask.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a))
      .toBeCloseTo(1, 2);
    const box = await mask.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
    });
    const png = (await page.screenshot({ clip: box })).toString("base64");
    const { coverage, letters } = await page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${data}`)).blob(),
      );
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (!context) return { coverage: 0, letters: 0 };
      context.drawImage(bitmap, 0, 0);
      const {
        data: pixels,
        width,
        height,
      } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const columns = new Array<boolean>(width).fill(false);
      let bright = 0;
      let top = height;
      let bottom = 0;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if ((pixels[(y * width + x) * 4] ?? 0) <= 128) continue;
          bright += 1;
          columns[x] = true;
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
      // 밝은 열이 끊기지 않고 이어진 덩어리 수 = 서로 떨어져 보이는 글자 수.
      const runs = columns.filter((on, x) => on && !columns[x - 1]).length;
      // 글자 높이(잉크가 있는 줄) 안에서 사진이 보이는 비율입니다.
      return { coverage: bright / (width * Math.max(1, bottom - top + 1)), letters: runs };
    }, png);
    // 획이 가는 세리프 그대로면 사진이 20%만 보여 글자 사이 빈 곳이 더 크게 읽힙니다.
    expect(coverage).toBeGreaterThanOrEqual(0.33);
    expect(letters).toBe(5);
  });
});

test("사용자가 움직임을 멈출 수 있습니다", async ({ page }) => {
  await page.goto("/ko");
  await page.getByRole("button", { name: "움직임 멈추기" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await page.reload();
  await expect(page.getByRole("button", { name: "움직임 재생" })).toBeVisible();
});

test("분류 장면 10개 모두, 장면이 다 펼쳐지면 그 장면의 버튼을 눌러 분류로 갑니다", async ({
  page,
}) => {
  await page.goto("/ko");
  const links = page.getByRole("region", { name: "디저트 카테고리" }).getByRole("link");
  await expect(links).toHaveCount(10);
  // 장면의 바깥 상자 위가 화면 높이만큼 올라간 곳에서 그 장면이 원형으로 다 펼쳐지고, 다음 장면은 아직 보이지 않습니다.
  const reveal = (index: number) =>
    links.nth(index).evaluate((element) => {
      const chapter = element.closest("[data-stage]")?.parentElement;
      if (!chapter) throw new Error("분류 장면을 찾지 못했습니다");
      const top = chapter.getBoundingClientRect().top + window.scrollY + window.innerHeight;
      window.scrollTo({ top, behavior: "instant" });
    });
  for (let index = 0; index < 10; index += 1) {
    await reveal(index);
    // 보이는 버튼 자리의 클릭은 그 버튼이 받아야 합니다. 겹쳐 있는 다음 장면의 빈 상자가 가로채면 실패합니다.
    await expect
      .poll(
        () =>
          links.nth(index).evaluate((element) => {
            const box = element.getBoundingClientRect();
            const hit = document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height / 2,
            );
            return hit !== null && element.contains(hit);
          }),
        { message: `${index + 1}번째 장면의 버튼이 클릭을 받지 못합니다`, timeout: 10_000 },
      )
      .toBe(true);
  }
  await reveal(0);
  await links.first().click();
  await expect(page).toHaveURL(/\/ko\/shop\/category\/cake$/);
});

test("언어를 바꿔도 같은 상품에 머무릅니다", async ({ page }) => {
  await page.goto("/ko/shop/tiramisu");
  await page.getByText("KO", { exact: true }).click();
  await page.getByRole("banner").getByRole("link", { name: "Italia, Italiano" }).click();
  await expect(page).toHaveURL(/\/it\/shop\/tiramisu$/);
  await expect(page.getByRole("heading", { level: 1, name: "Tiramisù" })).toBeVisible();
});

test("언어를 바꿔도 필터와 바로 구매 주문을 유지합니다", async ({ page }) => {
  await page.goto("/ko/shop/category/baked");
  await page.getByText("KO", { exact: true }).click();
  await page.getByRole("banner").getByRole("link", { name: "Deutschland, Deutsch" }).click();
  await expect(page).toHaveURL(/\/de\/shop\/category\/baked$/);

  await page.goto("/ko/checkout?buy=baklava&qty=2&canceled=1");
  await page.getByText("KO", { exact: true }).click();
  await page.getByRole("banner").getByRole("link", { name: "United States, English" }).click();
  await expect(page).toHaveURL(/\/en\/checkout\?buy=baklava&qty=2$/);
  await expect(page.getByRole("region", { name: "Order summary" })).toContainText("Baklava × 2");
});

test("언어 메뉴는 초점이 나가면 닫히고 다시 열면 현재 주소를 씁니다", async ({
  page,
  isMobile,
}) => {
  // 조건부 건너뜀(모바일): 터치 기기에는 Tab 초점 이동이 없어 데스크톱 프로젝트에서만 검사합니다.
  test.skip(isMobile, "키보드 초점 이동은 데스크톱에서 확인합니다");
  await page.goto("/ko/shop");
  const summary = page.getByText("KO", { exact: true });
  await summary.click();
  const english = page.getByRole("banner").getByRole("link", { name: "United States, English" });
  await expect(english).toBeVisible();
  await english.focus();
  const baked = page
    .getByRole("navigation", { name: "카테고리 선택" })
    .getByRole("link", { name: "쿠키·구움과자" });
  await baked.focus();
  await expect(english).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/shop\/category\/baked$/);
  await summary.click();
  await expect(english).toHaveAttribute("href", /\/en\/shop\/category\/baked$/);
});

test.describe("좁은 화면 메뉴", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("메뉴로 디저트에 갈 수 있고 넘치지 않습니다", async ({ page }) => {
    await page.goto("/de/checkout");
    const link = page.getByRole("banner").getByRole("link", { name: "Desserts", exact: true });
    await expect(link).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await link.click();
    await expect(page).toHaveURL(/\/de\/shop$/);
  });
});

test("출처는 바닥글 링크로 README에 가고, 예전 출처 페이지 주소도 그곳으로 넘깁니다", async ({
  page,
  request,
}) => {
  await page.goto("/ko");
  const credits = page.getByRole("contentinfo").getByRole("link", { name: "사진과 아이콘 출처" });
  await expect(credits).toHaveAttribute("href", "https://github.com/ryushin01/DessertLand#출처");
  // Flaticon 무료 라이선스가 정한 바닥글 출처 줄
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "Uicons by Flaticon" }),
  ).toHaveAttribute("href", "https://www.flaticon.com/uicons");
  const old = await request.get("/en/credits", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(decodeURI(old.headers()["location"] ?? "")).toBe(
    "https://github.com/ryushin01/DessertLand#출처",
  );
});

test("검색 엔진과 보안 정보를 제공합니다", async ({ page, request }) => {
  const home = await request.get("/ko");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(home.headers()["x-frame-options"]).toBe("DENY");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/tr/shop/baklava");
  expect(sitemap).not.toContain("checkout");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/");

  await page.goto("/ja/shop/baklava");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/ja\/shop\/baklava$/,
  );
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(11);
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
    "content",
    /og-image\.jpg/,
  );
  expect((await request.get("/og-image.jpg")).status()).toBe(200);
});

test("그 언어에 필요한 글꼴만 같은 출처에서 받습니다", async ({ page, request }) => {
  await page.goto("/de");
  await expect(page.locator('link[href*="/fonts/cjk/"]')).toHaveCount(0);
  // 한국어는 저장소의 HS봄바람체 파일(hs-bombaram.css)을 쓰므로 한중일 글꼴 CSS를 따로 받지 않습니다.
  await page.goto("/ko");
  await expect(page.locator('link[href*="/fonts/cjk/"]')).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("style", /HS Bombaram/);
  // 일본어는 그 언어의 글꼴 CSS만 받습니다. 외부 글꼴 서버는 쓰지 않습니다.
  await page.goto("/ja");
  await expect(page.locator('link[rel="stylesheet"][href*="/fonts/cjk/"]')).toHaveAttribute(
    "href",
    "/fonts/cjk/ja.css",
  );
  await expect(page.locator('link[href*="fonts.googleapis.com"]')).toHaveCount(0);
  const css = await (await request.get("/fonts/cjk/ja.css")).text();
  expect(css).toMatch(/Kaisei Decol|Zen Maru Gothic/);
  expect(css).not.toMatch(/Hada|Noto|Grandiflora/);
});

test("예전 분류 주소는 분류별 페이지로 보냅니다", async ({ page }) => {
  // 0.6.x까지의 ?category= 주소
  await page.goto("/ko/shop?category=cake");
  await expect(page).toHaveURL(/\/ko\/shop\/category\/cake$/);
  await expect(
    page
      .getByRole("navigation", { name: "카테고리 선택" })
      .getByRole("link", { name: "케이크", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  // 0.5.0 이전의 분류
  await page.goto("/ko/shop?category=muffin");
  await expect(page).toHaveURL(/\/ko\/shop\/category\/baked$/);
  await page.goto("/ko/shop?category=classic");
  await expect(page).toHaveURL(/\/ko\/shop$/);
  // 객체 기본 속성 이름은 예전 분류가 아니므로 그대로 전체 목록을 보여 줍니다.
  await page.goto("/ko/shop?category=toString");
  await expect(page).toHaveURL(/\/ko\/shop\?category=toString$/);
  // 없는 분류 페이지는 404입니다.
  const missing = await page.goto("/ko/shop/category/nope");
  expect(missing?.status()).toBe(404);
});

test("필터로 카테고리를 좁힙니다", async ({ page }) => {
  await page.goto("/ko/shop");
  await page
    .getByRole("navigation", { name: "카테고리 선택" })
    .getByRole("link", { name: "쿠키·구움과자" })
    .click();
  await expect(page).toHaveURL(/\/ko\/shop\/category\/baked$/);
  await expect(page.getByRole("status").filter({ hasText: "26개의 디저트" })).toBeVisible();
  // 다시 전체로 돌아가면 목록도 전체로 바뀝니다.
  await page
    .getByRole("navigation", { name: "카테고리 선택" })
    .getByRole("link", { name: "전체" })
    .click();
  await expect(page).toHaveURL(/\/ko\/shop$/);
  await expect(page.getByRole("status").filter({ hasText: "175개의 디저트" })).toBeVisible();
});

test("이름·나라로 찾고, 맛과 빼고 싶은 성분으로 좁히며, 없으면 조건을 지울 수 있습니다", async ({
  page,
}) => {
  await page.goto("/ko/shop");
  const status = page.getByRole("status").filter({ hasText: "개의 디저트" });
  await expect(status).toHaveText("175개의 디저트");

  const search = page.getByRole("searchbox", { name: "이름이나 나라로 찾기" });
  await search.fill("티라미수");
  await expect(status).toHaveText("1개의 디저트");
  await expect(page.getByRole("link", { name: "티라미수", exact: true })).toBeVisible();
  await search.fill("");

  const nuts = page
    .getByRole("group", { name: "빼고 싶은 성분" })
    .getByRole("button", { name: "견과류" });
  await nuts.click();
  await expect(nuts).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "바클라바", exact: true })).toHaveCount(0);
  const coffee = page.getByRole("group", { name: "맛" }).getByRole("button", { name: "커피 풍미" });
  await coffee.click();
  await expect(coffee).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "티라미수", exact: true })).toBeVisible();
  // 눌린 알약은 색이 0.3초 동안 바뀌므로, 바뀐 뒤의 명도 대비를 잽니다.
  await coffee.evaluate((element) =>
    Promise.all(element.getAnimations().map(({ finished }) => finished)),
  );
  await scan(page);

  await search.fill("없는 디저트");
  await expect(status).toHaveText("0개의 디저트");
  await expect(page.getByText("조건에 맞는 디저트가 없습니다.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "조건 지우기" }).click();
  await expect(status).toHaveText("175개의 디저트");
  await expect(search).toHaveValue("");
  await expect(nuts).toHaveAttribute("aria-pressed", "false");
});

test("목록을 가격·이름 순서로 늘어놓고, 기본 순서로 되돌릴 수 있습니다", async ({ page }) => {
  await page.goto("/ko/shop");
  const rows = page.locator("li[data-slug]");
  await expect(rows).toHaveCount(175);
  const slugs = () => rows.evaluateAll((items) => items.map((item) => item.dataset.slug ?? ""));
  // 줄마다 마지막에 적힌 원화 금액(₩12,000)을 숫자로 읽습니다.
  const prices = () =>
    rows.evaluateAll((items) =>
      items.map((item) =>
        Number((item.textContent?.match(/₩\s?([\d,]+)/g) ?? []).at(-1)?.replace(/[^\d]/g, "")),
      ),
    );
  const names = () =>
    rows
      .locator("a[data-active]")
      .evaluateAll((links) => links.map((link) => link.textContent ?? ""));
  const original = await slugs();

  const sort = page.getByRole("combobox", { name: "정렬" });
  await expect(sort).toHaveValue("default");
  // 화살표는 글자 왼쪽 여백(18px)만큼 오른쪽 끝에서 떨어져야 합니다(기본 화살표는 테두리에 붙음).
  await expect(sort).toHaveCSS("appearance", "none");
  await expect(sort).toHaveCSS("background-position", "calc(100% - 18px) 50%");
  await expect(sort).toHaveCSS("padding-right", "44px");
  await sort.selectOption({ label: "가격 낮은순" });
  // 순서가 바뀔 때까지 기다린 뒤 값을 읽습니다(고정 대기 대신 조건 대기).
  await expect
    .poll(async () =>
      (await prices()).every((price, i, all) => i === 0 || (all[i - 1] ?? 0) <= price),
    )
    .toBe(true);
  expect((await prices()).every((price) => price > 0)).toBe(true);

  await sort.selectOption({ label: "가격 높은순" });
  await expect
    .poll(async () =>
      (await prices()).every((price, i, all) => i === 0 || (all[i - 1] ?? 0) >= price),
    )
    .toBe(true);

  await sort.selectOption({ label: "이름순" });
  await expect
    .poll(async () => {
      const list = await names();
      return list.join("|") === list.toSorted(new Intl.Collator("ko").compare).join("|");
    })
    .toBe(true);
  // 정렬은 거른 결과에도 그대로 적용됩니다.
  await page.getByRole("searchbox", { name: "이름이나 나라로 찾기" }).fill("일본");
  await expect.poll(async () => (await names()).length).toBeLessThan(175);
  const japan = await names();
  expect(japan).toEqual(japan.toSorted(new Intl.Collator("ko").compare));
  await page.getByRole("searchbox", { name: "이름이나 나라로 찾기" }).fill("");
  await scan(page);

  await sort.selectOption({ label: "기본 순서" });
  await expect.poll(slugs).toEqual(original);
});

test("상품 상세는 검색 엔진에 이름과 가격을 구조화 데이터로 알립니다", async ({ page }) => {
  await page.goto("/ko/shop/baklava");
  const json = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(json ?? "{}") as {
    "@type"?: string;
    name?: string;
    offers?: { price?: number; priceCurrency?: string };
  };
  expect(data["@type"]).toBe("Product");
  expect(data.name).toBe("바클라바");
  expect(data.offers?.priceCurrency).toBe("KRW");
  await expect(page.locator("main")).toContainText(
    new Intl.NumberFormat("ko", { style: "currency", currency: "KRW" }).format(
      data.offers?.price ?? 0,
    ),
  );
});

async function fillCheckout(page: Page) {
  await page.getByLabel("받는 분 이름").fill("홍길동");
  await page.getByLabel("이메일").fill("demo@example.com");
  await page.getByLabel("배송 주소").fill("서울시 가상구 예시로 1");
}

test("장바구니에 담아 결제까지 마치면 장바구니가 비워집니다", async ({ page }) => {
  await page.goto("/ko/shop/baklava");
  await page.getByRole("button", { name: "수량 늘리기" }).click();
  await page.getByRole("button", { name: "장바구니에 담기" }).click();

  const dialog = page.getByRole("dialog", { name: "장바구니" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("바클라바");
  // 서랍은 모달이라 바깥 알림 영역이 읽히지 않으므로, 방금 담은 상품을 서랍의 설명으로 읽습니다.
  await expect(dialog).toHaveAccessibleDescription("바클라바을(를) 장바구니에 담았습니다.");
  await scan(page);

  await dialog.getByRole("link", { name: "주문하기" }).click();
  await expect(page).toHaveURL(/\/ko\/checkout$/);

  const pay = page.getByRole("button", { name: /결제하기$/ });
  await expect(pay).toContainText("23,100");
  await pay.click();
  await expect(page.getByText("입력 내용을 확인해 주세요.")).toBeVisible();
  const nameField = page.getByLabel("받는 분 이름");
  await expect(nameField).toBeFocused();
  // 오류 문구는 무엇이 잘못됐는지와 고치는 방법을 함께 알립니다.
  await expect(nameField).toHaveAccessibleDescription(
    "받는 분 이름이 비어 있습니다. 받는 분의 이름을 입력해 주세요.",
  );
  await expect(nameField).toHaveAccessibleErrorMessage(
    "받는 분 이름이 비어 있습니다. 받는 분의 이름을 입력해 주세요.",
  );
  await scan(page);

  await fillCheckout(page);
  await page.getByRole("radio", { name: "간편결제" }).check();
  await pay.click();
  const paymentDialog = page.getByRole("dialog", { name: "테스트 결제창" });
  await expect(paymentDialog).toContainText("23,100");
  await scan(page);
  await paymentDialog.getByRole("button", { name: "결제 승인" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "주문이 완료되었습니다" }),
  ).toBeFocused();
  await expect(page.locator("main")).toContainText("결제 금액: ₩23,100");
  await expect(page.locator("main")).toContainText("결제 수단: 간편결제");
  await expect(page.getByRole("button", { name: "장바구니", exact: true })).toBeVisible();

  // 주문 내역에서 방금 한 주문을 다시 볼 수 있습니다(이 브라우저에만 남음).
  const orderNo = (await page.locator("main").innerText()).match(/DL-[0-9A-F]{8}/)?.[0] ?? "";
  expect(orderNo).not.toBe("");
  await page.getByRole("link", { name: "주문 내역 보기" }).click();
  await expect(page).toHaveURL(/\/ko\/orders$/);
  await expect(page.getByRole("heading", { level: 2, name: orderNo })).toBeVisible();
  await expect(page.locator("main")).toContainText("₩23,100");
  await expect(page.locator("main")).toContainText("테스트 결제");
  await scan(page);
});

test("결제를 두 번 해도 주문 내역에 두 주문이 모두 남습니다", async ({ page }) => {
  // 주문 화면은 주문 목록을 구독하지 않으므로, 저장소의 예전 주문을 덮어쓰지 않아야 합니다.
  const orderNumbers: string[] = [];
  for (const slug of ["baklava", "tiramisu"]) {
    await page.goto(`/ko/checkout?buy=${slug}&qty=1`);
    await fillCheckout(page);
    await page.getByRole("button", { name: /결제하기$/ }).click();
    await page
      .getByRole("dialog", { name: "테스트 결제창" })
      .getByRole("button", { name: "결제 승인" })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: "주문이 완료되었습니다" }),
    ).toBeVisible();
    orderNumbers.push((await page.locator("main").innerText()).match(/DL-[0-9A-F]{8}/)?.[0] ?? "");
  }
  await page.goto("/ko/orders");
  for (const orderNo of orderNumbers) {
    await expect(page.getByRole("heading", { level: 2, name: orderNo })).toBeVisible();
  }
});

test("주문 내역은 처음에는 비어 있고, 바닥글과 빈 장바구니에서 갈 수 있습니다", async ({
  page,
}) => {
  await page.goto("/ko/orders");
  await expect(page.getByRole("heading", { level: 1, name: "주문 내역" })).toBeVisible();
  await expect(page.getByText("아직 주문이 없습니다.")).toBeVisible();
  await scan(page);
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "주문 내역" }),
  ).toHaveAttribute("href", "/ko/orders");
  await page.getByRole("button", { name: "장바구니", exact: true }).click();
  await page
    .getByRole("dialog", { name: "장바구니" })
    .getByRole("link", { name: "주문 내역 보기" })
    .click();
  await expect(page.getByRole("dialog", { name: "장바구니" })).toBeHidden();
  await expect(page).toHaveURL(/\/ko\/orders$/);
});

test("바로 구매는 그 상품만 결제하고 장바구니를 유지합니다", async ({ page }) => {
  await page.goto("/ko/shop/tiramisu");
  await page.getByRole("button", { name: "장바구니에 담기" }).click();
  await page.getByRole("button", { name: "장바구니 닫기" }).click();

  await page.goto("/ko/shop/baklava");
  await page.getByRole("button", { name: "수량 늘리기" }).click();
  await page.getByRole("link", { name: "바로 구매" }).click();
  await expect(page).toHaveURL(/\/ko\/checkout\?buy=baklava&qty=2$/);
  await expect(page.getByText("바로 구매 주문입니다.")).toBeVisible();
  const summary = page.getByRole("region", { name: "주문 내역" });
  await expect(summary).toContainText("바클라바 × 2");
  await expect(summary).not.toContainText("티라미수");

  await fillCheckout(page);
  await page.getByRole("button", { name: /결제하기$/ }).click();
  await page.getByRole("button", { name: "결제 승인" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "주문이 완료되었습니다" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "장바구니, 1개 담김" })).toBeVisible();
});

test("장바구니에서 고른 상품만 주문하고, 고르지 않은 상품은 남깁니다", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem(
      "dessert-land.cart",
      JSON.stringify([
        { slug: "baklava", quantity: 1 },
        { slug: "tiramisu", quantity: 1 },
      ]),
    );
  });
  await page.goto("/ko/shop");
  await page.getByRole("button", { name: "장바구니, 2개 담김" }).click();
  const dialog = page.getByRole("dialog", { name: "장바구니" });
  await dialog.getByRole("checkbox", { name: "티라미수 주문에 넣기" }).uncheck();
  await expect(dialog).toContainText("1/2개 선택");
  await scan(page);
  await dialog.getByRole("link", { name: "선택 상품 주문하기 (1)" }).click();

  const summary = page.getByRole("region", { name: "주문 내역" });
  await expect(summary).toContainText("바클라바 × 1");
  await expect(summary).not.toContainText("티라미수");
  await fillCheckout(page);
  await page.getByRole("button", { name: /결제하기$/ }).click();
  await page.getByRole("button", { name: "결제 승인" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "주문이 완료되었습니다" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "장바구니, 1개 담김" })).toBeVisible();
});

test("상품 목록에서 바로 구매하면 그 상품 1개로 주문 화면에 갑니다", async ({ page }) => {
  // 전체 목록은 길어서, 바클라바가 있는 페이스트리 분류에서 누릅니다.
  await page.goto("/ko/shop/category/pastry");
  const buyNow = page.getByRole("link", { name: "바클라바 바로 구매" });
  await buyNow.scrollIntoViewIfNeeded();
  await buyNow.click();
  await expect(page).toHaveURL(/\/ko\/checkout\?buy=baklava&qty=1$/);
  await expect(page.getByRole("region", { name: "주문 내역" })).toContainText("바클라바 × 1");
});

test("결제 실패와 취소에도 입력과 장바구니를 유지합니다", async ({ page }) => {
  await page.goto("/ko/shop/baklava");
  await page.getByRole("button", { name: "장바구니에 담기" }).click();
  await page.getByRole("link", { name: "주문하기" }).click();
  await fillCheckout(page);
  const pay = page.getByRole("button", { name: /결제하기$/ });

  await pay.click();
  await page.getByRole("button", { name: "결제 실패" }).click();
  await expect(page.getByText("결제에 실패했습니다.")).toBeVisible();
  await expect(pay).toBeFocused();

  await pay.click();
  await page.getByRole("button", { name: "결제 취소" }).click();
  await expect(page.getByText("결제를 취소했습니다.")).toBeVisible();

  await pay.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "테스트 결제창" })).toBeHidden();

  await expect(page.getByLabel("받는 분 이름")).toHaveValue("홍길동");
  await expect(page.getByRole("button", { name: "장바구니, 1개 담김" })).toBeVisible();
});

test("결제창을 연 채 뒤로 가도 다음 페이지가 스크롤됩니다", async ({ page, isMobile }) => {
  // 조건부 건너뜀(모바일): 스크롤 재개를 마우스 휠(page.mouse.wheel)로 확인하는데 터치 기기 에뮬레이션에서는 휠을 쓸 수 없어 데스크톱에서만 검사합니다.
  test.skip(isMobile, "부드러운 스크롤 상태는 데스크톱에서 확인합니다");
  await page.goto("/ko/shop/baklava");
  await page.getByRole("link", { name: "바로 구매" }).click();
  await expect(page).toHaveURL(/checkout/);
  await fillCheckout(page);
  await page.getByRole("button", { name: /결제하기$/ }).click();
  await expect(page.getByRole("dialog", { name: "테스트 결제창" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/shop\/baklava$/);
  await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test.describe("낮은 화면의 모달", () => {
  // 조건부 건너뜀(모바일): 마우스 휠(page.mouse.wheel)은 터치 기기 에뮬레이션에서 쓸 수 없어 데스크톱에서만 검사합니다.
  test.skip(({ isMobile }) => isMobile, "휠 스크롤은 데스크톱에서 확인합니다");
  test.use({ viewport: { width: 1000, height: 420 } });

  test("장바구니 목록을 휠로 내릴 수 있고 뒤 페이지는 움직이지 않습니다", async ({ page }) => {
    const slugs = ["baklava", "tiramisu", "fraisier", "egg-tart", "freakshake", "vanilla-malt"];
    await page.addInitScript((items) => {
      localStorage.setItem(
        "dessert-land.cart",
        JSON.stringify(items.map((slug) => ({ slug, quantity: 1 }))),
      );
    }, slugs);
    await page.goto("/ko/shop");
    await page.getByRole("button", { name: "장바구니, 6개 담김" }).click();
    const dialog = page.getByRole("dialog", { name: "장바구니" });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(600);
    const list = dialog.locator("[data-lenis-prevent]");
    await list.hover();
    await page.mouse.wheel(0, 300);
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("결제창이 화면보다 길어도 끝까지 내려 취소할 수 있습니다", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 300 });
    await page.goto("/ko/checkout?buy=baklava&qty=1");
    await fillCheckout(page);
    await page.getByRole("button", { name: /결제하기$/ }).click();
    const dialog = page.getByRole("dialog", { name: "테스트 결제창" });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(300);
    const content = dialog.locator("[data-lenis-prevent]");
    await content.hover();
    await page.mouse.wheel(0, 400);
    await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
    await expect(dialog.getByRole("button", { name: "결제 취소" })).toBeInViewport();
  });
});

test("상품 공유 미리보기에 상품 정보가 나옵니다", async ({ page }) => {
  await page.goto("/en/shop/baklava");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Baklava | Dessert Land",
  );
  await page.goto("/en/shop");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Desserts | Dessert Land",
  );
});

test("승인 요청이 끝나기 전에는 다시 결제할 수 없습니다", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/payments", async (route) => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto("/ko/shop/baklava");
  await page.getByRole("link", { name: "바로 구매" }).click();
  await fillCheckout(page);
  await page.getByRole("button", { name: /결제하기$/ }).click();
  await page.getByRole("button", { name: "결제 승인" }).click();
  await expect(page.getByRole("button", { name: "결제 처리 중" })).toBeDisabled();
  await expect(
    page.getByRole("heading", { level: 1, name: "주문이 완료되었습니다" }),
  ).toBeVisible();
  expect(calls).toBe(1);
});

test("서버 오류가 나면 안내하고 다시 시도할 수 있습니다", async ({ page }) => {
  await page.route("**/api/payments", (route) => route.abort());
  await page.goto("/ko/shop/baklava");
  await page.getByRole("link", { name: "바로 구매" }).click();
  await fillCheckout(page);
  await page.getByRole("button", { name: /결제하기$/ }).click();
  await page.getByRole("button", { name: "결제 승인" }).click();
  await expect(page.getByText("결제를 처리하지 못했습니다.")).toBeVisible();
  await expect(page.getByRole("button", { name: /결제하기$/ })).toBeEnabled();
});

test.describe("Stripe 결제 경로", () => {
  test("키가 없으면 주문 조회도 하지 않습니다", async ({ request }) => {
    const response = await request.post("/api/orders", {
      data: { ids: ["cs_test_abcdefghijklmnop"] },
    });
    expect(response.status()).toBe(503);
  });

  test("키가 없으면 세션을 만들지 않습니다", async ({ request }) => {
    const response = await request.post("/api/checkout-session", {
      data: {
        items: [{ slug: "baklava", quantity: 1 }],
        locale: "en",
        expectedTotal: 15,
        source: "cart",
      },
    });
    expect(response.status()).toBe(503);
    expect(await response.json()).toEqual({ status: "disabled" });
  });

  test("확인되지 않은 세션은 주문 완료로 보여 주지 않습니다", async ({ page }) => {
    await page.goto("/ko/checkout/complete?session_id=cs_test_forged");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "결제를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    );
    await expect(page.locator("main")).not.toContainText("주문이 완료되었습니다");
  });
});

test.describe("디저트 추천", () => {
  test("키가 없으면 기본 추천임을 밝히고 조건을 지킵니다", async ({ page }) => {
    await page.goto("/ko#advisor");
    const advisor = page.locator("#advisor");
    await advisor.getByRole("button", { name: "고소한 견과" }).click();
    await advisor.getByRole("button", { name: "견과류 빼고" }).click();
    await expect(advisor.getByRole("button", { name: "견과류 빼고" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await advisor.getByRole("button", { name: "추천받기" }).click();
    const results = page.getByTestId("advisor-results");
    await expect(results).toContainText("기본 추천 (AI 미사용)");
    await expect(results.getByRole("listitem")).toHaveCount(3);
    await expect(results).not.toContainText("바클라바");
    await expect(page.getByRole("status").filter({ hasText: "3개를 찾았습니다" })).toBeAttached();
    // 추천 카드는 0.6초 동안 떠오르며 나타나므로(advisorRise), 다 나타난 뒤의 명도 대비를 잽니다.
    // 기기가 바쁘면 연출 도중의 반투명 글자를 재어 color-contrast로 실패했습니다.
    await results.evaluate((element) =>
      Promise.all(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
    );
    await scan(page);
  });

  test("아무것도 입력하지 않으면 안내합니다", async ({ page }) => {
    await page.goto("/ko#advisor");
    await page.locator("#advisor").getByRole("button", { name: "추천받기" }).click();
    await expect(page.getByText("원하는 디저트를 적거나")).toBeVisible();
  });

  test("추천 결과를 장바구니에 담을 수 있습니다", async ({ page }) => {
    await page.goto("/en#advisor");
    const advisor = page.locator("#advisor");
    await advisor
      .getByLabel("Describe what you’d like")
      .fill("I would love a tiramisu with coffee");
    await advisor.getByRole("button", { name: "Get recommendations" }).click();
    const results = page.getByTestId("advisor-results");
    await expect(results.getByRole("link", { name: "Tiramisu" })).toBeVisible();
    await results.getByRole("button", { name: "Add Tiramisu to cart" }).click();
    await expect(page.getByRole("dialog", { name: "Your cart" })).toContainText("Tiramisu");
  });

  test("요청이 많으면 잠시 뒤 다시 시도하라고 안내합니다", async ({ page }) => {
    await page.route("**/api/recommend", (route) =>
      route.fulfill({ status: 429, json: { type: "error" } }),
    );
    await page.goto("/ko#advisor");
    const advisor = page.locator("#advisor");
    await advisor.getByRole("button", { name: "커피 풍미" }).click();
    await advisor.getByRole("button", { name: "추천받기" }).click();
    await expect(page.getByText("요청이 너무 많습니다")).toBeVisible();
    await expect(advisor.getByRole("button", { name: "추천받기" })).toBeEnabled();
  });

  test("스트리밍 응답을 받으면서 결과를 보여 줍니다", async ({ page }) => {
    const update = JSON.stringify({ type: "update", intro: "상큼한", picks: [] });
    const done = JSON.stringify({
      type: "done",
      source: "ai",
      intro: "상큼한 디저트를 골랐어요.",
      picks: [{ slug: "fraisier", reason: "딸기가 가득합니다." }],
    });
    await page.route("**/api/recommend", (route) =>
      route.fulfill({ contentType: "application/x-ndjson", body: `${update}\n${done}\n` }),
    );
    await page.goto("/ko#advisor");
    const advisor = page.locator("#advisor");
    await advisor.getByLabel("원하는 디저트 설명").fill("상큼한 것");
    await advisor.getByRole("button", { name: "추천받기" }).click();
    const results = page.getByTestId("advisor-results");
    await expect(results).toContainText("Claude AI 추천");
    await expect(results).toContainText("딸기가 가득합니다.");
  });

  test("추천 API는 잘못된 입력을 거절합니다", async ({ request }) => {
    const empty = await request.post("/api/recommend", {
      data: { query: " ", chips: [], locale: "ko" },
    });
    expect(empty.status()).toBe(400);
    const long = await request.post("/api/recommend", {
      data: { query: "가".repeat(201), chips: [], locale: "ko" },
    });
    expect(long.status()).toBe(400);
    const locale = await request.post("/api/recommend", {
      data: { query: "a", chips: [], locale: "xx" },
    });
    expect(locale.status()).toBe(400);
  });
});

test.describe("결제 API", () => {
  const body = {
    items: [{ slug: "baklava", quantity: 1 }],
    method: "card",
    locale: "en",
    expectedTotal: 15,
    outcome: "approve",
  };

  test("서버가 계산한 금액으로 승인합니다", async ({ request }) => {
    const response = await request.post("/api/payments", { data: body });
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ status: "approved", total: 15 });
  });

  test("조작한 금액은 승인하지 않습니다", async ({ request }) => {
    const response = await request.post("/api/payments", { data: { ...body, expectedTotal: 1 } });
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ status: "amount_mismatch", total: 15 });
  });

  test("잘못된 본문은 거절합니다", async ({ request }) => {
    const response = await request.post("/api/payments", {
      headers: { "content-type": "application/json" },
      data: "not json",
    });
    expect(response.status()).toBe(400);
  });
});

test("키보드로 본문 바로가기와 장바구니를 쓸 수 있습니다", async ({ page }) => {
  await page.goto("/ko/shop");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "본문 바로가기" })).toBeFocused();
  const cartButton = page.getByRole("button", { name: "장바구니", exact: true });
  await cartButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "장바구니" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "장바구니" })).toBeHidden();
  await expect(cartButton).toBeFocused();
});

test.describe("데스크톱 모션", () => {
  // 조건부 건너뜀(모바일): 이 연출은 정밀 포인터(hover·마우스)에서만 켜지므로 터치 기기에서는 검사할 대상이 없습니다.
  test.skip(({ isMobile }) => isMobile, "정밀 포인터 전용 연출입니다");

  test("마우스 위치에 따라 가운데 손이 움직이고 커서가 따라옵니다", async ({ page }) => {
    await page.goto("/ko");
    await page.waitForTimeout(3200);
    const transform = () =>
      page.locator("[data-baker]").evaluate((element) => getComputedStyle(element).transform);
    await page.mouse.move(120, 200, { steps: 6 });
    await page.waitForTimeout(1300);
    const left = await transform();
    await page.mouse.move(1200, 500, { steps: 6 });
    await page.waitForTimeout(1300);
    const right = await transform();
    expect(left).not.toBe(right);
    await expect(page.locator("html")).toHaveAttribute("data-custom-cursor", "on");
  });

  test("스윗 트레일 사진이 많이 떠도 제목과 버튼 아래에 머뭅니다", async ({ page }) => {
    await page.goto("/ko");
    const cta = page.getByRole("link", { name: "모든 디저트 보기" });
    await cta.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const box = await cta.boundingBox();
    if (!box) throw new Error("버튼 위치를 찾지 못했습니다");
    for (let index = 0; index < 14; index += 1) {
      const x = box.x + box.width / 2 + (index % 2 ? 160 : -160);
      await page.mouse.move(x, box.y + box.height / 2, { steps: 6 });
    }
    // 사진마다 쌓임 순서를 올려도, 사진 층(isolation)이 제목(2)·버튼(3)보다 아래(1)에 있어야 합니다.
    const layers = await page.evaluate(() => {
      const layer = document.querySelector("[data-trail-layer]");
      const items = Array.from(document.querySelectorAll("[data-trail]"));
      return {
        isolation: layer ? getComputedStyle(layer).isolation : null,
        layerZ: layer ? getComputedStyle(layer).zIndex : null,
        insideLayer: items.every((item) => layer?.contains(item)),
        maxItemZ: Math.max(...items.map((item) => Number(getComputedStyle(item).zIndex) || 0)),
      };
    });
    expect(layers).toMatchObject({ isolation: "isolate", layerZ: "1", insideLayer: true });
    expect(layers.maxItemZ).toBeGreaterThan(3);
    const ctaZ = await cta.evaluate((element) => Number(getComputedStyle(element).zIndex));
    expect(ctaZ).toBeGreaterThan(1);
  });

  test("키보드로 가려진 카테고리에 들어가면 장면이 펼쳐집니다", async ({ page }) => {
    await page.goto("/ko");
    await page.waitForTimeout(3200);
    const link = page.getByRole("link", { name: "쿠키·구움과자 보기" });
    await link.focus();
    await page.waitForTimeout(1500);
    await expect(link).toBeInViewport();
    const stage = link.locator("xpath=ancestor::*[@data-stage]");
    const clip = await stage.evaluate((element) => getComputedStyle(element).clipPath);
    expect(clip).toMatch(/circle\((1[0-9]{2}|[5-9][0-9])/);
  });

  test("가로 여행 카드에 초점이 오면 화면 안으로 들어옵니다", async ({ page }) => {
    await page.goto("/ko");
    await page.waitForTimeout(3200);
    const link = page.getByRole("link", { name: /파스텔 드 나타/ }).first();
    await link.focus();
    await page.waitForTimeout(1800);
    await expect(link).toBeInViewport();
  });
});

test("서버와 브라우저가 같은 화면을 그려 하이드레이션 오류가 없습니다", async ({ page }) => {
  // 하이드레이션이 깨지면 React가 서버 HTML을 버리고 다시 그려, 그사이 누른 버튼이 듣지 않습니다.
  // 홍콩처럼 실행 환경마다 이름이 다른 나라가 있는 목록·상세 화면을 여러 언어로 봅니다.
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()} ${error.message}`));
  for (const path of [
    "/ko",
    "/ko/shop",
    "/en/shop",
    "/ja/shop",
    "/de/shop",
    "/ko/shop/pineapple-bun",
    "/fr/shop/pineapple-bun",
    "/ko/checkout?buy=pineapple-bun&qty=1",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});

test("주요 화면에서 콘텐츠 보안 정책(CSP) 위반이 없습니다", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  // ja는 한중일 웹 글꼴(Google Fonts)을 받는 화면입니다.
  for (const path of [
    "/ko",
    "/ko/shop",
    "/ko/shop/baklava",
    "/ko/checkout?buy=baklava&qty=1",
    "/ko/orders",
    "/ja",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  const response = await page.request.get("/ko");
  expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(violations).toEqual([]);
});
