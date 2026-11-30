#!/usr/bin/env node
// 10KEY legal contract (2026-10-19): the shared House Duck Privacy Policy covers 10KEY in section 13, 10KEY has its
// own Terms like Quirky Ball, /10key/privacy/ redirects to that section, and both documents read correctly on every
// platform (itch.io, Nekoland, GamePix, Google Play, the Apple App Store; Steam is no platform, docs/spec_platforms.md in the game repo; CrazyGames is dropped since 2026-11-01). Terms: English + Korean only; the shared
// privacy policy also has German (owner 2026-10-20), whose section 13 links the English 10KEY Terms.
// Owner decision (22), 2026-10-20: the Android / iOS apps have a House Duck guest account (age question, nickname,
// anonymous Supabase Auth login) and in-app purchases (gem keycaps, Revive Pass); privacy v4.3 and terms v1.1 say so.
// 2026-10-31 (owner: bring the pages up to date): server-kept progress with a guest account (no run offline there), the age
// question at the first SHOP visit, the Google / Apple link, problem reports, the ROBOT PACK in place of the Revive Pass,
// modules / Rare Parts with the odds page, the GamePix web version; terms v1.2.
// 2026-11-01 (owner): CrazyGames dropped (no platform sign-in text, no avatars); season rankings (one calendar quarter, this + last
// season, all-time best kept for the profile); itch.io and GamePix use a guest account (anonymous sign-in + nickname) only for the
// online ranking and send finished runs, progress stays in the browser; daily / weekly quests (reward record kept 35 days) and module
// draw tickets; the daily reminder (local, 20:00) and the store review prompt; terms v1.3.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoDir = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repoDir, file), "utf8");
const exists = (file) => fs.existsSync(path.join(repoDir, file));
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const locales = ["en", "ko"];
const platforms = ["itch.io", "Nekoland", "GamePix", "Google Play", "App Store"];
// 2026-11-19 (legal1119): 10key Survival is not on Steam, so no current text may name it (the revision history may).
const noSteam = (plain, where) => assert.ok(!plain.includes("Steam"), `${where} does not name Steam`);
// (Firebase left this list on 2026-11-25: the Android/iOS apps of 10key use it, section 13.)
// Quirky-Ball-only features that must not leak into the 10KEY documents. Gems (gem keycaps / 보석 키캡), the age
// question and the age band became 10KEY features on 2026-10-20 (mobile guest account and shop), so they left this list.
const quirkyOnly = /AdMob|AppLovin|Starter|yakwon|약원|Remove Ads|광고 제거|Sign in with Apple|Apple로 로그인|젬|\bUMP\b|\bATT\b|Quick Report|간단하게 제보|연령대|출생 연도/i;

// Store names (owner 2026-10-20, before release): 10key Survival in English and German, 딸깍 서바이벌 in Korean.
// 10KEY was only the project name; URLs, file names and anchors (/10key/, #10key, #section-13) stay as they are.
const HEADING13 = { en: "13. 10key Survival", de: "13. 10key Survival", ko: "13. 딸깍 서바이벌 (10key Survival)" };

function section13(locale) {
  const html = read(`privacy/${locale}.html`);
  const start = html.indexOf(`<h2 id="section-13">${HEADING13[locale]}</h2>`);
  const end = html.indexOf('<h2 id="section-14">');
  assert.ok(start > 0 && end > start, `${locale}: 10KEY is section 13, followed by section 14`);
  return html.slice(start, end);
}

test("the shared privacy policy describes 10KEY in section 13 with the confirmed facts", () => {
  const facts = {
    en: [/offline/, /only on your device or in your browser’s storage/, /does not receive this save/, /board of the current season and the board of the last season/, /one calendar quarter/,
      /separate part \(schema\)/, /without sending an account or player identifier/, /IP address and HTTP request metadata/,
      /depth, scrap, combo, number of skills, how the run ended, game build, platform name and an anti-cheat flag/,
      /Art\. 6\(1\)\(b\)/, /Art\. 6\(1\)\(f\)/, /eu-west-1/, /independent controller/,
      /top 100 places of each board/, /35 days/, /90 days/, /6 months \(183 days\)/, /no analytics SDK and no advertising SDK of (its|their) own/,
      /no advertising identifiers/, /no payment card data/, /not directed to children under 14/, /permission of a parent or guardian/, /human review/,
      // Android / iOS guest account and in-app purchases (2026-10-20)
      /signs in anonymously at Supabase Auth \(no email address, no password, no phone number\)/, /year and month themselves are not saved and not sent/,
      /Under 14: no account is kept/, /stored only in the app’s save on your device/, /one-way hash \(SHA-256\) of your login ID/,
      /passes no account identifier to Apple/, /Art\. 6\(1\)\(c\)/, /Google and Apple process in-app purchases/, /Hold to delete account/,
      /unless another House Duck game uses the same login/, /kept without the link to your account/, /Logging out does not delete/,
      /The Android and iOS apps show no ads/],
    ko: [/오프라인/, /기기 또는 브라우저 저장소에만 저장/, /저장 데이터를 받지 않습니다/, /이번 시즌의 순위표와 지난 시즌의 순위표/, /달력상 한 분기/,
      /별도 영역\(스키마\)/, /계정이나 플레이어 식별자를 보내지 않습니다/, /IP 주소와 HTTP 요청 메타데이터/,
      /깊이, 스크랩, 콤보, 스킬 수, 플레이가 끝난 원인, 게임 빌드, 플랫폼 이름, 부정행위 방지 표시/,
      /제6조 제1항 b호/, /제6조 제1항 f호/, /eu-west-1/, /독립된 개인정보처리자/,
      /상위 100위/, /35일/, /90일/, /6개월\(183일\)/, /분석 SDK도 광고 SDK도 포함되어 있지 않으며/,
      /광고 식별자를 받지 않습니다/, /결제 카드 정보를 받지 않습니다/, /만 14세 미만/, /부모 또는 보호자의 허락/, /사람의 검토/,
      /Supabase Auth에 익명으로 로그인하고\(이메일 주소, 비밀번호, 전화번호 없음\)/, /해와 달 자체는 저장하지도, 전송하지도 않습니다/,
      /만 14세 미만: 계정을 유지하지 않습니다/, /기기의 앱 저장 데이터에만 보관/, /로그인 ID의 단방향 해시\(SHA-256\)/,
      /Apple에 계정 식별자를 전달하지 않습니다/, /제6조 제1항 c호/, /Google과 Apple ?은 Android 및 iOS 앱의 인앱 구매/, /길게 눌러 계정 삭제/,
      /다른 House Duck 게임이 같은 로그인을 쓰지 않으면/, /계정과의 연결 없이 보관/, /로그아웃해도 당사 서버의 계정 데이터는 삭제되지 않습니다/,
      /Android 및 iOS 앱에는 광고가 없습니다/],
  };
  for (const locale of locales) {
    const section = section13(locale);
    const plain = text(section);
    for (const fact of facts[locale]) assert.match(plain, fact, `${locale} section 13: ${fact}`);
    for (const platform of platforms) assert.ok(plain.includes(platform), `${locale} section 13 names ${platform} as an example platform`);
    noSteam(plain, `${locale} section 13`);
    assert.doesNotMatch(plain, quirkyOnly, `${locale} section 13: no Quirky-Ball-only feature`);
    assert.ok(section.includes(`href="/10key/terms/${locale}.html"`), `${locale} section 13 links the 10KEY terms`);
    assert.ok(section.includes("support@houseduck.in"), `${locale} section 13 names the deletion contact`);
  }
});

