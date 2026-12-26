// 10key Survival: 구매·젬, 랭킹 (보드), 감사 기록. Read-only views over what the server already keeps: purchase receipts
// verified with the stores, the gem ledger, the weekly / all-time boards (no automatic suspicious runs since 2026-10-24: sanctions are
// manual, a ban from the player detail), plus the audit rows
// of the admin writes (notices, bans, force-update settings).
(function attachConsoleTenkeyMore(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, time, duration, raceMs, pct, platformName, productName, boardName, faceName, dummyChip } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const state = { purchases: { bound: false, q: {}, unit: "day", money: null, monet: null, admob: null }, ranking: { bound: false, tab: "normal", rows: [] }, rareDraws: { bound: false, rows: [] }, audit: { bound: false } };
  // Money per purchase (owner 2026-11-24 night: country store, amount, expected net, totals by day / week / month): tenkey-console-stats
  // money.get (it also fills the store numbers of new purchases). Country names in Korean from the browser.
  const regionName = (() => { try { const d = new Intl.DisplayNames(["ko"], { type: "region" }); return (c) => (c ? `${d.of(c) || c}` : "—"); } catch (_e) { return (c) => c || "—"; } })();
  const cur = (v, c) => (v === null || v === undefined || v === "" ? "—" : `${Number(v).toLocaleString("ko-KR", { maximumFractionDigits: ["KRW", "JPY", "TWD", "HUF", "CLP", "IDR", "VND"].includes(c) ? 0 : 2 })} ${c || ""}`.trim());
  const eur = (v) => (v === null || v === undefined ? "—" : `€${Number(v).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  let purchasePager = null;

  const STATE_NAMES = { granted: ["결제 완료", "good"], sandbox: ["테스트 결제", "quiet"], refunded: ["환불", "risk"] };
  const cubesUsd = (cubes) => "USD " + (Number(cubes || 0) / 100).toFixed(2);  // Nekoland: 1 cube = USD 0.01 (owner 11-06)
  const playerLink = (id, name) => (id ? `<a class="player-identity-link" href="#/tenkey-players/${esc(id)}"><span class="player-identity-name">${esc(name || "(이름 없음)")}</span></a>` : esc(name || "—"));

  // ── 구매 · 젬 ──
  function purchaseRow(p) {
    const [label, tone] = STATE_NAMES[p.state] || [p.state, "quiet"];
    return `<tr><td data-label="시각">${esc(time(p.created_at))}</td>
      <td data-label="플레이어">${p.player_id ? playerLink(p.player_id, p.name) : `<span class="tk-sub">탈퇴한 계정 · ${esc(p.login_short || "—")}</span>`}</td>
      <td data-label="상품">${esc(productName(p.product_id))}<span class="tk-sub">${esc(p.product_id)}</span>${p.platform === "nekoland" && p.price_cents != null ? `<span class="tk-sub">${esc(num(p.price_cents))} 큐브 (${esc(cubesUsd(p.price_cents))})</span>` : ""}</td>
      ${moneyCells(p)}
      <td data-label="상태"><span class="tk-badge" data-tone="${tone}">${esc(label)}</span></td>
      <td data-label="주문 번호 끝"><code>${esc(p.order_tail || "—")}</code></td>
      <td data-label="환불">${esc(p.refunded_at ? `${time(p.refunded_at)}${p.refund_reason_category ? ` · ${p.refund_reason_category}` : ""}` : "—")}</td></tr>`;
  }

  function moneyCells(p) {
    const m = state.purchases.money?.items?.[p.id];
    const where = `${esc(platformName(p.platform))}<span class="tk-sub">${esc(m ? regionName(m.country) : p.platform === "nekoland" ? "—" : "확인 중")}</span>`;
    if (!m) return `<td data-label="스토어 · 나라">${where}</td><td data-label="결제 금액" class="tk-num">—</td><td data-label="예상 순수익" class="tk-num">—</td>`;
    const src = m.net_source === "store" ? "스토어 값" : m.net_source === "estimate" ? `예상 (부가세 ${Math.round(Number(m.vat_rate || 0) * 1000) / 10}%, 수수료 15%)` : (m.note || "금액 못 받음");
    return `<td data-label="스토어 · 나라">${where}</td>
      <td data-label="결제 금액" class="tk-num">${esc(cur(m.price, m.currency))}<span class="tk-sub">${esc(eur(m.price_eur))}</span></td>
      <td data-label="예상 순수익" class="tk-num">${esc(eur(m.net_eur))}<span class="tk-sub">${esc(src)}</span></td>`;
  }

  function periodLabel(day, unit) {
    const d = new Date(`${day}T00:00:00Z`);
    if (unit === "month") return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`;
    if (unit === "week") { const e = new Date(d.getTime() + 6 * 86400000); return `${d.getUTCMonth() + 1}. ${d.getUTCDate()}. ~ ${e.getUTCMonth() + 1}. ${e.getUTCDate()}.`; }
    return `${d.getUTCMonth() + 1}. ${d.getUTCDate()}. (${"일월화수목금토"[d.getUTCDay()]})`;
  }

  function renderMoney() {
    const m = state.purchases.money;
    if (!m) { byId("tenkeyMoneyTable").innerHTML = '<tr><td colspan="7" class="empty-panel">매출을 불러오지 못했습니다.</td></tr>'; return; }
    // Periods that ended before the launch (2026-11-24) hold only zeros (test purchases were voided): left out.
    const LAUNCH = "2026-11-24";
    const ends = (p) => { const d = new Date(`${p}T00:00:00Z`); if (m.unit === "week") d.setUTCDate(d.getUTCDate() + 6); if (m.unit === "month") { d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); } return d.toISOString().slice(0, 10); };
    const rows = (m.periods || []).filter((r) => ends(r.period) >= LAUNCH);
    const total = (r) => Number(r.iap_net_eur || 0) + Number(r.app_net_eur || 0);
    const label = { day: "오늘", week: "이번 주", month: "이번 달" }[m.unit] || "이번";
    const now = rows[0] || {}, prev = rows[1] || {};
    const sumAll = rows.reduce((t, r) => t + total(r), 0);
    byId("tenkeyMoneyFacts").innerHTML = [
      [`${label} 순수익`, eur(total(now))], [`${label} 결제액 (인앱 + 앱)`, eur(Number(now.iap_gross_eur || 0) + Number(now.app_gross_eur || 0))],
      [`${{ day: "어제", week: "지난주", month: "지난달" }[m.unit] || "앞 기간"} 순수익`, eur(total(prev))], [`표시 기간 합계 (${rows.length}${{ day: "일", week: "주", month: "개월" }[m.unit]})`, eur(sumAll)],
    ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    byId("tenkeyMoneyTable").innerHTML = rows.map((r) => `<tr>
      <td data-label="기간">${esc(periodLabel(r.period, m.unit))}</td>
      <td data-label="인앱 건수" class="tk-num">${esc(num(r.iap_count))}${r.iap_unpriced ? `<span class="tk-sub">금액 확인 중 ${esc(num(r.iap_unpriced))}</span>` : ""}</td>
      <td data-label="인앱 결제액" class="tk-num">${esc(eur(r.iap_gross_eur))}</td><td data-label="인앱 순수익" class="tk-num">${esc(eur(r.iap_net_eur))}</td>
      <td data-label="앱 판매" class="tk-num">${esc(num(r.app_units))}</td><td data-label="앱 판매 순수익" class="tk-num">${esc(eur(r.app_net_eur))}</td>
      <td data-label="순수익 합계" class="tk-num"><strong>${esc(eur(total(r)))}</strong></td></tr>`).join("");
  }

  async function loadMoney() {
    try {
      state.purchases.money = await T.stats("money.get", { unit: state.purchases.unit, periods: state.purchases.unit === "day" ? 14 : state.purchases.unit === "week" ? 12 : 12 });
    } catch (_e) {
      state.purchases.money = null;
    }
    renderMoney();
  }

  const AD_SOURCE_LABELS = {
    grandfathered: "기존 유료 보호", paid_app: "유료 앱 · 웹", free_sale_new: "무료 신규 (광고 ON)",
    "iap:tk_remove_ads": "광고 제거 구매", "iap:tk_remove_ads_offer": "광고 제거 할인 구매",
    "iap:tk_remove_ads_plus": "광고 제거 Plus 구매", "iap:tk_remove_ads_plus_offer": "광고 제거 Plus 할인",
  };
  const adSourceLabel = (s) => AD_SOURCE_LABELS[s] || (String(s || "").startsWith("admin:") ? "운영자 부여" : String(s || "—"));

  function renderPricingCanon() {
    const host = byId("tenkeyPricingCanonBody");
    if (!host || host.dataset.rendered === "1") return;
    const tiers = T.PRICING_TIERS || [];
    host.innerHTML = `<div class="table-scroll"><table>
      <thead><tr><th>USD</th><th>한국 (KRW)</th><th>일본 (JPY)</th><th>유로 (EUR)</th><th>홍콩 (HKD)</th><th>대만 (TWD)</th><th>10KEY 적용 상품</th></tr></thead>
      <tbody>${tiers.map((t) => `<tr${t.skus !== "—" ? "" : ' class="is-dim"'}><td><strong>${esc(t.usd)}</strong></td><td>${esc(t.krw)}</td><td>${esc(t.jpy)}</td><td>${esc(t.eur)}</td><td>${esc(t.hkd)}</td><td>${esc(t.twd)}</td><td>${esc(t.skus)}</td></tr>`).join("")}</tbody>
    </table></div>`;
    host.dataset.rendered = "1";
  }

  function renderMonetization() {
    const host = byId("tenkeyMonetContent");
    const badge = byId("tenkeyMonetModelBadge");
    if (!host) return;
    renderPricingCanon();
    const m = state.purchases.monet;
    if (!m) {
      if (badge) { badge.dataset.tone = "quiet"; badge.textContent = "집계 대기"; }
      host.innerHTML = '<p class="empty-panel">수익·광고 코호트 요약 데이터를 불러오지 못했습니다.</p>';
      return;
    }
    const pm = m.platform_mode || {};
    const at = m.ad_totals || {};
    const ra = m.rewarded_ads || {};
    const rs = m.race_settlements || {};
    const ent = m.entitlement_counts || {};
    if (badge) {
      badge.dataset.tone = pm.free_sale_android ? "good" : "watch";
      badge.textContent = `Android ${pm.free_sale_android ? "무료·광고" : "유료"} / iOS ${pm.free_sale_ios ? "무료 세일" : "유료"}`;
    }
    const card = (label, value, note, tone = "neutral") =>
      `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;
    const admob = state.purchases.admob;
    const admobStrip = admob?.ok
      ? `<span class="tk-badge" data-tone="good">AdMob API 연동 · 오늘 ${esc(num(admob.d1?.impressions || 0))}회 ($${Number(admob.d1?.earnings_usd || 0).toFixed(2)}) · ${admob.d30 ? `30일 $${Number(admob.d30.earnings_usd || 0).toFixed(2)}` : `7일 $${Number(admob.d7?.earnings_usd || 0).toFixed(2)}`}</span>`
      : '<span>AdMob 광고 매출은 <a href="https://admob.google.com/v2/home" target="_blank" rel="noopener">Google AdMob</a> 대시보드에서 확인</span>';
    const strip = `<div class="tk-monet-strip">
      <span class="tk-badge" data-tone="${pm.free_sale_android ? "good" : "watch"}">Android ${pm.free_sale_android ? "영구 무료 + AdMob/IAP" : "유료 앱"}</span>
      <span class="tk-badge" data-tone="${pm.free_sale_ios ? "risk" : "good"}">iOS ${pm.free_sale_ios ? "무료 세일 + 광고 ON" : "유료 앱 · 자동 광고 제거"}</span>
      <span class="tk-badge" data-tone="${pm.offline_open ? "good" : "quiet"}">오프라인 보상(1.0.6 전체 개방) ${pm.offline_open ? "ON" : "OFF"}</span>
      ${admobStrip}
    </div>`;
    const admobCard = admob?.ok
      ? card(admob.d30 ? "AdMob 광고 수익 (30일)" : "AdMob 광고 수익 (7일)", `$${Number((admob.d30 || admob.d7)?.earnings_usd || 0).toFixed(2)}`,
          `오늘 ${num(admob.d1?.impressions || 0)}회 ($${Number(admob.d1?.earnings_usd || 0).toFixed(2)}) · 7일 ${num(admob.d7?.impressions || 0)}회 ($${Number(admob.d7?.earnings_usd || 0).toFixed(2)})${admob.d30 ? ` · 30일 ${num(admob.d30.impressions || 0)}회` : ""}`, "good")
      : "";
    const kpis = `<div class="purchase-summary tenkey-summary">
      ${card("광고 없음 계정", `${num(at.ad_free_accounts)}명`, `기존 보호 ${num(at.grandfathered_accounts)} · 광고제거 구매 ${num(at.iap_remove_ads_accounts)}`, "good")}
      ${card("광고 노출 코호트", `${num(at.ad_enabled_accounts)}명`, `48시간 할인 진행 중 ${num(at.offer_48h_active)}명`, at.ad_enabled_accounts > 0 ? "watch" : "quiet")}
      ${card(`보상형 광고 (${m.days || 30}일 · AOS)`, `${num(Number(ra.revive_window || 0) + Number(ra.gem_claims_window || 0) + Number(ra.box_claims_window || 0) + Number(ra.race_refills_window || 0) + Number(ra.race_doubles_window || 0))}회`, `부활 ${num(ra.revive_window || 0)} · 보석 ${num(ra.gem_claims_window || 0)} (${num(ra.gem_amount_window || 0)}개) · 상자 ${num(ra.box_claims_window || 0)} · 레이싱 ${num(Number(ra.race_refills_window || 0) + Number(ra.race_doubles_window || 0))}`, "neutral")}
      ${admobCard}
      ${card("핵심 패키지 보유", `성장펀드 ${num(ent.growth_fund || 0)} · VIP ${num(ent.vip_attendance || 0)}`, `광고제거 ${num(ent.remove_ads || 0)} · 로봇 ${num(ent.transformer || 0)} · 7일스타터 ${num(ent.starter_7d || 0)}`, "neutral")}
      ${card("레이싱 2주 정산", `${num(rs.total_claims || 0)}건 · ${num(rs.total_gems || 0)}보석`, `현재 시즌 ${rs.cur_season || "—"} · 라이브 밸런스 조정 ${(m.knobs_103_overrides || []).length}개`, "neutral")}
    </div>`;
    const storeRows = (m.store_by_platform || []).map((r) => {
      const sLabel = r.store === "google" ? "Google Play" : r.store === "apple" ? "App Store" : r.store;
      const kLabel = r.kind === "app" ? (r.store === "google" ? "앱 판매 (무료화 이전)" : "유료 앱 판매") : "인앱 결제 (IAP)";
      return `<tr><td>${esc(sLabel)}</td><td>${esc(kLabel)}</td><td class="tk-num">${esc(num(r.units_window))} / ${esc(num(r.units_total))}</td><td class="tk-num">${esc(eur(r.net_eur_window))}</td><td class="tk-num"><strong>${esc(eur(r.net_eur_total))}</strong></td></tr>`;
    }).join("") || '<tr><td colspan="5" class="empty-panel">스토어 보고서 데이터 없음</td></tr>';
    const cohortRows = (m.ad_free_cohorts || []).map((c) =>
      `<tr><td>${esc(c.signup_platform === "legacy" ? "기존 가입(분류 전)" : platformName(c.signup_platform))}</td><td><span class="tk-badge" data-tone="${c.ad_free ? "good" : "risk"}">${c.ad_free ? "광고 없음" : "광고 ON"}</span></td><td>${esc(adSourceLabel(c.ad_free_source))}</td><td class="tk-num">${esc(num(c.accounts))}</td><td class="tk-num">${esc(num(c.active_window))}</td></tr>`
    ).join("") || '<tr><td colspan="5" class="empty-panel">코호트 데이터 없음</td></tr>';
    const skuRows = (m.sku_breakdown || []).map((s) =>
      `<tr><td>${esc(productName(s.product_id))}<span class="tk-sub">${esc(s.product_id)}</span></td><td class="tk-num">${esc(num(s.granted_window))} / ${esc(num(s.granted_total))}</td><td class="tk-num">${esc(num(s.unique_buyers))}</td><td class="tk-num">${esc(num(s.refunded_total))}</td><td class="tk-num"><strong>${esc(eur(s.net_eur_total))}</strong></td></tr>`
    ).join("") || '<tr><td colspan="5" class="empty-panel">실결제 SKU 기록 없음</td></tr>';
    host.innerHTML = `${strip}${kpis}<div class="tk-monet-grid">
      <div><h3>스토어 · 유형별 매출 분해 (최근 ${esc(m.days || 30)}일 / 누적)</h3><div class="table-scroll"><table><thead><tr><th>스토어</th><th>유형</th><th class="tk-num">건수 (기간/누적)</th><th class="tk-num">기간 순수익</th><th class="tk-num">누적 순수익</th></tr></thead><tbody>${storeRows}</tbody></table></div></div>
      <div><h3>가입 플랫폼 · 광고 제거 코호트</h3><div class="table-scroll"><table><thead><tr><th>가입 플랫폼</th><th>광고</th><th>근거</th><th class="tk-num">계정</th><th class="tk-num">기간 활성</th></tr></thead><tbody>${cohortRows}</tbody></table></div></div>
    </div>
    <div style="margin-top:14px"><h3>상품(SKU)별 결제 · 순수익</h3><div class="table-scroll"><table><thead><tr><th>상품</th><th class="tk-num">결제 (기간/누적)</th><th class="tk-num">구매자</th><th class="tk-num">환불</th><th class="tk-num">누적 순수익</th></tr></thead><tbody>${skuRows}</tbody></table></div></div>`;
  }

  async function loadMonetization() {
    try {
      const rawRange = state.purchases.q.range;
      const days = rawRange === 0 || rawRange === "0" ? 365 : (Number(rawRange) || 30);
      const [monet, pulse] = await Promise.all([
        T.stats("monetization.summary", { days }),
        T.stats("overview.pulse", { days: 7 }).catch(() => null),
      ]);
      state.purchases.monet = monet;
      state.purchases.admob = pulse?.admob_api || null;
    } catch (_e) {
      state.purchases.monet = null;
    }
    renderMonetization();
  }

  async function loadPurchases(page = 1) {
    T.setMessage("tenkeyPurchasesMessage", "구매 기록을 불러오는 중입니다...");
    try {
      const q = state.purchases.q;
      const [result] = await Promise.all([
        T.call("purchases.list", { range_days: q.range ?? 30, platform: q.platform || undefined, state: q.state || undefined, query: q.query || "", page }),
        loadMoney(),
        loadMonetization(),
      ]);
      const d = result.data;
      purchasePager.st.page = page;
      purchasePager.st.total = Number(d.total || 0);
      const s = d.summary || {};
      const set = (name, value) => { byId("tenkeyPurchaseSummary").querySelector(`[data-tk-summary="${name}"]`).textContent = value; };
      set("total", num(s.total)); set("granted", num(s.granted)); set("sandbox", num(s.sandbox)); set("refunded", num(s.refunded));
      set("refundRate", Number(s.granted) + Number(s.refunded) > 0 ? pct(s.refunded, Number(s.granted) + Number(s.refunded)) : "—");
      const g = s.gems || {};
      const ent = state.purchases.monet?.entitlement_counts || {};
      byId("tenkeyGemFacts").innerHTML = [
        ["기간 안에 받은 보석", num(g.granted_range)], ["기간 안에 쓴 보석", num(g.spent_range)],
        ["지금까지 받은 보석", num(g.granted_all)], ["지금까지 쓴 보석", num(g.spent_all)],
        ["장부 합계 (받음 − 씀)", num(Number(g.granted_all || 0) - Number(g.spent_all || 0))], ["장부가 있는 계정", num(g.wallets)],
        ["광고 제거 보유", num(ent.remove_ads ?? 0)], ["성장 펀드 보유", num(ent.growth_fund ?? 0)],
        ["상품별 결제", (s.by_product || []).map((x) => `${productName(x.product)} ${x.n}건`).join(" · ") || "—"],
        ["네코랜드 결제 (1 큐브 = 1 센트)", `${num(s.nekoland)}건 · ${num(s.nekoland_cubes)} 큐브 (${cubesUsd(s.nekoland_cubes)})`],
      ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
      byId("tenkeyPurchaseTotal").textContent = `${num(d.total)}건`;
      byId("tenkeyPurchasesTable").innerHTML = (d.rows || []).length ? d.rows.map(purchaseRow).join("") : '<tr><td colspan="9" class="empty-panel">조건에 맞는 구매 기록이 없습니다. 아직 스토어 결제가 없을 수 있습니다.</td></tr>';
      purchasePager.draw();
      T.setMessage("tenkeyPurchasesMessage", "환불은 스토어에서 환불 알림을 받거나 확인한 뒤에만 표시됩니다 (자동 알림 연결 전에는 늦을 수 있음).");
    } catch (error) {
      T.report("tenkeyPurchasesMessage", error);
    }
  }

  function mountPurchases() {
    const st = state.purchases;
    if (!st.bound) {
      st.bound = true;
      purchasePager = T.pager({ prev: "tenkeyPurchasesPrevious", next: "tenkeyPurchasesNext", label: "tenkeyPurchasesPage" }, 50, loadPurchases);
      byId("tenkeyMoney").addEventListener("click", (event) => {
        const b = event.target.closest("[data-tk-money-unit]");
        if (!b) return;
        st.unit = b.dataset.tkMoneyUnit;
        document.querySelectorAll("[data-tk-money-unit]").forEach((x) => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
        loadMoney();
      });
      byId("tenkeyPurchaseFilterForm").addEventListener("submit", (event) => {
        event.preventDefault();
        st.q = { range: Number(byId("tenkeyPurchaseRange").value), platform: byId("tenkeyPurchasePlatform").value, state: byId("tenkeyPurchaseState").value, query: byId("tenkeyPurchaseQuery").value.trim() };
        loadPurchases(1);
      });
    }
    loadPurchases(purchasePager.st.page || 1);
  }

  // ── 랭킹 ──
  const boardLabel = boardName;
  const RACE_FORMS = { tenkey: "텐키 그대로", drift: "DRIFT", robot: "로봇" };
  const MODULE_NAMES = {
    rn_ceramic: "세라믹축", rn_overclock: "오버클럭 칩", rn_mouse: "고급마우스", rn_spring: "윤활 스프링",
    rn_battery: "대용량 배터리", rn_charger: "고속 충전기", rn_housing: "알루미늄 하우징", rn_bt: "블루투스 수신기",
    rn_wifi: "와이파이", rn_signal: "수상한 2.4G 신호", rn_heatsink: "방열판", rn_goldjack: "금도금잭",
    rn_gpu: "그래픽카드", rn_stabilizer: "스테빌라이저", rn_cable: "꼬임 케이블", rn_fan: "쿨링팬",
    rn_ram: "램", rn_ssd: "M.2 SSD", rn_psu: "파워 서플라이", rn_powerbank: "보조배터리",
    rn_surge: "멀티탭", rn_ups: "UPS 전원", rn_socket: "핫스왑 소켓", rn_solder: "납땜 인두",
  };

  // 칭호 · 플랫폼 · 빌드 (owner 2026-11-25: "랭킹보드에 있는 유저에 대해서 칭호장착 여부나 aos인지 ios인지 빌드가 뭔지"), from
  // admin_board_v2: the equipped title (none = 장착 안 함) with how many it holds; the platform and build of the run behind this
  // record, and the newest run's when that is another platform or build. A v1 answer (no such fields) shows "—".
  function boardTitle(r) {
    if (!("title_id" in r)) return "—";
    const owned = Number(r.titles_owned || 0);
    return r.title_id
      ? `<span class="tk-badge" data-tone="good">${esc(T.titleInfo ? T.titleInfo(r.title_id).name : r.title_id)}</span><span class="tk-sub">장착 중 · 보유 ${esc(num(owned))}개</span>`
      : `<span class="tk-sub">장착 안 함${owned ? ` · 보유 ${esc(num(owned))}개` : ""}</span>`;
  }
  const buildText = (platform, version, build) => [platformName(platform), [version, build !== null && build !== undefined ? `(${build})` : ""].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  function boardBuild(r) {
    if (!("rec_platform" in r) && !("now_platform" in r)) return "—";
    const rec = r.rec_platform ? buildText(r.rec_platform, r.rec_version, r.rec_build) : "";
    const now = r.now_platform ? buildText(r.now_platform, r.now_version, r.now_build) : "";
    if (!rec && !now) return "—";
    const moved = now && rec && (r.now_platform !== r.rec_platform || String(r.now_build ?? "") !== String(r.rec_build ?? ""));
    return `${esc(rec || now)}<span class="tk-sub">${moved ? `최근 판 ${esc(now)}${r.now_at ? ` · ${esc(time(r.now_at))}` : ""}` : rec ? "이 기록의 판 기준" : "최근 판 기준"}</span>`;
  }

  function boardRow(r) {
    const isDummy = Boolean(r.is_dummy);
    const hidden = !r.eligible;
    const status = r.banned ? [isDummy ? "숨김" : "정지", "risk"] : hidden ? ["옛 점수 규칙", "quiet"] : ["순위 반영", "good"];
    const rowClasses = [hidden ? "is-dim" : "", isDummy ? "is-dummy-row" : ""].filter(Boolean).join(" ");
    const skinLabel = faceName(r.dummy_face || "robot");
    const playerSub = isDummy
      ? `운영자 더미 · ${skinLabel}`
      : (r.provider === "crazygames" ? "CrazyGames 로그인" : "앱 게스트 계정");
    const titleCell = isDummy ? '<span class="tk-sub">시즌 칭호 제외</span>' : boardTitle(r);
    const platformCell = isDummy
      ? `${esc(skinLabel)}<span class="tk-sub">장착 스킨${r.depth != null ? ` · 깊이 ${esc(num(r.depth))}m` : ""}${r.cleared ? " · 클리어" : ""}</span>`
      : boardBuild(r);
    const dummyActions = isDummy
      ? `<div class="tk-dummy-row-actions"><button type="button" class="tk-mini" data-dummy-edit="${esc(r.player_id)}">수정</button><button type="button" class="tk-mini" data-dummy-toggle="${esc(r.player_id)}">${r.banned ? "노출" : "숨김"}</button><button type="button" class="tk-mini is-danger" data-dummy-delete="${esc(r.player_id)}">삭제</button></div>`
      : "";
    return `<tr${rowClasses ? ` class="${rowClasses}"` : ""} data-board-player="${esc(r.player_id)}"><td class="tk-num" data-label="순위"><strong>${r.rank ? esc(num(r.rank)) : "—"}</strong></td>
      <td data-label="플레이어">${playerLink(r.player_id, r.name)}${isDummy ? ` ${dummyChip()}` : ""}<span class="tk-sub">${esc(playerSub)}</span></td>
      <td data-label="칭호">${titleCell}</td><td data-label="플랫폼 · 빌드">${platformCell}</td>
      <td class="tk-num" data-label="점수">${esc(num(r.score))}</td><td class="tk-num" data-label="레벨">${esc(r.level)}</td>
      <td data-label="시간">${esc(duration(r.time_ms))}</td><td data-label="기록 시각">${esc(time(r.achieved_at))}</td>
      <td data-label="상태"><span class="tk-badge" data-tone="${status[1]}">${esc(status[0])}</span>${dummyActions}</td></tr>`;
  }

  function openDummyForm(row = null) {
    const form = byId("tenkeyDummyForm");
    if (!form) return;
    form.hidden = false;
    form.elements.player_id.value = row?.player_id || "";
    form.elements.name.value = row?.name || "";
    form.elements.score.value = row?.score != null ? String(row.score) : "";
    form.elements.face.value = row?.dummy_face || "robot";
    form.elements.level.value = row?.level != null ? String(row.level) : "30";
    form.elements.time_sec.value = row?.time_ms != null ? String(Math.round(Number(row.time_ms) / 1000)) : "1420";
    form.elements.depth.value = row?.depth != null ? String(row.depth) : "185";
    form.elements.cleared.checked = row ? row.cleared !== false : true;
    form.elements.banned.checked = Boolean(row?.banned);
    form.elements.reason.value = "";
    if (byId("tenkeyDummyFormTitle")) byId("tenkeyDummyFormTitle").textContent = row ? `더미 수정 · ${row.name}` : "더미 랭킹 추가";
    if (byId("tenkeyDummySubmitBtn")) byId("tenkeyDummySubmitBtn").textContent = row ? "수정 저장" : "더미 저장";
    T.setMessage("tenkeyDummyFormMessage", "");
    form.elements.name.focus();
  }

  function closeDummyForm() {
    const form = byId("tenkeyDummyForm");
    if (!form) return;
    form.hidden = true;
    form.reset();
    form.elements.player_id.value = "";
    T.setMessage("tenkeyDummyFormMessage", "");
  }

  async function submitDummyForm(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const playerId = form.elements.player_id.value.trim() || null;
      const name = form.elements.name.value.trim();
      const score = Number(form.elements.score.value);
      const face = form.elements.face.value;
      const level = Number(form.elements.level.value);
      const timeSec = Number(form.elements.time_sec.value);
      const depth = Number(form.elements.depth.value);
      const cleared = Boolean(form.elements.cleared.checked);
      const banned = Boolean(form.elements.banned.checked);
      const reason = form.elements.reason.value.trim();
      const payload = {
        ...(playerId ? { player_id: playerId } : {}),
        name, score, face, level, time_ms: Math.round(timeSec * 1000), depth, cleared, banned, reason,
      };
      const title = playerId ? "더미 랭킹 수정" : "더미 랭킹 추가";
      const summary = `${name} · ${num(score)}점 · ${faceName(face)} · Lv ${level}${banned ? " (숨김)" : ""}\n이번 시즌과 전체 기간 보드에 즉시 반영됩니다.\n사유: ${reason}`;
      if (!await root.ConsoleApp.confirmChange(title, summary)) return;
      T.setMessage("tenkeyDummyFormMessage", "더미를 저장하는 중입니다...");
      await T.call("ranking.dummy_save", payload, form);
      closeDummyForm();
      await loadBoard();
      T.setMessage("tenkeyBoardMessage", playerId ? `더미 ${name} 설정을 저장했습니다.` : `더미 ${name}을(를) 랭킹에 추가했습니다.`);
    } catch (error) {
      T.report("tenkeyDummyFormMessage", error);
    } finally {
      finish();
    }
  }

  async function loadBoard() {
    T.setMessage("tenkeyBoardMessage", "랭킹을 불러오는 중입니다...");
    const select = byId("tenkeyBoardSelect");
    const customInput = byId("tenkeyBoardCustom");
    try {
      const custom = (customInput?.value || "").trim();
      const board = custom || select.value || "week";
      const mode = state.ranking.tab === "hard" ? "hard" : undefined;
      const result = await T.call("ranking.board", { board, ...(mode ? { mode } : {}), limit: Number(byId("tenkeyBoardLimit").value) });
      const d = result.data;
      state.ranking.rows = d.rows || [];
      const keep = select.value;
      select.innerHTML = ['<option value="week">이번 시즌</option>', '<option value="all">전체 기간</option>',
        ...(d.boards || []).filter((b) => b !== "all" && !(board === "week" && b === d.board)).map((b) => `<option value="${esc(b)}">${esc(boardLabel(b))}</option>`)].join("");
      if (!custom && Array.from(select.options).some((o) => o.value === keep)) select.value = keep;
      const modeTag = state.ranking.tab === "hard" ? "하드" : "노멀";
      byId("tenkeyBoardTitle").textContent = `${modeTag} 랭킹 보드 · ${boardLabel(board === "week" && d.board ? d.board : board)}`;
      byId("tenkeyBoardTotal").textContent = `순위 반영 ${num(d.total)}명`;
      byId("tenkeyBoardMeta").textContent = `보드 ${d.board} · 점수 규칙 ${d.current_rules}${d.ends ? ` · 시즌 끝 ${time(d.ends)}` : ""}. 앱에 보이는 순위 그대로입니다. 정지된 플레이어와 옛 점수 규칙의 기록은 순위 없이 흐리게 보입니다.`;
      byId("tenkeyBoardTable").innerHTML = state.ranking.rows.length ? state.ranking.rows.map(boardRow).join("") : '<tr><td colspan="9" class="empty-panel">이 보드에는 아직 기록이 없습니다.</td></tr>';
      T.setMessage("tenkeyBoardMessage", "");
    } catch (error) {
      T.report("tenkeyBoardMessage", error);
    }
  }

  function raceRow(r) {
    const isDummy = r.is_dummy === true;
    const hidden = r.eligible === false || r.banned === true || r.excluded === true;
    const status = r.banned ? ["정지", "risk"] : isDummy ? ["더미 표시", "dummy"] : hidden ? ["제외", "quiet"] : ["순위 반영", "good"];
    const name = r.nickname || r.name || "(이름 없음)";
    const pid = r.player_id || r.account_id;
    const titleLabel = r.title_id ? (T.titleInfo ? T.titleInfo(r.title_id).name : r.title_id) : "";
    const sub = isDummy
      ? [r.public_id, r.dummy_face ? faceName(r.dummy_face) : "", "랭킹 더미"].filter(Boolean).join(" · ")
      : [r.public_id, titleLabel, r.provider === "crazygames" ? "CrazyGames 로그인" : "앱 계정"].filter(Boolean).join(" · ");
    const partsVal = r.parts ?? r.race_parts;
    return `<tr${hidden ? ' class="is-dim"' : ""}><td class="tk-num" data-label="순위"><strong>${r.rank ? esc(num(r.rank)) : "—"}</strong></td>
      <td data-label="플레이어">${playerLink(pid, name)}${isDummy ? ` ${dummyChip()}` : ""}<span class="tk-sub">${esc(sub)}</span></td>
      <td class="tk-num" data-label="최고 기록"><strong>${esc(raceMs(r.best_ms))}</strong></td>
      <td data-label="형태">${esc(RACE_FORMS[r.form] || r.form || "—")}</td>
      <td class="tk-num" data-label="부품">${esc(num(partsVal))}</td>
      <td data-label="플랫폼">${esc(isDummy ? "더미" : platformName(r.platform))}</td>
      <td data-label="기록 시각">${esc(time(r.achieved_at))}</td>
      <td data-label="상태"><span class="tk-badge" data-tone="${status[1]}">${esc(status[0])}</span></td></tr>`;
  }

  async function loadRaceBoard() {
    T.setMessage("tenkeyBoardMessage", "레이싱 랭킹을 불러오는 중입니다...");
    const select = byId("tenkeyRaceSeason");
    const customInput = byId("tenkeyRaceSeasonCustom");
    try {
      const custom = (customInput?.value || "").trim();
      const season = custom || select?.value || "week";
      const limit = Number(byId("tenkeyRaceLimit")?.value || 50);
      const result = await T.call("race.board", { season, limit });
      const d = result.data || {};
      const rows = Array.isArray(d.rows) ? d.rows : Array.isArray(d) ? d : [];
      if (select) {
        const keep = select.value || "week";
        const seasons = (Array.isArray(d.seasons) ? d.seasons : []).filter((s) => s && s !== "week");
        select.innerHTML = ['<option value="week">현재 레이싱 시즌</option>',
          ...seasons.map((s) => `<option value="${esc(s)}">${esc(boardLabel(s))}</option>`)].join("");
        if (!custom && Array.from(select.options).some((o) => o.value === keep)) select.value = keep;
      }
      const activeSeason = d.season || season;
      const endsAt = d.ends_at || d.ends;
      byId("tenkeyRaceTitle").textContent = `레이싱 보드 · ${boardLabel(activeSeason)}`;
      byId("tenkeyRaceTotal").textContent = `순위 반영 ${num(d.total ?? rows.length)}명`;
      byId("tenkeyRaceMeta").textContent = `시즌 ${activeSeason}${endsAt ? ` · 시즌 마감 ${time(endsAt)}` : ""} · 최단 완주 시간(m:ss.mmm) 순위입니다.`;
      byId("tenkeyRaceTable").innerHTML = rows.length ? rows.map(raceRow).join("") : '<tr><td colspan="8" class="empty-panel">이 레이싱 시즌에는 아직 완주 기록이 없습니다.</td></tr>';
      T.setMessage("tenkeyBoardMessage", "");
    } catch (error) {
      if (error?.message === "unknown_action") {
        byId("tenkeyRaceTable").innerHTML = '<tr><td colspan="8" class="empty-panel">서버에 레이싱 랭킹 기능이 아직 배포되지 않았습니다.</td></tr>';
        T.setMessage("tenkeyBoardMessage", "서버에 레이싱 랭킹(race.board)이 아직 배포되지 않았습니다.", true);
        return;
      }
      T.report("tenkeyBoardMessage", error);
    }
  }

  function syncRankingTab() {
    const isRace = state.ranking.tab === "race";
    const isNormal = state.ranking.tab === "normal";
    document.querySelectorAll("[data-tk-rank-tab]").forEach((btn) => {
      const on = btn.dataset.tkRankTab === state.ranking.tab;
      btn.setAttribute("aria-pressed", String(on));
    });
    if (byId("tenkeyBoardForm")) byId("tenkeyBoardForm").hidden = isRace;
    if (byId("tenkeyBoardPanel")) byId("tenkeyBoardPanel").hidden = isRace;
    if (byId("tenkeyDummyAddBtn")) byId("tenkeyDummyAddBtn").hidden = !isNormal;
    if (!isNormal) closeDummyForm();
    if (byId("tenkeyRaceForm")) byId("tenkeyRaceForm").hidden = !isRace;
    if (byId("tenkeyRacePanel")) byId("tenkeyRacePanel").hidden = !isRace;
  }

  function mountRanking() {
    if (!state.ranking.bound) {
      state.ranking.bound = true;
      byId("tenkeyBoardForm").addEventListener("submit", (event) => { event.preventDefault(); loadBoard(); });
      byId("tenkeyBoardSelect")?.addEventListener("change", () => {
        if (byId("tenkeyBoardCustom")) byId("tenkeyBoardCustom").value = "";
      });
      byId("tenkeyDummyAddBtn")?.addEventListener("click", () => openDummyForm(null));
      byId("tenkeyDummyCancelBtn")?.addEventListener("click", closeDummyForm);
      byId("tenkeyDummyForm")?.addEventListener("submit", submitDummyForm);
      byId("tenkeyBoardTable")?.addEventListener("click", async (event) => {
        const editBtn = event.target.closest("[data-dummy-edit]");
        if (editBtn) {
          const row = state.ranking.rows.find((x) => String(x.player_id) === String(editBtn.dataset.dummyEdit));
          if (row) openDummyForm(row);
          return;
        }
        const toggleBtn = event.target.closest("[data-dummy-toggle]");
        if (toggleBtn) {
          const row = state.ranking.rows.find((x) => String(x.player_id) === String(toggleBtn.dataset.dummyToggle));
          if (!row) return;
          const nextBanned = !row.banned;
          const reason = await T.askReason(nextBanned ? "더미 숨김" : "더미 노출", `${row.name} (${num(row.score)}점)\n${nextBanned ? "랭킹 보드에서 숨깁니다." : "랭킹 보드에 다시 노출합니다."}\n사유를 감사 기록에 남깁니다.`);
          if (!reason) return;
          toggleBtn.disabled = true;
          try {
            await T.call("ranking.dummy_save", {
              player_id: row.player_id,
              name: row.name,
              score: Number(row.score),
              face: row.dummy_face || "robot",
              level: Number(row.level || 30),
              time_ms: Number(row.time_ms ?? 1420000),
              depth: Number(row.depth ?? 185),
              cleared: row.cleared !== false,
              banned: nextBanned,
              reason,
            }, toggleBtn);
            await loadBoard();
            T.setMessage("tenkeyBoardMessage", nextBanned ? `더미 ${row.name}을(를) 랭킹에서 숨겼습니다.` : `더미 ${row.name}을(를) 랭킹에 다시 노출했습니다.`);
          } catch (error) {
            T.report("tenkeyBoardMessage", error);
            toggleBtn.disabled = false;
          }
          return;
        }
        const delBtn = event.target.closest("[data-dummy-delete]");
        if (delBtn) {
          const row = state.ranking.rows.find((x) => String(x.player_id) === String(delBtn.dataset.dummyDelete));
          if (!row) return;
          const reason = await T.askReason("더미 삭제", `${row.name} (${num(row.score)}점)\n더미 항목을 모든 보드에서 제거합니다 (실제 플레이어는 영향을 받지 않습니다).\n사유를 감사 기록에 남깁니다.`);
          if (!reason) return;
          delBtn.disabled = true;
          try {
            await T.call("ranking.dummy_delete", { player_id: row.player_id, reason }, delBtn);
            if (byId("tenkeyDummyForm")?.elements?.player_id?.value === row.player_id) closeDummyForm();
            await loadBoard();
            T.setMessage("tenkeyBoardMessage", `더미 ${row.name}을(를) 삭제했습니다.`);
          } catch (error) {
            T.report("tenkeyBoardMessage", error);
            delBtn.disabled = false;
          }
        }
      });
      byId("tenkeyRankingView")?.addEventListener("click", (event) => {
        const pick = event.target.closest("[data-tk-board-pick]");
        if (!pick) return;
        const val = pick.dataset.tkBoardPick;
        const custom = byId("tenkeyBoardCustom"), sel = byId("tenkeyBoardSelect");
        if (val === "week" || val === "all") {
          if (sel) sel.value = val;
          if (custom) custom.value = "";
        } else if (custom) {
          custom.value = val;
        }
        loadBoard();
      });
      byId("tenkeyRaceForm")?.addEventListener("submit", (event) => { event.preventDefault(); loadRaceBoard(); });
      byId("tenkeyRaceSeason")?.addEventListener("change", () => {
        if (byId("tenkeyRaceSeasonCustom")) byId("tenkeyRaceSeasonCustom").value = "";
      });
      document.querySelectorAll("[data-tk-rank-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.ranking.tab = btn.dataset.tkRankTab;
          syncRankingTab();
          if (state.ranking.tab === "race") loadRaceBoard();
          else loadBoard();
        });
      });
    }
    syncRankingTab();
    if (state.ranking.tab === "race") loadRaceBoard();
    else loadBoard();
  }

  // ── 레어 뽑기 서버 방송 (UR / SSR 피드) ──
  function rareDrawRow(r) {
    const itemId = r.item_id || r.item || "";
    const rarity = String(r.rarity || r.tier || (String(r.source_kind || r.src || "").toUpperCase().includes("UR") ? "UR" : "SSR")).toUpperCase();
    const nick = r.nickname || r.nick || r.name || "(이름 없음)";
    const src = r.source_kind || r.src || "box";
    const modName = MODULE_NAMES[itemId] || productName(itemId);
    const id = r.id;
    const pid = r.player_id || r.user_id;
    const live = r.live !== false;
    return `<tr${live ? "" : ' class="is-dim"'} data-rare-draw-id="${esc(id)}">
      <td data-label="등급"><span class="tk-badge" data-tone="${rarity === "UR" ? "risk" : "watch"}">${esc(rarity)}</span></td>
      <td data-label="모듈">${esc(modName)}<span class="tk-sub">${esc(itemId)}</span></td>
      <td data-label="출처">${esc(src)}</td>
      <td data-label="플레이어">${pid ? playerLink(pid, nick) : esc(nick)}</td>
      <td data-label="시각">${esc(time(r.created_at || r.ts))}</td>
      <td data-label="관리">${live ? `<button type="button" class="tk-mini is-danger" data-rare-draw-delete="${esc(id)}">방송 내리기</button>` : '<span class="tk-badge" data-tone="quiet">내려짐</span>'}</td></tr>`;
  }

  async function loadRareDraws() {
    const tbody = byId("tenkeyRareDrawsTable");
    if (!tbody) return;
    T.setMessage("tenkeyRareDrawsMessage", "서버 방송 목록을 불러오는 중입니다...");
    try {
      const limit = Number(byId("tenkeyRareDrawsLimit")?.value || 50);
      const result = await T.call("rare_draws.list", { limit });
      const d = result.data || {};
      const rows = Array.isArray(d) ? d : Array.isArray(d.rows) ? d.rows : [];
      state.rareDraws.rows = rows;
      const liveText = d.live_count != null ? ` (노출 ${num(d.live_count)})` : "";
      byId("tenkeyRareDrawsTotal").textContent = `${num(d.total ?? rows.length)}건${liveText}`;
      tbody.innerHTML = rows.length ? rows.map(rareDrawRow).join("") : '<tr><td colspan="6" class="empty-panel">아직 서버에 올라온 UR/SSR 방송이 없습니다.</td></tr>';
      T.setMessage("tenkeyRareDrawsMessage", "부적절한 닉네임이나 오류 방송은 ‘방송 내리기’로 피드에서 즉시 내릴 수 있습니다.");
    } catch (error) {
      if (error?.message === "unknown_action") {
        byId("tenkeyRareDrawsTotal").textContent = "대기";
        tbody.innerHTML = '<tr><td colspan="6" class="empty-panel">서버에 레어 뽑기 방송 목록(rare_draws.list)이 아직 배포되지 않았습니다.</td></tr>';
        T.setMessage("tenkeyRareDrawsMessage", "");
        return;
      }
      T.report("tenkeyRareDrawsMessage", error);
    }
  }

  function mountRareDraws() {
    if (!state.rareDraws.bound) {
      state.rareDraws.bound = true;
      byId("tenkeyRareDrawsRefresh")?.addEventListener("click", loadRareDraws);
      byId("tenkeyRareDrawsLimit")?.addEventListener("change", loadRareDraws);
      byId("tenkeyRareDrawsTable")?.addEventListener("click", async (event) => {
        const btn = event.target.closest("[data-rare-draw-delete]");
        if (!btn) return;
        const rawId = btn.dataset.rareDrawDelete;
        const row = state.rareDraws.rows.find((x) => String(x.id) === String(rawId));
        const id = row?.id ?? ( /^\d+$/.test(rawId) ? Number(rawId) : rawId );
        const nick = row?.nickname || row?.nick || row?.name || "";
        const item = MODULE_NAMES[row?.item_id || row?.item] || row?.item_id || row?.item || "";
        const reason = await T.askReason("레어 뽑기 서버 방송 내리기", `${nick} · ${item}\n게임 내 전광판 방송 목록에서 내립니다.\n사유를 감사 기록에 남깁니다.`);
        if (!reason) return;
        btn.disabled = true;
        try {
          await T.call("rare_draws.delete", { id, reason }, btn);
          await loadRareDraws();
          T.setMessage("tenkeyRareDrawsMessage", "서버 방송 목록에서 내렸습니다.");
        } catch (error) {
          T.report("tenkeyRareDrawsMessage", error);
          btn.disabled = false;
        }
      });
    }
    loadRareDraws();
  }

  // ── 감사 기록 ──
  const ACTION_NAMES = {
    "players.ban": "플레이어 정지 / 해제", "unlocks.set": "해금 단계 변경", "unlocks.upto": "해금 여기까지 켜기",
    "unlocks.many": "기본 탭 (1~6) 한 번에 변경", "checkpoint.set": "체크포인트 변경", "god.set": "무적 모드 켜기 / 끄기",
    "review.set": "검수 모드 끄기 / 권한 회수", "notices.save": "공지 저장", "notices.end": "공지 종료",
    "notices.delete": "공지 삭제", "config.set": "강제 업데이트 번호 변경", "knobs.set": "밸런스 조정값 변경",
    "knobs103.set": "라이브 밸런스 조정값 변경", "free_sale.set": "모바일 무료 세일 변경",
    "free_event.set": "플랫폼별 무료·광고 스위치 변경", "dummy_trick.set": "자동 더미 랭킹 설정 변경",
    "player.ad_free": "플레이어 광고 제거 권한 변경", "switches.set": "전역 기능 스위치 변경",
    "hotfix.set": "1.0.6+ 원격 긴급 핫픽스 변경",
    "rare_draws.delete": "레어 뽑기 서버 방송 내리기", "race.board": "레이싱 랭킹 조회",
    "ranking.dummy_save": "더미 랭킹 저장", "ranking.dummy_delete": "더미 랭킹 삭제",
    "community.set": "유튜브 소통 링크 변경", "links.set": "외부 SNS·소통 링크 변경", "players.rename": "닉네임 변경",
    "mail.send": "메일 보내기", "mail.cancel": "미수령 메일 취소", "titles.grant": "칭호 부여",
    "titles.revoke": "칭호 회수", "issues.mark": "이슈 처리 상태 변경",
  };
  function auditSummary(a) {
    const p = a.params || {};
    if (a.action === "notices.save") return p.notice?.title_en ? `${p.notice?.title_ko || ""} / ${p.notice.title_en}` : `${p.notice?.title_ko || ""}${p.notice?.translations ? " (자동 번역 포함)" : ""}`;
    if (a.action === "players.ban") return `${p.banned ? "정지" : "정지 해제"} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "unlocks.set") return `${p.step} → ${{ auto: "자동", on: "켜짐", off: "꺼짐" }[p.state] || p.state} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "unlocks.many") return `${(p.steps || []).length}개 → ${{ auto: "자동", on: "켜짐", off: "꺼짐" }[p.state] || p.state} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "checkpoint.set") return `${p.mode === "hard" ? "하드" : "일반"} → ${p.level == null ? "자동" : `레벨 ${p.level}부터`} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "unlocks.upto") return `1~${p.step} 켜짐 · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "god.set") return `무적 ${p.on ? "켜짐" : "꺼짐"} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "review.set") return `검수 ${p.on ? "켜짐" : "꺼짐 · 권한 회수"} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "config.set") return JSON.stringify(p.config || {});
    if (a.action === "knobs.set" || a.action === "knobs103.set") return JSON.stringify(p.knobs || {});
    if (a.action === "free_sale.set") return `무료 세일 ${p.on ? "켜짐" : "꺼짐"}`;
    if (a.action === "free_event.set") return `${platformName(p.platform)} 무료·광고 ${p.on ? "켜짐" : "꺼짐"}`;
    if (a.action === "dummy_trick.set") return `자동 더미 ${p.enabled === false ? "꺼짐" : p.enabled === true ? "켜짐" : "변경"}${p.per_tick != null ? ` · 2시간당 ${p.per_tick}명` : ""}${p.max_per_season != null ? ` · 상한 ${p.max_per_season}` : ""}${p.ttl_months != null ? ` · ${p.ttl_months}개월` : ""}`;
    if (a.action === "links.set") return `${p.id || ""} → ${p.url || "(기본값)"}`;
    if (a.action === "player.ad_free") return `광고 제거 ${p.ad_free ? "부여" : "회수"} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "switches.set") return Object.entries(p.switches || {}).map(([k, v]) => `${k}=${v ? "on" : "off"}`).join(", ");
    if (a.action === "hotfix.set") return Object.keys(p.hotfix || {}).length ? JSON.stringify(p.hotfix) : "전체 해제 (정상)";
    if (a.action === "rare_draws.delete") return `방송 #${p.id ?? "?"}`;
    if (a.action === "ranking.dummy_save") return `${p.name || "(이름 없음)"} · ${num(p.score)}점 · ${faceName(p.face)}${p.banned ? " (숨김)" : ""}`;
    if (a.action === "ranking.dummy_delete") return `더미 ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "race.board") return `시즌 ${p.season || "week"}`;
    if (a.action === "community.set") return p.url || "(비움: 기본 하우스덕 채널)";
    if (a.action === "players.rename") return `${p.nickname || ""} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "mail.send") return `${p.all ? "전체 계정" : `대상 ${p.target || "?"}`} · ${p.title_i18n?.ko || ""}`;
    if (a.action === "mail.cancel") return `메일 #${p.id ?? "?"}`;
    if (a.action === "titles.grant" || a.action === "titles.revoke") return `${p.title_id || ""} · ${String(p.player_id || "").slice(0, 8)}`;
    if (a.action === "issues.mark") {
      const state = { open: "열림", seen: "확인함", fixed: "고침" }[p.status] || p.status;
      const what = p.source === "ask" ? `1대1 문의 ${p.receipt || "?"}` : `${{ crash: "이슈발생", app: "앱 이상" }[p.source] || p.source} ${p.kind || ""} · ${p.where || "—"} · ${p.platform || "—"}`;
      return `${what} → ${state}${p.status === "fixed" && p.build ? ` (빌드 ${p.build})` : ""}${p.note ? ` · 메모: ${p.note}` : ""}`;
    }
    if (String(a.action).startsWith("notices.")) return `공지 #${p.id ?? "?"}`;
    return JSON.stringify(Object.fromEntries(Object.entries(p).filter(([k]) => k !== "reason")));
  }
  function auditRow(a) {
    return `<article class="audit-item"><div><strong>${esc(ACTION_NAMES[a.action] || a.action)}</strong><small>${esc(time(a.at))} · ${esc(a.admin_email)}</small></div>
      <p>사유: ${esc((a.params || {}).reason || "—")}</p><code>${esc(auditSummary(a))}</code></article>`;
  }

  async function loadAudit() {
    T.setMessage("tenkeyAuditMessage", "감사 기록을 불러오는 중입니다...");
    try {
      const result = await T.call("audit.list", { limit: Number(byId("tenkeyAuditLimit").value) });
      const rows = Array.isArray(result.data) ? result.data : [];
      byId("tenkeyAuditTotal").textContent = `${num(rows.length)}건`;
      byId("tenkeyAuditList").innerHTML = rows.length ? rows.map(auditRow).join("") : '<p class="empty-panel">아직 기록이 없습니다.</p>';
      T.setMessage("tenkeyAuditMessage", "");
    } catch (error) {
      T.report("tenkeyAuditMessage", error);
    }
  }

  function mountAudit() {
    if (!state.audit.bound) {
      state.audit.bound = true;
      byId("tenkeyAuditFilterForm").addEventListener("submit", (event) => { event.preventDefault(); loadAudit(); });
    }
    loadAudit();
  }

  T.mountPurchases = mountPurchases;
  T.mountRanking = mountRanking;
  T.mountRareDraws = mountRareDraws;
  T.mountAudit = mountAudit;
})(window);
