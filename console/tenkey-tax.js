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
  const state = { bound: false, year: new Date().getFullYear() < 2026 ? 2026 : new Date().getFullYear(), data: null, busy: false, showFixed: false };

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

  const STORE = { google: "Google Play", apple: "App Store", steam: "Steam", gmail: "Gmail 영수증" };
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

  function render() {
    const d = state.data || {};
    const inc = d.income || [], exp = d.expenses || [];
    const biz = exp.filter((r) => r.business !== false);
    const fixed = biz.filter((r) => isFixed(r, exp));
    const missing = exp.filter((r) => r.business !== false && (r.amount === null || r.eur === null));
    const incEur = sum(inc, (r) => r.paid_eur ?? r.net_eur), expEur = sum(biz, (r) => r.eur), fixedEur = sum(fixed, (r) => r.eur);
    const since = state.year === 2026 ? " (8/24~)" : "";
    const card = (label, value, note, tone = "neutral") => `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;
    byId("tenkeyTaxSummary").innerHTML = [
      card(`${state.year} 순이익${since}`, eur(incEur - expEur), "들어온 돈 − 나간 돈 (고정지출 포함, 세금 전)", incEur - expEur >= 0 ? "good" : "risk"),
      card("들어온 돈", eur(incEur), "스토어 정산 기준 (입금액이 있으면 입금액)"),
      card("나간 돈", eur(expEur), `고정지출 ${eur(fixedEur)} 포함 · 부가세 포함`, "watch"),
      card("확인 필요", `${missing.length}건`, missing.length ? "금액이 메일에 없거나 유로 환산 전" : "없음", missing.length ? "risk" : "good"),
    ].join("");

    // net profit per month, from the business start to this month
    const first = state.year === 2026 ? "2026-08" : `${state.year}-01`;
    const nowMonth = new Date().toISOString().slice(0, 7);
    const last = String(state.year) < nowMonth.slice(0, 4) ? `${state.year}-12` : nowMonth;
    const monthsAll = [];
    for (let m = first; m <= last; ) { monthsAll.push(m); const [y, mo] = m.split("-").map(Number); m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`; }
    byId("tenkeyTaxNet").innerHTML = monthsAll.reverse().map((m) => {
      const i = sum(inc.filter((r) => r.month === m), (r) => r.paid_eur ?? r.net_eur);
      const e = sum(biz.filter((r) => String(r.paid_on).slice(0, 7) === m), (r) => r.eur);
      const f = sum(fixed.filter((r) => String(r.paid_on).slice(0, 7) === m), (r) => r.eur);
      return `<tr><td data-label="월">${esc(m)}</td><td data-label="들어온 돈" class="tk-num">${esc(eur(i))}</td><td data-label="나간 돈" class="tk-num">${esc(eur(e))}<span class="tk-sub">고정 ${esc(eur(f))}</span></td>
        <td data-label="순이익" class="tk-num"><strong class="${i - e < 0 ? "tk-neg" : ""}">${esc(eur(i - e))}</strong></td></tr>`;
    }).join("");

    const sync = new Map((d.sync || []).map((s) => [s.store, s]));
    byId("tenkeyTaxStores").innerHTML = ["google", "apple", "steam", "gmail"].map((k) => `<div><dt>${esc(STORE[k])}</dt><dd>${esc(k === "steam" && !sync.get(k) ? "공개 후 연결" : syncNote(sync.get(k)))}</dd></div>`).join("");

    // income: month x store
    const months = [...new Set(inc.map((r) => r.month))].sort().reverse();
    const stores = [...new Set(inc.map((r) => r.store))];
    byId("tenkeyTaxIncome").innerHTML = months.length ? months.map((m) => {
      const rows = inc.filter((r) => r.month === m);
      const cells = stores.map((s) => { const x = rows.filter((r) => r.store === s); return `<td data-label="${esc(STORE[s] || s)}" class="tk-num">${x.length ? esc(eur(sum(x, (r) => r.paid_eur ?? r.net_eur))) : "—"}${x.some((r) => r.eur_source === "ecb_estimate" && r.paid_eur == null) ? '<span class="tk-sub">환율 추정</span>' : ""}</td>`; }).join("");
      return `<tr><td data-label="월">${esc(m)}</td>${cells}<td data-label="합계" class="tk-num"><strong>${esc(eur(sum(rows, (r) => r.paid_eur ?? r.net_eur)))}</strong></td></tr>`;
    }).join("") : `<tr><td colspan="4" class="empty-panel">${state.year}년 정산 수입이 아직 없습니다. 스토어 정산서는 달이 끝나고 며칠 뒤에 나옵니다.</td></tr>`;
    byId("tenkeyTaxIncomeHead").innerHTML = `<tr><th>월</th>${stores.map((s) => `<th class="tk-num">${esc(STORE[s] || s)}</th>`).join("")}<th class="tk-num">합계</th></tr>`;

    // expenses: fixed costs only when ticked
    const shown = state.showFixed ? exp : exp.filter((r) => !isFixed(r, exp));
    byId("tenkeyTaxFixedCount").textContent = `고정지출 ${fixed.length}건 (${eur(fixedEur)})`;
    byId("tenkeyTaxExpenses").innerHTML = shown.length ? shown.map((r) => `<tr data-id="${esc(r.id)}">
      <td data-label="날짜">${esc(r.paid_on)}</td>
      <td data-label="업체">${esc(r.vendor)}<span class="tk-sub">${esc(String(r.what || "").slice(0, 70))}</span></td>
      <td data-label="분류">${esc(CAT[r.category] || r.category)}</td>
      <td data-label="금액" class="tk-num">${r.amount === null ? `<span class="tk-tax-fill"><input type="number" step="0.01" inputmode="decimal" aria-label="금액 (${esc(r.currency)})" data-tk-tax-amount><button type="button" class="ghost-button" data-tk-tax-save>${esc(r.currency)} 저장</button></span>` : esc(money(r.amount, r.currency))}</td>
      <td data-label="유로" class="tk-num">${esc(eur(r.eur))}${r.eur_source === "ecb_estimate" ? '<span class="tk-sub">환율 추정</span>' : r.eur_source === "card" ? '<span class="tk-sub">카드 청구액</span>' : ""}</td>
      <td data-label="부가세">${r.reverse_charge ? "역과세 표기" : r.vat_amount !== null && r.vat_amount !== undefined ? esc(money(r.vat_amount, r.currency)) : "—"}</td>
      <td data-label="고정"><input type="checkbox" data-tk-tax-fixed aria-label="고정지출"${isFixed(r, exp) ? " checked" : ""}></td>
      <td data-label="사업용"><select data-tk-tax-biz aria-label="사업용 여부"><option value="true"${r.business === true ? " selected" : ""}>사업</option><option value="null"${r.business === null ? " selected" : ""}>미정</option><option value="false"${r.business === false ? " selected" : ""}>개인</option></select></td></tr>`).join("")
      : `<tr><td colspan="8" class="empty-panel">${exp.length ? "고정지출 말고는 영수증이 없습니다. ‘고정지출 보기’를 켜면 보입니다." : `${state.year}년 영수증이 아직 없습니다. 위의 ‘Gmail에서 영수증 가져오기’를 누르세요.`}</td></tr>`;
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
    T.setMessage("tenkeyTaxMessage", "불러오는 중입니다...");
    try {
      state.data = await T.stats("tax.ledger", { year: state.year });
      render();
      T.setMessage("tenkeyTaxMessage", "");
    } catch (error) {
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
      save(`houseduck-${state.year}-수입.csv`, csv(d.income || [], [["월", (r) => r.month], ["스토어", (r) => STORE[r.store] || r.store], ["앱", (r) => r.app], ["통화", (r) => r.currency],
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
      byId("tenkeyTaxShowFixed").addEventListener("change", (event) => { state.showFixed = event.target.checked; render(); });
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
