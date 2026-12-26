// 재무 · 세금 (owner 2026-11-28: "월별 사업 영수증 모으기는 aside루틴에 추가하는게 아니라 콘솔 사이트에서 언제든 뽑을 수 있게";
// 11-25: Kleinunternehmer since 2026-08-24, Google + Apple together, Steam from 2027). One business-wide ledger per year:
//   들어온 돈 = the stores' monthly settlement files the server keeps (tax.ledger income; Google / Apple / later Steam),
//   나간 돈   = receipts. "Gmail에서 영수증 가져오기" signs in to Gmail in this browser (read only), reads the mail since the
//               newest saved receipt (console/tax-receipts.js decides what is a receipt), and saves them (tax.expenses.put,
//               the same mail never twice). A row can be marked 사업 / 개인 / 미정 and a missing amount typed in (tax.expense.set).
//   CSV 두 개 (수입 / 비용) for the tax advisor or ELSTER, any time.
(function attachConsoleTenkeyTax(root) {
  const T = root.ConsoleTenkey;
  const { esc } = T.fmt;
  const byId = (id) => document.getElementById(id);
  const state = { bound: false, year: new Date().getFullYear() < 2026 ? 2026 : new Date().getFullYear(), data: null, admob: null, admobMonthly: null, busy: false, net: false };

  // Fixed costs (owner 2026-11-28: "기본적으론 순이익을 보게 해줘. 고정지출은 체크해야 볼 수 있게"): set by hand (fixed true / false),
  // else a subscription-type cost (AI tools, software, hosting, phone, cloud) that names a plan / a billing period, or whose
  // vendor charged in two different months. Ads, store fees, hardware and one-off buys are never fixed by themselves.
  const SUB_CATS = new Set(["ai_tools", "software", "domain_hosting", "phone_internet", "cloud"]);
  const SUB_WORDS = /subscription|abonnement|\babo\b|구독|membership|\bplan\b|\bpro\b|\bmax\b|\bplus\b|monthly|quarterly|월 ?요금|\b[a-z]{3} \d{1,2} ?[-–] ?[a-z]{3} \d{1,2}\b/i;
  function isFixed(row, all) {
    if (row.fixed === true || row.fixed === false) return row.fixed;
    if (!SUB_CATS.has(row.category)) return false;
    if (SUB_WORDS.test(`${row.what || ""} ${row.note || ""}`)) return true;
    const months = new Set(all.filter((r) => r.vendor === row.vendor && Number(r.amount) > 0).map((r) => String(r.paid_on).slice(0, 7)));
    return months.size >= 2;
  }

  const STORE = { google: "Google Play", apple: "App Store", admob: "Google AdMob", steam: "Steam", gmail: "Gmail 영수증" };
  const CAT = { ads: "광고", cloud: "클라우드·서버", store_fee: "스토어 수수료", software: "소프트웨어", ai_tools: "AI 도구", domain_hosting: "도메인·호스팅",
    hardware: "장비", phone_internet: "전화·인터넷", assets: "에셋", other: "기타" };
  const eur = (v) => (v === null || v === undefined || v === "" ? "—" : `€${Number(v).toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const money = (v, c) => (v === null || v === undefined ? "—" : `${Number(v).toLocaleString("ko-KR", { maximumFractionDigits: ["KRW", "JPY"].includes(c) ? 0 : 2 })} ${c || ""}`.trim());
  const sum = (rows, f) => rows.reduce((t, r) => t + (Number(f(r)) || 0), 0);
  const bizText = (b) => (b === true ? "사업" : b === false ? "개인" : "미정");

  function syncNote(s) {
    if (!s) return "아직 안 읽음";
    const when = s.tried_at ? new Date(s.tried_at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
    if (s.ok) return `${when} 확인`;
    if (/permission/.test(s.note || "")) return `${when} 권한 대기`;
    return `${when} 실패`;
  }

  // Revenue of a month and store: the store's settlement when it is in, else 10key's own numbers (or live AdMob EUR estimate).
  function revenue(d, month, store) {
    const set = (d.income || []).filter((r) => r.month === month && r.store === store);
    if (set.length) return { eur: sum(set, (r) => r.paid_eur ?? r.net_eur), est: set.some((r) => r.eur_source === "ecb_estimate" && r.paid_eur == null), live: false };
    const live = (d.live || []).filter((r) => r.month === month && r.store === store);
    if (live.length) return { eur: sum(live, (r) => r.net_eur), est: true, live: true };
    if (store === "admob") {
      const m = (state.admobMonthly?.months || []).find((x) => x.month === month && x.net_eur != null && Number(x.net_eur) > 0);
      if (m) return { eur: Number(m.net_eur), est: true, live: true };
    }
    return null;
  }

  function berlinNowMonth() {
    try { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date()).slice(0, 7); }
    catch { return new Date().toISOString().slice(0, 7); }
  }

  function monthsOf(year) {
    const first = year === 2026 ? "2026-08" : `${year}-01`;
    const nowMonth = berlinNowMonth();
    const last = String(year) < nowMonth.slice(0, 4) ? `${year}-12` : nowMonth;
    const out = [];
    for (let m = first; m <= last; ) { out.push(m); const [y, mo] = m.split("-").map(Number); m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`; }
    return out.reverse();
  }

  // Owner 2026-11-29: "기본적으론 매출이 보이게 ... 순이익을 체크해야 고정지출이 빠지고": revenue by default; with 순이익 ticked the
  // costs (fixed costs included) come off and the receipts list shows.
  function render() {
    const d = state.data || {};
    const exp = d.expenses || [];
    const months = monthsOf(state.year);
    const monthSet = new Set(months);
    const biz = exp.filter((r) => r.business !== false);
    const unsureCount = biz.filter((r) => r.business === null).length;
    const fixed = biz.filter((r) => isFixed(r, exp));
    const missing = exp.filter((r) => r.business !== false && (r.amount === null || r.eur === null));
    const admobInYear = (state.admobMonthly?.months || []).filter((m) => monthSet.has(m.month) && m.net_eur != null && Number(m.net_eur) > 0);
    const hasAdmobMonthly = admobInYear.length > 0;
    const stores = ["google", "apple", ...(hasAdmobMonthly ? ["admob"] : []), ...new Set([...(d.income || []), ...(d.live || [])].map((r) => r.store).filter((s) => !["google", "apple", ...(hasAdmobMonthly ? ["admob"] : [])].includes(s)))];
    const rows = months.map((m) => {
      const per = stores.map((s) => revenue(d, m, s));
      const rev = sum(per, (x) => x?.eur);
      const cost = sum(biz.filter((r) => String(r.paid_on).slice(0, 7) === m), (r) => r.eur);
      const fix = sum(fixed.filter((r) => String(r.paid_on).slice(0, 7) === m), (r) => r.eur);
      return { m, per, rev, cost, fix, est: per.some((x) => x?.est) };
    });
    const revAll = sum(rows, (r) => r.rev), costAll = sum(rows, (r) => r.cost), fixAll = sum(rows, (r) => r.fix);
    const thisMonth = rows[0], lastMonth = rows[1];
    const nowM = berlinNowMonth();
    const isCurThis = thisMonth?.m === nowM;
    const since = state.year === 2026 ? " (8/24~)" : "";
    const card = (label, value, note, tone = "neutral") => `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;
    byId("tenkeyTaxSummary").innerHTML = (state.net ? [
      card(`${state.year} 순이익${since}`, eur(revAll - costAll), "매출 − 비용 (고정지출 포함, 소득세 전)", revAll - costAll >= 0 ? "good" : "risk"),
      card(`${state.year} 매출${since}`, eur(revAll), "스토어 수수료·부가세 뺀 금액"),
      card("비용", eur(costAll), `고정지출 ${eur(fixAll)} 포함${unsureCount ? ` · 미정 ${unsureCount}건 포함` : ""} · 부가세 포함`, "watch"),
      card("확인 필요", `${missing.length}건`, missing.length ? "금액이 메일에 없거나 유로 환산 전" : "없음", missing.length ? "risk" : "good"),
    ] : [
      card(`${state.year} 매출${since}`, eur(revAll), "스토어 수수료·부가세 뺀 금액 (정산 전 달은 추정)", "good"),
      card(isCurThis ? "이번 달 매출" : `최근 달 매출 (${thisMonth?.m || "—"})`, eur(thisMonth?.rev), thisMonth?.est ? `${thisMonth.m} · 정산 전 추정` : thisMonth?.m || ""),
      card(isCurThis ? "지난달 매출" : `직전 달 매출 (${lastMonth?.m || "—"})`, eur(lastMonth?.rev), lastMonth ? `${lastMonth.m}${lastMonth.est ? " · 정산 전 추정" : ""}` : "—"),
    ]).join("");

    byId("tenkeyTaxRevHead").innerHTML = `<tr><th>월</th>${stores.map((s) => `<th class="tk-num">${esc(STORE[s] || s)}</th>`).join("")}<th class="tk-num">매출</th>${state.net ? '<th class="tk-num">비용</th><th class="tk-num">순이익</th>' : ""}</tr>`;
    byId("tenkeyTaxRev").innerHTML = rows.map((r) => `<tr><td data-label="월">${esc(r.m)}</td>
      ${r.per.map((x, k) => `<td data-label="${esc(STORE[stores[k]] || stores[k])}" class="tk-num">${x ? esc(eur(x.eur)) : "—"}${x?.live ? '<span class="tk-sub">정산 전 추정</span>' : x?.est ? '<span class="tk-sub">환율 추정</span>' : ""}</td>`).join("")}
      <td data-label="매출" class="tk-num"><strong>${esc(eur(r.rev))}</strong></td>
      ${state.net ? `<td data-label="비용" class="tk-num">${esc(eur(r.cost))}<span class="tk-sub">고정 ${esc(eur(r.fix))}</span></td><td data-label="순이익" class="tk-num"><strong class="${r.rev - r.cost < 0 ? "tk-neg" : ""}">${esc(eur(r.rev - r.cost))}</strong></td>` : ""}</tr>`).join("");

    const sync = new Map((d.sync || []).map((s) => [s.store, s]));
    const admobLiveText = () => {
      const a = state.admob;
      const mTotal = admobInYear.reduce((t, x) => t + Number(x.net_eur || 0), 0);
      if (a?.ok) {
        const d30 = a.d30 ? ` · 30일 $${Number(a.d30.earnings_usd || 0).toFixed(2)} (${Number(a.d30.impressions || 0).toLocaleString("ko-KR")}회)` : "";
        const eurPart = mTotal > 0 ? ` · ${state.year}년 합계 ${eur(mTotal)} (ECB 환율)` : "";
        return `API 실시간 연동 · 7일 $${Number(a.d7?.earnings_usd || 0).toFixed(2)}${d30}${eurPart}`;
      }
      return "연결 대기 (AdMob OAuth 확인 필요)";
    };
    byId("tenkeyTaxStores").innerHTML = ["google", "apple", "admob", "steam"].map((k) => `<div><dt>${esc(STORE[k])} 정산서</dt><dd>${esc(k === "steam" && !sync.get(k) ? "공개 후 연결" : k === "admob" && !sync.get(k) ? admobLiveText() : syncNote(sync.get(k)))}</dd></div>`).join("");
    byId("tenkeyTaxExpensePanel").hidden = !state.net;
    byId("tenkeyTaxGmailState").textContent = `Gmail 영수증: ${syncNote(sync.get("gmail"))}`;

    // receipts (with 순이익 ticked)
    byId("tenkeyTaxFixedCount").textContent = `고정지출 ${fixed.length}건 (${eur(fixAll)})`;
    byId("tenkeyTaxExpenses").innerHTML = exp.length ? exp.map((r) => `<tr data-id="${esc(r.id)}">
      <td data-label="날짜">${esc(r.paid_on)}</td>
      <td data-label="업체">${esc(r.vendor)}<span class="tk-sub">${esc(String(r.what || "").slice(0, 70))}</span></td>
      <td data-label="분류">${esc(CAT[r.category] || r.category)}</td>
      <td data-label="금액" class="tk-num">${r.amount === null ? `<span class="tk-tax-fill"><input type="number" step="0.01" inputmode="decimal" aria-label="금액 (${esc(r.currency)})" data-tk-tax-amount><button type="button" class="ghost-button" data-tk-tax-save>${esc(r.currency)} 저장</button></span>` : esc(money(r.amount, r.currency))}</td>
      <td data-label="유로" class="tk-num">${esc(eur(r.eur))}${r.eur_source === "ecb_estimate" ? '<span class="tk-sub">환율 추정</span>' : r.eur_source === "card" ? '<span class="tk-sub">카드 청구액</span>' : ""}</td>
      <td data-label="부가세">${r.reverse_charge ? "역과세 표기" : r.vat_amount !== null && r.vat_amount !== undefined ? esc(money(r.vat_amount, r.currency)) : "—"}</td>
      <td data-label="고정"><input type="checkbox" data-tk-tax-fixed aria-label="고정지출"${isFixed(r, exp) ? " checked" : ""}></td>
      <td data-label="사업용"><select data-tk-tax-biz aria-label="사업용 여부"><option value="true"${r.business === true ? " selected" : ""}>사업</option><option value="null"${r.business === null ? " selected" : ""}>미정</option><option value="false"${r.business === false ? " selected" : ""}>개인</option></select></td></tr>`).join("")
      : `<tr><td colspan="8" class="empty-panel">${state.year}년 영수증이 아직 없습니다. 위의 ‘Gmail에서 영수증 가져오기’를 누르세요.</td></tr>`;
    byId("tenkeyTaxSince").value = byId("tenkeyTaxSince").value || nextSince();
  }

  function nextSince() {
    const last = state.data?.last_gmail_on;
    if (!last) return root.TaxReceipts.START;
    const d = new Date(`${last}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 3);
    const day = d.toISOString().slice(0, 10);
    return day < root.TaxReceipts.START ? root.TaxReceipts.START : day;
  }

  async function load() {
    const req = (state.req = (state.req || 0) + 1);
    T.setMessage("tenkeyTaxMessage", "불러오는 중입니다...");
    try {
      const [ledger, admobMonthly, pulse] = await Promise.all([
        T.stats("tax.ledger", { year: state.year }),
        T.stats("admob.monthly", { year: state.year }).catch(() => null),
        T.stats("overview.pulse", { days: 7 }).catch(() => null),
      ]);
      if (req !== state.req) return;
      state.data = ledger;
      state.admobMonthly = admobMonthly || null;
      state.admob = pulse?.admob_api || null;
      render();
      T.setMessage("tenkeyTaxMessage", "");
    } catch (error) {
      if (req !== state.req) return;
      T.report("tenkeyTaxMessage", error);
    }
  }

  // Gmail -> receipts (read only). At most 200 mails a press; the rest comes with the next press.
  async function pull() {
    if (state.busy) return;
    const G = root.GmailAPI, R = root.TaxReceipts, M = root.GmailModel;
    const since = byId("tenkeyTaxSince").value || nextSince();
    state.busy = true;
    byId("tenkeyTaxPull").disabled = true;
    try {
      T.setMessage("tenkeyTaxMessage", "Gmail 로그인 창이 뜨면 영수증 메일이 있는 계정을 고르세요...");
      await G.authorize();
      const ids = [];
      let token = "";
      do {
        const page = await G.searchMessages(R.receiptQuery(since), token);
        ids.push(...(page.messages || []).map((m) => m.id));
        token = page.nextPageToken || "";
      } while (token && ids.length < 200);
      const rows = [];
      let read = 0;
      for (const id of ids.slice(0, 200)) {
        const m = await G.getMessage(id);
        read += 1;
        if (read % 10 === 0) T.setMessage("tenkeyTaxMessage", `메일 ${read}/${Math.min(ids.length, 200)}통 읽는 중...`);
        const h = m.payload?.headers || [];
        const row = R.parseReceipt({ id: m.id, date: Number(m.internalDate), from: M.headerValue(h, "From"), subject: M.headerValue(h, "Subject"),
          text: mailText(m.payload), hasPdf: M.listAttachments(m.payload).some((a) => /pdf/i.test(a.mimeType) || /\.pdf$/i.test(a.filename)), account: "" });
        if (row) rows.push(row);
      }
      if (rows.length) await T.stats("tax.expenses.put", { rows, note: `since ${since}, mails ${read}, receipts ${rows.length}` });
      byId("tenkeyTaxSince").value = "";
      await load();
      T.setMessage("tenkeyTaxMessage", `${since}부터 메일 ${read}통을 읽어 영수증 ${rows.length}건을 저장했습니다 (이미 있던 건 그대로).${ids.length > 200 ? " 메일이 더 있으니 한 번 더 누르세요." : ""}`);
    } catch (error) {
      if (/gmail/.test(String(error?.message))) T.setMessage("tenkeyTaxMessage", "Gmail에 연결하지 못했습니다. 팝업 차단을 풀고 다시 누르세요.", true);
      else T.report("tenkeyTaxMessage", error);
    } finally {
      state.busy = false;
      byId("tenkeyTaxPull").disabled = false;
    }
  }

  // The mail's text with its lines kept (receipts are tables: the amount sits on the "Total" line).
  function mailText(payload) {
    const plain = [], html = [];
    (function visit(part) {
      const type = String(part?.mimeType || "").toLowerCase();
      const bytes = part?.body?.data ? root.GmailModel.decodeBase64Url(part.body.data) : null;
      if (bytes && type === "text/plain") plain.push(new TextDecoder().decode(bytes));
      if (bytes && type === "text/html") html.push(new TextDecoder().decode(bytes));
      for (const c of part?.parts || []) visit(c);
    })(payload || {});
    const text = plain.find((v) => v.trim());
    if (text) return text.replace(/\r\n/g, "\n");
    const src = (html.find((v) => v.trim()) || "").replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d|table)>/gi, "\n").replace(/<\/t[dh]>/gi, " ");
    const doc = new DOMParser().parseFromString(src, "text/html");
    return String(doc.body?.textContent || "").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
  }

  function csv(rows, cols) {
    const cell = (v) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
    return "\ufeff" + [cols.map((c) => c[0]).join(","), ...rows.map((r) => cols.map((c) => cell(c[1](r))).join(","))].join("\n");
  }

  function save(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv(kind) {
    const d = state.data || {};
    if (kind === "income") {
      const monthSet = new Set(monthsOf(state.year));
      const settledKeys = new Set((d.income || []).map((r) => `${r.month}|${r.store}`));
      const liveRows = (d.live || [])
        .filter((r) => monthSet.has(r.month) && !settledKeys.has(`${r.month}|${r.store}`) && Number(r.net_eur || 0) > 0)
        .map((r) => ({
          month: r.month, store: r.store, app: "10key Survival", currency: "EUR",
          units: r.units ?? "", gross: r.gross_eur ?? "", fee: "", tax: "", net: r.net_eur,
          net_eur: r.net_eur, eur_source: "정산 전 추정", paid_eur: null, paid_on: null,
        }));
      const admobRows = (state.admobMonthly?.months || [])
        .filter((m) => monthSet.has(m.month) && !settledKeys.has(`${m.month}|admob`) && m.net_eur != null && Number(m.net_eur) > 0)
        .map((m) => ({
          month: m.month, store: "admob", app: "10key Survival", currency: "USD",
          units: m.impressions, gross: m.earnings_usd, fee: 0, tax: 0, net: m.earnings_usd,
          net_eur: m.net_eur, eur_source: "ecb_estimate", paid_eur: null, paid_on: null,
        }));
      const incomeAll = [...(d.income || []), ...liveRows, ...admobRows].sort((a, b) => String(b.month).localeCompare(String(a.month)));
      save(`houseduck-${state.year}-수입.csv`, csv(incomeAll, [["월", (r) => r.month], ["스토어", (r) => STORE[r.store] || r.store], ["앱", (r) => r.app], ["통화", (r) => r.currency],
        ["수량", (r) => r.units], ["판매액", (r) => r.gross], ["스토어 수수료", (r) => r.fee], ["세금", (r) => r.tax], ["순수익", (r) => r.net], ["순수익 EUR", (r) => r.net_eur],
        ["EUR 기준", (r) => (r.eur_source === "store" ? "스토어" : r.eur_source === "ecb_estimate" ? "ECB 환율 추정" : r.eur_source)], ["입금 EUR", (r) => r.paid_eur], ["입금일", (r) => r.paid_on]]));
    } else {
      save(`houseduck-${state.year}-비용.csv`, csv(d.expenses || [], [["날짜", (r) => r.paid_on], ["업체", (r) => r.vendor], ["판매 법인", (r) => r.vendor_entity], ["나라", (r) => r.vendor_country],
        ["내용", (r) => r.what], ["금액", (r) => r.amount], ["통화", (r) => r.currency], ["EUR", (r) => r.eur], ["EUR 기준", (r) => r.eur_source], ["부가세", (r) => r.vat_amount],
        ["세율", (r) => r.vat_rate], ["역과세 표기", (r) => (r.reverse_charge === true ? "예" : r.reverse_charge === false ? "아니요" : "")], ["청구서 번호", (r) => r.invoice_no],
        ["분류", (r) => CAT[r.category] || r.category], ["사업용", (r) => bizText(r.business)], ["고정지출", (r) => (isFixed(r, d.expenses || []) ? "예" : "")], ["PDF", (r) => (r.has_pdf ? "있음" : "")], ["메모", (r) => r.note]]));
    }
  }

  async function setRow(tr, patch) {
    const id = Number(tr.dataset.id);
    const row = (state.data?.expenses || []).find((r) => Number(r.id) === id);
    try {
      await T.stats("tax.expense.set", { id, paid_on: row?.paid_on, currency: row?.currency, ...patch });
      await load();
      T.setMessage("tenkeyTaxMessage", "저장했습니다.");
    } catch (error) {
      T.report("tenkeyTaxMessage", error);
    }
  }

  function mountTax() {
    if (!state.bound) {
      state.bound = true;
      const sel = byId("tenkeyTaxYear");
      for (let y = Math.max(2026, new Date().getFullYear()); y >= 2026; y--) sel.insertAdjacentHTML("beforeend", `<option value="${y}"${y === state.year ? " selected" : ""}>${y}년</option>`);
      sel.addEventListener("change", () => { state.year = Number(sel.value); byId("tenkeyTaxSince").value = ""; load(); });
      byId("tenkeyTaxPull").addEventListener("click", pull);
      byId("tenkeyTaxCsvIncome").addEventListener("click", () => exportCsv("income"));
      byId("tenkeyTaxCsvExpense").addEventListener("click", () => exportCsv("expense"));
      byId("tenkeyTaxNetToggle").addEventListener("change", (event) => { state.net = event.target.checked; render(); });
      byId("tenkeyTaxExpenses").addEventListener("change", (event) => {
        const f = event.target.closest("[data-tk-tax-fixed]");
        if (f) { setRow(f.closest("tr"), { fixed: f.checked }); return; }
        const s = event.target.closest("[data-tk-tax-biz]");
        if (s) setRow(s.closest("tr"), { business: s.value === "true" ? true : s.value === "false" ? false : null });
      });
      byId("tenkeyTaxExpenses").addEventListener("click", (event) => {
        const b = event.target.closest("[data-tk-tax-save]");
        if (!b) return;
        const tr = b.closest("tr");
        const v = Number(tr.querySelector("[data-tk-tax-amount]").value);
        if (!Number.isFinite(v) || v === 0) { T.setMessage("tenkeyTaxMessage", "금액을 숫자로 넣어 주세요.", true); return; }
        setRow(tr, { amount: v });
      });
    }
    load();
  }

  T.mountTax = mountTax;
})(window);
