// 10key Survival: 한눈 요약. One tenkey-admin call ("overview.get", always 90 days) feeds two rows of plain numbers (오늘 /
// 최근 7일, one number per card with one line of words under it), the daily chart of devices that opened the app and, folded away, the other charts.
// Owner 2026-10-25 ("한눈요약 개선처리해줘. 한눈에 안들어옴"): the numbers that matter first, big and in plain Korean; the
// breakdowns live under "그래프 더 보기". Days are Berlin dates (the server's day). Device numbers come from the app's daily ping
// (Android / iOS players with a guest account) and, since 2026-10-30, the itch.io web build's anonymous ping (after the Terms +
// Privacy agreement on its title; filter "웹(itch)"); CrazyGames web still sends nothing. The web id is new on every page load
// (the client's STORE_ID switch is off), so on the web filter "people" are visits and there is no return rate. Runs = per
// device and day the larger of the ping counters and the run records (server 20261030150001); the unfinished "today" is
// shown next to yesterday's whole day, never judged up or down (only the 7-day windows get an arrow).
// Owner 2026-10-25 ("테스터가 꽤 많을텐데 0명인건 논리적으로 안맞음"): the closed-test build (1.0.0, 2026-10-22) predates the
// ping, so every count of people is the larger of the ping and the people the game server saw (data.server, a row per player
// and day: sign-in, progress, runs; app and web), and until the first ping arrives the install / play cards use the game
// server's own counts (new players, people whose run reached the server) instead of zeros. Owner the same day ("1주일간 dau
// 퍼센티지로"): the last 7 days, each day's people as a share of the players that existed by the end of that day.
(function attachConsoleTenkeyOverview(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, bytes, pct } = T.fmt;
  const byId = (id) => document.getElementById(id);
  // Owner 2026-11-24 (both stores released that morning): "사전예약 관련 정보는 내리고, dau 통계도 모바일 (aos ios 기준으로 다시 잡고
  // 보여줄래? itch는 참고그래프로 보이게 별도로 두고". The default view (data-tk-platform "") is now the mobile app: DAU, the 7-day DAU %,
  // the N-day players and the next-day return count Android + iOS accounts only (server tenkey.admin_dau_v3: mobile, u3_mobile /
  // u7_mobile, players_mobile); itch accounts and anonymous itch visits sit in their own reference chart. Pre-registration is gone
  // from the page (closed at launch).
  // Owner 2026-11-24 afternoon ("48명의 유저 근거가 궁금함 ... 논리적으로 전체맥락을 따져서"): the DAU % counts store players only
  // (mobile accounts first seen on / after the launch day, server launch_day), never the closed-test / TestFlight accounts;
  // and ("게임 설치가 곧 결제일텐데, 그거 안잡히는거도 이상하고"): the stores' own sales reports sit beside the in-app 결제
  // (tenkey-console-stats store.get), because the game server never sees a paid download.
  const state = { bound: false, period: 7, platform: "", data: null, web: null, dau: null, pulse: null, insights: null, ptDistKey: "7d|all", annoOpen: false, store: null, reviews: null, money: null, growthInputs: null, growthMeta: null, compare: "d1", busy: false, req: 0 };
  const GADS_CAMP_NAME = {
    "24659927928": "KR", "24659942088": "JP", "24664733021": "ZH",
    "24671264371": "EN", "24671317102": "ZH-CN",
  };
  const durShort = (sec) => {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    if (s <= 0) return "—";
    const m = Math.floor(s / 60), r = s % 60;
    return m > 0 ? `${m}분 ${r}초` : `${r}초`;
  };
  const durDelta = (cur, prev, label) => {
    const c = Math.round(Number(cur || 0)), p = Math.round(Number(prev || 0));
    if (c <= 0 || p <= 0) return { text: "", tone: "" };
    const d = c - p;
    if (d === 0) return { text: `${label}과 같음`, tone: "" };
    return { text: `${d > 0 ? "▲" : "▼"} ${label}보다 ${durShort(Math.abs(d))}`, tone: d > 0 ? "good" : "bad" };
  };
  const GROWTH_STORAGE_KEY = "hd_tenkey_growth_inputs_v1";
  const GROWTH_STATUS = { good: "좋음", warn: "보통", bad: "주의", pending: "측정 전" };
  const defaultGrowthInputs = () => ({ adSpendEur: "", adInstalls: "", customRevenueEur: "", aioChecked: "", aioCited: "", aeoChecked: "", aeoCited: "" });
  const parseNonNeg = (v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const fmtEur = (v) => `€${Number(v || 0).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  function normalizeGrowthInputs(parsed) {
    const out = defaultGrowthInputs();
    if (!parsed || typeof parsed !== "object") return out;
    for (const k of Object.keys(out)) {
      const n = parseNonNeg(parsed[k]);
      out[k] = n === null ? "" : String(n);
    }
    return out;
  }

  function readGrowthInputs() {
    if (state.growthInputs) return normalizeGrowthInputs(state.growthInputs);
    try {
      const raw = root.localStorage?.getItem(GROWTH_STORAGE_KEY);
      if (!raw) return defaultGrowthInputs();
      return normalizeGrowthInputs(JSON.parse(raw));
    } catch (_e) {
      return defaultGrowthInputs();
    }
  }

  function writeGrowthInputs(next) {
    state.growthInputs = normalizeGrowthInputs(next);
    try { root.localStorage?.setItem(GROWTH_STORAGE_KEY, JSON.stringify(state.growthInputs)); } catch (_e) { /* private mode / VM */ }
  }

  function sumMoneySinceLaunch(money) {
    if (!money || !Array.isArray(money.periods)) return { loaded: false, grossEur: 0, netEur: 0 };
    const LAUNCH = "2026-11-24";
    const unit = money.unit || "month";
    const ends = (p) => {
      const d = new Date(`${p}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return "";
      if (unit === "week") d.setUTCDate(d.getUTCDate() + 6);
      if (unit === "month") { d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); }
      return d.toISOString().slice(0, 10);
    };
    let grossEur = 0, netEur = 0;
    for (const r of money.periods) {
      if (ends(r.period) < LAUNCH) continue;
      grossEur += Number(r.app_gross_eur || 0) + Number(r.iap_gross_eur || 0);
      netEur += Number(r.app_net_eur || 0) + Number(r.iap_net_eur || 0);
    }
    return { loaded: true, grossEur, netEur };
  }

  function computeGrowthMetrics(data, opts = {}) {
    const d = data || {};
    const dau = opts.dau ?? state.dau;
    const store = opts.store ?? state.store;
    const money = opts.money ?? state.money;
    const web = opts.web ?? state.web;
    const platform = opts.platform ?? state.platform;
    const inputs = opts.inputs ?? readGrowthInputs();

    // Paid app units (for paid-app context alongside IAP PUR)
    let storeUnits = 0;
    if (store) {
      const est = store.launch_pt ? storeEstimate(store) : null;
      storeUnits = est
        ? (est.per.apple.estimate + est.per.google.estimate)
        : Number(store.totals?.google_app || 0) + Number(store.totals?.apple_app || 0);
    }

    // 1) PUR (Paying User Rate · 과금 전환율)
    let purRate = null, purBasis = "활성 플레이어 표본이 쌓이면 자동 계산";
    const roiRows = Array.isArray(d.locale_roi) ? d.locale_roi : [];
    const roiUsers = roiRows.reduce((t, r) => t + Number(r?.users ?? r?.dau ?? 0), 0);
    const roiHasPayers = roiRows.some((r) => r?.payers != null);
    if (roiUsers > 0 && roiHasPayers) {
      const roiPayers = roiRows.reduce((t, r) => t + Number(r?.payers || 0), 0);
      purRate = Math.min(100, (roiPayers / roiUsers) * 100);
      purBasis = `언어별 집계 결제자 ${num(roiPayers)}명 ÷ 활성 ${num(roiUsers)}명${storeUnits > 0 ? ` · 스토어 앱 판매(iOS·Android 무료화 전) ${num(storeUnits)}건` : ""}`;
    } else {
      const series = d.series || [];
      const iap30 = platform ? sum(series, "purchases", 30) : Number(d.totals?.purchases_30d ?? sum(series, "purchases", 30));
      const active30 = Number(d.active?.d30 || 0);
      const seen30 = Number(d.server?.seen?.d30 || 0);
      const web30 = !platform && web ? Number(web.active?.d30 || 0) : 0;
      const mobilePlayers = !platform && dau ? Number((dau.days || []).at(-1)?.players_mobile || 0) : 0;
      const denom30 = !platform && web && dau
        ? Math.max(active30 - web30, mobilePlayers, seen30 > web30 ? seen30 - web30 : 0)
        : Math.max(active30, seen30);
      if (denom30 > 0) {
        purRate = Math.min(100, (iap30 / denom30) * 100);
        purBasis = `30일 인앱 ${num(iap30)}건 ÷ 활성 ${num(denom30)}명${storeUnits > 0 ? ` · 스토어 앱 판매(iOS·Android 무료화 전) ${num(storeUnits)}건` : ""}`;
      }
    }
    const purStatus = purRate === null ? "pending" : purRate >= 3 ? "good" : purRate >= 1 ? "warn" : "bad";

    // 2) CPI (Cost Per Install · 설치당 광고비)
    const pulse = opts.pulse ?? state.pulse;
    const adSpend = parseNonNeg(inputs.adSpendEur);
    const manualInstalls = parseNonNeg(inputs.adInstalls);
    const autoGadsInstalls = Number(pulse?.aos_ads?.google_ads_cohort?.d7?.installs || 0);
    const adInstalls = (manualInstalls !== null && manualInstalls > 0) ? manualInstalls : (adSpend !== null && adSpend > 0 && autoGadsInstalls > 0 ? autoGadsInstalls : null);
    const usedAutoInstalls = (manualInstalls === null || manualInstalls <= 0) && adInstalls !== null;
    const saveTag = state.growthMeta?.fromServer ? "서버 저장" : "로컬 저장";
    let cpiVal = null, cpiStatus = "pending";
    let cpiBasis = autoGadsInstalls > 0
      ? `Google Ads 최근 7일 유입 ${num(autoGadsInstalls)}명 감지됨 · 위 버튼에 광고비(€)만 넣으면 자동 계산`
      : "위 ‘광고비 · AI 검색 입력’에 Google Ads 광고비·설치 수 입력 시 자동 계산";
    if (adSpend !== null && adSpend > 0 && adInstalls !== null && adInstalls > 0) {
      cpiVal = adSpend / adInstalls;
      cpiStatus = cpiVal <= 1.5 ? "good" : cpiVal <= 3.5 ? "warn" : "bad";
      cpiBasis = `광고비 ${fmtEur(adSpend)} ÷ ${usedAutoInstalls ? `Google Ads 유입 ${num(adInstalls)}명(자동)` : `광고 설치 ${num(Math.round(adInstalls))}건`} (${saveTag})`;
    }

    // 3) ROAS (Return On Ad Spend · 광고비 대비 매출)
    const revInfo = sumMoneySinceLaunch(money);
    const admobApi = pulse?.admob_api;
    const admobUsd = admobApi?.ok ? Number((admobApi.d30 || admobApi.d7)?.earnings_usd || 0) : 0;
    const admobEur = admobUsd > 0 ? Math.round(admobUsd * 0.92 * 100) / 100 : 0;
    const combinedGrossEur = revInfo.grossEur + admobEur;
    const combinedNetEur = revInfo.netEur + admobEur;
    const customRev = parseNonNeg(inputs.customRevenueEur);
    const useCustomRev = customRev !== null && customRev > 0;
    const revEur = useCustomRev ? customRev : combinedGrossEur;
    const revAvailable = useCustomRev || revInfo.loaded || admobEur > 0;
    let roasPct = null, roasStatus = "pending";
    const admobNote = admobEur > 0 ? ` · AdMob +${fmtEur(admobEur)}` : "";
    let roasBasis = combinedGrossEur > 0
      ? `현재 콘솔 실매출 ${fmtEur(combinedGrossEur)} (순수익 ${fmtEur(combinedNetEur)}${admobNote}) · 광고비 입력 시 자동 계산`
      : "광고비 미입력 · 위 버튼에서 입력 시 콘솔 실매출로 자동 계산";
    if (adSpend !== null && adSpend > 0) {
      if (!revAvailable) {
        roasBasis = "콘솔 실매출 대기 중 · 기간 매출 직접 입력 시 바로 계산";
      } else {
        roasPct = (revEur / adSpend) * 100;
        roasStatus = roasPct >= 150 ? "good" : roasPct >= 100 ? "warn" : "bad";
        const netNote = !useCustomRev && combinedNetEur > 0 ? ` · 순수익 기준 ${Math.round((combinedNetEur / adSpend) * 100)}%` : "";
        roasBasis = `${useCustomRev ? "직접 입력 매출" : (admobEur > 0 ? "스토어+AdMob 매출" : "콘솔 실매출")} ${fmtEur(revEur)} ÷ 광고비 ${fmtEur(adSpend)}${netNote}`;
      }
    }

    // 4) AIO (AI Overview · 구글 AI 요약 노출)
    const aioChecked = parseNonNeg(inputs.aioChecked);
    const aioCitedRaw = parseNonNeg(inputs.aioCited);
    let aioPct = null, aioStatus = "pending";
    let aioBasis = "점검 기록 없음 · 공식 페이지 FAQ·구조화 데이터(JSON-LD) 보강 권장";
    if (aioChecked !== null && aioChecked > 0) {
      const checked = Math.floor(aioChecked);
      const cited = Math.min(checked, Math.floor(aioCitedRaw || 0));
      aioPct = (cited / checked) * 100;
      aioStatus = aioPct >= 30 ? "good" : aioPct >= 10 ? "warn" : "bad";
      aioBasis = `점검 쿼리 ${num(checked)}개 중 ${num(cited)}개 인용 (로컬 기록)`;
    }

    // 5) AEO (Answer Engine Optimization · AI 답변 엔진 최적화)
    const aeoChecked = parseNonNeg(inputs.aeoChecked);
    const aeoCitedRaw = parseNonNeg(inputs.aeoCited);
    let aeoPct = null, aeoStatus = "pending";
    let aeoBasis = "점검 기록 없음 · llms.txt·ai-policy·스토어 설명 일관성 점검 권장";
    if (aeoChecked !== null && aeoChecked > 0) {
      const checked = Math.floor(aeoChecked);
      const cited = Math.min(checked, Math.floor(aeoCitedRaw || 0));
      aeoPct = (cited / checked) * 100;
      aeoStatus = aeoPct >= 30 ? "good" : aeoPct >= 10 ? "warn" : "bad";
      aeoBasis = `점검 질문 ${num(checked)}개 중 ${num(cited)}개 추천·정확 설명 (로컬 기록)`;
    }

    return [
      {
        id: "pur", code: "PUR", name: "과금 전환율", group: "monetization",
        value: purRate === null ? "—" : `${purRate.toFixed(1)}%`,
        status: purStatus, statusLabel: GROWTH_STATUS[purStatus],
        explain: "앱을 연 사람 중 인앱·유료 결제한 비율 (Android는 영구 무료 + 인앱/AdMob, iOS는 유료 앱 + 인앱 기준)",
        basis: purBasis,
        benchmark: "기준: 좋음 ≥ 3% · 보통 1~3% · 주의 < 1%",
      },
      {
        id: "cpi", code: "CPI", name: "설치당 광고비", group: "monetization",
        value: cpiVal === null ? "—" : fmtEur(cpiVal),
        status: cpiStatus, statusLabel: GROWTH_STATUS[cpiStatus],
        explain: "광고로 앱 1건 설치를 데려오는 데 든 비용 (광고비 ÷ 광고 설치 수)",
        basis: cpiBasis,
        benchmark: "기준: 좋음 ≤ €1.50 · 보통 €1.50~€3.50 · 주의 > €3.50",
      },
      {
        id: "roas", code: "ROAS", name: "광고비 대비 매출", group: "monetization",
        value: roasPct === null ? "—" : `${roasPct >= 100 ? num(Math.round(roasPct)) : roasPct.toFixed(1)}%`,
        status: roasStatus, statusLabel: GROWTH_STATUS[roasStatus],
        explain: "쓴 광고비 대비 벌어들인 매출 비율 (매출 ÷ 광고비 × 100%, 100%가 본전)",
        basis: roasBasis,
        benchmark: "기준: 좋음 ≥ 150% · 보통 100~150%(본전) · 주의 < 100%(적자)",
      },
      {
        id: "aio", code: "AIO", name: "구글 AI 요약 노출", group: "ai_search",
        value: aioPct === null ? "—" : `${aioPct.toFixed(1)}%`,
        status: aioStatus, statusLabel: GROWTH_STATUS[aioStatus],
        explain: "구글 검색 상단 AI 요약(AI Overview)에 ‘10key Survival / 딸깍 서바이벌’이 언급·인용되는 비율",
        basis: aioBasis,
        benchmark: "기준: 좋음 ≥ 30% · 보통 10~30% · 주의 < 10%",
      },
      {
        id: "aeo", code: "AEO", name: "AI 답변 엔진 최적화", group: "ai_search",
        value: aeoPct === null ? "—" : `${aeoPct.toFixed(1)}%`,
        status: aeoStatus, statusLabel: GROWTH_STATUS[aeoStatus],
        explain: "ChatGPT·Perplexity·Gemini 같은 AI에게 질문했을 때 우리 게임을 추천·정확히 설명해 주는 비율",
        basis: aeoBasis,
        benchmark: "기준: 좋음 ≥ 30% · 보통 10~30% · 주의 < 10%",
      },
    ];
  }

  function renderGrowthKpis(data, opts = {}) {
    const host = byId("tenkeyGrowthGrid");
    if (!host) return [];
    const items = computeGrowthMetrics(data, opts);
    const cardHtml = (m) => `<article class="tk-growth-card is-${esc(m.group)}" data-kpi="${esc(m.id)}" data-status="${esc(m.status)}" aria-label="${esc(`${m.code} ${m.name} ${m.value} (${m.statusLabel})`)}">
      <header class="tk-growth-top">
        <div class="tk-growth-title"><span class="tk-growth-code">${esc(m.code)}</span><h4>${esc(m.name)}</h4></div>
        <span class="tk-kpi-chip" data-status="${esc(m.status)}">${esc(m.statusLabel)}</span>
      </header>
      <p class="tk-growth-value"><strong>${esc(m.value)}</strong></p>
      <p class="tk-growth-basis">${esc(m.basis)}</p>
      <p class="tk-growth-explain">${esc(m.explain)}</p>
      <p class="tk-growth-bench">${esc(m.benchmark)}</p>
    </article>`;
    const main = items.filter((m) => m.group !== "ai_search");
    const ai = items.filter((m) => m.group === "ai_search");
    const aiPendingAll = ai.length > 0 && ai.every((m) => m.status === "pending");
    const aiHtml = aiPendingAll
      ? `<details class="tk-growth-ai-fold"><summary><span>AI 검색 지표 (AIO · AEO) · 수동 점검 대기</span></summary><div class="tk-growth-ai-grid">${ai.map(cardHtml).join("")}</div></details>`
      : ai.map(cardHtml).join("");
    host.innerHTML = main.map(cardHtml).join("") + aiHtml;
    return items;
  }

  function renderMorningBriefing(data, todayRow, yRow) {
    const host = byId("tenkeyMorningBriefing");
    if (!host) return;
    if (state.platform === "web_itch") { host.hidden = true; return; }
    const rev = sumMoneySinceLaunch(state.money);
    const P = state.pulse || {};
    const admob = P.admob_api;
    const fb = P.firebase_ga4;
    const br = data?.briefing || null;
    const openCritical1d = br ? Number(br.open_critical_1d ?? 0) : 0;
    const openCrashes1d = br ? Number(br.open_crashes_1d ?? br.open_crashes_7d ?? 0) : null;
    const nextBuild1d = br ? Number(br.next_build_crashes_1d ?? 0) : 0;
    const fixed1d = br ? Number(br.fixed_crashes_1d ?? 0) : 0;
    const openAsks1d = br ? Number(br.open_asks_1d ?? br.open_asks_7d ?? 0) : null;
    const openCrashes7d = br ? Number(br.open_crashes_7d ?? 0) : null;
    const nextBuild7d = br ? Number(br.next_build_crashes_7d ?? 0) : 0;
    const openTotal = (openCrashes1d ?? 0) + (openAsks1d ?? 0);

    const revMain = rev.loaded ? fmtEur(rev.netEur) : "불러오는 중";
    const revSub = admob?.ok
      ? `스토어 순수익 · AdMob 오늘 $${Number(admob.d1?.earnings_usd || 0).toFixed(2)} (30일 $${Number((admob.d30 || admob.d7)?.earnings_usd || 0).toFixed(2)})`
      : (rev.loaded ? `총매출 ${fmtEur(rev.grossEur)} · AdMob 확인 중` : "매출·AdMob 집계 대기");

    const dauNow = Number(todayRow?.people || 0);
    const dauYest = Number(yRow?.people || 0);
    const pt7s = Number(P.playtime?.new_users?.d7?.avg_user_s || 0);
    const dauSub = `어제 ${num(dauYest)}명${pt7s > 0 ? ` · 7일 신규 평균 ${durShort(pt7s)}` : ""}`;

    const issueChip = openCritical1d > 0
      ? ' <span class="tk-sev" data-sev="critical">Critical</span>'
      : (openCrashes1d ?? 0) > 0
        ? ' <span class="tk-sev" data-sev="high">비크래시 이슈</span>'
        : nextBuild1d > 0
          ? ` <span class="tk-sev" data-sev="next-build">다음 빌드 해결 ${num(nextBuild1d)}</span>`
          : fixed1d > 0
            ? ` <span class="tk-sev" data-sev="resolved">해결됨 ${num(fixed1d)}</span>`
            : "";
    const issueMain = openCrashes1d === null ? "확인 중" : openTotal === 0 ? (nextBuild1d > 0 ? "미처리 0건" : "모두 처리됨") : `미처리 ${num(openTotal)}건`;
    const issueSub = openCrashes1d === null
      ? "최근 1일 이슈발생·문의 집계 중"
      : openTotal === 0 && nextBuild1d > 0
        ? `신규 이슈발생 0 · 다음 빌드 해결 ${num(nextBuild1d)}묶음 · 문의 ${num(openAsks1d)}건${nextBuild7d > nextBuild1d ? ` (7일 ${num(nextBuild7d)}묶음)` : ""}`
        : `이슈발생 ${num(openCrashes1d)}묶음${nextBuild1d > 0 ? ` (다음 빌드 해결 ${num(nextBuild1d)})` : ""} · 문의 ${num(openAsks1d)}건${openCrashes7d != null ? ` (7일 미처리 ${num(openCrashes7d)}묶음)` : ""}`;
    const issueTone = openCrashes1d === null ? "" : openTotal > 0 ? "watch" : "good";

    const syncs = new Map((state.store?.sync || []).map((s) => [s.store, s]));
    const playOk = syncs.get("google")?.ok === true;
    const appleOk = syncs.get("apple")?.ok === true;
    const ga4Ok = fb?.ok === true;
    const admobOk = admob?.ok === true;
    const dot = (label, ok) => `<span class="tk-brief-dot" data-on="${ok ? "1" : "0"}">${esc(label)}</span>`;
    const rb = state.insights?.reviews_brief || null;
    const revStar = rb?.store_rating_avg != null ? Number(rb.store_rating_avg) : (rb?.avg_rating != null ? Number(rb.avg_rating) : null);
    const revStarLabel = rb?.store_rating_avg != null ? `앱스토어 ★${revStar.toFixed(2)}` : (revStar != null ? `글 리뷰 ★${revStar.toFixed(2)}` : "");
    const revLinkHtml = rb && (Number(rb.total || 0) > 0 || revStar != null)
      ? `<a class="tk-brief-sub" href="#/tenkey-watch" style="color:var(--hd-text-2);text-decoration:none">${esc(revStarLabel)} · 미답변 ${esc(num(rb.unreplied || 0))}건${Number(rb.unreplied_low || 0) > 0 ? ` (1~2점 ${esc(num(rb.unreplied_low))})` : ""} →</a>`
      : '<span class="tk-brief-sub">스토어·분석·광고 실시간 연결</span>';

    host.hidden = false;
    host.innerHTML = [
      `<a class="tk-brief-card" href="#/tenkey-purchases" data-tone="good"><span class="tk-brief-head"><span>누적 순수익 · AdMob</span><span>수익 →</span></span><strong class="tk-brief-val">${esc(revMain)}</strong><span class="tk-brief-sub">${esc(revSub)}</span></a>`,
      `<a class="tk-brief-card" href="#/tenkey-retention"><span class="tk-brief-head"><span>오늘 DAU · 플레이</span><span>재방문 →</span></span><strong class="tk-brief-val">${esc(num(dauNow))}명</strong><span class="tk-brief-sub">${esc(dauSub)}</span></a>`,
      `<a class="tk-brief-card" href="#/tenkey-issues" data-tone="${issueTone}"><span class="tk-brief-head"><span>오늘 미처리 이슈 (1일)</span><span>이슈함 →</span></span><strong class="tk-brief-val">${esc(issueMain)}${issueChip}</strong><span class="tk-brief-sub">${esc(issueSub)}</span></a>`,
      `<div class="tk-brief-card"><span class="tk-brief-head"><span>외부 연동 상태</span><span>${playOk && appleOk && ga4Ok && admobOk ? "전체 정상" : "확인"}</span></span><div class="tk-brief-dots">${dot("Play", playOk)}${dot("Apple", appleOk)}${dot("GA4", ga4Ok)}${dot("AdMob", admobOk)}</div>${revLinkHtml}</div>`,
    ].join("");
  }

  function syncGrowthDrawer(inputs) {
    const form = byId("tenkeyGrowthDrawer");
    if (!form || !form.elements) return;
    for (const [k, v] of Object.entries(inputs)) {
      if (form.elements[k]) form.elements[k].value = v;
    }
  }
  const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

  const dayLabel = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? String(iso) : `${d.getUTCMonth() + 1}. ${d.getUTCDate()}. (${WEEKDAY[d.getUTCDay()]})`;
  };
  const shortDay = (iso) => String(iso).slice(5).replace("-", ". ") + ".";
  const niceMax = (value) => {
    if (root.ConsoleModel?.overviewNiceMax) return root.ConsoleModel.overviewNiceMax(value);
    const v = Math.max(1, Number(value) || 0);
    const pow = 10 ** Math.floor(Math.log10(v));
    return [1, 2, 5, 10].map((m) => m * pow).find((m) => m >= v);
  };
  const tip = (title, rows, note = "") => esc([title, ...rows.filter(Boolean).map(([k, v]) => `${k}\t${v}`), note ? `#${note}` : ""].filter(Boolean).join("\n"));
  const sum = (series, key, days) => series.slice(-days).reduce((total, row) => total + Number(row[key] || 0), 0);

  // ── tooltip: hover / focus / tap on any [data-tip] inside the overview ──
  function showTip(target) {
    const box = byId("tenkeyTip");
    const lines = String(target.dataset.tip || "").split("\n").filter(Boolean);
    if (!lines.length) return;
    box.innerHTML = lines.map((line, index) => {
      if (index === 0) return `<span class="ov-tip-title">${esc(line)}</span>`;
      if (line.startsWith("#")) return `<p class="ov-tip-note">${esc(line.slice(1))}</p>`;
      const [name, value] = line.split("\t");
      return `<p class="ov-tip-row"><span>${esc(name)}</span><b>${esc(value ?? "")}</b></p>`;
    }).join("");
    box.hidden = false;
    const rect = target.getBoundingClientRect();
    const margin = 8;
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - box.offsetWidth / 2, root.innerWidth - box.offsetWidth - margin));
    const above = rect.top - box.offsetHeight - 8;
    box.style.transform = `translate(${Math.round(left)}px, ${Math.round(above > margin ? above : rect.bottom + 8)}px)`;
  }
  function hideTip() { byId("tenkeyTip").hidden = true; }
  function bindTips(container) {
    container.addEventListener("pointerover", (event) => { const t = event.target.closest("[data-tip]"); if (t) showTip(t); else hideTip(); });
    container.addEventListener("pointerleave", hideTip);
    container.addEventListener("pointerup", (event) => { if (event.pointerType === "touch") setTimeout(hideTip, 1800); });
    container.addEventListener("focusin", (event) => { const t = event.target.closest("[data-tip]"); if (t) showTip(t); });
    container.addEventListener("focusout", hideTip);
  }

  // ── pieces of the frame ──
  const GRID = '<path class="ov-grid" d="M0 0 H100 M0 50 H100" vector-effect="non-scaling-stroke"></path><path class="ov-axis" d="M0 100 H100" vector-effect="non-scaling-stroke"></path>';
  const yTicks = (max) => `<span class="ov-ytick" style="top:0%">${esc(num(max))}</span><span class="ov-ytick" style="top:50%">${esc(num(max / 2))}</span>`;
  const hits = (tips) => tips.map((text, i) => `<span class="ov-hit" style="left:${(i * 100 / tips.length).toFixed(3)}%;width:${(100 / tips.length).toFixed(3)}%" data-tip="${text}"></span>`).join("");
  function xAxis(rows) {
    if (!rows.length) return '<div class="ov-xaxis"></div>';
    const marks = rows.length === 1 ? [[50, shortDay(rows[0].day), ""]] : [[0, shortDay(rows[0].day), "start"], [100, shortDay(rows.at(-1).day), "end"]];
    return `<div class="ov-xaxis" aria-hidden="true">${marks.map(([left, text, align]) => `<span style="left:${left}%"${align ? ` data-align="${align}"` : ""}>${esc(text)}</span>`).join("")}</div>`;
  }
  function linePath(values, max) {
    const n = values.length;
    return values.map((v, i) => `${i ? "L" : "M"}${((i + 0.5) / n * 100).toFixed(2)} ${(100 - (Number(v) || 0) / max * 94 - 3).toFixed(2)}`).join(" ");
  }
  function lineChart(rows, key, tips, tone = "") {
    const values = rows.map((r) => Number(r[key] || 0));
    const max = niceMax(Math.max(0, ...values));
    const path = linePath(values, max);
    const n = values.length;
    const area = `${path} L${((n - 0.5) / n * 100).toFixed(2)} 100 L${(0.5 / n * 100).toFixed(2)} 100 Z`;
    const last = values.length ? `<span class="ov-dot is-end" style="left:${((n - 0.5) / n * 100).toFixed(2)}%;top:${(100 - (values.at(-1) || 0) / max * 94 - 3).toFixed(2)}%"></span>` : "";
    return { max, plot: `${yTicks(max)}<div class="ov-plot-inner"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${GRID}<path class="ov-area ${tone}" d="${area}"></path><path class="ov-line ${tone}" d="${path}" vector-effect="non-scaling-stroke"></path></svg>${last}${hits(tips)}</div>` };
  }
  function columns(values, tips, tone = "") {
    const max = niceMax(Math.max(0, ...values));
    const w = 100 / Math.max(1, values.length);
    const cols = values.map((v, i) => `<span class="ov-col" style="left:${(i * w).toFixed(3)}%;width:${w.toFixed(3)}%" data-tip="${tips[i]}">${v > 0 ? `<span class="ov-col-bar" style="height:${Math.max(2, v / max * 100).toFixed(1)}%"></span>` : ""}</span>`).join("");
    return { max, plot: `${yTicks(max)}<div class="ov-plot-inner"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${GRID}</svg><div class="ov-cols ${tone}">${cols}</div></div>` };
  }

  // Several lines on one frame (owner 2026-11-03: "그래프 부족, 한눈에"): each series {key, color, label}, one shared max.
  const ANNO_CAT = { release: "업데이트", marketing: "마케팅", content: "콘텐츠", ops: "운영" };
  function annotationOverlay(rows) {
    const list = state.insights?.annotations || [];
    if (!rows.length || !list.length) return "";
    const idxByDay = new Map(rows.map((r, i) => [String(r.day), i]));
    const matched = list.filter((a) => idxByDay.has(String(a.day))).sort((a, b) => String(a.day).localeCompare(String(b.day)));
    if (!matched.length) return "";
    let lastPct = -99, tier = 0;
    return matched.map((a) => {
      const i = idxByDay.get(String(a.day));
      const leftPct = (i + 0.5) / rows.length * 100;
      tier = leftPct - lastPct < 14 ? (tier + 1) % 2 : 0;
      lastPct = leftPct;
      const clamped = Math.max(8, Math.min(92, leftPct));
      const cat = a.category || "release";
      const t = tip(`${shortDay(a.day)} ${a.label}`, [["분류", ANNO_CAT[cat] || cat], a.note ? ["메모", a.note] : null]);
      return `<span class="tk-anno-v" data-cat="${esc(cat)}" style="left:${leftPct.toFixed(2)}%"></span><span class="tk-anno-pin" data-cat="${esc(cat)}" style="left:${clamped.toFixed(2)}%;top:${tier ? 18 : -2}px" data-tip="${t}">${esc(a.label)}</span>`;
    }).join("");
  }
  function renderAnnotationBar() {
    const list = state.insights?.annotations || [];
    const todayIso = String(state.data?.today || state.insights?.today || new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date()));
    const chips = list.slice(0, 10).map((a) => {
      const cat = a.category || "release";
      const t = tip(`${a.day} · ${a.label}`, [["분류", ANNO_CAT[cat] || cat], a.note ? ["메모", a.note] : null]);
      return `<span class="tk-anno-chip" data-cat="${esc(cat)}" data-tip="${t}"><i></i><span>${esc(shortDay(a.day))}</span><b>${esc(a.label)}</b><button type="button" class="tk-anno-del" data-tk-anno-del="${esc(a.id)}" aria-label="${esc(a.label)} 마커 삭제">×</button></span>`;
    }).join("");
    const form = state.annoOpen ? `<form id="tenkeyAnnoForm" class="tk-anno-form">
      <label>날짜<input name="day" type="date" required value="${esc(todayIso)}"></label>
      <label>분류<select name="category"><option value="release">업데이트</option><option value="marketing">마케팅</option><option value="content">콘텐츠</option><option value="ops">운영</option></select></label>
      <label>이벤트 라벨 (그래프 표시)<input name="label" type="text" maxlength="80" required placeholder="예: 1.0.6 정식 배포"></label>
      <label>메모 (선택)<input name="note" type="text" maxlength="300" placeholder="예: 마우스모드 + 출석 개편"></label>
      <button class="primary-button" type="submit">저장</button>
    </form>` : "";
    return `<div class="tk-anno-bar">${chips || '<span class="tk-sub">그래프에 표시할 이벤트 마커가 없습니다.</span>'}<button type="button" class="secondary-button tk-anno-add-btn" data-tk-anno-toggle>${state.annoOpen ? "닫기" : "+ 이벤트 마커"}</button></div>${form}`;
  }
  function renderPlaytimeDist() {
    const host = byId("tenkeyPlaytimeDist");
    if (!host) return;
    const rows = state.insights?.playtime_dist || [];
    if (!rows.length || state.platform === "web_itch") { host.hidden = true; return; }
    const key = state.platform === "android" ? "7d|android" : state.platform === "ios" ? "7d|ios" : state.ptDistKey;
    const picked = rows.find((r) => `${r.win}|${r.plat}` === key) || rows.find((r) => r.win === "7d" && r.plat === "all") || rows[0];
    if (!picked || !Number(picked.total_runs || 0)) { host.hidden = true; return; }
    const b0 = Number(picked.under_60s_pct || 0);
    const b1 = Number(picked.min1_3_pct || 0);
    const b2 = Number(picked.min3_6_pct || 0);
    const b3 = Number(picked.over_6m_pct || 0);
    const over3 = Math.round((b2 + b3) * 10) / 10;
    const tabs = !state.platform ? `<div class="overview-segment" role="group" aria-label="플레이시간 분포 기준">${[
      ["7d|all", "7일 전체"], ["7d|android", "AOS"], ["7d|ios", "iOS"], ["30d|all", "30일"],
    ].map(([k, lbl]) => `<button type="button" class="overview-switch${k === key ? " active" : ""}" data-tk-ptdist="${k}" aria-pressed="${k === key}">${lbl}</button>`).join("")}</div>` : "";
    host.hidden = false;
    host.innerHTML = `<div class="tk-min-head"><div><h3>판당 플레이시간 구간 분포</h3><small>중앙값 ${esc(durShort(picked.median_s))} · 평균 ${esc(durShort(picked.avg_s))} · 3분+ ${esc(over3.toFixed(1))}% (${esc(num(picked.total_runs))}판)</small></div>${tabs}</div>
      <div class="tk-seg-bar" role="img" aria-label="1분 미만 ${b0}%, 1~3분 ${b1}%, 3~6분 ${b2}%, 6분 이상 ${b3}%">
        <span class="tk-seg-part is-b0" style="width:${b0}%" data-tip="${tip("1분 미만 (초반 이탈)", [["비율", `${b0}%`]])}"></span>
        <span class="tk-seg-part is-b1" style="width:${b1}%" data-tip="${tip("1~3분 (일반 판)", [["비율", `${b1}%`]])}"></span>
        <span class="tk-seg-part is-b2" style="width:${b2}%" data-tip="${tip("3~6분 (스토어 추천 구간)", [["비율", `${b2}%`]])}"></span>
        <span class="tk-seg-part is-b3" style="width:${b3}%" data-tip="${tip("6분 이상 (핵심 몰입)", [["비율", `${b3}%`]])}"></span>
      </div>
      <div class="tk-seg-legend">
        <span class="tk-seg-item"><i class="tk-seg-dot" style="background:var(--hd-red)"></i>1분 미만 <strong>${esc(b0.toFixed(1))}%</strong></span>
        <span class="tk-seg-item"><i class="tk-seg-dot" style="background:var(--hd-yellow)"></i>1~3분 <strong>${esc(b1.toFixed(1))}%</strong></span>
        <span class="tk-seg-item"><i class="tk-seg-dot" style="background:var(--hd-blue)"></i>3~6분 <strong>${esc(b2.toFixed(1))}%</strong></span>
        <span class="tk-seg-item"><i class="tk-seg-dot" style="background:var(--hd-green)"></i>6분+ <strong>${esc(b3.toFixed(1))}%</strong></span>
      </div>`;
  }
  function renderPatchCompare() {
    const host = byId("tenkeyOverviewPatchCompare");
    if (!host) return;
    const rows = state.insights?.patch_compare || [];
    if (!rows.length || state.platform === "web_itch") { host.hidden = true; return; }
    const total24h = Number(state.insights?.devices_24h_total ?? rows.reduce((s, r) => s + Number(r.devices_24h || 0), 0));
    const body = rows.map((r, idx) => {
      const adopt = Number(r.adoption_pct || 0);
      const d1 = r.d1_pct == null ? "표본 대기" : `${Number(r.d1_pct).toFixed(1)}%`;
      const runsN = Number(r.runs || 0);
      const avgRun = runsN > 0 && r.avg_run_s != null ? durShort(r.avg_run_s) : "—";
      const pctUnder = runsN > 0 ? `${Number(r.pct_under_60s || 0).toFixed(1)}%` : "—";
      const pctOver = runsN > 0 ? `${Number(r.pct_over_3m || 0).toFixed(1)}%` : "—";
      const crashes = Number(r.real_crashes || 0);
      const issueRate = Number(r.issue_rate_pct || 0);
      return `<tr class="${idx === 0 ? "is-latest" : ""}">
        <td data-label="버전"><span class="tk-ver-tag">v${esc(r.version)}${idx === 0 ? ' <span class="tk-badge" data-tone="good">최신</span>' : ""}</span></td>
        <td data-label="24h 보급률"><span class="tk-mini-meter"><span class="tk-mini-meter-track"><span class="tk-mini-meter-fill" style="width:${Math.min(100, adopt).toFixed(1)}%"></span></span><b>${esc(adopt.toFixed(1))}%</b><span class="tk-sub">${esc(num(r.devices_24h))}대</span></span></td>
        <td data-label="D1 재방문" class="tk-num"><strong>${esc(d1)}</strong>${Number(r.d1_cohort || 0) > 0 ? `<span class="tk-sub">${esc(num(r.d1_cohort))}명</span>` : ""}</td>
        <td data-label="평균 판 시간" class="tk-num">${esc(avgRun)}<span class="tk-sub">${esc(num(runsN))}판</span></td>
        <td data-label="1분 미만" class="tk-num">${esc(pctUnder)}</td>
        <td data-label="3분+" class="tk-num">${esc(pctOver)}</td>
        <td data-label="이슈발생률" class="tk-num">${esc(issueRate.toFixed(1))}%<span class="tk-sub">${esc(num(r.issue_devices))}대</span></td>
        <td data-label="실제 크래시" class="tk-num"><span class="tk-badge" data-tone="${crashes > 0 ? "risk" : "good"}">${esc(num(crashes))}건</span></td>
      </tr>`;
    }).join("");
    host.hidden = false;
    host.innerHTML = `<div class="tk-min-head"><div><h3 id="tenkeyPatchCompareTitle">패치 전후 비교 · 버전 보급률</h3><small>최근 30일 앱 버전별 보급률(최근 24시간 앱 접속 모바일 기기 기준 · 웹 제외), D1 재방문, 플레이시간, 이슈·실제 크래시를 나란히 비교합니다.</small></div><span class="tk-min-meta">${esc(num(rows.length))}개 버전 · 24h 활성 ${esc(num(total24h))}대</span></div>
      <div class="table-scroll tk-patch-table"><table><thead><tr><th>버전</th><th>24h 보급률</th><th class="tk-num">D1 재방문</th><th class="tk-num">평균 판 시간</th><th class="tk-num">1분 미만</th><th class="tk-num">3분+</th><th class="tk-num">이슈발생률</th><th class="tk-num">실제 크래시</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  function multiLine(rows, series, tips, showAnno = false) {
    const max = niceMax(Math.max(0, ...series.flatMap((sr) => rows.map((r) => Number(r[sr.key] || 0)))));
    const n = rows.length;
    const paths = series.map((sr) => `<path class="ov-line" style="stroke:${sr.color}" d="${linePath(rows.map((r) => Number(r[sr.key] || 0)), max)}" vector-effect="non-scaling-stroke"></path>`).join("");
    const dots = n ? series.map((sr) => `<span class="ov-dot is-end" style="background:${sr.color};left:${((n - 0.5) / n * 100).toFixed(2)}%;top:${(100 - Number(rows.at(-1)[sr.key] || 0) / max * 94 - 3).toFixed(2)}%"></span>`).join("") : "";
    const annos = showAnno ? annotationOverlay(rows) : "";
    return { max, plot: `${yTicks(max)}<div class="ov-plot-inner"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${GRID}${paths}</svg>${annos}${dots}${hits(tips)}</div>` };
  }
  // Stacked columns: parts [{key, color}] per row.
  function stacked(rows, parts, tips) {
    const totals = rows.map((r) => parts.reduce((t, pt) => t + Number(r[pt.key] || 0), 0));
    const max = niceMax(Math.max(0, ...totals));
    const w = 100 / Math.max(1, rows.length);
    const cols = rows.map((r, i) => {
      const segs = parts.map((pt) => { const v = Number(r[pt.key] || 0); return v > 0 ? `<span style="display:block;height:${(v / totals[i] * 100).toFixed(2)}%;background:${pt.color}"></span>` : ""; }).join("");
      return `<span class="ov-col" style="left:${(i * w).toFixed(3)}%;width:${w.toFixed(3)}%" data-tip="${tips[i]}"><span class="ov-col-bar tk-stack" style="height:${(totals[i] / max * 100).toFixed(2)}%">${segs}</span></span>`;
    }).join("");
    return { max, plot: `${yTicks(max)}<div class="ov-plot-inner"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${GRID}</svg><div class="ov-cols">${cols}</div></div>` };
  }
  const swatch = (color, text) => `<span class="ov-legend-item"><span class="ov-key" data-kind="bar" style="background:${color}" aria-hidden="true"></span>${esc(text)}</span>`;
  // Dark console theme, round 2 (owner 2026-11-24): Google's dark palette tones (desaturated for a dark page). Blue = mobile DAU
  // and Android, purple = iOS / App Store, green = installs / Google Play.
  const COLOR = { app: "#8ab4f8", web: "#fcad70", pre: "#81c995", ko: "#c58af9", en: "#81c995", ja: "#fcad70", de: "#9aa0a6", zh: "#ff8bcb" };
  const LANG = { ko: "한국어", en: "영어", ja: "일본어", zh: "중국어(번체)", de: "독일어" };
  const LOCALE_21 = [
    ["ko", "한국어", "1.0.0"], ["en", "영어", "1.0.0"], ["ja", "일본어", "1.0.0"], ["de", "독일어", "1.0.0"],
    ["zh_TW", "중국어(번체)", "1.0.0"], ["fr", "프랑스어", "1.0.0"], ["es", "스페인어", "1.0.0"], ["pt", "포르투갈어", "1.0.0"],
    ["tr", "튀르키예어", "1.0.3"], ["zh_CN", "중국어(간체)", "1.0.3"], ["pl", "폴란드어", "1.0.3"], ["id", "인도네시아어", "1.0.3"],
    ["it", "이탈리아어", "1.0.3"], ["nl", "네덜란드어", "1.0.3"], ["sv", "스웨덴어", "1.0.3"], ["nb", "노르웨이어", "1.0.3"],
    ["th", "태국어", "1.0.3"], ["vi", "베트남어", "1.0.3"], ["uk", "우크라이나어", "1.0.3"], ["ru", "러시아어", "1.0.3"], ["ar", "아랍어", "1.0.3"],
  ];
  const LOCALE_NAME = Object.fromEntries([...LOCALE_21.map(([code, name]) => [code, name]), ["zh", "중국어(번체)"], ["?", "기록 없음 (웹)"]]);

  const card = (title, legend, body, rows, wide, wait) => `<article class="ov-card${wide ? " is-wide" : ""}">
    <header class="ov-card-head"><h3>${esc(title)}</h3><span class="ov-legend">${legend || ""}</span></header>
    <figure class="ov-figure" tabindex="0" aria-label="${esc(title)}"><div class="ov-plot has-y">${body}${wait ? `<p class="ov-wait">${esc(wait)}</p>` : ""}</div>${xAxis(rows)}</figure></article>`;
  const key = (tone, kind, text) => `<span class="ov-legend-item"><span class="ov-key ${tone}" data-kind="${kind}" aria-hidden="true"></span>${esc(text)}</span>`;

  // One number per card: label, the number with its unit, one line of words (a link when there is something to look at).
  function glance(label, value, unit, note, { tone = "", noteTone = "", help = "", href = "" } = {}) {
    const noteHtml = href
      ? `<a class="tk-glance-note" href="${esc(href)}">${esc(note)}</a>`
      : `<p class="tk-glance-note"${noteTone ? ` data-tone="${noteTone}"` : ""}>${esc(note)}</p>`;
    return `<article class="tk-glance-card"${tone ? ` data-tone="${tone}"` : ""} tabindex="0" data-tip="${tip(label, [], help)}" aria-label="${esc(`${label} ${value}${unit} · ${note}`)}">
      <h4 class="tk-glance-label">${esc(label)}</h4><p class="tk-glance-value"><strong>${esc(value)}</strong>${unit ? `<span>${esc(unit)}</span>` : ""}</p>${noteHtml}</article>`;
  }
  // The 7-day window against the 7 days before it, in words.
  function versus(current, previous, unit, goodWhenUp = true) {
    const diff = Number(current || 0) - Number(previous || 0);
    if (!Number.isFinite(diff) || diff === 0) return { note: "그 전 7일과 같음", noteTone: "" };
    const up = diff > 0;
    return { note: `${up ? "▲" : "▼"} 그 전 7일보다 ${num(Math.abs(diff))}${unit} ${up ? "많음" : "적음"}`, noteTone: up === goodWhenUp ? "good" : "bad" };
  }

  function distribution(title, rows, total, nameOf = (k) => k) {
    if (!rows.length) return `<h4>${esc(title)}</h4><p class="overview-drill-note">아직 기록이 없어요</p>`;
    const max = Math.max(1, ...rows.map((r) => Number(r.n || 0)));
    return `<h4>${esc(title)}</h4><ul class="overview-bars">${rows.map((r) => `<li><span class="bar-label">${esc(nameOf(r.key))}</span><span class="bar-track"><span class="bar-fill" style="width:${(r.n / max * 100).toFixed(1)}%"></span></span><span class="bar-value">${esc(num(r.n))}${total ? ` · ${esc(pct(r.n, total))}` : ""}</span></li>`).join("")}</ul>`;
  }

  // 앱 판매 (스토어 보고서): paid downloads per store day from the stores' own reports, beside the in-app 결제. Until a store
  // can be read it says what is missing (Play: the service account's report access; App Store: an API key).
  const STORE_NAME = { google: "Google Play", apple: "App Store" };
  const STORE_WHY = (note) => {
    const n = String(note || "");
    if (n.startsWith("store_permission")) return `연결 대기: Play Console에서 서비스 계정(${n.split(": ")[1] || "play-purchase-verify"})에 보고서 권한 필요`;
    if (n.startsWith("apple_not_configured")) return "연결 대기: App Store Connect API 키(판매 권한) 필요";
    if (n.startsWith("apple_permission")) return "연결 대기: API 키에 판매(Sales) 권한 필요";
    return n ? `불러오지 못함 (${n})` : "아직 불러오지 않음";
  };
  // Owner 2026-11-25 ("애플 신규유저는 그 판매데이터에 기반하지 말고, 신규 ios 유저 닉네임이 생성되면 그걸로 통계잡으면 되잖아 (aos도
  // 마찬가지고) 실제 구매 기록만 보여주고, 아직 갱신되지 않았지만 신규유저가 잡힘으로써 예상치도 추정해볼 수 있고"): 확정 = the stores' own
  // reports only; 새 유저 = accounts that made their nickname from the launch day (store.get v2 new_accounts, per Pacific day);
  // 예상 = a settled day's confirmed sales, else the larger of what the report has so far and that day's new users. A day is
  // settled per report_days (App Store: noon PT the next day, Google Play: three Pacific days later; hexaworld 20261125160000).
  const STORE_PLAT = { apple: "ios", google: "android" };
  const STORE_USER = { apple: "iOS", google: "Android" };
  function storeEstimate(S) {
    const launch = String(S.launch_pt || "");
    const pToday = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
    const todayPt = new Date(Date.UTC(pToday.getFullYear(), pToday.getMonth(), pToday.getDate())).toISOString().slice(0, 10);
    const final = new Set((S.report_days || []).filter((r) => r.final).map((r) => `${r.store}|${r.day}`));
    const conf = new Map(), fresh = new Map();
    for (const r of S.days || []) if (r.day >= launch) conf.set(`${r.store}|${r.day}`, (conf.get(`${r.store}|${r.day}`) || 0) + Number(r.app_units || 0));
    for (const r of S.new_accounts || []) for (const k of ["apple", "google"]) fresh.set(`${k}|${r.day}`, Number(r[STORE_PLAT[k]] || 0));
    const days = [];
    if (launch) for (let d = new Date(`${launch}T00:00:00Z`); d.toISOString().slice(0, 10) <= todayPt; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
    const per = {};
    for (const k of ["apple", "google"]) {
      const e = { confirmed: 0, fresh: 0, estimate: 0, pendingFresh: 0, through: "", firstPending: "", byDay: new Map() };
      for (const d of days) {
        const c = conf.get(`${k}|${d}`) || 0, f = fresh.get(`${k}|${d}`) || 0, done = final.has(`${k}|${d}`);
        const est = done ? c : Math.max(c, f);
        e.confirmed += c; e.fresh += f; e.estimate += est;
        if (!done) { e.pendingFresh += f; if (!e.firstPending) e.firstPending = d; } else if (!e.firstPending) e.through = d;
        e.byDay.set(d, { c, f, done, extra: est - c });
      }
      per[k] = e;
    }
    return { launch, days, per };
  }
  function storeCard(S, period) {
    if (!S) return `<article class="ov-card is-wide tk-store-card"><header class="ov-card-head"><h3>앱 판매 (스토어 보고서)</h3></header><p class="overview-drill-note">스토어 보고서를 불러오지 못했습니다.</p></article>`;
    const sync = new Map((S.sync || []).map((x) => [x.store, x]));
    const E = S.launch_pt ? storeEstimate(S) : null;
    const pdays = (() => { const out = []; const end = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" })); for (let i = period - 1; i >= 0; i--) { const d = new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate() - i)); out.push(d.toISOString().slice(0, 10)); } return out; })();
    const byDay = new Map();
    for (const r of S.days || []) { const e = byDay.get(r.day) || { day: r.day, google: 0, apple: 0, iap: 0 }; e[r.store] += Number(r.app_units || 0); e.iap += Number(r.iap_units || 0); byDay.set(r.day, e); }
    const rows = pdays.map((d) => {
      const r = { ...(byDay.get(d) || { day: d, google: 0, apple: 0, iap: 0 }) };
      const a = E?.per.apple.byDay.get(d), g = E?.per.google.byDay.get(d);
      r.extra = (a?.extra || 0) + (g?.extra || 0); r.ios = a?.f || 0; r.android = g?.f || 0; r.wait = Boolean(E && ((a && !a.done) || (g && !g.done)));
      return r;
    });
    const parts = [{ key: "google", color: COLOR.en, label: "Google Play (확정)" }, { key: "apple", color: COLOR.ko, label: "App Store (확정)" }];
    if (E) parts.push({ key: "extra", color: COLOR.de, label: "예상 (보고서 대기)" });
    const cols = stacked(rows, parts, rows.map((r) => tip(dayLabel(r.day), [["확정 판매", `${num(r.google + r.apple)}건`], ["Google Play", `${num(r.google)}건`], ["App Store", `${num(r.apple)}건`],
      E ? ["새 유저 (닉네임)", `Android ${num(r.android)} · iOS ${num(r.ios)}`] : null, E && r.extra ? ["예상 추가 (보고서 대기)", `${num(r.extra)}건`] : null,
      ["인앱 (스토어 보고서)", `${num(r.iap)}건`]], `스토어 날짜 (미국 태평양 시간)${r.wait ? " · 아직 확정 안 된 날" : ""}`)));
    const at = (x) => (x?.synced_at ? new Date(x.synced_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
    const why = (k) => {
      const x = sync.get(k);
      if (x?.ok) return "";
      return String(x?.note || "").startsWith("store_permission") && k === "google" ? "보고서 연결 대기 (권한 부여됨 11-24, Google 쪽 반영 대기)" : STORE_WHY(x?.note);
    };
    let status;
    if (E) {
      const tile = (k) => {
        const e = E.per[k], x = sync.get(k), w = why(k);
        const conf = w ? `확정 — · ${w}` : `확정 ${num(e.confirmed)}건${e.through ? ` · ${shortDay(e.through)}까지 보고서` : " · 아직 확정된 날 없음"}${at(x) ? ` · ${at(x)} 확인` : ""}`;
        const wait = e.firstPending ? `${shortDay(e.firstPending)}부터 보고서 대기 · 그동안 새 ${STORE_USER[k]} 유저 ${num(e.pendingFresh)}명` : "보고서 모두 확정";
        return `<div data-store="${k}"><dt>${esc(STORE_NAME[k])} 예상</dt><dd><span class="tk-store-est">${esc(num(e.estimate))}건</span><span class="tk-sub">${esc(conf)}</span><span class="tk-sub">${esc(wait)}</span><span class="tk-sub">출시 후 새 ${esc(STORE_USER[k])} 유저 ${esc(num(e.fresh))}명 (닉네임 기준)</span></dd></div>`;
      };
      const A = E.per.apple, G = E.per.google;
      status = tile("apple") + tile("google") + `<div data-store="all"><dt>합계 예상</dt><dd><span class="tk-store-est">${esc(num(A.estimate + G.estimate))}건</span><span class="tk-sub">${esc(`확정 ${num(A.confirmed + G.confirmed)}건 · 새 유저 ${num(A.fresh + G.fresh)}명`)}</span><span class="tk-sub">${esc(`출시(베를린 ${shortDay(new Date(Date.parse(`${E.launch}T00:00:00Z`) + 86400000).toISOString().slice(0, 10))}) 이후`)}</span></dd></div>`;
    } else {
      const last = (store) => (S.days || []).filter((r) => r.store === store).map((r) => r.day).sort().at(-1);
      status = ["google", "apple"].map((k) => {
        const x = sync.get(k);
        const total = Number(S.totals?.[`${k}_app`] || 0);
        const v = x?.ok ? `누적 ${num(total)}건 · ${at(x)} 확인${last(k) ? ` (판매 있는 마지막 날 ${shortDay(last(k))})` : " (아직 판매 기록 없음)"}` : why(k);
        return `<div><dt>${esc(STORE_NAME[k])}</dt><dd>${esc(v)}</dd></div>`;
      }).join("");
    }
    const any = rows.some((r) => r.google + r.apple + r.iap + (r.extra || 0) > 0);  // an all-zero chart says nothing: the tiles above do
    return `<article class="ov-card is-wide tk-store-card">
      <header class="ov-card-head"><h3>앱 판매 (스토어 보고서 + 예상, ${period}일)</h3><span class="ov-legend">${parts.map((p) => swatch(p.color, p.label)).join("")}</span></header>
      <div class="lab-facts tk-more-facts">${status}</div>
      ${any ? `<figure class="ov-figure" tabindex="0" aria-label="날마다 앱 판매"><div class="ov-plot has-y">${cols.plot}</div>${xAxis(rows)}</figure>` : ""}
      <p class="overview-drill-note">${E ? "확정은 스토어 보고서에 잡힌 앱 판매만 셉니다. 새 유저는 출시 뒤 Android·iOS 앱에서 닉네임을 새로 만든 계정입니다 (테스트·심사 계정 제외). App Store는 다음 날 정오(태평양, 베를린 21시)부터, Google Play는 3일 뒤부터 확정으로 봅니다. " : ""}Android는 2026-12-18부터 영구 무료(인앱 + AdMob)로 전환되어 신규 설치는 무료 유입이며, iOS는 유료 앱(기간 할인 별도)입니다. 날짜는 미국 태평양 날짜 기준. 실시간 확인은 Play Console 주문 관리 · App Store Connect 판매 및 추세.</p></article>`;
  }

  // 스토어 평점·리뷰 (owner 2026-11-24 night, long-term operation): App Store stars per storefront (every rating, from the public
  // lookup), the written reviews of both stores (Play keeps about a week), which ones have no reply yet, and where to answer.
  const STAR = (n) => "★★★★★".slice(0, Math.max(0, Math.min(5, n))) + "☆☆☆☆☆".slice(0, 5 - Math.max(0, Math.min(5, n)));
  const REPLY_URL = { apple: "https://appstoreconnect.apple.com/apps/6824972492/distribution/activity/ios/ratingsResponses",
    google: "https://play.google.com/console/u/0/developers/6859298164484039460/app/4975178648682924098/user-feedback/reviews" };
  // Every review opens its store page, answered or not (owner 2026-11-25: "이미 답했더라도, 스토어 리뷰 페이지 진입가능하게"):
  // Play Console opens the review itself (review-details?reviewId=, checked 11-25), App Store Connect its 평가 및 리뷰 list.
  const reviewUrl = (r) => (r.store === "google" && r.review_id
    ? `${REPLY_URL.google.replace(/\/reviews$/, "/review-details")}?reviewId=${encodeURIComponent(r.review_id)}&corpus=PUBLIC_REVIEWS`
    : REPLY_URL[r.store] || REPLY_URL.google);
  // 나라별 (owner 2026-11-24 night: "스토어 별점리뷰 출시국가별로 모아서"): App Store stars per storefront (every storefront in turn,
  // about a day per round), Google Play's country average once its report is readable, and the written reviews per country.
  const REGION = (() => { try { return new Intl.DisplayNames(["ko"], { type: "region" }); } catch (_e) { return null; } })();
  const LANGN = (() => { try { return new Intl.DisplayNames(["ko"], { type: "language" }); } catch (_e) { return null; } })();
  const placeName = (code) => {
    const c = String(code || "");
    if (c.startsWith("lang:")) return `${(LANGN && c.slice(5) !== "?" ? LANGN.of(c.slice(5)) : c.slice(5)) || c.slice(5)} (언어)`;
    try { return (REGION && /^[A-Z]{2}$/.test(c) ? REGION.of(c) : c) || c; } catch (_e) { return c; }
  };
  function countryTable(R) {
    const byC = new Map();
    const row = (c) => { if (!byC.has(c)) byC.set(c, { c }); return byC.get(c); };
    for (const r of R.ratings || []) Object.assign(row(r.country), r.store === "apple" ? { a: r } : { g: r });
    for (const x of R.countries || []) row(x.country).rv = x;
    const rows = [...byC.values()].sort((x, y) => (Number(y.a?.count || 0) - Number(x.a?.count || 0)) || (Number(y.rv?.reviews || 0) - Number(x.rv?.reviews || 0)) || x.c.localeCompare(y.c));
    if (!rows.length) return `<p class="overview-drill-note">나라별 평점이 아직 없습니다. App Store는 나라마다 차례로 확인 중입니다 (지금까지 ${esc(num(R.checked || 0))}개 나라 확인).</p>`;
    const star = (x) => (x && Number(x.average) > 0 ? `★ ${Number(x.average).toFixed(2)}` : "—");
    return `<div class="table-scroll tk-country-table"><table><thead><tr><th>나라</th><th class="tk-num">App Store 평점</th><th class="tk-num">Google Play 평점</th><th class="tk-num">글 리뷰</th><th class="tk-num">답 안 함</th><th>마지막 리뷰</th></tr></thead><tbody>${rows.map((x) => `<tr>
      <td data-label="나라">${esc(placeName(x.c))}<span class="tk-sub">${esc(x.c.replace("lang:", ""))}</span></td>
      <td data-label="App Store 평점" class="tk-num">${esc(star(x.a))}${x.a ? `<span class="tk-sub">${esc(num(x.a.count))}개${Number(x.a.prev_count ?? x.a.count) < Number(x.a.count) ? ` · +${esc(num(Number(x.a.count) - Number(x.a.prev_count)))}` : ""}</span>` : ""}</td>
      <td data-label="Google Play 평점" class="tk-num">${esc(star(x.g))}</td>
      <td data-label="글 리뷰" class="tk-num">${x.rv ? `${esc(num(x.rv.reviews))}<span class="tk-sub">★ ${esc(Number(x.rv.average).toFixed(1))}</span>` : "—"}</td>
      <td data-label="답 안 함" class="tk-num">${x.rv ? esc(num(x.rv.unanswered)) : "—"}</td>
      <td data-label="마지막 리뷰">${x.rv?.last_at ? esc(new Date(x.rv.last_at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })) : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="overview-drill-note">App Store는 별점만 준 것까지 포함한 나라별 공개 값이고, 나라마다 차례로 확인합니다 (지금까지 ${esc(num(R.checked || 0))}개 나라 확인, 하루쯤에 한 바퀴). Google Play 나라별 평점은 Play 보고서 권한이 반영되면 채워집니다. 글 리뷰는 App Store는 리뷰를 쓴 나라, Google Play는 리뷰 언어(지역이 붙어 있으면 그 지역)로 묶습니다.</p>`;
  }

  function reviewsCard(R) {
    if (!R) return "";
    const ratings = (R.ratings || []).filter((r) => r.store === "apple");
    const n = ratings.reduce((t, r) => t + Number(r.count || 0), 0);
    const avg = n > 0 ? ratings.reduce((t, r) => t + Number(r.average || 0) * Number(r.count || 0), 0) / n : null;
    const grew = ratings.reduce((t, r) => t + Math.max(0, Number(r.count || 0) - Number(r.prev_count ?? r.count ?? 0)), 0);
    const stat = (store) => (R.stats || []).find((x) => x.store === store) || null;
    const g = stat("google"), a = stat("apple");
    const top = ratings.filter((r) => Number(r.count) > 0).slice(0, 3).map((r) => `${placeName(r.country)} ${Number(r.average).toFixed(1)} (${num(r.count)})`).join(" · ");
    const facts = [
      ["App Store 평점", avg === null ? "아직 평점 없음" : `${avg.toFixed(2)} · ${num(n)}개${grew ? ` (어제보다 +${num(grew)})` : ""}`],
      ["평점 있는 나라", top ? `${num(ratings.filter((r) => Number(r.count) > 0).length)}개 · ${top}` : "아직 없음"],
      ["리뷰 (글)", `App Store ${num(a?.reviews || 0)} · Google Play ${num(g?.reviews || 0)}`],
      ["답 안 한 리뷰", `${num(Number(a?.unanswered || 0) + Number(g?.unanswered || 0))}개`],
    ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    const list = (R.reviews || []).slice(0, 6).map((r) => {
      const where = [r.store === "apple" ? "App Store" : "Google Play", r.territory ? placeName(r.territory) : r.lang ? placeName(`lang:${String(r.lang).split("_")[0]}`) : "", r.app_version, new Date(r.created_at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" })].filter(Boolean).join(" · ");
      return `<li class="tk-review"><div class="tk-review-head"><span class="tk-review-stars" aria-label="별 ${esc(r.rating)}개" data-low="${Number(r.rating) <= 2}">${esc(STAR(Number(r.rating)))}</span>
        <span class="tk-sub">${esc(where)}</span>${r.reply ? '<span class="tk-badge" data-tone="good">답함</span>' : ""}<a class="tk-badge" data-tone="${r.reply ? "quiet" : "watch"}" href="${esc(reviewUrl(r))}" target="_blank" rel="noopener noreferrer">${r.reply ? "스토어에서 보기" : "답하기"}</a></div>
        ${r.title ? `<strong>${esc(r.title)}</strong>` : ""}<p>${esc(r.body || "(내용 없음)")}</p></li>`;
    }).join("");
    const sync = (R.sync || []).filter((x) => !x.ok).map((x) => `${x.store.startsWith("apple") ? "App Store" : "Google Play"} 리뷰를 불러오지 못함 (${x.note || "—"})`).join(" · ");
    return `<article class="ov-card is-wide tk-reviews-card">
      <header class="ov-card-head"><h3>스토어 평점 · 리뷰</h3><span class="ov-legend"><a href="${REPLY_URL.apple}" target="_blank" rel="noopener noreferrer">App Store Connect</a> · <a href="${REPLY_URL.google}" target="_blank" rel="noopener noreferrer">Play Console</a></span></header>
      <div class="lab-facts tk-more-facts">${facts}</div>
      <h4 class="tk-card-sub">나라별</h4>
      ${countryTable(R)}
      <h4 class="tk-card-sub">최근 리뷰</h4>
      ${list ? `<ul class="tk-review-list">${list}</ul>` : '<p class="overview-drill-note">아직 글로 쓴 리뷰가 없습니다.</p>'}
      <p class="overview-drill-note">리뷰는 글이 있는 것만 오며, Google Play는 최근 약 1주일 것만 API로 받습니다. 리뷰와 답은 15분마다, 새로 집계를 누르면 바로 새로 읽습니다.${sync ? ` ${esc(sync)}.` : ""}</p></article>`;
  }

  function renderLocaleRoi(data) {
    const host = byId("tenkeyOverviewLocaleRoi");
    if (!host) return;
    const raw = data?.locale_roi || data?.lang_roi || data?.locales_roi;
    const roiMap = new Map();
    if (Array.isArray(raw)) {
      for (const r of raw) {
        const k = String(r?.locale || r?.lang || r?.key || "");
        if (k) roiMap.set(k, r);
      }
    } else if (raw && typeof raw === "object") {
      for (const [k, r] of Object.entries(raw)) if (r && typeof r === "object") roiMap.set(k, r);
    }
    const lang30 = new Map((data?.langs || []).map((r) => [String(r.key || ""), Number(r.n || 0)]));
    const hasRoi = roiMap.size > 0;
    const rateText = (pctVal, rateVal, numVal, denVal) => {
      if (pctVal != null && Number.isFinite(Number(pctVal))) return `${Number(pctVal).toFixed(1)}%`;
      if (rateVal != null && Number.isFinite(Number(rateVal))) {
        const v = Number(rateVal);
        return `${(v > 0 && v <= 1 ? v * 100 : v).toFixed(1)}%`;
      }
      if (numVal != null && Number(denVal) > 0) return `${(Number(numVal) / Number(denVal) * 100).toFixed(1)}%`;
      return "—";
    };
    const arpuText = (r) => {
      if (r?.arpu_eur != null && Number.isFinite(Number(r.arpu_eur))) return `€${Number(r.arpu_eur).toFixed(2)}`;
      if (r?.arpu != null && Number.isFinite(Number(r.arpu))) {
        const sym = r.currency === "KRW" ? "₩" : r.currency === "USD" ? "$" : "€";
        return `${sym}${Number(r.arpu).toFixed(r.currency === "KRW" ? 0 : 2)}`;
      }
      const rev = r?.revenue_eur ?? r?.revenue;
      if (rev != null && Number(r?.dau || r?.users) > 0) return `€${(Number(rev) / Number(r.dau || r.users)).toFixed(2)}`;
      return "—";
    };
    const merged = LOCALE_21.map(([code, label, since]) => {
      const r = roiMap.get(code) || {};
      const devs30 = lang30.get(code) || 0;
      const dau = r.dau ?? r.users ?? null;
      return {
        code, label, since, devs30, dau,
        payers: Number(r.payers || 0),
        revenueEur: Number(r.revenue_eur || 0),
        crashes: Number(r.crashes || 0),
        crashEvents: Number(r.crash_events || 0),
        d1: rateText(r.d1_pct, r.d1_rate, r.d1, dau),
        d7: rateText(r.d7_pct, r.d7_rate, r.d7, dau),
        pay: rateText(r.paying_pct, r.paying_rate ?? r.pay_rate, r.payers, dau),
        arpu: arpuText(r),
        crash: rateText(r.crash_pct, r.crash_rate, r.crashes, dau),
      };
    }).sort((a, b) => (Number(b.dau || 0) - Number(a.dau || 0)) || (b.devs30 - a.devs30));
    const observed = merged.filter((m) => (m.dau || 0) > 0 || m.devs30 > 0).length;
    const rowsHtml = merged.map((m) => `<tr>
      <td data-label="언어"><strong>${esc(m.label)}</strong> <span class="tk-sub"><code>${esc(m.code)}</code></span></td>
      <td data-label="DAU / 기기" class="tk-num">${m.dau != null ? esc(num(m.dau)) : m.devs30 > 0 ? `${esc(num(m.devs30))} <span class="tk-sub">(30일 기기)</span>` : "—"}</td>
      <td data-label="D1 잔존" class="tk-num">${esc(m.d1)}</td>
      <td data-label="D7 잔존" class="tk-num">${esc(m.d7)}</td>
      <td data-label="과금 전환율" class="tk-num">${esc(m.pay)}${m.payers > 0 ? `<span class="tk-sub">${esc(num(m.payers))}명</span>` : ""}</td>
      <td data-label="ARPU" class="tk-num">${esc(m.arpu)}${m.revenueEur > 0 ? `<span class="tk-sub">${esc(fmtEur(m.revenueEur))}</span>` : ""}</td>
      <td data-label="이슈발생률" class="tk-num">${esc(m.crash)}${m.crashEvents > 0 ? `<span class="tk-sub">${esc(num(m.crashes))}기기 · ${esc(num(m.crashEvents))}건</span>` : ""}</td>
    </tr>`).join("");
    const roiDays = Number(state.data?.days || 90);
    host.innerHTML = `<header class="ov-card-head"><h3 id="tenkeyLocaleRoiTitle">21개 언어별 구매력 ROI</h3><span class="tk-badge" data-tone="${hasRoi ? "good" : "quiet"}">${hasRoi ? `라이브 · 최근 ${esc(num(roiDays))}일` : "집계 대기"}</span></header>
      <p class="overview-drill-note">${hasRoi ? `총 21개 지원 언어 중 ${esc(num(observed))}개 언어에서 활동이 관측되었습니다 (최근 ${esc(num(roiDays))}일 활성 기기·확정 코호트 기준).` : `총 21개 지원 언어 중 현재 30일 기기 분포 기준 ${esc(num(observed))}개 언어 관측됨 · DAU·D1/D7 잔존·과금 전환율·ARPU·이슈발생률은 서버 집계 데이터가 쌓이면 자동 표시됩니다.`}</p>
      <div class="table-scroll tk-stack"><table><thead><tr><th>언어</th><th class="tk-num">${esc(num(roiDays))}일 활성 / 기기</th><th class="tk-num">D1 잔존</th><th class="tk-num">D7 잔존</th><th class="tk-num">과금 전환율</th><th class="tk-num">ARPU</th><th class="tk-num">이슈발생률</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
  }

  function render(data) {
    const all = data.series || [];
    const rows = all.slice(-state.period);
    const noSignal = state.platform !== "web_itch" && Number(data.new_installs?.all || 0) === 0;  // web: its own numbers only
    const waiting = noSignal ? "앱이 접속 신호를 보내면 채워져요" : "";
    const active = data.active || {};
    const runs = data.runs || {};
    const fresh = data.new_installs || {};
    const ret = data.retention || {};
    const totals = data.totals || {};
    const retRate = (r) => (r && Number(r.cohort) > 0 ? String(Math.round(Number(r.back) / Number(r.cohort) * 1000) / 10) : "—");
    const retRow = (r) => (r && Number(r.cohort) > 0 ? `${pct(r.back, r.cohort)} (${num(r.back)}/${num(r.cohort)}명)` : "아직 셀 수 없음");
    const week = (k) => sum(all, k, 7);
    const weekBefore = (k) => sum(all.slice(0, -7), k, 7);
    const crashes = Number(totals.crash_times_24h || 0);
    const anyPlatform = state.platform ? " (플랫폼 구분 없음)" : "";
    const seen = data.server?.seen || {};
    const played = data.server?.played || {};
    const web = state.platform === "web_itch";  // itch has no accounts: the game server's people are never web visits
    const webActive = (k) => Number(state.web?.active?.[k] || 0);
    // Owner 2026-11-03: itch players sign in too, so in 전체 the people are the accounts the game server saw (app + itch,
    // one per person); the pings stay for the Android / iOS filters. Anonymous itch page loads are shown apart as visits.
    const platFiltered = state.platform === "android" || state.platform === "ios";
    const dauDays = new Map((state.dau?.days || []).map((d) => [String(d.day), d]));
    const opened = (k) => {
      if (web) return Number(active[k] || 0);
      if (platFiltered) {
        // Platform-filtered view must NEVER fall back to unfiltered all-platform `seen[k]`!
        const dList = state.dau?.days || [];
        if (dList.length && (k === "d1" || k === "d1_prev")) {
          const row = k === "d1" ? dList.at(-1) : dList.at(-2);
          if (row && Object.hasOwn(row, state.platform)) return Number(row[state.platform] || 0);
        }
        return noSignal ? Number(seen[k] || 0) : Number(active[k] || 0);
      }
      return !state.platform && state.web ? Number(seen[k] || 0) : Math.max(Number(active[k] || 0), Number(seen[k] || 0));
    };
    const newToday = Number(all.at(-1)?.new_accounts || 0);
    const newYesterday = Number(all.at(-2)?.new_accounts || 0);
    const OPENED_HELP = "게임 서버가 본 사람(로그인·진행 저장·기록 전송, 앱·웹 합산)과 앱이 하루 한 번 보내는 접속 신호 중 큰 쪽. 같은 사람은 한 번만 셉니다.";
    // Each day: people (the larger of the ping and the game server) and the players that existed by the end of it.
    const serverDays = new Map((data.server?.days || []).map((d) => [String(d.day), d]));
    // The mobile view (owner 2026-11-24) needs the web numbers (to take itch out of runs and installs) and the account DAU. Without
    // them the page keeps the plain four-card layout. people = mobile accounts (Android + iOS), players = mobile accounts so far.
    const W = !state.platform && state.web && state.dau ? state.web : null;
    const webDays = new Map((W?.series || []).map((d) => [String(d.day), d]));
    const P = state.pulse;
    const psToday = P?.platform_split?.today || null;
    const psWin = P?.platform_split?.windows || null;
    const psDays = new Map((P?.platform_split?.days || []).map((d) => [String(d.day), d]));
    const daily = all.map((r) => {
      const srv = serverDays.get(String(r.day)) || {};
      const w = webDays.get(String(r.day)) || {};
      const dp = dauDays.get(String(r.day)) || {};
      const ps = psDays.get(String(r.day)) || null;
      const mobile = Object.hasOwn(dp, "mobile") ? Number(dp.mobile || 0) : Number(dp.android || 0) + Number(dp.ios || 0);
      const platPeople = platFiltered
        ? (Object.hasOwn(dp, state.platform) ? Number(dp[state.platform] || 0) : (noSignal ? Number(srv.active || 0) : Number(r.dau || 0)))
        : (web ? Number(r.dau || 0) : W ? mobile : Math.max(Number(r.dau || 0), Number(srv.active || 0)));
      const appNew = ps && Object.hasOwn(ps, "installs_android")
        ? Number(ps.installs_android || 0) + Number(ps.installs_ios || 0)
        : Math.max(0, Number(r.new_installs || 0) - Number(w.new_installs || 0));
      const appRuns = ps && Object.hasOwn(ps, "runs_android")
        ? Number(ps.runs_android || 0) + Number(ps.runs_ios || 0)
        : Math.max(0, Number(r.runs || 0) - Number(w.runs || 0));
      return { ...r, people: platPeople,
        players: W ? Number(dp.players_mobile || 0) : platFiltered ? (noSignal ? Number(srv.players || 0) : Number(r.dau || 0)) : Number(srv.players || 0),
        dau_itch: Number(dp.web_itch || 0), dau_android: Number(dp.android || 0), dau_ios: Number(dp.ios || 0), dau_other: Number(dp.other || 0),
        new_mobile: Number(dp.new_app || 0), players_itch: Number(dp.players_itch || 0),
        launch: Number(dp.mobile_launch || 0), tester: Number(dp.mobile_tester || 0), players_launch: Number(dp.players_launch || 0),
        u7_launch: Number(dp.u7_launch || 0), u7_mobile: Number(dp.u7_mobile || 0),
        has_ret7: Object.hasOwn(dp, "prev7_launch"),
        prev7_launch: Number(dp.prev7_launch || 0), ret7_launch: Number(dp.ret7_launch || 0),
        new_launch: Object.hasOwn(dp, "new_launch") ? Number(dp.new_launch || 0) : Number(dp.new_app || 0),
        ret_launch: Number(dp.ret_launch || 0),
        prev7_mobile: Number(dp.prev7_mobile || 0), ret7_mobile: Number(dp.ret7_mobile || 0),
        visits: Number(w.dau || 0), app_new: appNew, web_runs: Number(w.runs || 0), app_runs: appRuns };
    });
    const shareBase = (r) => (W && r.has_ret7 ? r.prev7_mobile : W && r.u7_mobile > 0 ? r.u7_mobile : r.players);
    const shareNum = (r) => (W && r.has_ret7 ? r.ret7_mobile : r.people);
    const share = (r) => { const b = shareBase(r); return b > 0 ? Math.round(Math.min(shareNum(r), b) / b * 100) : null; };
    // Launch view (owner 2026-12-26): existing mobile users from the prior 7 days returning on that day (strictly excluding same-day new installs, web demos & pre-launch testers).
    const launchDay = String(state.dau?.launch_day || "");
    const launched = (r) => W && launchDay && String(r.day) >= launchDay;
    const launchBase = (r) => (r.has_ret7 ? r.prev7_launch : (r.u7_launch > 0 ? r.u7_launch : r.players_launch));
    const launchNum = (r) => (r.has_ret7 ? r.ret7_launch : r.launch);
    const launchShare = (r) => { const b = launchBase(r); return b > 0 ? Math.round(Math.min(launchNum(r), b) / b * 100) : null; };

    byId("tenkeyOverviewNotice").hidden = !noSignal && !web;
    byId("tenkeyOverviewNotice").textContent = web ? "웹(itch)은 게임 페이지를 열 때마다 새 익명 번호를 씁니다. 그래서 ‘앱을 연 사람’은 방문 수, ‘새로 설치’는 새 방문 수입니다. ‘다음 날 다시 온 비율’만은 게임 서버에 로그인한 itch 계정으로 셉니다. 판 수는 판마다 오는 기록으로 셉니다."
      : noSignal ? "지금 테스트 빌드는 하루 접속 신호를 보내지 않아요. 그래서 사람 수는 게임 서버 기록(로그인·진행 저장·기록 전송)으로 셉니다. 설치 수와 판 수는 신호를 보내는 새 빌드가 나가면 채워집니다." : "";
    const todayRow = daily.at(-1) || {};
    const yRow = daily.at(-2) || {};
    renderMorningBriefing(data, todayRow, yRow);
    const MOBILE_HELP = "모바일 앱(Android·iOS)에서 게임 서버가 본 계정 수 (로그인·진행 저장·기록 전송, 한 사람 한 번). 플랫폼은 그날 보낸 판, 없으면 평소 판, 그것도 없으면 로그인한 기기(앱인지 브라우저인지)로 정합니다. 웹(itch.io·Nekoland·GamePix)은 아래 ‘웹’ 칸에 따로 있습니다.";
    // 다음 날 다시 온 비율 without a "전체" frame (a platform filter, or the itch numbers failed to load). Owner 2026-11-12: the install
    // ping's id is new on every itch page load, so it read 0 %. The accounts the game server saw are used instead: of the accounts first
    // seen in the 7 days up to yesterday, how many came back the next day (server admin_dau: new_* / back_*; android / ios split from v2).
    function returnCard() {
      const help = "처음 들어온 계정 가운데 바로 다음 날 다시 들어온 비율 (게임 서버 로그인 기록 기준, 어제까지 7일). 7일 뒤·30일 뒤 비율은 ‘그래프 더 보기’에 있습니다.";
      const days = state.dau?.days || [];
      if (days.length) {
        const split = Object.hasOwn(days[days.length - 1], "new_android");
        const groups = state.platform === "web_itch" ? ["itch"] : state.platform === "android" ? [split ? "android" : "app"] : state.platform === "ios" ? [split ? "ios" : "app"] : ["itch", "app", "other"];
        let n = 0, k = 0;
        for (let back = 1; back <= 7; back++) for (const g of groups) { n += Number(days[days.length - 1 - back]?.[`new_${g}`] || 0); k += Number(days[days.length - 1 - back]?.[`back_${g}`] || 0); }
        const tail = !split && (state.platform === "android" || state.platform === "ios") ? " · Android+iOS 합계" : "";
        return glance("다음 날 다시 온 비율", n > 0 ? String(Math.round(k / n * 1000) / 10) : "—", n > 0 ? "%" : "", n > 0 ? `어제까지 7일 새 계정 ${num(n)}명 중 ${num(k)}명${tail}` : "어제까지 7일 동안 처음 들어온 계정이 없음", { help });
      }
      return glance("다음 날 다시 온 비율", web ? "—" : retRate(ret.d1), !web && Number(ret.d1?.cohort) > 0 ? "%" : "",
        web ? "계정 기록을 불러오지 못함 (익명 번호는 방문마다 바뀌어 셀 수 없음)" : Number(ret.d1?.cohort) > 0 ? `설치한 ${num(ret.d1.cohort)}명 중 ${num(ret.d1.back)}명` : noSignal ? "새 빌드부터 셈" : "아직 셀 수 없음 (설치 이틀 뒤부터)",
        { help: "2~8일 전에 설치한 기기 가운데 설치한 다음 날 앱을 다시 연 비율. 7일 뒤·30일 뒤 비율은 ‘그래프 더 보기’에 있습니다." });
    }
    if (W) {
      const cAos = Number(psToday?.crashes_24h_android ?? 0), cIos = Number(psToday?.crashes_24h_ios ?? 0);
      const hasOpenSplit = psToday && Object.hasOwn(psToday, "crashes_24h_open_android");
      const openAos = hasOpenSplit ? Number(psToday.crashes_24h_open_android ?? 0) : cAos;
      const openIos = hasOpenSplit ? Number(psToday.crashes_24h_open_ios ?? 0) : cIos;
      const openCrashes = hasOpenSplit ? (openAos + openIos) : crashes;
      const hasCritSplit = psToday && Object.hasOwn(psToday, "crashes_24h_crit_open_android");
      const openCrit = hasCritSplit ? (Number(psToday.crashes_24h_crit_open_android ?? 0) + Number(psToday.crashes_24h_crit_open_ios ?? 0)) : 0;
      const nextAos = hasOpenSplit ? Number(psToday.crashes_24h_next_build_android ?? 0) : 0;
      const nextIos = hasOpenSplit ? Number(psToday.crashes_24h_next_build_ios ?? 0) : 0;
      const nextCrashes = nextAos + nextIos;
      const fixedCrashes = hasOpenSplit ? (Number(psToday.crashes_24h_fixed_android ?? 0) + Number(psToday.crashes_24h_fixed_ios ?? 0)) : 0;
      const instAos = Number(psToday?.installs_android ?? 0), instIos = Number(psToday?.installs_ios ?? 0);
      const runAos = Number(psToday?.runs_android ?? 0), runIos = Number(psToday?.runs_ios ?? 0);
      const crashCard = !hasCritSplit && openCrashes > 0
        ? glance("이슈발생 (24시간)", num(openCrashes), "건", "이슈함에서 확인 →",
            { tone: "risk", href: "#/tenkey-issues", help: `최근 24시간 미해결 이슈발생 ${num(openCrashes)}건 (치명/일반 분류 대기).` })
        : openCrit > 0
          ? glance("이슈발생 (24시간 · Critical)", num(openCrashes), "건",
              psToday ? `실제 크래시 ${num(openCrit)}건 · AOS ${num(openAos)} · iOS ${num(openIos)} · 이슈함 →` : "이슈함에서 확인 →",
              { tone: "risk", href: "#/tenkey-issues", help: `최근 24시간 실제 크래시(앱 강제종료) ${num(openCrit)}건 포함 미해결 이슈발생.` })
          : openCrashes > 0
            ? glance("이슈발생 (24시간 · 크래시 0)", num(openCrashes), "건",
                psToday ? `AOS ${num(openAos)} · iOS ${num(openIos)} (멈춤·오류) · 이슈함 →` : "이슈함에서 확인 →",
                { tone: "watch", href: "#/tenkey-issues", help: `실제 앱 크래시 0건. 비치명적 스크립트 오류·일시 멈춤 후 재개 ${num(openCrashes)}건.` })
          : nextCrashes > 0
            ? glance("이슈발생 (24시간 · 크래시 0)", "0", "건",
                `구빌드 ${num(nextCrashes)}건 다음 빌드 해결 (AOS ${num(nextAos)} · iOS ${num(nextIos)}) · 이슈함 →`,
                { tone: "good", href: "#/tenkey-issues", help: `최근 24시간 실제 앱 크래시 0건 · 신규 미해결 0건. 구빌드 보고 ${num(nextCrashes)}건은 모두 다음 빌드에서 해결 반영됨.` })
          : fixedCrashes > 0
            ? glance("이슈발생 (24시간)", "0", "건", `구빌드 ${num(fixedCrashes)}건 해결됨 · 이슈함 →`,
                { tone: "good", href: "#/tenkey-issues", help: `최근 24시간 신규 미해결 이슈발생 0건 (구빌드 해결 ${num(fixedCrashes)}건).` })
            : glance("이슈발생 (24시간)", "0", "건", psToday ? "AOS 0 · iOS 0" : "없음", { tone: "good", help: "최근 24시간의 이슈발생·멈춤·오류 보고 (Android 0 · iOS 0)." });
      byId("tenkeyGlanceToday").classList.remove("is-5");
      byId("tenkeyGlanceToday").innerHTML = [
        glance("모바일 DAU", num(todayRow.people), "명", `AOS ${num(todayRow.dau_android)} · iOS ${num(todayRow.dau_ios)} (어제 ${num(yRow.people)})`,
          { help: `오늘 ${MOBILE_HELP} 출시 후 ${num(todayRow.launch)}명 · 테스터 ${num(todayRow.tester)}명. Android ${num(todayRow.dau_android)} · iOS ${num(todayRow.dau_ios)}.` }),
        glance("새로 설치 (앱)", num(todayRow.app_new), "명", psToday ? `AOS ${num(instAos)} · iOS ${num(instIos)} (어제 ${num(yRow.app_new)})` : `어제 하루 ${num(yRow.app_new)}명 · 판매 수 아님`,
          { help: `Android·iOS 앱이 그 기기에서 처음 접속 신호를 보낸 날 기준 (itch 방문 제외). 오늘 Android ${num(instAos)} · iOS ${num(instIos)}. 실제 판매는 아래 스토어 보고서.` }),
        glance("플레이 (앱)", num(todayRow.app_runs), "판", psToday ? `AOS ${num(runAos)} · iOS ${num(runIos)} (어제 ${num(yRow.app_runs)})` : `어제 하루 ${num(yRow.app_runs)}판`,
          { help: `Android·iOS 앱의 판 수. 오늘 Android ${num(runAos)}판 · iOS ${num(runIos)}판. itch 판은 제외.` }),
        crashCard,
      ].join("");
    } else {
      const pKey = state.platform === "android" ? "android" : state.platform === "ios" ? "ios" : "";
      const hasOpenSplit = Boolean(pKey && psToday && Object.hasOwn(psToday, `crashes_24h_open_${pKey}`));
      const hasCritSplit = Boolean(pKey && psToday && Object.hasOwn(psToday, `crashes_24h_crit_open_${pKey}`));
      const pCrash = hasOpenSplit ? Number(psToday[`crashes_24h_open_${pKey}`] ?? 0) : (pKey && psToday ? Number(psToday[`crashes_24h_${pKey}`] ?? crashes) : crashes);
      const pCrit = hasCritSplit ? Number(psToday[`crashes_24h_crit_open_${pKey}`] ?? 0) : 0;
      const pNext = hasOpenSplit ? Number(psToday[`crashes_24h_next_build_${pKey}`] ?? 0) : 0;
      const crashScope = pKey && psToday ? "" : anyPlatform;
      byId("tenkeyGlanceToday").classList.remove("is-5");
      byId("tenkeyGlanceToday").innerHTML = [
        glance("앱을 연 사람", num(opened("d1")), "명", `어제 하루 ${num(opened("d1_prev"))}명${platFiltered ? "" : anyPlatform}`,
          { help: `오늘 게임에 들어온 사람. ${OPENED_HELP} 오늘은 아직 끝나지 않은 날이라 어제 하루 전체와 나란히만 보여 줍니다.` }),
        noSignal
          ? glance("새 플레이어", num(newToday), "명", `어제 하루 ${num(newYesterday)}명${anyPlatform}`,
            { help: "오늘 게임 서버에 처음 들어온 사람 (새 계정). 설치 수는 접속 신호를 보내는 새 빌드부터 셉니다." })
          : glance("새로 설치", num(fresh.d1), "명", `어제 하루 ${num(fresh.d1_prev)}명`,
            { help: "이 기기에서 처음 신호를 받은 날 기준. 앱을 지우고 다시 깔면 새 설치로 셉니다." }),
        noSignal
          ? glance("기록을 올린 사람", num(played.d1), "명", "판 수는 새 빌드부터 셈",
            { help: "오늘 이번 주 자기 최고 기록을 넘겨 서버에 기록을 올린 사람. 게임은 최고 기록을 넘긴 판만 서버에 보냅니다. 몇 판 했는지는 접속 신호를 보내는 새 빌드부터 셉니다." })
          : glance("플레이", num(runs.d1), "판", `어제 하루 ${num(runs.d1_prev)}판`,
            { help: "기기·날마다 앱이 알려준 판 수의 증가분(열 때 값과 닫을 때 값의 차이)과 판마다 오는 기록 중 큰 쪽. 웹(itch)은 판마다 오는 기록으로 셉니다." }),
        !hasCritSplit && pCrash > 0
          ? glance("이슈발생 (최근 24시간)", num(pCrash), "건", `이슈함${crashScope} →`,
            { tone: "risk", href: "#/tenkey-issues", help: `최근 24시간 이슈발생 ${num(pCrash)}건 (치명/일반 분류 정보 없음).` })
          : pCrit > 0
            ? glance("이슈발생 (최근 24시간 · Critical)", num(pCrash), "건", `실제 크래시 ${num(pCrit)}건 · 이슈함${crashScope} →`,
              { tone: "risk", href: "#/tenkey-issues", help: `최근 24시간 실제 크래시 ${num(pCrit)}건 포함 미해결 이슈발생.` })
            : pCrash > 0
              ? glance("이슈발생 (최근 24시간 · 크래시 0)", num(pCrash), "건", `멈춤·오류 · 이슈함${crashScope} →`,
                { tone: "watch", href: "#/tenkey-issues", help: "실제 앱 크래시 0건. 비치명적 스크립트 오류·일시 멈춤 후 재개 보고." })
              : pNext > 0
                ? glance("이슈발생 (최근 24시간 · 크래시 0)", "0", "건", `구빌드 ${num(pNext)}건 다음 빌드 해결 · 이슈함 →`,
                  { tone: "good", href: "#/tenkey-issues", help: `최근 24시간 실제 크래시 0건 · 구빌드 보고 ${num(pNext)}건은 다음 빌드에서 해결 예정.` })
                : glance("이슈발생 (최근 24시간)", "0", "건", `없음${crashScope}`, { tone: "good", help: "최근 24시간의 이슈발생·멈춤·오류 보고 (같은 오류 합산)." }),
      ].join("");
    }
    const peopleWeek = versus(opened("d7"), opened("d7_prev"), "명");
    const installWeek = noSignal ? versus(week("new_accounts"), weekBefore("new_accounts"), "명") : versus(fresh.d7, fresh.d7_prev, "명");
    const buyWeek = versus(week("purchases"), weekBefore("purchases"), "건");
    if (W) {
      // Owner 2026-11-03: 1일 / 3일 / 7일 show exactly that window (today included), each against the N days just before it.
      const N = state.compare === "d3" ? 3 : state.compare === "w" ? 7 : 1;
      const dauRows = state.dau?.days || [];
      const at = (back, key) => Number(dauRows[dauRows.length - 1 - back]?.[key] || 0);
      const vs = (cur, prev, unit) => {
        const diff = Number(cur || 0) - Number(prev || 0);
        if (!diff) return { note: `앞 ${N}일과 같음`, noteTone: "" };
        return { note: `${diff > 0 ? "▲" : "▼"} 앞 ${N}일보다 ${num(Math.abs(diff))}${unit} ${diff > 0 ? "많음" : "적음"}`, noteTone: diff > 0 ? "good" : "bad" };
      };
      const sumN = (rows, key, back) => rows.slice(Math.max(0, rows.length - back - N), rows.length - back).reduce((t, r) => t + Number(r[key] || 0), 0);
      const mobileUniq = (back) => (N === 1 ? at(back, "mobile") || at(back, "android") + at(back, "ios") : at(back, N === 3 ? "u3_mobile" : "u7_mobile"));
      const players = mobileUniq(0), playersPrev = mobileUniq(N);
      const installs = sumN(daily, "app_new", 0), installsPrev = sumN(daily, "app_new", N);
      const buys = sumN(all, "purchases", 0), buysPrev = sumN(all, "purchases", N);
      // Next-day return: accounts first seen in the N days ending yesterday, and how many came back the day after.
      const cohort = (back, grp) => {
        let n = 0, k = 0;
        for (let i = 1 + back; i <= N + back; i++) { n += at(i, `new_${grp}`); k += at(i, `back_${grp}`); }
        return { n, k };
      };
      const split = Object.hasOwn(dauRows.at(-1) || {}, "new_android");
      const grp = { app: cohort(0, "app"), itch: cohort(0, "itch"), android: split ? cohort(0, "android") : null, ios: split ? cohort(0, "ios") : null };
      const prevApp = cohort(N, "app");
      const rate = (c) => (c.n > 0 ? Math.round(c.k / c.n * 1000) / 10 : null);
      const part = (label, c) => `${label} ${c.n > 0 ? `${rate(c)}% (${num(c.k)}/${num(c.n)})` : "—"}`;
      const span = N === 1 ? "어제" : `${N}일 동안 (어제까지)`;
      byId("tenkeyGlanceWeekTitle").textContent = `최근 ${N}일`;
      const sub = byId("tenkeyGlanceWeekTitle").nextElementSibling;
      if (sub) sub.textContent = `오늘 포함 · 모바일(AOS · iOS 구분) · 화살표는 바로 앞 ${N}일과 비교`;
      const pc = vs(players, playersPrev, "명"), ic = vs(installs, installsPrev, "명"), bc = vs(buys, buysPrev, "건");
      const wKey = N === 1 ? "d1" : N === 3 ? "d3" : "d7";
      const pw = psWin?.[wKey] || null;
      const splitLine = (a, i, base) => (pw ? `AOS ${num(a)} · iOS ${num(i)} · ${base.replace(/^앞 \d+일보다 /, "")}` : base);
      byId("tenkeyGlanceWeek").classList.remove("is-5");
      byId("tenkeyGlanceWeek").innerHTML = [
        glance(`모바일 플레이어 (${N}일)`, num(players), "명", splitLine(pw?.players_android ?? todayRow.dau_android, pw?.players_ios ?? todayRow.dau_ios, pc.note), { noteTone: pc.noteTone, help: `최근 ${N}일(오늘 포함) 동안 ${MOBILE_HELP} Android ${num(pw?.players_android ?? 0)}명 · iOS ${num(pw?.players_ios ?? 0)}명 · 앞 ${N}일: ${num(playersPrev)}명.` }),
        glance("새로 설치 (앱)", num(installs), "명", splitLine(pw?.installs_android, pw?.installs_ios, ic.note), { noteTone: ic.noteTone, help: `최근 ${N}일(오늘 포함) Android·iOS 앱 첫 접속 기기. Android ${num(pw?.installs_android ?? 0)}명 · iOS ${num(pw?.installs_ios ?? 0)}명 · 앞 ${N}일: ${num(installsPrev)}명.` }),
        glance("인앱 결제", num(buys), "건", splitLine(pw?.purchases_android, pw?.purchases_ios, bc.note), { noteTone: bc.noteTone, help: `최근 ${N}일 스토어 확인 인앱 구매 (환불·테스트 제외). Android ${num(pw?.purchases_android ?? 0)}건 · iOS ${num(pw?.purchases_ios ?? 0)}건 · 앞 ${N}일: ${num(buysPrev)}건.` }),
        glance("다음 날 다시 온 비율", rate(grp.app) === null ? "—" : String(rate(grp.app)), rate(grp.app) === null ? "" : "%",
          split ? `${part("AOS", grp.android)} · ${part("iOS", grp.ios)}` : `모바일 ${grp.app.n > 0 ? `${num(grp.app.k)}/${num(grp.app.n)}명` : "—"}`,
          { help: `${span} 모바일 앱에서 처음 들어온 계정 가운데 다음 날 다시 들어온 비율. 모바일 ${num(grp.app.k)}/${num(grp.app.n)}명. 앞 ${N}일: ${rate(prevApp) === null ? "—" : `${rate(prevApp)}%`}. 오늘 다시 온 사람은 하루가 끝날 때까지 늘어납니다.` }),
      ].join("");
    } else {
      const pKey = state.platform === "android" ? "android" : state.platform === "ios" ? "ios" : "";
      const pBuys = pKey && psWin?.d7 ? Number(psWin.d7[`purchases_${pKey}`] ?? 0) : week("purchases");
      byId("tenkeyGlanceWeekTitle").textContent = "최근 7일";
      const subElse = byId("tenkeyGlanceWeekTitle")?.nextElementSibling;
      if (subElse) subElse.textContent = pKey ? `오늘 포함 · ${pKey === "android" ? "Android" : "iOS"} 단독 7일 집계 · 화살표는 그 전 7일과 비교` : "오늘 포함 · 화살표는 그 전 7일과 비교";
      byId("tenkeyGlanceWeek").classList.remove("is-5");
      byId("tenkeyGlanceWeek").innerHTML = [
        glance("앱을 연 사람", num(opened("d7")), "명", `${peopleWeek.note}${anyPlatform}`,
          { noteTone: peopleWeek.noteTone, help: `최근 7일(오늘 포함) 동안 한 번이라도 게임에 들어온 사람. ${OPENED_HELP}` }),
        noSignal
          ? glance("새 플레이어", num(week("new_accounts")), "명", `${installWeek.note}${anyPlatform}`,
            { noteTone: installWeek.noteTone, help: "최근 7일(오늘 포함) 동안 게임 서버에 처음 들어온 사람 (새 계정)." })
          : glance("새로 설치", num(fresh.d7), "명", installWeek.note,
            { noteTone: installWeek.noteTone, help: "최근 7일(오늘 포함) 동안 처음 신호를 보낸 기기 수." }),
        glance("결제", num(pBuys), "건", pKey && psWin?.d7 ? `${state.platform === "android" ? "Android" : "iOS"} 최근 7일` : `${buyWeek.note}${anyPlatform}`,
          { noteTone: pKey && psWin?.d7 ? "" : buyWeek.noteTone, help: "스토어가 확인한 구매 (환불·테스트 결제 제외)." }),
        returnCard(),
      ].join("");
    }

    // Owner 2026-12-25: New-user & active-user average play time glance row (Today / 3d / 7d, AOS vs iOS)
    const ptWrap = byId("tenkeyGlancePlaytimeWrap");
    const ptHost = byId("tenkeyGlancePlaytime");
    if (ptWrap && ptHost) {
      const pt = P?.playtime;
      if (pt && !web) {
        ptWrap.hidden = false;
        const pFilter = state.platform === "android" ? "android" : state.platform === "ios" ? "ios" : "";
        const pickS = (obj) => (pFilter ? Number(obj?.[`${pFilter}_s`] || 0) : Number(obj?.avg_user_s || 0));
        const pickN = (obj) => (pFilter ? Number(obj?.[`${pFilter}_played`] ?? obj?.users ?? 0) : Number(obj?.played ?? obj?.users ?? 0));
        const n1 = pt.new_users?.d1 || {}, n1p = pt.new_users?.d1_prev || {};
        const n3 = pt.new_users?.d3 || {}, n3p = pt.new_users?.d3_prev || {};
        const n7 = pt.new_users?.d7 || {}, n7p = pt.new_users?.d7_prev || {};
        const a1 = pt.active_users?.d1 || {};
        const d3v = durDelta(pickS(n3), pickS(n3p), "앞 3일");
        const d7v = durDelta(pickS(n7), pickS(n7p), "앞 7일");
        const subSplit = (o, tail = "") => (pFilter
          ? `${pFilter === "android" ? "Android" : "iOS"} 플레이 ${num(pickN(o))}명${tail ? ` · ${tail}` : ""}`
          : `AOS ${durShort(o.android_s)} · iOS ${durShort(o.ios_s)}${tail ? ` · ${tail}` : ""}`);
        ptHost.innerHTML = [
          glance("오늘 신규 유저 평균", durShort(pickS(n1)), "", subSplit(n1, `플레이 ${num(pickN(n1))}명`),
            { help: `오늘 처음 설치해 1판 이상 플레이한 신규 유저의 1인당 누적 플레이시간 (베를린 날짜). 전체 신규 ${num(n1.installs)}명 중 ${num(n1.played)}명 플레이 (판당 ${durShort(n1.avg_run_s)} · 어제 신규 ${durShort(pickS(n1p))}).` }),
          glance("3일 신규 유저 평균", durShort(pickS(n3)), "", subSplit(n3, d3v.text),
            { noteTone: d3v.tone, help: `최근 3일 신규 유저의 첫날 누적 플레이시간 평균. AOS ${durShort(n3.android_s)} (${num(n3.android_played)}명) · iOS ${durShort(n3.ios_s)} (${num(n3.ios_played)}명) · 판당 ${durShort(n3.avg_run_s)}.` }),
          glance("7일 신규 유저 평균", durShort(pickS(n7)), "", subSplit(n7, d7v.text),
            { noteTone: d7v.tone, help: `최근 7일 신규 유저의 첫날 누적 플레이시간 평균. AOS ${durShort(n7.android_s)} (${num(n7.android_played)}명) · iOS ${durShort(n7.ios_s)} (${num(n7.ios_played)}명) · 판당 ${durShort(n7.avg_run_s)}.` }),
          glance("오늘 활성 유저 평균", durShort(pickS(a1)), "", pFilter
            ? `판당 ${durShort(a1[`${pFilter}_run_s`] ?? a1.avg_run_s)} · ${num(a1[`${pFilter}_runs`] ?? a1.runs)}판`
            : `AOS ${durShort(a1.android_s)} · iOS ${durShort(a1.ios_s)} · 판당 ${durShort(a1.avg_run_s)}`,
            { help: `오늘 1판 이상 플레이한 전체 활성 모바일 유저(${num(a1.users)}명, ${num(a1.runs)}판)의 1인당 누적 플레이시간. 최근 3일 ${durShort(pt.active_users?.d3?.avg_user_s)} · 최근 7일 ${durShort(pt.active_users?.d7?.avg_user_s)}.` }),
        ].join("");
      } else {
        ptWrap.hidden = true;
      }
    }
    renderPlaytimeDist();
    renderPatchCompare();

    const today = String(data.today || all.at(-1)?.day || "");
    const dauSub = byId("tenkeyDauTitle")?.nextElementSibling;
    if (dauSub) dauSub.textContent = W && launchDay
      ? "직전 7일 모바일 기존 유저(당일 신규·웹·테스터 제외) 중 그날 재접속한 비율"
      : W ? "직전 7일 모바일 기존 유저(당일 신규·웹 제외) 중 그날 재접속한 비율" : "그날 플레이어(계정) ÷ 그날까지 가입한 플레이어";
    byId("tenkeyDauWeek").innerHTML = daily.slice(-7).map((r) => {
      const isToday = String(r.day) === today;
      if (W && launchDay && !launched(r)) {
        return `<li class="tk-dau-day is-empty${isToday ? " is-today" : ""}" tabindex="0" style="--share:0%" aria-label="${esc(`${dayLabel(r.day)} 출시 전, 테스터 ${num(r.tester)}명`)}"
          data-tip="${tip(dayLabel(r.day), [["출시 전 (테스트 기간)", ""], ["플레이한 테스터 계정", `${num(r.tester)}명`]], "출시 전 날은 비율을 내지 않습니다")}">
          <strong>출시 전</strong><span>테스터 ${esc(num(r.tester))}명</span><small>${isToday ? "오늘" : esc(dayLabel(r.day))}</small></li>`;
      }
      const L = W && launchDay;
      const p = L ? launchShare(r) : share(r);
      const n = L ? launchNum(r) : shareNum(r), d = L ? launchBase(r) : shareBase(r);
      const text = p === null ? "—" : `${p}%`;
      const exactPct = d > 0 ? `${(Math.min(n, d) / d * 100).toFixed(1)}%` : "—";
      const dormantRet = L && r.has_ret7 ? Math.max(0, r.ret_launch - r.ret7_launch) : 0;
      return `<li class="tk-dau-day${isToday ? " is-today" : ""}${p === null ? " is-empty" : ""}" tabindex="0" style="--share:${p ?? 0}%" aria-label="${esc(`${dayLabel(r.day)} 기존 재접속 ${num(n)}명, ${L || W ? "직전 7일 기존 모바일" : "그날까지 가입한"} ${num(d)}명 중 ${text}`)}"
        data-tip="${tip(dayLabel(r.day), L
          ? [
              [r.has_ret7 ? "기존 유저 재접속 (당일 신규 제외)" : "그날 모바일 유저 (웹 제외)", `${num(n)}명`],
              [r.has_ret7 ? "직전 7일 기존 모바일 유저" : "최근 7일 모바일 순 유저", `${num(d)}명`],
              ["재접속 비율", exactPct],
              r.has_ret7 ? ["당일 신규 유입 (비율 제외)", `${num(r.new_launch)}명`] : null,
              r.has_ret7 ? ["당일 전체 모바일 DAU", `${num(r.launch)}명`] : null,
              dormantRet > 0 ? ["참고: 7일 초과 휴면 복귀", `+${num(dormantRet)}명`] : null,
              ["  Android / iOS (전체)", `${num(r.dau_android)} / ${num(r.dau_ios)}명`],
              ["참고: 출시 후 누적 계정", `${num(r.players_launch)}명`],
              ["참고: 테스터", `${num(r.tester)}명`],
            ]
          : [
              [W && r.has_ret7 ? "기존 유저 재접속 (신규 제외)" : W ? "모바일 플레이어" : "앱을 연 사람", `${num(n)}명`],
              [W && r.has_ret7 ? "직전 7일 기존 모바일 유저" : W ? "최근 7일 모바일 순 유저" : "그날까지 가입한 플레이어", `${num(d)}명`],
              ["비율", exactPct],
            ],
          L && String(r.day) === launchDay ? "출시 첫날은 직전 7일 기존 유저가 없어 다음 날부터 집계됩니다." : isToday ? "오늘은 아직 끝나지 않은 날 · 당일 신규 유입 제외" : "")}">
        <strong>${esc(text)}</strong><span>${d > 0 ? `${esc(num(n))} / ${esc(num(d))}명` : (L && r.has_ret7 ? "직전 7일 없음" : "최근 7일 유저 없음")}</span>${W ? `<small>${r.has_ret7 ? `신규 +${esc(num(r.new_launch))}` : `A ${esc(num(r.dau_android))} · i ${esc(num(r.dau_ios))}`}</small>` : ""}<small>${isToday ? "오늘" : esc(dayLabel(r.day))}</small></li>`;
    }).join("");

    const dailyRows = daily.slice(-state.period);
    const splitRows = dailyRows.map((r) => {
      const s = psDays.get(String(r.day)) || {};
      return {
        day: r.day,
        inst_aos: Number(s.installs_android || 0), inst_ios: Number(s.installs_ios || 0),
        run_aos: Number(s.runs_android || 0), run_ios: Number(s.runs_ios || 0),
        buy_aos: Number(s.purchases_android || 0), buy_ios: Number(s.purchases_ios || 0),
        crash_aos: Number(s.crashes_android || 0), crash_ios: Number(s.crashes_ios || 0),
        new_accounts: r.new_accounts, web_runs: r.web_runs,
      };
    });
    const AOS_IOS = [{ key: "aos", color: COLOR.app, label: "Android" }, { key: "ios", color: COLOR.ko, label: "iOS" }];
    const dauTips = dailyRows.map((r) => tip(dayLabel(r.day), [["앱을 연 사람", `${num(r.people)}명`], share(r) === null ? null : ["가입한 플레이어 중", `${share(r)}%`],
      ["새 플레이어", `${num(r.new_accounts)}명`], noSignal ? null : ["플레이", `${num(r.runs)}판`]]));
    const dauLine = lineChart(dailyRows, "people", dauTips);
    const newCols = W && P
      ? stacked(splitRows.map((r) => ({ day: r.day, aos: r.inst_aos, ios: r.inst_ios })), AOS_IOS, splitRows.map((r) => tip(dayLabel(r.day), [["새로 설치 (앱)", `${num(r.inst_aos + r.inst_ios)}명`], ["Android", `${num(r.inst_aos)}명`], ["iOS", `${num(r.inst_ios)}명`], ["새 계정", `${num(r.new_accounts)}명`]])))
      : W
        ? columns(dailyRows.map((r) => r.app_new), dailyRows.map((r) => tip(dayLabel(r.day), [["새로 설치 (앱)", `${num(r.app_new)}명`], ["새 계정", `${num(r.new_accounts)}명`]])))
        : columns(rows.map((r) => Number(r.new_installs || 0)), rows.map((r) => tip(dayLabel(r.day), [["새로 설치", `${num(r.new_installs)}명`], ["새 계정", `${num(r.new_accounts)}명`]])));
    const runCols = W && P
      ? stacked(splitRows.map((r) => ({ day: r.day, aos: r.run_aos, ios: r.run_ios })), AOS_IOS, splitRows.map((r) => tip(dayLabel(r.day), [["플레이 (앱)", `${num(r.run_aos + r.run_ios)}판`], ["Android", `${num(r.run_aos)}판`], ["iOS", `${num(r.run_ios)}판`], ["참고: itch", `${num(r.web_runs)}판`]])))
      : W
        ? columns(dailyRows.map((r) => r.app_runs), dailyRows.map((r) => tip(dayLabel(r.day), [["플레이 (앱)", `${num(r.app_runs)}판`], ["참고: itch", `${num(r.web_runs)}판`]])))
        : columns(rows.map((r) => Number(r.runs || 0)), rows.map((r) => tip(dayLabel(r.day), [["플레이", `${num(r.runs)}판`], ["서버에 남은 기록(신기록)", `${num(r.stored_runs)}판`]])));
    const crashCols = W && P
      ? stacked(splitRows.map((r) => ({ day: r.day, aos: r.crash_aos, ios: r.crash_ios })), AOS_IOS, splitRows.map((r) => tip(dayLabel(r.day), [["이슈발생", `${num(r.crash_aos + r.crash_ios)}건`], ["Android", `${num(r.crash_aos)}건`], ["iOS", `${num(r.crash_ios)}건`]])))
      : columns(rows.map((r) => Number(r.crashes || 0)), rows.map((r) => tip(dayLabel(r.day), [["이슈발생", `${num(r.crashes)}건`]])), "is-v2");
    const buyCols = W && P
      ? stacked(splitRows.map((r) => ({ day: r.day, aos: r.buy_aos, ios: r.buy_ios })), AOS_IOS, splitRows.map((r) => tip(dayLabel(r.day), [["결제 완료", `${num(r.buy_aos + r.buy_ios)}건`], ["Android", `${num(r.buy_aos)}건`], ["iOS", `${num(r.buy_ios)}건`]])))
      : columns(rows.map((r) => Number(r.purchases || 0)), rows.map((r) => tip(dayLabel(r.day), [["결제 완료", `${num(r.purchases)}건`]])));
    const activeTotal = (data.platforms || []).reduce((s, r) => s + r.n, 0);
    const distCard = `<article class="ov-card"><header class="ov-card-head"><h3>누가 쓰나 (7일 동안 앱을 연 기기)</h3></header><div class="overview-drill-body" style="padding:0">${distribution("플랫폼", data.platforms || [], activeTotal, T.fmt.platformName)}${distribution("앱 버전", data.versions || [], activeTotal)}${distribution("언어 (30일)", data.langs || [], 0, (k) => LOCALE_NAME[k] || k)}<p class="overview-drill-note">언어는 앱(Android·iOS)만 보냅니다. 웹(itch) 판은 언어를 보내지 않아 ‘기록 없음 (웹)’으로 모이므로, 이 숫자는 앱 사용자의 언어와 따로 봐야 합니다.</p></div></article>`;
    renderGrowthKpis(data);
    renderLocaleRoi(data);
    const periods = [7, 30, 90].map((d) => `<button class="overview-switch${d === state.period ? " active" : ""}" type="button" data-tk-period="${d}" aria-pressed="${d === state.period}">${d}일</button>`).join("");
    // Main chart. Mobile view: mobile DAU and new app installs (owner 2026-11-24); the plain view: people who opened the app.
    const mainSeries = W
      ? [{ key: "people", color: COLOR.app, label: "모바일 DAU" }, { key: "app_new", color: COLOR.pre, label: "새로 설치 (앱)" }]
      : [{ key: "people", color: COLOR.app, label: "앱을 연 사람" }];
    const mainTips = dailyRows.map((r) => tip(dayLabel(r.day), W
      ? [["모바일 DAU", `${num(r.people)}명`], launchDay ? ["  출시 후 / 테스터", `${num(r.launch)} / ${num(r.tester)}명`] : null, ["  Android / iOS", `${num(r.dau_android)} / ${num(r.dau_ios)}명`], ["새로 설치 (앱)", `${num(r.app_new)}명`],
        ["새 모바일 계정", `${num(r.new_mobile)}명`], ["플레이 (앱)", `${num(r.app_runs)}판`]]
      : [["앱을 연 사람", `${num(r.people)}명`], ["플레이", `${num(r.runs)}판`], ["새 플레이어", `${num(r.new_accounts)}명`]],
      String(r.day) === today ? "오늘은 아직 끝나지 않은 날" : ""));
    const mainLine = multiLine(dailyRows, mainSeries, mainTips, true);
    let dauHtml = "";
    let itchHtml = "";
    if (W) {
      const DP = [{ key: "dau_android", color: COLOR.app, label: "Android" }, { key: "dau_ios", color: COLOR.ko, label: "iOS" }];
      const dauCols = stacked(dailyRows, DP, dailyRows.map((r) => tip(dayLabel(r.day), [["모바일 DAU", `${num(r.people)}명`], ...DP.map((d) => [d.label, `${num(r[d.key])}명`])])));
      dauHtml = `<article class="ov-card is-wide"><header class="ov-card-head"><h3>모바일 DAU Android · iOS (${state.period}일)</h3><span class="ov-legend">${DP.map((d) => swatch(d.color, d.label)).join("")}</span></header>
        <figure class="ov-figure" tabindex="0" aria-label="모바일 DAU Android, iOS"><div class="ov-plot has-y">${dauCols.plot}</div>${xAxis(dailyRows)}</figure></article>`;
      // Web demo inflow & app conversion reference card (owner 2026-11-24 + 2026-12-12 demo funnel):
      // Keeps today's/yesterday's signed-in players and page opens per portal (itch.io, Nekoland, GamePix)
      // alongside 7-day web demo inflow (itch + nekoland) vs 7-day app new installs / store sales and a
      // clearly labelled cross-device reference conversion ratio + current web demo spec chips.
      const dRows = state.dau?.days || [];
      const dToday = dRows.at(-1) || {}, dYest = dRows.at(-2) || {};
      const PORTALS = [["itch.io", "web_itch", "visits_itch"], ["Nekoland", "web_nekoland", "visits_nekoland"], ["GamePix", "web_gamepix", "visits_gamepix"]];
      const tiles = PORTALS.map(([name, acc, vis]) => {
        const opens = Number(dToday[vis] || 0);
        return `<div class="tk-web-tile"><dt>${esc(name)}</dt><dd><strong>${esc(num(dToday[acc] || 0))}</strong><span>명</span></dd>
          <p>${opens > 0 ? `페이지 열림 ${esc(num(opens))}회 · ` : ""}어제 ${esc(num(dYest[acc] || 0))}명</p></div>`;
      }).join("");
      const d7Rows = dRows.slice(-7);
      const demoAcc7 = d7Rows.reduce((t, r) => t + Number(r.web_itch || 0) + Number(r.web_nekoland || 0), 0);
      const demoVisits7 = d7Rows.reduce((t, r) => t + Number(r.visits_itch || 0) + Number(r.visits_nekoland || 0), 0);
      const demoRuns7 = sum(daily, "web_runs", 7);
      const appNew7 = sum(daily, "app_new", 7);
      const demoBase7 = demoAcc7 > 0 ? demoAcc7 : demoVisits7;
      const refConv = demoBase7 > 0 ? Math.round((appNew7 / demoBase7) * 1000) / 10 : null;
      let sales7Value = "—", sales7Sub = "스토어 보고서 미연동";
      if (state.store) {
        const ptEnd = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
        const pt7 = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(Date.UTC(ptEnd.getFullYear(), ptEnd.getMonth(), ptEnd.getDate() - i));
          pt7.push(d.toISOString().slice(0, 10));
        }
        const pt7Set = new Set(pt7);
        if (state.store.launch_pt) {
          const E = storeEstimate(state.store);
          let conf7 = 0, est7 = 0;
          for (const d of pt7) {
            const a = E.per.apple.byDay.get(d), g = E.per.google.byDay.get(d);
            conf7 += (a?.c || 0) + (g?.c || 0);
            est7 += (a ? a.c + a.extra : 0) + (g ? g.c + g.extra : 0);
          }
          sales7Value = `${num(est7)}건`;
          sales7Sub = `확정 ${num(conf7)}건 · 스토어 7일 예상`;
        } else {
          const conf7 = (state.store.days || []).filter((r) => pt7Set.has(String(r.day))).reduce((t, r) => t + Number(r.app_units || 0), 0);
          sales7Value = `${num(conf7)}건`;
          sales7Sub = "스토어 보고서 7일 확정";
        }
      }
      const demoSpecs = ["노말 Lv 8 컷", "레이싱 즉시 해금 (0 보석)", "모듈 로컬 오픈", "오프라인 보상 OFF", "마우스·고양이 앞발 (풀버전 해금 시)"];
      const funnelHtml = `<dl class="tk-web-funnel" aria-label="7일 웹 데모 유입 및 앱 전환 참고 지표">
        <div class="tk-web-funnel-tile"><dt>7일 웹 데모 유입</dt><dd><strong>${esc(num(demoAcc7))}</strong><span>명</span></dd><p>itch·네코랜드 · 열림 ${esc(num(demoVisits7))}회 · ${esc(num(demoRuns7))}판</p></div>
        <div class="tk-web-funnel-tile"><dt>7일 앱 신규 설치</dt><dd><strong>${esc(num(appNew7))}</strong><span>명</span></dd><p>Android·iOS 첫 실행 (판매 수 아님)</p></div>
        <div class="tk-web-funnel-tile"><dt>7일 앱 판매</dt><dd><strong>${esc(sales7Value)}</strong></dd><p>${esc(sales7Sub)}</p></div>
        <div class="tk-web-funnel-tile is-ref"><dt>참고 전환율</dt><dd><strong>${esc(refConv === null ? "—" : `${refConv.toFixed(1)}%`)}</strong></dd><p>앱 신규 ÷ 웹 데모 유입 (기기 분리 참고 비율)</p></div>
      </dl>`;
      const specHtml = `<div class="tk-web-spec-strip" aria-label="현행 웹 데모 스펙"><span class="tk-web-spec-label">현행 웹 데모 스펙</span>${demoSpecs.map((s) => `<span class="tk-web-spec-chip">${esc(s)}</span>`).join("")}</div>`;
      itchHtml = `<article class="ov-card is-wide tk-web-card">
        <header class="ov-card-head"><h3>웹 데모 유입 · 앱 전환 현황</h3><span class="ov-legend">참고용 · 모바일 숫자와 따로</span></header>
        <dl class="tk-web-tiles">${tiles}</dl>
        ${funnelHtml}
        ${specHtml}
        <p class="overview-drill-note">위 포털 타일은 오늘 로그인한 계정 수입니다 (베를린 날짜). 웹 데모→모바일 스토어는 기기가 달라 1:1 직접 추적이 불가능하므로 전환율은 최근 7일 합산 기준 참고 비율입니다. GamePix는 접속 신호를 보내지 않아 계정만 셉니다.</p></article>`;
    }
    // Owner 2026-12-25: Play-time trend chart (new AOS / new iOS / active avg, in minutes) + Android today ads card (Server · Firebase · Google Ads/AdMob)
    let playtimeChartHtml = "";
    let aosAdsHtml = "";
    if (P?.playtime?.days?.length && !web) {
      const ptRows = P.playtime.days.slice(-state.period).map((r) => ({
        ...r,
        new_aos_m: Math.round(Number(r.new_android_s || 0) / 6) / 10,
        new_ios_m: Math.round(Number(r.new_ios_s || 0) / 6) / 10,
        act_all_m: Math.round(Number(r.active_all_s || 0) / 6) / 10,
        act_aos_m: Math.round(Number(r.active_android_s || 0) / 6) / 10,
        act_ios_m: Math.round(Number(r.active_ios_s || 0) / 6) / 10,
      }));
      const ptSeries = state.platform === "android"
        ? [{ key: "new_aos_m", color: COLOR.app, label: "신규 AOS (분)" }, { key: "act_aos_m", color: COLOR.pre, label: "AOS 활성 평균 (분)" }]
        : state.platform === "ios"
          ? [{ key: "new_ios_m", color: COLOR.ko, label: "신규 iOS (분)" }, { key: "act_ios_m", color: COLOR.pre, label: "iOS 활성 평균 (분)" }]
          : [{ key: "new_aos_m", color: COLOR.app, label: "신규 AOS (분)" }, { key: "new_ios_m", color: COLOR.ko, label: "신규 iOS (분)" }, { key: "act_all_m", color: COLOR.pre, label: "전체 활성 평균 (분)" }];
      const ptLine = multiLine(ptRows, ptSeries, ptRows.map((r) => tip(dayLabel(r.day), [
        ["신규 유저 평균 (전체)", `${durShort(r.new_all_s)} (${num(r.new_played_n)}명)`],
        ["  신규 Android", `${durShort(r.new_android_s)} (${num(r.new_android_n)}명)`],
        ["  신규 iOS", `${durShort(r.new_ios_s)} (${num(r.new_ios_n)}명)`],
        ["전체 활성 평균", `${durShort(r.active_all_s)} (${num(r.active_n)}명)`],
        ["판당 평균 (AOS / iOS)", `${durShort(r.run_android_s)} / ${durShort(r.run_ios_s)}`],
      ])), true);
      playtimeChartHtml = `<article class="ov-card is-wide">
        <header class="ov-card-head"><h3>평균 플레이시간 추이 (단위: 분 · ${state.period}일)</h3><span class="ov-legend">${ptSeries.map((sr) => swatch(sr.color, sr.label)).join("")}</span></header>
        <figure class="ov-figure" tabindex="0" aria-label="날마다 신규 및 활성 유저 평균 플레이시간"><div class="ov-plot has-y">${ptLine.plot}</div>${xAxis(ptRows)}</figure>
        <p class="overview-drill-note">신규 유저 평균은 그날 처음 설치해 1판 이상 플레이한 유저의 당일 누적 플레이시간 평균입니다 (베를린 날짜, 단위 분).</p></article>`;
    }
    if (P?.aos_ads && (state.platform === "" || state.platform === "android")) {
      const srv = P.aos_ads.server || {};
      const bd = srv.today_breakdown || {};
      const gads = P.aos_ads.google_ads_cohort || {};
      const fb = P.firebase_ga4 || null;
      const admob = P.admob_api || null;
      const campsToday = (gads.campaigns_today || []).map((c) => `${GADS_CAMP_NAME[c.campaign_id] || c.campaign_id} ${num(c.installs)}`).join(" · ");
      const srvVal = `${num(srv.today_total || 0)}회`;
      const srvSub = `3일 ${num(srv.d3_total || 0)}회 · 7일 ${num(srv.d7_total || 0)}회 · 부활 ${num(bd.revive || 0)} · 보석 ${num(bd.shop_gems || 0)} · 모듈 ${num(bd.module_box || 0)} · 레이싱 ${num(Number(bd.race_ticket || 0) + Number(bd.race_double || 0))}`;
      const fbVal = fb?.ok
        ? (Number(fb.d1?.ad_impressions || 0) > 0 ? `${num(fb.d1.ad_impressions)}회` : `활성 ${num(fb.d1?.active_users || 0)}명`)
        : "권한 대기";
      const fbSub = fb?.ok
        ? `7일 활성 ${num(fb.d7?.active_users || 0)}명 · 7일 보상 ${num(fb.d7?.ad_rewards || 0)}회 · 7일 평균 참여 ${durShort(fb.d7?.avg_engagement_s)}${Number(fb.d7?.ad_impressions || 0) > 0 ? ` · 7일 노출 ${num(fb.d7.ad_impressions)}회` : ""}`
        : (fb?.note || "GA4 속성 565899155 뷰어 권한 추가 시 자동 표시");
      const gadsVal = `${num(gads.d1?.installs || 0)}명`;
      const gadsSub = `오늘 가입 ${num(gads.d1?.signed_up || 0)}명 · 3일 ${num(gads.d3?.installs || 0)}명 · 7일 ${num(gads.d7?.installs || 0)}명${campsToday ? ` · ${campsToday}` : ""}`;
      const admobVal = admob?.ok ? `${num(admob.d1?.impressions || 0)}회 · $${Number(admob.d1?.earnings_usd || 0).toFixed(2)}` : "OAuth 대기";
      const admobSub = admob?.ok
        ? `오늘 클릭 ${num(admob.d1?.clicks || 0)} · 7일 ${num(admob.d7?.impressions || 0)}회 ($${Number(admob.d7?.earnings_usd || 0).toFixed(2)})${admob.d30 ? ` · 30일 ${num(admob.d30.impressions || 0)}회 ($${Number(admob.d30.earnings_usd || 0).toFixed(2)})` : ""}`
        : "AdMob 실시간 노출·수익은 OAuth 토큰 설정 시 표시 (상단 링크로 바로 확인)";
      const adRows = (srv.days || []).slice(-state.period).map((r) => ({
        day: r.day,
        revive: Number(r.revive || 0),
        etc: Number(r.shop_gems || 0) + Number(r.module_box || 0) + Number(r.race_ticket || 0) + Number(r.race_double || 0),
        total: Number(r.total || 0),
        r,
      }));
      const AD_PARTS = [{ key: "revive", color: COLOR.app, label: "광고 부활" }, { key: "etc", color: COLOR.pre, label: "보석·모듈·레이싱" }];
      const adCols = stacked(adRows, AD_PARTS, adRows.map((x) => tip(dayLabel(x.day), [
        ["Android 서버 광고 합계", `${num(x.total)}회`],
        ["광고 부활", `${num(x.r.revive || 0)}회`],
        ["상점 보석", `${num(x.r.shop_gems || 0)}회`],
        ["모듈 상자", `${num(x.r.module_box || 0)}회`],
        ["레이싱 충전·2배", `${num(Number(x.r.race_ticket || 0) + Number(x.r.race_double || 0))}회`],
      ])));
      aosAdsHtml = `<article class="ov-card is-wide">
        <header class="ov-card-head"><h3>Android 광고 시청 · Google Ads 유입 (오늘 · ${state.period}일)</h3><span class="ov-legend"><a href="https://analytics.google.com/analytics/web/#/p565899155/reports/intelligenthome" target="_blank" rel="noopener">Firebase GA4</a> · <a href="https://admob.google.com/v2/home" target="_blank" rel="noopener">AdMob</a> · <a href="https://ads.google.com/aw/overview?ocid=8093177444" target="_blank" rel="noopener">Google Ads</a></span></header>
        <div class="lab-facts tk-more-facts">
          <div><dt>AOS 오늘 광고 (서버 실측)</dt><dd><span class="tk-store-est">${esc(srvVal)}</span><span class="tk-sub">${esc(srvSub)}</span></dd></div>
          <div><dt>Firebase GA4 (AOS)</dt><dd><span class="tk-store-est">${esc(fbVal)}</span><span class="tk-sub">${esc(fbSub)}</span></dd></div>
          <div><dt>Google Ads 유입 AOS (오늘)</dt><dd><span class="tk-store-est">${esc(gadsVal)}</span><span class="tk-sub">${esc(gadsSub)}</span></dd></div>
          <div><dt>AdMob 네트워크 노출 (AOS)</dt><dd><span class="tk-store-est">${esc(admobVal)}</span><span class="tk-sub">${esc(admobSub)}</span></dd></div>
        </div>
        ${adRows.some((x) => x.total > 0) ? `<figure class="ov-figure" tabindex="0" aria-label="날마다 Android 서버 광고 시청"><div class="ov-plot has-y">${adCols.plot}</div>${xAxis(adRows)}</figure>` : ""}
        <p class="overview-drill-note">서버 실측은 Android 광고 유저의 부활·보석·모듈·레이싱 완료 건수(실시간)입니다. Firebase(GA4)는 AdMob 자동 ad_impression 및 클라 ad_reward_complete(최대 24~48h 반영 지연), Google Ads 유입은 Play 리퍼러 gclid/gbraid 기준 실시간 설치·가입 집계입니다.</p></article>`;
    }
    const storeHtml = W ? storeCard(state.store, dailyRows.length) + reviewsCard(state.reviews) : "";
    byId("tenkeyOverviewCharts").innerHTML = `<article class="ov-card is-wide">
      <header class="ov-card-head"><h3>날마다 한눈에</h3><span class="ov-legend">${mainSeries.map((sr) => swatch(sr.color, sr.label)).join("")}</span><div class="overview-segment" role="group" aria-label="그래프 기간">${periods}</div></header>
      <figure class="ov-figure" tabindex="0" aria-label="${esc(`날마다 ${mainSeries.map((sr) => sr.label).join(", ")}`)}"><div class="ov-plot has-y">${mainLine.plot}</div>${xAxis(dailyRows)}</figure>${renderAnnotationBar()}</article>${playtimeChartHtml}${aosAdsHtml}${storeHtml}${dauHtml}${itchHtml}`;
    const facts = [
      W ? ["모바일 계정 (지금까지)", `${num(todayRow.players)}명`] : ["30일 동안 앱을 연 사람", `${num(opened("d30"))}명`], ["지금까지 설치", W ? `${num(Math.max(0, Number(fresh.all || 0) - Number(state.web?.new_installs?.all || 0)))}명 (앱)` : `${num(fresh.all)}명`], ["전체 계정", `${num(totals.accounts)}개`],
      noSignal ? ["7일 동안 기록을 올린 사람", `${num(played.d7)}명`] : W ? ["7일 동안 플레이 (앱)", `${num(sum(daily, "app_runs", 7))}판`] : ["7일 동안 플레이", `${num(runs.d7)}판`], ["7일 뒤 다시 온 비율", retRow(ret.d7)], ["30일 뒤 다시 온 비율", retRow(ret.d30)],
    ].map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join("");
    const splitLegend = W && P ? AOS_IOS.map((d) => swatch(d.color, d.label)).join("") : "";
    byId("tenkeyOverviewMoreCharts").innerHTML = [
      `<div class="lab-facts tk-more-facts">${facts}</div>`,
      card(`새로 설치 (${state.period}일)`, splitLegend || key("", "bar", W ? "앱 기기만 (웹 방문 제외)" : "처음 신호를 받은 기기"), newCols.plot, rows, true, waiting),
      card(`플레이 (${state.period}일)`, splitLegend || (W ? key("", "bar", "앱 (Android·iOS)만 · itch는 참고 그래프") : key("", "bar", "신호와 판 기록 중 큰 쪽")), runCols.plot, rows, true, waiting),
      distCard,
      card(`이슈발생 (${state.period}일)`, splitLegend || key("is-v2", "bar", "보고 + 반복 횟수"), crashCols.plot, rows, false, ""),
      card(`결제 완료 (${state.period}일)`, splitLegend || key("", "bar", "스토어 확인된 구매"), buyCols.plot, rows, false, ""),
    ].join("");

    byId("tenkeyOverviewServer").innerHTML = [
      ["플레이어 (서버)", num(totals.players)], ["정지", num(totals.banned)], ["서버에 남은 판", num(totals.stored_runs)],
      ["게시 중 공지", num(totals.notices_live)], ["30일 결제", num(totals.purchases_30d)],
      ["10KEY 표 크기", bytes(totals.tenkey_bytes)], ["공용 DB 전체", `${bytes(totals.db_bytes)} / 500 MB`],
    ].map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join("");
    byId("tenkeyOverviewNotes").innerHTML = [
      "접속자는 Android·iOS 앱에서 게스트 계정을 만든 플레이어가 하루 한 번 보내는 신호(무작위 설치 번호, 플랫폼, 버전, 언어)로 셉니다. 계정 번호나 기기 이름은 받지 않습니다.",
      "이 신호는 10월 23일 이후 빌드부터 보냅니다 (테스트 빌드 1.0.0은 보내지 않음). 그래서 ‘앱을 연 사람’은 게임 서버가 날마다 본 사람(로그인·진행 저장·기록 전송, 앱·웹 합산)과 신호 중 큰 쪽을 보여 주고, 신호가 하나도 없는 동안은 설치·판 수 대신 새 플레이어·기록을 올린 사람을 보여 줍니다. 서버의 날짜별 기록은 10월 22일(테스트 시작)부터 있습니다.",
      "최근 7일 DAU의 %는 출시일(서버 launch_day) 뒤 처음 들어온 모바일 계정(스토어로 받은 사람) 가운데 그날 플레이한 비율입니다. 출시 전 비공개 테스트·TestFlight 계정은 모바일 DAU 숫자에는 들어가지만(테스터로 따로 표시) 비율에서는 빠집니다. 한 사람이 다른 기기에서 로그인 없이 새로 시작하면 계정이 하나 더 생깁니다.",
      "‘모바일’ 화면(기본)의 DAU는 그날 게임 서버가 본 계정 가운데 Android·iOS 앱 계정 수입니다 (한 사람 한 번, 2026-11-24 출시부터 이 기준). 계정의 플랫폼은 그날 보낸 판 → 그날 웹 신호 → 평소 판 → 로그인한 기기(앱/브라우저)·기기 슬롯·스토어 결제 순으로 정합니다. 웹(itch.io·Nekoland·GamePix)은 ‘웹’ 칸에 그날 들어온 계정 수만 보여 줍니다 (DAU·비율은 내지 않음). 게임은 이번 주 최고 기록을 넘긴 판만 서버에 보내므로, ‘기록을 올린 사람’은 플레이한 사람 전체보다 적습니다.",
      "웹(itch.io)은 첫 화면에서 이용약관·개인정보 처리방침에 동의한 뒤에만 신호(페이지를 열 때마다 새로 만드는 익명 번호, 버전)와 판마다의 기록을 보냅니다. 계정·닉네임은 없습니다. 전체 숫자에도 들어갑니다. ‘다시 온 비율’은 익명 번호로는 셀 수 없어 로그인한 계정 기준으로 셉니다.",
      "웹(CrazyGames)은 로그인하지 않은 사람에게 식별 번호를 만들지 않는 규칙이라 접속자 집계에서 빠집니다. 웹 플레이어는 랭킹 서버에 올라온 사람만 '플레이어'에서 보입니다.",
      "날짜는 베를린 시간 기준(Quirky Ball 한눈 요약과 같음). 14세 미만이나 계정을 만들기 전 사용자는 신호를 보내지 않습니다.",
      "서버에서 신호 수집을 끄는 스위치: tenkey_private.ops_flags.ping_on (꺼지면 앱이 하루 쉽니다).",
    ].map((t) => `<li>${esc(t)}</li>`).join("");
    const asOfText = data.as_of && !Number.isNaN(Date.parse(data.as_of))
      ? `집계 ${new Date(data.as_of).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} · ` : "";
    byId("tenkeyOverviewStatus").textContent = `${asOfText}베를린 ${data.today || "—"}`;
  }

  // opts.reviews (the card's 새로 집계): read the stores' written reviews and replies now instead of on the 15-minute turn
  // (owner 2026-11-26: a review he had answered by hand in Play Console still showed 답하기).
  async function load(opts) {
    if (opts?.auto && state.busy) return;
    const req = ++state.req;
    state.busy = true;
    const section = byId("tenkeyOverview");
    section.setAttribute("aria-busy", "true");
    T.setMessage("tenkeyOverviewMessage", "");
    byId("tenkeyOverviewStatus").textContent = "불러오는 중";
    const partialErrors = [];
    const safeFetch = (label, promise) => promise.catch((err) => {
      partialErrors.push(`${label}(${err?.message === "rate_limited" ? "요청 제한" : err?.name === "TimeoutError" ? "시간 초과" : err?.message || "오류"})`);
      return null;
    });
    const rerenderIfCurrent = () => {
      if (req !== state.req || !state.data) return;
      render(state.data);
      if (partialErrors.length) {
        T.setMessage("tenkeyOverviewMessage", `일부 보조 지표 불러오기 실패: ${partialErrors.slice(0, 3).join(", ")}`, true);
      }
    };
    try {
      const webCall = () => root.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action: "overview.web", params: { days: 90 } });
      const stats = (action, params) => root.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action, params });
      const isAuto = Boolean(opts?.auto);
      const nowMs = Date.now();
      const needHeavy = !isAuto || !state.pulseAt || nowMs - state.pulseAt >= 300_000;

      // Primary overview renders immediately (~150ms) without waiting on slow 30-45s store/money calls.
      const primaryPromise = state.platform === "web_itch"
        ? webCall()
        : T.call("overview.get", { days: 90, platform: state.platform || undefined });
      const webPromise = state.platform ? Promise.resolve(null) : safeFetch("웹", webCall());
      const dauPromise = (isAuto && state.dau && !needHeavy)
        ? Promise.resolve({ data: state.dau })
        : safeFetch("DAU", stats("dau.get", { days: 90 }));
      const pulsePromise = (isAuto && state.pulse && !needHeavy)
        ? Promise.resolve({ data: state.pulse })
        : safeFetch("요약 지표", stats("overview.pulse", { days: 90, refresh: Boolean(opts?.reviews) }));
      const growthPromise = (!isAuto || !state.growthMeta)
        ? stats("growth.get", {}).catch(() => null)
        : Promise.resolve(null);
      const insightsPromise = (isAuto && state.insights && !needHeavy)
        ? Promise.resolve({ data: state.insights })
        : safeFetch("라이브옵스", stats("liveops.insights", { days: 30 }));

      const result = await primaryPromise;
      if (req !== state.req) return;
      state.data = result.data;
      if (state.platform) {
        // Keep cached store/reviews/money across Android/iOS switches so Morning Briefing & sync dots never turn blank/red.
        state.web = null;
      }
      render(state.data);

      // Hydrate fast secondary metrics together, then render immediately.
      const [webResult, dauResult, pulseResult, growthResult, insightsResult] = await Promise.all([webPromise, dauPromise, pulsePromise, growthPromise, insightsPromise]);
      if (req !== state.req) return;
      if (!state.platform && webResult) state.web = webResult.data || null;
      if (dauResult) state.dau = dauResult.data || null;
      if (pulseResult) {
        state.pulse = pulseResult.data || null;
        if (needHeavy) state.pulseAt = Date.now();
      }
      if (insightsResult) state.insights = insightsResult.data || null;
      if (growthResult?.data?.inputs && typeof growthResult.data.inputs === "object") {
        const srvInputs = normalizeGrowthInputs(growthResult.data.inputs);
        const hasSrvVal = Object.values(srvInputs).some((v) => v !== "");
        if (hasSrvVal || !state.growthInputs) {
          writeGrowthInputs(srvInputs);
          syncGrowthDrawer(srvInputs);
        }
        state.growthMeta = { fromServer: true, updated_at: growthResult.data.updated_at || null };
      }
      rerenderIfCurrent();

      // Hydrate heavy external-API metrics (store / reviews / money) only on initial load or manual refresh, never on 60s poll.
      if (!state.platform && (!isAuto || !state.store)) {
        const storePromise = safeFetch("스토어", stats("store.get", opts?.reviews ? { days: 120, reviews: true } : { days: 120 }));
        const moneyPromise = (!isAuto || !state.money)
          ? safeFetch("매출", stats("money.get", { unit: "month", periods: 12 }))
          : Promise.resolve({ data: state.money });
        const [storeResult, moneyResult] = await Promise.all([storePromise, moneyPromise]);
        if (req !== state.req) return;
        if (storeResult) state.store = storeResult.data || null;
        if (moneyResult) state.money = moneyResult.data || null;
        rerenderIfCurrent();
        const reviewsResult = await safeFetch("리뷰", stats("reviews.get", { limit: 30 }));
        if (req !== state.req) return;
        if (reviewsResult) state.reviews = reviewsResult.data || null;
        rerenderIfCurrent();
      }
    } catch (error) {
      if (req !== state.req) return;
      byId("tenkeyOverviewStatus").textContent = "불러오지 못함";
      T.report("tenkeyOverviewMessage", error);
    } finally {
      if (req === state.req) {
        section.setAttribute("aria-busy", "false");
        state.busy = false;
      }
    }
  }

  function setPressed(selector, attr, value) {
    document.querySelectorAll(selector).forEach((button) => {
      const on = button.getAttribute(attr) === String(value);
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("active", on);
    });
  }

  function mountOverview() {
    if (!state.bound) {
      state.bound = true;
      const section = byId("tenkeyOverview");
      bindTips(section);
      section.addEventListener("click", async (event) => {
        const period = event.target.closest("[data-tk-period]");
        const platform = event.target.closest("[data-tk-platform]");
        const compare = event.target.closest("[data-tk-compare]");
        const ptDist = event.target.closest("[data-tk-ptdist]");
        const annoToggle = event.target.closest("[data-tk-anno-toggle]");
        const annoDel = event.target.closest("[data-tk-anno-del]");
        if (compare) {
          state.compare = compare.dataset.tkCompare;
          setPressed("[data-tk-compare]", "data-tk-compare", state.compare);
          if (state.data) render(state.data);
        } else if (period) {
          state.period = Number(period.dataset.tkPeriod);
          setPressed("[data-tk-period]", "data-tk-period", state.period);
          if (state.data) render(state.data);
        } else if (platform) {
          state.platform = platform.dataset.tkPlatform;
          setPressed("[data-tk-platform]", "data-tk-platform", state.platform);
          load();
        } else if (ptDist) {
          state.ptDistKey = ptDist.dataset.tkPtdist;
          renderPlaytimeDist();
        } else if (annoToggle) {
          state.annoOpen = !state.annoOpen;
          if (state.data) render(state.data);
        } else if (annoDel) {
          const id = Number(annoDel.dataset.tkAnnoDel);
          if (!Number.isInteger(id) || id <= 0) return;
          if (!await root.ConsoleApp.confirmChange("이벤트 마커 삭제", "선택한 그래프 이벤트 마커를 삭제합니다.")) return;
          try {
            await T.stats("annotations.delete", { id });
            state.insights = await T.stats("liveops.insights", { days: 30 });
            if (state.data) render(state.data);
          } catch (err) {
            T.report("tenkeyOverviewMessage", err);
          }
        }
      });
      section.addEventListener("submit", async (event) => {
        const form = event.target.closest("#tenkeyAnnoForm");
        if (!form) return;
        event.preventDefault();
        if (!form.reportValidity()) return;
        const f = form.elements;
        try {
          await T.stats("annotations.save", {
            day: f.day.value,
            category: f.category.value,
            label: f.label.value.trim(),
            note: f.note.value.trim(),
          });
          state.annoOpen = false;
          state.insights = await T.stats("liveops.insights", { days: 30 });
          if (state.data) render(state.data);
          T.setMessage("tenkeyOverviewMessage", "그래프 이벤트 마커를 저장했습니다.");
        } catch (err) {
          T.report("tenkeyOverviewMessage", err);
        }
      });
      byId("tenkeyOverviewRefresh").addEventListener("click", () => load({ reviews: true }));
      const toggle = byId("tenkeyGrowthInputToggle");
      const drawer = byId("tenkeyGrowthDrawer");
      const resetBtn = byId("tenkeyGrowthReset");
      const statusEl = byId("tenkeyGrowthDrawerStatus");
      if (toggle && drawer) {
        syncGrowthDrawer(readGrowthInputs());
        toggle.addEventListener("click", () => {
          const open = drawer.hidden;
          drawer.hidden = !open;
          toggle.setAttribute("aria-expanded", String(open));
          if (open) syncGrowthDrawer(readGrowthInputs());
        });
        drawer.addEventListener("submit", async (event) => {
          event.preventDefault();
          if (typeof drawer.reportValidity === "function" && !drawer.reportValidity()) return;
          const next = defaultGrowthInputs();
          let clamped = false;
          for (const k of Object.keys(next)) {
            const val = drawer.elements[k]?.value?.trim() ?? "";
            const n = parseNonNeg(val);
            next[k] = n === null ? "" : String(n);
          }
          if (next.aioChecked !== "" && next.aioCited !== "" && Number(next.aioCited) > Number(next.aioChecked)) {
            next.aioCited = next.aioChecked;
            clamped = true;
          }
          if (next.aeoChecked !== "" && next.aeoCited !== "" && Number(next.aeoCited) > Number(next.aeoChecked)) {
            next.aeoCited = next.aeoChecked;
            clamped = true;
          }
          writeGrowthInputs(next);
          syncGrowthDrawer(next);
          renderGrowthKpis(state.data || {});
          if (statusEl) statusEl.textContent = "서버에 저장하는 중...";
          try {
            await T.stats("growth.set", { inputs: next });
            state.growthMeta = { fromServer: true, updated_at: new Date().toISOString() };
            renderGrowthKpis(state.data || {});
            if (statusEl) {
              statusEl.textContent = clamped
                ? "서버 저장 완료 (인용·추천 수는 점검 수 이하로 자동 조정됨)"
                : "적용 · 서버(DB) 저장 완료 (모든 기기·브라우저에서 유지됨)";
            }
          } catch (_e) {
            if (statusEl) statusEl.textContent = "로컬 저장됨 (서버 동기화 실패 · 잠시 후 다시 시도)";
          }
        });
        if (resetBtn) {
          resetBtn.addEventListener("click", async () => {
            const empty = defaultGrowthInputs();
            writeGrowthInputs(empty);
            syncGrowthDrawer(empty);
            renderGrowthKpis(state.data || {});
            try {
              await T.stats("growth.set", { inputs: empty });
              state.growthMeta = { fromServer: true, updated_at: new Date().toISOString() };
              if (statusEl) statusEl.textContent = "입력값을 초기화하고 서버 저장을 비웠습니다.";
            } catch (_e) {
              if (statusEl) statusEl.textContent = "로컬 입력값을 초기화했습니다.";
            }
          });
        }
      }
      setPressed("[data-tk-period]", "data-tk-period", state.period);
      setPressed("[data-tk-platform]", "data-tk-platform", state.platform);
      setPressed("[data-tk-compare]", "data-tk-compare", state.compare);
    }
    load();
    // Owner 2026-10-24: new players show up without a reload. Every minute while the overview is on screen and the tab
    // is visible; stops by itself when the admin leaves the page (the section leaves the layout).
    clearInterval(state.auto);
    state.auto = setInterval(() => {
      const section = byId("tenkeyOverview");
      if (!section || !section.offsetParent) { clearInterval(state.auto); return; }
      if (!document.hidden) load({ auto: true });
    }, 60000);
  }

  T.mountOverview = mountOverview;
  T.renderLocaleRoi = renderLocaleRoi;
  T.computeGrowthMetrics = computeGrowthMetrics;
  T.renderGrowthKpis = renderGrowthKpis;
})(window);
