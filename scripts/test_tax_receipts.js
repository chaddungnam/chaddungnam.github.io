// console/tax-receipts.js: the receipt reader of the 재무 · 세금 page (owner 2026-11-28). Mails shaped like the real ones seen
// on 2026-11-25 (Anthropic / Stripe, PayPal to Valve, Google Ads invoice notice, Play receipt with VAT, refunds, personal mail).
const assert = require("node:assert/strict");
const R = require("../console/tax-receipts.js");
const day = (iso) => Date.parse(`${iso}T10:00:00Z`);

assert.equal(R.toNumber("1.234,56", "EUR"), 1234.56);
assert.equal(R.toNumber("1,234.56", "USD"), 1234.56);
assert.equal(R.toNumber("4,400", "KRW"), 4400);
assert.equal(R.toNumber("12,5", "EUR"), 12.5);
assert.deepEqual(R.amounts("Amount paid €90.00"), [{ amount: 90, currency: "EUR" }]);
assert.deepEqual(R.amounts("Gesamt 30,99 €"), [{ amount: 30.99, currency: "EUR" }]);
assert.deepEqual(R.amounts("Total US$10.78"), [{ amount: 10.78, currency: "USD" }]);

const anthropic = R.parseReceipt({ id: "1a20", date: day("2026-11-23"), from: "Anthropic, PBC <invoice+statements@mail.anthropic.com>",
  subject: "Your receipt from Anthropic, PBC #2841-1234", text: "Receipt #2841-1234\nAmount paid €90.00\nDate paid November 23, 2026\nClaude Max\n€90.00", hasPdf: true });
assert.equal(anthropic.vendor, "Anthropic (Claude)");
assert.deepEqual([anthropic.paid_on, anthropic.amount, anthropic.currency, anthropic.eur, anthropic.category, anthropic.business, anthropic.vendor_country],
  ["2026-11-23", 90, "EUR", 90, "ai_tools", true, "IE"]);

const steam = R.parseReceipt({ id: "1a21", date: day("2026-10-25"), from: "service@paypal.de", subject: "Ihre Zahlung an Valve Corporation",
  text: "Sie haben eine Zahlung über 89,99 € EUR an Valve Corporation gesendet.\nTransaktionscode: 93Y34866CU805373F\nGesamt 89,99 € EUR" });
assert.deepEqual([steam.vendor, steam.amount, steam.currency, steam.category, steam.business], ["Steam (Valve)", 89.99, "EUR", "store_fee", true]);

const ads = R.parseReceipt({ id: "1a22", date: day("2026-11-02"), from: "Google Ads <ads-account-noreply@google.com>",
  subject: "Your Google Ads monthly invoice for October 2026 is available", text: "Your monthly invoice is ready. Sign in to view it." });
assert.deepEqual([ads.vendor, ads.amount, ads.category, ads.note !== ""], ["Google Ads", null, "ads", true]);

const play = R.parseReceipt({ id: "1a23", date: day("2026-09-03"), from: "Google Play <googleplay-noreply@google.com>",
  subject: "Ihre Google Play-Bestellbestätigung vom 03.09.2026", text: "Artikel SuperGrok 3 Monate\nMwSt. (19 %): 4,95 €\nGesamt: 30,99 €/3 Monate" });
assert.deepEqual([play.amount, play.vat_amount, play.vat_rate, play.reverse_charge, play.business], [30.99, 4.95, 0.19, false, null]);

const refund = R.parseReceipt({ id: "1a24", date: day("2026-09-18"), from: "Cognition <receipts@stripe.com>", subject: "Refund for your Devin Pro receipt",
  text: "Refund amount $23.80\nVAT $3.80" });
assert.deepEqual([refund.vendor, refund.amount, refund.currency, refund.vat_amount, refund.eur], ["Devin (Cognition)", -23.8, "USD", -3.8, null]);

const rc = R.parseReceipt({ id: "1a25", date: day("2026-11-01"), from: "Google Payments <payments-noreply@google.com>", subject: "Google Cloud Platform & APIs: payment received",
  text: "Total amount €19.43\nReverse charge: VAT to be accounted for by the recipient" });
assert.deepEqual([rc.vendor, rc.amount, rc.reverse_charge], ["Google Cloud", 19.43, true]);

assert.equal(R.parseReceipt({ id: "x", date: day("2026-09-20"), from: "YouTube <noreply@youtube.com>", subject: "YouTube membership receipt", text: "Total €2.99" }), null);
assert.equal(R.parseReceipt({ id: "x", date: day("2026-11-10"), from: "Steam <noreply@steampowered.com>", subject: "내 Steam 계정: 새로운 기기로 로그인", text: "Steam Guard code" }), null);
assert.equal(R.parseReceipt({ id: "x", date: day("2026-11-10"), from: "friend@example.com", subject: "Lunch?", text: "See you at 12" }), null);

assert.equal(R.parseReceipt({ id: "x", date: day("2026-10-12"), from: "kt M모바일 <bill@ktmmobile.com>", subject: "[kt M모바일] 10월 이용요금 명세서", text: "청구 금액 33,000원" }), null);
assert.equal(R.parseReceipt({ id: "x", date: day("2026-08-20"), from: "Porkbun <support@porkbun.com>", subject: "Your Porkbun receipt", text: "Total $7.83" }), null);
assert.equal(R.parseReceipt({ id: "x", date: day("2026-08-24"), from: "Porkbun <support@porkbun.com>", subject: "Your Porkbun receipt", text: "Total $7.83" }).amount, 7.83);
assert.equal(R.receiptQuery("2026-11-21").startsWith("after:2026/11/21 ("), true);
assert.equal(R.receiptQuery("2025-01-01").startsWith("after:2026/08/24 "), true);
console.log("tax receipts ok");