test("the shared policy scopes sections 2 to 12 to Quirky Ball and the website", () => {
  const scope = {
    en: ["The titles currently covered are the mobile game <strong>Quirky Ball</strong> (Android, iOS) and the arcade game <strong>10key Survival</strong>.",
      "Sections 2 to 12 describe Quirky Ball 2.0.0 and later and the website, unless stated otherwise.",
      "A guest account is created when Quirky Ball is first used.", "are required to provide Quirky Ball."],
    ko: ["현재 본 방침이 적용되는 타이틀은 모바일 게임 <strong>Quirky Ball</strong>(Android, iOS)과 아케이드 게임 <strong>딸깍 서바이벌</strong>(10key Survival)입니다.",
      "제2항부터 제12항까지는 별도의 언급이 없는 한 Quirky Ball 2.0.0 이후 버전과 웹사이트를 기준으로 설명합니다.",
      "Quirky Ball을 처음 이용할 때 게스트 계정이 생성됩니다.", "Quirky Ball을 제공하기 위해서는 게스트 UID,"],
  };
  for (const locale of locales) {
    const html = read(`privacy/${locale}.html`);
    for (const phrase of scope[locale]) assert.ok(html.includes(phrase), `${locale}: ${phrase}`);
    assert.match(html, /datetime="2026-11-30"/, `${locale}: last updated 2026-11-30`);
    assert.equal((html.match(/id="section-15"/g) || []).length, 1, `${locale}: Changes is section 15`);
  }
});

test("the German shared policy has the same section 13 and Quirky Ball scoping", () => {
  const section = section13("de");
  const plain = text(section);
  const facts = [/offline/, /nur auf Ihrem Gerät oder im Speicher Ihres Browsers/, /erhält diesen Spielstand nicht/,
    /Rangliste der aktuellen Saison und die Rangliste der letzten Saison/, /ein Kalenderquartal/, /getrennten Teil \(Schema\)/, /ohne eine Konto- oder Spielerkennung zu senden/,
    /IP-Adresse und HTTP-Anfrage-Metadaten/,
    /Tiefe, Scrap, Combo, Anzahl der Fähigkeiten, wie der Run endete, Spielversion \(Build\), Name der Plattform und ein Anti-Cheat-Kennzeichen/,
    /Art\. 6 Abs\. 1 Buchst\. b/, /Art\. 6 Abs\. 1 Buchst\. f/, /eu-west-1/, /eigenständig Verantwortliche/,
    /ersten 100 Plätze jeder Rangliste/, /35 Tagen/, /90 Tagen/,
    /6 Monate \(183 Tage\)/, /kein Analyse-SDK und kein eigenes Werbe-SDK/, /keine Werbekennungen/,
    /keine Zahlungskartendaten/, /nicht an Kinder unter 14 Jahren/, /Erlaubnis eines Elternteils/, /menschliche Überprüfung/,
    /meldet sich dann anonym bei Supabase Auth an \(keine E-Mail-Adresse, kein Passwort, keine Telefonnummer\)/,
    /Jahr und Monat selbst werden weder gespeichert noch gesendet/, /Unter 14: Es wird kein Konto behalten/,
    /nur im Spielstand der App auf Ihrem Gerät gespeichert/, /Einweg-Hash \(SHA-256\) Ihrer Login-ID/, /übergibt die App Apple keine Kontokennung/,
    /Art\. 6 Abs\. 1 Buchst\. c/, /Google und Apple verarbeiten In-App-Käufe/, /HALTEN: KONTO LÖSCHEN/,
    /sofern kein anderes House-Duck-Spiel dieselbe Anmeldung verwendet/, /ohne Verbindung zu Ihrem Konto aufbewahrt/,
    /Das Abmelden löscht die Kontodaten auf unserem Server nicht/, /Die Android- und iOS-Apps zeigen keine Werbung/];
  for (const fact of facts) assert.match(plain, fact, `de section 13: ${fact}`);
  for (const platform of platforms) assert.ok(plain.includes(platform), `de section 13 names ${platform} as an example platform`);
  noSteam(plain, "de section 13");
  assert.doesNotMatch(plain, quirkyOnly, "de section 13: no Quirky-Ball-only feature");
  assert.ok(section.includes('href="/10key/terms/en.html"') && /auf Englisch/.test(plain), "de section 13 links the English 10KEY terms and says so");
  assert.ok(section.includes("support@houseduck.in"), "de section 13 names the deletion contact");
  const html = read("privacy/de.html");
  for (const phrase of ["Die derzeit erfassten Titel sind das Mobile-Spiel <strong>Quirky Ball</strong> (Android, iOS) und das Arcade-Spiel <strong>10key Survival</strong>.",
    "Die Abschnitte 2 bis 12 beschreiben Quirky Ball 2.0.0 und später sowie die Website, sofern nicht anders angegeben.",
    "Ein Gastkonto wird angelegt, wenn Quirky Ball erstmals verwendet wird.", "sind erforderlich, um Quirky Ball bereitzustellen."]) {
    assert.ok(html.includes(phrase), `de: ${phrase}`);
  }
  assert.match(html, /datetime="2026-11-30"/, "de: last updated 2026-11-30");
  const ids = (file) => (read(file).match(/id="section-\d+"/g) || []).join(",");
  assert.equal(ids("privacy/de.html"), ids("privacy/en.html"), "de and en have the same section anchors");
  assert.equal((html.match(/<h3>/g) || []).length, (read("privacy/en.html").match(/<h3>/g) || []).length, "same subsections as en");
});

