#!/usr/bin/env node
"use strict";
// 10KEY force-update page of the console: form validation, the tenkey-admin calls (with the request-id
// reuse rule), Korean error messages, and the three-game project switch in app.js.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const model = require("../console/model.js");
const tick = () => new Promise(setImmediate);
const plain = (value) => JSON.parse(JSON.stringify(value));   // values built inside the vm context have another Object.prototype
const source = (name) => fs.readFileSync(path.join(__dirname, "../console", name), "utf8");

function node(extra = {}) {
  const attrs = {};
  return {
    hidden: false, disabled: false, textContent: "", value: "", style: {}, dataset: {}, events: {},
    addEventListener(type, callback) { this.events[type] = callback; },
    setAttribute(key, value) { attrs[key] = String(value); }, getAttribute(key) { return attrs[key] ?? null; },
    removeAttribute(key) { delete attrs[key]; },
    querySelectorAll() { return []; }, focus() {}, matches() { return false; },
    ...extra,
  };
}

const FIELDS = ["minVersionCode", "minBuildIos", "offlineOpen", "reason"];
const GOOD = { minVersionCode: "3", minBuildIos: "3", offlineOpen: "", reason: "첫 강제 업데이트" };
const TESTFLIGHT = "https://testflight.apple.com/join/EXAMPLE00";
const SERVER_CONFIG = {
  min_version_code: 0, latest_version_code: 1, min_build_ios: 0, latest_build_ios: 0, offline_open: false,
  store_url_android: "https://play.google.com/store/apps/details?id=com.houseduck.tenkeysurvival", store_url_ios: TESTFLIGHT,
  updated_at: "2026-10-22T09:00:00Z",
  links: { android: "https://play.google.com/store/apps/details?id=com.houseduck.tenkeysurvival", ios: TESTFLIGHT, ios_official: false, ios_checked_at: "2026-10-25T17:58:00Z" },
  builds: [{ platform: "android", build: 3, players: 0, installs: 4 }, { platform: "android", build: 2, players: 8, installs: 0 }, { platform: "ios", build: 3, players: 0, installs: 2 }, { platform: "ios", build: 2, players: 1, installs: 0 }],
};

function pageFixture(post, confirm = async () => true) {
  const elements = new Map();
  const byId = (id) => {
    if (!elements.has(id)) elements.set(id, node());
    return elements.get(id);
  };
  const form = byId("tenkeyConfigForm");
  form.elements = Object.fromEntries(FIELDS.map((name) => [name, { value: "", checked: false }]));
  form.reportValidity = () => true;
  const calls = [];
  const confirmations = [];
  const window = {
    ConsoleAPI: { postProject: async (...args) => { calls.push(args); return post(...args); } },
    ConsoleApp: { confirmChange: async (title, body) => { confirmations.push({ title, body }); return confirm(title, body); } },
    ConsoleAuth: { renderGoogleButton() {} },
  };
  const context = {
    window, crypto,
    document: { getElementById: byId, createElement: () => node({ insertAdjacentElement() {} }) },
    FormData: class { constructor(f) { this.form = f; } *[Symbol.iterator]() { for (const [key, field] of Object.entries(this.form.elements)) yield [key, field.value]; } },
  };
  vm.runInNewContext(source("ui-state.js"), context);
  vm.runInNewContext(source("tenkey.js"), context);
  const fill = (values) => FIELDS.forEach((name) => {
    form.elements[name].value = values[name] ?? "";
    form.elements[name].checked = values[name] === "on";
  });
  const submit = async () => { await form.events.submit({ preventDefault() {}, currentTarget: form }); await tick(); };
  return { window, byId, form, calls, confirmations, fill, submit };
}

test("validation: one minimum per store (sent as min and latest), integers >= 0, no links, reason", () => {
  const { window } = pageFixture(async () => ({}));
  const check = (patch) => window.ConsoleTenkey.validate({ ...GOOD, ...patch });
  assert.deepEqual(plain(check({}).config), { min_version_code: 3, latest_version_code: 3, min_build_ios: 3, latest_build_ios: 3, offline_open: false });
  assert.equal(check({}).reason, "첫 강제 업데이트");
  for (const bad of ["", "-1", "1.5", "abc", "1e3", " "]) assert.equal(check({ minVersionCode: bad }).error, "invalid_number", `bad number ${JSON.stringify(bad)}`);
  assert.equal(check({ minBuildIos: "x" }).error, "invalid_number");
  assert.deepEqual(plain(check({ minVersionCode: "0", minBuildIos: "0" }).config), { min_version_code: 0, latest_version_code: 0, min_build_ios: 0, latest_build_ios: 0, offline_open: false }, "0 means off");
  assert.equal(check({ reason: "   " }).error, "reason_required");
});

