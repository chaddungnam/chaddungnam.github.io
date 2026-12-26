// 10key Survival: 크래시. The app (CrashWatch + the daily ops module) reports three kinds: the app died while it was on screen
// ("unclean_exit"), the main loop stalled for 5 s ("anr_suspect") and the first script error of a session ("script_error").
// Leaving the app from the background (home key, app switcher, a call) is never a crash. This page groups the reports by error
// line / app version / device / kind, lists them and shows one report with its trail and the Godot log tail.
(function attachConsoleTenkeyCrashes(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, shortTime, platformName } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const KIND_NAMES = { unclean_exit: "화면을 켠 채 꺼짐", anr_suspect: "멈춤 (5초 이상)", script_error: "스크립트 오류" };
  const BY_TITLES = { message: "오류 내용별 묶음", version: "앱 버전별 묶음", device: "기기별 묶음", kind: "종류별 묶음" };
  const state = { bound: false, group: null, groupBy: "message", groups: [] };
  let pager = null;

  const kindName = (kind) => KIND_NAMES[kind] || kind;
  const filters = () => ({
    days: Number(byId("tenkeyCrashDays").value),
    platform: byId("tenkeyCrashPlatform").value || undefined,
    kind: byId("tenkeyCrashKind").value || undefined,
  });

  // A group narrows the list below it: message / version / device text goes into the list search, a kind into the kind filter.
  function groupFilter() {
    if (!state.group) return {};
    if (state.groupBy === "kind") return { kind: state.group };
    const text = state.groupBy === "device" ? String(state.group).split(" / ")[0] : state.group;
    return { query: text.slice(0, 100) };
  }

  const triageState = (t) => (typeof T.triageState === "function" ? T.triageState(t) : { resolved: false, pendingRelease: false, regressed: false, fixedBuild: null });
  const sevBadge = (kind, triage = null) => (typeof T.severityBadge === "function" ? T.severityBadge(kind, "crash", "", triage) : '<span class="tk-sev" data-sev="critical">Critical</span>');
  const worstKind = (g) => {
    const list = Array.isArray(g?.kinds) && g.kinds.length ? g.kinds : [g?.key];
    if (typeof T.issueSeverity !== "function") return list[0];
    return list.reduce((best, k) => (T.issueSeverity(k, "crash").rank > T.issueSeverity(best, "crash").rank ? k : best), list[0]);
  };

  function groupRow(g) {
    const selected = state.group === g.key;
    const st = triageState(g.triage);
    const fixNote = st.resolved && g.triage?.note ? `<span class="tk-sub">${esc(g.triage.note)}</span>` : "";
    return `<tr class="${st.resolved ? "tk-row-resolved" : ""}" data-tk-group="${esc(g.key)}" tabindex="0" aria-selected="${selected}">
      <td data-label="등급">${sevBadge(worstKind(g), g.triage)}</td>
      <td class="tk-wrap" data-label="묶음"><strong>${esc(state.groupBy === "kind" ? kindName(g.key) : g.key)}</strong>${g.said && state.groupBy === "message" ? `<span class="tk-sub">${esc(g.said)}</span>` : ""}${fixNote}<span class="tk-sub">${esc((g.kinds || []).map(kindName).join(" · "))} · ${esc((g.platforms || []).map((p) => platformName(String(p).toLowerCase())).join(", "))}</span></td>
      <td class="tk-num" data-label="횟수"><strong>${esc(num(g.times))}</strong></td><td class="tk-num" data-label="보고">${esc(num(g.rows))}</td>
      <td class="tk-num" data-label="설치 수" title="설치 번호를 보낸 보고만 셉니다. 웹과 옛 빌드는 번호를 보내지 않아 —">${esc(g.installs ? num(g.installs) : "—")}</td><td class="tk-num" data-label="기기">${esc(num(g.devices))}</td><td class="tk-num" data-label="버전">${esc(num(g.versions))}</td>
      <td data-label="처음">${esc(time(g.first_at))}</td><td data-label="마지막">${esc(time(g.last_at))}</td></tr>`;
  }

  function crashTriageFor(c) {
    if (c.triage) return c.triage;
    const match = state.groups.find((g) => {
      if (!g.triage) return false;
      if (state.groupBy === "message") return g.key === c.message || (c.kind === "anr_suspect" && g.key === "anr_suspect");
      if (state.groupBy === "kind") return g.key === c.kind;
      if (state.groupBy === "version") return g.key === c.app_version;
      if (state.groupBy === "device") return g.key === `${c.device_model || ""} / ${c.os_version || ""}`;
      return false;
    });
    return match?.triage || null;
  }

  function crashRow(c) {
    const tj = crashTriageFor(c);
    const st = triageState(tj);
    return `<tr class="${st.resolved ? "tk-row-resolved" : ""}" data-tk-crash="${esc(c.id)}" tabindex="0" style="cursor:pointer">
      <td data-label="등급">${sevBadge(c.kind, tj)}</td>
      <td data-label="시각">${esc(time(c.received_at))}</td>
      <td data-label="종류"><span class="tk-badge" data-tone="${st.resolved ? "good" : "risk"}">${esc(kindName(c.kind))}</span></td>
      <td class="tk-wrap" data-label="오류 내용">${esc(c.message)}</td>
      <td data-label="버전">${esc(c.app_version || "—")}</td>
      <td data-label="기기 · OS">${esc(c.device_model || "—")}<span class="tk-sub">${esc(platformName(String(c.platform).toLowerCase()))} ${esc(c.os_version || "")}</span></td>
      <td class="tk-num" data-label="횟수">${esc(num(1 + Number(c.repeats || 0)))}</td>
      <td data-label="로그">${c.has_log ? '<span class="tk-badge" data-tone="good">있음</span>' : "—"}</td></tr>`;
  }

  async function loadGroups() {
    state.groupBy = byId("tenkeyCrashBy").value;
    byId("tenkeyCrashGroupsTitle").textContent = BY_TITLES[state.groupBy];
    const f = filters();
    const result = await T.call("crashes.groups", { days: f.days, by: state.groupBy, platform: f.platform, kind: f.kind });
    state.groups = [...(result.data.rows || [])].sort((a, b) => (triageState(a.triage).resolved ? 1 : 0) - (triageState(b.triage).resolved ? 1 : 0) || (Number(b.times || 0) - Number(a.times || 0)));
    byId("tenkeyCrashGroups").innerHTML = state.groups.length
      ? state.groups.map(groupRow).join("")
      : '<tr><td colspan="9" class="empty-panel">이 기간에 보고된 이슈발생이 없습니다.</td></tr>';
    const activeGroups = state.groups.filter((g) => !triageState(g.triage).resolved);
    const critN = activeGroups.filter((g) => typeof T.issueSeverity === "function" && T.issueSeverity(worstKind(g), "crash").level === "critical").length;
    const highN = activeGroups.filter((g) => typeof T.issueSeverity === "function" && T.issueSeverity(worstKind(g), "crash").level === "high").length;
    const medN = activeGroups.filter((g) => typeof T.issueSeverity === "function" && T.issueSeverity(worstKind(g), "crash").level === "medium").length;
    const nextN = state.groups.filter((g) => triageState(g.triage).pendingRelease).length;
    const doneN = state.groups.filter((g) => { const s = triageState(g.triage); return s.resolved && !s.pendingRelease; }).length;
    const parts = [`${esc(num(state.groups.length))}묶음`];
    if (critN > 0) parts.push(`<span class="tk-sev" data-sev="critical">Critical ${esc(num(critN))}</span>`);
    if (highN > 0) parts.push(`<span class="tk-sev" data-sev="high">High ${esc(num(highN))}</span>`);
    if (medN > 0) parts.push(`<span class="tk-sev" data-sev="medium">Medium ${esc(num(medN))}</span>`);
    if (nextN > 0) parts.push(`<span class="tk-sev" data-sev="next-build">다음 빌드 해결 ${esc(num(nextN))}</span>`);
    if (doneN > 0) parts.push(`<span class="tk-sev" data-sev="resolved">해결됨 ${esc(num(doneN))}</span>`);
    byId("tenkeyCrashGroupsTotal").innerHTML = parts.join(" · ");
    const set = (name, value) => { byId("tenkeyCrashSummary").querySelector(`[data-crash-summary="${name}"]`).textContent = value; };
    const more = state.groups.length >= 50 ? "+" : "";
    set("rows", `${num(state.groups.reduce((s, g) => s + Number(g.rows || 0), 0))}${more}`);
    set("times", `${num(state.groups.reduce((s, g) => s + Number(g.times || 0), 0))}${more}`);
    set("groups", `${num(state.groups.length)}${more}`);
    const latestAt = state.groups.map((g) => g.last_at).filter(Boolean).sort().at(-1);
    set("last", latestAt ? shortTime(latestAt) : "—");
  }

  async function loadList(page = 1) {
    const f = filters();
    const g = groupFilter();
    const search = byId("tenkeyCrashQuery").value.trim();
    const result = await T.call("crashes.list", { days: f.days, platform: f.platform, kind: g.kind || f.kind, query: g.query || search, page });
    const data = result.data;
    pager.st.page = page;
    pager.st.total = Number(data.total || 0);
    byId("tenkeyCrashTotal").textContent = `${num(data.total)}건${state.group ? " (묶음 선택됨)" : ""}`;
    byId("tenkeyCrashTable").innerHTML = (data.rows || []).length
      ? data.rows.map(crashRow).join("")
      : '<tr><td colspan="8" class="empty-panel">조건에 맞는 이슈발생이 없습니다.</td></tr>';
    pager.draw();
  }

  // 빌드별 상태 (owner 2026-11-24 night, for client work): per app build over 7 days, from tenkey-console-stats builds.get
  // (admin_build_health_v1). The newest build of each platform is marked; a build at 5+ problems per 100 devices is red.
  async function loadBuilds() {
    const box = byId("tenkeyBuildHealthTable");
    if (!box) return;
    try {
      const data = await T.stats("builds.get", { days: 7 });
      const rows = (data.builds || []).filter((b) => Number(b.build) > 0 || Number(b.devices) > 0);
      const newest = {};
      for (const b of rows) newest[b.platform] = Math.max(newest[b.platform] || 0, Number(b.build) || 0);
      byId("tenkeyBuildHealthTotal").textContent = `${num(rows.length)}개 빌드`;
      box.innerHTML = rows.length ? rows.map((b) => {
        const dev = Number(b.devices) || 0;
        const badDevs = b.bad_devices != null ? Math.min(dev, Number(b.bad_devices || 0)) : Math.min(dev, Number(b.exit_devices || 0) + Number(b.anrs || 0));
        const rate = dev > 0 ? Math.round(badDevs / dev * 1000) / 10 : null;
        const tone = rate === null ? "" : rate >= 5 ? "risk" : rate > 0 ? "watch" : "good";
        const name = `${platformName(String(b.platform || "").toLowerCase())} ${b.build ? `빌드 ${b.build}` : "빌드 모름"}`;
        const tag = Number(b.build) === newest[b.platform] && Number(b.build) > 0 ? ' <span class="tk-badge" data-tone="good">최신</span>' : "";
        return `<tr><td data-label="빌드">${esc(name)}${tag}<span class="tk-sub">${esc(b.app_version || "—")}</span></td>
          <td data-label="기기 (7일)" class="tk-num">${esc(num(dev))}</td><td data-label="오늘" class="tk-num">${esc(num(b.devices_today))}</td>
          <td data-label="꺼짐" class="tk-num">${esc(num(b.exits))}</td><td data-label="멈춤" class="tk-num">${esc(num(b.anrs))}</td>
          <td data-label="100대당 문제" class="tk-num">${rate === null ? "—" : `<span class="tk-badge" data-tone="${tone}">${esc(String(rate))}</span>`}</td>
          <td data-label="스크립트 오류" class="tk-num">${esc(num(b.script_errors))}</td><td data-label="버벅임" class="tk-num">${esc(num(b.hitches))} (${esc(num(b.hitch_devices))})</td>
          <td data-label="메모리 경고" class="tk-num">${esc(num(b.memory_warnings))}</td><td data-label="서버 오류" class="tk-num">${esc(num(b.server_errors))}</td>
          <td data-label="처음 · 마지막">${esc(b.first_day || "—")} · ${esc(b.last_day || "—")}</td></tr>`;
      }).join("") : '<tr><td colspan="11" class="empty-panel">최근 7일 앱 기록이 없습니다.</td></tr>';
    } catch (error) {
      box.innerHTML = `<tr><td colspan="11" class="empty-panel">빌드별 상태를 불러오지 못했습니다 (${esc(T.errorText ? T.errorText(error) : String(error?.message || error))}).</td></tr>`;
    }
  }

  async function loadAll() {
    T.setMessage("tenkeyCrashMessage", "이슈발생 보고를 불러오는 중입니다...");
    loadBuilds();
    byId("tenkeyCrashDetail").hidden = true;
    try {
      await loadGroups();
      await loadList(1);
      // The retention numbers are the server's (keep.get, 데이터 보관 page), never written here.
      const [kept, log] = await Promise.all([T.keepText("crash_reports"), T.keepText(T.KEEP_LOG)]);
      T.setMessage("tenkeyCrashMessage", kept === null ? "보관 기간은 「데이터 보관」 화면에서 봅니다. 로그가 없는 줄은 앱이 로그 없이 보낸 보고이거나 로그 보관 기간이 지난 것입니다."
        : `이슈발생 보고는 ${kept}, 로그는 ${log} 보관합니다 (서버 값). 로그가 없는 줄은 앱이 로그 없이 보낸 보고이거나 로그 보관 기간이 지난 것입니다.`);
    } catch (error) {
      T.report("tenkeyCrashMessage", error);
    }
  }

  const facts = (items) => `<dl class="tk-detail-grid">${items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;

  function detailMarkup(c) {
    const tj = crashTriageFor(c);
    const detail = c.detail || {};
    const trail = Array.isArray(detail.trail) ? detail.trail : [];
    const extra = Object.entries(detail).filter(([k]) => !["trail"].includes(k)).map(([k, v]) => [k, typeof v === "object" ? JSON.stringify(v) : String(v)]);
    return `<div class="panel-heading"><div><p class="eyebrow">ISSUE #${esc(c.id)}</p><h2>${sevBadge(c.kind, tj)} ${esc(kindName(c.kind))}</h2><small class="tk-wrap">${esc(c.message)}</small></div><button id="tenkeyCrashClose" class="text-button" type="button">닫기</button></div>
      ${facts([
        ["받은 시각", time(c.received_at)], ["마지막 반복", time(c.last_at)], ["반복 횟수", `${num(Number(c.repeats || 0))}회 더`], ["같은 묶음 보고", `${num(c.same_signature_rows)}건`],
        ["앱 버전", c.app_version || "—"], ["빌드", c.build ? String(c.build) : "—"], ["플랫폼 · OS", `${platformName(String(c.platform).toLowerCase())} ${c.os_version || ""}`], ["기기", c.device_model || "—"],
        ["언어", c.locale || "—"], ["설치 번호 (앞 8자)", c.install_short || "받지 않음"], ["로그 붙은 시각", c.enriched_at ? time(c.enriched_at) : "—"],
      ])}
      ${extra.length ? `<div class="tk-section"><h3>상세 값</h3>${facts(extra)}</div>` : ""}
      ${trail.length ? `<div class="tk-section"><h3>앱이 남긴 흔적 (오래된 것부터, 마지막 ${trail.length}줄)</h3><ol class="tk-trail">${trail.map((line) => `<li>${esc(line)}</li>`).join("")}</ol></div>` : ""}
      <div class="tk-section"><h3>Godot 로그 끝부분 (앞 세션)</h3>${c.log_tail ? `<pre class="tk-log">${esc(c.log_tail)}</pre>` : '<p class="empty-panel">로그가 없습니다 (앱이 로그 없이 보냈거나 로그 보관 기간이 지나 지워졌습니다).</p>'}</div>`;
  }

  async function openCrash(id) {
    const box = byId("tenkeyCrashDetail");
    try {
      const result = await T.call("crashes.get", { id });
      box.innerHTML = detailMarkup(result.data.crash);
      box.hidden = false;
      byId("tenkeyCrashClose").addEventListener("click", () => { box.hidden = true; });
      box.scrollIntoView({ block: "start", behavior: "auto" });
    } catch (error) {
      T.report("tenkeyCrashMessage", error);
    }
  }

  function bindTableOpen(tbodyId, attr, handler) {
    const body = byId(tbodyId);
    const fire = (event) => {
      const row = event.target.closest(`[${attr}]`);
      if (row) handler(row.getAttribute(attr));
    };
    body.addEventListener("click", fire);
    body.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fire(event); } });
  }

  function mountCrashes() {
    if (!state.bound) {
      state.bound = true;
      pager = T.pager({ prev: "tenkeyCrashPrevious", next: "tenkeyCrashNext", label: "tenkeyCrashPage" }, 50, (page) => loadList(page).catch((e) => T.report("tenkeyCrashMessage", e)));
      byId("tenkeyCrashFilterForm").addEventListener("submit", (event) => {
        event.preventDefault();
        state.group = null;
        loadAll();
      });
      bindTableOpen("tenkeyCrashGroups", "data-tk-group", (key) => {
        state.group = state.group === key ? null : key;
        byId("tenkeyCrashGroups").innerHTML = state.groups.map(groupRow).join("");
        loadList(1).catch((e) => T.report("tenkeyCrashMessage", e));
      });
      bindTableOpen("tenkeyCrashTable", "data-tk-crash", (id) => openCrash(Number(id)));
    }
    loadAll();
  }

  T.mountCrashes = mountCrashes;
})(window);
