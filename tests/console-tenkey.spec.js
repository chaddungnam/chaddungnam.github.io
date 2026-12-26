const { test, expect } = require("@playwright/test");
// The stand-in API (core + one module per page, tests/fixtures/tenkey/), the signed-in auth stub, open(), shot() and calls().
const { API, AUTH, open, shot, calls } = require("./fixtures/tenkey_console.cjs");

// 10key Survival pages of the console, walked through with the synthetic stand-in API. The 밸런스, 이슈함, 데이터 보관 and 성능 pages
// have their own specs (console-tenkey-<page>.spec.js). TENKEY_SHOTS=<dir> also writes a full-page capture of each page there.
// The dev static server (python http.server) sometimes resets one of the ~30 script requests of a cold page load, which only
// shows as a missing project picker; a retry is the fix for that test-infrastructure flake, not for the console.
test.describe.configure({ retries: 2 });

// Google's keyless web translation as the console's browser sees it: "[lang] line" for every text line. how(lang) = "ok",
// "fail" (no answer) or "flat" (the lines run together, which the console must refuse).
async function fakeGoogle(page, how) {
  await page.route("https://translate.googleapis.com/**", (route) => {
    const form = new URLSearchParams(route.request().postData() || "");
    const lang = String(form.get("tl")).replace("-", "_");
    const q = String(form.get("q"));
    const mode = how(lang);
    if (mode === "fail") return route.abort();
    const out = mode === "flat" ? q.replace(/\n+/g, " ") : q.split("\n").map((line) => (line.trim() ? `[${lang}] ${line}` : line)).join("\n");
    return route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify([[[out, q, null, null, 1]], null, "ko"]) });
  });
}

test("the project picker has no Comrade card; 10key Survival opens on the overview with its twenty pages", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  await page.route("**/console/auth.js*", (route) => route.fulfill({ contentType: "application/javascript", body: AUTH }));
  await page.route("**/console/api.js*", (route) => route.fulfill({ contentType: "application/javascript", body: API }));
  await page.goto("/console/");
  await expect(page.locator("#projectPicker .project-card")).toHaveCount(2);
  await expect(page.locator("#projectPicker")).not.toContainText("Comrade");
  await expect(page.locator("#projectPicker")).not.toContainText("동무와 멋진신세계");
  await shot(page, "picker");
  await page.locator("#projectTenkey").click();
  await expect(page.locator("#currentProject")).toHaveText("10key Survival");
  await expect(page).toHaveURL(/#\/tenkey-overview$/);
  await expect(page.locator("#tenkeyNav a")).toHaveCount(21);  // + 재무 · 세금 (2026-11-28)
  //  // + 경제 흐름, 퀘스트 밸런스, 광고 성과 (2026-11-25)
  await expect(page.locator("#hexaworldNav")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The route pattern is built from model.js's page list (11-17): a page missing from it used to fall back to the overview when the
// project was picked with its link open (감시 did, until this test).
test("every 10KEY page opens straight from its link when the project is picked, the new 감시 / 이슈함 / 데이터 보관 / 성능 included", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://accounts.google.com/**", (route) => route.abort());
  await page.route("**/console/auth.js*", (route) => route.fulfill({ contentType: "application/javascript", body: AUTH }));
  await page.route("**/console/api.js*", (route) => route.fulfill({ contentType: "application/javascript", body: API }));
  for (const [hash, title] of [["#/tenkey-watch", "감시"], ["#/tenkey-issues", "이슈함"], ["#/tenkey-keep", "데이터 보관"], ["#/tenkey-perf", "성능"]]) {
    await page.goto("about:blank");  // a hash-only goto would stay in the same document, past the project picker
    await page.goto(`/console/${hash}`);
    await page.locator("#projectTenkey").click();
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
    await expect(page.locator("#pageTitle")).toHaveText(title);
    await expect(page.locator(`#tenkeyNav a[data-page="${hash.slice(2)}"]`)).toHaveAttribute("aria-current", "page");
  }
  expect(errors).toEqual([]);
});

test("overview (owner 2026-11-24 + 2026-12-12 demo funnel): no web filter and no web DAU; the web card shows today's portal inflow, 7-day app conversion reference ratio, and current demo spec chips", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator("#tenkeyGlanceToday .tk-glance-card")).toHaveCount(4);
  await expect(page.locator('[data-tk-platform="web_itch"]')).toHaveCount(0);
  await expect(page.locator("[data-tk-platform]")).toHaveCount(3);
  const web = page.locator("#tenkeyOverviewCharts .tk-web-card");
  await expect(web.locator("h3")).toHaveText("웹 데모 유입 · 앱 전환 현황");
  await expect(web.locator(".tk-web-tile dt")).toHaveText(["itch.io", "Nekoland", "GamePix"]);
  const want = await page.evaluate(() => window.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action: "dau.get", params: { days: 90 } }).then((r) => r.data.days.slice(-2)));
  await expect(web.locator(".tk-web-tile").nth(0).locator("strong")).toHaveText(String(want[1].web_itch));
  await expect(web.locator(".tk-web-tile").nth(0)).toContainText(`페이지 열림 ${want[1].visits_itch}회 · 어제 ${want[0].web_itch}명`);
  await expect(web.locator(".tk-web-tile").nth(2)).not.toContainText("페이지 열림");  // GamePix sends no ping
  await expect(web.locator(".tk-web-funnel-tile dt")).toHaveText(["7일 웹 데모 유입", "7일 앱 신규 설치", "7일 앱 판매", "참고 전환율"]);
  await expect(web.locator(".tk-web-funnel-tile.is-ref")).toContainText("참고 비율");
  await expect(web.locator(".tk-web-spec-chip")).toHaveText(["노말 Lv 8 컷", "레이싱 즉시 해금 (0 보석)", "모듈 로컬 오픈", "오프라인 보상 OFF", "마우스·고양이 앞발 (풀버전 해금 시)"]);
  expect(errors).toEqual([]);
});

test("overview: today and 7-day numbers first in plain words, one chart, the rest folded; period and platform switches", async ({ page }) => {
  // Without the web numbers (and the pre-registration counts) the overview keeps its four-card layout; the split view has its own test.
  const NO_SPLIT = "\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{if(fn===\"tenkey-console-stats\")throw Object.assign(new Error(\"blocked\"),{status:503});return real(pj,fn,b);};})();";
  const errors = await open(page, "", NO_SPLIT);
  await expect(page.locator("#pageTitle")).toHaveText("한눈 요약");
  const today = page.locator("#tenkeyGlanceToday .tk-glance-card");
  const week = page.locator("#tenkeyGlanceWeek .tk-glance-card");
  await expect(today).toHaveCount(4);
  await expect(week).toHaveCount(4);
  // The fixture: today 132 (yesterday 122), installs 8 (14), plays 721 (731), 9 crashes; 7 days 420 vs 310 before.
  await expect(today.nth(0)).toContainText("앱을 연 사람");
  await expect(today.nth(0).locator(".tk-glance-value")).toHaveText("132명");
  await expect(today.nth(0)).toContainText("어제 하루 122명");
  await expect(today.nth(1).locator(".tk-glance-value")).toHaveText("8명");
  await expect(today.nth(2).locator(".tk-glance-value")).toHaveText("721판");
  await expect(today.nth(3)).toHaveAttribute("data-tone", "risk");
  await expect(today.nth(3).locator("a.tk-glance-note")).toHaveAttribute("href", "#/tenkey-issues");
  await expect(week.nth(0).locator(".tk-glance-value")).toHaveText("420명");
  await expect(week.nth(0)).toContainText("▲ 그 전 7일보다 110명 많음");
  await expect(week.nth(3).locator(".tk-glance-value")).toHaveText("42.7%");
  await expect(week.nth(3)).toContainText("설치한 96명 중 41명");
  // 7-day purchases come from the daily series (the last 7 days against the 7 before them).
  const buys = await page.evaluate(() => window.ConsoleAPI.postProject("houseduck", "tenkey-admin", { action: "overview.get", params: {} })
    .then((r) => [r.data.series.slice(-7), r.data.series.slice(-14, -7)].map((rows) => rows.reduce((n, row) => n + row.purchases, 0))));
  await expect(week.nth(2).locator(".tk-glance-value")).toHaveText(`${buys[0]}건`);
  await expect(page.locator("#tenkeyOverviewCharts .ov-card")).toHaveCount(1);
  // 최근 7일 앱 DAU: each day's people (the larger of the ping and the game server) over the players that existed by then.
  const dauCells = page.locator("#tenkeyDauWeek .tk-dau-day");
  await expect(dauCells).toHaveCount(7);
  const dauWant = () => page.evaluate(() => window.ConsoleAPI.postProject("houseduck", "tenkey-admin", { action: "overview.get", params: {} }).then((r) => {
    const srv = new Map(r.data.server.days.map((d) => [d.day, d]));
    return r.data.series.slice(-7).map((row) => {
      const d = srv.get(row.day);
      const people = Math.max(row.dau, d.active);
      return `${Math.round(Math.min(people, d.players) / d.players * 100)}%|${people} / ${d.players}명`;
    });
  }));
  const dauSeen = () => dauCells.evaluateAll((cells) => cells.map((c) => `${c.querySelector("strong").textContent}|${c.querySelector("span").textContent}`));
  expect(await dauSeen()).toEqual(await dauWant());
  await expect(dauCells.last()).toHaveClass(/is-today/);
  await expect(dauCells.last().locator("small")).toHaveText("오늘");
  await expect(page.locator("#tenkeyOverviewMore")).not.toHaveAttribute("open", "");
  await expect(page.locator("#tenkeyOverviewNotice")).toBeHidden();
  await expect(page.locator("#tenkeyOverviewStatus")).toContainText("베를린 2026-10-23");
  await shot(page, "overview");
  await page.locator('[data-tk-period="30"]').click();
  await expect(page.locator('[data-tk-period="30"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#tenkeyOverviewCharts .ov-hit")).toHaveCount(30);
  await page.locator("#tenkeyOverviewMore summary").click();
  await expect(page.locator("#tenkeyOverviewMoreCharts .ov-card")).toHaveCount(5);
  await expect(page.locator("#tenkeyOverviewMoreCharts")).toContainText("새로 설치 (30일)");
  await expect(page.locator("#tenkeyOverviewMoreCharts")).toContainText("30일 동안 앱을 연 사람");
  await page.locator('[data-tk-platform="android"]').click();
  await expect.poll(async () => (await calls(page, "overview.get")).at(-1)?.params.platform).toBe("android");
  await expect(today.nth(3)).toContainText("플랫폼 구분 없음");
  await page.locator("#tenkeyOverviewDetails summary").click();
  await expect(page.locator("#tenkeyOverviewServer")).toContainText("공용 DB 전체");
  await page.locator("#tenkeyOverviewCharts .ov-hit").first().hover();
  await expect(page.locator("#tenkeyTip")).toBeVisible();

  // The closed-test build sends no ping: the game server's own counts stand in, never a row of zeros.
  await page.evaluate(() => { window.__mockNoPing = true; });
  await page.locator("#tenkeyOverviewRefresh").click();
  await expect(page.locator("#tenkeyOverviewNotice")).toBeVisible();
  await expect(page.locator("#tenkeyOverviewNotice")).toContainText("게임 서버 기록");
  await expect(today.nth(0).locator(".tk-glance-value")).toHaveText("31명");
  await expect(today.nth(0)).toContainText("어제 하루 27명");
  await expect(today.nth(1).locator(".tk-glance-label")).toHaveText("새 플레이어");
  await expect(today.nth(2).locator(".tk-glance-label")).toHaveText("기록을 올린 사람");
  await expect(today.nth(2).locator(".tk-glance-value")).toHaveText("24명");
  await expect(week.nth(0).locator(".tk-glance-value")).toHaveText("260명");
  await expect(week.nth(0)).toContainText("▲ 그 전 7일보다 60명 많음");
  await expect(week.nth(3)).toContainText("새 빌드부터 셈");
  const fresh = await page.evaluate(() => window.ConsoleAPI.postProject("houseduck", "tenkey-admin", { action: "overview.get", params: {} })
    .then((r) => [r.data.series.at(-1).new_accounts, r.data.series.slice(-7).reduce((n, row) => n + row.new_accounts, 0)]));
  await expect(today.nth(1).locator(".tk-glance-value")).toHaveText(`${fresh[0]}명`);
  await expect(week.nth(1).locator(".tk-glance-value")).toHaveText(`${fresh[1]}명`);
  await expect(page.locator("#tenkeyOverviewCharts h3")).toHaveText("날마다 한눈에");
  expect(await dauSeen()).toEqual(await dauWant());
  await expect(page.locator("#tenkeyOverviewCharts .ov-wait")).toHaveCount(0);
  await shot(page, "overview_no_ping");
  expect(errors).toEqual([]);
});

test("players: [버그유저] label only on an account whose day-cap hit does not fit its play time (owner 11-02)", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players");
  await expect(page.locator("#tenkeyPlayersTable tr")).toHaveCount(6);  // the app list: the CrazyGames player is on the web list (11-24)
  await expect(page.locator("#tenkeyPlayersTable tr", { hasText: "[버그유저]" })).toHaveCount(1);
  await expect(page.locator("#tenkeyPlayersTable tr", { hasText: "[버그유저]" })).toContainText("의심스러운덕");
  await shot(page, "players_bug_user");
  await page.locator("#tenkeyPlayersTable tr", { hasText: "의심스러운덕" }).locator("a.player-identity-link").click();
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("[버그유저]");
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("하루 부품 상한 도달");
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("말이 안 됨");
  await shot(page, "player_detail_bug_user");
  expect(errors).toEqual([]);
});

test("players: rank guard marks + 랭킹 허용 releases the hold (owner 11-22)", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players");
  const row = page.locator("#tenkeyPlayersTable tr", { hasText: "KeyMaster" });
  await expect(row).toContainText("젬 이상");
  await expect(row).toContainText("매크로 의심");
  await expect(page.locator("#tenkeyPlayersTable tr", { hasText: "매크로 의심" })).toHaveCount(1);
  await row.locator("a.player-identity-link").click();
  const guard = page.locator("#tenkeyPassForm");
  await expect(guard).toContainText("젬 이상 기록 때문에 랭킹에 오르지 않습니다");
  await expect(guard).toContainText("한 번에 젬 500개");
  await expect(guard).toContainText("간격이 똑같은 비율 91%");
  await shot(page, "player_rank_hold", "#tenkeyPassForm");
  await guard.locator("[name=reason]").fill("젬 기록 확인, 정상");
  await guard.locator("button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyPassForm")).toContainText("지금 걸린 랭킹 보류는 없습니다");
  await expect(page.locator("#tenkeyPassForm button")).toHaveCount(0);
  await expect(page.locator("#tenkeyPassForm")).toContainText("풀어 줌");
  expect((await calls(page, "players.ban"))[0].params).toMatchObject({ banned: false, reason: "젬 기록 확인, 정상" });
  expect(errors).toEqual([]);
});

