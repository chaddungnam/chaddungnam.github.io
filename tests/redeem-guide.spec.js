const { test, expect } = require("@playwright/test");

test.describe("House Duck universal promo code redeem guide", () => {
  test("auto-detects KO/JA/EN browser language and supports explicit switching", async ({ browser }) => {
    const cases = [
      ["ja-JP", "ja", "プロモーションコードの使い方", "コードを使う"],
      ["en-US", "en", "How to redeem your promo code", "Enter Code Manually"],
      ["fr-FR", "en", "How to redeem your promo code", "Enter Code Manually"],
      ["ko-KR", "ko", "스토어 프로모션 코드 사용 가이드", "수동으로 코드 입력"],
    ];

    for (const [locale, expectedLang, expectedH1, expectedStepUi] of cases) {
      const context = await browser.newContext({ locale });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      const res = await page.goto("/redeem/", { waitUntil: "load" });
      expect(res?.ok(), `${locale} must load HTTP 200`).toBeTruthy();
      await expect(page.locator("html")).toHaveAttribute("lang", expectedLang);
      await expect(page.locator("h1")).toHaveText(expectedH1);
      await expect(page.locator("#panel-ios")).toContainText(expectedStepUi);
      expect(errors).toEqual([]);
      await context.close();
    }
  });

  test("switches iOS, Android, and Steam tabs, keeps pointers inside mockups, and passes layout checks", async ({ page, isMobile }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/redeem/?lang=ko", { waitUntil: "load" });
    // Pixel 7 mobile emulation carries an Android UA, so Android auto-selects on mobile while iOS leads on desktop.
    await expect(page.locator(isMobile ? "#panel-android" : "#panel-ios")).toBeVisible();

    for (const [tabId, panelId, expectedText] of [
      ["#tab-ios", "#panel-ios", "기프트 카드 또는 코드 교환"],
      ["#tab-android", "#panel-android", "play.google.com/redeem"],
      ["#tab-steam", "#panel-steam", "Steam에 제품 등록..."],
    ]) {
      await page.click(tabId);
      await expect(page.locator(panelId)).toBeVisible();
      await expect(page.locator(panelId)).toContainText(expectedText);

      // Every SVG pointer arrow stays visible and within viewport horizontally
      const metrics = await page.evaluate((pid) => {
        const panel = document.querySelector(pid);
        const pointers = Array.from(panel.querySelectorAll(".rd-pointer"));
        const rects = pointers.map((svg) => {
          const r = svg.getBoundingClientRect();
          const screen = svg.closest(".rd-screen").getBoundingClientRect();
          return {
            w: r.width,
            h: r.height,
            insideScreen:
              r.left >= screen.left - 8 &&
              r.right <= screen.right + 8 &&
              r.top >= screen.top - 8 &&
              r.bottom <= screen.bottom + 8,
          };
        });
        return {
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          pointerCount: pointers.length,
          rects,
        };
      }, panelId);

      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
      expect(metrics.pointerCount).toBeGreaterThanOrEqual(3);
      for (const r of metrics.rects) {
        expect(r.w).toBeGreaterThan(20);
        expect(r.h).toBeGreaterThan(20);
        expect(r.insideScreen).toBeTruthy();
      }
    }

    // Inquiry builder populates draft text cleanly
    await page.click('[data-lang-btn="ja"]');
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await page.fill("#rd-game", "10key Survival");
    await page.fill("#rd-note", "X9K4 / 期限切れ表示");
    await page.click("#rd-copy-draft");
    await expect(page.locator("#rd-draft-preview")).toBeVisible();
    const draft = await page.inputValue("#rd-draft-preview");
    expect(draft).toContain("support@houseduck.in");
    expect(draft).toContain("10key Survival");
    expect(draft).toContain("X9K4 / 期限切れ表示");
    expect(errors).toEqual([]);
  });
});
