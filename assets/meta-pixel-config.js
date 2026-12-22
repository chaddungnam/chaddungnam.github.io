// Meta Pixel & CAPI configuration for houseduck.in/10key/get/ (2026-12-22).
// Leave pixelId empty ("") until the Meta Business Manager Pixel ID is ready; when empty,
// zero Meta scripts load and zero network requests are sent.
// NEVER put META_CAPI_ACCESS_TOKEN here — it belongs exclusively in Supabase Edge Function secrets.
window.HOUSEDUCK_META = {
  pixelId: "2297326351191030",
  capiUrl: "https://frepunpqswciugwoyvxo.supabase.co/functions/v1/tenkey-meta-capi-relay",
  enabled: true
};