test("players: search, open one, ban with a reason through the confirm dialog", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players");
  await expect(page.locator("#tenkeyPlayersTable tr")).toHaveCount(6);
  await expect(page.locator("#tenkeyPlayerTotal")).toHaveText("6명");
  const platforms = await page.locator('#tenkeyPlayersTable td[data-label="플랫폼"]').allTextContents();
  expect(platforms).toEqual(["Android", "iOS", "Android", "모름", "Windows", "Mac"]);  // the web demo players have their own list (11-24)
  await shot(page, "players");
  await page.locator("#tenkeyPlayerSearch").fill("딸깍");
  await page.locator("#tenkeyPlayerSearchForm button[type=submit]").click();
  await expect(page.locator("#tenkeyPlayersTable tr")).toHaveCount(1);
  await page.locator("#tenkeyPlayersTable a.player-identity-link").click();
  await expect(page.locator("#pageTitle")).toHaveText("플레이어 상세");
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("젬 장부");
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("보드별 최고 기록");
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("Android · 1.0.0 (2)");
  await shot(page, "player_detail");
  await page.locator("#tenkeyBanForm [name=reason]").fill("점수 조작 의심");
  await page.locator("#tenkeyBanForm button[type=submit]").click();
  await expect(page.locator("#confirmDialog")).toBeVisible();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("정지 풀기");
  const ban = (await calls(page, "players.ban"))[0];
  expect(ban.params).toMatchObject({ banned: true, reason: "점수 조작 의심" });
  expect(ban.request_id).toMatch(/^[0-9a-f-]{36}$/);
  expect(errors).toEqual([]);
});

test("crashes page (owner 2026-11-24, client work): build health per app build, newest marked, problems per 100 devices", async ({ page }) => {
  const errors = await open(page, "#/tenkey-crashes");
  const rows = page.locator("#tenkeyBuildHealthTable tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Android 빌드 23");
  await expect(rows.nth(0)).toContainText("최신");
  await expect(rows.nth(0).locator('td[data-label="100대당 문제"]')).toHaveText("0");
  await expect(rows.nth(1).locator('td[data-label="100대당 문제"] .tk-badge')).toHaveAttribute("data-tone", "risk");
  await expect(rows.nth(1).locator('td[data-label="100대당 문제"]')).toHaveText("66.7");
  await expect(rows.nth(1)).not.toContainText("최신");
  await expect(page.locator("#tenkeyBuildHealthTotal")).toHaveText("3개 빌드");
  expect(errors).toEqual([]);
});

test("overview (owner 2026-11-24): store ratings and reviews, the unanswered one links to the store to answer", async ({ page }) => {
  const errors = await open(page);
  const card = page.locator("#tenkeyOverviewCharts .tk-reviews-card");
  await expect(card.locator("h3")).toHaveText("스토어 평점 · 리뷰");
  await expect(card).toContainText("4.38 · 16개 (어제보다 +2)");
  await expect(card).toContainText("대한민국 4.5 (12)");
  const countries = card.locator(".tk-country-table tbody tr");
  await expect(countries.first()).toContainText("대한민국");
  await expect(countries.first().locator('td[data-label="App Store 평점"]')).toContainText("★ 4.50");
  await expect(countries.first().locator('td[data-label="App Store 평점"]')).toContainText("+2");
  await expect(card.locator(".tk-country-table")).toContainText("한국어 (언어)");
  await expect(card.locator(".tk-review")).toHaveCount(2);
  await expect(card.locator(".tk-review").first()).toContainText("튜토리얼이 너무 빨라요");
  await expect(card.locator(".tk-review").first().locator("a.tk-badge")).toHaveAttribute("href", /appstoreconnect\.apple\.com/);
  await expect(card.locator(".tk-review").nth(1)).toContainText("답함");
  // answered too: the store link stays (owner 2026-11-25), Play opens the review itself
  await expect(card.locator(".tk-review").nth(1).locator("a.tk-badge")).toHaveText("스토어에서 보기");
  await expect(card.locator(".tk-review").nth(1).locator("a.tk-badge")).toHaveAttribute("href", /user-feedback\/review-details\?reviewId=g1&corpus=PUBLIC_REVIEWS$/);
  await expect(card).toContainText("답 안 한 리뷰");
  expect(errors).toEqual([]);
});

test("구매·젬 (owner 2026-11-24 night): country store, amount, expected net per purchase; totals by day / week / month", async ({ page }) => {
  const errors = await open(page, "#/tenkey-purchases");
  const first = page.locator("#tenkeyPurchasesTable tr").first();
  await expect(first.locator('td[data-label="스토어 · 나라"]')).toContainText("대한민국");
  await expect(first.locator('td[data-label="결제 금액"]')).toContainText("10,000 KRW");
  await expect(first.locator('td[data-label="예상 순수익"]')).toContainText("€7.00");
  await expect(first.locator('td[data-label="예상 순수익"]')).toContainText("스토어 값");
  await expect(page.locator("#tenkeyPurchasesTable tr").nth(1).locator('td[data-label="예상 순수익"]')).toContainText("예상 (부가세 10%, 수수료 15%)");
  await expect(page.locator("#tenkeyMoneyTable tr")).toHaveCount(2);
  await expect(page.locator("#tenkeyMoneyTable tr").first().locator('td[data-label="순수익 합계"]')).toHaveText("€210.00");
  await expect(page.locator("#tenkeyMoneyFacts")).toContainText("오늘 순수익");
  await page.locator('[data-tk-money-unit="week"]').click();
  await expect.poll(async () => (await calls(page, "money.get")).at(-1)?.params.unit).toBe("week");
  await expect(page.locator("#tenkeyMoneyFacts")).toContainText("이번 주 순수익");
  await expect(page.locator("#tenkeyMoneyFacts")).toContainText("지난주 순수익");
  expect(errors).toEqual([]);
});

