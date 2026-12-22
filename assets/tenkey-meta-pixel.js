// Regional Meta Pixel + CAPI relay helper for /10key/get/ (updated 2026-12-22).
// - EU/EEA/UK/CH visitors (fail-safe: German language, European/EEA/UK/CH/ambiguous/missing timezone, or GPC signal):
//   strictly opt-in (§ 25 TDDDG / Art. 6(1)(a) GDPR) — NEVER loads connect.facebook.net, NEVER sets _fbp/_fbc cookies,
//   and NEVER posts to the CAPI relay before the visitor explicitly clicks Allow.
// - Non-EU visitors (e.g., KR/JP/TW/US) on non-redirect Meta landings (?noredirect=1 / src=meta_*):
//   tracks automatically without a blocking opt-in bar unless the visitor opts out (or sends GPC).
// Choice is saved in localStorage ("hd_meta_consent_v1") and can be changed/revoked anytime via [data-ads-settings].
(function () {
  "use strict";

  var KEY = "hd_meta_consent_v1";
  var cfg = window.HOUSEDUCK_META || {};
  var pixelId = /^\d{6,25}$/.test(String(cfg.pixelId || "").trim()) ? String(cfg.pixelId).trim() : "";
  var capiUrl = typeof cfg.capiUrl === "string" ? cfg.capiUrl.trim() : "";
  var enabled = cfg.enabled !== false;

  var state = {
    lang: "en",
    src: "get",
    fbclid: "",
    preview: false,
    noAutoRedirect: false,
    loaded: false,
    bar: null
  };

  // Explicit non-Europe/ IANA timezones that still belong to EU/EEA/UK/CH territories (e.g., Cyprus, Canary, Iceland, French DOM).
  var EXTRA_EU_TZ = {
    "atlantic/reykjavik": 1,
    "atlantic/canary": 1,
    "atlantic/madeira": 1,
    "atlantic/azores": 1,
    "atlantic/faroe": 1,
    "arctic/longyearbyen": 1,
    "asia/nicosia": 1,
    "asia/famagusta": 1,
    "africa/ceuta": 1,
    "america/guadeloupe": 1,
    "america/martinique": 1,
    "america/cayenne": 1,
    "america/marigot": 1,
    "america/st_barthelemy": 1,
    "america/godthab": 1,
    "america/nuuk": 1,
    "indian/reunion": 1,
    "indian/mayotte": 1
  };

  function getTimeZone() {
    try {
      if (window.Intl && typeof Intl.DateTimeFormat === "function") {
        return String(Intl.DateTimeFormat().resolvedOptions().timeZone || "").trim();
      }
    } catch (_e) { /* fail-safe to EU */ }
    return "";
  }

  // Fail-safe EU/EEA/UK/CH detection: returns true whenever prior opt-in is required or region is uncertain.
  function requiresOptIn() {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("meta_region") === "eu") return true;
    } catch (_e) { /* ignore */ }
    if (navigator && navigator.globalPrivacyControl === true) return true;
    if (state.lang === "de") return true;
    var tz = getTimeZone();
    if (!tz) return true;
    var lower = tz.toLowerCase();
    if (/^europe\//.test(lower)) return true;
    if (/^(?:utc|gmt|etc\/(?:gmt|utc)|wet|cet|met|eet)\b/.test(lower)) return true;
    if (EXTRA_EU_TZ[lower]) return true;
    return false;
  }

  function canTrack() {
    var choice = getConsent();
    if (choice === "denied") return false;
    if (choice === "granted") return true;
    return !requiresOptIn() && !!state.noAutoRedirect;
  }

  var COPY = {
    ko: {
      text: "Meta(Instagram·Facebook) 광고 효과를 측정하기 위해 Meta 픽셀과 쿠키 사용에 동의하시겠어요? 동의 전에는 어떤 추적 코드도 불러오지 않아요.",
      yes: "허용",
      no: "거부",
      more: "자세히"
    },
    en: {
      text: "May we use the Meta Pixel and cookies to measure whether our Instagram/Facebook ads lead to store visits? Nothing from Meta loads before you allow it.",
      yes: "Allow",
      no: "Decline",
      more: "Details"
    },
    de: {
      text: "Dürfen wir das Meta-Pixel und Cookies verwenden, um den Erfolg unserer Instagram-/Facebook-Anzeigen zu messen (§ 25 TDDDG, Art. 6 Abs. 1 lit. a DSGVO)? Vor Ihrer Einwilligung wird nichts von Meta geladen.",
      yes: "Erlauben",
      no: "Ablehnen",
      more: "Details"
    },
    ja: {
      text: "Instagram・Facebook広告の効果を測定するため、MetaピクセルとCookieの使用に同意しますか？同意するまでMetaのスクリプトは一切読み込まれません。",
      yes: "許可",
      no: "拒否",
      more: "詳細（英語）"
    },
    zh: {
      text: "我們可以使用 Meta 像素與 Cookie 來衡量 Instagram／Facebook 廣告成效嗎？在您同意前，不會載入任何 Meta 追蹤程式碼。",
      yes: "允許",
      no: "拒絕",
      more: "詳細說明（英文）"
    }
  };

  function getConsent() {
    try { return window.localStorage.getItem(KEY); } catch (_e) { return null; }
  }

  function setConsent(v) {
    try { window.localStorage.setItem(KEY, v); } catch (_e) { /* storage blocked */ }
  }

  function getCookie(name) {
    try {
      var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
      return m ? decodeURIComponent(m[1]) : "";
    } catch (_e) {
      return "";
    }
  }

  function expireCookie(name) {
    try {
      var host = location.hostname || "";
      document.cookie = name + "=; Max-Age=0; path=/; SameSite=Lax";
      if (host.indexOf(".") !== -1) {
        document.cookie = name + "=; Max-Age=0; path=/; domain=." + host.replace(/^www\./, "") + "; SameSite=Lax";
      }
    } catch (_e) { /* ignore */ }
  }

  function makeEventId(prefix) {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return prefix + "_" + window.crypto.randomUUID();
      }
    } catch (_e) { /* fallback */ }
    return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function buildFbc() {
    var existing = getCookie("_fbc");
    if (existing) return existing;
    if (!state.fbclid) return "";
    return "fb.1." + Date.now() + "." + state.fbclid;
  }

  function sendCapi(eventName, eventId, storeKey) {
    if (!capiUrl || !pixelId || !canTrack()) return;
    var payload = JSON.stringify({
      v: 1,
      consent: true,
      event_name: eventName,
      event_id: eventId,
      event_source_url: location.href,
      store: storeKey || "",
      src: state.src || "get",
      lang: state.lang || "en",
      fbclid: state.fbclid || "",
      fbc: buildFbc(),
      fbp: getCookie("_fbp")
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(capiUrl, new Blob([payload], { type: "text/plain;charset=UTF-8" }));
        return;
      }
    } catch (_e) { /* fallback to fetch */ }
    try {
      fetch(capiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: payload,
        keepalive: true
      }).catch(function () { /* non-blocking */ });
    } catch (_e2) { /* ignore */ }
  }

  function loadPixel() {
    if (state.loaded || !enabled || !pixelId || !canTrack()) return;
    state.loaded = true;
    /* Official Meta Pixel lightweight bootstrap (only runs when regional consent policy allows) */
    if (!window.fbq) {
      var n = window.fbq = function () {
        if (n.callMethod) n.callMethod.apply(n, arguments);
        else n.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(s);
    }
    var pvId = makeEventId("pv");
    window.fbq("init", pixelId);
    window.fbq("track", "PageView", {}, { eventID: pvId });
    // Wait briefly (up to 600 ms) for fbevents.js to populate the _fbp cookie so server CAPI
    // carries fbp on the very first PageView too (improves Meta Event Match Quality).
    var pvSent = false;
    var pvTries = 0;
    function flushPvCapi() {
      if (pvSent) return;
      if (getCookie("_fbp") || pvTries >= 6) {
        pvSent = true;
        sendCapi("PageView", pvId, "");
        return;
      }
      pvTries += 1;
      window.setTimeout(flushPvCapi, 100);
    }
    window.setTimeout(flushPvCapi, 100);
    window.addEventListener("pagehide", function () { if (!pvSent) { pvSent = true; sendCapi("PageView", pvId, ""); } }, { once: true });
  }

  function hideBar() {
    if (state.bar) {
      state.bar.remove();
      state.bar = null;
    }
  }

  function showBar() {
    if (state.bar) return;
    var t = COPY[state.lang] || COPY.en;
    var privacy = state.lang === "ko" ? "/privacy/ko.html#10key-web-ads"
      : state.lang === "de" ? "/privacy/de.html#10key-web-ads"
      : "/privacy/en.html#10key-web-ads";
    var bar = document.createElement("div");
    bar.className = "tk-adsbar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", t.more);
    bar.setAttribute("data-meta-consent-bar", "");
    bar.innerHTML = '<p class="tk-adsbar-text"></p><div class="tk-adsbar-actions"><button type="button" class="tk-adsbar-no"></button><button type="button" class="tk-adsbar-yes"></button></div>';
    var p = bar.querySelector(".tk-adsbar-text");
    p.textContent = t.text + " ";
    var a = document.createElement("a");
    a.href = privacy;
    a.textContent = t.more;
    p.appendChild(a);
    bar.querySelector(".tk-adsbar-yes").textContent = t.yes;
    bar.querySelector(".tk-adsbar-no").textContent = t.no;
    bar.querySelector(".tk-adsbar-yes").addEventListener("click", function () {
      setConsent("granted");
      hideBar();
      loadPixel();
    });
    bar.querySelector(".tk-adsbar-no").addEventListener("click", function () {
      setConsent("denied");
      expireCookie("_fbp");
      expireCookie("_fbc");
      hideBar();
      if (state.loaded) location.reload();
    });
    state.bar = bar;
    document.body.appendChild(bar);
  }

  function trackStoreClick(storeKey, event, anchor) {
    if (!enabled || !pixelId || !canTrack()) return;
    if (!state.loaded) loadPixel();
    var leadId = makeEventId("lead");
    var clickId = makeEventId("sc");
    try {
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", {
          content_name: "10key_survival_" + storeKey,
          content_category: storeKey,
          src: state.src
        }, { eventID: leadId });
        window.fbq("trackCustom", "StoreClick", {
          store: storeKey,
          src: state.src
        }, { eventID: clickId });
      }
    } catch (_e) { /* ignore */ }
    sendCapi("Lead", leadId, storeKey);
    sendCapi("StoreClick", clickId, storeKey);
    if (!anchor || !event) return;
    var dest = anchor.href;
    var isBlank = anchor.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
    if (!isBlank && dest && dest !== "#") {
      event.preventDefault();
      window.setTimeout(function () { location.href = dest; }, 150);
    }
  }

  function init(opts) {
    opts = opts || {};
    state.lang = COPY[opts.lang] ? opts.lang : "en";
    state.src = String(opts.src || "get");
    state.fbclid = String(opts.fbclid || "");
    state.preview = !!opts.preview;
    state.noAutoRedirect = !!opts.noAutoRedirect;

    document.querySelectorAll("[data-ads-settings]").forEach(function (btn) {
      if (btn.dataset.metaBound) return;
      btn.dataset.metaBound = "1";
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        showBar();
      });
    });

    if (!enabled) return;
    var active = !!pixelId || state.preview;
    if (!active) return;

    var choice = getConsent();
    if (canTrack()) {
      loadPixel();
    } else if (choice !== "denied" && opts.noAutoRedirect) {
      showBar();
    }
  }

  window.hdMeta = {
    init: init,
    openSettings: showBar,
    trackStoreClick: trackStoreClick,
    isConfigured: function () { return !!pixelId; },
    getConsent: getConsent,
    requiresOptIn: requiresOptIn,
    canTrack: canTrack
  };
})();
