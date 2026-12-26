// 10key Survival: 감시 (owner 2026-11-15). Three kinds of account are tagged everywhere the console shows a player and listed together
// on the 감시 page, because a bad pattern after launch has to be seen and stopped fast:
//   [검수]  review mode (the iOS reviewer's account; granted by the owner's code in the app)
//   [무적]  invincible mode (the developer's own test switch)
//   [TOP10] this season's top 10 of the normal board or of the hard board
// Server: tenkey-admin "watch.list" (admin_watch_v1) answers every tagged account with its tags, today's runs, bests and the last 10
// stored runs; "review.set" switches the review mode off / revokes it (audited); "review.code_state" says whether the app can take the
// code at all (the code hash is set or not; the hash itself never reaches the console and the site never changes it).
(function attachConsoleTenkeyWatch(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, duration, platformName } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const CACHE_MS = 60000;
  const cache = { at: 0, ok: false, rows: new Map(), season: "", total: 0 };
  const state = { bound: false, filter: "all", revFilter: "all", reviewsData: null, loading: false, open: new Set() };
  const STORE_REPLY = {
    apple: "https://appstoreconnect.apple.com/apps/6755013199/distribution/activity/ios/ratingsResponses",
    google: "https://play.google.com/console/u/0/developers/6859298164484039460/app/4972531390302559667/user-feedback/reviews",
  };
  const stars = (n) => "★".repeat(Math.max(0, Math.min(5, Math.round(Number(n || 0))))) + "☆".repeat(Math.max(0, 5 - Math.round(Number(n || 0))));

  // ── tags: one pure function, used by the players list, the player page and the watch page ──
  const GOD_TITLE = "무적 모드: 이 계정의 판은 기록·보상이 반영되지 않음";
  function overrideState(info, step) {
    if (!info || typeof info !== "object") return "";
    if (info[step] === "on" || info[step] === "off") return info[step];
    for (const bag of [info.unlocks, info.unlock_overrides, info.overrides]) {
      const val = bag && typeof bag === "object" ? bag[step] : "";
      if (val === "on" || val === "off") return val;
    }
    return "";
  }
  function tagList(info) {
    const i = info || {};
    const tags = [];
    if (i.is_dummy) {
      const faceLabel = T.fmt?.faceName ? T.fmt.faceName(i.dummy_face) : (i.dummy_face || "스킨 미지정");
      tags.push({ key: "dummy", label: "[더미]", tone: "dummy", title: `운영자 더미 (${faceLabel}) · 통계·시즌 칭호 제외` });
    }
    if (i.review_mode) tags.push({ key: "review", label: "[검수]", tone: "review", title: "검수 모드 켜짐: iOS 심사관용 계정. 모든 단계·상품이 열려 있고, 판은 랭킹·통계에 반영되지 않음" });
    else if (i.review_granted) tags.push({ key: "review_off", label: "[검수 꺼짐]", tone: "quiet", title: "검수 코드를 입력해 권한을 받은 계정. 지금은 꺼져 있음 (앱에서 다시 켤 수 있음)" });
    if (i.god_mode) tags.push({ key: "god", label: "[무적]", tone: "risk", title: GOD_TITLE });
    if (i.rank_normal) tags.push({ key: "top_normal", label: "[TOP10 일반]", tone: "watch", title: `이번 시즌 일반 랭킹 ${i.rank_normal}위` });
    if (i.rank_hard) tags.push({ key: "top_hard", label: "[TOP10 하드]", tone: "watch", title: `이번 시즌 하드 랭킹 ${i.rank_hard}위` });
    const demoFull = overrideState(i, "demo_full");
    if (demoFull) tags.push({ key: "demo_full", label: demoFull === "on" ? "[웹 풀버전]" : "[웹 데모 잠금]", tone: demoFull === "on" ? "good" : "quiet", title: `demo_full 해금 예외: ${demoFull === "on" ? "웹 데모 제한 해제" : "강제 잠금"}` });
    const race = overrideState(i, "race");
    if (race) tags.push({ key: "race", label: race === "on" ? "[레이싱 켜짐]" : "[레이싱 꺼짐]", tone: race === "on" ? "watch" : "quiet", title: `race 해금 예외: ${race === "on" ? "강제 켜짐" : "강제 꺼짐"}` });
    const bugSwat = overrideState(i, "bug_swat");
    if (bugSwat) tags.push({ key: "bug_swat", label: bugSwat === "on" ? "[고양이 앞발 켜짐]" : "[고양이 앞발 꺼짐]", tone: bugSwat === "on" ? "good" : "quiet", title: `bug_swat 해금 예외: ${bugSwat === "on" ? "강제 켜짐" : "강제 꺼짐"}` });
    return tags;
  }
  const badgeMarkup = (tag) => ` <span class="tk-badge ${tag.key === "dummy" ? "tk-dummy-chip" : "tk-watch-tag"}" data-tone="${tag.tone}" data-tag="${tag.key}" title="${esc(tag.title)}">${esc(tag.label)}</span>`;
  const tagsMarkup = (info) => tagList(info).map(badgeMarkup).join("");

  // ── the watch list (cached one minute; a failing server just means no extra tags, the god tag still comes from the list) ──
  async function load(force = false) {
    if (!force && cache.ok && Date.now() - cache.at < CACHE_MS) return cache.ok;
    try {
      const data = (await T.call("watch.list", { limit: 200 })).data || {};
      cache.rows = new Map((data.rows || []).map((row) => [row.id, row]));
      cache.season = data.season_board || "";
      cache.total = Number(data.total || cache.rows.size);
      cache.ok = true;
      cache.at = Date.now();
    } catch (error) {
      cache.ok = false;
      cache.error = error;
    }
    return cache.ok;
  }
  // The row's own fields (the players list carries god_mode) with the watch fields on top.
  const infoFor = (id, row) => ({ ...(row || {}), ...(cache.rows.get(id) || {}) });
  const tagsFor = (id, row) => tagsMarkup(infoFor(id, row));

  // ── 감시 page ──
  const hasOverride = (r) => Boolean(overrideState(r, "demo_full") || overrideState(r, "race") || overrideState(r, "bug_swat"));
  const FILTERS = [
    ["all", "전체", () => true],
    ["review", "검수", (r) => r.review_mode || r.review_granted],
    ["god", "무적", (r) => r.god_mode],
    ["top", "TOP10", (r) => r.rank_normal || r.rank_hard],
    ["override", "해금 예외", hasOverride],
  ];
  const filterOf = (key) => FILTERS.find((f) => f[0] === key) || FILTERS[0];
  const modeName = (mode) => (mode === "hard" ? "하드" : "일반");
  const best = (b) => (b && b.score != null ? `${num(b.score)} · Lv ${esc(b.level)}` : "—");
  const rankText = (r) => `일반 ${r.rank_normal ? `${r.rank_normal}위` : "—"} · 하드 ${r.rank_hard ? `${r.rank_hard}위` : "—"}`;
  function overrideCell(r) {
    const items = [];
    const demoFull = overrideState(r, "demo_full");
    const race = overrideState(r, "race");
    const bugSwat = overrideState(r, "bug_swat");
    if (demoFull) items.push(`<span class="tk-badge" data-tone="${demoFull === "on" ? "good" : "quiet"}">demo_full ${demoFull === "on" ? "켜짐" : "꺼짐"}</span>`);
    if (race) items.push(`<span class="tk-badge" data-tone="${race === "on" ? "watch" : "quiet"}">race ${race === "on" ? "켜짐" : "꺼짐"}</span>`);
    if (bugSwat) items.push(`<span class="tk-badge" data-tone="${bugSwat === "on" ? "good" : "quiet"}">bug_swat ${bugSwat === "on" ? "켜짐" : "꺼짐"}</span>`);
    return items.length ? items.join(" ") : "—";
  }

  function runsMarkup(r) {
    const runs = r.runs || [];
    if (!runs.length) return '<p class="empty-panel">서버에 남은 판이 없습니다. 새 최고 기록을 세운 판만 남으므로, 검수·무적 계정의 판은 비어 있을 수 있습니다.</p>';
    // 시작 레벨: only when a run carries one (admin_watch_v1 reads tenkey.runs, which stores no start today, so every cell said "—"; cqa1117)
    const st = runs.some((x) => x.start_level != null);
    return `<div class="table-scroll"><table><thead><tr><th>시각</th><th>모드</th><th class="tk-num">점수</th><th class="tk-num">레벨</th>${st ? '<th class="tk-num">시작 레벨</th>' : ""}<th>시간</th><th>플랫폼 · 빌드</th><th>판정</th></tr></thead><tbody>${runs.map((x) => `<tr${x.flag ? ' class="is-dim"' : ""}>
      <td data-label="시각">${esc(time(x.created_at))}</td><td data-label="모드">${esc(modeName(x.mode))}</td><td data-label="점수" class="tk-num">${esc(num(x.score))}</td><td data-label="레벨" class="tk-num">${esc(x.level)}</td>
      ${st ? `<td data-label="시작 레벨" class="tk-num">${esc(x.start_level == null ? "—" : x.start_level)}</td>` : ""}<td data-label="시간">${esc(duration(x.time_ms))}</td><td data-label="플랫폼 · 빌드">${esc(platformName(x.platform))} · ${esc(x.build || "—")}</td>
      <td data-label="판정"><span class="tk-badge" data-tone="${x.flag ? "risk" : "good"}">${x.flag ? esc(x.flag) : "정상"}</span></td></tr>`).join("")}</tbody></table></div>`;
  }

  function rowMarkup(r) {
    const open = state.open.has(r.id);
    const actions = [
      `<a class="player-open-link" href="#/tenkey-players/${esc(r.id)}">상세</a>`,
      `<button type="button" class="tk-mini" data-watch-runs="${esc(r.id)}" aria-expanded="${open}">판 기록</button>`,
      `<button type="button" class="tk-mini ${r.banned ? "" : "is-danger"}" data-watch-ban="${esc(r.id)}">${r.banned ? "정지 풀기" : "랭킹 정지"}</button>`,
      r.review_mode || r.review_granted ? `<button type="button" class="tk-mini is-danger" data-watch-review="${esc(r.id)}">검수 ${r.review_mode ? "끄기" : "권한 회수"}</button>` : "",
      r.god_mode ? `<button type="button" class="tk-mini is-danger" data-watch-god="${esc(r.id)}">무적 끄기</button>` : "",
    ].join("");
    return `<tr${r.banned ? ' class="is-dim"' : ""} data-watch-row="${esc(r.id)}">
      <td data-label="플레이어"><a class="player-identity-link" href="#/tenkey-players/${esc(r.id)}"><span class="player-identity-name">${esc(r.nickname || r.name || "(이름 없음)")}</span></a>${tagsMarkup(r)}${r.banned ? ' <span class="tk-badge" data-tone="risk">정지</span>' : ""}<span class="tk-sub">${esc(String(r.id).slice(0, 8))} · ${esc(platformName(r.platform))}</span></td>
      <td data-label="마지막 접속">${esc(time(r.last_seen_at))}</td>
      <td data-label="오늘 시작한 판" class="tk-num">${esc(num(r.runs_today))}</td>
      <td data-label="최고 점수 (일반)" class="tk-num">${best(r.best_normal)}</td>
      <td data-label="최고 점수 (하드)" class="tk-num">${best(r.best_hard)}</td>
      <td data-label="이번 시즌 순위">${esc(rankText(r))}</td>
      <td data-label="해금 예외">${overrideCell(r)}</td>
      <td data-label="처리" class="tk-watch-actions">${actions}</td></tr>${open ? `<tr class="tk-watch-runs" data-watch-detail="${esc(r.id)}"><td colspan="8"><strong>최근 판 (최대 10)</strong>${runsMarkup(r)}</td></tr>` : ""}`;
  }

  function render() {
    const [, , test] = filterOf(state.filter);
    const all = [...cache.rows.values()];
    const rows = all.filter(test);
    const count = (key) => all.filter(filterOf(key)[2]).length;
    document.querySelectorAll("[data-watch-filter]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.watchFilter === state.filter));
      button.querySelector("b").textContent = num(count(button.dataset.watchFilter));
    });
    byId("tenkeyWatchTotal").textContent = `${num(rows.length)}명`;
    byId("tenkeyWatchTable").innerHTML = rows.length ? rows.map(rowMarkup).join("") : '<tr><td colspan="8" class="empty-panel">조건에 맞는 감시 대상이 없습니다.</td></tr>';
  }

  async function reload(force = true) {
    if (state.loading) return;
    state.loading = true;
    T.setMessage("tenkeyWatchMessage", "감시 대상을 불러오는 중입니다...");
    const ok = await load(force);
    state.loading = false;
    if (!ok) {
      cache.rows = new Map();
      render();
      T.report("tenkeyWatchMessage", cache.error || new Error("console_request_failed"));
      return;
    }
    render();
    const at = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    T.setMessage("tenkeyWatchMessage", `${at} 기준 · 이번 시즌 보드 ${T.fmt.boardName(cache.season)}${cache.total > cache.rows.size ? ` · 마지막 접속이 최근인 ${cache.rows.size}명만 보임 (전체 ${num(cache.total)}명)` : ""}. 검수·무적 계정의 판은 랭킹과 통계에 들어가지 않습니다.`);
  }

  async function quick(button, title, body, action, params, done) {
    const reason = await T.askReason(title, body);
    if (!reason) return;
    button.disabled = true;
    try {
      await T.call(action, { ...params, reason }, button);
      await reload(true);
      T.setMessage("tenkeyWatchMessage", done);
    } catch (error) {
      T.report("tenkeyWatchMessage", error);
      button.disabled = false;
    }
  }

  function renderReviews() {
    const sumHost = byId("tenkeyWatchReviewsSummary");
    const listHost = byId("tenkeyWatchReviewsList");
    const totalEl = byId("tenkeyWatchReviewsTotal");
    if (!sumHost || !listHost) return;
    const R = state.reviewsData || {};
    const all = Array.isArray(R.reviews) ? R.reviews : [];
    const unreplied = all.filter((r) => !String(r.reply || "").trim());
    const low = all.filter((r) => r.rating != null && Number(r.rating) >= 1 && Number(r.rating) <= 2);
    const filtered = state.revFilter === "unreplied" ? unreplied : state.revFilter === "low" ? low : all;
    document.querySelectorAll("[data-rev-filter]").forEach((btn) => {
      const k = btn.dataset.revFilter;
      btn.setAttribute("aria-pressed", String(k === state.revFilter));
      const cnt = k === "unreplied" ? unreplied.length : k === "low" ? low.length : all.length;
      const b = btn.querySelector("b");
      if (b) b.textContent = num(cnt);
    });
    if (totalEl) totalEl.textContent = `${num(filtered.length)}건`;
    const appleRatings = (R.ratings || []).filter((r) => r.store === "apple" && Number(r.count || 0) > 0);
    const appleN = appleRatings.reduce((t, r) => t + Number(r.count || 0), 0);
    const appleAvg = appleN > 0 ? (appleRatings.reduce((t, r) => t + Number(r.average || 0) * Number(r.count || 0), 0) / appleN).toFixed(2) : "—";
    const googleRevs = all.filter((r) => r.store === "google");
    const googleAvg = googleRevs.length ? (googleRevs.reduce((t, r) => t + Number(r.rating || 0), 0) / googleRevs.length).toFixed(2) : "—";
    sumHost.innerHTML = [
      `<article class="tk-rev-stat"><span>App Store 평점</span><strong>${appleAvg === "—" ? "—" : `★ ${esc(appleAvg)}`}</strong><small>${appleN ? `${esc(num(appleN))}개 평가 (${esc(num(appleRatings.length))}개국)` : "집계 대기"}</small></article>`,
      `<article class="tk-rev-stat"><span>Google Play 글 리뷰</span><strong>${googleAvg === "—" ? "—" : `★ ${esc(googleAvg)}`}</strong><small>글 리뷰 ${esc(num(googleRevs.length))}건</small></article>`,
      `<article class="tk-rev-stat"><span>미답변 리뷰</span><strong>${esc(num(unreplied.length))}건</strong><small>전체 ${esc(num(all.length))}건 중</small></article>`,
      `<article class="tk-rev-stat"><span>1~2점 주의 리뷰</span><strong style="${low.length ? "color:var(--hd-red)" : ""}">${esc(num(low.length))}건</strong><small>${low.filter((r) => !String(r.reply || "").trim()).length ? `미답변 ${esc(num(low.filter((r) => !String(r.reply || "").trim()).length))}건` : "미답변 없음"}</small></article>`,
    ].join("");
    listHost.innerHTML = filtered.length ? filtered.map((r) => {
      const storeLabel = r.store === "apple" ? "App Store" : "Google Play";
      const url = r.store === "apple" ? STORE_REPLY.apple : STORE_REPLY.google;
      const meta = [storeLabel, r.territory || r.lang || "", r.app_version ? `v${r.app_version}` : "", r.created_at ? new Date(r.created_at).toLocaleDateString("ko-KR") : ""].filter(Boolean).join(" · ");
      const hasReply = Boolean(String(r.reply || "").trim());
      return `<li class="tk-rev-item">
        <div class="tk-rev-item-head">
          <span class="tk-rev-stars" data-low="${Number(r.rating || 0) <= 2}" aria-label="별 ${esc(r.rating)}개">${esc(stars(r.rating))}</span>
          <span>${esc(meta)}</span>
          <span class="tk-badge" data-tone="${hasReply ? "good" : "watch"}">${hasReply ? "답글 완료" : "미답변"}</span>
          <a class="player-open-link" style="margin-left:auto;min-height:26px;padding:2px 10px;font-size:12px" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${hasReply ? "스토어 보기 ↗" : "답글 달기 ↗"}</a>
        </div>
        ${r.title ? `<strong>${esc(r.title)}</strong>` : ""}
        <p class="tk-rev-body">${esc(r.body || "(내용 없음)")}</p>
        ${hasReply ? `<p class="tk-rev-reply">개발자 답글: ${esc(r.reply)}</p>` : ""}
      </li>`;
    }).join("") : '<li class="empty-panel">조건에 맞는 스토어 리뷰가 없습니다.</li>';
  }

  async function loadReviews() {
    if (!byId("tenkeyStoreReviewsPanel")) return;
    T.setMessage("tenkeyWatchReviewsMessage", "스토어 리뷰를 불러오는 중입니다...");
    try {
      state.reviewsData = await T.stats("reviews.get", { limit: 100 });
      renderReviews();
      T.setMessage("tenkeyWatchReviewsMessage", `App Store · Google Play 최근 리뷰 ${num((state.reviewsData?.reviews || []).length)}건을 표시합니다.`);
    } catch (error) {
      T.report("tenkeyWatchReviewsMessage", error);
    }
  }

  function onClick(event) {
    const revFilter = event.target.closest("[data-rev-filter]");
    if (revFilter) { state.revFilter = revFilter.dataset.revFilter; renderReviews(); return; }
    const filter = event.target.closest("[data-watch-filter]");
    if (filter) { state.filter = filter.dataset.watchFilter; render(); return; }
    const runs = event.target.closest("[data-watch-runs]");
    if (runs) { const id = runs.dataset.watchRuns; if (state.open.has(id)) state.open.delete(id); else state.open.add(id); render(); return; }
    const pick = (attr) => { const b = event.target.closest(`[data-watch-${attr}]`); return b ? [b, cache.rows.get(b.dataset[`watch${attr[0].toUpperCase()}${attr.slice(1)}`])] : [null, null]; };
    const [banBtn, banRow] = pick("ban");
    if (banBtn && banRow) {
      const banned = !banRow.banned;
      quick(banBtn, banned ? "랭킹에서 정지" : "정지 풀기", `${banRow.nickname || banRow.name}\n${banned ? "모든 랭킹 보드에서 숨깁니다 (기록은 보관)." : "랭킹에 다시 보입니다."}\n사유를 감사 기록에 남깁니다.`,
        "players.ban", { player_id: banRow.id, banned }, banned ? "정지했습니다." : "정지를 풀었습니다.");
      return;
    }
    const [revBtn, revRow] = pick("review");
    if (revBtn && revRow) {
      quick(revBtn, revRow.review_mode ? "검수 모드 끄기" : "검수 권한 회수", `${revRow.nickname || revRow.name}\n검수 모드와 권한이 함께 회수됩니다. 다시 쓰려면 앱에서 코드를 새로 입력해야 합니다.\n사유를 감사 기록에 남깁니다.`,
        "review.set", { player_id: revRow.id, on: false }, "검수 모드를 껐습니다.");
      return;
    }
    const [godBtn, godRow] = pick("god");
    if (godBtn && godRow) {
      quick(godBtn, "무적 모드 끄기", `${godRow.nickname || godRow.name}\n다음 판부터 일반 판으로 돌아옵니다.\n사유를 감사 기록에 남깁니다.`,
        "god.set", { player_id: godRow.id, on: false }, "무적 모드를 껐습니다.");
    }
  }

  function mountWatch() {
    if (!state.bound) {
      state.bound = true;
      byId("tenkeyWatchView").addEventListener("click", onClick);
      byId("tenkeyWatchRefresh").addEventListener("click", () => reload(true));
      byId("tenkeyWatchReviewsRefresh")?.addEventListener("click", loadReviews);
    }
    reload(true);
    loadReviews();
  }

  // ── review switch of the player page (next to the 무적 switch; only OFF / revoke, the owner's code is what turns it on) ──
  function reviewPanelMarkup(player) {
    const known = cache.ok;
    const w = infoFor(player.id);
    const on = !!w.review_mode;
    const granted = !!w.review_granted;
    const can = known && (on || granted);
    const state2 = !known ? "확인 못 함" : on ? "켜짐" : granted ? "꺼짐 · 권한 있음" : "꺼짐 · 권한 없음";
    return `<form id="tenkeyReviewForm" class="admin-form impact-form impact-form-critical tk-god-form tk-review-form" data-review="${on}" data-granted="${granted}">
        <p class="eyebrow">REVIEW · 검수 모드</p>
        <label class="tk-switch"><input type="checkbox" role="switch" name="on" ${on ? "checked" : ""} ${can && on ? "" : "disabled"}><span class="tk-switch-track" aria-hidden="true"></span><strong>검수 모드 <span id="tenkeyReviewState">${state2}</span></strong></label>
        <p class="impact-note">iOS 심사관용입니다 (무적 모드와는 별개). 켜져 있는 동안 모든 해금 단계와 상점 상품이 열려 있고, 이 계정의 판은 랭킹 · 통계에 반영되지 않습니다. 사이트에서는 끄기와 권한 회수만 할 수 있고, 켜는 것은 앱에서 코드를 넣는 것으로만 됩니다. 끄면 권한도 함께 회수되어 다시 쓰려면 코드를 새로 입력해야 합니다.${known ? "" : " (검수 정보를 서버에서 받지 못해 지금은 바꿀 수 없습니다.)"}</p>
        <label>사유 (감사 기록용)<input name="reason" maxlength="300" required placeholder="예: 심사 끝남" ${can ? "" : "disabled"}></label>
        <p id="tenkeyReviewMessage" class="dashboard-message" role="status" aria-live="polite"></p>
        <div class="tk-actions"><button class="danger-button" type="submit" id="tenkeyReviewApply" disabled>${on ? "검수 모드 끄기" : "검수 권한 회수"}</button></div>
      </form>`;
  }

  function bindReview(ctx) {
    const form = byId("tenkeyReviewForm");
    if (!form) return;
    const { player } = ctx;
    const on = form.dataset.review === "true";
    const sync = () => {
      const checked = form.elements.on.checked;
      byId("tenkeyReviewState").textContent = checked ? "켜짐" : on ? "끄는 중" : byId("tenkeyReviewState").textContent;
      byId("tenkeyReviewApply").disabled = on ? checked : form.dataset.granted !== "true";
    };
    sync();
    form.elements.on.addEventListener("change", sync);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const reason = form.elements.reason.value.trim();
      const verb = on ? "검수 모드 끄기" : "검수 권한 회수";
      if (!await root.ConsoleApp.confirmChange(verb, `${player.name || player.id}\n검수 모드와 권한이 함께 회수됩니다. 다시 쓰려면 앱에서 코드를 새로 입력해야 합니다.\n사유: ${reason}`)) return;
      T.setMessage("tenkeyReviewMessage", "처리하는 중입니다...");
      try {
        await T.call("review.set", { player_id: player.id, on: false, reason }, form);
        await load(true);
        await ctx.reload();
        T.setMessage("tenkeyPlayerMessage", on ? "검수 모드를 껐습니다." : "검수 권한을 회수했습니다.");
      } catch (error) {
        T.report("tenkeyReviewMessage", error);
      }
    });
  }

  // ── "검수 코드 받기" line of the 강제 업데이트 / 설정 page: state only ──
  async function mountCode() {
    const el = byId("tenkeyReviewCodeState");
    if (!el) return;
    el.textContent = "확인 중...";
    el.dataset.tone = "quiet";
    try {
      const on = !!(await T.call("review.code_state", {})).data?.on;
      el.textContent = on ? "켜짐 · 앱에서 코드를 넣을 수 있음" : "꺼짐 · 어떤 코드도 거절함";
      el.dataset.tone = on ? "watch" : "quiet";
    } catch (error) {
      el.textContent = "확인하지 못함";
      el.dataset.tone = "risk";
    }
  }

  T.watch = { tagList, tagsMarkup, tagsFor, infoFor, load, reviewPanelMarkup, bindReview, cache };
  T.mountWatch = mountWatch;
  T.mountReviewCode = mountCode;
})(window);
