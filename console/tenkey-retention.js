// 10KEY retention: cohort return rates, first-time milestones and fixed churn diagnostics.
(function attachConsoleTenkeyRetention(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, platformName } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const state = { bound: false, data: null, insights: null, pulse: null, cpi: null, churnDays: 3, req: 0 };
  const FB_STEPS = {
    first_open: "첫 실행", sign_up: "닉네임 생성", tutorial_complete: "첫 판 완료", second_run_start: "두 번째 판",
    level_5_reached: "Lv 5 도달", first_upgrade_done: "첫 강화", first_gacha_open: "첫 모듈 뽑기",
    first_revive_ad: "첫 부활 광고", first_racing_run: "첫 레이싱", first_robot_transform: "첫 로봇 변신",
    d0_qualified_player: "D0 핵심 유저", ad_reward_complete: "보상형 광고 완료", purchase: "인앱 결제",
  };
  const MILESTONES = {
    game_opened: "게임 열기", name_set: "이름 설정", first_run_started: "첫 판 시작", first_run_ended: "첫 판 종료",
    run_2: "두 번째 판 시작", first_shop_visit: "첫 상점 방문", first_purchase: "첫 구매", first_module: "첫 모듈 보유",
    level_30: "Lv 30 도달", tab_tenkey: "10KEY 탭 열기", tab_shop: "상점 탭 열기", tab_modules: "모듈 탭 열기",
    tab_upgrade: "강화 탭 열기", tab_ranking: "랭킹 탭 열기",
    level_3: "Lv 3 도달", level_5: "Lv 5 도달", level_8: "Lv 8 도달 (웹 체험판 끝)", first_robot: "첫 로봇 변신", ranking_entry: "랭킹 등록",
  };
  T.milestoneName = (id) => MILESTONES[id] || id;
  const SCREEN = { title: "타이틀", home: "홈", shop: "상점", modules: "모듈", upgrade: "강화", ranking: "랭킹", run: "게임 중", result: "결과", settings: "설정" };

  function summary(data) {
    const rows = data.cohorts || [];
    const total = rows.reduce((n, row) => n + Number(row.players || 0), 0);
    const mature = (day) => rows.filter((row) => row[`d${day}_rate`] !== null && row[`d${day}_rate`] !== undefined);
    const rate = (day) => {
      const ready = mature(day);
      const people = ready.reduce((n, row) => n + Number(row.players || 0), 0);
      const returned = ready.reduce((n, row) => n + Number(row[`d${day}`] || 0), 0);
      return people ? `${Math.round(returned / people * 1000) / 10}% · ${num(people)}명 성숙` : "표본 대기";
    };
    const cards = [
      ["첫 활동 계정", `${num(total)}명`, `${rows.length}개 코호트 조합`],
      ["D1 재방문", rate(1), "1일차 코호트 계정 중 다음 날 방문"],
      ["D3 재방문", rate(3), "3일차까지 지난 코호트만"],
      ["D7 재방문", rate(7), "7일차까지 지난 코호트만"],
    ];
    byId("tenkeyRetentionSummary").innerHTML = cards.map(([label, value, note]) =>
      `<article class="tk-retention-card"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></article>`).join("");
  }

  function matureDaysOf(rows) {
    const all = [1, 3, 7, 14, 30];
    const active = all.filter((day) => rows.some((row) => row[`d${day}_rate`] != null));
    const shown = active.length ? active : [1, 3, 7];
    const hidden = all.filter((day) => !shown.includes(day));
    return { shown, hidden };
  }

  function cohorts(data) {
    const rows = data.cohorts || [];
    const { shown, hidden } = matureDaysOf(rows);
    const body = rows.map((row) => `<tr>
      <td data-label="첫 활동일">${esc(row.first_day)}</td><td data-label="빌드" class="tk-num">${esc(row.build == null ? "미기록" : num(row.build))}</td><td data-label="플랫폼">${esc(platformName(row.platform))}</td>
      <td data-label="스토어 국가">${esc(row.store_country || "미기록")}</td><td data-label="계정" class="tk-num">${esc(num(row.players))}</td>
      ${shown.map((day) => `<td data-label="D${day}" class="tk-num"><strong>${esc(row[`d${day}_rate`] == null ? "—" : `${(Number(row[`d${day}_rate`]) * 100).toFixed(1)}%`)}</strong><small>${esc(row[`d${day}_rate`] == null ? "아직" : `${num(row[`d${day}`])}명`)}</small></td>`).join("")}
    </tr>`).join("");
    const hiddenNote = hidden.length ? `<p class="tk-sub">아직 기간이 차지 않은 열(${esc(hidden.map((d) => `D${d}`).join(" · "))})은 자동으로 숨겼습니다.</p>` : "";
    byId("tenkeyRetentionCohorts").innerHTML = rows.length
      ? `${hiddenNote}<div class="table-scroll"><table><thead><tr><th>첫 활동일</th><th class="tk-num">빌드</th><th>플랫폼</th><th>스토어 국가</th><th class="tk-num">계정</th>${shown.map((day) => `<th class="tk-num">D${day}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`
      : '<p class="empty-panel">이 기간에 처음 접속한 계정이 없습니다.</p>';
  }

  // Where the numbers come from: the server's own records now; the app's first actions join once its collection is on.
  function sourceNote(data) {
    if (data.source !== "server") return "";
    const app = data.client_on ? "앱이 직접 보내는 첫 행동도 함께 셉니다." : "앱이 직접 보내는 첫 행동(첫 판 시작, 상점·탭 열기)은 개인정보 안내 공개 뒤 수집을 켜면 채워집니다.";
    return `<p class="tk-sub">서버가 이미 가진 기록(로그인, 판, 점수, 구매)으로 계산한 값입니다. ${esc(app)}</p>`;
  }

  function fbFunnelHtml() {
    const fb = state.pulse?.firebase_ga4;
    const list = Array.isArray(fb?.funnel_30d) ? fb.funnel_30d : [];
    if (!list.length) return "";
    const top = Math.max(1, ...list.map((r) => Number(r.users || 0)));
    return `<div class="tk-min-head" style="margin-top:16px"><div><h3>Firebase Analytics 모바일 핵심 퍼널 (최근 30일 · 무제한 이관)</h3><small>모바일 1.0.6+ 퍼널 이벤트는 Supabase 용량 절감을 위해 무제한 Firebase Analytics에서 집계됩니다</small></div></div>`
      + list.map((r) => {
        const users = Number(r.users || 0);
        const pct = Math.max(0, Math.min(100, (users / top) * 100));
        return `<article class="tk-funnel-row"><div class="tk-funnel-copy"><strong>${esc(FB_STEPS[r.step] || r.step)}</strong><span>${esc(num(users))}명 · ${esc(num(r.events))}회</span></div><div class="tk-funnel-track"><i style="width:${pct.toFixed(1)}%"></i></div><small>${esc(pct.toFixed(1))}%</small></article>`;
      }).join("");
  }

  function funnel(data) {
    const rows = data.funnel || [];
    byId("tenkeyRetentionFunnel").innerHTML = sourceNote(data) + (rows.length ? rows.map((row) => {
      const name = MILESTONES[row.milestone] || row.milestone;
      if (row.pending || row.players == null) {
        return `<article class="tk-funnel-row is-pending"><div class="tk-funnel-copy"><strong>${esc(name)}</strong><span>앱이 보내야 알 수 있음</span></div><div class="tk-funnel-track"><i style="width:0%"></i></div><small>수집이 켜지면 채워집니다</small></article>`;
      }
      const rate = row.rate == null ? 0 : Math.max(0, Math.min(100, Number(row.rate) * 100));
      const drop = row.drop_from_previous == null ? "" : `앞 단계에서 못 넘어온 ${num(row.drop_from_previous)}명`;
      return `<article class="tk-funnel-row"><div class="tk-funnel-copy"><strong>${esc(name)}</strong><span>${esc(num(row.players))}명 · ${esc(row.rate == null ? "—" : `${(Number(row.rate) * 100).toFixed(1)}%`)}</span></div><div class="tk-funnel-track"><i style="width:${rate.toFixed(1)}%"></i></div><small>${esc(drop)}</small></article>`;
    }).join("") : '<p class="empty-panel">이 기간에 처음 접속한 계정이 없어 첫 행동을 셀 수 없습니다.</p>') + fbFunnelHtml();
  }

  function churn(data) {
    const rows = state.churnDays === 7 ? (data.churn_7 || []) : (data.churn_3 || []);
    const total = Number(state.churnDays === 7 ? data.churn_7_total : data.churn_3_total);
    const body = rows.map((row) => `<tr>
      <td data-label="플레이어"><a class="player-open-link" href="#/tenkey-players/${esc(row.player_id)}">상세</a></td>
      <td data-label="마지막 활동">${esc(time(row.last_seen_at))}</td><td data-label="연속 활동" class="tk-num">${esc(num(row.current_streak))}일</td>
      <td data-label="마지막 화면">${esc(SCREEN[row.last_screen] || row.last_screen || "—")}</td>
      <td data-label="마지막 판">${esc(row.last_run_level ? `Lv ${row.last_run_level}` : "판 기록 없음")} · ${esc(row.last_run_cause || "—")}</td>
      <td data-label="판 / 활동일 · 마지막 7일" class="tk-num">${esc(num(row.runs_7d))} / ${esc(num(row.sessions_7d))}</td>
      <td data-label="이슈발생 / 멈춤 · 30일" class="tk-num">${esc(num(row.crashes_30d))} / ${esc(num(row.hitches_30d))}</td>
      <td data-label="첫날 플레이" class="tk-num">${esc(row.first_day_minutes == null ? "—" : `${Number(row.first_day_minutes).toFixed(1)}분`)}</td>
    </tr>`).join("");
    const count = Number.isFinite(total) && total > rows.length ? `최근에 떠난 순서로 ${num(rows.length)}명만 보입니다 (전체 ${num(total)}명).` : `전체 ${num(rows.length)}명.`;
    const lacking = data.source === "server" && !data.client_on ? " 마지막 화면 · 이슈발생 · 멈춤 · 첫날 플레이는 앱 수집이 켜진 뒤부터 채워지고 그전에는 — 로 나옵니다." : "";
    byId("tenkeyRetentionChurn").innerHTML = rows.length
      ? `<p class="tk-sub">마지막 접속이 ${state.churnDays}일 넘은 계정. ${esc(count)}${esc(lacking)} 연속 활동 = 떠나기 전 이어서 접속한 날 수, 판 / 활동일 = 마지막 접속 직전 7일.</p><div class="table-scroll"><table><thead><tr><th>플레이어</th><th>마지막 활동</th><th class="tk-num">연속 활동</th><th>마지막 화면</th><th>마지막 판</th><th class="tk-num">판 / 활동일 · 마지막 7일</th><th class="tk-num">이슈발생 / 멈춤 · 30일</th><th class="tk-num">첫날 플레이</th></tr></thead><tbody>${body}</tbody></table></div>`
      : `<p class="empty-panel">마지막 접속이 ${state.churnDays}일 넘은 계정이 없습니다.</p>`;
    document.querySelectorAll("[data-retention-churn-days]").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.retentionChurnDays) === state.churnDays));
    });
  }

  // Returning players by ACCOUNT on every platform, web included (owner 11-04): the server's active days, ready now.
  const ORDER = ["web", "android", "ios", "steam", "windows", "linux", "macos", "unknown"];
  const orderOf = (p) => { const idx = ORDER.indexOf(p); return idx < 0 ? 99 : idx; };
  const PLAT_LABEL = { macos: "Mac (개발 테스트)", unknown: "모름" };
  function accounts(data) {
    const rows = data.rows || [];
    const plats = [...new Set(rows.map((row) => row.platform))].sort((a, b) => orderOf(a) - orderOf(b) || String(a).localeCompare(String(b)));
    const rate = (list, day) => {
      const ready = list.filter((row) => row[`d${day}_rate`] != null);
      const people = ready.reduce((n, row) => n + Number(row.players || 0), 0);
      const back = ready.reduce((n, row) => n + Number(row[`d${day}`] || 0), 0);
      return people ? `${(back / people * 100).toFixed(1)}%` : "—";
    };
    byId("tenkeyAccountReturnsSummary").innerHTML = plats.map((plat) => {
      const list = rows.filter((row) => row.platform === plat);
      const people = list.reduce((n, row) => n + Number(row.players || 0), 0);
      const back = list.reduce((n, row) => n + Number(row.returned || 0), 0);
      return `<article class="tk-retention-card"><span>${esc(PLAT_LABEL[plat] || platformName(plat))}</span><strong>D1 ${esc(rate(list, 1))} · D7 ${esc(rate(list, 7))}</strong><small>새 계정 ${esc(num(people))}명 · 한 번이라도 다시 온 계정 ${esc(num(back))}명</small></article>`;
    }).join("");
    const { shown, hidden } = matureDaysOf(rows);
    const body = rows.map((row) => `<tr><td data-label="첫 접속일">${esc(row.first_day)}</td><td data-label="플랫폼">${esc(PLAT_LABEL[row.platform] || platformName(row.platform))}</td><td data-label="새 계정" class="tk-num">${esc(num(row.players))}</td>
      ${shown.map((day) => `<td data-label="D${day}" class="tk-num"><strong>${esc(row[`d${day}_rate`] == null ? "—" : `${(Number(row[`d${day}_rate`]) * 100).toFixed(1)}%`)}</strong><small>${esc(row[`d${day}_rate`] == null ? "아직" : `${num(row[`d${day}`])}명`)}</small></td>`).join("")}</tr>`).join("");
    const hiddenNote = hidden.length ? `<p class="tk-sub">아직 기간이 차지 않은 열(${esc(hidden.map((d) => `D${d}`).join(" · "))})은 자동으로 숨겼습니다.</p>` : "";
    byId("tenkeyAccountReturns").innerHTML = rows.length
      ? `${hiddenNote}<div class="table-scroll"><table><thead><tr><th>첫 접속일</th><th>플랫폼</th><th class="tk-num">새 계정</th>${shown.map((day) => `<th class="tk-num">D${day}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`
      : '<p class="empty-panel">이 기간에 처음 접속한 계정이 없습니다.</p>';
  }

  function render(data) {
    summary(data);
    cohorts(data);
    funnel(data);
    churn(data);
  }

  function resolveCpi(growthData, pulseData) {
    let inp = growthData?.inputs || null;
    if (!inp || !Object.values(inp).some((v) => v !== "" && v != null)) {
      try { inp = JSON.parse(root.localStorage?.getItem("hd_tenkey_growth_inputs_v1") || "null"); } catch { inp = null; }
    }
    const spend = Number(inp?.adSpendEur || 0);
    const manualInstalls = Number(inp?.adInstalls || 0);
    const autoGadsInstalls = Number(pulseData?.aos_ads?.google_ads_cohort?.d7?.installs || 0);
    const installs = manualInstalls > 0 ? manualInstalls : autoGadsInstalls;
    return spend > 0 && installs > 0 ? Math.round((spend / installs) * 1000) / 1000 : null;
  }

  function renderLtv(insights, cpi) {
    const tableHost = byId("tenkeyLtvTable");
    const ttfpHost = byId("tenkeyTtfpWrap");
    const cpiBadge = byId("tenkeyLtvCpiBadge");
    if (!tableHost) return;
    if (cpiBadge) {
      cpiBadge.textContent = cpi != null ? `기준 CPI €${cpi.toFixed(2)}` : "CPI 미입력 (한눈 요약에서 입력)";
      cpiBadge.dataset.tone = cpi != null ? "good" : "quiet";
    }
    const rows = insights?.cohort_ltv || [];
    const DAYS = [0, 1, 3, 7, 14, 30];
    const fmtEur = (v) => `€${Number(v || 0).toFixed(2)}`;
    const cell = (val, age, d) => {
      if (val === null || val === undefined || age < d) return `<td data-label="D${d}" class="tk-num"><span class="tk-ltv-cell is-wait">—</span></td>`;
      const v = Number(val || 0);
      const cls = cpi != null && v >= cpi ? "is-paid" : v >= 0.3 ? "is-mid" : "is-low";
      return `<td data-label="D${d}" class="tk-num"><span class="tk-ltv-cell ${cls}">${esc(fmtEur(v))}</span></td>`;
    };
    const payback = (r) => {
      if (cpi == null) return '<span class="tk-badge" data-tone="quiet">—</span>';
      const age = Number(r.age_days || 0);
      for (const d of DAYS) {
        const v = r[`ltv_d${d}`];
        if (v != null && age >= d && Number(v) >= cpi) {
          return `<span class="tk-badge" data-tone="good">D${d} 회수</span>`;
        }
      }
      const totalLtv = Number(r.users || 0) > 0 ? Number(r.rev_eur || 0) / Number(r.users) : 0;
      if (totalLtv >= cpi) {
        return '<span class="tk-badge" data-tone="good">D30+ 회수</span>';
      }
      const best = Math.max(totalLtv, ...DAYS.filter((d) => r[`ltv_d${d}`] != null && age >= d).map((d) => Number(r[`ltv_d${d}`] || 0)), 0);
      const pct = Math.min(99, Math.round(best / cpi * 100));
      return `<span class="tk-badge" data-tone="${pct >= 70 ? "watch" : "quiet"}">${pct}% 진행</span>`;
    };
    tableHost.innerHTML = rows.length
      ? `<div class="table-scroll"><table><thead><tr><th>설치 주차</th><th class="tk-num">계정</th><th class="tk-num">결제자 · PUR</th>${DAYS.map((d) => `<th class="tk-num">D${d}</th>`).join("")}<th class="tk-num">누적 순수익</th><th>CPI 회수</th></tr></thead><tbody>${rows.map((r) => `<tr>
          <td data-label="설치 주차">${esc(String(r.week_start || "").slice(5))} 주</td>
          <td data-label="계정" class="tk-num">${esc(num(r.users))}</td>
          <td data-label="결제자 · PUR" class="tk-num">${esc(num(r.payers))}명<span class="tk-sub">${esc(Number(r.pur_pct || 0).toFixed(1))}%</span></td>
          ${DAYS.map((d) => cell(r[`ltv_d${d}`], Number(r.age_days || 0), d)).join("")}
          <td data-label="누적 순수익" class="tk-num"><strong>${esc(fmtEur(r.rev_eur))}</strong></td>
          <td data-label="CPI 회수">${payback(r)}</td>
        </tr>`).join("")}</tbody></table></div>`
      : '<p class="empty-panel">출시 이후 코호트 결제 기록이 아직 없습니다.</p>';

    if (ttfpHost) {
      const ttfp = insights?.time_to_first_purchase || [];
      const totalPayers = ttfp.reduce((t, r) => t + Number(r.payers || 0), 0);
      if (totalPayers > 0) {
        const colors = ["var(--hd-green)", "var(--hd-blue)", "var(--hd-yellow)", "var(--hd-purple)"];
        const segClasses = ["is-b3", "is-b2", "is-b1", "is-b4"];
        ttfpHost.hidden = false;
        ttfpHost.innerHTML = `<div class="tk-min-head"><div><h3>첫 결제 시점 분포 (가입 → 첫 구매)</h3><small>누적 결제자 ${esc(num(totalPayers))}명 기준 · 초반 온보딩 오퍼 타이밍 참고</small></div></div>
          <div class="tk-seg-bar" role="img" aria-label="첫 결제 시점 분포">${ttfp.map((r, i) => `<span class="tk-seg-part ${segClasses[i] || "is-b2"}" style="width:${Number(r.share_pct || 0)}%"></span>`).join("")}</div>
          <div class="tk-seg-legend">${ttfp.map((r, i) => `<span class="tk-seg-item"><i class="tk-seg-dot" style="background:${colors[i] || "var(--hd-blue)"}"></i>${esc(r.bucket)} <strong>${esc(Number(r.share_pct || 0).toFixed(1))}%</strong> (${esc(num(r.payers))}명)</span>`).join("")}</div>`;
      } else {
        ttfpHost.hidden = true;
      }
    }
  }

  async function load() {
    const req = ++state.req;
    T.setMessage("tenkeyRetentionMessage", "계정 재방문 자료를 불러오는 중입니다...");
    const days = Number(byId("tenkeyRetentionDays").value);
    const buildText = byId("tenkeyRetentionBuild").value.trim();
    T.call("retention.accounts", { days }).then((result) => { if (req === state.req) accounts(result.data || {}); }).catch((error) => {
      if (req !== state.req) return;
      byId("tenkeyAccountReturnsSummary").innerHTML = "";
      byId("tenkeyAccountReturns").innerHTML = `<p class="empty-panel">계정 기준 재방문을 불러오지 못했습니다 (${esc(error && error.message ? error.message : "오류")}).</p>`;
    });
    Promise.all([
      T.stats("liveops.insights", { days: Math.min(90, Math.max(30, days)) }).catch(() => null),
      T.stats("growth.get", {}).catch(() => null),
      T.stats("overview.pulse", { days: 7 }).catch(() => null),
    ]).then(([ins, growth, pulse]) => {
      if (req !== state.req) return;
      state.insights = ins;
      state.pulse = pulse;
      state.cpi = resolveCpi(growth, pulse);
      renderLtv(ins, state.cpi);
      if (state.data) funnel(state.data);
    });
    try {
      const result = await T.call("retention.get", { days, build: buildText || undefined });
      if (req !== state.req) return;
      state.data = result.data || {};
      render(state.data);
      const count = (state.data.cohorts || []).reduce((n, row) => n + Number(row.players || 0), 0);
      T.setMessage("tenkeyRetentionMessage", count
        ? `첫 활동일 기준 최근 ${num(state.data.days)}일 · ${num(count)}계정 · 서버 시간은 베를린 날짜입니다.`
        : "이 기간에 처음 접속한 계정이 없습니다.");
    } catch (error) {
      if (req !== state.req) return;
      state.data = null;
      byId("tenkeyRetentionSummary").innerHTML = "";
      byId("tenkeyRetentionCohorts").innerHTML = "";
      byId("tenkeyRetentionFunnel").innerHTML = "";
      byId("tenkeyRetentionChurn").innerHTML = "";
      T.report("tenkeyRetentionMessage", error);
    }
  }

  function mountRetention() {
    if (!state.bound) {
      state.bound = true;
      byId("tenkeyRetentionForm").addEventListener("submit", (event) => { event.preventDefault(); load(); });
      byId("tenkeyRetentionRefresh").addEventListener("click", load);
      byId("tenkeyRetentionView").addEventListener("click", (event) => {
        const button = event.target.closest("[data-retention-churn-days]");
        if (!button) return;
        state.churnDays = Number(button.dataset.retentionChurnDays);
        if (state.data) churn(state.data);
      });
    }
    load();
  }

  T.mountRetention = mountRetention;
})(window);
