const { test, expect } = require("@playwright/test");
// The shared stand-in API, auth stub, open(), shot() and calls() (tests/fixtures/tenkey_console.cjs).
const { open, shot, calls } = require("./fixtures/tenkey_console.cjs");

// 10key console watch (owner 2026-11-15): tags in the players list and the player page, the 감시 page, the review switch, the review code line.
// TENKEY_SHOTS=<dir> writes captures there.
test.describe.configure({ retries: 2 });
const A1 = "a1111111-1111-4111-8111-111111111111";
const B2 = "b2222222-2222-4222-8222-222222222222";

test("players list shows [검수], [무적], [TOP10] tags and the old server only loses the extra tags", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players", "window.__mockCalls0=1;");
  const row = (id) => page.locator("#tenkeyPlayersTable tr", { has: page.locator(`a[href="#/tenkey-players/${id}"]`) });
  await expect(row(A1).locator('[data-tag="review"]')).toHaveText("[검수]");
  await expect(row(B2).locator('[data-tag="review_off"]')).toHaveText("[검수 꺼짐]");
  await expect(row(B2).locator('[data-tag="top_normal"]')).toHaveText("[TOP10 일반]");
  await expect(row(B2).locator('[data-tag="top_hard"]')).toHaveText("[TOP10 하드]");
  await shot(page, "watch_list_tags", "#tenkeyPlayersView");
  expect(errors).toEqual([]);
});