test("10KEY has its own en/ko Terms in the Quirky Ball structure", () => {
  const titles = {
    en: ["Overview and Acceptance", "The Service", "Accounts and Platforms", "Minors", "Purchases and Refunds", "Ads", "Online Rankings",
      "Fair Play and Prohibited Conduct", "Intellectual Property, Licence and Software Protection", "Statutory Conformity and Rights",
      "Availability and Changes to the Service", "Limitation of Liability", "Termination and Your Data", "Changes to These Terms",
      "Governing Law, Severability and Contact", "Effective Date and Revision History"],
    ko: ["개요 및 동의", "서비스", "계정 및 플랫폼", "미성년자", "구매 및 환불", "광고", "온라인 랭킹", "공정한 플레이 및 금지 행위",
      "지식재산권, 이용 허락 및 소프트웨어 보호", "법정 적합성 및 권리", "서비스 제공 및 변경", "책임의 제한", "이용 종료 및 데이터", "본 약관의 변경",
      "준거법, 분리 가능성 및 연락처", "시행일 및 개정 이력"],
  };
  const required = {
    en: [/guest account only for the online rankings/, /no cash or real-world value and cannot be sold or exchanged for money/, /legitimate refund request/,
      /may show ads \(for example GamePix\)/, /remove or refuse records and exclude the player from the rankings/, /Section 327r/,
      /laws of Germany/, /remaining provisions remain in effect/, /remains playable without them/, /these measures do not stop you from playing the game/i,
      /creates a House Duck guest account for you, without an email address or password/, /Players under 14 play without an account/,
      /Google Play Billing on Android and the App Store on iOS/, /Restore purchases/, /Gems are consumable/,
      /cannot be transferred to another account or player/, /the gems from that purchase are taken back from your gem balance/, /The Android and iOS apps show no ads/,
      /Hold to delete account/, /Effective October 20, 2026 \(v1\.1\)/, /Effective October 31, 2026 \(v1\.2\)/, /Effective November 1, 2026 \(v1\.3\)/, /starting a run needs an internet connection/i,
      /Module draw tickets: in the apps, given as quest rewards/, /module draw tickets are not sold/, /daily and weekly quests/, /board of the current season and of the last season/,
      /a free web demo of 10key Survival \(up to a certain level\)/, /GamePix offers the full game free on the web, with ads shown by GamePix/, /odds page/, /ROBOT PACK/],
    ko: [/게스트 계정을 온라인 랭킹에만 사용하고, itch.io와 새 버전의 Nekoland에서는 로그인한 상태로 게임에서 1대1 문의를 보낼 때도 사용합니다/, /현금 또는 현실 세계의 가치가 없으며, 판매하거나 돈으로 교환할 수 없습니다/, /정당한 환불 요청/,
      /광고를 표시할 수 있습니다\(예: GamePix\)/, /기록을 삭제하거나 받지 않고, 해당 플레이어를 랭킹에서 제외/, /제327r조/,
      /독일법/, /나머지 조항은 계속 효력/, /온라인 기능 없이 계속 플레이할 수 있습니다/, /이러한 조치로 게임을 플레이하지 못하게 되지는 않습니다/,
      /이메일 주소나 비밀번호 없이 House Duck 게스트 계정을 만듭니다/, /만 14세 미만은 계정 없이 플레이합니다/,
      /Android에서는 Google Play 결제, iOS에서는 App Store/, /구매 복원/, /보석은 소모성 상품/,
      /다른 계정이나 다른 플레이어에게 넘길 수 없고/, /그 구매로 받은 보석을 보석 잔액에서 회수/, /Android 및 iOS 앱에는 광고가 없습니다/,
      /길게 눌러 계정 삭제/, /2026년 10월 20일 시행\(v1\.1\)/, /2026년 10월 31일 시행\(v1\.2\)/, /2026년 11월 1일 시행\(v1\.3\)/, /판을 시작하려면 인터넷 연결이 필요/,
      /모듈 뽑기권: 앱에서 퀘스트 보상으로 받으며/, /모듈 뽑기권은 판매하지 않습니다/, /일일 퀘스트와 주간 퀘스트/, /이번 시즌의 순위표와 지난 시즌의 순위표/,
      /무료 웹 데모\(일정 레벨까지\)/, /GamePix가 광고/, /확률 정보 페이지/, /로봇 패키지/],
  };
  for (const locale of locales) {
    const file = `10key/terms/${locale}.html`;
    const html = read(file);
    const plain = text(html);
    titles[locale].forEach((title, index) => {
      assert.ok(html.includes(`<h2 id="section-${index + 1}">${index + 1}. ${title}</h2>`), `${file}: section ${index + 1} ${title}`);
    });
    assert.equal((html.match(/<h2 id="section-/g) || []).length, 16, `${file}: 16 sections`);
    for (const marker of ["<!-- 문서 메타데이터 시작", "<!-- 문서 메타데이터 끝 -->", "<!-- 문서 본문 시작", "<!-- 문서 본문 끝 -->", "data-legal-content", "data-toc-list"]) {
      assert.ok(html.includes(marker), `${file}: ${marker}`);
    }
    assert.ok(html.indexOf("문서 메타데이터 끝") < html.indexOf("문서 본문 시작"), `${file}: metadata before body`);
    assert.match(html, /datetime="2026-11-30"/, `${file}: last updated 2026-11-30 (section 6: analytics tools in the apps; before: sections 2 and 5: item amounts and conditions described in general words and shown in the game; still v1.6, no re-acceptance)`);
    noSteam(text(html.slice(0, html.indexOf('<h2 id="section-16">'))), `${file} before the revision history`);
    assert.doesNotMatch(text(html.slice(0, html.indexOf('<h2 id="section-16">'))), /still in review|심사 중/, `${file}: GamePix is live, not in review (only the revision history may say so)`);
    assert.doesNotMatch(text(html.replace(/<li>[^<]*\(v1\.[012]\)[^<]*/g, "")), /Revive Pass|부활 패스/, `${file}: the Revive Pass is gone (only in the history entries)`);
    for (const platform of platforms) assert.ok(plain.includes(platform), `${file} names ${platform} as an example platform`);
    for (const fact of required[locale]) assert.match(plain, fact, `${file}: ${fact}`);
    assert.doesNotMatch(plain, quirkyOnly, `${file}: no Quirky-Ball-only feature`);
    assert.ok(html.includes(`href="/privacy/${locale}.html#section-13"`), `${file}: links its privacy section`);
    assert.ok(html.includes('href="mailto:support@houseduck.in"'), `${file}: contact`);
    assert.ok(html.includes("Ringstr. 23, 61476 Kronberg im Taunus"), `${file}: operator address`);
  }
});

test("10KEY privacy URLs redirect to the shared policy and the terms selector offers 10KEY", () => {
  for (const locale of locales) {
    const redirect = read(`10key/privacy/${locale}.html`);
    assert.ok(redirect.includes(`http-equiv="refresh" content="0;url=/privacy/${locale}.html#section-13"`), `${locale}: redirect to section 13`);
    assert.ok(redirect.includes(`rel="canonical" href="https://houseduck.in/privacy/${locale}.html"`), `${locale}: shared canonical`);
    assert.ok(redirect.includes(`href="/privacy/${locale}.html#section-13"`), `${locale}: continue link`);
    assert.doesNotMatch(redirect, /data-legal-content/, `${locale}: the old standalone notice is gone`);
    assert.ok(read(`terms/${locale}.html`).includes(`href="../10key/terms/${locale}.html"`), `${locale}: terms selector card`);
  }
  for (const locale of ["de", "ja"]) {
    assert.ok(!exists(`10key/terms/${locale}.html`) && !exists(`10key/privacy/${locale}.html`), `10KEY has no ${locale} legal page`);
  }
  const home = read("10key/index.html");
  assert.match(home, /href="terms\/"/);
  assert.match(home, /href="privacy\/"/);
  const sitemap = read("sitemap.xml");
  assert.ok(!sitemap.includes("https://houseduck.in/10key/privacy/"), "10KEY privacy redirects stay out of the sitemap");
});

test("public pages use the store names; the old name 10KEY appears only in the dated rename log line", () => {
  const pages = ["privacy/en.html", "privacy/ko.html", "privacy/de.html", "privacy/index.html", "quirky-ball/privacy/index.html",
    "10key/privacy/index.html", "10key/privacy/en.html", "10key/privacy/ko.html", "10key/terms/en.html", "10key/terms/ko.html",
    "10key/terms/index.html", "terms/en.html", "terms/ko.html", "terms/de.html", "10key/index.html"];
  const renameLine = /^(Name update October 20, 2026|Namensänderung 20\. Oktober 2026|2026년 10월 20일 명칭 변경) — /;
  for (const file of pages) {
    const html = read(file);
    const korean = /<html lang="ko"/.test(html) && !file.startsWith("10key/index");
    assert.ok(html.includes(korean ? "딸깍 서바이벌" : "10key Survival"), `${file}: names the game by its store name`);
    if (korean) assert.match(text(html), /딸깍 서바이벌 ?\(10key Survival\)/, `${file}: ties the Korean name to 10key Survival`);
    const items = html.split(/<li>/).filter((part) => part.includes("10KEY"));
    assert.ok((html.match(/10KEY/g) || []).length === items.length && items.length <= 1, `${file}: 10KEY at most once, in a list item`);
    for (const item of items) {
      assert.match(text(item), renameLine, `${file}: 10KEY only in the October 20, 2026 rename entry`);
      assert.match(item, /10key Survival/, `${file}: rename entry names the new name`);
    }
  }
  const privacyLogs = { en: "privacy/en.html", ko: "privacy/ko.html", de: "privacy/de.html" };
  for (const file of Object.values(privacyLogs)) assert.equal((read(file).match(/10KEY/g) || []).length, 1, `${file}: one rename entry`);
  const home = read("10key/index.html");
  assert.match(home, /<h1 id="game-title">.*10key Survival.*딸깍 서바이벌.*<\/h1>/, "/10key/ shows both store names");
});

// 2026-10-25: section 13 lists the run record (every finished run, store apps, install ID) in every language; kept 60 days since
// 2026-11-17 (was 90; server run_stats_retention + the tenkey_data_keep list).
test("section 13 covers the 10key Survival run records in every language", () => {
  for (const [locale, words] of Object.entries({ en: ["<td>Run records</td>", "at most 24 per run", "Run records: deleted after 60 days", "Desktop versions and test builds send none of them"],
    ko: ["<td>판 기록</td>", "한 판에 최대 24장", "판 기록: 60일 후 삭제됩니다", "데스크톱 버전과 테스트 빌드는 이 신호를 하나도 보내지 않습니다"],
    de: ["<td>Run-Protokolle</td>", "höchstens 24 pro Run", "Run-Protokolle: werden nach 60 Tagen gelöscht", "Desktop-Versionen und Testversionen senden keines davon"] })) {
    const html = fs.readFileSync(path.join(repoDir, "privacy", `${locale}.html`), "utf8");
    const s13 = html.slice(html.indexOf('id="section-13"'), html.indexOf('id="section-14"'));
    for (const w of words) assert.ok(s13.includes(w), `${locale}: ${w}`);
  }
});

// 2026-10-24: section 13 tells visitors about the launch pre-registration on /10key/ (consent, Resend, 30 days).
// 2026-10-30 (owner): single step (done on sign-up, receipt with cancel link) and the optional Google Ads conversion
// measurement that only loads after "Allow" (consent, TDDDG section 25).
test("section 13 covers the 10key Survival launch pre-registration in every language", () => {
  for (const [locale, words] of Object.entries({ en: ["Done on sign-up", "Ad measurement:", "Section 25(1) TDDDG", "Art. 6(1)(a) GDPR", "Resend", "30 days"], ko: ["신청 즉시 완료", "광고 성과 측정:", "TDDDG 제25조 제1항", "제6조 제1항 a호", "Resend", "30일"], de: ["Mit dem Absenden abgeschlossen", "Werbemessung:", "§ 25 Abs. 1 TDDDG", "Art. 6 Abs. 1 lit. a DSGVO", "Resend", "30 Tagen"] })) {
    const html = fs.readFileSync(path.join(repoDir, "privacy", `${locale}.html`), "utf8");
    const s13 = html.slice(html.indexOf('id="section-13"'), html.indexOf('id="section-14"'));
    assert.match(s13, /id="10key-prereg"/, `${locale}: pre-registration subsection`);
    for (const w of words) assert.ok(s13.includes(w), `${locale}: ${w}`);
  }
});

// 2026-10-31 (owner: "홈페이지 확률정보랑 이용약관 개인정보 처리방침 최신화"): section 13 says what the game does today in every
// language: server-kept progress and the run ticket for guest accounts, the age question at the first SHOP visit, the
// Google / Apple link, problem reports (7 days), the ROBOT PACK record (no Revive Pass row), the GamePix web version
// (nothing sent to House Duck, the GamePix policy linked); localized odds pages mirror the current client popup.
test("section 13 covers server-kept progress, problem reports, the ROBOT PACK and GamePix in every language", () => {
  const words = {
    en: ["<td>Run tickets</td>", "<td>1:1 inquiries (problem reports)</td>", "<td>ROBOT PACK</td>", "<h3>Web version on GamePix</h3>", "Starting a run needs an internet connection",
      "at your first visit to the SHOP", "Linking Google or Apple (optional)", "Problem reports: deleted 7 days after they were sent", "the only third-party SDK in it is the GamePix SDK"],
    ko: ["<td>판 티켓</td>", "<td>1대1 문의(문제 제보)</td>", "<td>로봇 패키지</td>", "<h3>GamePix 웹 버전</h3>", "판을 시작하려면 인터넷 연결이 필요합니다",
      "처음 상점(SHOP)에 들어갈 때", "Google 또는 Apple 계정 연동(선택)", "문제 제보: 보낸 지 7일 후 삭제", "게임 안의 제3자 SDK는 GamePix SDK뿐입니다"],
    de: ["<td>Run-Tickets</td>", "<td>1:1-Anfragen (Problemmeldungen)</td>", "<td>ROBOT PACK</td>", "<h3>Webversion auf GamePix</h3>", "Zum Starten eines Runs ist eine Internetverbindung nötig",
      "beim ersten Besuch im SHOP", "Verknüpfung mit Google oder Apple (optional)", "Problemmeldungen: werden 7 Tage nach dem Senden gelöscht", "das einzige SDK eines Dritten darin ist das GamePix SDK"],
  };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    assert.ok(s13.includes('href="https://www.gamepix.com/privacy-cookie"'), `${locale}: links the GamePix privacy policy`);
    assert.doesNotMatch(s13, /<td>Revive Pass<\/td>|<td>부활 패스<\/td>/, `${locale}: no Revive Pass row`);
    assert.doesNotMatch(text(s13), /Sign in with Apple|Apple로 로그인/i, `${locale}: no Quirky Ball sign-in wording`);
  }
});

// 2026-11-08 (owner via lead): section 13 says what the web stores and the new signals really do. GamePix is still in review
// (not live) and, like Nekoland (live, the Lv 8 demo), may call only the ranking / guest-account requests (NetGuard GAMEPIX_RPCS);
// Nekoland's own cloud save and SDK events are left to Nekoland's terms; app issue reports carry the install ID only for 14+ players
// with an account (IssueReport.id_ok), 30 days; run timelines and first-time steps (TraceUplink) are kept 60 days.
test("section 13 covers Nekoland, the live GamePix version, app issue reports and run timelines in every language", () => {
  const words = {
    en: ["<h3>Web version on Nekoland</h3>", "On GamePix, the full game is free on the web, with ads shown by GamePix", "older Nekoland versions send House Duck nothing",
      "the GamePix version sends House Duck nothing", "Nekoland’s own platform keeps a cloud save of the game", "<td>App issue reports (Android and iOS apps, itch.io, newer versions on Nekoland)</td>",
      "added only for players with a guest account who have accepted the Terms and have not answered the age question as under 14", "App issue reports: deleted after 30 days.",
      "<td>Run timelines and first-time steps (Android and iOS apps with a guest account, itch.io, newer versions on Nekoland)</td>", "Run timelines and first-time steps: deleted after 60 days.",
      "only the basic crash report and the app issue reports described under"],
    ko: ["<h3>Nekoland 웹 버전</h3>", "GamePix에서는 전체 게임을 웹에서 무료로 플레이할 수 있으며", "Nekoland 버전은 House Duck에 아무것도 보내지 않습니다",
      "GamePix 버전은 House Duck에 아무것도 보내지 않습니다", "Nekoland 자체 플랫폼은 게임의 클라우드 저장 데이터를 보관하고", "<td>앱 이상 보고(Android 및 iOS 앱, itch.io, 새 버전의 Nekoland)</td>",
      "연령 질문에 만 14세 미만으로 답하지 않은 플레이어에게만 설치 ID(아래 참조)를 붙이고", "앱 이상 보고: 30일 후 삭제됩니다.",
      "<td>판 진행 기록과 첫 이용 단계(게스트 계정이 있는 Android 및 iOS 앱, itch.io, 새 버전의 Nekoland)</td>", "판 진행 기록과 첫 이용 단계: 60일 후 삭제됩니다.",
      "기본 충돌 보고서와 앱 이상 보고(\"충돌 보고서, 일일 이용 횟수와 판 기록\" 참조)만 식별자 없이 계속 보냅니다"],
    de: ["<h3>Webversion auf Nekoland</h3>", "Auf GamePix ist das vollständige Spiel im Web kostenlos", "senden ältere Nekoland-Versionen House Duck nichts",
      "sendet die GamePix-Version House Duck nichts", "Die Plattform von Nekoland selbst bewahrt einen Cloud-Spielstand", "<td>App-Störungsberichte (Android- und iOS-Apps, itch.io, neuere Versionen auf Nekoland)</td>",
      "nur bei Spielern mit Gastkonto angefügt, die die Nutzungsbedingungen akzeptiert und die Altersfrage nicht mit unter 14 beantwortet haben", "App-Störungsberichte: werden nach 30 Tagen gelöscht.",
      "<td>Run-Verläufe und erste Schritte (Android- und iOS-Apps mit Gastkonto, itch.io, neuere Versionen auf Nekoland)</td>", "Run-Verläufe und erste Schritte: werden nach 60 Tagen gelöscht.",
      "nur der einfache Absturzbericht und die App-Störungsberichte"],
  };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    assert.doesNotMatch(text(s13), /today: GamePix|derzeit: GamePix|현재 GamePix|GamePix version sends the same|GamePix-Version sendet dieselben|GamePix 버전도 같은 항목/, `${locale}: GamePix is not described as sending the itch.io signals`);
  }
  const terms = { en: ["itch.io and Nekoland offer a free web demo", "GamePix offers the full game free on the web"], ko: ["itch.io와 Nekoland에서는", "GamePix에서는 전체 게임을 웹에서 무료로 제공하며"] };
  for (const [locale, list] of Object.entries(terms)) {
    const html = read(`10key/terms/${locale}.html`);
    for (const w of list) assert.ok(html.includes(w), `${locale} terms: ${w}`);
  }
});

// 2026-11-17 (wave fw7): the client fields behind ReproData.RUN_LISTED / ID_LISTED (run state, save counts, action codes on the
// trail; session code + run ID only under IssueReport.id_ok) and RunTraceData.ACCT_LISTED (progress at the run start) are listed
// as what NEWER versions add, so the page stays true for iOS 1.0.0 (22) and GamePix 1.0.0-52, which send none of them. The 1:1
// inquiry's ctx (<= 2 KB, deleted with the inquiry) is in its row. The durability-by-cause counters (DigBalCount life_*) ship
// without a switch and are listed with the run timeline's balance counters. Flip a switch only while these rows say so.
test("section 13 lists what newer versions add to reports, the 1:1 inquiry and the run timeline in every language", () => {
  const words = {
    en: ["<td>Situation at the time of a report (newer versions: Android and iOS apps, itch.io and Nekoland)</td>", "older versions send them without it",
      "the world seed", "A summary of the save in counts only", "a random session code that the app makes new at every start",
      "None of this contains your nickname, your login ID or anything you typed.", "Newer versions also add, at most 2 KB in all",
      "These items are deleted together with the inquiry.", "the durability lost to each cause", "how far your progress was when the run started"],
    ko: ["<td>보고 시점의 상황(새 버전: Android 및 iOS 앱, itch.io, Nekoland)</td>", "이전 버전은 이 항목 없이 보냅니다", "월드 시드",
      "저장 데이터의 요약(숫자만)", "새로 만드는 무작위 세션 코드", "이 항목에는 닉네임, 로그인 ID, 이용자가 입력한 내용이 들어가지 않습니다.",
      "모두 합쳐 최대 2KB로 덧붙입니다", "이 항목은 문의와 함께 삭제됩니다.", "원인별로 잃은 내구도", "판을 시작할 때의 성장 정도"],
    de: ["<td>Situation zum Zeitpunkt eines Berichts (neuere Versionen: Android- und iOS-Apps, itch.io und Nekoland)</td>", "ältere Versionen senden sie ohne diese Angaben",
      "der Welt-Seed", "Eine Zusammenfassung des Spielstands nur in Zahlen", "einen zufälligen Sitzungscode, den die App bei jedem Start neu",
      "Nichts davon enthält Ihren Spitznamen, Ihre Login-ID oder etwas, das Sie eingegeben haben.", "insgesamt höchstens 2 KB",
      "Diese Angaben werden zusammen mit der Anfrage gelöscht.", "die je Ursache verlorene Haltbarkeit", "Ihren Fortschritt zu Beginn des Runs"],
  };
  const old = { en: "run records 90 days", ko: "판 기록은 90일", de: "Run-Protokolle 90 Tage" };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    assert.ok(!s13.includes(old[locale]), `${locale}: technical run records are kept 60 days, not 90`);
  }
});

