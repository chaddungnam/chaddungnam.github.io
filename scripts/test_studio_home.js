const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const runtimePath = path.join(root, "assets/studio-home.js");

assert.ok(fs.existsSync(runtimePath), "assets/studio-home.js must exist");
const { QUIRKY_RULES, duePairCount, nextFrameTime, shotAngles, shrinkRadius } = require(runtimePath);

assert.deepEqual(QUIRKY_RULES, {
  totalTurns: 4.5,
  eventSeconds: 1.5 / 1.3,
  shotsPerSecond: 8,
  pairInterval: 0.25,
  shrinkMin: 0.82,
  shrinkMax: 0.94,
  maxBounces: 1,
});
assert.deepEqual(shotAngles(0, 0), [0, Math.PI]);
assert.equal(shrinkRadius(100, 0), 82);
assert.equal(shrinkRadius(100, 1), 94);
assert.equal(QUIRKY_RULES.shotsPerSecond * QUIRKY_RULES.pairInterval, 2, "each interval must fire one opposing pair");
let nextPairAt = QUIRKY_RULES.pairInterval * 1000;
let simulatedShots = 0;
for (let frame = 0; frame <= 300; frame += 1) {
  const now = frame * 10_000 / 300;
  const due = duePairCount(now, nextPairAt, QUIRKY_RULES.pairInterval * 1000);
  simulatedShots += due * 2;
  nextPairAt += due * QUIRKY_RULES.pairInterval * 1000;
}
assert.equal(simulatedShots, 80, "ten seconds of steady 30fps time must fire exactly 80 shots");
for (const refreshRate of [60, 90, 120]) {
  let previousFrameAt = 0;
  let simulatedFrames = 0;
  for (let refresh = 1; refresh <= refreshRate * 10; refresh += 1) {
    const next = nextFrameTime(refresh * 1000 / refreshRate, previousFrameAt, 1000 / 30);
    if (next === null) continue;
    previousFrameAt = next;
    simulatedFrames += 1;
  }
  assert.equal(simulatedFrames, 300, `ten seconds at ${refreshRate}Hz must retain a steady 30fps draw clock`);
}
for (const asset of ["quirky-ball/v2/loop.mp4", "quirky-ball/v2/loop.webm", "quirky-ball/v2/loop-poster.webp"]) {
  assert.ok(fs.existsSync(path.join(root, asset)), `home 2.0 gameplay loop asset ${asset} must exist`);
}