test("재무 · 세금 (owner 2026-11-28/29): revenue first (settlement, else 10key estimate), 순이익 ticked = costs off + receipts, Gmail pull, CSV", async ({ page }) => {
  const errors = await open(page, "#/tenkey-tax");
  await expect(page.locator("#pageTitle")).toHaveText("재무 · 세금");
  // revenue by default: Sep from mock settlements (250 + 170; the Sep estimate is not added), Aug from the mock estimate (80)
  await expect(page.locator("#tenkeyTaxSummary article").first()).toContainText("매출");
  await expect(page.locator("#tenkeyTaxSummary article").first()).toContainText("€500.00");
  await expect(page.locator("#tenkeyTaxSummary")).not.toContainText("순이익");
  await expect(page.locator("#tenkeyTaxRev tr", { hasText: "2026-09" })).toContainText("€420.00");
  await expect(page.locator("#tenkeyTaxRev tr", { hasText: "2026-08" })).toContainText("정산 전 추정");
  await expect(page.locator("#tenkeyTaxRev tr").last()).toContainText("2026-08");
  await expect(page.locator("#tenkeyTaxRevHead")).not.toContainText("순이익");
  await expect(page.locator("#tenkeyTaxStores")).toContainText("공개 후 연결");
  await expect(page.locator("#tenkeyTaxExpensePanel")).toBeHidden();
  // 순이익 ticked: costs (the fixed mock plan included) come off, the receipts show
  await page.locator("#tenkeyTaxNetToggle").check();
  await expect(page.locator("#tenkeyTaxSummary article").first()).toContainText("순이익");
  await expect(page.locator("#tenkeyTaxSummary article").first()).toContainText("€-100.00");
  await expect(page.locator("#tenkeyTaxSummary")).toContainText("고정지출 €600.00 포함");
  await expect(page.locator("#tenkeyTaxSummary")).toContainText("1건");
  await expect(page.locator("#tenkeyTaxRevHead")).toContainText("순이익");
  await expect(page.locator("#tenkeyTaxExpensePanel")).toBeVisible();
  await expect(page.locator("#tenkeyTaxExpenses tr")).toHaveCount(2);
  await expect(page.locator('#tenkeyTaxExpenses tr[data-id="11"] [data-tk-tax-fixed]')).toBeChecked();
  await expect(page.locator("#tenkeyTaxFixedCount")).toContainText("고정지출 1건");
  await expect(page.locator("#tenkeyTaxSince")).toHaveValue("2026-09-07");
  // a missing amount typed in, a row marked personal, the fixed mark changed by hand
  const ads = page.locator('#tenkeyTaxExpenses tr[data-id="12"]');
  await ads.locator("[data-tk-tax-amount]").fill("24.5");
  await ads.locator("[data-tk-tax-save]").click();
  await expect.poll(async () => (await calls(page, "tax.expense.set")).at(-1)?.params).toMatchObject({ id: 12, amount: 24.5, currency: "EUR" });
  await page.locator('#tenkeyTaxExpenses tr[data-id="11"] [data-tk-tax-biz]').selectOption("false");
  await expect.poll(async () => (await calls(page, "tax.expense.set")).at(-1)?.params).toMatchObject({ id: 11, business: false });
  await page.locator('#tenkeyTaxExpenses tr[data-id="11"] [data-tk-tax-fixed]').click();  // the fixture does not keep it, so no state check
  await expect.poll(async () => (await calls(page, "tax.expense.set")).at(-1)?.params).toMatchObject({ id: 11, fixed: false });
  // the Gmail pull (Gmail stubbed): one receipt, one personal mail, one login mail -> one row saved
  await page.evaluate(() => {
    const enc = (t) => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, "-").replace(/\//g, "_");
    const mails = {
      a: { from: "Resend <billing@resend.com>", subject: "Your receipt from Resend", text: "Amount paid $20.00\nResend Pro" },
      b: { from: "YouTube <noreply@youtube.com>", subject: "YouTube membership receipt", text: "Total €2.99" },
      c: { from: "Steam <noreply@steampowered.com>", subject: "Steam Guard code", text: "code" },
    };
    window.__gmailQuery = null;
    window.GmailAPI.authorize = async () => true;
    window.GmailAPI.searchMessages = async (q) => { window.__gmailQuery = q; return { messages: Object.keys(mails).map((id) => ({ id })) }; };
    window.GmailAPI.getMessage = async (id) => ({ id, internalDate: String(Date.parse("2026-09-26T10:00:00Z")),
      payload: { mimeType: "text/plain", headers: [{ name: "From", value: mails[id].from }, { name: "Subject", value: mails[id].subject }], body: { data: enc(mails[id].text) } } });
  });
  await page.locator("#tenkeyTaxPull").click();
  await expect.poll(async () => (await calls(page, "tax.expenses.put")).length).toBe(1);
  const put = (await calls(page, "tax.expenses.put"))[0].params;
  expect(put.rows.map((r) => [r.vendor, r.amount, r.currency, r.paid_on])).toEqual([["Resend", 20, "USD", "2026-09-26"]]);
  expect(await page.evaluate(() => window.__gmailQuery)).toContain("after:2026/09/07");
  await expect(page.locator("#tenkeyTaxMessage")).toContainText("영수증 1건");
  // CSV
  const dl = page.waitForEvent("download");
  await page.locator("#tenkeyTaxCsvExpense").click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe("houseduck-2026-비용.csv");
  expect(errors).toEqual([]);
});

test("경제 흐름 (owner 2026-11-24 night): gems / scrap / parts in and out per day and reason, balances", async ({ page }) => {
  const errors = await open(page, "#/tenkey-economy");
  await expect(page.locator("#pageTitle")).toHaveText("경제 흐름");
  await expect(page.locator("#tenkeyEconSummary article").first()).toContainText("800");
  await expect(page.locator("#tenkeyEconSummary")).toContainText("+400");
  await expect(page.locator("#tenkeyEconSummary")).toContainText("스크랩 순증");
  await expect(page.locator("#tenkeyEconChart .tk-econ-col")).toHaveCount(2);
  await expect(page.locator("#tenkeyEconReasons")).toContainText("스토어 구매");
  await expect(page.locator("#tenkeyEconReasons")).toContainText("부활");
  await expect(page.locator("#tenkeyEconBalances")).toContainText("평균 140");
  await page.locator('[data-tk-econ-days="30"]').click();
  await expect.poll(async () => (await calls(page, "economy.get")).at(-1)?.params.days).toBe(30);
  expect(errors).toEqual([]);
});

test("crashes: groups, a group narrows the list, one report shows its trail and Godot log", async ({ page }) => {
  const errors = await open(page, "#/tenkey-crashes");
  await expect(page.locator("#tenkeyCrashGroups tr")).toHaveCount(3);
  await expect(page.locator("#tenkeyCrashTable tr")).toHaveCount(3);
  await expect(page.locator("#tenkeyCrashSummary")).toContainText("발생 횟수");
  await shot(page, "crashes");
  await page.locator('#tenkeyCrashGroups tr[data-tk-group^="handle_crash"]').click();
  await expect(page.locator("#tenkeyCrashTable tr")).toHaveCount(1);
  await page.locator("#tenkeyCrashTable tr").first().click();
  await expect(page.locator("#tenkeyCrashDetail")).toBeVisible();
  await expect(page.locator("#tenkeyCrashDetail .tk-log")).toContainText("Program crashed with signal 11");
  await expect(page.locator("#tenkeyCrashDetail .tk-trail li")).toHaveCount(6);
  await shot(page, "crash_detail", "#tenkeyCrashDetail");
  await page.locator("#tenkeyCrashBy").selectOption("kind");
  await page.locator("#tenkeyCrashFilterForm button[type=submit]").click();
  await expect(page.locator("#tenkeyCrashGroupsTitle")).toHaveText("종류별 묶음");
  expect((await calls(page, "crashes.groups")).at(-1).params.by).toBe("kind");
  expect(errors).toEqual([]);
});