test("opening the page reads config.get through the House Duck project client (tenkey-admin) and fills the form", async () => {
  const { window, byId, form, calls } = pageFixture(async () => ({ ok: true, data: SERVER_CONFIG }));
  window.ConsoleTenkey.mountConfig(); await tick();
  assert.deepEqual(plain(calls[0]), ["houseduck", "tenkey-admin", { action: "config.get", params: {} }]);
  assert.equal(form.elements.minVersionCode.value, 0);
  assert.equal(form.elements.minBuildIos.value, 0);
  assert.equal(byId("tenkeyLinkAndroid").textContent, "Google Play");
  assert.equal(byId("tenkeyLinkAndroid").href, SERVER_CONFIG.links.android);
  assert.equal(byId("tenkeyLinkIos").textContent, "TestFlight 공개 링크");
  assert.equal(byId("tenkeyLinkIos").href, TESTFLIGHT);
  assert.match(byId("tenkeyLinkIosNote").textContent, /App Store에 나오면 저절로 바뀝니다 · 마지막 확인 .+ \(아직 없음\)/);
  assert.equal((byId("tenkeyBuildsAndroid").innerHTML.match(/그대로 플레이/g) || []).length, 2, "0 = off blocks nothing");
  assert.match(byId("tenkeyConfigMessage").textContent, /현재 값/);
});

test("a server without the 10KEY actions shows the Korean not-deployed message", async () => {
  const { window, byId } = pageFixture(async () => { throw Object.assign(new Error("unknown_action"), { status: 400 }); });
  window.ConsoleTenkey.mountConfig(); await tick();
  assert.equal(byId("tenkeyConfigMessage").textContent, "서버에 10KEY 기능이 아직 배포되지 않았습니다.");
});

test("the builds table marks what the typed number blocks; an official App Store link says so", async () => {
  const { window, byId, form } = pageFixture(async () => ({ ok: true, data: { ...SERVER_CONFIG, links: { ...SERVER_CONFIG.links, ios: "https://apps.apple.com/app/id6740012345", ios_official: true } } }));
  window.ConsoleTenkey.mountConfig(); await tick();
  form.elements.minVersionCode.value = "3";
  form.events.input({ target: { name: "minVersionCode" } });
  const android = byId("tenkeyBuildsAndroid").innerHTML;
  assert.match(android, /빌드 3[\s\S]*그대로 플레이[\s\S]*빌드 2[\s\S]*막힘 · 업데이트 창/);
  assert.equal((byId("tenkeyBuildsIos").innerHTML.match(/막힘/g) || []).length, 0, "iOS box still 0");
  assert.equal(byId("tenkeyLinkIos").textContent, "App Store");
  assert.match(byId("tenkeyLinkIosNote").textContent, /저절로 바꾼 링크/);
});

test("saving confirms the numbers and the builds they block, then sends config.set with a request_id", async () => {
  const { window, byId, form, calls, confirmations, fill, submit } = pageFixture(async (_, __, body) =>
    body.action === "config.get" ? { ok: true, data: SERVER_CONFIG } : { ok: true, data: { ok: true, config: body.params.config } });
  window.ConsoleTenkey.mountConfig(); await tick();
  fill(GOOD); await submit();
  assert.equal(confirmations.length, 1);
  assert.equal(confirmations[0].title, "10KEY 앱 설정 변경");
  assert.equal(confirmations[0].body, [
    "Android 최소 빌드 3", "iOS 최소 빌드 3",
    "막히는 빌드: Android 빌드 2 (판 한 사람 8), iOS 빌드 2 (판 한 사람 1)",
    "오프라인 보상: 끔",
    "변경 이유: 첫 강제 업데이트",
  ].join("\n"));
  const [project, fn, body] = calls.at(-1);
  assert.deepEqual([project, fn, body.action], ["houseduck", "tenkey-admin", "config.set"]);
  assert.match(body.request_id, /^[0-9a-f-]{36}$/);
  assert.deepEqual(plain(body.params), { config: plain(window.ConsoleTenkey.validate(GOOD).config), reason: "첫 강제 업데이트" });
  assert.equal(form.elements.reason.value, "", "the reason is cleared so the next change needs its own");
  assert.equal(form.elements.minVersionCode.value, 3);
  assert.equal(byId("tenkeyConfigMessage").textContent, "앱 설정을 저장했습니다. 다음에 앱을 켤 때부터 적용됩니다.");
});

test("cancelling the confirmation and invalid input send nothing", async () => {
  const { window, byId, calls, fill, submit } = pageFixture(async () => ({ ok: true, data: SERVER_CONFIG }), async () => false);
  window.ConsoleTenkey.mountConfig(); await tick();
  const before = calls.length;
  fill(GOOD); await submit();
  assert.equal(calls.length, before, "cancel");
  fill({ ...GOOD, minBuildIos: "-5" }); await submit();
  assert.equal(calls.length, before, "invalid");
  assert.equal(byId("tenkeyConfigFormMessage").textContent, "빌드 번호는 0 이상의 정수로 입력해 주세요 (0은 꺼짐).");
});

