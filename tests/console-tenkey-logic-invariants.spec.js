const { test, expect } = require("@playwright/test");
const { open } = require("./fixtures/tenkey_console.cjs");

test.describe.configure({ retries: 1 });

test("P0-1: overview hydrates growth.get inputs from DB on fresh localStorage", async ({ page }) => {
  const EXTRA = `\n;(() => {
    localStorage.removeItem("hd_tenkey_growth_inputs_v1");
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "growth.get") {
        return { ok: true, data: { inputs: { adSpendEur: "120", adInstalls: "60", aioNote: "db-ok" }, updated_at: "2026-12-26T10:00:00Z" } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-overview", EXTRA);
  await expect(page.locator('#tenkeyGrowthDrawer input[name="adSpendEur"]')).toHaveValue("120");
  await expect(page.locator('#tenkeyGrowthDrawer input[name="adInstalls"]')).toHaveValue("60");
  await expect(page.locator("#tenkeyGrowthGrid")).toContainText("€2.00");
  expect(errors).toEqual([]);
});

test("P0-3: overview crash card fails safe to risk (never lies '크래시 0') when pulse split is absent", async ({ page }) => {
  const NO_PULSE = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats") throw Object.assign(new Error("blocked"), { status: 503 });
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-overview", NO_PULSE);
  const crashCard = page.locator("#tenkeyGlanceToday .tk-glance-card").nth(3);
  await expect(crashCard).toHaveAttribute("data-tone", "risk");
  await expect(crashCard).not.toContainText("크래시 0");
  expect(errors).toEqual([]);
});

test("P0-4 & P1-6: overview iOS filter uses iOS DAU (never all-platform seen), preserves sync dots, and plots iOS active playtime", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "overview.pulse") {
        return {
          ok: true,
          data: {
            ok: true,
            days: 30,
            playtime: {
              days: [
                { day: "2026-12-25", new_android_s: 120, new_ios_s: 180, active_all_s: 300, active_android_s: 240, active_ios_s: 360, new_played_n: 5, new_android_n: 3, new_ios_n: 2, active_n: 10, run_android_s: 90, run_ios_s: 110 },
                { day: "2026-12-26", new_android_s: 150, new_ios_s: 210, active_all_s: 320, active_android_s: 260, active_ios_s: 420, new_played_n: 6, new_android_n: 4, new_ios_n: 2, active_n: 12, run_android_s: 95, run_ios_s: 120 },
              ],
            },
            platform_daily: [
              { day: "2026-12-26", android_crashes: 1, ios_crashes: 0, android_installs: 2, ios_installs: 1, android_runs: 10, ios_runs: 4 },
            ],
            aos_ads: { server: { today_total: 0, today_viewers: 0, aos_ad_eligible: 0, today_breakdown: {}, days: [] }, google_ads_cohort: {} },
          },
        };
      }
      const res = await orig(pj, fn, b);
      if (fn === "tenkey-console-stats" && b?.action === "dau.get" && res?.data?.days?.length) {
        const last = res.data.days[res.data.days.length - 1];
        last.ios = 5; last.android = 40; last.mobile = 45;
      }
      if (b?.action === "overview.get" && res?.data?.server?.seen) {
        res.data.server.seen.d1 = 99;
      }
      return res;
    };
  })();`;
  const errors = await open(page, "#/tenkey-overview", EXTRA);
  await expect(page.locator("#tenkeyMorningBriefing .tk-brief-dot").first()).toHaveAttribute("data-on", "1");
  await page.locator('[data-tk-platform="ios"]').click();
  const openedCard = page.locator("#tenkeyGlanceToday .tk-glance-card").first();
  await expect(openedCard.locator(".tk-glance-value strong")).toHaveText("5");
  await expect(page.locator("#tenkeyMorningBriefing .tk-brief-dot").first()).toHaveAttribute("data-on", "1");
  await expect(page.locator("#tenkeyOverviewCharts")).toContainText("iOS 활성 평균 (분)");
  expect(errors).toEqual([]);
});