test("notices: Korean only, 21 languages translated and grouped cleanly, pack-13 fill, edit/clear, then end and delete with a reason", async ({ page }) => {
  const errors = await open(page, "#/tenkey-notices");
  let google = () => "ok";
  await fakeGoogle(page, (lang) => google(lang));
  await expect(page.locator("#tenkeyNoticesListing .audit-item")).toHaveCount(4);
  await expect(page.locator('[data-notice-id="4"]')).toContainText("21/21 완료");
  await expect(page.locator('[data-notice-id="3"]')).toContainText("2/21");
  await expect(page.locator('[data-notice-id="2"]')).toContainText("1/21 · 한국어만");
  const form = page.locator("#tenkeyNoticeForm");
  await expect(form.locator("[name=titleEn], [name=bodyEn]")).toHaveCount(0);
  await form.locator("[name=titleKo]").fill("새 키캡 이벤트");
  await form.locator("[name=bodyKo]").fill("이번 주말 2배 이벤트\n놓치지 마세요");
  await form.locator("[name=startsAt]").fill("2026-12-01T10:00");
  await form.locator("[name=endsAt]").fill("2026-12-03T10:00");
  await form.locator("[name=reason]").fill("주말 이벤트 예약");
  const cards = page.locator("#tenkeyNoticePreviews .tenkey-notice-card");
  await expect(cards.first()).toContainText("새 키캡 이벤트");
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("발행할 때 21개 언어 자동 번역");
  await expect(form.locator('[data-counter="titleKo"]')).toHaveText("8 / 80자");

  await page.locator("#tenkeyNoticeTranslate").click();
  await expect(cards).toHaveCount(21);
  await expect(page.locator('#tenkeyNoticePreviews [lang="ja"]')).toContainText("[ja] 새 키캡 이벤트");
  await expect(page.locator('#tenkeyNoticePreviews [lang="zh-TW"]')).toContainText("[zh_TW] 놓치지 마세요");
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("21/21 언어 준비 완료");
  await expect(page.locator("#tenkeyNoticePackGroup")).not.toHaveAttribute("open", "");
  // Per-locale edit & clear
  await page.locator('[data-tr-toggle="en"]').click();
  await page.locator('[data-tr-lang="en"][data-tr-field="title"]').fill("New keycap event");
  await page.locator('[data-tr-toggle="en"]').click();
  await expect(page.locator('#tenkeyNoticePreviews [lang="en"]')).toContainText("직접 고침");
  await expect(page.locator('#tenkeyNoticePreviews [lang="en"] strong')).toHaveText("New keycap event");
  await page.locator("#tenkeyNoticePackGroup > summary").click();
  await expect(page.locator("#tenkeyNoticePackGroup")).toHaveAttribute("open", "");
  await page.locator('[data-tr-clear="tr"]').click();
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("20/21 언어 준비");
  await page.locator("#tenkeyNoticeFillPack").click();
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("21/21 언어 준비 완료");
  expect((await calls(page, "notices.translate")).at(-1).params.langs).toEqual(["tr"]);
  await shot(page, "notices");
  await form.locator("button[type=submit]").click();
  await expect(page.locator("#confirmDialog")).toContainText("예약");
  await expect(page.locator("#confirmDialog")).toContainText("직접 고친 것 1개");
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyNoticesListing .audit-item")).toHaveCount(5);
  const save = (await calls(page, "notices.save"))[0];
  expect(save.params.notice).toMatchObject({ title_ko: "새 키캡 이벤트", body_ko: "이번 주말 2배 이벤트\n놓치지 마세요", starts_at: "2026-12-01T01:00:00.000Z", ends_at: "2026-12-03T01:00:00.000Z" });
  expect(save.params.notice.title_en).toBeUndefined();
  expect(Object.keys(save.params.notice.translations).sort()).toEqual(["ar", "de", "en", "es", "fr", "id", "it", "ja", "nb", "nl", "pl", "pt", "ru", "sv", "th", "tr", "uk", "vi", "zh_CN", "zh_TW"]);
  expect(save.params.notice.translations.en).toEqual({ title: "New keycap event", body: "[en] 이번 주말 2배 이벤트\n[en] 놓치지 마세요" });
  expect(save.request_id).toMatch(/^[0-9a-f-]{36}$/);
  await expect(page.locator('[data-notice-id="5"]')).toContainText("21/21 완료");

  // Publishing straight away translates first; a Korean change after a preview makes the translations old.
  await form.locator("[name=titleKo]").fill("바로 발행");
  await form.locator("[name=bodyKo]").fill("미리보기 없이");
  await form.locator("[name=reason]").fill("바로");
  await form.locator("button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "notices.save")).length).toBe(2);
  expect((await calls(page, "notices.save"))[1].params.notice.translations.fr).toEqual({ title: "[fr] 바로 발행", body: "[fr] 미리보기 없이" });
  expect((await calls(page, "notices.save"))[1].params.notice.translations.nb).toEqual({ title: "[no] 바로 발행", body: "[no] 미리보기 없이" });

  // Fill 13 missing pack languages via server ("미번역 13개국어 채우기", including notice.translate fallback)
  await form.locator("[name=titleKo]").fill("팩 채우기");
  await form.locator("[name=bodyKo]").fill("테스트");
  await page.evaluate(() => { window.__mockNoticeSingularTranslate = true; });
  await page.locator("#tenkeyNoticeFillPack").click();
  await expect(page.locator("#tenkeyNoticePackGroup")).toHaveAttribute("open", "");
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("14/21 언어 준비");
  const packCall = (await calls(page, "notice.translate")).at(-1);
  expect(packCall.params.langs).toEqual(["zh_CN", "it", "nl", "pl", "tr", "ru", "uk", "sv", "nb", "id", "vi", "th", "ar"]);
  await page.evaluate(() => { delete window.__mockNoticeSingularTranslate; });

  await form.locator("[name=titleKo]").fill("예전 제목");
  await form.locator("[name=bodyKo]").fill("본문");
  await page.locator("#tenkeyNoticeTranslate").click();
  await expect(cards).toHaveCount(21);
  await form.locator("[name=titleKo]").fill("새 제목");
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("한국어가 바뀌어");
  await expect(page.locator("#tenkeyNoticePreviews .is-old")).toHaveCount(20);
  await expect(page.locator("[data-tr-toggle]")).toHaveCount(0);
  await expect(page.locator("[data-tr-clear]")).toHaveCount(0);

  // A language the browser cannot get comes from the server; the browser's other languages stay.
  google = (lang) => (lang === "ja" ? "flat" : "ok");
  await page.evaluate(() => {
    const ALL = ["en", "ja", "de", "zh_TW", "fr", "es", "pt", "zh_CN", "it", "nl", "pl", "tr", "ru", "uk", "sv", "nb", "id", "vi", "th", "ar"];
    window.__mockTranslate = (title, body) => Object.fromEntries(ALL.map((l) => [l, { title: `srv ${title}`, body: `srv ${body}` }]));
  });
  await page.locator("#tenkeyNoticeTranslate").click();
  await expect(page.locator('#tenkeyNoticePreviews [lang="ja"] strong')).toHaveText("srv 새 제목");
  await expect(page.locator('#tenkeyNoticePreviews [lang="en"] strong')).toHaveText("[en] 새 제목");
  await page.evaluate(() => { delete window.__mockTranslate; });

  // The browser and the server both failing saves nothing and says so in Korean.
  google = () => "fail";
  await form.locator("[name=titleKo]").fill("둘 다 실패");
  await page.evaluate(() => { window.__mockFailures["notices.translate"] = "notice_translation_unavailable"; });
  await form.locator("[name=reason]").fill("실패 확인");
  await form.locator("button[type=submit]").click();
  await expect(page.locator("#tenkeyNoticeFormMessage")).toContainText("자동 번역 서버가 응답하지 않았습니다");
  expect((await calls(page, "notices.save")).length).toBe(2);
  await page.evaluate(() => { delete window.__mockFailures["notices.translate"]; });

  await page.locator('[data-end-notice="3"]').click();
  await page.locator("#tenkeyReasonInput").fill("업데이트 안내 끝");
  await page.locator("#tenkeyReasonDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "notices.end")).length).toBe(1);
  expect((await calls(page, "notices.end"))[0].params).toMatchObject({ id: 3, reason: "업데이트 안내 끝" });
  await page.locator('[data-delete-notice="1"]').click();
  await page.locator("#tenkeyReasonDialog button[value=cancel]").click();
  expect((await calls(page, "notices.delete")).length).toBe(0);
  // An old notice (English only) shows what it has; the rest is filled on publish.
  await page.locator('[data-edit-notice="3"]').click();
  await expect(form.locator("[name=noticeId]")).toHaveValue("3");
  await expect(page.locator('#tenkeyNoticePreviews [lang="en"]')).toContainText("Update 1.0.0");
  await expect(page.locator("#tenkeyNoticePreviews .is-waiting").first()).toContainText("일본어");
  await expect(page.locator("#tenkeyNoticeTrStatus")).toContainText("2/21 언어 준비");
  expect(errors).toEqual([]);
});

test("purchases, ranking and audit pages render from the server shapes", async ({ page }) => {
  const errors = await open(page, "#/tenkey-purchases");
  await expect(page.locator("#tenkeyPurchasesTable tr")).toHaveCount(4);
  await expect(page.locator('#tenkeyPurchaseSummary [data-tk-summary="refundRate"]')).toHaveText("33.3%");
  await expect(page.locator("#tenkeyGemFacts")).toContainText("광고 제거 보유");
  await expect(page.locator("#tenkeyGemFacts")).toContainText("성장 펀드 보유");
  await shot(page, "purchases");
  await page.evaluate(() => { window.location.hash = "#/tenkey-ranking"; });
  await expect(page.locator("#tenkeyBoardTable tr")).toHaveCount(14);
  await expect(page.locator("#tenkeyBoardTable tr.is-dim")).toHaveCount(1);
  // 더미 랭킹 (owner 2026-12-09): China 3.5M with [더미] chip + Robot skin
  const dummyRow = page.locator("#tenkeyBoardTable tr").first();
  await expect(dummyRow.locator(".tk-dummy-chip")).toHaveText("[더미]");
  await expect(dummyRow.locator(".tk-dummy-chip")).toHaveAttribute("data-tone", "dummy");
  await expect(dummyRow).toContainText("China");
  await expect(dummyRow).toContainText("3,500,000");
  await expect(dummyRow).toContainText("로봇 스킨");
  // 칭호 · 플랫폼 · 빌드 (owner 2026-11-25, admin_board_v2)
  const first = page.locator("#tenkeyBoardTable tr").nth(1);
  await expect(first.locator('td[data-label="칭호"]')).toContainText("로봇 파일럿");
  await expect(first.locator('td[data-label="칭호"]')).toContainText("장착 중 · 보유 2개");
  await expect(first.locator('td[data-label="플랫폼 · 빌드"]')).toContainText("Android · 1.0.0 (23)");
  await expect(first.locator('td[data-label="플랫폼 · 빌드"]')).toContainText("최근 판 Android · 1.0.1 (24)");
  const second = page.locator("#tenkeyBoardTable tr").nth(2);
  await expect(second.locator('td[data-label="칭호"]')).toContainText("장착 안 함 · 보유 1개");
  await expect(second.locator('td[data-label="플랫폼 · 빌드"]')).toContainText("iOS · 1.0.0 (22)");
  await expect(second.locator('td[data-label="플랫폼 · 빌드"]')).toContainText("이 기록의 판 기준");
  await expect(page.locator("#tenkeyBoardTable tr.is-dim td").nth(2)).toHaveText("—");  // a v1-shaped row
  await expect(page.locator("#tenkeyFlaggedTable")).toHaveCount(0);  // no suspicious-runs panel since 2026-10-24
  await shot(page, "ranking");
  await page.locator("#tenkeyBoardSelect").selectOption("all");
  await page.locator("#tenkeyBoardForm button[type=submit]").click();
  await expect.poll(async () => (await calls(page, "ranking.board")).at(-1).params.board).toBe("all");
  await page.evaluate(() => { window.location.hash = "#/tenkey-audit"; });
  await expect(page.locator("#tenkeyAuditList .audit-item")).toHaveCount(3);
  await expect(page.locator("#tenkeyAuditList")).toContainText("플레이어 정지 / 해제");
  await shot(page, "audit");
  await page.evaluate(() => { window.location.hash = "#/tenkey-config"; });
  await expect(page.locator('#tenkeyConfigForm [name="minVersionCode"]')).toHaveValue("1");
  await expect(page.locator('#tenkeyConfigForm [name="latestVersionCode"], #tenkeyConfigForm [name="storeUrlIos"], #tenkeyConfigForm [name="storeUrlAndroid"]')).toHaveCount(0);
  await expect(page.locator("#tenkeyLinkIos")).toHaveText("TestFlight 공개 링크");
  await expect(page.locator("#tenkeyLinkIos")).toHaveAttribute("href", "https://testflight.apple.com/join/EXAMPLE00");
  await expect(page.locator("#tenkeyBuildsAndroid tr")).toHaveCount(2);
  await expect(page.locator("#tenkeyBuildsAndroid .tk-gate.is-blocked")).toHaveCount(0);
  await page.locator('#tenkeyConfigForm [name="minVersionCode"]').fill("3");
  await expect(page.locator("#tenkeyBuildsAndroid tr").nth(1)).toContainText("막힘 · 업데이트 창");
  await shot(page, "config");
  await page.locator('#tenkeyConfigForm [name="reason"]').fill("빌드 3 배포");
  await page.locator("#tenkeyConfigForm button[type=submit]").click();
  await expect(page.locator("#confirmDialog")).toContainText("막히는 빌드: Android 빌드 2 (판 한 사람 8)");
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyConfigMessage")).toContainText("저장했습니다");
  expect((await calls(page, "config.set")).at(-1).params.config).toEqual({ min_version_code: 3, latest_version_code: 3, min_build_ios: 0, latest_build_ios: 0, offline_open: false });
  expect(errors).toEqual([]);
});

test("a server error is shown in Korean without breaking the page", async ({ page }) => {
  await open(page, "#/tenkey-crashes");
  await page.evaluate(() => { window.__mockFailures["crashes.groups"] = "rpc_failed"; });
  await page.locator("#tenkeyCrashFilterForm button[type=submit]").click();
  await expect(page.locator("#tenkeyCrashMessage")).toContainText("서버가 요청을 거부했습니다");
});


test("overview (owner 2026-11-26): the review card is read only after store.get, which is what fetches new store reviews", async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { window.__mockDelay = { "store.get": 300 }; window.__mockCalls.length = 0; window.__mockDone = []; });
  await page.locator("#tenkeyOverviewRefresh").click();
  await expect.poll(() => page.evaluate(() => window.__mockCalls.filter((c) => c.action === "reviews.get").length)).toBeGreaterThan(0);
  const call = await page.evaluate(() => window.__mockCalls.find((c) => c.action === "reviews.get"));
  expect(call.doneBefore).toContain("store.get");
  expect(errors).toEqual([]);
});