test("server error codes map to Korean text; a retry of the same payload reuses its request_id", async () => {
  const outcomes = [new Error("network down"), { ok: true, data: { ok: false, error: "min_above_latest_ios" } }, { ok: true, data: { ok: true } }, { ok: true, data: { ok: true } }];
  const { window, byId, calls, fill, submit } = pageFixture(async (_, __, body) => {
    if (body.action === "config.get") return { ok: true, data: SERVER_CONFIG };
    const next = outcomes.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  window.ConsoleTenkey.mountConfig(); await tick();
  const writes = () => calls.filter(([, , body]) => body.action === "config.set").map(([, , body]) => body.request_id);
  fill(GOOD); await submit();
  assert.match(byId("tenkeyConfigFormMessage").textContent, /network down/);
  fill(GOOD); await submit();
  assert.equal(byId("tenkeyConfigFormMessage").textContent, "iOS 최소 빌드 번호는 최신 빌드 번호보다 클 수 없습니다.");
  assert.equal(writes()[1], writes()[0], "same payload retried after a failure keeps its request_id");
  fill({ ...GOOD, minVersionCode: "9" }); await submit();
  assert.notEqual(writes()[2], writes()[0], "a changed payload gets a new request_id");
});

// `tail` = script run after app.js in the same context; its value comes back as `boot` (the drift test reads app.js consts this way).
function appFixture(tail = "") {
  const elements = new Map();
  const byId = (id) => {
    if (!elements.has(id)) elements.set(id, node());
    return elements.get(id);
  };
  const pages = ["analytics", "tenkey-overview", "tenkey-players", "tenkey-player", "tenkey-config"];
  const links = pages.filter((page) => page !== "tenkey-player").map((page) => node({ dataset: { page } }));
  const views = pages.map((route) => node({ dataset: { route }, hidden: true }));
  const selectors = [];
  const mounted = [];
  const window = {
    ConsoleUiState: { setMessage() {}, beginRequest: () => () => {} },
    ConsoleAPI: { initialize() {}, initializeProject() {} },
    ConsoleAuth: { initialize: async () => ({ signedIn: true, unlocked: true, email: "a@b.c" }), snapshot: () => ({}), isUnlocked: () => true, logout() {} },
    ConsoleModel: model,
    ConsoleAnalytics: { mount() { mounted.push("qb"); } },
    ConsoleLab: undefined,
    ConsoleTenkey: {
      mountConfig() { mounted.push("config"); }, mountReviewCode() {}, mountOverview() { mounted.push("overview"); },
      mountPlayers() { mounted.push("players"); }, mountPlayer(id) { mounted.push(`player:${id}`); },
    },
    GmailAPI: { initialize() {} },
    location: { hash: "" },
    addEventListener() {},
  };
  const document = {
    getElementById: byId,
    querySelectorAll(selector) {
      selectors.push(selector);
      if (selector === ".route-view") return views;
      return selector.includes("#tenkeyNav a") ? links : [];
    },
  };
  const boot = vm.runInNewContext(source("app.js") + tail, { console, document, window }, { filename: "console/app.js" });
  return { boot, byId, links, views, selectors, mounted, window };
}

test("the project picker has Quirky Ball and 10key Survival only; 10key opens on the overview with its own menu", async () => {
  const { boot, byId, links, views, selectors, mounted, window } = appFixture();
  await boot;
  byId("projectTenkey").events.click();
  assert.equal(byId("currentProject").textContent, "10key Survival");
  assert.deepEqual([byId("consoleNav").hidden, byId("tenkeyNav").hidden], [true, false]);
  assert.equal(window.location.hash, "#/tenkey-overview");
  assert.deepEqual(views.map((view) => view.hidden), [true, false, true, true, true]);
  assert.equal(links[1].getAttribute("aria-current"), "page");
  assert.deepEqual(mounted, ["overview"]);
  assert.match(selectors.at(-1), /#consoleNav a, #tenkeyNav a$/);
  assert.equal(byId("pageTitle").textContent, "한눈 요약");

  window.location.hash = "#/tenkey-config";
  byId("projectTenkey").events.click();
  assert.equal(window.location.hash, "#/tenkey-config", "a route the game owns is kept");
  assert.equal(byId("pageTitle").textContent, "운영 설정");

  window.location.hash = "#/tenkey-players/a1111111-1111-4111-8111-111111111111";
  byId("projectTenkey").events.click();
  assert.equal(byId("pageTitle").textContent, "플레이어 상세");
  assert.equal(links[2].getAttribute("aria-current"), "page", "a player detail keeps the player list highlighted");
  assert.equal(mounted.at(-1), "player:a1111111-1111-4111-8111-111111111111");

  window.location.hash = "#/tenkey-config";
  byId("projectQuirkyBall").events.click();
  assert.equal(byId("currentProject").textContent, "Quirky Ball");
  assert.deepEqual([byId("consoleNav").hidden, byId("tenkeyNav").hidden], [false, true]);
  assert.equal(window.location.hash, "#/analytics", "another game's route falls back to the landing page");
});

test("Comrade is gone from the console: no picker card, no pages, no script, no project client", () => {
  const html = source("index.html");
  assert.ok(!/hexaworld|comrade|동무와/i.test(html), "index.html names no Comrade");
  assert.ok(!/hexaworld|comrade/i.test(source("app.js")), "app.js names no Comrade");
  assert.ok(!fs.existsSync(path.join(__dirname, "../console/hexaworld.js")));
  for (const page of ["hexaworld-overview", "hexaworld-notices", "hexaworld-config"]) {
    assert.equal(model.routeFromHash(`#/${page}`).page, "analytics", `${page} is not a route any more`);
  }
});

test("every 10KEY page is a known console route; a player id after tenkey-players opens the detail", () => {
  for (const page of ["overview", "players", "crashes", "notices", "purchases", "ranking", "config", "audit"]) {
    assert.equal(model.routeFromHash(`#/tenkey-${page}`).page, `tenkey-${page}`);
    assert.equal(model.routeFromHash(`#/tenkey-${page}?x=1`).page, `tenkey-${page}`);
  }
  assert.deepEqual(plain(model.routeFromHash("#/tenkey-players/abc-1")), { page: "tenkey-player", userId: "abc-1" });
  assert.equal(model.routeFromHash("#/tenkey-players/%E0%A4%A").page, "tenkey-players", "a broken escape falls back to the list");
});

// Drift guard (11-17): the page list in model.js drives the route pattern; a page in it without a menu link, a view, a title, a
// description or a mount opened blank or fell back to the overview. Every entry must be wired in all of them.
test("every page in model.tenkeyPages has a menu link, a view, a title, a description and a mount defined in a tenkey script", () => {
  const consts = appFixture("\n;({ pageTitles, pageDescriptions, TENKEY_MOUNTS })").boot;
  const html = source("index.html");
  const at = html.indexOf('id="tenkeyNav"');
  const nav = html.slice(at, html.indexOf("</nav>", at));
  const scripts = fs.readdirSync(path.join(__dirname, "../console")).filter((f) => /^tenkey.*\.js$/.test(f)).map(source).join("\n");
  assert.equal(model.tenkeyPages.length, 21);  // + tenkey-tax (2026-11-28)
  //  // + tenkey-economy, tenkey-quests, tenkey-ads (2026-11-25)
  for (const page of model.tenkeyPages) {
    assert.match(nav, new RegExp(`data-page="${page}"`), `${page}: menu link`);
    assert.match(html, new RegExp(`data-route="${page}"`), `${page}: view`);
    assert.ok(consts.pageTitles[page], `${page}: title`);
    assert.ok(consts.pageDescriptions[page], `${page}: description`);
    const mounts = consts.TENKEY_MOUNTS[page];
    assert.ok(mounts?.length, `${page}: mount`);
    for (const name of mounts) assert.match(scripts, new RegExp(`\\b${name}\\b`), `${page}: ${name} is defined in a console/tenkey*.js`);
    assert.equal(model.routeFromHash(`#/${page}`).page, page);
    assert.equal(model.routeFromHash(`#/${page}?x=1`).page, page);
  }
  assert.equal((nav.match(/data-page="tenkey-/g) || []).length, model.tenkeyPages.length, "no menu link outside the list");
  assert.equal(Object.keys(plain(consts.TENKEY_MOUNTS)).filter((page) => !model.tenkeyPages.includes(page)).length, 0, "no mount outside the list");
});

test("tenkey-config is a known console route", () => {
  assert.equal(model.routeFromHash("#/tenkey-config").page, "tenkey-config");
  assert.equal(model.routeFromHash("#/tenkey-config?x=1").page, "tenkey-config");
});

test("1.0.3 UX polish: crisp signal badges, 기간제 랭킹, and 4 sidebar category headers", () => {
  const html = source("index.html");
  const navAt = html.indexOf('id="tenkeyNav"');
  const nav = html.slice(navAt, html.indexOf("</nav>", navAt));
  for (const label of ["운영 현황", "플레이어·CS", "밸런스·경제·레이싱", "시스템·보안"]) {
    assert.match(nav, new RegExp(`class="nav-group-label"[^>]*>${label}<`), `sidebar category ${label}`);
  }
  assert.doesNotMatch(html, /주간랭킹/, "stale 주간랭킹 label must be replaced");
  assert.match(html, /<h2>기간제 랭킹<\/h2>/, "기간제 랭킹 label must be present");
  const lightsAt = html.indexOf('id="signalLights"');
  const lights = html.slice(lightsAt, html.indexOf("</div>", lightsAt));
  assert.match(lights, /<b>정상<\/b>[\s\S]*<b>관찰<\/b>[\s\S]*<b>조치 필요<\/b>/, "crisp ops signal labels");
  assert.doesNotMatch(lights, /좋아요|지켜봐요|고쳐야 해요/, "chatty signal labels removed");
});

test("1.0.3 console panels render safely on 1.0.2 payloads and expand cleanly with 1.0.3 fields", () => {
  const elements = new Map();
  const byId = (id) => {
    if (!elements.has(id)) elements.set(id, node({ innerHTML: "", closest: () => null }));
    return elements.get(id);
  };
  const window = {
    ConsoleTenkey: {
      fmt: {
        esc: (v) => String(v ?? ""), num: (v) => String(v ?? "0"), bytes: (v) => `${v || 0} B`,
        pct: (n, d) => (d > 0 ? `${Math.round(n / d * 100)}%` : "0%"),
        duration: (ms) => `${Math.round((ms || 0) / 1000)}s`, time: (v) => String(v || "—"),
      },
      fillKeep() {}, setMessage() {}, report() {}, call: async () => ({ data: {} }), stats: async () => ({}),
    },
    ConsoleModel: model,
  };
  const context = { window, document: { getElementById: byId, querySelectorAll: () => [] } };
  vm.runInNewContext(source("tenkey-overview.js"), context);
  vm.runInNewContext(source("tenkey-economy.js"), context);
  vm.runInNewContext(source("tenkey-balance.js"), context);

  const T = window.ConsoleTenkey;
  // Waiting states: no errors, 집계 대기 badges shown, all 21 locales present.
  T.renderLocaleRoi({ langs: [{ key: "ko", n: 40 }, { key: "en", n: 25 }] });
  assert.match(byId("tenkeyOverviewLocaleRoi").innerHTML, /집계 대기/);
  for (const code of ["ko", "en", "tr", "zh_CN", "th", "vi", "ar"]) {
    assert.match(byId("tenkeyOverviewLocaleRoi").innerHTML, new RegExp(`<code>${code}</code>`), `21-locale ROI includes ${code}`);
  }
  T.renderEconVipGacha({ reasons: [{ currency: "gems", kind: "spend", reason: "module_box", amount: 500, accounts: 5, events: 10 }] });
  assert.match(byId("tenkeyEconVipGacha").innerHTML, /집계 대기/);
  T.renderBalanceRace103({ builds: [{ build: 27, version: "1.0.2", runs: 50, avg_level: 11.4 }, { build: 50, version: "1.0.5 a50 i43", runs: 20, avg_level: 14.1 }] });
  assert.match(byId("tenkeyBalanceRace103").innerHTML, /집계 대기[\s\S]*1\.0\.5[\s\S]*1\.0\.2/);
  assert.doesNotMatch(byId("tenkeyBalanceRace103").innerHTML, /1\.0\.5 a50/);

  // Live payloads:
  T.renderLocaleRoi({ locale_roi: [{ locale: "tr", dau: 120, d1: 42, d7: 18, payers: 6, arpu: 1.45, crashes: 1 }] });
  assert.match(byId("tenkeyOverviewLocaleRoi").innerHTML, /라이브[\s\S]*튀르키예어[\s\S]*35\.0%[\s\S]*€1\.45/);
  T.renderEconVipGacha({
    vip_funnel: { starter_buyers: 100, vip_buyers: 24, active_subs: 19, completed_30d: 4, claim_curve: [{ day: 1, claims: 24, rate: 100 }, { day: 30, claims: 4, rate: 16.7 }] },
    gacha_funnel: { open_1: 60, open_10: 40, free: 35, gem: 65, basic: 80, rare: 20 },
  });
  assert.match(byId("tenkeyEconVipGacha").innerHTML, /라이브[\s\S]*24%[\s\S]*60% : 40%/);
  T.renderBalanceRace103({
    racing: { racer_d1: 0.42, non_racer_d1: 0.30, racer_d7: 0.18, non_racer_d7: 0.11, runs: 80, free_runs: 60, gem_runs: 20, finish_rate: 0.65, overclock_pct: 38.5, wreck_bands: { "0-600k": 4, "600-1200k": 10, "1200-1800k": 8, "1800-2400k": 6 } },
    version_compare: [{ app_version: "1.0.2", runs: 100, drift_snaps_per_run: 2.1, lv10_14_reach_pct: 64.0, avg_end_lv: 12.8, brink_saves: 0 }, { app_version: "1.0.3", runs: 90, drift_snaps_per_run: 5.4, lv10_14_reach_pct: 48.5, avg_end_lv: 11.2, brink_saves: 22 }],
  });
  assert.match(byId("tenkeyBalanceRace103").innerHTML, /라이브[\s\S]*\+12%p[\s\S]*38\.5%[\s\S]*5\.4/);

  const metaNames = new Set((T.balanceDialMeta || []).map((m) => m.name));
  for (const knob of ["drift_speed_base", "drift_speed_top", "drift_straight_mult", "drift_snap_burst_sec", "drift_snap_mult", "drift_drain_wear_x", "late_lv10_hp_mult", "late_lv10_tempo_mult", "hit_wear", "ovc_from_lv", "brink_enabled", "prd_enabled", "norm_attack_spd_x", "hard_demo_runs", "roulette_reroll_gems", "bug_swat_speed_x", "ad_gems_amt"]) {
    assert.ok(metaNames.has(knob), `balanceDialMeta exposes ${knob}`);
  }
});

test("1.0.3 catalog SKUs, board names, race time formatting, legend_racer title, and pity/encore breakdown", () => {
  const { window } = pageFixture(async () => ({ ok: true, data: SERVER_CONFIG }));
  vm.runInNewContext(source("tenkey-titles.js"), { window, document: { getElementById: () => node() } });
  const T = window.ConsoleTenkey;
  const skus = [
    "tk_race_mode", "tk_vip_attendance", "tk_starter_7d", "tk_lv5_pack", "tk_lv10_pack", "tk_lv15_pack",
    "tk_remove_ads", "tk_remove_ads_offer", "tk_remove_ads_plus", "tk_remove_ads_plus_offer", "tk_growth_fund", "tk_mouse_mode_offer",
    "tk_skin_race_black_red", "tk_skin_race_clear", "tk_skin_race_ultra_clear", "tk_skin_race_aluminum", "tk_skin_race_steel", "tk_skin_race_duck_yellow",
    "tk_cos_case_anodized_navy", "tk_cos_case_brushed_brass", "tk_cos_kc_retro_beige", "tk_cos_kc_cobalt_abs", "tk_cos_kc_jelly_ice", "tk_cos_kc_amber_resin",
    "tk_cos_sw_clicky_blue", "tk_cos_sw_thock_linear", "tk_cos_sw_silent_linear", "tk_cos_sw_bump_tactile", "tk_cos_sw_jade_clicky",
    "tk_cos_jw_gold_frame", "tk_cos_jw_emerald", "tk_cos_jw_ruby", "tk_cos_jw_holo",
  ];
  for (const sku of skus) assert.notEqual(T.fmt.productName(sku), sku, `localized SKU name for ${sku}`);
  assert.equal(T.fmt.productName("tk_gems_60"), "보석 80개");
  assert.equal(T.fmt.productName("tk_gems_450"), "보석 560개");
  assert.equal(T.fmt.productName("tk_gems_15000"), "보석 15,000개");
  assert.equal(T.PRICING_TIERS.length, 21);
  assert.equal(T.fmt.boardName("legacy"), "레거시 랭킹");
  assert.equal(T.fmt.boardName("m2026-11"), "2026년 11월 시즌");
  assert.equal(T.fmt.boardName("q2026-4"), "2026년 4분기 시즌");
  assert.equal(T.fmt.boardName("b2026-12-20"), "2026-12-20 시작 2주");
  assert.equal(T.fmt.raceMs(94321), "1:34.321");
  assert.equal(T.titleInfo("legend_racer").name, "전설의 레이서");
});

test("growth KPIs (PUR/CPI/ROAS/AIO/AEO) compute live values, status chips, and audit regression fixes", () => {
  const elements = new Map();
  const byId = (id) => {
    if (!elements.has(id)) elements.set(id, node({ innerHTML: "", closest: () => null }));
    return elements.get(id);
  };
  const window = {
    ConsoleTenkey: {
      fmt: {
        esc: (v) => String(v ?? ""), num: (v) => String(v ?? "0"), bytes: (v) => `${v || 0} B`,
        pct: (n, d) => (d > 0 ? `${Math.round(n / d * 100)}%` : "0%"),
        duration: (ms) => `${Math.round((ms || 0) / 1000)}s`, time: (v) => String(v || "—"),
      },
      fillKeep() {}, setMessage() {}, report() {}, call: async () => ({ data: {} }), stats: async () => ({}),
    },
    ConsoleModel: model,
  };
  const context = { window, document: { getElementById: byId, querySelectorAll: () => [] } };
  vm.runInNewContext(source("tenkey-overview.js"), context);
  vm.runInNewContext(source("tenkey-balance.js"), context);
  const T = window.ConsoleTenkey;

  // 1) Zero-data / unentered inputs -> honest 측정 전 chips
  const emptyItems = T.computeGrowthMetrics({ totals: { purchases_30d: 0 }, active: { d30: 0 }, server: { seen: { d30: 0 } }, series: [] }, {
    dau: null, store: null, money: null, web: null, platform: "",
    inputs: { adSpendEur: "", adInstalls: "", customRevenueEur: "", aioChecked: "", aioCited: "", aeoChecked: "", aeoCited: "" },
  });
  assert.equal(emptyItems.length, 5);
  assert.deepEqual(plain(emptyItems.map((x) => x.code)), ["PUR", "CPI", "ROAS", "AIO", "AEO"]);
  assert.ok(emptyItems.every((x) => x.status === "pending" && x.statusLabel === "측정 전"));

  // 2) Live synthetic calculation & threshold boundaries
  const mockMoney = { unit: "month", periods: [{ period: "2099-01-01", app_gross_eur: 300, app_net_eur: 210, iap_gross_eur: 100, iap_net_eur: 70 }] };
  const goodItems = T.renderGrowthKpis(
    { locale_roi: [{ locale: "ko", users: 200, payers: 8 }], totals: { purchases_30d: 8 }, active: { d30: 200 }, series: [] },
    { money: mockMoney, store: { totals: { google_app: 50, apple_app: 0 } }, inputs: { adSpendEur: "200", adInstalls: "160", customRevenueEur: "", aioChecked: "10", aioCited: "4", aeoChecked: "10", aeoCited: "3" } }
  );
  const byCode = Object.fromEntries(goodItems.map((x) => [x.code, x]));
  assert.equal(byCode.PUR.value, "4.0%"); assert.equal(byCode.PUR.status, "good"); assert.equal(byCode.PUR.statusLabel, "좋음");
  assert.equal(byCode.CPI.value, "€1.25"); assert.equal(byCode.CPI.status, "good");
  assert.equal(byCode.ROAS.value, "200%"); assert.equal(byCode.ROAS.status, "good");
  assert.equal(byCode.AIO.value, "40.0%"); assert.equal(byCode.AIO.status, "good");
  assert.equal(byCode.AEO.value, "30.0%"); assert.equal(byCode.AEO.status, "good");
  const html = byId("tenkeyGrowthGrid").innerHTML;
  assert.match(html, /PUR[\s\S]*과금 전환율[\s\S]*좋음/);
  assert.match(html, /CPI[\s\S]*설치당 광고비[\s\S]*ROAS[\s\S]*AIO[\s\S]*AEO/);

  // 3) Warn (보통) & Bad (주의) boundaries + cited > checked clamping
  const warnBad = Object.fromEntries(T.computeGrowthMetrics(
    { totals: { purchases_30d: 2 }, active: { d30: 400 }, series: [] },
    { money: mockMoney, inputs: { adSpendEur: "500", adInstalls: "100", customRevenueEur: "", aioChecked: "10", aioCited: "2", aeoChecked: "20", aeoCited: "1" } }
  ).map((x) => [x.code, x]));
  assert.equal(warnBad.PUR.value, "0.5%"); assert.equal(warnBad.PUR.status, "bad"); assert.equal(warnBad.PUR.statusLabel, "주의");
  assert.equal(warnBad.CPI.value, "€5.00"); assert.equal(warnBad.CPI.status, "bad");
  assert.equal(warnBad.ROAS.value, "80.0%"); assert.equal(warnBad.ROAS.status, "bad");
  assert.equal(warnBad.AIO.value, "20.0%"); assert.equal(warnBad.AIO.status, "warn"); assert.equal(warnBad.AIO.statusLabel, "보통");
  assert.equal(warnBad.AEO.value, "5.0%"); assert.equal(warnBad.AEO.status, "bad");

  // 4) Regression: *_pct values between 0.1 and 1.0 must NOT be multiplied by 100
  T.renderLocaleRoi({ locale_roi: [{ locale: "ko", users: 200, dau: 200, d1_pct: 42.0, d7_pct: 12.5, paying_pct: 0.5, revenue_eur: 100, crash_pct: 0.8 }] });
  const roiHtml = byId("tenkeyOverviewLocaleRoi").innerHTML;
  assert.match(roiHtml, /0\.5%/, "paying_pct 0.5 stays 0.5% (not 50.0%)");
  assert.match(roiHtml, /0\.8%/, "crash_pct 0.8 stays 0.8% (not 80.0%)");
  assert.doesNotMatch(roiHtml, /50\.0%|80\.0%/);
  assert.match(roiHtml, /€0\.50/, "revenue_eur fallback calculates ARPU");

  T.renderBalanceRace103({
    racing: { racer_d1: 0.4, non_racer_d1: 0.3, runs: 50, overclock_pct: 0.5, finish_rate: 0.6 },
    version_compare: [{ app_version: "1.0.3", runs: 50, lv10_14_reach_pct: 0.9, avg_end_lv: 9.5, brink_saves: 2 }],
  });
  const balHtml = byId("tenkeyBalanceRace103").innerHTML;
  assert.match(balHtml, /0\.5%/, "overclock_pct 0.5 stays 0.5%");
  assert.match(balHtml, /0\.9%/, "lv10_14_reach_pct 0.9 stays 0.9%");
  assert.doesNotMatch(balHtml, /50\.0%|90\.0%/);
});

test("issue severity grading (Critical=real crash only, High/Medium/Low), 이슈발생 rename, and 1-day default", () => {
  const { window } = pageFixture(async () => ({ ok: true, data: SERVER_CONFIG }));
  const T = window.ConsoleTenkey;
  // Critical = real app crashes (unclean_exit/native_crash/oom) & save corruption only
  assert.equal(T.issueSeverity("unclean_exit", "crash").label, "Critical");
  assert.equal(T.issueSeverity("save_issue", "app").label, "Critical");
  assert.equal(T.issueSeverity("suspect", "app").label, "Critical");
  // Non-fatal script/server/memory errors = High (even when stored in crash_reports)
  assert.equal(T.issueSeverity("script_error", "crash").label, "High");
  assert.equal(T.issueSeverity("script_error", "app").label, "High");
  assert.equal(T.issueSeverity("server_error", "app").label, "High");
  assert.equal(T.issueSeverity("memory_warning", "app").label, "High");
  // Temporary freeze/stall that resumed without crashing = Medium
  assert.equal(T.issueSeverity("anr_suspect", "crash").label, "Medium");
  assert.equal(T.issueSeverity("stall", "app").label, "Medium");
  assert.equal(T.issueSeverity("ux_fail", "app").label, "Medium");
  // Simple frame hitch & general inquiries = Low
  assert.equal(T.issueSeverity("hitch", "app").label, "Low");
  assert.equal(T.issueSeverity("other", "ask", "결제 환불 문의").label, "High");
  assert.equal(T.issueSeverity("other", "ask", "재밌어요 응원합니다").label, "Low");
  assert.match(T.severityBadge("unclean_exit", "crash"), /data-sev="critical"[^>]*>Critical</);
  assert.match(T.severityBadge("anr_suspect", "crash"), /data-sev="medium"[^>]*>Medium</);
  assert.match(T.severityBadge("hitch", "app"), /data-sev="low"[^>]*>Low</);
  // Next-build resolved crashes show calm '다음 빌드 해결' instead of alarming severity, unless regressed (back=true)
  assert.match(
    T.severityBadge("unclean_exit", "crash", "", { status: "fixed", fixed_in_build: 51, live_build: 50, pending_release: true, back: false }),
    /data-sev="next-build"[^>]*>다음 빌드 해결</
  );
  assert.match(
    T.severityBadge("script_error", "crash", "", { status: "fixed", fixed_in_build: 43, live_build: 43, pending_release: false, back: false }),
    /data-sev="resolved"[^>]*>해결됨</
  );
  assert.match(
    T.severityBadge("unclean_exit", "crash", "", { status: "fixed", fixed_in_build: 51, live_build: 51, pending_release: false, back: true }),
    /data-sev="critical"[^>]*>Critical</
  );
  assert.match(
    T.severityBadge("script_error", "crash", "", { status: "fixed", fixed_in_build: 51, live_build: 51, pending_release: false, back: true }),
    /data-sev="high"[^>]*>High</
  );

  const html = source("index.html");
  assert.match(html, /id="tenkeyIssueDays"[^>]*><option value="1" selected>최근 1일<\/option>/);
  assert.match(html, /id="tenkeyCrashDays"[^>]*><option value="1" selected>최근 1일<\/option>/);
  assert.match(html, /data-issue-tab="crash"[^>]*>이슈발생<\/button>/);
});

test("2026-12-26 LiveOps studio suite: patch compare, playtime dist, markers, LTV, 1.0.6 funnel, reviews, push, alerts", () => {
  const { window } = pageFixture(async () => ({ ok: true, data: SERVER_CONFIG }));
  const T = window.ConsoleTenkey;
  for (const code of ["invalid_webhook", "invalid_segment", "invalid_reason", "invalid_copy", "invalid_day", "invalid_label", "invalid_category", "no_channel"]) {
    assert.doesNotMatch(T.errorText({ message: code }), /알 수 없는 오류|요청을 처리하지 못했습니다:/, `Korean error text for ${code}`);
  }
  const html = source("index.html");
  for (const id of [
    "tenkeyPlaytimeDist", "tenkeyOverviewPatchCompare",
    "tenkeyLtvPanel", "tenkeyLtvTable", "tenkeyTtfpWrap",
    "tenkeyStoreReviewsPanel", "tenkeyWatchReviewsSummary", "tenkeyWatchReviewsList",
    "tenkeyNoticesTabs", "tenkeyNoticePushPane", "tenkeyPushForm", "tenkeyPushPreview", "tenkeyPushHistoryTable",
    "tenkeyEconV106", "tenkeyEconV106Body",
    "tenkeyOpsAlertsForm", "tenkeyOpsAlertsTest", "tenkeyOpsAlertsLogs",
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `console HTML exposes LiveOps container #${id}`);
  }
  assert.match(source("theme.css"), /--hd-bg: #0b0d11;[\s\S]*\.tk-seg-bar[\s\S]*\.tk-anno-v[\s\S]*\.tk-ltv-cell[\s\S]*\.tk-v106-kpis[\s\S]*\.tk-rev-feed[\s\S]*\.tk-push-preview[\s\S]*\.tk-alert-channels/);
});