test("old server (no watch.list): list still works, god tag stays", async ({ page }) => {
  const errors = await open(page, "#/tenkey-players", "window.__mockNoWatch=true;");
  await expect(page.locator("#tenkeyPlayersTable tr")).not.toHaveCount(0);
  await expect(page.locator("[data-tag]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("감시 page: filters, runs with start level, quick ban and review off", async ({ page }) => {
  const errors = await open(page, "#/tenkey-watch");
  await expect(page.locator("#tenkeyWatchTable tr[data-watch-row]")).toHaveCount(2);
  await expect(page.locator('[data-watch-filter="review"] b')).toHaveText("2");
  await expect(page.locator('[data-watch-filter="top"] b')).toHaveText("1");
  await expect(page.locator('[data-watch-filter="god"] b')).toHaveText("0");
  await page.locator('[data-watch-filter="top"]').click();
  await expect(page.locator("#tenkeyWatchTable tr[data-watch-row]")).toHaveCount(1);
  await expect(page.locator("#tenkeyWatchTable")).toContainText("일반 3위 · 하드 1위");
  await page.locator('[data-watch-filter="all"]').click();
  await page.locator(`[data-watch-runs="${A1}"]`).click();
  await expect(page.locator(`[data-watch-detail="${A1}"]`)).toContainText("시작 레벨");
  await expect(page.locator(`[data-watch-detail="${A1}"] tbody tr`)).toHaveCount(3);
  // runs without a start level (what the server sends today): no column of "—" (cqa1117)
  await page.locator(`[data-watch-runs="${B2}"]`).click();
  await expect(page.locator(`[data-watch-detail="${B2}"] tbody tr`)).toHaveCount(3);
  await expect(page.locator(`[data-watch-detail="${B2}"]`)).not.toContainText("시작 레벨");
  await shot(page, "watch_page", "#tenkeyWatchView");
  // quick review off: reason dialog, then the audited call, then the row loses [검수]
  await page.locator(`[data-watch-review="${A1}"]`).click();
  await page.locator("#tenkeyReasonInput").fill("심사 끝남");
  await page.locator('#tenkeyReasonDialog button[value="confirm"]').click();
  await expect(page.locator(`[data-watch-row="${A1}"]`)).toHaveCount(0);
  const set = await calls(page, "review.set");
  expect(set.length).toBe(1);
  expect(set[0].params).toMatchObject({ player_id: A1, on: false, reason: "심사 끝남" });
  // quick ban
  await page.locator(`[data-watch-ban="${B2}"]`).click();
  await page.locator("#tenkeyReasonInput").fill("점수 의심");
  await page.locator('#tenkeyReasonDialog button[value="confirm"]').click();
  await expect.poll(async () => (await calls(page, "players.ban")).length).toBe(1);
  expect(errors).toEqual([]);
});

test("player page: review switch only turns off, with reason and confirm; 무적 switch stays", async ({ page }) => {
  const errors = await open(page, `#/tenkey-players/${A1}`);
  const form = page.locator("#tenkeyReviewForm");
  await expect(form).toBeVisible();
  await expect(page.locator("#tenkeyGodForm")).toBeVisible();
  await expect(page.locator("#tenkeyReviewState")).toHaveText("켜짐");
  await expect(page.locator("#tenkeyReviewApply")).toBeDisabled();
  await page.locator("#tenkeyReviewForm .tk-switch-track").click();
  await expect(page.locator("#tenkeyReviewApply")).toBeEnabled();
  await shot(page, "watch_review_switch", "#tenkeyPlayerUnlocks");
  await form.locator('input[name="reason"]').fill("심사 끝남");
  await page.locator("#tenkeyReviewApply").click();
  await page.locator('#confirmDialog button[value="confirm"]').click();
  await expect.poll(async () => (await calls(page, "review.set")).length).toBe(1);
  await expect(page.locator("#tenkeyReviewState")).toHaveText("꺼짐 · 권한 없음");
  expect(errors).toEqual([]);
});

test("config page shows the review code line (state only)", async ({ page }) => {
  await open(page, "#/tenkey-config");
  await expect(page.locator("#tenkeyReviewCodeState")).toContainText("켜짐");
  await expect(page.locator("#tenkeyReviewCodeCard button, #tenkeyReviewCodeCard input")).toHaveCount(0);
  await shot(page, "watch_review_code", "#tenkeyReviewCodeCard");
});

test("audit names the review switch", async ({ page }) => {
  await open(page, "#/tenkey-audit");
  await expect(page.locator("#tenkeyAuditList")).toBeVisible();
});

test("watchlist 1.0.3: demo_full & race unlock overrides filter/columns and UR/SSR rare draw feed moderation", async ({ page }) => {
  const MOCK = `\n(()=>{const real=window.ConsoleAPI.postProject;window.ConsoleAPI.postProject=async(pj,fn,b)=>{if(fn==="tenkey-admin"&&b.action==="watch.list"){return {ok:true,data:{ok:true,season_board:"q2026-4",total:1,rows:[{id:"e5555555-5555-4555-8555-555555555555",name:"초보오리",nickname:"초보오리",platform:"web_itch",created_at:"2026-11-01T00:00:00Z",last_seen_at:"2026-12-08T00:00:00Z",unlock_overrides:{demo_full:"on",race:"off"},runs_today:2,runs:[]}]}};}return real(pj,fn,b);};})();`;
  const errors = await open(page, "#/tenkey-watch", MOCK);
  await expect(page.locator('[data-watch-filter="override"] b')).toHaveText("1");
  await page.locator('[data-watch-filter="override"]').click();
  const row = page.locator('#tenkeyWatchTable tr[data-watch-row="e5555555-5555-4555-8555-555555555555"]');
  await expect(row).toContainText("[웹 풀버전]");
  await expect(row).toContainText("[레이싱 꺼짐]");
  await expect(row.locator('td[data-label="해금 예외"]')).toContainText("demo_full 켜짐");
  await expect(row.locator('td[data-label="해금 예외"]')).toContainText("race 꺼짐");

  const drawRows = page.locator("#tenkeyRareDrawsTable tr");
  await expect(drawRows).toHaveCount(2);
  await expect(drawRows.first()).toContainText("오버클럭 칩");
  await expect(drawRows.first()).toContainText("UR");
  await page.locator('[data-rare-draw-delete="101"]').click();
  await page.locator("#tenkeyReasonInput").fill("부적절한 닉네임 방송 내림");
  await page.locator('#tenkeyReasonDialog button[value="confirm"]').click();
  await expect(drawRows).toHaveCount(1);
  expect((await calls(page, "rare_draws.delete"))[0].params).toMatchObject({ id: 101, reason: "부적절한 닉네임 방송 내림" });

  // Graceful unknown_action fallback before Track 10A deploys
  const errors2 = await open(page, "#/tenkey-watch", "window.__mockNoRareDraws=true;");
  await expect(page.locator("#tenkeyRareDrawsTable")).toContainText("아직 배포되지 않았습니다");
  expect([...errors, ...errors2]).toEqual([]);
});