test("overview (owner 2026-11-26): 새로 집계 asks store.get to read the stores' reviews and replies now; the timed reload does not", async ({ page }) => {
  const errors = await open(page);
  const first = await page.evaluate(() => window.__mockCalls.find((c) => c.action === "store.get"));
  expect(first.params.reviews).toBeUndefined();
  await page.evaluate(() => { window.__mockCalls.length = 0; });
  await page.locator("#tenkeyOverviewRefresh").click();
  await expect.poll(() => page.evaluate(() => window.__mockCalls.filter((c) => c.action === "store.get").length)).toBeGreaterThan(0);
  const call = await page.evaluate(() => window.__mockCalls.find((c) => c.action === "store.get"));
  expect(call.params).toEqual({ days: 120, reviews: true });
  expect(errors).toEqual([]);
});

test("overview (owner 2026-11-24 launch): the default view counts DAU on the mobile app (Android + iOS), shows itch only as a reference chart and no pre-registration", async ({ page }) => {
  const errors = await open(page);
  const today = page.locator("#tenkeyGlanceToday .tk-glance-card");
  const week = page.locator("#tenkeyGlanceWeek .tk-glance-card");
  await expect(page.locator('[data-tk-platform=""]')).toHaveText("모바일");
  await expect(today).toHaveCount(4);
  await expect(week).toHaveCount(4);
  await expect(today.nth(0).locator(".tk-glance-label")).toHaveText("모바일 DAU");
  await expect(today.nth(1).locator(".tk-glance-label")).toHaveText("새로 설치 (앱)");
  await expect(today.nth(2).locator(".tk-glance-label")).toHaveText("플레이 (앱)");
  const want = await page.evaluate(async () => {
    const all = (await window.ConsoleAPI.postProject("houseduck", "tenkey-admin", { action: "overview.get", params: {} })).data;
    const web = (await window.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action: "overview.web", params: { days: 90 } })).data;
    const dau = (await window.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action: "dau.get", params: { days: 90 } })).data;
    const a = all.series.at(-1), w = web.series.find((r) => r.day === a.day) || {};
    return { days: dau.days.slice(-7), installs: Math.max(0, a.new_installs - (w.new_installs || 0)), runs: Math.max(0, a.runs - (w.runs || 0)) };
  });
  const last = want.days.at(-1);
  await expect(today.nth(0).locator(".tk-glance-value")).toHaveText(`${last.mobile}명`);
  await expect(today.nth(0)).toContainText(`AOS ${last.android} · iOS ${last.ios}`);
  await expect(today.nth(0)).toHaveAttribute("data-tip", new RegExp(`출시 후 ${last.mobile_launch}명 · 테스터 ${last.mobile_tester}명`));
  await expect(today.nth(1).locator(".tk-glance-value")).toHaveText(`${want.installs}명`);
  await expect(today.nth(2).locator(".tk-glance-value")).toHaveText(`${want.runs}판`);
  // 최근 7일 DAU (owner 12-26): returning existing mobile users from prior 7 days (strictly excluding same-day new installs, web demos & pre-launch testers).
  await expect(page.locator("#tenkeyDauTitle")).toHaveText("최근 7일 DAU");
  await expect(page.locator("#tenkeyDauTitle + small")).toContainText("당일 신규");
  const cells = await page.locator("#tenkeyDauWeek .tk-dau-day").evaluateAll((els) => els.map((c) => `${c.querySelector("strong").textContent}|${c.querySelector("span").textContent}`));
  expect(cells).toEqual(want.days.map((d) => (d.mobile_launch === 0 && d.prev7_launch === 0 && d.new_launch === 0
    ? `출시 전|테스터 ${d.mobile_tester}명`
    : d.prev7_launch > 0
      ? `${Math.round(d.ret7_launch / d.prev7_launch * 100)}%|${d.ret7_launch} / ${d.prev7_launch}명`
      : `—|직전 7일 없음`)));
  expect(cells.filter((c) => c.startsWith("출시 전")).length).toBe(4);
  // charts: mobile (DAU + app installs), Android · iOS, itch reference; nothing about pre-registration on the page
  await expect(page.locator("#tenkeyOverviewCharts > .ov-card")).toHaveCount(5);  // + 스토어 평점 · 리뷰
  // 앱 판매 (스토어 보고서): a paid download is a sale the game server never sees; each store says if it is connected
  const store = page.locator("#tenkeyOverviewCharts .tk-store-card");
  await expect(store.locator("h3")).toContainText("앱 판매 (스토어 보고서 + 예상");
  // owner 2026-11-25: 확정 = the store reports only; 예상 = settled days' sales + new nicknames on the days not settled yet.
  // Play: settled 5..3 days back (20 sold), 2 days back pending (30 sold so far, 40 new Android) -> 40, yesterday 10 new -> 10: 70
  const g = store.locator('[data-store="google"]');
  await expect(g.locator(".tk-store-est")).toHaveText("70건");
  await expect(g).toContainText("확정 50건 · ");
  await expect(g).toContainText("까지 보고서");
  await expect(g).toContainText("보고서 대기 · 그동안 새 Android 유저 50명");
  await expect(g).toContainText("출시 후 새 Android 유저 70명 (닉네임 기준)");
  // App Store: no key, nothing settled: the estimate is the new iOS nicknames (10 + 20 + 30)
  const a = store.locator('[data-store="apple"]');
  await expect(a.locator(".tk-store-est")).toHaveText("60건");
  await expect(a).toContainText("App Store Connect API 키");
  await expect(store.locator('[data-store="all"] .tk-store-est')).toHaveText("130건");
  await expect(store.locator('[data-store="all"]')).toContainText("확정 50건 · 새 유저 130명");
  await expect(store).toContainText("예상 (보고서 대기)");
  await expect(store.locator(".ov-col")).toHaveCount(7);
  await expect(week.nth(2).locator(".tk-glance-label")).toHaveText("인앱 결제");
  await expect(today.nth(1)).toContainText("판매 수 아님");
  await expect(page.locator("#tenkeyOverviewCharts")).toContainText("모바일 DAU Android · iOS");
  await expect(page.locator("#tenkeyOverviewCharts .tk-web-card")).toContainText("참고용");
  await expect(page.locator("#tenkeyOverviewCharts .ov-line")).toHaveCount(2);
  await expect(page.locator("#tenkeyOverview")).not.toContainText("사전예약");
  expect((await calls(page, "prereg.get")).length).toBe(0);
  // 1일 / 3일 / 7일: unique mobile accounts in exactly that window against the N days before; next-day return on mobile accounts.
  await expect(page.locator('[data-tk-compare="d1"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#tenkeyGlanceWeekTitle")).toHaveText("최근 1일");
  await expect(week.nth(0).locator(".tk-glance-label")).toHaveText("모바일 플레이어 (1일)");
  await expect(week.nth(0).locator(".tk-glance-value")).toHaveText(`${last.mobile}명`);
  await expect(week.nth(0)).toContainText("앞 1일과 같음");
  await expect(week.nth(3).locator(".tk-glance-value")).toHaveText("50%");
  await expect(week.nth(3)).toContainText("모바일 1/2명");
  await page.locator('[data-tk-compare="d3"]').click();
  await expect(page.locator("#tenkeyGlanceWeekTitle")).toHaveText("최근 3일");
  await expect(week.nth(0).locator(".tk-glance-value")).toHaveText(`${last.u3_mobile}명`);
  await expect(week.nth(0)).toContainText("앞 3일보다 3명 많음");
  await expect(week.nth(3)).toContainText("모바일 3/6명");
  await page.locator('[data-tk-compare="w"]').click();
  await expect(page.locator("#tenkeyGlanceWeekTitle")).toHaveText("최근 7일");
  await expect(week.nth(0).locator(".tk-glance-value")).toHaveText(`${last.u7_mobile}명`);
  await expect(week.nth(0)).toContainText("앞 7일보다 7명 많음");
  await page.locator('[data-tk-compare="d1"]').click();
  await shot(page, "overview_split");
  expect(errors).toEqual([]);
});

test("제보 page: the players' 1:1 inquiry texts with their reply email, newest first; the YouTube link form; 재방문 opens its own page", async ({ page }) => {
  const MOCK = "\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{if(fn===\"tenkey-console-stats\"&&b.action===\"reports.list\"){window.__reportCalls=(window.__reportCalls||[]).concat([b.params]);return {ok:true,data:b.params.days===1?{total:0,rows:[]}:{total:2,rows:[{receipt:\"a1b2c3d4\",submitted_at:\"2026-11-05T11:00:00Z\",body:\"<b>보스</b>에서 멈춤\\n두 줄\",meta:{version:\"1.0.3\",build:\"41\",platform:\"android\",device:\"SM-S918B\",locale:\"ko\"},email:\"fan+tk@example.com\",status:\"open\",player_id:\"11111111-1111-4111-8111-111111111111\",display_name:\"딸깍왕\",public_id:\"TK7Q2\"},{receipt:\"ffff0000\",submitted_at:\"2026-11-04T09:00:00Z\",body:\"text\",meta:{locale:\"ja\"},status:\"open\",player_id:null}]}};}return real(pj,fn,b);};})();";
  const errors = await open(page, "#/tenkey-reports", MOCK);
  await expect(page.locator("#tenkeyReportsView")).toBeVisible();
  await expect(page.locator("#pageTitle")).toHaveText("1대1 문의");
  const rows = page.locator("#tenkeyReportTable tr");
  await expect(rows).toHaveCount(2);
  await expect(page.locator("#tenkeyReportTotal")).toHaveText("2건");
  await expect(rows.nth(0)).toContainText("<b>보스</b>에서 멈춤");
  await expect(rows.nth(0).locator("b")).toHaveCount(0);
  await expect(rows.nth(0)).toContainText("v1.0.3 · 빌드 41");
  await expect(rows.nth(0)).toContainText("Android · SM-S918B");
  await expect(rows.nth(0)).toContainText("a1b2c3d4");
  await expect(rows.nth(0).locator('a[href="#/tenkey-players/11111111-1111-4111-8111-111111111111"]')).toHaveText("딸깍왕");
  await expect(rows.nth(0).locator('a[href="mailto:fan+tk@example.com"]')).toHaveText("fan+tk@example.com");
  await expect(rows.nth(0).locator("[data-copy-email]")).toHaveText("복사");
  await expect(rows.nth(1)).toContainText("없음 (이전 빌드)");
  await expect(rows.nth(1)).toContainText("일본어");
  await expect(rows.nth(1)).toContainText("플레이어 기록 없음");
  await page.locator("#tenkeyReportDays").selectOption("1");
  await expect(page.locator("#tenkeyReportTable")).toContainText("최근 1일 동안 들어온 제보가 없습니다.");
  expect(await page.evaluate(() => window.__reportCalls.map((p) => p.days))).toEqual([7, 1]);
  await shot(page, "reports");
  await page.evaluate(() => { window.location.hash = "#/tenkey-retention"; });
  await expect(page.locator('[data-route="tenkey-retention"]')).toBeVisible();
  await expect(page.locator("#pageTitle")).toHaveText("재방문");
  expect(errors).toEqual([]);
});