// 2026-11-18 (repro1118, owner TK-498): the client's ux_fail app issue report (IssueReport.ux_fail: the message's string key,
// the answer path of the last server asks, press_ms, UX_MAX 6 a session) and the server-ask trail steps ("ask" / "ans":
// IssueServer.asked / answered) ship behind ReproData.UX_LISTED; they are listed as what NEWER versions add, so the page stays
// true for every build already out. Flip UX_LISTED only while these rows say so.
test("section 13 lists the failure-message report and the server-request steps; section 15 has the 11-18 entry", () => {
  const words = {
    en: ["a failure message the game showed you that no such report explains", "the fixed code of the message (not the text on your screen)",
      "the order of the game’s last requests to our server with their answers", "at most 6 such reports a session",
      "a request to our server that a button press started and its answer", "this is how a double tap shows"],
    ko: ["이런 보고로 설명되지 않는데 게임 화면에 뜬 실패 문구", "그 문구의 정해진 코드(화면에 보인 글 자체는 아님)",
      "게임이 당사 서버에 보낸 마지막 요청들과 그 응답의 순서", "이런 보고는 한 세션에 최대 6건입니다",
      "버튼을 눌러 당사 서버에 보낸 요청과 그 응답", "두 번 연달아 누른 경우가 이렇게 보임"],
    de: ["eine Fehlermeldung, die Ihnen das Spiel angezeigt hat und die kein solcher Bericht erklärt", "der feste Code der Meldung (nicht der Text auf Ihrem Bildschirm)",
      "die Reihenfolge der letzten Anfragen des Spiels an unseren Server mit ihren Antworten", "höchstens 6 solche Berichte pro Sitzung",
      "eine Anfrage an unseren Server, die ein Tastendruck ausgelöst hat, mit ihrer Antwort", "so zeigt sich ein doppeltes Tippen"],
  };
  const entry = { en: "<li>November 18, 2026 notice revision — 10key Survival (section 13)", ko: "<li>2026년 11월 18일 고지 개정 — 딸깍 서바이벌(제13항)",
    de: "<li>Hinweisänderung vom 18. November 2026 — 10key Survival (Abschnitt 13)" };
  const before = { en: "<li>November 17, 2026 notice revision", ko: "<li>2026년 11월 17일 고지 개정", de: "<li>Hinweisänderung vom 17. November 2026" };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    const html = read(`privacy/${locale}.html`);
    const changes = html.slice(html.indexOf('<h2 id="section-15">'));
    assert.ok(changes.includes(entry[locale]), `${locale}: the 11-18 change entry`);
    assert.ok(changes.indexOf(entry[locale]) < changes.indexOf(before[locale]), `${locale}: the 11-18 entry is above the 11-17 one`);
  }
});

