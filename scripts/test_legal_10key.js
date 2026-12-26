#!/usr/bin/env node
// 10key Survival legal contract (updated 2026-12-12):
// - Shared House Duck Privacy Policy (en/ko/de) covers 10key Survival in section 13.
// - 10key Survival has its own Terms of Use in en/ko/de (11 sections + #warning-copying).
// - /10key/privacy/{en,ko,de}.html redirect to /privacy/{locale}.html#section-13.
// - Entry pages (/10key/privacy/index.html, /10key/terms/index.html) carry full English text and auto-route ko/de.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoDir = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repoDir, file), "utf8");
const exists = (file) => fs.existsSync(path.join(repoDir, file));
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const locales = ["en", "ko", "de"];
const platforms = ["itch.io", "Nekoland", "GamePix", "Google Play", "App Store"];
const noSteam = (plain, where) => assert.ok(!plain.includes("Steam"), `${where} does not name Steam`);
const noPersonalPhone = (html, where) => assert.ok(!html.includes("7620 3959"), `${where} does not expose personal phone`);
const quirkyOnlyPrivacy = /AppLovin|yakwon|약원|Sign in with Apple|Apple로 로그인|젬|Quick Report|간단하게 제보/i;
const quirkyOnly = /AdMob|AppLovin|yakwon|약원|Remove Ads|광고 제거|Sign in with Apple|Apple로 로그인|젬|\bUMP\b|Quick Report|간단하게 제보/i;
const HEADING13 = { en: "13. 10key Survival", de: "13. 10key Survival", ko: "13. 딸깍 서바이벌 (10key Survival)" };

function section13(locale) {
  const html = read(`privacy/${locale}.html`);
  const start = html.indexOf(`<h2 id="section-13">${HEADING13[locale]}</h2>`);
  const end = html.indexOf('<h2 id="section-14">');
  assert.ok(start > 0 && end > start, `${locale}: 10key Survival is section 13, followed by section 14`);
  return html.slice(start, end);
}

test("shared privacy policy covers 10key Survival in section 13 across en/ko/de", () => {
  const facts = {
    en: [/Firebase Analytics/, /Google Ads/, /ATT/, /eu-west-1/, /seasonal|time-limited/i, /Resend/, /TDDDG/, /12 months/, /support@houseduck\.in/, /Hold to delete account/i, /Restore purchases/i],
    ko: [/Firebase Analytics/, /Google Ads/, /ATT/, /eu-west-1/, /기간제 랭킹/, /Resend/, /TDDDG/, /12개월/, /support@houseduck\.in/, /길게 눌러 계정 삭제/, /구매 복원/],
    de: [/Firebase Analytics/, /Google Ads/, /ATT/, /eu-west-1/, /saisonal|zeitlich begrenzt/i, /Resend/, /TDDDG/, /12 Monate/, /support@houseduck\.in/, /Löschen|Konto löschen/i, /Käufe wiederherstellen/i],
  };
  const ids = {};
  for (const locale of locales) {
    const html = read(`privacy/${locale}.html`);
    ids[locale] = (html.match(/id="section-\d+"/g) || []).join(",");
    assert.match(html, /datetime="2026-12-26"/, `${locale}: last updated 2026-12-26`);
    noPersonalPhone(html, `privacy/${locale}.html`);
    const beforeHistory = html.slice(0, html.indexOf('id="section-15"'));
    assert.doesNotMatch(beforeHistory, /Tenjin|Meta Pixel|Meta Platforms|Conversions API|fbclid|_fbp|_fbc/i, `${locale}: no retired Meta/Tenjin ad tracking before history`);
    for (const anchor of ['id="data-use"', 'id="10key"', 'id="10key-prereg"', 'id="10key-delete"']) {
      assert.ok(html.includes(anchor), `privacy/${locale}.html: ${anchor}`);
    }
    const s13 = section13(locale);
    const plain = text(s13);
    for (const fact of facts[locale]) assert.match(plain, fact, `${locale} section 13: ${fact}`);
    for (const platform of platforms) assert.ok(plain.includes(platform), `${locale} section 13 names ${platform}`);
    noSteam(plain, `${locale} section 13`);
    assert.doesNotMatch(plain, /CrazyGames/i, `${locale} section 13 names no CrazyGames`);
    assert.doesNotMatch(plain, quirkyOnlyPrivacy, `${locale} section 13: no Quirky-Ball-only feature`);
    assert.match(plain, /AdMob/, `${locale} section 13 discloses AdMob`);
    assert.match(plain, /\bUMP\b/, `${locale} section 13 discloses UMP`);
    assert.ok(s13.includes(`href="/10key/terms/${locale}.html"`), `${locale} section 13 links its own localized 10key terms`);
    assert.ok(s13.includes('href="https://www.gamepix.com/privacy-cookie"'), `${locale} section 13 links GamePix privacy`);
  }
  assert.equal(ids.ko, ids.en, "ko and en privacy have identical section anchors");
  assert.equal(ids.de, ids.en, "de and en privacy have identical section anchors");
});

