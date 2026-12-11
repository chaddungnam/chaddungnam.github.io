// @ts-check
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      let rel = decodeURIComponent(cleanUrl);
      if (rel.endsWith("/")) rel += "index.html";
      const filePath = path.join(ROOT, rel);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

let srv;

test.beforeAll(async () => {
  srv = await startServer();
});

test.afterAll(async () => {
  if (srv && srv.server) {
    await new Promise((r) => srv.server.close(r));
  }
});

test.describe("House Duck /redeem/ guide (10key craft + distinct iOS/Android UI + dimmed Steam)", () => {
  test("auto-detects KO, JA, EN and falls back to EN for other locales", async ({ browser }) => {
    const cases = [
      { locale: "ko-KR", expectedLang: "ko", heroTitle: "프로모션 코드 사용 방법", soonText: "준비 중" },
      { locale: "ja-JP", expectedLang: "ja", heroTitle: "プロモーションコードの使い方", soonText: "準備中" },
      { locale: "en-US", expectedLang: "en", heroTitle: "How to redeem a promo code", soonText: "Coming soon" },
      { locale: "fr-FR", expectedLang: "en", heroTitle: "How to redeem a promo code", soonText: "Coming soon" },
    ];

    for (const c of cases) {
      const context = await browser.newContext({ locale: c.locale });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));

      await page.goto(`http://127.0.0.1:${srv.port}/redeem/`);
      await expect(page.locator("html")).toHaveAttribute("lang", c.expectedLang);
      await expect(page.locator("#rd-title")).toHaveText(c.heroTitle);
      await expect(page.locator("#tab-steam")).toContainText(c.soonText);
      expect(errors).toEqual([]);
      await context.close();
    }
  });

  test("dims Steam tab as Coming Soon and switches cleanly between iOS & Android", async ({ page }) => {
    const consoleErrors = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("pageerror", (e) => consoleErrors.push(String(e)));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`http://127.0.0.1:${srv.port}/redeem/?lang=ko&platform=ios`);

    // Dimmed Steam tab must stay disabled
    const steamTab = page.locator("#tab-steam");
    await expect(steamTab).toBeDisabled();
    await expect(steamTab).toHaveAttribute("aria-disabled", "true");
    await expect(steamTab).toHaveClass(/is-soon/);

    // Verify authentic hardware-differentiated UI inside iOS panel & zero arrow clipping
    await expect(page.locator("#panel-ios")).toBeVisible();
    await expect(page.locator("#panel-ios .rd-phone.is-ios")).toHaveCount(4);

    for (const ptr of await page.locator("#panel-ios .rd-ptr").all()) {
      const box = await ptr.boundingBox();
      const phoneBox = await ptr.locator("xpath=ancestor::div[contains(@class,'rd-phone')]").boundingBox();
      expect(box && phoneBox).toBeTruthy();
      expect(box.x).toBeGreaterThanOrEqual(phoneBox.x);
      expect(box.y).toBeGreaterThanOrEqual(phoneBox.y);
      expect(box.x + box.width).toBeLessThanOrEqual(phoneBox.x + phoneBox.width);
      expect(box.y + box.height).toBeLessThanOrEqual(phoneBox.y + phoneBox.height);
    }

    // Switch to Android panel and check Google Play Material UI & pointers
    await page.click("#tab-android");
    await expect(page.locator("#panel-android")).toBeVisible();
    await expect(page.locator("#panel-ios")).toBeHidden();
    await expect(page.locator("#panel-android .rd-phone.is-android")).toHaveCount(4);

    for (const ptr of await page.locator("#panel-android .rd-ptr").all()) {
      const box = await ptr.boundingBox();
      const phoneBox = await ptr.locator("xpath=ancestor::div[contains(@class,'rd-phone')]").boundingBox();
      expect(box && phoneBox).toBeTruthy();
      expect(box.x).toBeGreaterThanOrEqual(phoneBox.x);
      expect(box.y).toBeGreaterThanOrEqual(phoneBox.y);
      expect(box.x + box.width).toBeLessThanOrEqual(phoneBox.x + phoneBox.width);
      expect(box.y + box.height).toBeLessThanOrEqual(phoneBox.y + phoneBox.height);
    }

    // ?platform=steam must never activate a Steam panel; stays disabled and falls back to mobile OS
    await page.goto(`http://127.0.0.1:${srv.port}/redeem/?lang=en&platform=steam`);
    await expect(page.locator("#tab-steam")).toBeDisabled();
    const visiblePanelCount = await page.locator("[data-platform-panel]:not([hidden])").count();
    expect(visiblePanelCount).toBe(1);

    // Check all images loaded cleanly
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img"))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src"))
    );
    expect(brokenImages).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("inquiry composer updates preview across languages and fits mobile cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${srv.port}/redeem/?lang=ja`);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.selectOption("#rd-platform", "ios");
    await page.selectOption("#rd-symptom", "region");
    await page.fill("#rd-note", "JP Store / X Giveaway");

    const draftText = await page.locator("#rd-draft-preview").textContent();
    expect(draftText).toContain("To: support@houseduck.in");
    expect(draftText).toContain("JP Store / X Giveaway");
    expect(draftText).toContain("App Store");
  });
});