// 2026-11-17 review (live server since 14:10): who can send the 1:1 inquiry (TenkeyReport.can_send: not GamePix / Nekoland, a
// signed-in House Duck login, so the itch.io ranking guest account too; submit_issue_report_v1/v2 = authenticated), what staff
// can link in the console (admin_issue_get_v1 same_sid; admin_device_timeline_v1: same install id, +/- up to 120 minutes:
// crash / app / run_trace / telemetry; the run ID a report names -> its run_trace row), the performance report gate (TenkeyTelemetry.may_send: consented and not a known
// under-14 band; an unknown age is not under 14) and the season boards (retention() since 20261116120000: current + last
// season whole, the season before last cut to the top 100 except rows of banned players, older deleted; the 12-week cut is gone).
test("section 13 says who sends the 1:1 inquiry, what staff can link, the performance report gate and the season boards", () => {
  const words = {
    en: ["or in the web version on itch.io (and in newer versions on Nekoland) while you are signed in with its ranking guest account", "the GamePix version and older Nekoland versions cannot send one",
      "Only House Duck staff can put these records together, only inside the operations console (section 14) and only to find the cause of a crash or problem",
      "from up to 2 hours before to 2 hours after it", "from the run ID of a report to the run timeline of that run", "have not answered the age question as under 14 (until the age question is answered, a player is not treated as under 14)",
      "the entries below the top 100 places of each board are deleted", "newer versions also the board of the season before last"],
    ko: ["랭킹용 게스트 계정으로 로그인한 itch.io 웹 버전(새 버전에서는 Nekoland 웹 버전도)에서 1대1 문의를 보낸 경우", "GamePix 버전과 이전 Nekoland 버전에서는 보낼 수 없고",
      "이 기록들을 서로 이어 볼 수 있는 사람은 House Duck 직원뿐이며, 운영 콘솔(제14항) 안에서 충돌이나 문제의 원인을 찾을 때만 그렇게 합니다",
      "그 보고 전 최대 2시간부터 후 최대 2시간까지", "보고의 판 ID로는 그 판의 판 진행 기록을 찾고", "연령 질문에 만 14세 미만으로 답하지 않은 플레이어만 보냅니다(연령 질문에 답하기 전에는 만 14세 미만으로 보지 않습니다)",
      "지지난 시즌은 순위표마다 상위 100위 밖의 항목이 삭제되며", "새 버전은 지지난 시즌의 순위표도 보여 줍니다"],
    de: ["oder in der Webversion auf itch.io (und in neueren Versionen auf Nekoland), während Sie mit deren Ranglisten-Gastkonto angemeldet sind", "die GamePix-Version und ältere Nekoland-Versionen können keine senden",
      "Zusammenführen können diese Aufzeichnungen nur Mitarbeitende von House Duck, nur in der Betriebskonsole (Abschnitt 14)",
      "von bis zu 2 Stunden vor bis 2 Stunden nach dem Bericht", "von der Run-ID eines Berichts zum Run-Verlauf dieses Runs", "die Altersfrage nicht mit unter 14 beantwortet haben (solange die Altersfrage nicht beantwortet ist, gilt ein Spieler nicht als unter 14)",
      "die Einträge unterhalb der ersten 100 Plätze jeder Rangliste gelöscht", "neuere Versionen auch die Rangliste der vorletzten Saison"],
  };
  const gone = {
    en: /If you send a 1:1 inquiry in the app|Players under 14 send no performance reports|deleted once the season ended more than 12 weeks ago|exists only for the online ranking/,
    ko: /앱에서 1대1 문의를 보낸 경우|만 14세 미만 플레이어는 성능 보고를 보내지 않습니다|해당 시즌이 끝난 지 12주가 지나면|온라인 랭킹에만 쓰이는 게스트 계정/,
    de: /Wenn Sie in der App eine 1:1-Anfrage senden|Spieler unter 14 Jahren senden keine Leistungsberichte|mehr als 12 Wochen zurückliegt|das nur für die Online-Rangliste besteht/,
  };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    assert.doesNotMatch(s13, gone[locale], `${locale}: the old inquiry / performance / season wording is gone`);
  }
});