// Owner 2026-11-24: five links in one panel; CONTACT's YouTube row now uses links.set with id=community.
test("제보 page: the common links panel saves a CONTACT Short with a reason and resets it", async ({ page }) => {
  const MOCK = "\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{if(fn===\"tenkey-console-stats\"&&b.action===\"reports.list\")return {ok:true,data:{total:0,rows:[]}};return real(pj,fn,b);};})();";
  const errors = await open(page, "#/tenkey-reports", MOCK);
  const form = page.locator("#tenkeyCommunityForm");
  await expect(form).toBeVisible();
  await expect(page.locator('[data-outside-link]:not([data-outside-link^="community_"])')).toHaveCount(5);
  await expect(page.locator("#tenkeyCommunityCurrent")).toHaveText("https://www.youtube.com/@Sergeant_Houseduck");
  await expect(page.locator("#tenkeyCommunityNote")).toContainText("기본값");
  await form.locator("[name=url]").fill("https://evil.example/watch?v=1");
  await form.locator("[name=reason]").fill("test");
  await form.locator('button[value="save"]').click();
  await expect(page.locator("#tenkeyCommunityFormMessage")).toContainText("허용된 https 주소");
  expect(await page.evaluate(() => window.__mockCalls.filter((c) => c.action === "links.set").length)).toBe(0);
  await form.locator("[name=url]").fill("https://www.youtube.com/shorts/abc123");
  await form.locator("[name=reason]").fill("출시 쇼츠");
  await form.locator('button[value="save"]').click();
  await expect(page.locator("#confirmDialog")).toContainText("https://www.youtube.com/shorts/abc123");
  await expect(page.locator("#confirmDialog")).toContainText("출시 쇼츠");
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyCommunityCurrent")).toHaveText("https://www.youtube.com/shorts/abc123");
  const saved = await page.evaluate(() => window.__mockCalls.filter((c) => c.action === "links.set"));
  expect(saved.length).toBe(1);
  expect(saved[0].params).toEqual({ id: "community", url: "https://www.youtube.com/shorts/abc123", reason: "출시 쇼츠" });
  expect(saved[0].request_id).toMatch(/^[0-9a-f-]{36}$/);
  await form.locator("[name=url]").fill("");
  await form.locator("[name=reason]").fill("기본으로");
  await form.locator('button[value="reset"]').click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyCommunityNote")).toContainText("기본값");
  await shot(page, "reports_youtube");
  expect(errors).toEqual([]);
});

test("the long 10KEY menu scrolls when the window is short: desktop sidebar up and down, phone bar sideways; log out stays visible", async ({ page }) => {
  const phone = test.info().project.name.startsWith("mobile");
  if (!phone) await page.setViewportSize({ width: 1280, height: 620 });
  const errors = await open(page);
  const nav = page.locator("#tenkeyNav");
  const last = page.locator('#tenkeyNav a[data-page="tenkey-audit"]');
  const size = await nav.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }));
  if (phone) {
    expect(size.sw).toBeGreaterThan(size.cw);
    const box = await nav.boundingBox();
    expect(box.height).toBeLessThan(80);
  } else {
    expect(size.sh).toBeGreaterThan(size.ch);
    await expect(page.locator("#logoutButton")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 || getComputedStyle(document.querySelector(".console-sidebar")).position === "sticky")).toBe(true);
  }
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await shot(page, "nav-scrolled");
  await last.click();
  await expect(page.locator("#pageTitle")).toHaveText("감사 기록");
  expect(errors).toEqual([]);
});

// con-audit 2026-11-12: the shapes below are what the live server answers (admin_retention_v2 / admin_players_list_v2 /
// admin_player_data_v2, drafts 20261112190000). The old page showed "아직 기록된 첫 행동이 없습니다" and an empty churn list
// because the app-sent tables are empty until the privacy-gated collection is switched on.
// tenkey-console-stats too: the player list reads from there since 2026-11-24 (players.list, admin_players_list_v3)
const stub = (fn) => `\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{if(fn==="tenkey-admin"||(fn==="tenkey-console-stats"&&b&&b.action==="players.list")){const r=(${fn})(b);if(r!==undefined)return {ok:true,data:r};}return real(pj,fn,b);};})();`;

test("재방문 page: first actions and resting accounts come from the server's own records; steps only the app can report say so", async ({ page }) => {
  const MOCK = stub(`(b)=>{
    if(b.action==="retention.accounts")return {ok:true,days:30,today:"2026-11-12",rows:[]};
    if(b.action!=="retention.get")return undefined;
    const step=(milestone,players,extra)=>({milestone,players,rate:players==null?null:players/100,drop_from_previous:null,pending:players==null,...extra});
    return {ok:true,days:30,build:null,source:"server",client_on:false,client_rows:0,cohorts:[{first_day:"2026-11-10",build:null,platform:"web_itch",store_country:null,players:100,d1:20,d1_rate:0.2,d3:10,d3_rate:0.1,d7:null,d7_rate:null,d14:0,d14_rate:null,d30:0,d30_rate:null}],
      funnel:[step("game_opened",100),step("name_set",100,{drop_from_previous:0}),step("first_run_started",null),step("first_run_ended",72,{drop_from_previous:28}),step("run_2",40,{drop_from_previous:32}),step("level_5",12),step("first_robot",3),step("ranking_entry",8),step("tab_shop",null)],
      churn_3:[{player_id:"a1111111-1111-4111-8111-111111111111",last_seen_at:"2026-11-05T10:00:00+00:00",last_day:"2026-11-05",current_streak:3,last_screen:null,last_run_level:6,last_run_cause:"battery",runs_7d:4,sessions_7d:3,active_days:3,crashes_30d:null,hitches_30d:null,first_day_minutes:null}],
      churn_7:[],churn_3_total:287,churn_7_total:250};
  }`);
  const errors = await open(page, "#/tenkey-retention", MOCK);
  const funnel = page.locator("#tenkeyRetentionFunnel");
  await expect(funnel).toContainText("서버가 이미 가진 기록");
  await expect(funnel).not.toContainText("아직 기록된 첫 행동이 없습니다");
  await expect(funnel.locator(".tk-funnel-row")).toHaveCount(9);
  await expect(funnel.locator(".tk-funnel-row").nth(3)).toContainText("72명");
  await expect(funnel.locator(".tk-funnel-row").nth(3)).toContainText("첫 판 종료");
  await expect(funnel.locator(".tk-funnel-row").nth(6)).toContainText("첫 로봇 변신");
  await expect(funnel.locator(".tk-funnel-row.is-pending")).toHaveCount(2);
  await expect(funnel.locator(".tk-funnel-row.is-pending").first()).toContainText("앱이 보내야 알 수 있음");
  const churn = page.locator("#tenkeyRetentionChurn");
  await expect(churn.locator("tbody tr")).toHaveCount(1);
  await expect(churn).toContainText("전체 287명");
  await expect(churn).toContainText("앱 수집이 켜진 뒤부터");
  await expect(churn.locator("tbody tr")).toContainText("Lv 6");
  await expect(page.locator("#tenkeyRetentionCohorts")).toContainText("미기록");
  await page.locator('[data-retention-churn-days="7"]').click();
  await expect(churn).toContainText("7일 넘은 계정이 없습니다");
  await shot(page, "retention_audit");
  expect(errors).toEqual([]);
});

test("플레이어 page: platform says where it was read from, 모름 only when unknown, and the age band has three plain states", async ({ page }) => {
  const MOCK = stub(`(b)=>{
    if(b.action!=="players.list")return undefined;
    const row=(id,name,platform,platform_source,age_state,age_band,provider="supabase")=>({id,name,nickname:name,provider,platform,platform_source,age_state,age_band,created_at:"2026-11-01T09:00:00+00:00",last_seen_at:"2026-11-11T09:00:00+00:00",best_score:100,best_level:6,banned:false,runs_stored:1,store_country:"",god_mode:false});
    return {ok:true,total:5,rows:[
      row("a1111111-1111-4111-8111-111111111111","앱18","android","run","given",18),
      row("b2222222-2222-4222-8222-222222222222","앱미등록","ios","login","unregistered",null),
      row("c3333333-3333-4333-8333-333333333333","웹손님","web_itch","run","not_asked",null),
      row("d4444444-4444-4444-8444-444444444444","포털","web_crazygames","login","not_asked",null,"crazygames"),
      row("e5555555-5555-4555-8555-555555555555","모름씨","unknown","none","unknown",null)]};
  }`);
  const errors = await open(page, "#/tenkey-players", MOCK);
  const rows = page.locator("#tenkeyPlayersTable tr");
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0).locator('td[data-label="플랫폼"]')).toContainText("Android");
  await expect(rows.nth(0).locator('td[data-label="플랫폼"]')).toContainText("판 기록 기준");
  await expect(rows.nth(0).locator('td[data-label="나이대"]')).toHaveText("18세 이상");
  await expect(rows.nth(1).locator('td[data-label="나이대"]')).toContainText("미등록");
  await expect(rows.nth(1).locator('td[data-label="나이대"]')).toContainText("앱이 상점에서 묻는데 답이 없음");
  await expect(rows.nth(2).locator('td[data-label="플랫폼"]')).toContainText("웹 · itch.io");
  await expect(rows.nth(2).locator('td[data-label="나이대"]')).toContainText("수집 안 함");
  await expect(rows.nth(3).locator('td[data-label="나이대"]')).toContainText("웹은 나이를 묻지 않음");
  await expect(rows.nth(4).locator('td[data-label="플랫폼"]')).toContainText("모름");
  await expect(rows.nth(4).locator('td[data-label="플랫폼"]')).toContainText("판·로그인 기록이 없어 알 수 없음");
  await expect(rows.nth(4).locator('td[data-label="나이대"]')).toContainText("플랫폼을 몰라 구분 못 함");
  await expect(page.locator("#tenkeyPlayerPlatform option[value=unknown]")).toHaveText("모름");
  await shot(page, "players_platform_age");
  expect(errors).toEqual([]);
});

