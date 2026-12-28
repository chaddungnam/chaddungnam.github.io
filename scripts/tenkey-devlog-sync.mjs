// Syncs the 10key Survival YouTube devlog playlist into assets/tenkey-devlogs.json with per-language
// localized titles and HD YouTube localized thumbnails (vi_lc) so foreign pages never leak Korean text.
// Excludes the language trailer Shorts already linked in the /10key/ trailer bar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLAYLIST_ID = "PLEgRhG8dEn6c";
export const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;
export const CHANNEL_URL = "https://www.youtube.com/@Sergeant_Houseduck";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// Trailer Shorts already featured in the /10key/ TRAILER strip (plus the Nov 25 mobile trailer Short).
const TRAILER_IDS = new Set([
  "VbHA6_nGiVI", // ko legacy
  "z_RwB9lTz9E", // en legacy
  "tKDISPJ8Sas", // ja legacy
  "bxTgm99iEoo", // de legacy
  "7OCIJfpy8q0", // zh legacy
  "xykTrd4p85c", // mobile trailer
  "zu7ADdtnHeA", // ko v2 unlisted trailer
  "DLD_NYvc4oE", // en v2 unlisted trailer
  "f5Jjwq0-doo", // ja v2 unlisted trailer
  "_0IX_JzNKt8", // zh-Hant v2 unlisted trailer
  "WxXnBfOUdQk", // zh-Hans v2 unlisted trailer
  "yGZkQyy7YIc", // id v1 deprecated unlisted trailer
  "wtph06zrAvQ", // id v2 safe unlisted trailer
  "MRciUOBXxkk", // ar v1 GCC-safe unlisted trailer
  "vvc9efW8F88", // pt-BR v2 unlisted trailer
  "NMeBkzpuQxY", // th v2 unlisted trailer
  "yGVYVsFmOf0", // de v1 unlisted contest/gameplay trailer
]);

export const SYNC_LANGS = [
  { key: "ko", hl: "ko", accept: "ko-KR,ko;q=0.9" },
  { key: "en", hl: "en", accept: "en-US,en;q=0.9" },
  { key: "ja", hl: "ja", accept: "ja-JP,ja;q=0.9" },
  { key: "zh", hl: "zh-TW", accept: "zh-TW,zh-Hant;q=0.9" },
  { key: "zh-cn", hl: "zh-CN", accept: "zh-CN,zh-Hans;q=0.9" },
];

const HAS_HANGUL = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;

function initialData(html) {
  const marker = html.indexOf("ytInitialData");
  if (marker < 0) throw new Error("playlist page has no ytInitialData");
  const start = html.indexOf("{", marker);
  const end = html.indexOf(";</script>", start);
  if (start < 0 || end < 0) throw new Error("playlist page ytInitialData is not readable");
  return JSON.parse(html.slice(start, end));
}

function bestThumbUrl(sources) {
  if (!Array.isArray(sources) || !sources.length) return "";
  const valid = sources.filter((s) => s && typeof s.url === "string" && s.url.startsWith("https://"));
  return valid.length ? valid[valid.length - 1].url : "";
}

export function parseTenkeyDevlogPlaylist(html, maxVideos = 20) {
  const data = initialData(html);
  const videos = [];
  const seen = new Set();
  const add = (videoId, title, thumbUrl) => {
    const clean = String(title || "").replace(/\s+/g, " ").trim();
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "") || !clean || seen.has(videoId) || TRAILER_IDS.has(videoId)) return;
    seen.add(videoId);
    const entry = { videoId, title: clean };
    if (thumbUrl && thumbUrl.includes("/vi_lc/")) entry.localizedThumb = thumbUrl;
    videos.push(entry);
  };
  (function walk(node) {
    if (!node || typeof node !== "object" || videos.length >= maxVideos) return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    const lockup = node.lockupViewModel;
    if (lockup && lockup.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
      add(
        lockup.contentId,
        lockup.metadata?.lockupMetadataViewModel?.title?.content,
        bestThumbUrl(lockup.contentImage?.thumbnailViewModel?.image?.sources),
      );
      return;
    }
    const legacy = node.playlistVideoRenderer;
    if (legacy) {
      add(
        legacy.videoId,
        legacy.title?.runs?.map((run) => run.text).join("") || legacy.title?.simpleText,
        bestThumbUrl(legacy.thumbnail?.thumbnails),
      );
      return;
    }
    for (const key of Object.keys(node)) {
      if (key === "header" || key === "sidebar") continue;
      walk(node[key]);
    }
  })(data.contents);
  if (videos.length < 3) throw new Error("10key devlog playlist must contain at least three non-trailer videos");
  return videos.slice(0, maxVideos);
}