test("the odds chooser links every localized odds page", () => {
  const html = read("10key/odds/index.html");
  for (const locale of ["ko", "en", "ja", "de", "zh"]) {
    assert.ok(html.includes(`href="${locale}.html"`), `${locale}: language link`);
  }
  assert.doesNotMatch(html, /<table\b/, "the chooser has no inline legacy odds table");
});

test("the localized odds pages list the current module box odds", () => {
  for (const [file, lang] of [["ko", "ko"], ["en", "en"], ["ja", "ja"], ["de", "de"], ["zh", "zh-Hant"]]) {
    const html = read(`10key/odds/${file}.html`);
    assert.ok(html.includes(`<html lang="${lang}"`), `${file}: page language`);
    assert.match(html, /data-box="basic" data-odds-sum="100"/);
    assert.match(html, /data-box="rare" data-odds-sum="100"/);
    const content = text(html);
    for (const odds of ["60.00%", "25.43%", "9.50%", "3.00%", "2.00%", "0.07%", "62%", "25%", "12%", "1%", "100.00%"])
      assert.ok(content.includes(odds), `${file}: ${odds}`);
    assert.ok(content.includes("4.167%"));
    assert.match(content, /1.0.0/);
  }
});

// 2026-11-01 (owner): CrazyGames is dropped for good. Section 13 and the terms (outside the dated revision history) name no
// CrazyGames sign-in, SDK, userId or platform avatar; the entry pages (generated from the English documents) follow.
test("CrazyGames is no platform of 10key Survival any more", () => {
  for (const locale of ["en", "ko", "de"]) {
    const s13 = section13(locale);
    assert.doesNotMatch(s13, /CrazyGames|crazygames/, `${locale} section 13 names no CrazyGames`);
    // 2026-11-22: the friends feature shows the player's own profile picture (avatar) to friends, so the bare word is allowed now;
    // this still guards the dropped CrazyGames *platform* avatar.
    assert.doesNotMatch(text(s13), /platform avatar|플랫폼 아바타|Plattform-Avatar/i, `${locale} section 13: platform avatars are gone`);
  }
  for (const locale of ["en", "ko"]) {
    const html = read(`10key/terms/${locale}.html`);
    const body = html.slice(0, html.indexOf('<h2 id="section-16">'));
    assert.doesNotMatch(body, /CrazyGames/, `${locale} terms sections 1 to 15 name no CrazyGames`);
    assert.doesNotMatch(text(body), /avatar|아바타/i, `${locale} terms: platform avatars are gone`);
  }
  for (const file of ["privacy/index.html", "10key/privacy/index.html"]) {
    const html = read(file);
    assert.doesNotMatch(html.slice(html.indexOf('<h2 id="section-13">'), html.indexOf('<h2 id="section-14">')), /CrazyGames/, `${file}: copy of the English section 13 names no CrazyGames`);
  }
  const termsEntry = read("10key/terms/index.html");
  assert.doesNotMatch(termsEntry.slice(0, termsEntry.indexOf('<h2 id="section-16">')), /CrazyGames/, "10key/terms/index.html: copy of the English terms names no CrazyGames");
});