const svg = read("assets/red-quirky.svg");
assert.match(svg, /<svg[^>]*width="240"[^>]*height="260"/, "Quirky must keep its 240×260 natural size");
assert.match(svg, /viewBox="0 0 240 260"/);
assert.doesNotMatch(svg, /(?:left|right)-(?:foot|leg)|\b(?:foot|feet|leg|legs)\b/i, "Quirky must not have appendages");
assert.doesNotMatch(svg, /(?:linear|radial)Gradient|url\(#/i, "Quirky shell must use the flat in-game color");
assert.doesNotMatch(svg, /(?:tooth|teeth|grin)/i, "Quirky must use the in-game smirk, not a toothy grin");
assert.match(svg, /data-part="body" d="M120 30 207 80v100l-87 50-87-50V80Z" fill="#EF3F38" stroke="#101827" stroke-width="5\.5" stroke-opacity="\.92"/, "Quirky needs the in-game red hex shell and 92%-alpha navy ink outline");
assert.match(svg, /data-part="shell-highlight" d="M33 80 120 30 207 80" fill="none" stroke="#FFEAE6" stroke-opacity="\.72" stroke-width="3\.5"/, "Quirky needs the source-equivalent upper-edge pink highlight");
assert.match(svg, /data-part="left-eye" cx="88" cy="118" r="17" fill="#FCFDFE" stroke="#101827" stroke-width="2\.4"/, "Quirky needs the left white eye");
assert.match(svg, /data-part="right-eye" cx="152" cy="118" r="17" fill="#FCFDFE" stroke="#101827" stroke-width="2\.4"/, "Quirky needs the right white eye");
assert.match(svg, /data-part="left-pupil" cx="85" cy="111" r="8" fill="#101827"/, "Quirky needs the raised outward left pupil");
assert.match(svg, /data-part="right-pupil" cx="155" cy="111" r="8" fill="#101827"/, "Quirky needs the raised outward right pupil");
assert.match(svg, /data-part="left-brow" d="M108 98 65 81" fill="none" stroke="#101827" stroke-width="11"/, "Quirky needs the angled left brow");
assert.match(svg, /data-part="right-brow" d="M132 98 175 81" fill="none" stroke="#101827" stroke-width="11"/, "Quirky needs the angled right brow");
assert.match(svg, /data-part="smirk" d="M90 166Q123 180 150 150" fill="none" stroke="#101827" stroke-width="7\.5"/, "Quirky needs the asymmetric smirk");
assert.match(svg, /data-part="smirk-curl" d="M150 150l10-10" fill="none" stroke="#101827" stroke-width="7\.5"/, "Quirky smirk needs its raised curl");

// ---------------------------------------------------------------------------------------------
// The House Duck home (rebuilt 2026-10-23): night desk hero -> 10key Survival -> Quirky Ball ->
// Comrade farewell -> lab notes -> player support. assets/studio-home.* now only serve quirky-ball/.
// ---------------------------------------------------------------------------------------------
function webpSize(file) {
  const data = fs.readFileSync(file);
  assert.equal(data.subarray(0, 4).toString("ascii"), "RIFF", `${file} must be a WebP`);
  assert.equal(data.subarray(8, 12).toString("ascii"), "WEBP", `${file} must be a WebP`);
  const chunk = data.subarray(12, 16).toString("ascii");
  if (chunk === "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") { const bits = data.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
  throw new Error(`${file}: unsupported WebP chunk ${chunk}`);
}
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sectionOf = (html, id) => (html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?</section>`)) || [""])[0];

const homeLocales = {
  "index.html": { lang: "ko", tenkeyHref: "10key/", more: "자세히 보기", self: "./?lang=ko", about: "about/", support: "support/", videoLabel: "딸깍 서바이벌 트레일러", tenkeyTitle: '딸깍 서바이벌<span class="hd-title-alt" lang="en">10key Survival</span>', farewellName: "동무와 멋진신세계", smallFirst: false, qbGroup: "Quirky Ball 실제 플레이 영상", qbVideo: "Quirky Ball 2.0 실제 플레이", comradeGroup: "동무와 멋진신세계 실제 플레이 영상", comradeVideo: "동무와 멋진신세계 실제 플레이" },
  "index_en.html": { lang: "en", tenkeyHref: "10key/index_en.html", more: "Learn more", self: "index_en.html?lang=en", about: "about/index_en.html?lang=en", support: "support/#english", videoLabel: "10key Survival trailer", tenkeyTitle: "10key Survival", farewellName: "Comrade and the Brave New World", smallFirst: true, qbGroup: "Quirky Ball gameplay video", qbVideo: "Quirky Ball 2.0 gameplay", comradeGroup: "Comrade and the Brave New World gameplay video", comradeVideo: "Comrade and the Brave New World gameplay" },
  "index_de.html": { lang: "de", tenkeyHref: "10key/index_de.html?lang=de", more: "Mehr erfahren", self: "index_de.html?lang=de", about: "about/index_de.html?lang=de", support: "support/#german", videoLabel: "10key Survival Trailer", tenkeyTitle: "10key Survival", farewellName: "Genosse und die schöne neue Welt", smallFirst: true, qbGroup: "Quirky Ball Gameplay-Video", qbVideo: "Quirky Ball 2.0 Gameplay", comradeGroup: "Genosse und die schöne neue Welt – Gameplay-Video", comradeVideo: "Genosse und die schöne neue Welt – Gameplay" },
  "index_ja.html": { lang: "ja", tenkeyHref: "10key/index_ja.html?lang=ja", more: "詳しく見る", self: "index_ja.html?lang=ja", about: "about/index_ja.html?lang=ja", support: "support/#japanese", videoLabel: "10key Survival トレーラー", tenkeyTitle: "10key Survival", farewellName: "Comrade and the Brave New World", smallFirst: false, qbGroup: "Quirky Ballのプレイ映像", qbVideo: "Quirky Ball 2.0のプレイ", comradeGroup: "Comrade and the Brave New Worldのプレイ映像", comradeVideo: "Comrade and the Brave New Worldのプレイ" },
  "index_zh_cn.html": { lang: "zh-Hans", tenkeyHref: "10key/index_zh_cn.html?lang=zh-cn", more: "查看详情", self: "index_zh_cn.html?lang=zh-cn", about: "about/index_en.html?lang=en", support: "support/#english", videoLabel: "咔哒求生预告片", tenkeyTitle: "咔哒求生", farewellName: "", smallFirst: true, qbGroup: "Quirky Ball 实机演示", qbVideo: "Quirky Ball 2.0 实机画面", comradeGroup: "", comradeVideo: "" },
  "index_id.html": { lang: "id", tenkeyHref: "10key/index_id.html?lang=id", more: "Selengkapnya", self: "index_id.html?lang=id", about: "about/index_en.html?lang=en", support: "support/#english", videoLabel: "Trailer 10key Survival", tenkeyTitle: "10key Survival", farewellName: "", smallFirst: true, qbGroup: "Video gameplay Quirky Ball", qbVideo: "Gameplay Quirky Ball 2.0", comradeGroup: "", comradeVideo: "" },
  "index_ar.html": { lang: "ar", tenkeyHref: "10key/index_ar.html?lang=ar", more: "المزيد", self: "index_ar.html?lang=ar", about: "about/index_en.html?lang=en", support: "support/#english", videoLabel: "إعلان 10key Survival", tenkeyTitle: "10key Survival", farewellName: "", smallFirst: true, qbGroup: "فيديو لعب Quirky Ball", qbVideo: "لقطة لعب Quirky Ball 2.0", comradeGroup: "", comradeVideo: "" },
};
// The Quirky Ball logo is cut into these pieces (assets/media/home/qb-logo/<piece>.webp); home.js lands them one by one.
const QB_PIECES = ["q", "u", "i", "r", "k", "y", "b", "a", "l1", "l2", "dot", "hex", "ball"];

// Home media: the desk scene layers drawn on the hero canvas, the 10key loop and the social image.
const homeMedia = {
  "assets/media/tenkey-clips/trailer.mp4": 2_000_000,
  "assets/media/tenkey-clips/speeding.mp4": 2_000_000,
  "assets/media/tenkey-clips/overclock.mp4": 2_000_000,
  "assets/media/tenkey-clips/trailer-poster.webp": 80_000,
  "assets/media/tenkey-clips/speeding-poster.webp": 80_000,
  "assets/media/tenkey-clips/overclock-poster.webp": 80_000,
  "assets/media/tenkey-og.jpg": 300_000,
  "assets/media/comrade-gameplay-poster.jpg": 100_000,
  "assets/media/comrade-gameplay.mp4": 3_500_000,
  "assets/media/home/desk-landscape.png": 100_000,
  "assets/media/home/desk-portrait.png": 100_000,
  "assets/media/home/duck-landscape.png": 50_000,
  "assets/media/home/duck-portrait.png": 50_000,
  "assets/media/home/duck-blink-landscape.png": 10_000,
  "assets/media/home/duck-blink-portrait.png": 10_000,
  "assets/media/home/desk-landscape.json": 10_000,
  "assets/media/home/desk-portrait.json": 10_000,
};
for (const [asset, limit] of Object.entries(homeMedia)) {
  assert.ok(fs.existsSync(path.join(root, asset)), `${asset} must exist`);
  assert.ok(fs.statSync(path.join(root, asset)).size <= limit, `${asset} must stay web-sized (<= ${limit} bytes)`);
}
const ogImage = fs.readFileSync(path.join(root, "assets/media/tenkey-og.jpg"));
let jpegSize;
for (let offset = 2; offset < ogImage.length;) {
  const marker = ogImage[offset + 1];
  if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) { jpegSize = { height: ogImage.readUInt16BE(offset + 5), width: ogImage.readUInt16BE(offset + 7) }; break; }
  offset += 2 + ogImage.readUInt16BE(offset + 2);
}
assert.deepEqual(jpegSize, { width: 1200, height: 630 }, "the 10key Survival social image must be 1200x630");

for (const orientation of ["landscape", "portrait"]) {
  // home-desk.js draws desk-<orientation>.png and pastes the duck layers at the coordinates written in the JSON.
  const meta = JSON.parse(read(`assets/media/home/desk-${orientation}.json`));
  const png = fs.readFileSync(path.join(root, `assets/media/home/desk-${orientation}.png`));
  assert.equal(png.subarray(1, 4).toString("ascii"), "PNG", `desk-${orientation}.png must be a PNG`);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], meta.size, `desk-${orientation}.json size must match the PNG, or the CRT screen lands off the monitor`);
  assert.equal(meta.screen.quad.length, 4, `desk-${orientation} CRT screen is a quad`);
  for (const [x, y] of meta.screen.quad) assert.ok(x >= 0 && y >= 0 && x <= meta.size[0] && y <= meta.size[1], `desk-${orientation} CRT corner (${x},${y}) lies inside the picture`);
  for (const layer of [meta.duck, meta.blink]) {
    assert.ok(fs.existsSync(path.join(root, "assets/media/home", layer.file)), `desk-${orientation} layer ${layer.file} must exist`);
    assert.ok(layer.x + layer.w <= meta.size[0] && layer.y + layer.h <= meta.size[1], `desk-${orientation} layer ${layer.file} stays inside the picture`);
  }
  assert.ok(meta.focal.x >= 0 && meta.focal.x <= 1 && meta.focal.y >= 0 && meta.focal.y <= 1, `desk-${orientation} focal point is a 0..1 fraction`);
}

for (const asset of ["assets/house-duck-logo-96.webp", "assets/house-duck-wordmark-360.webp"]) {
  assert.ok(fs.existsSync(path.join(root, asset)), `${asset} must exist`);
  assert.ok(fs.statSync(path.join(root, asset)).size < 10_000, `${asset} must stay below 10KB`);
}

// ---------- assets/home.js: pure helpers behind the page sections ----------
const home = require(path.join(root, "assets/home.js"));
assert.deepEqual(Object.keys(home).sort(), ["EASE", "applyLiveVersion", "bayerThreshold", "init", "renderYouTube"], "home.js public surface");
{
  // The lab-notes ASCII dissolve reveals cells in Bayer order with a gentle left-to-right sweep.
  const block = (x0, cols) => {
    const values = [];
    for (let y = 0; y < 8; y += 1) for (let x = x0; x < x0 + 8; x += 1) values.push(home.bayerThreshold(x, y, cols));
    return values;
  };
  const left = block(0, 64);
  const right = block(56, 64);
  for (const value of [...left, ...right]) assert.ok(value >= 0 && value < 1, "thresholds stay in [0,1)");
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  assert.ok(mean(right) > mean(left) + .1, "the reveal sweeps from left to right");
  assert.ok(Math.min(...left) < .1 && Math.max(...left) > .7, "one 8x8 block spreads over the whole dither range");
  assert.equal(home.bayerThreshold(0, 0, 1), 0, "a one-column strip starts at zero without dividing by zero");

  // The live version only accepts dotted numbers, so a bad response can never inject text into the page.
  const nodes = [{ textContent: "2.0.0" }, { textContent: "2.0.0" }];
  globalThis.document = { querySelectorAll: () => nodes };
  for (const bad of ["", "2", "v2.0.0", "2.0.0-beta", "<b>1.0</b>", "1.2.3.4.5", undefined]) {
    home.applyLiveVersion(bad);
    assert.deepEqual(nodes.map((node) => node.textContent), ["2.0.0", "2.0.0"], `version ${JSON.stringify(bad)} is ignored`);
  }
  home.applyLiveVersion("1.2.3");
  assert.deepEqual(nodes.map((node) => node.textContent), ["1.2.3", "1.2.3"], "every [data-live-version] shows the console version");

  // The synced feed replaces the three static cards only when it delivers exactly three valid videos.
  const element = (tag) => ({ tag, dataset: {}, children: [], className: "", append(...items) { this.children.push(...items); }, replaceChildren(...items) { this.children = items; this.replaced = true; } });
  const feed = element("div");
  globalThis.document = {
    querySelector: (selector) => selector === "[data-youtube-feed]" ? feed : null,
    querySelectorAll: () => [],
    createElement: element,
    createDocumentFragment: () => element("fragment"),
  };
  const video = (videoId, title) => ({ videoId, title });
  home.renderYouTube([video("bOUGPw5Iih4", "one"), video("l_t2G09Zye4", "two")]);
  assert.equal(feed.replaced, undefined, "fewer than three videos keep the static fallback");
  home.renderYouTube([video("bOUGPw5Iih4", "one"), video("l_t2G09Zye4", "two"), video("short", "three")]);
  assert.equal(feed.replaced, undefined, "an invalid video id keeps the static fallback");
  home.renderYouTube([video("bOUGPw5Iih4", "one"), video("l_t2G09Zye4", "two"), video("uHgzc85Fb2k", "  three  "), video("aaaaaaaaaaa", "four")]);
  assert.equal(feed.replaced, true, "three valid videos replace the static cards");
  assert.deepEqual(feed.children[0].children.map((card) => card.href), ["bOUGPw5Iih4", "l_t2G09Zye4", "uHgzc85Fb2k"].map((id) => `https://www.youtube.com/watch?v=${id}`), "cards link to the first three videos");
  assert.equal(feed.children[0].children[2].children[1].children[0].textContent, "three", "titles are inserted as trimmed text");
  delete globalThis.document;
}

// ---------- the four home pages ----------
const expectedCopy = {
  "index.html": ["https://apps.apple.com/app/id6797996754", "딸깍 서바이벌", "키보드 액션 ASMR", "itch.io에서 플레이", "아래로 스크롤해서 확인해보세요!", "▶ 한국어 예고편", "https://houseduck.itch.io/10key-survival#custom-l-ko", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_en.html": ["https://apps.apple.com/app/id6797996754", "10key Survival", "KEYBOARD ACTION ASMR", "Play on itch.io", "Scroll down to check it out!", "▶ English Trailer", "https://houseduck.itch.io/10key-survival", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_de.html": ["https://apps.apple.com/app/id6797996754", "10key Survival", "TASTATUR-ACTION ASMR", "Auf itch.io spielen", "Nach unten scrollen und ansehen!", "▶ Deutscher Trailer", "https://houseduck.itch.io/10key-survival#custom-l-de", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_ja.html": ["https://apps.apple.com/app/id6797996754", "ポチサバイバー", "キーボードアクションASMR", "itch.ioでプレイ", "下にスクロールしてチェック！", "▶ 日本語トレーラー", "https://houseduck.itch.io/10key-survival#custom-l-ja", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_zh_cn.html": ["https://apps.apple.com/app/id6797996754", "咔哒求生", "机械键盘动作 ASMR", "在 itch.io 游玩", "往下滑看看！", "▶ 简体中文预告", "https://houseduck.itch.io/10key-survival#custom-l-zhcn", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_id.html": ["https://apps.apple.com/app/id6797996754", "10key Survival", "AKSI KEYBOARD ASMR", "Main di itch.io", "Gulir ke bawah untuk lihat!", "▶ Trailer Bahasa Indonesia", "https://houseduck.itch.io/10key-survival#custom-l-id", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
  "index_ar.html": ["https://apps.apple.com/app/id6797996754", "10key Survival", "أكشن كيبورد ميكانيكي ASMR", "العب على itch.io", "انزل للأسفل واكتشف اللعبة!", "▶ الإعلان العربي", "https://houseduck.itch.io/10key-survival#custom-l-ar", "https://www.threads.com/@houseduck_germany", "https://www.instagram.com/sergeant_houseduck/"],
};

for (const [file, copy] of Object.entries(expectedCopy)) {
  const html = read(file);
  const l = homeLocales[file];
  for (const text of copy) assert.ok(html.includes(text), `${file} must include ${text}`);

  const hero = sectionOf(html, "studio");
  const tenkey = sectionOf(html, "games");
  const quirky = sectionOf(html, "quirky");
  const lab = sectionOf(html, "lab-notes");
  const support = sectionOf(html, "player-support");
  for (const [name, block] of Object.entries({ hero, tenkey, quirky, lab, support })) assert.ok(block, `${file} needs its ${name} section`);
  const positions = ['id="studio"', 'id="games"', 'id="quirky"', 'id="lab-notes"', 'id="player-support"', "</main>", "<footer"].map((token) => html.indexOf(token));
  assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])), `${file} sections read hero, 10key Survival, Quirky Ball, lab notes, support, footer`);
  assert.doesNotMatch(html.replace(/<head>[\s\S]*<\/head>/, ""), /id="comrade"|comrade-gameplay\.mp4|동무와 멋진신세계|Comrade and the Brave New World/i, `${file} removes Comrade completely`);

  assert.match(hero, /^<section class="hd-hero" id="studio" data-theme="night" aria-labelledby="studio-title">/, `${file} night hero`);
  assert.match(hero, /class="hd-hero-clash"/, `${file} hero mounts Option 1 slow-mo wide clash loop`);
  assert.match(hero, /tenkey-hero-clash-loop\.mp4/, `${file} hero plays slow-mo clash loop`);
  assert.doesNotMatch(hero, /class="hd-crt-stage"|class="hd-hero-cta"/, `${file} hero stays pure theatrical poster without CRT or duplicate CTA`);
  assert.match(hero, /data-speech-cue/, `${file} hero mounts white scroll-guide speech bubble`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${file} needs exactly one h1`);

  assert.match(tenkey, /class="hd-crt-stage"/, `${file} #games mounts roulette CRT + itch.io play CTA on right`);
  assert.match(tenkey, /class="hd-crt-cta hd-itch-key"/, `${file} #games mounts official itch.io play keycap CTA`);
  assert.equal((tenkey.match(/class="hd-trailer-pill"/g) || []).length, 1, `${file} exposes exactly one language-matched trailer`);
  assert.ok(tenkey.includes(`href="${l.tenkeyHref}"`), `${file} 10key details route`);
  assert.match(tenkey, /assets\/media\/tenkey-clips\/trailer\.mp4/, `${file} keeps 10key gameplay clips below left`);

  assert.equal((quirky.match(/class="hd-qb-piece"/g) || []).length, 13, `${file} Quirky Ball logo keeps 13 animated pieces`);
  assert.doesNotMatch(quirky, /data-community-stats/, `${file} Quirky Ball drops unread community stats essay`);

  const hasSideYt = html.includes('data-side-yt-only="ko,ja"');
  assert.equal(hasSideYt, file === "index.html" || file === "index_ja.html", `${file} sidebar YouTube promo only on KO/JA`);
  const hasKoThreads = html.includes("data-ko-only-threads");
  assert.equal(hasKoThreads, file === "index.html", `${file} Threads pill beside trailer & in sidebar only on KO`);
  const expectedShorts = file === "index.html" ? "zu7ADdtnHeA" : file === "index_de.html" ? "yGVYVsFmOf0" : file === "index_ja.html" ? "f5Jjwq0-doo" : file === "index_zh_cn.html" ? "WxXnBfOUdQk" : file === "index_id.html" ? "wtph06zrAvQ" : file === "index_ar.html" ? "MRciUOBXxkk" : "DLD_NYvc4oE";
  assert.ok(html.includes(`data-side-shorts="${expectedShorts}"`), `${file} sidebar embeds language-matched unlisted Shorts ${expectedShorts}`);
  assert.doesNotMatch(html, /studio-music\.(?:css|js)/, `${file} removes music player`);
}

const homeCss = read("assets/home.css");
const deskCss = read("assets/home-desk.css");
const homeJs = read("assets/home.js");
assert.match(homeCss, /\.hd-phone-shell\s*\{[^}]*aspect-ratio:\s*9\s*\/\s*18/s, "9:16 footage sits in a slightly shorter phone");
assert.match(homeCss, /\.hd-lab-grid\s*\{[^}]*repeat\(3,/s, "lab notes are three equal columns");
assert.match(homeCss, /\.hd-qb-logo\s*\{[^}]*aspect-ratio:\s*861\s*\/\s*551/s, "Quirky Ball logo keeps aspect ratio");
assert.match(homeCss, /body\[data-page="studio"\]\s*\{[^}]*--bar-bg:\s*rgba\(17,\s*20,\s*25,\s*\.97\)/s, "studio header bar is dark by default");
assert.match(homeCss, /body\[data-page="studio"\]\[data-hd-over-hero\]\s*\{[^}]*--bar-bg:\s*transparent/s, "bar turns transparent over hero");
assert.match(deskCss, /\.hd-hero-clash\s*\{/, "Option 1 slow-mo clash hero styled");
assert.match(deskCss, /\.hd-crt-stage\s*\{/, "#games CRT stage styled");
assert.match(deskCss, /\.hd-crt-cta\.hd-itch-key\s*\{/, "#games itch.io keycap CTA styled");
assert.match(deskCss, /\.hd-speech-cue\s*\{/, "white scroll speech bubble styled");
assert.match(deskCss, /\.hd-side-dock\s*\{/, "side drawer styled");
assert.match(deskCss, /@media \(prefers-reduced-motion: reduce\)/, "reduced motion honored");
assert.match(deskCss, /\.hd-visually-hidden\s*\{[^}]*clip-path:\s*inset\(50%\)/s, "sr-only helper preserved");
assert.match(homeJs, /function setupSpeechCueAndDrawer\(\)/, "home.js wires speech bubble and side drawer");
assert.match(homeJs, /function setupQbLogo\(reduced\)/, "home.js animates Quirky Ball logo");

assert.match(read("assets/studio-home.css"), /\.project-phone img\s*\{[^}]*object-fit:\s*contain/s, "studio-home phone framing preserved");
assert.match(read("assets/studio-home.js"), /context\.setTransform\(1, 0, 0, 1, 0, 0\);\s*context\.clearRect\(0, 0, canvas\.width, canvas\.height\);/, "studio-home canvas clear preserved");

console.log("studio home contract: PASS");
