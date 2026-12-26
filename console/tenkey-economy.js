// 10key Survival: 경제 흐름 (owner 2026-11-24 night: "경제흐름, 진행하고"). Where gems / scrap / parts come from and where they go,
// day by day, and how much the active accounts hold: the server's own ledgers (economy v2: the server owns app accounts'
// balances), test accounts and the 11-24 admin clawback left out. Read through tenkey-console-stats economy.get
// (tenkey.admin_economy_flow_v1). For long-term balancing: if gems keep coming in faster than they go out, prices lose meaning.
(function attachConsoleTenkeyEconomy(root) {
  const T = root.ConsoleTenkey;
  const { esc, num } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const state = { bound: false, days: 14, data: null, insights: null };

  const CUR = { gems: "젬", scrap: "스크랩", parts: "부품" };
  // The ledgers' reason words in plain Korean (unknown ones stay as they are).
  const REASON = {
    play: "플레이 중 주움", starter: "시작 선물", daily: "출석", daily_set: "출석 30회 보너스", quest: "퀘스트", purchase: "스토어 구매",
    mail: "메일 보상", best: "최고 기록", escape: "탈출", open: "상자", run: "판 보상", rune_dupe: "겹친 모듈 분해", revive: "부활",
    module_box: "모듈 상자", unlock: "해금", upgrade: "강화", scrap_pack: "스크랩 팩", shop: "상점", rune_box: "모듈 상자",
    runes_parts: "모듈 조각", rune_bought: "모듈 구매", rune_free: "무료 모듈", quest_rare_box: "퀘스트 희귀 상자", hard: "마우스모드",
    daily_x2: "오늘의 찬스 (2·3번째 판 부품)", robot: "로봇 강화", gift: "친구 선물", friend: "친구", refund: "환불 회수", ad: "광고", season: "시즌 보상", title: "칭호",
    vip_daily: "VIP 보석 출석", vip_bonus: "VIP 30일 완주 보너스",
    growth_fund: "성장 펀드", starter_7d: "7일 스타터 패키지", module_oc: "모듈 오버클럭",
    roulette_reroll: "레벨업 룰렛 리롤", bug_swat: "나노버그 스매시", remove_ads_plus: "광고 제거 Plus",
    ad_gems: "보상형 광고 보석", race_ad_refill: "레이싱 광고 티켓 리필", race_season: "레이싱 2주 시즌 보상",
    first2x: "첫 구매 2배 보너스", offline: "오프라인 보상", offline_ad_2x: "오프라인 광고 2배",
    free7d: "무료 7일·주간 출석", free7d_daily: "무료 7일·주간 출석",
    free7d_d1: "출석 1일차", free7d_d2: "출석 2일차", free7d_d3: "출석 3일차", free7d_d4: "출석 4일차",
    free7d_d5: "출석 5일차", free7d_d6: "출석 6일차", free7d_d7: "출석 7일차",
    rune_dud_recycle: "가챠 꽝 부품 재활용", run_ad_2x: "게임오버 광고 2배 부품",
    race_reward: "레이싱 완주 부품", race_pickup: "레이싱 고급부품 획득", race_2x_parts: "레이싱 광고 2배 부품",
    bug_swat_2x: "고양이 앞발 광고 2배",
  };
  const reasonName = (r) => REASON[r] || r;

  function chart(days) {
    const max = Math.max(1, ...days.map((d) => Math.max(Number(d.gems_in || 0), Number(d.gems_out || 0))));
    const cols = days.map((d) => {
      const inn = Number(d.gems_in || 0), out = Number(d.gems_out || 0), bought = Number(d.gems_bought || 0);
      const tip = `${d.day}\n생긴 젬 ${num(inn)} (구매 ${num(bought)})\n쓴 젬 ${num(out)}\n움직인 계정 ${num(d.accounts)}`;
      return `<div class="tk-econ-col" title="${esc(tip)}" tabindex="0" aria-label="${esc(tip.replaceAll("\n", ", "))}">
        <span class="tk-econ-up" style="height:${(inn / max * 100).toFixed(1)}%"><span class="tk-econ-bought" style="height:${inn ? Math.min(100, bought / inn * 100).toFixed(1) : 0}%"></span></span>
        <span class="tk-econ-down" style="height:${(out / max * 100).toFixed(1)}%"></span>
        <small>${esc(String(d.day).slice(5).replace("-", "."))}</small></div>`;
    }).join("");
    return `<div class="tk-econ-legend"><span><i class="is-in"></i>생긴 젬</span><span><i class="is-bought"></i>그중 구매</span><span><i class="is-out"></i>쓴 젬</span><span>세로 최대 ${esc(num(max))}</span></div><div class="tk-econ-cols">${cols}</div>`;
  }

  function reasons(list) {
    return ["gems", "scrap", "parts"].map((cur) => {
      const part = (kind) => list.filter((r) => r.currency === cur && r.kind === kind);
      const total = (rows) => rows.reduce((t, r) => t + Number(r.amount || 0), 0);
      const table = (rows, title) => {
        const sum = total(rows);
        return `<div class="tk-econ-side"><h4>${esc(title)} <span>${esc(num(sum))}</span></h4>${rows.length ? `<ul>${rows.map((r) => `<li><span>${esc(reasonName(r.reason))}</span><b>${esc(num(r.amount))}</b><small>${esc(sum ? Math.round(r.amount / sum * 100) : 0)}% · ${esc(num(r.accounts))}명 · ${esc(num(r.events))}번</small></li>`).join("")}</ul>` : '<p class="tk-sub">기록 없음</p>'}</div>`;
      };
      return `<article class="tk-econ-cur"><h3>${esc(CUR[cur])}</h3><div class="tk-econ-pair">${table(part("grant"), "생김")}${table(part("spend"), "씀")}</div></article>`;
    }).join("");
  }

  function render() {
    const d = state.data || {};
    const days = d.days || [];
    const sum = (k) => days.reduce((t, r) => t + Number(r[k] || 0), 0);
    const gIn = sum("gems_in"), gOut = sum("gems_out"), bought = sum("gems_bought");
    const card = (label, value, note, tone = "neutral") => `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;
    byId("tenkeyEconSummary").innerHTML = [
      card(`생긴 젬 (${state.days}일)`, num(gIn), `구매 ${num(bought)} · 플레이 등 ${num(Math.max(0, gIn - bought))}`, "good"),
      card(`쓴 젬 (${state.days}일)`, num(gOut), gIn ? `생긴 것의 ${Math.round(gOut / gIn * 100)}%` : "—", "watch"),
      card("젬 순증", `${gIn - gOut >= 0 ? "+" : ""}${num(gIn - gOut)}`, gIn - gOut > 0 ? "쌓이는 중" : "줄어드는 중", gIn - gOut > 0 ? "risk" : "good"),
      card("스크랩 순증", `${sum("scrap_in") - sum("scrap_out") >= 0 ? "+" : ""}${num(sum("scrap_in") - sum("scrap_out"))}`, `생김 ${num(sum("scrap_in"))} · 씀 ${num(sum("scrap_out"))}`),
      card("부품 순증", `${sum("parts_in") - sum("parts_out") >= 0 ? "+" : ""}${num(sum("parts_in") - sum("parts_out"))}`, `생김 ${num(sum("parts_in"))} · 씀 ${num(sum("parts_out"))}`),
    ].join("");
    byId("tenkeyEconChart").innerHTML = days.length ? chart(days) : '<p class="empty-panel">기록이 없습니다.</p>';
    byId("tenkeyEconReasons").innerHTML = reasons(d.reasons || []);
    const bal = new Map((d.balances || []).map((b) => [b.currency, b]));
    byId("tenkeyEconBalances").innerHTML = ["gems", "scrap", "parts"].map((cur) => {
      const b = bal.get(cur);
      const med = b?.median == null ? "—" : num(Math.round(Number(b.median)));
      const p90 = b?.p90 == null ? "—" : num(Math.round(Number(b.p90)));
      return `<div><dt>${esc(CUR[cur])} 보유 (계정 ${esc(num(b?.accounts || 0))})</dt><dd>${b ? `평균 ${esc(num(b.avg))} · 중앙 ${esc(med)} · 상위 10% ${esc(p90)} · 최대 ${esc(num(b.max))}` : "—"}</dd></div>`;
    }).join("");
    renderVipAndGacha(d);
  }

  function renderVipAndGacha(d) {
    const host = byId("tenkeyEconVipGacha");
    if (!host) return;
    const vip = d?.vip_funnel || d?.vip || null;
    const gacha = d?.gacha_funnel || d?.gacha || null;
    const reasonsList = Array.isArray(d?.reasons) ? d.reasons : [];
    const boxLedger = reasonsList.filter((r) => ["module_box", "rune_box", "rune_bought", "rune_free"].includes(r.reason))
      .reduce((acc, r) => acc + Number(r.events || 0), 0);
    const has103 = Boolean(
      (vip && (vip.starter_buyers != null || vip.vip_buyers != null || vip.active_subs != null)) ||
      (gacha && (gacha.open_1 != null || gacha.open_10 != null || gacha.free != null || gacha.gem != null))
    );

    const starters = vip?.starter_buyers ?? null;
    const vipBuyers = vip?.vip_buyers ?? vip?.converted ?? null;
    const convPct = vip?.starter_to_vip_pct ?? (Number(starters) > 0 && vipBuyers != null ? Math.min(100, Math.round(Number(vipBuyers) / Number(starters) * 1000) / 10) : null);
    const activeSubs = vip?.active_subs ?? vip?.active_30d ?? null;
    const completed30 = vip?.completed_30d ?? null;
    const curve = Array.isArray(vip?.claim_curve) ? vip.claim_curve : [];
    const curveMap = new Map(curve.map((r) => [Number(r.day), r]));
    const maxClaims = Math.max(1, ...curve.map((r) => Number(r.claims ?? r.rate ?? 0)));

    const g1 = gacha?.open_1 ?? gacha?.single ?? null;
    const g10 = gacha?.open_10 ?? gacha?.ten ?? null;
    const gSum = g1 != null && g10 != null ? Number(g1) + Number(g10) : 0;
    const pct1 = gSum > 0 ? Math.round(Number(g1) / gSum * 1000) / 10 : null;
    const pct10 = gSum > 0 ? Math.round((100 - pct1) * 10) / 10 : null;
    const gFree = gacha?.free ?? null;
    const gGem = gacha?.gem ?? null;
    const pityTotal = gacha?.pity_hits ?? gacha?.hard_pity_hits ?? null;
    const softPity = gacha?.soft_pity_hits ?? null;
    const encoreHits = gacha?.encore_hits ?? null;
    const fakeoutHits = gacha?.fakeout_hits ?? null;
    const pityBits = [
      pityTotal != null ? `천장 발동 ${num(pityTotal)}회` : "",
      softPity != null ? `소프트 천장 ${num(softPity)}회` : "",
      encoreHits != null ? `앙코르 ${num(encoreHits)}회` : "",
      fakeoutHits != null ? `페이크아웃 ${num(fakeoutHits)}회` : "",
      gacha?.avg_basic_misses != null ? `일반 평균 스택 ${num(gacha.avg_basic_misses)}` : "",
      gacha?.avg_rare_misses != null ? `고급 평균 스택 ${num(gacha.avg_rare_misses)}` : "",
    ].filter(Boolean);

    const kpi = (label, value, note, tone = "neutral") =>
      `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;

    const kpis = [
      kpi("스타터 → VIP 전환율", convPct != null ? `${convPct}%` : "—",
        vipBuyers != null && starters != null ? `VIP ${num(vipBuyers)} / 스타터 ${num(starters)}명` : "VIP 전환 집계 대기", convPct != null ? "good" : "quiet"),
      kpi("활성 30일 VIP 구독자", activeSubs != null ? `${num(activeSubs)}명` : "—",
        completed30 != null ? `30일 완주 ${num(completed30)}명` : "tk_vip_attendance 대기", activeSubs != null ? "good" : "quiet"),
      kpi("뽑기 1회 : 10회 비율", pct1 != null ? `${pct1}% : ${pct10}%` : "—",
        gSum > 0 ? `1회 ${num(g1)} · 10회 ${num(g10)}번` : "gacha_open 퍼널 대기", gSum > 0 ? "watch" : "quiet"),
      kpi("뽑기 재원 (무료 : 보석)", gFree != null && gGem != null ? `${num(gFree)} : ${num(gGem)}` : (boxLedger > 0 ? `${num(boxLedger)}건` : "—"),
        gFree != null ? `일반 ${num(gacha?.basic ?? 0)} · 고급 ${num(gacha?.rare ?? 0)}${gacha?.parts != null ? ` · 조각 ${num(gacha.parts)}` : ""}` : (boxLedger > 0 ? "장부 기준 상자 소비/획득 합계" : "집계 대기"), "neutral"),
    ].join("");

    const curveHtml = curve.length
      ? `<div class="tk-vip-curve" aria-label="D1~D30 VIP 출석 수령 곡선">${Array.from({ length: 30 }, (_, idx) => {
          const day = idx + 1;
          const row = curveMap.get(day) || {};
          const v = Number(row.claims ?? row.rate ?? 0);
          const h = Math.max(4, Math.round(v / maxClaims * 100));
          const tip = `D${day}: ${num(row.claims ?? 0)}명${row.rate != null ? ` (${row.rate}%)` : ""}`;
          return `<div class="tk-vip-curve-col" title="${esc(tip)}"><span class="tk-vip-curve-bar" style="height:${h}%"></span><small>${day === 1 || day % 5 === 0 ? `D${day}` : ""}</small></div>`;
        }).join("")}</div>`
      : '<p class="empty-panel">D1~D30 일차별 수령 곡선은 VIP 보석 출석(tk_vip_attendance) 구매·수령 데이터가 쌓이면 자동 표시됩니다.</p>';

    const gachaHtml = gSum > 0
      ? `<div class="tk-gacha-bar" role="img" aria-label="1회 ${esc(pct1)}% · 10회 ${esc(pct10)}%"><span class="is-1x" style="width:${pct1}%"></span><span class="is-10x" style="width:${pct10}%"></span></div>
         <p class="tk-sub">1회 뽑기 ${esc(num(g1))}회 (${esc(pct1)}%) · 10회 뽑기 ${esc(num(g10))}회 (${esc(pct10)}%)</p>${pityBits.length ? `<p class="tk-sub">천장 · 앙코르: ${esc(pityBits.join(" · "))}</p>` : ""}`
      : `<p class="empty-panel">1회 vs 10회 뽑기 비율은 뽑기 이벤트(gacha_open) 집계 데이터가 쌓이면 표시됩니다.${boxLedger > 0 ? ` (현재 장부상 상자 기록 ${esc(num(boxLedger))}건)` : ""}</p>`;

    host.innerHTML = `<div class="panel-heading"><div><p class="eyebrow">BM &amp; GACHA FUNNEL</p><h2 id="tenkeyEconVipTitle">VIP 보석 출석 · 모듈 뽑기 퍼널</h2><small>스타터 구매자의 VIP 30일 패스 전환, 일차별 수령 잔존 곡선, 1회·10회 뽑기 비중을 봅니다.</small></div><span class="tk-badge" data-tone="${has103 ? "good" : "quiet"}">${has103 ? "라이브" : "집계 대기"}</span></div>
      <div class="purchase-summary tenkey-summary">${kpis}</div>
      <div class="tk-103-split"><div><h3>D1 ~ D30 VIP 출석 수령 곡선</h3>${curveHtml}</div><div><h3>모듈 뽑기 1회 vs 10회 비중</h3>${gachaHtml}</div></div>`;
  }

  function renderV106Funnel(ins) {
    const host = byId("tenkeyEconV106Body");
    const badge = byId("tenkeyEconV106Badge");
    if (!host) return;
    const f = ins?.v106_funnel || null;
    if (!f) {
      if (badge) { badge.textContent = "집계 대기"; badge.dataset.tone = "quiet"; }
      host.innerHTML = '<p class="empty-panel">1.0.6 출석·광고 위치별 데이터를 불러오지 못했습니다.</p>';
      return;
    }
    const f7 = f.free_7d || {}, st7 = f.starter_7d || {}, v30 = f.vip_30d || {};
    const ads = Array.isArray(f.ad_placements) ? f.ad_placements : [];
    const totalAds = ads.reduce((t, r) => t + Number(r.views_30d || 0), 0);
    const maxAds = Math.max(1, ...ads.map((r) => Number(r.views_30d || 0)));
    if (badge) {
      badge.textContent = `최근 ${num(ins.days || state.days)}일 · 광고 ${num(totalAds)}회`;
      badge.dataset.tone = totalAds > 0 ? "good" : "quiet";
    }
    const kpis = `<div class="tk-v106-kpis">
      <article class="tk-v106-tile"><span>무료 7일 반복 출석 (누적)</span><strong>${esc(num(f7.users || 0))}명</strong><small>수령 ${esc(num(f7.claims || 0))}회 · 2주차+ 반복 ${esc(num(f7.repeat_users || 0))}명</small></article>
      <article class="tk-v106-tile"><span>7일 스타터 패키지 (누적)</span><strong>${esc(num(st7.users || 0))}명</strong><small>수령 ${esc(num(st7.claims || 0))}회 · 7일 완주 ${esc(num(st7.completed_7d || 0))}명</small></article>
      <article class="tk-v106-tile"><span>30일 VIP 보석 출석 (누적)</span><strong>${esc(num(v30.users || 0))}명</strong><small>활성 ${esc(num(v30.active_users || 0))}명 · 30일 완주 ${esc(num(v30.completed_30d || 0))}명</small></article>
    </div>`;
    const adRows = ads.length
      ? `<div class="tk-min-head"><div><h3>Android 보상형 광고 5종 위치별 효율</h3><small>최근 ${esc(num(ins.days || state.days))}일 기준 (괄호는 최근 7일) · 비중과 1일 평균 시청 횟수</small></div></div>
        <div class="tk-ad-rows">${ads.map((r) => {
          const v = Number(r.views_period ?? r.views_30d ?? 0);
          const w = v > 0 ? Math.max(3, Math.round(v / maxAds * 100)) : 0;
          const dAvg = r.daily_avg != null ? ` · 일평균 ${esc(Number(r.daily_avg).toFixed(1))}회` : "";
          return `<div class="tk-ad-row">
            <span class="tk-ad-name">${esc(r.label || r.placement)}</span>
            <div class="tk-ad-track"><div class="tk-ad-fill" style="width:${w}%"></div></div>
            <span class="tk-ad-stat"><b>${esc(num(v))}회</b> · ${esc(Number(r.share_pct || 0).toFixed(1))}%${dAvg} (7일 ${esc(num(r.views_7d || 0))})</span>
          </div>`;
        }).join("")}</div>`
      : '<p class="empty-panel">보상형 광고 시청 기록이 아직 없습니다.</p>';
    host.innerHTML = kpis + adRows;
  }

  async function load() {
    const req = (state.req = (state.req || 0) + 1);
    T.setMessage("tenkeyEconMessage", "불러오는 중입니다...");
    try {
      const [econ, ins] = await Promise.all([
        T.stats("economy.get", { days: state.days }),
        T.stats("liveops.insights", { days: Math.min(90, Math.max(7, state.days)) }).catch(() => null),
      ]);
      if (req !== state.req) return;
      state.data = econ;
      state.insights = ins;
      render();
      renderV106Funnel(ins);
      const older = state.data.live_from && state.data.first_day < state.data.live_from ? ` · ${state.data.live_from} 이전은 하루 요약으로 셉니다 (장부는 30일만 보관, 그날 사람 수는 하루 최대값).` : "";
      T.setMessage("tenkeyEconMessage", `베를린 날짜 ${state.data.first_day} ~ ${state.data.today} · 장부 기준이라 앱이 아직 못 보낸 기록은 빠질 수 있습니다.${older}`);
    } catch (error) {
      if (req !== state.req) return;
      T.report("tenkeyEconMessage", error);
    }
  }

  function mountEconomy() {
    if (!state.bound) {
      state.bound = true;
      byId("tenkeyEconomyView").addEventListener("click", (event) => {
        const b = event.target.closest("[data-tk-econ-days]");
        if (!b) return;
        state.days = Number(b.dataset.tkEconDays);
        document.querySelectorAll("[data-tk-econ-days]").forEach((x) => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
        load();
      });
    }
    load();
  }

  T.mountEconomy = mountEconomy;
  T.renderEconVipGacha = renderVipAndGacha;
})(window);
