// 10key Survival: 데이터 보관 (owner 2026-11-17: "서버는 필요한 것만 받고, 데이터는 2달마다 삭제 ... 콘솔 사이트에서 이 모든 걸 투명하게
// 볼 수 있게"). One row per dataset the game server keeps: what it holds in plain words, which builds send it, how many days it is
// kept, rows now, size, the oldest row, the last cleanup and how many rows that cleanup removed. Read-only: tenkey-console-stats
// "keep.get" -> {rows: [{tbl, days, note, rows, bytes, oldest, last_purge_at, last_removed}]}.
// The same answer fills every "보관 N일" on the other pages (T.fillKeep: elements with data-tk-keep="<tbl>[|<tbl>...]"), so no page
// writes a retention number of its own.
(function attachConsoleTenkeyKeep(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, bytes } = T.fmt;
  const byId = (id) => document.getElementById(id);
  // Who sends what, from the client code (CrashWatch / IssueReport.wanted, TenkeyOps, TenkeyWebStats, RunTrace, Telemetry):
  // never GamePix, the editor or a debug build; INVINCIBLE and 관리자 실험 모드 runs are left out. Nekoland sends what itch
  // sends since 11-18 (owner TK-502, 10key WebSignalsData.LISTED; a signed-in web player's rows carry the account).
  const APP_ITCH = "스토어 앱(Android·iOS)과 웹 체험판(itch·네코랜드)의 정식 빌드. GamePix·에디터·디버그 빌드는 보내지 않음";
  const SETS = {
    crash_reports: ["이슈발생 보고", "앱이 켜진 채 꺼졌거나 5초 넘게 멈췄거나 스크립트 오류가 났을 때의 보고 (실제 오류 60일 장기 보존)", APP_ITCH, "실제 오류 60일", "watch"],
    crash_log_tail: ["이슈발생 로그", "이슈발생 보고에 붙는 Godot 로그 끝부분 (7일 후 원문만 비움)", APP_ITCH, "단기 7일", "quiet"],
    app_issues: ["앱 이상 보고", "멈춤·서버·스크립트·메모리 등 실제 오류는 60일 장기 보존 · 단발 hitch(끊김) 소음만 7일 정리", APP_ITCH, "실제 오류 60일", "watch"],
    issue_reports: ["1대1 문의", "플레이어가 게임 설정 「1대1 문의하기」로 보낸 글과 답장 이메일", "로그인한 앱·itch·네코랜드 계정만. GamePix 웹·14세 미만 제외", "단기 7일", "quiet"],
    telemetry: ["성능 보고", "세션별 첫 화면 로딩 시간, 가장 느린 프레임, 메모리 요약", "스토어 앱(Android·iOS) 정식 빌드", "30일", "quiet"],
    run_stats: ["판 기록 원본", "판별 밸런스 원본 14일 보관 (삭제 전 일별 아카이브 영구 저장 · 모바일은 Firebase 동시 수집)", "스토어 앱과 웹 체험판(itch·네코랜드). 무적·관리자 판 제외", "아카이브 영구 + 14일", "good"],
    run_trace: ["판 흐름 기록", "한 판의 타임라인 14일 보관 (7일 경과 시 미사용 offers 압축)", "스토어 앱과 웹 체험판(itch·네코랜드). 10판 이후 일반 사망 1/3 샘플링", "단기 14일", "quiet"],
    funnel: ["첫 플레이 단계 원본", "모바일 1.0.6+는 무제한 Firebase Analytics로 이관 · 웹 체험판 원본 14일 + 일별 아카이브 영구 보존", "웹 체험판(itch·네코랜드) · 모바일은 Firebase 이관", "Firebase 이관", "good"],
    god_runs: ["무적 테스트 판", "무적 계정이 10key 모드에서 한 판의 밸런스 기록", "무적 계정만 (플레이어 기록과 따로 보관)", "30일", "quiet"],
    report_trash: ["옮겨 둔 옛 보고", "콘솔에서 지운 보고의 복원용 사본", "새로 들어오지 않음", "30일", "quiet"],
    rank_trash: ["옮겨 둔 옛 랭킹", "랭킹에서 내린 기록의 복원용 사본", "새로 들어오지 않음", "30일", "quiet"],
    rare_draw_feed: ["SSR/UR 전광판 피드", "인게임 전광판 방송용 최근 뽑기 기록 (1일 후 정리)", "스토어 앱·웹 체험판", "단기 1일", "quiet"],
    ops_counter: ["일일 수신 카운터", "하루 스팸 방지 상한 카운터", "서버 내부", "단기 14일", "quiet"],
    purge_log: ["자동 정리 기록", "매일 자동 정리 작업이 무엇을 몇 줄 지웠는지 남긴 로그", "서버 내부", "30일", "quiet"],
    "cron.job_run_details": ["예약 작업 실행 로그", "pg_cron 성공 로그는 3일 정리 · 실패 로그는 14일 보존 (공용)", "서버 예약 작업 전체", "성공 3일 · 실패 14일", "quiet"],
  };
  const LOG = ["crash_log_tail", "crash_reports.log_tail", "crash_log", "crash_logs"];
  const tblName = (tbl) => String(tbl || "").replace(/^tenkey(_private)?\./, "");
  const setOf = (tbl) => SETS[tblName(tbl)] || SETS[String(tbl || "")] || (LOG.includes(tblName(tbl)) ? SETS.crash_log_tail : null);
  let cache = null;
  let bundleCache = null;

  // keep.get once per page load (the 데이터 보관 page reads it fresh); a failed read is not kept.
  function keepBundle(fresh = false) {
    if (fresh || !bundleCache) {
      bundleCache = T.stats("keep.get", {})
        .then((d) => ({
          rows: Array.isArray(d?.rows) ? d.rows : [],
          archives: Array.isArray(d?.archives) ? d.archives : [],
          db_bytes: d?.db_bytes ?? null,
        }))
        .catch((error) => { bundleCache = null; cache = null; throw error; });
      cache = bundleCache.then((b) => b.rows);
    }
    return bundleCache;
  }
  function keepRows(fresh = false) {
    if (fresh || !cache) return keepBundle(fresh).then((b) => b.rows);
    return cache;
  }
  const findRow = (rows, names) => names.map((n) => rows.find((r) => tblName(r.tbl) === n)).find(Boolean);
  const daysText = (row) => (row && Number(row.days) > 0 ? `${num(row.days)}일` : "—");
  // "N일" for the first of `names` the server lists, "—" when none is listed; null when keep.get cannot be read.
  async function keepText(names) {
    try { return daysText(findRow(await keepRows(), [].concat(names).map(tblName))); } catch (_error) { return null; }
  }
  async function fillKeep(scope = document) {
    const els = [...scope.querySelectorAll("[data-tk-keep]")];
    if (!els.length) return;
    let rows = null;
    try { rows = await keepRows(); } catch (_error) { rows = null; }
    for (const el of els) {
      const names = el.dataset.tkKeep.split("|").map(tblName);
      if (rows) el.textContent = daysText(findRow(rows, names.flatMap((n) => (n === "crash_log_tail" ? LOG : [n]))));
      else el.innerHTML = '—<a class="tk-keep-miss" href="#/tenkey-keep">(데이터 보관 화면)</a>';
    }
  }

  function archiveRow(a) {
    return `<tr><td class="tk-wrap" data-label="데이터"><strong>${esc(a.label || tblName(a.tbl))}</strong> <span class="tk-badge" data-tone="good">영구 보존</span><span class="tk-sub">${esc(a.note || "—")}</span><code class="tk-sub">${esc(a.tbl)}</code></td>`
      + `<td class="tk-wrap" data-label="보내는 곳">서버 자동 영구 보관 (삭제 제외)</td>`
      + `<td class="tk-num" data-label="보관"><strong>영구</strong></td><td class="tk-num" data-label="줄 수">${esc(num(a.rows))}</td><td class="tk-num" data-label="크기">${esc(a.bytes == null ? "—" : bytes(a.bytes))}</td>`
      + `<td data-label="가장 오래된 줄">${esc(time(a.oldest))}</td>`
      + `<td data-label="마지막 정리">자동 보존</td><td class="tk-num" data-label="지운 줄">0</td></tr>`;
  }

  function keepRow(r) {
    const set = setOf(r.tbl);
    const late = Number(r.days) > 0 && r.oldest && (Date.now() - Date.parse(r.oldest)) / 86400000 > Number(r.days) + 2;
    const tierBadge = set && set[3] ? ` <span class="tk-badge" data-tone="${esc(set[4] || "quiet")}">${esc(set[3])}</span>` : "";
    return `<tr><td class="tk-wrap" data-label="데이터"><strong>${esc(set ? set[0] : tblName(r.tbl))}</strong>${tierBadge}<span class="tk-sub">${esc(set ? set[1] : r.note || "—")}</span><code class="tk-sub">${esc(r.tbl)}</code></td>`
      + `<td class="tk-wrap" data-label="보내는 곳">${esc(set ? set[2] : "—")}</td>`
      + `<td class="tk-num" data-label="보관"><strong>${esc(daysText(r))}</strong></td><td class="tk-num" data-label="줄 수">${esc(num(r.rows))}</td><td class="tk-num" data-label="크기">${esc(r.bytes == null ? "—" : bytes(r.bytes))}</td>`
      + `<td data-label="가장 오래된 줄">${esc(time(r.oldest))}${late ? '<span class="tk-badge" data-tone="risk">보관 기간보다 오래된 줄 있음</span>' : ""}</td>`
      + `<td data-label="마지막 정리">${esc(r.last_purge_at ? time(r.last_purge_at) : "아직 없음")}</td><td class="tk-num" data-label="지운 줄">${esc(r.last_purge_at ? num(r.last_removed) : "—")}</td></tr>`;
  }

  async function load() {
    T.setMessage("tenkeyKeepMessage", "보관 현황을 불러오는 중입니다...");
    const set = (key, value) => { byId("tenkeyKeepSummary").querySelector(`[data-keep-summary="${key}"]`).textContent = value; };
    try {
      const { rows, archives, db_bytes } = await keepBundle(true);
      const html = [...archives.map(archiveRow), ...rows.map(keepRow)].join("");
      byId("tenkeyKeepTable").innerHTML = html || '<tr><td colspan="8" class="empty-panel">서버가 보관 현황을 보내지 않았습니다.</td></tr>';
      byId("tenkeyKeepTotal").textContent = `${num(archives.length + rows.length)}종류 (영구 ${num(archives.length)} · 순환 ${num(rows.length)})`;
      const nonLog = rows.filter((r) => !LOG.includes(tblName(r.tbl)));
      const sum = (k) => nonLog.reduce((s, r) => s + (Number(r[k]) || 0), 0);  // the log row is part of crash_reports: counted once
      const hasBytes = nonLog.some((r) => r.bytes != null);
      const purged = rows.map((r) => r.last_purge_at).filter(Boolean).sort().at(-1);
      set("sets", num(archives.length + rows.length)); set("rows", num(sum("rows")));
      set("bytes", db_bytes != null ? `${bytes(sum("bytes"))} (DB ${bytes(db_bytes)})` : (hasBytes ? bytes(sum("bytes")) : "—"));
      set("purge", purged ? time(purged) : "아직 없음");
      T.setMessage("tenkeyKeepMessage", `${new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} 기준 · 영구 보존·Firebase 이관·단기 순환 계층 적용`);
    } catch (error) {
      byId("tenkeyKeepTable").innerHTML = '<tr><td colspan="8" class="empty-panel">보관 현황을 읽지 못했습니다.</td></tr>';
      for (const k of ["sets", "rows", "bytes", "purge"]) set(k, "—");
      T.report("tenkeyKeepMessage", error);
    }
  }

  Object.assign(T, { mountKeep: load, keepRows, keepText, fillKeep, KEEP_LOG: LOG });
})(window);