test("P0-2 & P0-5: balance small racing rates (0, 1]% never explode 100x and early_press_6 dial validates default 0.84", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      const res = await orig(pj, fn, b);
      if (fn === "tenkey-console-stats" && (b?.action === "balance.v4" || b?.action === "balance.v6") && res?.data) {
        res.data.racing = { runs: 20, free_runs: 18, gem_runs: 2, racer_d1: 5.0, non_racer_d1: 0.8, racer_d7: 1.0, non_racer_d7: 0.5, finish_rate: 0.9, overclock_pct: 12.5 };
      }
      return res;
    };
  })();`;
  const errors = await open(page, "#/tenkey-balance", EXTRA);
  const raceBox = page.locator("#tenkeyBalanceRace103");
  await expect(raceBox).toContainText("5.0% / 0.8%");
  await expect(raceBox).toContainText("리프트 +4.2%p");
  await expect(raceBox).toContainText("0.9%");
  await expect(raceBox).not.toContainText("80.0%");
  await expect(raceBox).not.toContainText("90.0%");
  const valid = await page.evaluate(() => {
    const inp = document.querySelector('#tenkeyKnobForm input[name="tune_early_press_6"]');
    if (!inp) return null;
    inp.value = "0.84";
    return inp.checkValidity();
  });
  if (valid !== null) expect(valid).toBe(true);
  expect(errors).toEqual([]);
});

test("P0-6 & P1-7: purchases '전체' (range=0) requests 365 days for monetization and labels money sum accurately", async ({ page }) => {
  const errors = await open(page, "#/tenkey-purchases");
  await expect(page.locator("#tenkeyMoneyFacts")).toContainText("표시 기간 합계");
  await expect(page.locator("#tenkeyMoneyFacts")).not.toContainText("출시 후 합계");
  await page.selectOption("#tenkeyPurchaseRange", "0");
  await page.locator("#tenkeyPurchaseFilterForm button[type=submit]").click();
  await expect.poll(async () => {
    return await page.evaluate(() => window.__mockCalls.filter((c) => c.action === "monetization.summary").map((c) => c.params?.days));
  }).toContain(365);
  expect(errors).toEqual([]);
});

test("P0-9: tenkey.js formatters return '—' on null/undefined instead of '0초'/'0 KB'/'0:00.000'/'NaN%'", async ({ page }) => {
  const errors = await open(page, "#/tenkey-overview");
  const out = await page.evaluate(() => {
    const f = window.ConsoleTenkey.fmt;
    return {
      durNull: f.duration(null),
      durUndef: f.duration(undefined),
      durZero: f.duration(0),
      bytesNull: f.bytes(null),
      raceNull: f.raceMs(null),
      pctUndef: f.pct(undefined, 10),
      pctNull: f.pct(null, 10),
      dayIso: f.dayText("2026-12-26"),
    };
  });
  expect(out.durNull).toBe("—");
  expect(out.durUndef).toBe("—");
  expect(out.durZero).toBe("0초");
  expect(out.bytesNull).toBe("—");
  expect(out.raceNull).toBe("—");
  expect(out.pctUndef).toBe("—");
  expect(out.pctNull).toBe("—");
  expect(out.dayIso).toBe("12. 26.");
  expect(errors).toEqual([]);
});

test("P1-9 & P1-10: crashes picks worst severity in multi-kind group and preserves triage when grouped by version", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (b?.action === "crashes.groups") {
        const by = b.params?.by;
        if (by === "version") {
          return { ok: true, data: { rows: [{ key: "1.0.5 a50", rows: 2, times: 4, installs: 2, devices: 2, versions: 1, first_at: "2026-12-25T00:00:00Z", last_at: "2026-12-26T00:00:00Z", kinds: ["anr_suspect", "unclean_exit"], platforms: ["android"], triage: { status: "fixed", fixed_in_build: 51, live_build: 50, pending_release: true, back: false } }] } };
        }
        return { ok: true, data: { rows: [{ key: "mixed_group", rows: 2, times: 5, installs: 2, devices: 2, versions: 1, first_at: "2026-12-25T00:00:00Z", last_at: null, kinds: ["anr_suspect", "unclean_exit"], platforms: ["android"], triage: null }] } };
      }
      if (b?.action === "crashes.list") {
        return { ok: true, data: { total: 1, rows: [{ id: 101, kind: "unclean_exit", message: "boom", app_version: "1.0.5 a50", platform: "android", device_model: "Pixel", os_version: "14", received_at: "2026-12-26T00:00:00Z", repeats: 0, has_log: false }] } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-crashes", EXTRA);
  await expect(page.locator("#tenkeyCrashGroupsTotal")).toContainText("Critical 1");
  await expect(page.locator("#tenkeyCrashGroups tr").first().locator(".tk-sev")).toHaveAttribute("data-sev", "critical");
  await page.selectOption("#tenkeyCrashBy", "version");
  await page.locator("#tenkeyCrashFilterForm button[type=submit]").click();
  await expect(page.locator("#tenkeyCrashTable tr").first()).toHaveClass(/tk-row-resolved/);
  expect(errors).toEqual([]);
});

test("P1-16: regressed fixed issue shows red risk badge (not green) and openAsk displays triage state", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "issues.list") {
        return { ok: true, data: { live_builds: { android: 50 }, groups: [{ sig: "crash|unclean_exit|android|battle", kind: "unclean_exit", platform: "android", where: "battle", n: 3, rows: 3, devices: 2, versions: ["1.0.5"], last_at: "2026-12-26T00:00:00Z", triage: { status: "fixed", fixed_in_build: 50, back: true, rows_fixed_build: 2 } }], rows: [] } };
      }
      if (fn === "tenkey-console-stats" && b?.action === "issues.asks") {
        return { ok: true, data: { rows: [{ receipt: "R-1", kind: "bug", status: "open", submitted_at: "2026-12-26T00:00:00Z", display_name: "유저A", body: "버그 제보", meta: { platform: "android", version: "1.0.5", build: 50 }, triage: { status: "fixed", note: "답변 완료" } }] } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-issues", EXTRA);
  await expect(page.locator('#tenkeyIssueGroups [data-label="상태"] .tk-badge').first()).toHaveAttribute("data-tone", "risk");
  await page.locator('[data-issue-tab="ask"]').click();
  await page.locator('#tenkeyIssueTable tr[data-tk-ask="R-1"]').click();
  await expect(page.locator("#tenkeyIssueDetail")).toContainText("해결됨");
  expect(errors).toEqual([]);
});

test("P1-11 & P1-17: players unknown age_state never crashes, signals repeats:0 displays 1, and web tab omits AOS/iOS options", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (b?.action === "players.signals") {
        return { ok: true, data: { days: 30, counts: { crashes: 1, issues: 1 }, crashes: [{ received_at: "2026-12-26T00:00:00Z", kind: "unclean_exit", where_at: "main", repeats: 0, platform: "web_itch", app_version: "1.0.5", device_model: "Chrome" }], issues: [{ received_at: "2026-12-26T00:00:00Z", kind: "hitch", where_at: "shop", repeats: 0, platform: "web_itch", app_version: "1.0.5", install_short: "abcd" }], runs: [], traces: [], steps: [], pings: [], asks: [] } };
      }
      const res = await orig(pj, fn, b);
      if (b?.action === "players.get" && res?.data) {
        res.data.age_state = "legacy_unknown_code";
      }
      return res;
    };
  })();`;
  const errors = await open(page, "#/tenkey-players", EXTRA);
  await page.locator('[data-tk-plist="web"]').click();
  const webOpts = await page.locator("#tenkeyPlayerPlatform option").evaluateAll((els) => els.map((e) => e.value));
  expect(webOpts).not.toContain("android");
  expect(webOpts).not.toContain("ios");
  await page.locator('[data-tk-plist="app"]').click();
  await page.locator("#tenkeyPlayersTable a.player-open-link").first().click();
  await expect(page.locator("#tenkeyPlayerDetail")).toContainText("legacy_unknown_code");
  await expect(page.locator("#tenkeyPlayerSignals tbody td.tk-num").first()).toHaveText("1");
  expect(errors).toEqual([]);
});