test("플레이어 page (owner 2026-11-24): app players first, the web demo players as their own list; both open the same player page", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players");
  const rows = page.locator("#tenkeyPlayersTable tr");
  await expect(page.locator('[data-tk-plist="app"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#tenkeyPlayerListTitle")).toHaveText("앱 플레이어");
  await expect.poll(async () => (await calls(page, "players.list")).at(-1)?.params.platform).toBe("app");
  await expect(rows.first()).toBeVisible();
  await expect(page.locator('#tenkeyPlayersTable td[data-label="플랫폼"]', { hasText: "웹" })).toHaveCount(0);
  await expect(page.locator("#tenkeyPlayerPlatform option[value=web]")).toHaveCount(0);
  await expect(page.locator("#tenkeyPlayerPlatform option[value=web_itch]")).toHaveCount(0);
  await page.locator('[data-tk-plist="web"]').click();
  await expect.poll(async () => (await calls(page, "players.list")).at(-1)?.params.platform).toBe("web");
  await expect(page.locator("#tenkeyPlayerListTitle")).toHaveText("웹 데모 플레이어");
  await expect(page.locator("#tenkeyPlayerListNote")).toContainText("데모 플레이어");
  await expect(page.locator("#tenkeyPlayerPlatformField")).toBeVisible();
  await expect(page.locator("#tenkeyPlayerPlatform option[value=web_itch]")).toHaveCount(1);
  await expect(page.locator("#tenkeyPlayerPlatform option[value=web_nekoland]")).toHaveCount(1);
  await expect(page.locator("#tenkeyPlayerPlatform option[value=web_gamepix]")).toHaveCount(1);
  await expect(rows.first().locator('td[data-label="플랫폼"]')).toContainText("웹");
  await page.locator("#tenkeyPlayerPlatform").selectOption("web_itch");
  await page.locator("#tenkeyPlayerSearchForm button[type=submit]").click();
  await expect.poll(async () => (await calls(page, "players.list")).at(-1)?.params.platform).toBe("web_itch");
  await page.locator('[data-tk-plist="app"]').click();
  await expect(page.locator("#tenkeyPlayerPlatformField")).toBeVisible();
  expect(errors).toEqual([]);
});

test("플레이어 상세: first actions from the server list, platform with its source, age state; finalized web account hides mobile ad-free controls", async ({ page }) => {
  const MOCK = stub(`(b)=>{
    if(b.action!=="players.facts")return undefined;
    return {ok:true,platform:{value:"web_itch",source:"run"},age_state:"not_asked",client_info:null,balance_runs:[],
      retention:{source:"server",first_day:"2026-11-01",last_seen_at:"2026-11-10T08:00:00+00:00",current_streak:2,active_days:3,
        milestones:[{id:"game_opened",reached_at:"2026-11-01T09:00:00+00:00"},{id:"first_run_ended",reached_at:"2026-11-01T09:20:00+00:00"},{id:"level_5",reached_at:"2026-11-02T09:20:00+00:00"}]}};
  }`);
  const errors = await open(page, "#/tenkey-players/a1111111-1111-4111-8111-111111111111", MOCK);
  const detail = page.locator("#tenkeyPlayerDetail");
  await expect(detail).toContainText("서버가 가진 기록");
  await expect(detail).toContainText("Lv 5 도달");
  await expect(detail).toContainText("첫 판 종료");
  await expect(detail).not.toContainText("아직 기록된 첫 행동이 없습니다");
  await expect(detail).toContainText("접속한 날 수");
  await expect(detail).toContainText("웹 · itch.io (판 기록 기준)");
  await expect(detail).toContainText("수집 안 함 · 웹은 나이를 묻지 않음");
  await expect(page.locator("#tenkeyAdFreeForm")).toHaveCount(0);
  await expect(detail).not.toContainText("광고 상태");
  await expect(detail.locator('.tk-unlock-row[data-step="demo_full"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("1.0.3: ranking tabs (normal/hard/racing, legacy/month/quarter), config switches & free_sale, mobile ad-free & 1.0.3 player details, 21-lang mail, analytics live panels", async ({ page }) => {
  const errors = await open(page, "#/tenkey-ranking");
  await page.locator("#tenkeyBoardCustom").fill("legacy");
  await page.locator("#tenkeyBoardForm button[type=submit]").click();
  await expect.poll(async () => (await calls(page, "ranking.board")).at(-1)?.params.board).toBe("legacy");
  await page.locator('[data-tk-rank-tab="hard"]').click();
  await expect.poll(async () => (await calls(page, "ranking.board")).at(-1)?.params).toMatchObject({ board: "legacy", mode: "hard" });
  await page.locator('[data-tk-rank-tab="race"]').click();
  await expect(page.locator("#tenkeyRaceTable tr")).toHaveCount(2);
  await expect(page.locator("#tenkeyRaceTable")).toContainText("1:34.321");
  await expect(page.locator("#tenkeyRaceTable")).toContainText("180");

  // Config: split Android/iOS free_event + switches.set (incl. bug_swat_open) + dummy_trick + audit summary
  await page.evaluate(() => { window.location.hash = "#/tenkey-config"; });
  await page.locator('#tenkeyFreeSaleForm [name="freeSaleIos"]').check();
  await page.locator('#tenkeyFreeSaleForm [name="reason"]').fill("iOS 무료 이벤트 테스트");
  await page.locator("#tenkeyFreeSaleForm button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "free_event.set")).length).toBe(1);
  await expect(page.locator("#tenkeyFreeIosState")).toContainText("무료 세일");
  await page.locator('#tenkeySwitchesForm [name="hard_open"]').check();
  await page.locator('#tenkeySwitchesForm [name="bug_swat_open"]').check();
  await page.locator('#tenkeySwitchesForm [name="reason"]').fill("하드·고양이 앞발 공개");
  await page.locator("#tenkeySwitchesForm button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "switches.set")).at(-1)?.params.switches).toEqual({
    race_open_103: true, race_open: false, hard_open: true, hard_sale_open: false, bug_swat_open: true, iap_open: true,
  });
  // 1.0.6+ remote hotfix & kill-switch form
  await page.locator('#tenkeyHotfixForm [name="hf_dis_gacha_50x"]').check();
  await page.locator('#tenkeyHotfixForm [name="hf_gpu_safe"]').fill("adreno (tm) 8");
  await page.locator('#tenkeyHotfixForm [name="hf_tier_android"]').selectOption("mid");
  await page.locator('#tenkeyHotfixForm [name="hf_banner_ko"]').fill("임시 점검 안내");
  await page.locator('#tenkeyHotfixForm [name="reason"]').fill("1.0.6 핫픽스 테스트");
  await page.locator("#tenkeyHotfixForm button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "hotfix.set")).at(-1)?.params.hotfix).toMatchObject({
    disabled_features: ["gacha_50x"],
    gpu_safe_prefixes: ["adreno (tm) 8"],
    max_tier_android: "mid",
    banner: { ko: "임시 점검 안내" },
  });
  await expect(page.locator("#tenkeyHotfixState")).toContainText("활성 항목 4개");
  // Auto dummy trickle settings
  await expect(page.locator("#tenkeyDummyTrickStats")).toContainText("b2026-12-20");
  await page.locator('#tenkeyDummyTrickForm [name="per_tick"]').fill("3");
  await page.locator('#tenkeyDummyTrickForm [name="reason"]').fill("더미 속도 조정");
  await page.locator("#tenkeyDummyTrickForm button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "dummy_trick.set")).at(-1)?.params.per_tick).toBe(3);

  // Mobile player detail: 1.0.4/1.0.5 metrics + mobile ad-free toggle + bug_swat unlock step
  await page.evaluate(() => { window.location.hash = "#/tenkey-players/a1111111-1111-4111-8111-111111111111"; });
  const detail = page.locator("#tenkeyPlayerDetail");
  await expect(detail).toContainText("1:34.321");
  await expect(detail).toContainText("2 / 3장");
  await expect(detail).toContainText("9 / 30일");
  await expect(detail).toContainText("케이스 · 아노다이징 네이비");
  await expect(detail).toContainText("일반 3회 미스 · 고급 7회 미스");
  await expect(detail).toContainText("성장 펀드 보유");
  await expect(detail.locator('.tk-unlock-row[data-step="bug_swat"]')).toBeVisible();
  const adForm = page.locator("#tenkeyAdFreeForm");
  await expect(adForm).toBeVisible();
  await adForm.locator('[name="reason"]').fill("광고 테스트");
  await adForm.locator("button[type=submit]").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "player.ad_free")).at(-1)?.params).toMatchObject({ ad_free: false });

  // Audit summary renders all new actions cleanly
  await page.evaluate(() => { window.location.hash = "#/tenkey-audit"; });
  await expect(page.locator("#tenkeyAuditList")).toContainText("플랫폼별 무료·광고 스위치 변경");
  await expect(page.locator("#tenkeyAuditList")).toContainText("전역 기능 스위치 변경");
  await expect(page.locator("#tenkeyAuditList")).toContainText("1.0.6+ 원격 긴급 핫픽스 변경");
  await expect(page.locator("#tenkeyAuditList")).toContainText("자동 더미 랭킹 설정 변경");
  await expect(page.locator("#tenkeyAuditList")).toContainText("플레이어 광고 제거 권한 변경");

  // Mail: extra 19 languages auto-translate & send
  await page.evaluate(() => { window.location.hash = "#/tenkey-mail"; });
  await fakeGoogle(page, () => "ok");
  await page.locator('#tenkeyMailForm [name="target"]').fill("딸깍덕");
  await page.locator('#tenkeyMailForm [name="titleKo"]').fill("레이싱 오픈 선물");
  await page.locator('#tenkeyMailForm [name="bodyKo"]').fill("선물을 드립니다.");
  await page.locator('#tenkeyMailForm [name="reason"]').fill("오픈 기념");
  await page.locator("#tenkeyMailMoreLangs > summary").click();
  await page.locator("#tenkeyMailAutoTranslate").click();
  await expect(page.locator('#tenkeyMailExtraGrid [data-mail-tr-lang="ja"][data-mail-tr-field="title"]')).toHaveValue("[ja] 레이싱 오픈 선물");
  await expect(page.locator('#tenkeyMailExtraGrid [data-mail-tr-lang="nb"][data-mail-tr-field="title"]')).toHaveValue("[no] 레이싱 오픈 선물");
  await page.locator('#tenkeyMailForm button[type="submit"]').click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect.poll(async () => (await calls(page, "mail.send")).length).toBe(1);
  expect(Object.keys((await calls(page, "mail.send"))[0].params.title_i18n).length).toBe(21);

  // Analytics 1.0.3 panels: locale_roi, vip_funnel + gacha_funnel pity/encore, and race.board unknown_action fallback
  const LIVE_STATS = `\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{const r=await real(pj,fn,b);if(fn==="tenkey-admin"&&b.action==="overview.get"&&r?.data){r.data.locale_roi=[{locale:"tr",dau:120,d1:42,d7:18,payers:6,arpu:1.45,crashes:1}];}if(fn==="tenkey-console-stats"&&b.action==="economy.get"&&r?.data){r.data.vip_funnel={starter_buyers:50,vip_buyers:15,active_subs:12,completed_30d:2,claim_curve:[{day:1,claims:15,rate:100}]};r.data.gacha_funnel={open_1:30,open_10:70,free:20,gem:80,basic:60,rare:40,pity_hits:5,encore_hits:2};}return r;};})();`;
  const errors2 = await open(page, "#/tenkey-overview", LIVE_STATS);
  await page.locator("#tenkeyOverviewMore summary").click();
  await expect(page.locator("#tenkeyOverviewLocaleRoi")).toContainText("라이브 · 최근 90일");
  await expect(page.locator("#tenkeyOverviewLocaleRoi")).toContainText("튀르키예어");
  await page.evaluate(() => { window.location.hash = "#/tenkey-economy"; });
  await expect(page.locator("#tenkeyEconVipGacha")).toContainText("라이브");
  await expect(page.locator("#tenkeyEconVipGacha")).toContainText("천장 발동 5회");
  await expect(page.locator("#tenkeyEconVipGacha")).toContainText("앙코르 2회");

  // Revenue hub: monetization summary + Senior PD 21-tier pricing canon
  await page.evaluate(() => { window.location.hash = "#/tenkey-purchases"; });
  await expect(page.locator("#tenkeyMonetizationPanel")).toContainText("Android 영구 무료 + AdMob/IAP");
  await expect(page.locator("#tenkeyMonetizationPanel")).toContainText("723명");
  await expect(page.locator("#tenkeyMonetizationPanel")).toContainText("성장 펀드");
  await expect(page.locator("#tenkeyPurchasesTable tr")).toHaveCount(4);
  await page.locator("#tenkeyPricingCanon > summary").scrollIntoViewIfNeeded();
  await page.locator("#tenkeyPricingCanon > summary").click();
  await expect(page.locator("#tenkeyPricingCanonBody")).toContainText("₩150,000");
  await expect(page.locator("#tenkeyPricingCanonBody")).toContainText("보석 15,000개");

  // Graceful fallback when Track 10A race.board is not deployed yet
  const errors3 = await open(page, "#/tenkey-ranking", "window.__mockNoRaceBoard=true;");
  await page.locator('[data-tk-rank-tab="race"]').click();
  await expect(page.locator("#tenkeyRaceTable")).toContainText("아직 배포되지 않았습니다");
  expect([...errors, ...errors2, ...errors3]).toEqual([]);
});

