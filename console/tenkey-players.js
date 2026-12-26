// 10key Survival: 플레이어 (user pool) and 플레이어 상세. The pool is tenkey.players: CrazyGames web players who signed in
// there and mobile guest accounts. Search by name / player id / login id; the detail shows the account, ranks, bests, recent
// stored runs, purchases + gem ledger, the nickname change and the ranking ban (reason + confirm, audited).
// 웹 기록 (link1118): a signed-in web player's crash / issue reports, runs, run timelines, first steps and pings (tenkey-signals.js).
// The list refreshes itself every AUTO_MS while it is on screen (owner 2026-10-24: new nicknames show up without a reload).
(function attachConsoleTenkeyPlayers(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, duration, platformName, faceName } = T.fmt;
  const byId = (id) => document.getElementById(id);
  // Owner 2026-11-24 ("플레이어쪽도 웹빌드 목록을 별도로 ... 데모라서 파악은 선택적으로, 앱 플레이 위주로 추적"): two lists. `list` app
  // (default: Android, iOS, not yet known) or web (the demo builds: itch.io, Nekoland, GamePix, CrazyGames). Both open the same
  // player page with its runs. Read through tenkey-console-stats players.list (admin_players_list_v3 knows 'app').
  const PLAYER_PLATFORMS_APP = [
    ["android", "Android"],
    ["ios", "iOS"],
    ["unknown", "모름"],
  ];
  const PLAYER_PLATFORMS_WEB = [
    ["web_itch", "웹 · itch.io"],
    ["web_nekoland", "웹 · 네코랜드"],
    ["web_gamepix", "웹 · GamePix"],
    ["web_crazygames", "웹 · CrazyGames"],
  ];
  const state = { bound: false, list: "app", query: "", platform: "", country: "", sort: "last_seen_at", direction: "desc", detail: null, detailReq: 0, listReq: 0 };
  const LIST_NOTE = {
    app: null,
    web: "웹 빌드(itch.io · Nekoland · GamePix · CrazyGames)에서 들어온 데모 플레이어입니다. 참고용으로 따로 둡니다. 판 기록은 상세에서 앱 플레이어와 똑같이 볼 수 있습니다. 웹은 나이를 묻지 않습니다.",
    dummy: "운영자가 유저 경쟁심 자극을 위해 등록한 랭킹 더미입니다. 통계·DAU·시즌 칭호·자동 삭제에서 제외됩니다.",
  };
  let pager = null;
  const AUTO_MS = 20000;
  let autoTimer = 0;

  // Why a stored run is not ranked: the owner's ban, or the rank guard (owner 2026-11-22, migration 20261122170000_tenkey_rank_guard):
  // an app build under the store minimum (runs started before the minimum went up still rank), a [버그유저] scrap mark, an
  // impossible gem grant. The last two hold until 랭킹 허용 / 정지 풀기. Macro = a tag only, never a hold.
  const FLAG_NAMES = { banned: "정지 상태", old_build: "구버전 앱 (최소 빌드 미만)", bug_user: "부품 이상 · 랭킹 보류", gem: "젬 이상 · 랭킹 보류" };
  const TAG_NAMES = {
    macro: ["매크로 의심", "누르는 간격이나 터치 자리가 기계처럼 똑같은 판이 있음 (표시만, 랭킹은 그대로)"],
    gem: ["젬 이상", "앱이 줄 수 없는 젬 지급이 있음 (랭킹 허용 전까지 새 기록이 랭킹에 안 오름)"],
  };
  const tagBadges = (tags) => [...new Set(tags || [])].map((k) => (TAG_NAMES[k] ? ` <span class="tk-badge" data-tone="risk" title="${esc(TAG_NAMES[k][1])}">${esc(TAG_NAMES[k][0])}</span>` : "")).join("");
  const HOLD_WHY = { bug_user: "[버그유저] 부품 기록 때문에", gem: "젬 이상 기록 때문에" };
  const pct = (permille) => `${Math.round(Number(permille || 0) / 10)}%`;
  const suspectWhy = (s) => {
    const x = s.detail || {};
    if (s.kind === "macro") return [x.n ? `누름 ${num(x.n)}번 중 간격이 똑같은 비율 ${pct(x.gap)}` : "", x.nt ? `터치 ${num(x.nt)}번 중 같은 자리 비율 ${pct(x.spot)}` : "",
      `점수 ${num(x.score)} · Lv ${x.level ?? "—"}`].filter(Boolean).join(" · ");
    if (x.why === "one_grant") return `앱 보고 한 번에 젬 ${num(x.amount)}개 (${x.reason || "이유 없음"}, 정상 최대 80개)`;
    if (x.why === "day_sum") return `24시간 동안 앱 보고 젬 ${num(x.sum_24h)}개 (기준 1,000개)`;
    return "—";
  };
  const flagName = (flag) => (flag ? FLAG_NAMES[flag] || flag : "정상");
  const ageName = (band) => (band ? `${band}세 이상` : "미확인");
  // Three plain states (owner 2026-11-12: "미지원스펙인건지 혹은 미등록한건지"): the band given / this build asks and nothing is stored /
  // this build never asks (web portals and web builds, owner 11-01). "unknown" = the platform itself is unknown.
  const AGE_STATE = {
    unregistered: ["미등록", "앱이 상점에서 묻는데 답이 없음"],
    not_asked: ["수집 안 함", "웹은 나이를 묻지 않음"],
    unknown: ["모름", "플랫폼을 몰라 구분 못 함"],
  };
  const ageCell = (row) => {
    if (row.age_state === "given" || (!row.age_state && row.age_band)) return esc(ageName(row.age_band));
    if (!row.age_state) return esc(row.provider === "crazygames" ? "수집 안 함" : ageName(row.age_band));
    const [text, why] = AGE_STATE[row.age_state] || [row.age_state, ""];
    return `${esc(text)}<span class="tk-sub">${esc(why)}</span>`;
  };
  const SOURCE_WHY = { login: "로그인 기록 기준", run: "판 기록 기준", device: "기기 정보 기준", purchase: "결제 기록 기준", none: "판·로그인 기록이 없어 알 수 없음" };
  const countryName = (code) => code ? (String(code).toUpperCase() === "XX" ? "미기록" : String(code).toUpperCase()) : "—";
  const clientPlatformName = (code) => ({ android: "Android", ios: "iOS", web_itch: "웹 · itch.io", web_gamepix: "웹 · GamePix", web_nekoland: "웹 · 네코랜드" }[String(code || "").toLowerCase()] || platformName(code));
  const scoreText = (row) => (row.best_score == null ? "—" : `${num(row.best_score)}${row.best_level ? ` · Lv ${row.best_level}` : ""}`);
  // Where the player last played (the server: the latest stored run's platform; CrazyGames sign-ins are always that portal).
  const platformOf = (row) => platformName(row.provider === "crazygames" ? "web_crazygames" : row.platform);
  const platformCell = (row) => `${esc(platformOf(row))}${row.platform_source ? `<span class="tk-sub">${esc(SOURCE_WHY[row.platform_source] || "")}</span>` : ""}`;

  function rowMarkup(row) {
    const isDummy = Boolean(row.is_dummy);
    const name = row.name || row.nickname || "(이름 없음)";
    const sub = isDummy
      ? `${String(row.id).slice(0, 8)} · 운영자 더미 · ${faceName(row.dummy_face || "robot")}`
      : `${String(row.id).slice(0, 8)} · ${row.provider === "crazygames" ? "CrazyGames 로그인" : "게스트 계정"}`;
    const platCell = isDummy ? `더미<span class="tk-sub">${esc(faceName(row.dummy_face || "robot"))}</span>` : platformCell(row);
    const ageDisplay = isDummy ? '제외<span class="tk-sub">운영자 더미</span>' : ageCell(row);
    const statusLabel = row.banned ? (isDummy ? "숨김" : "정지") : "정상";
    const cls = [row.banned ? "is-dim" : "", isDummy ? "is-dummy-row" : ""].filter(Boolean).join(" ");
    return `<tr${cls ? ` class="${cls}"` : ""}>
      <td data-label="플레이어"><a class="player-identity-link" href="#/tenkey-players/${esc(row.id)}"><span class="player-identity-name">${esc(name)}</span></a>${row.bug_user ? ' <span class="tk-badge" data-tone="risk" title="하루 부품 상한에 닿았는데 그날 플레이 시간과 맞지 않음 (표시만, 제재 아님)">[버그유저]</span>' : ""}${tagBadges(row.tags)}${T.watch.tagsFor(row.id, row)}<span class="tk-sub">${esc(sub)}</span></td>
      <td data-label="플랫폼">${platCell}</td>
      <td data-label="스토어 국가">${esc(isDummy ? "—" : countryName(row.store_country))}</td>
      <td data-label="가입">${esc(time(row.created_at))}</td>
      <td data-label="마지막 접속">${esc(time(row.last_seen_at))}</td>
      <td data-label="최고 점수" class="tk-num">${esc(scoreText(row))}</td>
      <td data-label="나이대">${ageDisplay}</td>
      <td data-label="상태"><span class="tk-badge" data-tone="${row.banned ? "risk" : "good"}">${statusLabel}</span></td>
      <td data-label="처리"><a class="player-open-link" href="#/tenkey-players/${esc(row.id)}">상세</a></td></tr>`;
  }

  function syncPlatformOptions() {
    const sel = byId("tenkeyPlayerPlatform");
    const field = byId("tenkeyPlayerPlatformField");
    if (field) field.hidden = state.list === "dummy";
    if (!sel) return;
    const prev = sel.value;
    const emptyLabel = state.list === "web" ? "웹 전체" : "앱 전체";
    const opts = state.list === "web" ? PLAYER_PLATFORMS_WEB : PLAYER_PLATFORMS_APP;
    sel.innerHTML = [`<option value="">${emptyLabel}</option>`,
      ...opts.map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`)].join("");
    const valid = opts.some(([v]) => v === prev);
    sel.value = valid ? prev : "";
    if (!valid) state.platform = "";
  }

  async function loadList(page = 1, quiet = false) {
    const req = ++state.listReq;
    if (!quiet) T.setMessage("tenkeyPlayersMessage", "플레이어를 불러오는 중입니다...");
    try {
      const platform = state.list === "dummy" ? "dummy" : (state.platform || (state.list === "web" ? "web" : "app"));
      const data = await T.stats("players.list", { query: state.query, platform, country: state.country || undefined, sort: state.sort, direction: state.direction, page });
      await T.watch.load();
      if (req !== state.listReq) return;
      pager.st.page = page;
      pager.st.total = Number(data.total || 0);
      byId("tenkeyPlayerTotal").textContent = `${num(data.total)}명`;
      byId("tenkeyPlayersTable").innerHTML = (data.rows || []).length
        ? data.rows.map(rowMarkup).join("")
        : '<tr><td colspan="9" class="empty-panel">조건에 맞는 플레이어가 없습니다.</td></tr>';
      pager.draw();
      const at = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      T.setMessage("tenkeyPlayersMessage", `${at} 기준 · 20초마다 자동으로 새로 불러옵니다. 마지막 접속은 기록을 보내거나 앱이 계정을 확인한 때입니다. 6개월(183일) 오지 않은 플레이어는 자동으로 지워집니다.`);
    } catch (error) {
      T.report("tenkeyPlayersMessage", error);
    }
  }

  function mountPlayers() {
    if (!state.bound) {
      state.bound = true;
      pager = T.pager({ prev: "tenkeyPlayersPrevious", next: "tenkeyPlayersNext", label: "tenkeyPlayersPage" }, 50, loadList);
      LIST_NOTE.app = byId("tenkeyPlayerListNote").textContent;
      syncPlatformOptions();
      document.querySelectorAll("[data-tk-plist]").forEach((button) => button.addEventListener("click", () => {
        state.list = button.dataset.tkPlist;
        document.querySelectorAll("[data-tk-plist]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        state.platform = "";
        syncPlatformOptions();
        byId("tenkeyPlayerPlatform").value = "";
        byId("tenkeyPlayerListTitle").textContent = state.list === "dummy" ? "더미 플레이어" : state.list === "web" ? "웹 데모 플레이어" : "앱 플레이어";
        byId("tenkeyPlayerListNote").textContent = LIST_NOTE[state.list];
        loadList(1);
      }));
      byId("tenkeyPlayerSearchForm").addEventListener("submit", (event) => {
        event.preventDefault();
        state.query = byId("tenkeyPlayerSearch").value.trim();
        state.platform = byId("tenkeyPlayerPlatform").value;
        state.country = byId("tenkeyPlayerCountry").value.trim().toUpperCase();
        state.sort = byId("tenkeyPlayerSort").value;
        state.direction = byId("tenkeyPlayerDirection").value;
        loadList(1);
      });
    }
    loadList(pager.st.page || 1);
    startAuto();
  }

  // Reloads the list page that is open, only while the list is on screen and the tab is visible; stops by itself when
  // the admin goes to another page (the list table leaves the layout) and starts again on the next mount.
  function startAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => {
      const table = byId("tenkeyPlayersTable");
      if (!table || !table.offsetParent) { clearInterval(autoTimer); return; }
      if (document.hidden || document.activeElement === byId("tenkeyPlayerSearch")) return;
      loadList(pager.st.page || 1, true);
    }, AUTO_MS);
  }

  // ── detail ──
  const facts = (items) => `<dl class="tk-detail-grid">${items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  const table = (head, rows, empty) => rows.length
    ? `<div class="table-scroll"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`
    : `<p class="empty-panel">${esc(empty)}</p>`;
  const boardName = T.fmt.boardName;
  const balanceRuns = (runs) => (runs || []).map((r) => {
    const skills = Array.isArray(r.skills) ? r.skills.map((s) => `${s[0]} Lv${s[1]}`).join(", ") : "—";
    const reaches = r.lv_ms == null ? "미계측" : Array.isArray(r.lv_ms) && r.lv_ms.length
      ? r.lv_ms.map((pair) => `Lv${pair[0]} ${duration(pair[1])}`).join(" · ") : "레벨 2 미도달";
    return `<tr>
      <td>${esc(time(r.played_at))}</td>
      <td class="tk-num">${esc(r.level)}</td>
      <td>${esc(duration(r.time_ms))}</td>
      <td>${esc(r.cleared ? "클리어" : r.cause || "종료")}</td>
      <td class="tk-wrap">${esc(skills)}</td>
      <td class="tk-num">${esc(num(r.charge ?? 0))}</td>
      <td>${esc(duration(r.drift_ms))}</td>
      <td>${esc(duration(r.robot_ms))}</td>
      <td>${esc(r.revive === 2 ? "부활" : r.revive === 1 ? "거절" : "없음")}</td>
      <td class="tk-wrap">${esc(reaches)}</td></tr>`;
  });

  async function loadPlayerTitles(player) {
    const host = byId("tenkeyPlayerTitles");
    if (!host || !player?.id) return;
    host.innerHTML = '<h3>칭호</h3><p class="empty-panel">칭호를 불러오는 중입니다...</p>';
    try {
      const [ownedResult, catalog] = await Promise.all([
        T.call("titles.player", { player_id: player.id }),
        T.loadTitleCatalog(),
      ]);
      const owned = Array.isArray(ownedResult.data) ? ownedResult.data : [];
      const rows = owned.map((title) => {
        const info = T.titleInfo(title.id);
        return `<tr><td><strong>${esc(info.name)}</strong><span class="tk-sub">${esc(title.id)}</span></td><td>${esc(time(title.granted_at))}</td><td>${esc(title.grant_source || "server")}</td><td>${title.equipped ? '<span class="tk-badge" data-tone="good">장착 중</span>' : "—"}</td><td><button class="warning-button" type="button" data-title-revoke="${esc(title.id)}">회수</button></td></tr>`;
      });
      const options = catalog.map((title) => `<option value="${esc(title.id)}">${esc(T.titleInfo(title.id).name)}${title.console_only ? " · 운영자 전용" : ""}</option>`).join("");
      host.innerHTML = `<div class="tk-title-head"><div><h3>칭호</h3><small>플레이어가 가진 칭호를 확인하고 운영 사유를 남겨 부여하거나 회수합니다.</small></div><span class="panel-total">${num(owned.length)}개</span></div>
        ${rows.length ? `<div class="table-scroll tk-title-owned"><table><thead><tr><th>칭호</th><th>획득 시각</th><th>부여 출처</th><th>상태</th><th>관리</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>` : '<p class="empty-panel">보유한 칭호가 없습니다.</p>'}
        <form class="admin-form tk-title-grant"><label>부여할 칭호<select name="title_id" required><option value="" selected disabled>칭호 선택</option>${options}</select></label><label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="예: 이벤트 우승 확인"></label><p class="dashboard-message" role="status"></p><button class="warning-button" type="submit">칭호 부여</button></form>`;
      host.querySelector(".tk-title-grant").addEventListener("submit", submitTitleGrant);
      host.querySelectorAll("[data-title-revoke]").forEach((button) => button.addEventListener("click", () => revokeTitle(button, player)));
    } catch (error) {
      host.innerHTML = '<h3>칭호</h3><p class="empty-panel">칭호 정보를 불러오지 못했습니다. 잠시 후 플레이어 상세를 새로고침해 주세요.</p>';
      T.report("tenkeyPlayerMessage", error);
    }
  }

  async function submitTitleGrant(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const player = state.detail?.player;
      const titleId = form.elements.title_id.value;
      const reason = form.elements.reason.value.trim();
      const info = T.titleInfo(titleId);
      if (!await root.ConsoleApp.confirmChange("칭호 부여", `${player.name || player.id} · ${info.name}\n사유: ${reason}`)) return;
      const result = await T.call("titles.grant", { player_id: player.id, title_id: titleId, reason }, form);
      await loadPlayerTitles(player);
      T.setMessage("tenkeyPlayerMessage", result.data?.granted ? "칭호를 부여했습니다." : "이미 보유한 칭호입니다.");
    } catch (error) {
      T.report("tenkeyPlayerMessage", error);
    } finally {
      finish();
    }
  }

  async function revokeTitle(button, player) {
    const titleId = button.dataset.titleRevoke;
    const info = T.titleInfo(titleId);
    const reason = await T.askReason("칭호 회수", `${player.name || player.id} · ${info.name}\n회수 사유를 감사 기록에 남깁니다.`);
    if (!reason) return;
    button.disabled = true;
    try {
      await T.call("titles.revoke", { player_id: player.id, title_id: titleId, reason }, button);
      await loadPlayerTitles(player);
      T.setMessage("tenkeyPlayerMessage", "칭호를 회수했습니다. 장착 중이었다면 함께 해제했습니다.");
    } catch (error) {
      T.report("tenkeyPlayerMessage", error);
      button.disabled = false;
    }
  }

  const RACE_FORM_NAMES = { tenkey: "텐키 그대로", drift: "DRIFT", robot: "로봇" };
  function formatRaceBest(rb) {
    if (rb == null) return "—";
    if (typeof rb === "number") return T.fmt.raceMs(rb);
    if (rb.best_ms == null) return "—";
    return [
      T.fmt.raceMs(rb.best_ms),
      rb.form ? (RACE_FORM_NAMES[rb.form] || rb.form) : "",
      rb.parts != null ? `부품 ${num(rb.parts)}` : "",
      rb.season ? boardName(rb.season) : "",
    ].filter(Boolean).join(" · ");
  }
  function formatVipAttendance(vip) {
    if (typeof vip === "boolean") return vip ? "활성" : "미가입";
    if (!vip || typeof vip !== "object") return "미가입";
    const status = vip.active ? "활성" : vip.completed ? "완료" : "비활성";
    const claimed = vip.claimed ?? vip.days_claimed ?? vip.days ?? 0;
    const total = vip.total_days ?? 30;
    const left = vip.days_left != null ? ` · 남음 ${num(vip.days_left)}일` : "";
    return `${status} · ${num(claimed)} / ${num(total)}일${left}`;
  }
  function formatCosmetics(list) {
    if (!Array.isArray(list)) return { countText: "—", detailText: "" };
    if (!list.length) return { countText: "0개", detailText: "보유한 코스메틱이 없습니다." };
    const names = list.map((item) => {
      if (typeof item === "string") return T.fmt.cosmeticName(item);
      const label = item?.name || T.fmt.cosmeticName(item?.id || item?.cosmetic_id);
      return item?.equipped ? `${label} (장착)` : label;
    });
    return { countText: `${num(list.length)}개`, detailText: names.join(" · ") };
  }
  function formatModulePity(pity) {
    if (!pity || typeof pity !== "object") return "—";
    const basic = pity.basic_misses ?? pity.basic ?? 0;
    const rare = pity.rare_misses ?? pity.rare ?? 0;
    return `일반 ${num(basic)}회 미스 · 고급 ${num(rare)}회 미스`;
  }

  function detailMarkup(d) {
    const p = d.player;
    const account = d.account || {};
    const info = d.client_info || {};
    const retention = d.retention || {};
    const identList = d.identities || [];
    const hasSupabase = identList.some((i) => i.provider === "supabase");
    const platRaw = String(d.platform?.value || info.platform || p.platform || d.runs?.[0]?.platform || "").toLowerCase();
    const isWeb = platRaw === "web"
      || platRaw.startsWith("web_")
      || platRaw === "crazygames"
      || (identList.some((i) => i.provider === "crazygames") && !hasSupabase);
    const isDummy = Boolean(d.is_dummy || p.is_dummy);
    const dummyFace = d.dummy_face || p.dummy_face || "robot";
    const hasAccount = !isDummy && (hasSupabase || Boolean(d.account));
    const mobile = !isDummy && hasSupabase && !isWeb;
    const bests = (d.bests || []).map((b) => `<tr><td>${esc(boardName(b.board))}</td><td class="tk-num">${esc(num(b.score))}</td><td class="tk-num">${esc(b.level)}</td><td>${esc(duration(b.time_ms))}</td><td>${esc(time(b.achieved_at))}</td><td class="tk-num">${esc(b.rules)}</td></tr>`);
    if (isDummy) {
      const topBest = (d.bests || [])[0] || {};
      const timeSec = Math.round(Number(topBest.time_ms ?? 1420000) / 1000);
      const depthVal = d.dummy_depth ?? 185;
      const clearedVal = d.dummy_cleared !== false;
      return `<section class="panel">
        <div class="player-detail-head"><div><p class="eyebrow">DUMMY PLAYER</p><h2>${esc(p.name || "(이름 없음)")} <span class="tk-badge" data-tone="${p.banned ? "risk" : "good"}">${p.banned ? "숨김" : "순위 반영"}</span>${T.watch.tagsFor(p.id, { is_dummy: true, dummy_face: dummyFace })}</h2><code>${esc(p.id)}</code></div></div>
        ${facts([
          ["구분", "운영자 더미 (통계·DAU·시즌 칭호·자동 삭제 제외)"],
          ["장착 스킨", faceName(dummyFace)],
          ["등록 시각", time(p.created_at)], ["최근 수정", time(p.last_seen_at)],
          ["전체 기간 순위", d.rank?.all ? `${num(d.rank.all)}위` : "—"],
          ["이번 시즌 순위", d.rank?.week ? `${num(d.rank.week)}위` : "—"],
        ])}
        <div class="tk-section"><h3>보드별 등록 기록</h3>${table(["보드", "점수", "레벨", "시간", "기록 시각", "점수 규칙"], bests, "기록이 없습니다.")}</div>
        <form id="tenkeyDummyDetailForm" class="admin-form tk-section tk-dummy-panel">
          <p class="eyebrow">DUMMY EDITOR</p><h3>더미 설정 수정</h3>
          <div class="tk-dummy-grid">
            <label>닉네임<input name="name" type="text" maxlength="32" required value="${esc(p.name || "")}"></label>
            <label>점수<input name="score" type="number" min="0" step="1" required value="${esc(topBest.score ?? 0)}"></label>
            <label>장착 스킨<select name="face">
              <option value="robot"${dummyFace === "robot" ? " selected" : ""}>로봇 스킨</option>
              <option value="gold_key"${dummyFace === "gold_key" ? " selected" : ""}>골드 키</option>
              <option value="drift_key"${dummyFace === "drift_key" ? " selected" : ""}>드리프트 키</option>
              <option value="tenkey"${dummyFace === "tenkey" ? " selected" : ""}>기본 텐키</option>
            </select></label>
            <label>레벨 (1~99)<input name="level" type="number" min="1" max="99" step="1" required value="${esc(topBest.level ?? 30)}"></label>
            <label>플레이 시간 (초)<input name="time_sec" type="number" min="0" max="86400" step="1" required value="${esc(timeSec)}"></label>
            <label>깊이 (m)<input name="depth" type="number" min="0" max="1000000" step="1" required value="${esc(depthVal)}"></label>
          </div>
          <div class="tk-dummy-checks">
            <label class="check-label"><input name="cleared" type="checkbox"${clearedVal ? " checked" : ""}>완주(클리어)</label>
            <label class="check-label"><input name="banned" type="checkbox"${p.banned ? " checked" : ""}>랭킹 숨김</label>
          </div>
          <label>사유 (감사 기록용)<input name="reason" type="text" maxlength="300" required placeholder="예: 더미 점수 조정"></label>
          <p id="tenkeyDummyDetailMessage" class="dashboard-message" role="status" aria-live="polite"></p>
          <div class="tk-actions"><button class="primary-button" type="submit">더미 저장</button><button id="tenkeyDummyDetailDelete" class="danger-button" type="button">더미 삭제</button></div>
        </form>
      </section>`;
    }
    const runs = (d.runs || []).map((r) => `<tr${r.flag ? ' class="is-dim"' : ""}><td>${esc(time(r.created_at))}</td><td class="tk-num">${esc(num(r.score))}</td><td class="tk-num">${esc(r.level)}</td><td>${esc(duration(r.time_ms))}</td><td class="tk-num">${esc(num(r.depth))}</td><td class="tk-num">${esc(num(r.scrap))}</td><td class="tk-num">${esc(num(r.combo))}</td><td class="tk-num">${esc(r.skills)}</td><td>${esc(r.cause || "—")}</td><td>${esc(platformName(r.platform))} · ${esc(r.build)}</td><td><span class="tk-badge" data-tone="${r.flag ? "risk" : "good"}">${esc(flagName(r.flag))}</span></td></tr>`);
    const buys = (d.purchases || []).map((b) => `<tr><td>${esc(time(b.created_at))}</td><td>${esc(T.fmt.productName(b.product_id))}<span class="tk-sub">${esc(b.product_id)}${b.platform === "nekoland" && b.price_cents != null ? ` · ${esc(num(b.price_cents))} 큐브 ($${(Number(b.price_cents) / 100).toFixed(2)})` : ""}</span></td><td>${esc(platformName(b.platform))}</td><td><span class="tk-badge" data-tone="${b.state === "refunded" ? "risk" : b.state === "sandbox" ? "quiet" : "good"}">${esc({ granted: "결제 완료", sandbox: "테스트", refunded: "환불" }[b.state] || b.state)}</span></td><td>${esc(b.order_tail || "—")}</td><td>${esc(b.refunded_at ? `${time(b.refunded_at)} · ${b.refund_reason_category || ""}` : "—")}</td></tr>`);
    const ledger = ((d.wallet || {}).ledger || []).map((g) => `<tr><td>${esc(time(g.at))}</td><td>${esc(g.kind === "grant" ? "받음" : "씀")}</td><td class="tk-num">${esc(num(g.amount))}</td><td>${esc(g.reason || "—")}</td><td>${esc(g.source === "server" ? "서버(구매)" : "앱 보고")}</td></tr>`);
    const ids = identList.map((i) => `<tr><td>${esc(i.provider === "crazygames" ? "CrazyGames" : "게스트 로그인")}</td><td><code>${esc(i.subject)}</code></td><td><code>${esc(i.login || "—")}</code></td><td>${esc(time(i.created_at))}</td></tr>`);
    const adFree = d.ad_free !== false;
    const adSource = d.ad_free_source || "paid_app";
    const adBadge = mobile ? ` <span class="tk-badge" data-tone="${adFree ? "good" : "risk"}">${esc(adFree ? "광고 없음" : "광고 있음")} (${esc(adSource)})</span>` : "";
    const offerUntil = d.ad_offer_until ? (() => {
      const ms = Date.parse(d.ad_offer_until) - Date.now();
      return ms > 0 ? `진행 중 (${Math.ceil(ms / 3600000)}시간 남음 · ${time(d.ad_offer_until)})` : `종료 (${time(d.ad_offer_until)})`;
    })() : "—";
    const signupPlatText = d.signup_platform ? platformName(d.signup_platform) : "기존 가입 (분류 전)";
    const offlineEligText = d.offline_reward_eligible === undefined
      ? (adFree ? "100% 즉시 수령 (광고 없음)" : "50% 기본 + 광고 2배 (1.0.6)")
      : (d.offline_reward_eligible ? "100% 즉시 수령 (광고 없음 혜택)" : "50% 기본 + 광고 2배 (1.0.6 · 1.0.5는 잠김)");
    const growthFundText = d.has_growth_fund ? "보유" : "미보유";
    const starter7dText = d.starter_7d ? `${num(d.starter_7d.claimed_days || 0)} / 7일 수령${d.starter_7d.completed_at ? " (완주)" : ""}` : "미구매";
    const adAct = d.ad_activity;
    const adActText = adAct ? `보석 ${num(adAct.gem_claims_30d || 0)}회 · 모듈상자 ${num(adAct.box_claims_30d || 0)}회 · 레이싱리필 ${num(adAct.race_refills_30d || 0)}회` : "—";
    const raceBestText = formatRaceBest(d.race_best);
    const raceTicketsText = d.race_tickets == null ? "—"
      : typeof d.race_tickets === "object"
        ? `${num(d.race_tickets.tickets ?? d.race_tickets.free_left ?? d.race_tickets.count ?? 0)}${(d.race_tickets.max ?? d.race_tickets.free_max) != null ? ` / ${num(d.race_tickets.max ?? d.race_tickets.free_max)}` : ""}장`
        : `${num(d.race_tickets)}장`;
    const raceFlipsText = d.race_flips == null ? "—"
      : typeof d.race_flips === "object"
        ? `${num(d.race_flips.count ?? 0)}회`
        : `${num(d.race_flips)}회`;
    const vipText = formatVipAttendance(d.vip_attendance);
    const cos = formatCosmetics(d.owned_cosmetics ?? d.owned_cosmetic_ids);
    const pityText = formatModulePity(d.module_box_pity);
    const partsBalanceText = d.parts_balance == null ? "—" : `${num(d.parts_balance)}개`;
    return `<section class="panel">
      <div class="player-detail-head"><div><p class="eyebrow">PLAYER</p><h2>${esc(p.name || "(이름 없음)")} <span class="tk-badge" data-tone="${p.banned ? "risk" : "good"}">${p.banned ? "정지" : "정상"}</span>${adBadge}${p.bug_user ? ' <span class="tk-badge" data-tone="risk">[버그유저]</span>' : ""}${tagBadges((d.suspects || []).filter((s) => !s.released).map((s) => s.kind))}${T.watch.tagsFor(p.id, { god_mode: d.god_mode ?? p.god_mode })}</h2><code>${esc(p.id)}</code></div></div>
      ${(p.cap_hits || []).length ? `<div class="tk-section"><h3>하루 부품 상한 도달</h3><p class="tk-sub">24시간 판 부품이 상한(정상 플레이로는 거의 못 닿는 값)에 닿은 날입니다. 정상 최고 속도(초당 733)보다 빠르거나 24시간 중 16시간 넘게 플레이한 것으로 나오면 [버그유저]로 표시합니다. 표시만 하며 제재는 하지 않습니다.</p>${table(["날짜", "24시간 부품", "판 수", "플레이 시간", "판정"], p.cap_hits.map((h) => `<tr><td>${esc(h.day)}</td><td class="tk-num">${esc(num(h.scrap))}</td><td class="tk-num">${esc(num(h.runs))}</td><td>${esc(`${num(h.play_min)}분`)}</td><td><span class="tk-badge" data-tone="${h.odd ? "risk" : "quiet"}">${h.odd ? "말이 안 됨" : "가능"}</span></td></tr>`))}</div>` : ""}
      ${facts([
        ["가입", time(p.created_at)], ["마지막 접속", time(p.last_seen_at)],
        ["전체 기간 순위", d.rank?.all ? `${num(d.rank.all)}위` : "—"], [`이번 시즌 순위`, d.rank?.week ? `${num(d.rank.week)}위` : "—"],
        ["플랫폼", d.platform ? `${platformName(d.platform.value)} (${SOURCE_WHY[d.platform.source] || "—"})` : "—"],
        ["나이대", d.age_state && d.age_state !== "given" ? (AGE_STATE[d.age_state] || [String(d.age_state)]).join(" · ") : ageName(account.age_band)],
        ...(hasAccount ? [["약관 버전", account.terms_version || "—"], ["닉네임 변경", `${num(account.rename_count)}회`]] : []),
        ...(mobile ? [
          ["광고 상태", `${adFree ? "광고 없음" : "광고 있음"} (${adSource})`],
          ["가입 플랫폼", signupPlatText],
          ["오프라인 보상", offlineEligText],
          ["48시간 광고제거 할인", offerUntil],
        ] : []),
      ])}
      <div class="tk-section"><h3>레이싱 · 패스 · 코스메틱 · 모듈 천장</h3>${facts([
        ["레이싱 최고 기록", raceBestText],
        ["레이싱 티켓 · 전복", `티켓 ${raceTicketsText} · 전복 ${raceFlipsText}`],
        ["VIP 보석 출석", vipText],
        ["성장 펀드 · 7일 스타터", `성장 펀드 ${growthFundText} · 7일 스타터 ${starter7dText}`],
        ["보유 코스메틱", cos.countText],
        ["모듈 상자 천장(미스)", pityText],
        ["고급부품 잔액", partsBalanceText],
        ...(mobile && adAct ? [["최근 30일 보상형 광고", adActText]] : []),
      ])}${cos.detailText ? `<p class="tk-sub">${esc(cos.detailText)}</p>` : ""}</div>
      <div class="tk-section"><h3>기기 정보 · 지역</h3><p class="tk-sub">최신 기록입니다. 스토어 국가와 기기 지역은 별도 값이며, 지금은 개인정보 방침에 이 항목이 올라가기 전이라 앱이 보내지 않아 모두 — 입니다 (방침에 올린 뒤 나오는 앱 빌드부터 채워집니다).</p>${facts([
        ["스토어 국가", countryName(info.store_country)], ["기기 지역", info.device_region || "—"],
        ["플랫폼", clientPlatformName(info.platform)], ["앱 버전 · 빌드", info.platform ? `${info.app_version || "—"} · ${info.build ?? "—"}` : "—"],
        ["기기 모델", info.device_model || "—"], ["운영체제", info.os_version || "—"],
        ["처음 확인", time(info.first_seen_at)], ["마지막 확인", time(info.last_seen_at)],
      ])}</div>
      <div class="tk-section"><h3>재방문 · 첫 행동</h3><p class="tk-sub">서버가 가진 기록(로그인, 판, 점수, 구매)으로 계산합니다. 첫 판 시작·상점·탭 열기 같은 앱이 직접 보내는 행동은 앱 수집이 켜진 뒤부터 더해집니다.</p>${facts([
        ["마지막으로 이어진 연속 활동일", retention.current_streak === undefined ? "—" : `${num(retention.current_streak)}일`],
        ["접속한 날 수", retention.active_days === undefined ? "—" : `${num(retention.active_days)}일`],
        ["첫 활동일", retention.first_day || "—"], ["마지막 활동", time(retention.last_seen_at)],
      ])}${table(["도달한 첫 행동", "기록 시각"], (retention.milestones || []).map((m) => `<tr><td>${esc((T.milestoneName || ((id) => id))(m.id))}</td><td>${esc(time(m.reached_at))}</td></tr>`), "이 플레이어는 서버에 남은 첫 행동 기록이 없습니다.")}</div>
      <div class="tk-section"><h3>최근 밸런스 기록 (최근 10판)</h3>${table(["시각", "레벨", "시간", "끝", "고른 스킬", "차지", "DRIFT", "로봇", "부활", "레벨 도달"], balanceRuns(d.balance_runs), "이 플레이어에 연결된 판이 없습니다. 웹(itch.io · 네코랜드)에서 로그인한 판은 웹 기록 연결을 켠 뒤부터, 앱 판은 개인정보 방침에 오른 뒤부터 연결됩니다 (전체 숫자는 밸런스 화면에서 봅니다).")}</div>
      <section id="tenkeyPlayerSignals" class="tk-section"><h3>웹 기록</h3><p class="empty-panel">웹 기록을 불러오는 중입니다...</p></section>
      <section id="tenkeyPlayerTitles" class="tk-section tk-player-titles"><h3>칭호</h3><p class="empty-panel">칭호를 불러오는 중입니다...</p></section>
      <div class="tk-section"><h3>로그인 · 식별</h3>${table(["종류", "식별 값", "로그인 번호", "만든 시각"], ids, "식별 정보가 없습니다.")}</div>
      <div class="tk-section"><h3>보드별 최고 기록</h3>${table(["보드", "점수", "레벨", "시간", "기록 시각", "점수 규칙"], bests, "기록이 없습니다.")}</div>
      <div class="tk-section"><h3>최근 서버 기록 (신기록 판만 남음, 최근 20)</h3>${table(["시각", "점수", "레벨", "시간", "깊이", "부품", "콤보", "스킬", "끝난 이유", "플랫폼 · 빌드", "판정"], runs, "남은 판이 없습니다.")}</div>
      ${mobile || (d.purchases || []).length ? `<div class="tk-section"><h3>구매 · 권한</h3>${table(["시각", "상품", "스토어", "상태", "주문 번호 끝", "환불"], buys, "구매 기록이 없습니다.")}${(d.entitlements || []).length ? `<p class="tk-sub">권한: ${(d.entitlements || []).map((e) => esc(e.key)).join(", ")}</p>` : ""}</div>` : ""}
      ${hasAccount ? `<div class="tk-section"><h3>젬 장부 (잔액 ${esc(num(d.wallet?.balance))} · 서버가 아는 합계)</h3>${table(["시각", "구분", "수량", "이유", "출처"], ledger, "장부가 비어 있습니다.")}</div>` : ""}
      ${hasAccount ? T.unlocks.panelMarkup(d, p) : ""}
      ${mobile ? `<form id="tenkeyAdFreeForm" class="admin-form tk-section impact-form">
        <p class="eyebrow">AD FREE ACCESS</p><h3>광고 제거 수동 부여/회수</h3>
        <p class="impact-note">현재 상태: <span class="tk-badge" data-tone="${adFree ? "good" : "risk"}">${esc(adFree ? "광고 없음" : "광고 있음")} (${esc(adSource)})</span>. ${adFree ? "회수하면 무료 계정처럼 광고가 열리고 오프라인 50%+2배광고·레이싱 2+3티켓으로 바뀝니다." : "부여하면 광고 없음(remove_ads), 오프라인 100% 즉시 수령, 레이싱 5티켓 혜택을 함께 줍니다."}</p>
        <label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="${adFree ? "예: 테스트용 광고 계정 전환" : "예: 고객 문의 보상 광고 제거 부여"}"></label>
        <p id="tenkeyAdFreeMessage" class="dashboard-message" role="status" aria-live="polite"></p>
        <div class="tk-actions"><button class="${adFree ? "warning-button" : "primary-button"}" type="submit">${adFree ? "광고 제거 회수 (광고 켜기)" : "광고 제거 부여 (광고 끄기)"}</button></div>
      </form>` : ""}
      ${hasAccount ? `<form id="tenkeyRenameForm" class="admin-form tk-section impact-form">
        <p class="eyebrow">NICKNAME</p>
        <p class="impact-note">앱의 닉네임 규칙(2~10자, 한글·영문·숫자, 금지어·중복 불가)을 그대로 따릅니다. 플레이어의 변경 횟수에는 들어가지 않으며, 앱은 다음 실행 때 새 이름을 받고 랭킹에는 몇 분 안에 반영됩니다.</p>
        <label>새 닉네임<input name="nickname" maxlength="10" required value="${esc(account.nickname || p.name || "")}"></label>
        <label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="예: 부적절한 닉네임 신고"></label>
        <p id="tenkeyRenameMessage" class="dashboard-message" role="status" aria-live="polite"></p>
        <div class="tk-actions"><button class="warning-button" type="submit">닉네임 바꾸기</button></div>
      </form>` : ""}
      ${guardMarkup(d, p)}
      <form id="tenkeyBanForm" class="admin-form tk-section impact-form impact-form-critical">
        <p class="eyebrow">RANKING MODERATION</p>
        <p class="impact-note">${p.banned ? "정지를 풀면 이 플레이어의 기록이 다시 랭킹에 보이고, 자동 랭킹 보류(부품 · 젬 이상)도 함께 풀립니다." : "정지하면 이 플레이어는 모든 랭킹 보드에서 숨고 새 기록도 순위에 오르지 않습니다. 계정과 기록은 지워지지 않고, 언제든 풀 수 있습니다. 랭킹 순위는 몇 분 안에 새로 계산됩니다."}</p>
        <label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="예: 점수 조작 확인 (직접 확인 후 정지)"></label>
        <p id="tenkeyBanMessage" class="dashboard-message" role="status" aria-live="polite"></p>
        <div class="tk-actions"><button class="${p.banned ? "warning-button" : "danger-button"}" type="submit">${p.banned ? "정지 풀기" : "랭킹에서 정지"}</button></div>
      </form>
    </section>`;
  }

  // Rank guard panel: the current hold (bug_user / gem) with its release, and the marks behind it. 랭킹 허용 = players.ban
  // banned:false, which also stamps tenkey_private.rank_pass: marks made before it stop holding and tagging.
  function guardMarkup(d, p) {
    const hold = p.banned ? "" : d.rank_hold || "";
    const rows = (d.suspects || []).map((s) => `<tr${s.released ? ' class="is-dim"' : ""}><td>${esc(time(s.at))}</td><td>${esc((TAG_NAMES[s.kind] || [s.kind])[0])}</td><td>${esc(suspectWhy(s))}</td><td>${s.released ? "풀어 줌" : s.kind === "macro" ? "표시만" : "랭킹 보류"}</td></tr>`);
    if (!hold && !rows.length) return "";
    return `<form id="tenkeyPassForm" class="admin-form tk-section impact-form">
        <p class="eyebrow">RANKING HOLD</p><h3>랭킹 보류 · 의심 기록</h3>
        <p class="impact-note">${hold ? `이 플레이어의 새 기록은 ${esc(HOLD_WHY[hold] || hold)} 랭킹에 오르지 않습니다. 판은 그대로 저장되고 플레이어에게는 알리지 않습니다. 직접 확인해 문제가 없으면 랭킹 허용을 누릅니다.` : "지금 걸린 랭킹 보류는 없습니다. 매크로 의심은 표시만 하며 랭킹은 그대로입니다."}</p>
        ${table(["시각", "종류", "내용", "처리"], rows, "의심 기록이 없습니다.")}
        ${hold ? `<label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="예: 젬 지급 기록 확인, 정상 플레이"></label>
        <p id="tenkeyPassMessage" class="dashboard-message" role="status" aria-live="polite"></p>
        <div class="tk-actions"><button class="warning-button" type="submit">랭킹 허용</button></div>` : ""}
      </form>`;
  }

  async function submitBan(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const player = state.detail.player;
      const pass = form.id === "tenkeyPassForm";  // 랭킹 허용: the same unban call on a player who is not banned
      const banned = pass ? false : !player.banned;
      const msg = pass ? "tenkeyPassMessage" : "tenkeyBanMessage";
      const reason = form.elements.reason.value.trim();
      const title = pass ? "랭킹 허용" : banned ? "랭킹에서 정지" : "정지 풀기";
      if (!await root.ConsoleApp.confirmChange(title, `${player.name || player.id}\n${banned ? "모든 랭킹 보드에서 숨깁니다 (기록은 보관)." : "새 기록이 다시 랭킹에 오릅니다."}\n사유: ${reason}`)) return;
      T.setMessage(msg, "처리하는 중입니다...");
      await T.call("players.ban", { player_id: player.id, banned, reason }, form);
      await loadDetail(player.id);
      T.setMessage("tenkeyPlayerMessage", pass ? "랭킹을 허용했습니다." : banned ? "정지했습니다." : "정지를 풀었습니다.");
    } catch (error) {
      T.report(form.id === "tenkeyPassForm" ? "tenkeyPassMessage" : "tenkeyBanMessage", error);
    } finally {
      finish();
    }
  }

  async function submitRename(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const player = state.detail.player;
      const nickname = form.elements.nickname.value.trim();
      const reason = form.elements.reason.value.trim();
      if (!await root.ConsoleApp.confirmChange("닉네임 바꾸기", `${player.name || player.id} → ${nickname}\n사유: ${reason}`)) return;
      T.setMessage("tenkeyRenameMessage", "처리하는 중입니다...");
      await T.call("players.rename", { player_id: player.id, nickname, reason }, form);
      await loadDetail(player.id);
      T.setMessage("tenkeyPlayerMessage", `닉네임을 ${nickname}(으)로 바꿨습니다.`);
    } catch (error) {
      T.report("tenkeyRenameMessage", error);
    } finally {
      finish();
    }
  }

  async function submitAdFree(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const player = state.detail.player;
      const next = state.detail.ad_free === false;
      const reason = form.elements.reason.value.trim();
      const title = next ? "광고 제거 부여" : "광고 제거 회수";
      const desc = next ? "광고 없음(remove_ads), 오프라인 100% 즉시 수령, 레이싱 5티켓 혜택을 부여합니다." : "광고 제거를 회수해 광고가 보이고 오프라인 50%+2배광고·레이싱 2+3티켓으로 전환합니다.";
      if (!await root.ConsoleApp.confirmChange(title, `${player.name || player.id}\n${desc}\n사유: ${reason}`)) return;
      T.setMessage("tenkeyAdFreeMessage", "처리하는 중입니다...");
      await T.call("player.ad_free", { player_id: player.id, ad_free: next, reason }, form);
      await reloadKeepScroll();
      T.setMessage("tenkeyPlayerMessage", next ? "광고 제거를 부여했습니다." : "광고 제거를 회수했습니다.");
    } catch (error) {
      T.report("tenkeyAdFreeMessage", error);
    } finally {
      finish();
    }
  }

  async function submitDummyDetail(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const player = state.detail.player;
      const name = form.elements.name.value.trim();
      const score = Number(form.elements.score.value);
      const face = form.elements.face.value;
      const level = Number(form.elements.level.value);
      const timeSec = Number(form.elements.time_sec.value);
      const depth = Number(form.elements.depth.value);
      const cleared = Boolean(form.elements.cleared.checked);
      const banned = Boolean(form.elements.banned.checked);
      const reason = form.elements.reason.value.trim();
      if (!await root.ConsoleApp.confirmChange("더미 랭킹 수정", `${name} · ${num(score)}점 · ${faceName(face)} · Lv ${level}${banned ? " (숨김)" : ""}\n사유: ${reason}`)) return;
      T.setMessage("tenkeyDummyDetailMessage", "처리하는 중입니다...");
      await T.call("ranking.dummy_save", {
        player_id: player.id, name, score, face, level, time_ms: Math.round(timeSec * 1000), depth, cleared, banned, reason,
      }, form);
      await loadDetail(player.id);
      T.setMessage("tenkeyPlayerMessage", `더미 ${name} 설정을 저장했습니다.`);
    } catch (error) {
      T.report("tenkeyDummyDetailMessage", error);
    } finally {
      finish();
    }
  }

  async function deleteDummyDetail() {
    const player = state.detail?.player;
    if (!player?.id) return;
    const reason = await T.askReason("더미 삭제", `${player.name || player.id}\n더미 항목을 모든 보드에서 제거합니다 (실제 플레이어는 영향을 받지 않습니다).\n사유를 감사 기록에 남깁니다.`);
    if (!reason) return;
    const btn = byId("tenkeyDummyDetailDelete");
    if (btn) btn.disabled = true;
    try {
      await T.call("ranking.dummy_delete", { player_id: player.id, reason }, btn || {});
      T.setMessage("tenkeyPlayerMessage", `더미 ${player.name || ""}을(를) 삭제했습니다.`);
      root.location.hash = "#/tenkey-ranking";
    } catch (error) {
      T.report("tenkeyDummyDetailMessage", error);
      if (btn) btn.disabled = false;
    }
  }

  async function loadDetail(id) {
    const req = ++state.detailReq;
    T.setMessage("tenkeyPlayerMessage", "플레이어를 불러오는 중입니다...");
    try {
      const [result, extra] = await Promise.all([
        T.call("players.get", { player_id: id }),
        T.call("players.facts", { player_id: id }),
        T.watch.load(true),
      ]);
      if (req !== state.detailReq) return;
      state.detail = { ...result.data, ...extra.data };
      byId("tenkeyPlayerDetail").innerHTML = detailMarkup(state.detail);
      byId("tenkeyBanForm")?.addEventListener("submit", submitBan);
      if (byId("tenkeyPassForm")?.querySelector("button")) byId("tenkeyPassForm").addEventListener("submit", submitBan);
      byId("tenkeyRenameForm")?.addEventListener("submit", submitRename);
      byId("tenkeyAdFreeForm")?.addEventListener("submit", submitAdFree);
      byId("tenkeyDummyDetailForm")?.addEventListener("submit", submitDummyDetail);
      byId("tenkeyDummyDetailDelete")?.addEventListener("click", deleteDummyDetail);
      if (byId("tenkeyPlayerUnlocks")) T.unlocks.bind({ player: state.detail.player, data: () => state.detail, reload: reloadKeepScroll });
      if (!state.detail.is_dummy && !state.detail.player?.is_dummy) {
        await Promise.all([loadPlayerTitles(state.detail.player), T.signals?.load(state.detail.player)]);
      }
      if (req !== state.detailReq) return;
      T.setMessage("tenkeyPlayerMessage", "");
    } catch (error) {
      if (req !== state.detailReq) return;
      byId("tenkeyPlayerDetail").innerHTML = "";
      T.report("tenkeyPlayerMessage", error);
    }
  }

  // The unlock panel / god switch redraw the whole detail after a write; the page stays where the admin was.
  async function reloadKeepScroll() {
    const y = window.scrollY;
    await loadDetail(state.detail.player.id);
    window.scrollTo(0, y);
  }

  T.mountPlayers = mountPlayers;
  T.mountPlayer = (id) => loadDetail(id);
})(window);