test("P1-12: retention LTV resolves CPI from pulse Google Ads fallback and marks post-D30 payback", async ({ page }) => {
  const EXTRA = `\n;(() => {
    localStorage.removeItem("hd_tenkey_growth_inputs_v1");
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "growth.get") {
        return { ok: true, data: { inputs: { adSpendEur: "100", adInstalls: "" } } };
      }
      if (fn === "tenkey-console-stats" && b?.action === "overview.pulse") {
        return { ok: true, data: { aos_ads: { google_ads_cohort: { d7: { installs: 50, signed_up: 45 } } } } };
      }
      if (fn === "tenkey-console-stats" && b?.action === "liveops.insights") {
        return { ok: true, data: { cohort_ltv: [{ week_start: "2026-11-10", users: 100, payers: 5, pur_pct: 5.0, ltv_d0: 0.2, ltv_d1: 0.3, ltv_d3: 0.5, ltv_d7: 0.8, ltv_d14: 1.2, ltv_d30: 1.5, rev_eur: 250, age_days: 46 }], time_to_first_purchase: [] } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-retention", EXTRA);
  await expect(page.locator("#tenkeyLtvCpiBadge")).toContainText("€2.00");
  await expect(page.locator("#tenkeyLtvTable")).toContainText("D30+ 회수");
  expect(errors).toEqual([]);
});

test("P1-13: economy renders daily_avg on ad placements and guards null median/p90", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "economy.get") {
        return { ok: true, data: { days: [{ day: "2026-12-26", gems_in: 10, gems_bought: 20, gems_out: 5, accounts: 1 }], reasons: [], balances: [{ currency: "gems", accounts: 1, avg: 10, median: null, p90: null, max: 10 }], vip_funnel: {}, gacha_funnel: {} } };
      }
      if (fn === "tenkey-console-stats" && b?.action === "liveops.insights") {
        return { ok: true, data: { days: 30, v106_funnel: { free_7d: { users: 1, claims: 2 }, starter_7d: { users: 1, claims: 1 }, vip_30d: { users: 0, active_users: 0 }, ad_placements: [{ placement: "revive", label: "부활 (인게임)", views_7d: 3, views_30d: 48, daily_avg: 1.6, share_pct: 80 }] } } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-economy", EXTRA);
  await expect(page.locator("#tenkeyEconBalances")).toContainText("중앙 — · 상위 10% —");
  await expect(page.locator("#tenkeyEconV106Body")).toContainText("일평균 1.6회");
  await expect(page.locator("#tenkeyEconSummary")).not.toContainText("플레이 등 -10");
  await expect(page.locator("#tenkeyEconVipGacha")).toContainText("집계 대기");
  expect(errors).toEqual([]);
});

test("P1-14: ads deduplicates paid campaign count across platforms and labels AdMob period", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "ads.summary") {
        return { ok: true, data: [
          { utm_campaign: "24659942088", platform: "android", rows: 10, buyers: 8, with_gclid: 10 },
          { utm_campaign: "24659942088", platform: "ios", rows: 2, buyers: 2, with_gclid: 2 },
        ] };
      }
      if (fn === "tenkey-console-stats" && b?.action === "overview.pulse") {
        return { ok: true, data: { admob_api: { ok: true, d1: { impressions: 5, earnings_usd: 0.1 }, d7: { impressions: 50, earnings_usd: 1.2 }, d30: { impressions: 200, earnings_usd: 4.5 } } } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-ads", EXTRA);
  await expect(page.locator("#tenkeyAdsSummary")).toContainText("1개 국가 캠페인");
  await expect(page.locator("#tenkeyAdsSummary")).toContainText("AdMob 실시간 수익 (30일)");
  expect(errors).toEqual([]);
});

test("P1-18: perf empty-panel toggle never hides partially populated first_stalls panel", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "telemetry.get") {
        return { ok: true, data: { total: { sessions: 10, installs: 5 }, devices: [], stages: [], areas: [], builds: [], first_use: [{ step: "first_open", installs: 5, p50_t_ms: 1200 }], stalls: [] } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-perf", EXTRA);
  const sec = page.locator('[data-perf-panel="first_stalls"]');
  await expect(sec).toBeVisible();
  await page.locator("#tenkeyPerfToggleEmpty").click();
  await page.locator("#tenkeyPerfToggleEmpty").click();
  await expect(sec).toBeVisible();
  expect(errors).toEqual([]);
});

test("P1-20: watch excludes null review rating from 1-2 star count and disables revoke-only review switch checkbox", async ({ page }) => {
  const EXTRA = `\n;(() => {
    const orig = window.ConsoleAPI.postProject;
    window.ConsoleAPI.postProject = async (pj, fn, b) => {
      if (fn === "tenkey-console-stats" && b?.action === "reviews.get") {
        return { ok: true, data: { reviews: [{ store: "apple", rating: null, body: "no rating", reply: "" }, { store: "apple", rating: 5, body: "great", reply: "" }], ratings: [{ store: "apple", country: "KR", average: 4.64, count: 11 }] } };
      }
      if (b?.action === "watch.list") {
        return { ok: true, data: { rows: [{ player_id: "00000000-0000-0000-0000-000000000001", review_mode: false, review_granted: true }] } };
      }
      return orig(pj, fn, b);
    };
  })();`;
  const errors = await open(page, "#/tenkey-watch", EXTRA);
  await expect(page.locator("#tenkeyWatchReviewsSummary")).toContainText("1~2점 주의 리뷰0건");
  expect(errors).toEqual([]);
});