// 2026-11-01: season rankings, the ranking-only guest account of the itch.io / GamePix web versions, quests with the
// 35-day reward record, module draw tickets, the local daily reminder and the store review prompt, in every language.
test("section 13 covers season rankings, web ranking accounts, quests, the reminder and the review prompt in every language", () => {
  const words = {
    en: ["board of the current season and the board of the last season", "January 1, April 1, July 1 and October 1 at 09:00 UTC", "October 1 to December 31, 2026",
      "all-time best, which is used for the player’s profile", "<li>Season board entries: the boards of the current and the last season are kept in full; of the season before last, the entries below the top 100 places of each board are deleted (the entries of players excluded from the rankings stay until that season is deleted, so that an exclusion can be lifted), and all entries of older seasons are deleted.</li>",
      "<strong>Sending records in the web versions (itch.io, Nekoland and GamePix):</strong>", "use a guest account only for the online ranking",
      "stay in your browser’s storage and are not sent", "<td>Quest rewards</td>", "the UTC day or week of the quest", "module draw tickets",
      "Quest reward records: deleted 35 days after the reward was claimed.", "<h3>Daily reminder and store review prompt (Android and iOS)</h3>",
      "at 20:00 on your device’s clock", "no push service is used, and nothing about it is sent to House Duck", "<strong>SETTINGS</strong> or in your device’s settings",
      "review sheet (Apple’s or Google’s) once", "House Duck receives nothing from it", "As on itch.io, the results of finished runs are sent to House Duck’s server",
      "Web versions on itch.io and Nekoland: usage signal, run records, run timelines and first-time steps"],
    ko: ["이번 시즌의 순위표와 지난 시즌의 순위표", "1월 1일, 4월 1일, 7월 1일, 10월 1일 09:00(UTC)", "2026년 10월 1일부터 12월 31일까지",
      "전체 기간 최고 기록도 보관하며, 이는 플레이어의 프로필에 쓰입니다", "<li>시즌 순위표 항목: 이번 시즌과 지난 시즌의 순위표는 그대로 보관되고, 지지난 시즌은 순위표마다 상위 100위 밖의 항목이 삭제되며(랭킹에서 제외된 플레이어의 항목은 제외를 풀 수 있도록 그 시즌이 삭제될 때까지 남습니다), 그보다 오래된 시즌의 항목은 모두 삭제됩니다.</li>",
      "<strong>웹 버전(itch.io, Nekoland, GamePix)에서 기록 보내기:</strong>", "게스트 계정을 온라인 랭킹과 itch.io 및 새 버전 Nekoland의 1대1 문의에만 사용합니다",
      "브라우저 저장소에 남고 House Duck으로 전송되지 않습니다", "<td>퀘스트 보상</td>", "퀘스트의 UTC 기준 날짜 또는 주", "모듈 뽑기권",
      "퀘스트 보상 기록: 보상을 받은 지 35일 후 삭제됩니다.", "<h3>일일 알림과 스토어 리뷰 창(Android 및 iOS)</h3>",
      "기기 시계 기준 20:00", "푸시 서비스를 쓰지 않고, 알림에 관한 정보는 House Duck이나 다른 누구에게도 전송되지 않습니다", "앱의 <strong>설정</strong>이나 기기 설정에서 끌 수 있습니다",
      "리뷰 창(Apple 또는 Google)을 한 번 열 수 있습니다", "House Duck은 이로부터 아무것도 받지 않습니다", "itch.io와 마찬가지로 끝난 판의 결과는 온라인 랭킹을 위해 House Duck 서버로 보내지고",
      "itch.io와 Nekoland 웹 버전의 이용 신호, 판 기록, 판 진행 기록과 첫 이용 단계"],
    de: ["Rangliste der aktuellen Saison und die Rangliste der letzten Saison", "1. Januar, 1. April, 1. Juli und 1. Oktober um 09:00 Uhr UTC", "vom 1. Oktober bis zum 31. Dezember 2026",
      "Bestwert aller Zeiten, der für das Profil des Spielers verwendet wird", "<li>Einträge der Saisonranglisten: Die Ranglisten der aktuellen und der letzten Saison bleiben vollständig erhalten; in der vorletzten Saison werden die Einträge unterhalb der ersten 100 Plätze jeder Rangliste gelöscht (die Einträge von Spielern, die von den Ranglisten ausgeschlossen sind, bleiben bis zur Löschung dieser Saison erhalten, damit ein Ausschluss aufgehoben werden kann), die Einträge älterer Saisons vollständig.</li>",
      "<strong>Senden von Ergebnissen in den Webversionen (itch.io, Nekoland und GamePix):</strong>", "verwenden ein Gastkonto nur für die Online-Rangliste",
      "bleiben im Speicher Ihres Browsers und werden nicht an House Duck gesendet", "<td>Quest-Belohnungen</td>", "der UTC-Tag oder die UTC-Woche der Quest", "Modulziehungs-Tickets",
      "Quest-Belohnungen: werden 35 Tage nach dem Abholen der Belohnung gelöscht.", "<h3>Tägliche Erinnerung und Bewertungsfenster des Stores (Android und iOS)</h3>",
      "um 20:00 Uhr nach der Uhr Ihres Geräts", "Es wird kein Push-Dienst verwendet, und nichts darüber wird an House Duck oder an andere gesendet", "<strong>EINSTELLUNGEN</strong> der App oder in den Einstellungen Ihres Geräts",
      "Bewertungsfenster des Stores (von Apple oder Google) öffnen", "House Duck erhält davon nichts", "Wie auf itch.io werden die Ergebnisse beendeter Runs für die Online-Rangliste an den Server von House Duck gesendet",
      "Webversionen auf itch.io und Nekoland: Nutzungssignal, Run-Protokolle, Run-Verläufe und erste Schritte"],
  };
  for (const [locale, list] of Object.entries(words)) {
    const s13 = section13(locale);
    for (const w of list) assert.ok(s13.includes(w), `${locale}: ${w}`);
    assert.doesNotMatch(text(s13), /Weekly board|weekly board|Wochenrangliste|주간 순위표/, `${locale}: no weekly board any more`);
    assert.doesNotMatch(s13, /makes no request to House Duck|sends no ranking records|stellt überhaupt keine Anfrage|랭킹 기록을 보내지 않습니다/, `${locale}: the GamePix / itch.io 'sends nothing' wording is gone`);
  }
  // the terms: season boards, the web ranking account, quests and module draw tickets (v1.3), en + ko
  const terms = {
    en: ["<strong>Module draw tickets:</strong>", "module draw tickets, modules and the ROBOT PACK cannot be transferred to another account or player", "the game uses a House Duck guest account only for the online rankings and, on itch.io and, in newer versions, on Nekoland while signed in, for sending a 1:1 inquiry",
      "of the season before last, only the top 100 places of each board are kept", "November 1, 2026"],
    ko: ["<strong>모듈 뽑기권:</strong>", "모듈 뽑기권, 모듈과 로봇 패키지는 다른 계정이나 다른 플레이어에게 넘길 수 없고", "게임은 House Duck 게스트 계정을 온라인 랭킹에만 사용하고, itch.io와 새 버전의 Nekoland에서는",
      "지지난 시즌은 순위표마다 상위 100위까지만 남으며", "2026년 11월 1일"],
  };
  for (const [locale, list] of Object.entries(terms)) {
    const html = read(`10key/terms/${locale}.html`);
    for (const w of list) assert.ok(html.includes(w), `${locale} terms: ${w}`);
    assert.doesNotMatch(text(html.slice(0, html.indexOf('<h2 id="section-16">'))), /Weekly boards|주간 순위표/, `${locale} terms: no weekly board any more (only the revision history may name it)`);
  }
});