test("overview (owner 2026-12-09): PUR/CPI/ROAS/AIO/AEO KPI cards, plain Korean copy, status chips, and localStorage persistence", async ({ page }) => {
  const errors = await open(page);
  const grid = page.locator("#tenkeyGrowthGrid");
  const cards = grid.locator(".tk-growth-card");
  await expect(cards).toHaveCount(5);

  // Default state: PUR computed live from overview data; CPI/ROAS/AIO/AEO honestly show 측정 전
  const pur = grid.locator('[data-kpi="pur"]');
  const cpi = grid.locator('[data-kpi="cpi"]');
  const roas = grid.locator('[data-kpi="roas"]');
  const aio = grid.locator('[data-kpi="aio"]');
  const aeo = grid.locator('[data-kpi="aeo"]');

  await expect(pur.locator(".tk-growth-code")).toHaveText("PUR");
  await expect(pur.locator(".tk-growth-explain")).toContainText("인앱·유료 결제한 비율");
  await expect(pur.locator(".tk-growth-value")).toContainText("%");
  await expect(pur.locator(".tk-kpi-chip")).toHaveText("보통");

  for (const [card, code] of [[cpi, "CPI"], [roas, "ROAS"], [aio, "AIO"], [aeo, "AEO"]]) {
    await expect(card.locator(".tk-growth-code")).toHaveText(code);
    await expect(card.locator(".tk-kpi-chip")).toHaveText("측정 전");
    await expect(card.locator(".tk-growth-bench")).toContainText("기준:");
  }

  // Open collapsible drawer, enter synthetic values, apply & verify live CPI + ROAS (against fixture €400 gross) + AIO + AEO
  await page.locator("#tenkeyGrowthInputToggle").click();
  await expect(page.locator("#tenkeyGrowthDrawer")).toBeVisible();
  await page.locator("#tkGrowthAdSpend").fill("200");
  await page.locator("#tkGrowthAdInstalls").fill("160");
  await page.locator("#tkGrowthAioChecked").fill("10");
  await page.locator("#tkGrowthAioCited").fill("4");
  await page.locator("#tkGrowthAeoChecked").fill("10");
  await page.locator("#tkGrowthAeoCited").fill("2");
  await page.locator('#tenkeyGrowthDrawer button[type="submit"]').click();

  await expect(cpi.locator(".tk-growth-value")).toHaveText("€1.25");
  await expect(cpi.locator(".tk-kpi-chip")).toHaveText("좋음");
  await expect(roas.locator(".tk-growth-value")).toHaveText("200%");
  await expect(roas.locator(".tk-kpi-chip")).toHaveText("좋음");
  await expect(aio.locator(".tk-growth-value")).toHaveText("40.0%");
  await expect(aio.locator(".tk-kpi-chip")).toHaveText("좋음");
  await expect(aeo.locator(".tk-growth-value")).toHaveText("20.0%");
  await expect(aeo.locator(".tk-kpi-chip")).toHaveText("보통");

  // Reload and confirm localStorage persistence keeps computed chips & values
  await page.reload();
  await page.locator("#projectTenkey").click();
  await expect(cpi.locator(".tk-growth-value")).toHaveText("€1.25");
  await expect(roas.locator(".tk-growth-value")).toHaveText("200%");
  await expect(aio.locator(".tk-growth-value")).toHaveText("40.0%");
  await expect(aeo.locator(".tk-growth-value")).toHaveText("20.0%");

  // Zero horizontal overflow check
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  // Reset restores 측정 전 cleanly
  await page.locator("#tenkeyGrowthInputToggle").click();
  await page.locator("#tenkeyGrowthReset").click();
  await expect(cpi.locator(".tk-kpi-chip")).toHaveText("측정 전");
  await expect(roas.locator(".tk-kpi-chip")).toHaveText("측정 전");
  await expect(aio.locator(".tk-kpi-chip")).toHaveText("측정 전");
  await expect(aeo.locator(".tk-kpi-chip")).toHaveText("측정 전");
  expect(errors).toEqual([]);
});

test("더미 랭킹 (owner 2026-12-09): [더미] chip, inline CRUD on ranking board, dummy players tab & detail editor", async ({ page }) => {
  const errors = await open(page, "#/tenkey-ranking");

  // 1. China 3.5M Robot dummy appears #1 with [더미] chip
  const chinaRow = page.locator('#tenkeyBoardTable tr[data-board-player="99999999-9999-4999-8999-999999999999"]');
  await expect(chinaRow).toBeVisible();
  await expect(chinaRow.locator(".tk-dummy-chip")).toHaveText("[더미]");
  await expect(chinaRow).toContainText("3,500,000");
  await expect(chinaRow).toContainText("로봇 스킨");

  // 2. Create a new dummy via "+ 더미 추가"
  await page.locator("#tenkeyDummyAddBtn").click();
  await expect(page.locator("#tenkeyDummyForm")).toBeVisible();
  await page.locator('#tenkeyDummyForm [name="name"]').fill("KoreaBot");
  await page.locator('#tenkeyDummyForm [name="score"]').fill("4200000");
  await page.locator('#tenkeyDummyForm [name="face"]').selectOption("gold_key");
  await page.locator('#tenkeyDummyForm [name="reason"]').fill("테스트 더미 추가");
  await page.locator("#tenkeyDummySubmitBtn").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyBoardTable tr").first()).toContainText("KoreaBot");
  await expect(page.locator("#tenkeyBoardTable tr").first().locator(".tk-dummy-chip")).toHaveText("[더미]");
  await expect(page.locator("#tenkeyBoardTable tr").first()).toContainText("골드 키");

  // 3. Edit dummy inline
  await page.locator("#tenkeyBoardTable tr").first().locator("[data-dummy-edit]").click();
  await expect(page.locator("#tenkeyDummyForm")).toBeVisible();
  await page.locator('#tenkeyDummyForm [name="score"]').fill("2500000");
  await page.locator('#tenkeyDummyForm [name="reason"]').fill("점수 하향 조정");
  await page.locator("#tenkeyDummySubmitBtn").click();
  await page.locator("#confirmDialog button[value=confirm]").click();
  await expect(page.locator("#tenkeyBoardTable tr").first()).toContainText("China");

  // 4. Delete newly created dummy inline
  const botRow = page.locator("#tenkeyBoardTable tr", { hasText: "KoreaBot" });
  await botRow.locator("[data-dummy-delete]").click();
  await page.locator("#tenkeyReasonInput").fill("테스트 더미 정리");
  await page.locator('#tenkeyReasonDialog button[value="confirm"]').click();
  await expect(page.locator("#tenkeyBoardTable tr", { hasText: "KoreaBot" })).toHaveCount(0);

  // 5. Audit log shows Korean labels for ranking.dummy_save & ranking.dummy_delete
  await page.evaluate(() => { window.location.hash = "#/tenkey-audit"; });
  await expect(page.locator("#tenkeyAuditList")).toContainText("더미 랭킹 저장");
  await expect(page.locator("#tenkeyAuditList")).toContainText("더미 랭킹 삭제");

  // 6. Players view "더미" tab & dummy detail page
  await page.evaluate(() => { window.location.hash = "#/tenkey-players"; });
  await expect(page.locator("#tenkeyPlayersTable tr", { hasText: "China" })).toHaveCount(0); // excluded from app list
  await page.locator('[data-tk-plist="dummy"]').click();
  await expect.poll(async () => (await calls(page, "players.list")).at(-1)?.params.platform).toBe("dummy");
  await expect(page.locator("#tenkeyPlayerListTitle")).toHaveText("더미 플레이어");
  await expect(page.locator("#tenkeyPlayerPlatformField")).toBeHidden();
  await expect(page.locator("#tenkeyPlayersTable tr")).toHaveCount(1);
  await expect(page.locator("#tenkeyPlayersTable .tk-dummy-chip")).toHaveText("[더미]");
  await page.locator("#tenkeyPlayersTable a.player-identity-link").click();
  await expect(page.locator("#tenkeyPlayerDetail .tk-dummy-chip")).toHaveText("[더미]");
  await expect(page.locator("#tenkeyDummyDetailForm")).toBeVisible();
  await expect(page.locator("#tenkeyRenameForm")).toHaveCount(0);
  await expect(page.locator("#tenkeyAdFreeForm")).toHaveCount(0);

  expect(errors).toEqual([]);
});