test("10key Survival has concise, consistent Terms in en/ko/de", () => {
  const required = {
    en: [/seasonal \(time-limited\) rankings/i, /327r/, /Germany/i, /odds/i, /no cash/i, /support@houseduck\.in/],
    ko: [/기간제 랭킹/, /327r/, /독일/, /확률/, /현금/, /support@houseduck\.in/],
    de: [/zeitlich begrenzte \(saisonale\) Ranglisten/i, /327r/, /Deutschland|deutschen Rechts/i, /Wahrscheinlichkeit/i, /Geldwert|Barwert/i, /support@houseduck\.in/],
  };
  for (const locale of locales) {
    const file = `10key/terms/${locale}.html`;
    const html = read(file);
    const plain = text(html);
    assert.equal((html.match(/<h2 id="section-/g) || []).length, 11, `${file}: 11 sections`);
    for (const marker of ["<!-- 문서 메타데이터 시작", "<!-- 문서 메타데이터 끝 -->", "<!-- 문서 본문 시작", "<!-- 문서 본문 끝 -->", "data-legal-content", "data-toc-list", 'id="warning-copying"', 'class="legal-warning"']) {
      assert.ok(html.includes(marker), `${file}: ${marker}`);
    }
    assert.ok(html.indexOf("문서 메타데이터 끝") < html.indexOf("문서 본문 시작"), `${file}: metadata before body`);
    assert.match(html, /datetime="2026-12-26"/, `${file}: last updated 2026-12-26`);
    noPersonalPhone(html, file);
    const bodyBeforeHistory = text(html.slice(0, html.indexOf('<h2 id="section-11">')));
    noSteam(bodyBeforeHistory, `${file} before revision history`);
    assert.doesNotMatch(bodyBeforeHistory, /CrazyGames/i, `${file} before revision history names no CrazyGames`);
    assert.doesNotMatch(plain, quirkyOnly, `${file}: no Quirky-Ball-only feature`);
    for (const platform of platforms) assert.ok(plain.includes(platform), `${file} names ${platform}`);
    for (const fact of required[locale]) assert.match(plain, fact, `${file}: ${fact}`);
    assert.ok(html.includes(`href="/privacy/${locale}.html#section-13"`), `${file}: links its privacy section`);
    assert.ok(html.includes('href="mailto:support@houseduck.in"'), `${file}: contact`);
    assert.ok(html.includes("Ringstr. 23, 61476 Kronberg im Taunus"), `${file}: operator address`);
  }
});

test("10key privacy routes, terms selectors, and entry pages stay wired across en/ko/de", () => {
  for (const locale of locales) {
    const redirect = read(`10key/privacy/${locale}.html`);
    assert.ok(redirect.includes(`http-equiv="refresh" content="0;url=/privacy/${locale}.html#section-13"`), `${locale}: redirect to section 13`);
    assert.ok(redirect.includes(`rel="canonical" href="https://houseduck.in/privacy/${locale}.html"`), `${locale}: shared canonical`);
    assert.ok(redirect.includes(`href="/privacy/${locale}.html#section-13"`), `${locale}: continue link`);
    assert.doesNotMatch(redirect, /data-legal-content/, `${locale}: redirect stub only`);
    assert.ok(read(`terms/${locale}.html`).includes(`href="../10key/terms/${locale}.html"`), `${locale}: terms selector links localized 10key terms`);
  }
  assert.ok(!exists("10key/terms/ja.html") && !exists("10key/privacy/ja.html"), "10key has no ja legal page");
  const home = read("10key/index.html");
  assert.match(home, /href="terms\/"/);
  assert.match(home, /href="privacy\/"/);
  assert.match(home, /<h1 id="game-title">.*10key Survival.*딸깍 서바이벌.*<\/h1>/, "/10key/ shows both store names");
  const sitemap = read("sitemap.xml");
  assert.ok(!sitemap.includes("https://houseduck.in/10key/privacy/"), "10key privacy redirects stay out of sitemap");
  for (const file of ["privacy/index.html", "10key/privacy/index.html"]) {
    const html = read(file);
    assert.doesNotMatch(html.slice(html.indexOf('<h2 id="section-13">'), html.indexOf('<h2 id="section-14">')), /CrazyGames/, `${file}: no CrazyGames in section 13`);
  }
  const termsEntry = read("10key/terms/index.html");
  assert.doesNotMatch(termsEntry.slice(0, termsEntry.indexOf('<h2 id="section-11">')), /CrazyGames/, "10key/terms/index.html: no CrazyGames before revision history");
});

test("the odds chooser links every localized odds page", () => {
  const html = read("10key/odds/index.html");
  for (const locale of ["ko", "en", "ja", "de", "zh"]) {
    assert.ok(html.includes(`href="${locale}.html"`), `${locale}: language link`);
  }
  assert.doesNotMatch(html, /<table\b/, "the chooser has no inline legacy odds table");
});

test("the localized odds pages list 1.0.6 and live 1.0.3–1.0.5 odds", () => {
  for (const [file, lang] of [["ko", "ko"], ["en", "en"], ["ja", "ja"], ["de", "de"], ["zh", "zh-Hant"]]) {
    const html = read(`10key/odds/${file}.html`);
    assert.ok(html.includes(`<html lang="${lang}"`), `${file}: page language`);
    assert.match(html, /data-box="basic-106" data-odds-sum="100"/);
    assert.match(html, /data-box="rare-106" data-odds-sum="100"/);
    assert.match(html, /data-odds="revive-106" data-odds-sum="100"/);
    assert.match(html, /data-odds="revive" data-odds-sum="100"/);
    assert.match(html, /data-odds="race-box-106" data-odds-sum="100"/);
    assert.match(html, /data-box="basic-103" data-odds-sum="100"/);
    assert.match(html, /data-box="rare-103" data-odds-sum="100"/);
    assert.match(html, /data-odds="race-box" data-odds-sum="100"/);
    const content = text(html);
    for (const odds106 of ["32.00%", "42.00%", "21.20%", "3.20%", "1.15%", "0.42%", "0.03%", "5.00%", "75.50%", "17.00%", "2.25%", "0.25%", "25.00%", "30.00%", "45.00%", "22%", "26%", "7%", "6%", "13%", "100.00%"])
      assert.ok(content.includes(odds106), `${file} 1.0.6: ${odds106}`);
    for (const odds103 of ["62.00%", "34.37%", "1.50%", "0.85%", "1.23%", "0.05%", "78.10%", "18.00%", "3.35%", "0.55%", "28%", "24%"])
      assert.ok(content.includes(odds103), `${file} 1.0.3–1.0.5: ${odds103}`);
    assert.ok(content.includes("4.167%"));
    assert.match(content, /1\.0\.6/);
    assert.match(content, /1\.0\.3/);
    // Every data-odds-sum="100" table's first probability column must sum to exactly 100.00%
    for (const m of html.matchAll(/<table[^>]*data-odds-sum="100"[^>]*>([\s\S]*?)<\/table>/g)) {
      const rows = [...m[1].matchAll(/<tr><td>(?!<strong>)[^<]+<\/td><td>([0-9.]+)%<\/td>/g)];
      assert.ok(rows.length >= 3, `${file}: odds table has rows`);
      const total = rows.reduce((s, r) => s + Number(r[1]), 0);
      assert.ok(Math.abs(total - 100) < 1e-6, `${file}: odds sum is ${total}, expected 100`);
    }
  }
});