// Owner 2026-11-22: a highlighted warning at the start of terms section 8 (copying / imitating House Duck games, signs of
// reverse engineering -> legal action and public reference), a red bold sentence on sanctions for signs of illegal copies, data or
// currency manipulation, cheating tools or automation (with the "to the extent permitted by applicable law" savings phrase), and
// ranking eligibility: a minimum game version, currency / data anomalies held for a human review, the input-rhythm summary
// (counts only) tagging likely automation for review; privacy section 13 describes the summary, the review notes and their retention.
test("terms carry the 11-22 copy warning, the red sanction sentence and the ranking eligibility rules", () => {
  const want = {
    en: [/closely imitates 10key Survival or another House Duck game/, /signs of reverse engineering not permitted by law, may lead to legal action/,
      /identify, reference and compare such a product publicly/, /To the extent permitted by applicable law: if there are signs/, /and you waive any objection to it/,
      /minimum version that the Operator sets/, /already started before the minimum was raised still counts/,
      /held from the boards until a person has reviewed it/, /no information about which keys were pressed, no text and no touch paths/,
      /a tag alone never removes a record or a player from the boards/],
    ko: [/을 베끼거나 매우 비슷하게 흉내 낸 게임이나 그 밖의 제품/, /리버스 엔지니어링의 정황이 보이는 제품/, /공개적으로 지목하고 언급하며 비교할 수 있습니다/,
      /관련 법률이 허용하는 범위에서, 게임의 불법 복제본/, /이에 대해 어떠한 이의도 제기하지 않습니다/, /최소 버전\(빌드\) 이상의 게임으로 플레이한 판만/,
      /이미 시작한 판은 그대로 반영됩니다/, /사람이 검토할 때까지 순위표에서 보류됩니다/, /어떤 키를 눌렀는지, 입력한 글자, 터치 경로는 담기지 않습니다/,
      /태그만으로 기록이나 플레이어가 순위표에서 빠지지는 않습니다/],
  };
  for (const locale of locales) {
    const html = read(`10key/terms/${locale}.html`);
    const s8 = html.slice(html.indexOf('<h2 id="section-8">'), html.indexOf('<h2 id="section-9">'));
    assert.match(s8, /<div class="legal-warning"[^>]*>[\s\S]*<p class="legal-red">[\s\S]*?<\/div>/, `${locale} terms: warning block with the red sentence in section 8`);
    assert.ok(s8.indexOf("legal-warning") < s8.indexOf("<ul>"), `${locale} terms: the warning comes before the list of prohibited conduct`);
    for (const fact of want[locale]) assert.match(text(html), fact, `${locale} terms: ${fact}`);
  }
  const css = read("assets/legal-site.css");
  assert.match(css, /\.legal-red\s*\{[^}]*color:\s*#c62828[^}]*font-weight:\s*700/, "legal CSS: red bold class");
  const privacy = {
    en: [/Input-rhythm summary \(newer versions\)/, /Review notes/, /including their input-rhythm summary/, /at most until the account is deleted or its data is removed for inactivity/],
    ko: [/입력 리듬 요약\(새 버전\)/, /검토 메모/, /입력 리듬 요약 포함/, /길어도 계정이 삭제되거나 미접속으로 계정의 데이터가 정리될 때까지/],
    de: [/Eingaberhythmus-Zusammenfassung \(neuere Versionen\)/, /Prüfvermerke/, /einschließlich ihrer Eingaberhythmus-Zusammenfassung/, /höchstens bis das Konto gelöscht wird oder seine Daten wegen Inaktivität entfernt werden/],
  };
  for (const [locale, facts] of Object.entries(privacy)) {
    const html = read(`privacy/${locale}.html`);
    const s13 = text(html.slice(html.indexOf('<h2 id="section-13">'), html.indexOf('<h2 id="section-14">')));
    for (const fact of facts) assert.match(s13, fact, `privacy ${locale} section 13: ${fact}`);
  }
});
