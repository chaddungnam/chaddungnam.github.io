// Business receipts from Gmail, read in the browser (owner 2026-11-28: "월별 사업 영수증 모으기는 ... 콘솔 사이트에서 언제든 뽑을 수
// 있게"). Pure functions only: the 재무 · 세금 page (tenkey-tax.js) searches Gmail read-only with GmailAPI, turns each mail into
// {id, date, from, subject, text, hasPdf} and asks parseReceipt for a ledger row (or null = not a receipt / clearly personal).
// House Duck is a German Kleinunternehmer (since 2026-08-24): costs are kept at their gross amount (no input-VAT deduction);
// the VAT shown and a "reverse charge" note are kept for the tax advisor. A row the reader is unsure of says so (business null).
(function attachTaxReceipts(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.TaxReceipts = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createTaxReceipts() {
  const START = "2026-08-24";

  // [pattern on sender + subject, vendor, category, business, seller, seller country]
  const VENDORS = [
    [/anthropic/i, "Anthropic (Claude)", "ai_tools", true, "Anthropic Ireland, Limited", "IE"],
    [/command ?code/i, "Command Code", "ai_tools", true],
    [/deepseek/i, "DeepSeek", "ai_tools", true],
    [/\bz\.ai\b|zhipu|bigmodel|jingsheng/i, "Z.ai (GLM)", "ai_tools", true],
    [/cognition|devin/i, "Devin (Cognition)", "ai_tools", true],
    [/typesafe/i, "TypeSafe AI", "ai_tools", true],
    [/openai|chatgpt/i, "OpenAI", "ai_tools", true],
    [/cursor/i, "Cursor", "ai_tools", true],
    [/\bx\.ai\b|grok/i, "Grok (xAI)", "ai_tools", null],
    [/resend/i, "Resend", "software", true],
    [/github/i, "GitHub", "software", true],
    [/supabase/i, "Supabase", "cloud", true],
    [/porkbun/i, "Porkbun", "domain_hosting", true],
    [/steampowered|valve/i, "Steam (Valve)", "store_fee", true],
    [/ads-account-noreply@google|google ads/i, "Google Ads", "ads", true, "Google Ireland Limited", "IE"],
    [/searchads|apple ads/i, "Apple Ads", "ads", true],
    [/google cloud|cloud billing|payments-noreply@google\.com/i, "Google Cloud", "cloud", true],
    [/googleplay-noreply|google play/i, "Google Play", "other", null],
    [/apple\.com|apple/i, "Apple", "other", null],
    [/amazon\./i, "Amazon", "other", null],
  ];
  // Clearly personal or not a charge: never written down.
  // kt M모바일 = the owner's private Korean phone line (owner 2026-11-28: "아무상관없어").
  const SKIP = /ktmmobile|kt ?m ?모바일|kt엠모바일|youtube[^\n]{0,40}(membership|멤버십|mitgliedschaft)|shop-apotheke|knuspr|eventbrite|newsletter|webinar|steam guard|새로운 기기로 로그인|new login|password|verify your email|이메일 인증/i;
  const RECEIPT = /receipt|invoice|rechnung|quittung|beleg|영수증|청구|결제|zahlung|payment|bestell|order confirmation|your order|purchase|charged|billing|statement|refund|erstattung|환불|kaufbestätigung/i;
  const REFUND = /refund|rückerstattung|erstattung|환불|credited back|zurückerstattet/i;
  const KEY_LINE = /(amount paid|amount charged|total charged|you paid|you sent|paid|charged|grand total|total|gesamtbetrag|gesamt|summe|betrag|bezahlt|zu zahlen|rechnungsbetrag|합계|결제 ?금액|총 ?금액|청구 ?금액|amount due)/i;
  const VAT_LINE = /(\bvat\b|mwst|\bust\b|umsatzsteuer|mehrwertsteuer|부가세|부가가치세|\btax\b)/i;
  const CUR_SIGN = { "€": "EUR", "$": "USD", "US$": "USD", "£": "GBP", "₩": "KRW", "¥": "JPY", "원": "KRW" };
  const AMOUNT = /(US\$|€|\$|£|₩|¥|\b(?:EUR|USD|GBP|KRW|JPY|CHF)\b)\s?(-?\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|-?\d+(?:[.,]\d{1,2})?)|(-?\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d{1,2})?|-?\d+(?:[.,]\d{1,2})?)\s?(€|원|\b(?:EUR|USD|GBP|KRW|JPY|CHF)\b)/g;

  // "1.234,56" / "1,234.56" / "4,400" (KRW) / "12,5" -> a number
  function toNumber(raw, currency) {
    let s = String(raw).replace(/\s/g, "");
    const neg = s.startsWith("-");
    s = s.replace(/^-/, "");
    const lastDot = s.lastIndexOf("."), lastComma = s.lastIndexOf(",");
    if (lastDot >= 0 && lastComma >= 0) {
      const dec = lastDot > lastComma ? "." : ",";
      s = s.replace(dec === "." ? /,/g : /\./g, "").replace(dec, ".");
    } else if (lastComma >= 0) {
      const after = s.length - lastComma - 1;
      s = after === 3 || currency === "KRW" || currency === "JPY" ? s.replace(/,/g, "") : s.replace(",", ".");
    } else if (lastDot >= 0) {
      const after = s.length - lastDot - 1;
      if (after === 3 && (currency === "KRW" || currency === "JPY" || (s.match(/\./g) || []).length > 1)) s = s.replace(/\./g, "");
    }
    const n = Number(s);
    return Number.isFinite(n) ? (neg ? -n : n) : null;
  }

  function amounts(line) {
    const out = [];
    for (const m of String(line).matchAll(AMOUNT)) {
      const sign = m[1] || m[4];
      const cur = CUR_SIGN[sign] || String(sign).toUpperCase();
      const n = toNumber(m[2] ?? m[3], cur);
      if (n !== null && Math.abs(n) > 0) out.push({ amount: n, currency: cur });
    }
    return out;
  }

  function vendorOf(from, subject, text) {
    // PayPal / Stripe: the merchant is in the subject or the sender's display name
    const pay = /paypal/i.test(from) ? (String(subject).match(/(?:an|to|bei|für)\s+([^,.:]{2,60}?)(?:\s+(?:gesendet|bezahlt|gezahlt)|$|[,.:])/i) || [])[1] || "" : "";
    const hay = `${pay} ${from} ${subject} ${String(text).slice(0, 400)}`;
    for (const [re, vendor, category, business, entity, country] of VENDORS) {
      if (re.test(pay || "") || re.test(`${from} ${subject}`) || (!pay && re.test(hay))) {
        return { vendor, category, business, vendor_entity: entity || "", vendor_country: country || "" };
      }
    }
    const display = String(from).replace(/<[^>]*>/g, "").replace(/["']/g, "").trim();
    return { vendor: (pay || display || String(from)).slice(0, 80), category: "other", business: null, vendor_entity: "", vendor_country: "" };
  }

  function berlinDay(ms) {
    return new Date(Number(ms)).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  }

  // One mail -> a ledger row, or null.
  function parseReceipt(mail) {
    if (berlinDay(mail.date) < START) return null;   // before the business started (owner 2026-11-28)
    const from = String(mail.from || ""), subject = String(mail.subject || ""), text = String(mail.text || "");
    const head = `${from}\n${subject}`;
    if (SKIP.test(head) || SKIP.test(text.slice(0, 600))) return null;
    if (!RECEIPT.test(head) && !RECEIPT.test(text.slice(0, 800))) return null;
    const v = vendorOf(from, subject, text);
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    // the paid amount: the first amount on a "total / paid" line, otherwise the largest amount in the mail
    let pick = null;
    for (let i = 0; i < lines.length && !pick; i++) {
      if (!KEY_LINE.test(lines[i]) || VAT_LINE.test(lines[i]) && !/total|gesamt|합계/i.test(lines[i])) continue;
      const here = amounts(lines[i]).concat(amounts(lines[i + 1] || ""));
      if (here.length) pick = here[0];
    }
    if (!pick) {
      const all = amounts(text).concat(amounts(subject));
      if (all.length) pick = all.reduce((a, b) => (Math.abs(b.amount) > Math.abs(a.amount) ? b : a));
    }
    const invoiceOnly = !pick && /invoice|rechnung|청구서/i.test(head);
    if (!pick && !invoiceOnly) return null;
    let vat = null;
    for (const l of lines) {
      if (!VAT_LINE.test(l) || /total|gesamt|합계/i.test(l) && !/vat|mwst|ust/i.test(l)) continue;
      const a = amounts(l);
      if (a.length) { vat = a[a.length - 1].amount; break; }
    }
    const rateM = text.match(/(?:vat|mwst|ust|umsatzsteuer|부가세)[^\n%]{0,30}?(\d{1,2}(?:[.,]\d+)?)\s?%/i);
    const refund = REFUND.test(head);
    const amount = pick ? (refund ? -Math.abs(pick.amount) : pick.amount) : null;
    const inv = text.match(/(?:invoice|rechnung|receipt|beleg|order|bestellung)\s*(?:number|nr\.?|no\.?|nummer|#|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,30})/i);
    return {
      paid_on: berlinDay(mail.date), vendor: v.vendor, vendor_entity: v.vendor_entity, vendor_country: v.vendor_country,
      what: subject.slice(0, 200), amount, currency: pick ? pick.currency : "EUR", eur: pick && pick.currency === "EUR" ? amount : null,
      eur_source: pick && pick.currency === "EUR" ? "receipt" : "",
      vat_amount: vat !== null && vat !== undefined ? (refund ? -Math.abs(vat) : vat) : null,
      vat_rate: rateM ? Math.round(Number(rateM[1].replace(",", ".")) * 100) / 10000 : null,
      reverse_charge: /reverse.?charge|steuerschuldnerschaft des leistungsempf|autoliquidation/i.test(text) ? true : vat ? false : null,
      invoice_no: inv ? inv[1] : "", category: v.category, business: v.business,
      source_ref: String(mail.id || ""), account: String(mail.account || ""), has_pdf: Boolean(mail.hasPdf),
      note: invoiceOnly ? "금액이 메일에 없음 (청구서 PDF·콘솔 확인)" : refund ? "환불" : "",
    };
  }

  // The Gmail search for one pull: receipts-looking mail since a day (YYYY-MM-DD), promotions left out.
  function receiptQuery(since) {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(since)) && since >= START ? since : START;
    const words = "receipt OR invoice OR rechnung OR quittung OR beleg OR 영수증 OR 결제 OR 청구 OR zahlung OR payment OR bestellung OR \"order confirmation\" OR refund OR erstattung OR 환불";
    return `after:${day.replaceAll("-", "/")} (${words}) -category:promotions -category:social`;
  }

  return { START, parseReceipt, receiptQuery, amounts, toNumber, vendorOf };
});
