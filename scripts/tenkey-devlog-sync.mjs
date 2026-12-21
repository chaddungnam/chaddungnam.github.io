// Syncs the 10key Survival YouTube devlog playlist into assets/tenkey-devlogs.json.
// Excludes the five language trailer Shorts already linked in the /10key/ trailer bar.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLAYLIST_ID = "PLEgRhG8dEn6c";
export const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;
export const CHANNEL_URL = "https://www.youtube.com/@Sergeant_Houseduck";

// Trailer Shorts already featured in the /10key/ TRAILER strip (plus the Nov 25 mobile trailer Short).
const TRAILER_IDS = new Set([
  "VbHA6_nGiVI", // ko
  "z_RwB9lTz9E", // en
  "tKDISPJ8Sas", // ja
  "bxTgm99iEoo", // de
  "7OCIJfpy8q0", // zh
  "xykTrd4p85c", // mobile trailer
  "zu7ADdtnHeA", // ko v2 unlisted trailer
  "DLD_NYvc4oE", // en v2 unlisted trailer
  "f5Jjwq0-doo", // ja v2 unlisted trailer
  "_0IX_JzNKt8", // zh-Hant v2 unlisted trailer
  "WxXnBfOUdQk", // zh-Hans v2 unlisted trailer
]);

function initialData(html) {
  const marker = html.indexOf("ytInitialData");
  if (marker < 0) throw new Error("playlist page has no ytInitialData");
  const start = html.indexOf("{", marker);
  const end = html.indexOf(";</script>", start);
  if (start < 0 || end < 0) throw new Error("playlist page ytInitialData is not readable");
  return JSON.parse(html.slice(start, end));
}

export function parseTenkeyDevlogPlaylist(html, maxVideos = 6) {
  const data = initialData(html);
  const videos = [];
  const seen = new Set();
  const add = (videoId, title) => {
    const clean = String(title || "").replace(/\s+/g, " ").trim();
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "") || !clean || seen.has(videoId) || TRAILER_IDS.has(videoId)) return;
    seen.add(videoId);
    videos.push({ videoId, title: clean });
  };
  (function walk(node) {
    if (!node || typeof node !== "object" || videos.length >= maxVideos) return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    const lockup = node.lockupViewModel;
    if (lockup && lockup.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
      add(lockup.contentId, lockup.metadata?.lockupMetadataViewModel?.title?.content);
      return;
    }
    const legacy = node.playlistVideoRenderer;
    if (legacy) {
      add(legacy.videoId, legacy.title?.runs?.map((run) => run.text).join("") || legacy.title?.simpleText);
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

function option(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const input = option("--html");
  const output = option("--out");
  if (!input || !output) throw new Error("Usage: node scripts/tenkey-devlog-sync.mjs --html playlist.html --out assets/tenkey-devlogs.json");
  const videos = parseTenkeyDevlogPlaylist(fs.readFileSync(input, "utf8"));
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
