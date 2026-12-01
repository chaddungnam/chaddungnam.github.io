import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseTenkeyDevlogPlaylist, PLAYLIST_URL } from "./tenkey-devlog-sync.mjs";

const sampleHtml = `<!doctype html><script>var ytInitialData = ${JSON.stringify({
  contents: {
    items: [
      { lockupViewModel: { contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: "4CmI9K4w5wA", metadata: { lockupMetadataViewModel: { title: { content: "Devlog 1" } } } } },
      { lockupViewModel: { contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: "VbHA6_nGiVI", metadata: { lockupMetadataViewModel: { title: { content: "Korean Trailer" } } } } },
      { lockupViewModel: { contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentId: "diII1UJeLws", metadata: { lockupMetadataViewModel: { title: { content: "Devlog 2" } } } } },
      { playlistVideoRenderer: { videoId: "-WGFp9PlVF4", title: { runs: [{ text: "Devlog 3" }] } } },
      { playlistVideoRenderer: { videoId: "j0U48NidlSs", title: { simpleText: "Devlog 4" } } },
    ],
  },
})};</script>`;

const parsed = parseTenkeyDevlogPlaylist(sampleHtml, 6);
assert.deepEqual(parsed.map((v) => v.videoId), ["4CmI9K4w5wA", "diII1UJeLws", "-WGFp9PlVF4", "j0U48NidlSs"]);

const jsonPath = path.resolve(process.cwd(), "assets/tenkey-devlogs.json");
const live = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
assert.equal(live.playlist, PLAYLIST_URL);
assert.ok(Array.isArray(live.videos) && live.videos.length >= 3, "tenkey-devlogs.json has at least 3 videos");
for (const video of live.videos) {
  assert.match(video.videoId, /^[A-Za-z0-9_-]{11}$/);
  assert.ok(typeof video.title === "string" && video.title.length > 0);
}
console.log("10key devlog sync parser: PASS");