async function fetchHtml(url, accept) {
  const res = await fetch(url, {
    headers: {
      "Accept-Language": accept,
      Cookie: "SOCS=CAI",
      "User-Agent": USER_AGENT,
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchHdLocalizedThumb(videoId, hl, accept) {
  try {
    const html = await fetchHtml(`https://www.youtube.com/watch?v=${videoId}&hl=${encodeURIComponent(hl)}`, accept);
    const re = new RegExp(`https://i\\.ytimg\\.com/vi_lc/${videoId}/[^"]+`, "g");
    const matches = [...new Set((html.match(re) || []).map((u) => u.replace(/\\u0026/g, "&")))];
    const hd = matches.find((u) => u.includes("maxresdefault_"));
    if (hd) return hd;
    const hq = matches.find((u) => u.includes("hqdefault_") && u.includes("CNACELwB"));
    return hq || matches[matches.length - 1] || "";
  } catch {
    return "";
  }
}

export function mergeLocalizedPlaylists(perLangLists, maxVideos = 20) {
  const base = perLangLists.ko || [];
  if (base.length < 3) throw new Error("Korean playlist must contain at least three non-trailer videos");
  const maps = {};
  for (const { key } of SYNC_LANGS) {
    maps[key] = new Map((perLangLists[key] || []).map((v) => [v.videoId, v]));
  }
  return base.slice(0, maxVideos).map((koItem) => {
    const titles = { ko: koItem.title };
    const thumbs = {};
    for (const { key } of SYNC_LANGS) {
      if (key === "ko") continue;
      const item = maps[key].get(koItem.videoId);
      if (!item) continue;
      // Keep localized title only when YouTube actually returned a non-Korean translation (not KO fallback).
      if (item.title && item.title !== koItem.title && !HAS_HANGUL.test(item.title)) {
        titles[key] = item.title;
      }
      if (item.localizedThumb) {
        thumbs[key] = item.localizedThumb;
      }
    }
    const out = { videoId: koItem.videoId, title: koItem.title, titles };
    if (Object.keys(thumbs).length) out.thumbs = thumbs;
    return out;
  });
}

function option(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const output = option("--out");
  const singleInput = option("--html");
  const liveFetch = process.argv.includes("--live");
  if (!output || (!singleInput && !liveFetch)) {
    throw new Error("Usage: node scripts/tenkey-devlog-sync.mjs (--html playlist.html | --live) --out assets/tenkey-devlogs.json");
  }

  let videos;
  if (liveFetch) {
    const perLangLists = {};
    for (const lang of SYNC_LANGS) {
      const html = await fetchHtml(`${PLAYLIST_URL}&hl=${encodeURIComponent(lang.hl)}`, lang.accept);
      perLangLists[lang.key] = parseTenkeyDevlogPlaylist(html, 20);
    }
    videos = mergeLocalizedPlaylists(perLangLists, 20);
    // Upgrade localized thumbs (and check zh-cn watch page where playlist sometimes omits vi_lc) to 1280x720 HD.
    for (const video of videos) {
      const hasAnyLc = Boolean(video.thumbs && Object.keys(video.thumbs).length);
      if (!hasAnyLc) continue;
      for (const lang of SYNC_LANGS) {
        if (lang.key === "ko") continue;
        // Fetch watch page if playlist already reported vi_lc for this lang, OR for zh-cn when zh-Hant/en has vi_lc.
        if ((video.thumbs && video.thumbs[lang.key]) || (lang.key === "zh-cn" && video.titles && video.titles["zh-cn"])) {
          const hd = await fetchHdLocalizedThumb(video.videoId, lang.hl, lang.accept);
          if (hd) {
            video.thumbs = video.thumbs || {};
            video.thumbs[lang.key] = hd;
          }
        }
      }
    }
  } else {
    const raw = parseTenkeyDevlogPlaylist(fs.readFileSync(singleInput, "utf8"), 20);
    videos = raw.map(({ videoId, title }) => ({ videoId, title, titles: { ko: title } }));
  }

  const payload = JSON.stringify({
    playlist: PLAYLIST_URL,
    channel: CHANNEL_URL,
    updated: new Date().toISOString(),
    videos,
  }, null, 2) + "\n";
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const temporary = `${output}.tmp`;
  fs.writeFileSync(temporary, payload, "utf8");
  fs.renameSync(temporary, output);
}
