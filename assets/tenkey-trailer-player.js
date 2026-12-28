/* 10key Survival on-site trailer player (2026-12-28): plays the unlisted vertical Shorts trailers right inside
   houseduck.in via click-to-play youtube-nocookie.com modal (zero iframe on initial load for speed & GDPR).
   Language mapping: ko, en, de, ja, zh-Hant, zh-Hans, id, ar, pt, th; unlisted languages fall back to English. */
(function () {
  "use strict";

  var TRAILERS = [
    { key: "ko", lang: "ko", label: "한국어", id: "zu7ADdtnHeA" },
    { key: "en", lang: "en", label: "English", id: "DLD_NYvc4oE" },
    { key: "de", lang: "de", label: "Deutsch", id: "yGVYVsFmOf0" },
    { key: "ja", lang: "ja", label: "日本語", id: "f5Jjwq0-doo" },
    { key: "zh", lang: "zh-Hant", label: "繁體中文", id: "_0IX_JzNKt8" },
    { key: "zh-cn", lang: "zh-Hans", label: "简体中文", id: "WxXnBfOUdQk" },
    { key: "id", lang: "id", label: "Bahasa Indonesia", id: "wtph06zrAvQ" },
    { key: "ar", lang: "ar", label: "العربية", id: "MRciUOBXxkk" },
    { key: "pt", lang: "pt-BR", label: "Português", id: "vvc9efW8F88" },
    { key: "th", lang: "th", label: "ไทย", id: "NMeBkzpuQxY" }
  ];

  var BY_ID = {};
  var BY_KEY = {};
  TRAILERS.forEach(function (t) { BY_ID[t.id] = t; BY_KEY[t.key] = t; });

  function resolveTrailerKey(raw) {
    var s = String(raw || "").toLowerCase().trim().replace(/_/g, "-");
    if (!s) return "en";
    if (s === "ko" || s.indexOf("ko-") === 0) return "ko";
    if (s === "de" || s.indexOf("de-") === 0) return "de";
    if (s === "ja" || s.indexOf("ja-") === 0) return "ja";
    if (s === "id" || s.indexOf("id-") === 0 || s === "in" || s.indexOf("in-") === 0) return "id";
    if (s === "ar" || s.indexOf("ar-") === 0) return "ar";
    if (s === "pt" || s.indexOf("pt-") === 0) return "pt";
    if (s === "th" || s.indexOf("th-") === 0) return "th";
    if (s === "zh-cn" || s === "zh-hans" || /^zh-(cn|sg|hans)/.test(s)) return "zh-cn";
    if (s === "zh" || s === "zh-tw" || s === "zh-hant" || /^zh-(tw|hk|mo|hant)/.test(s)) return "zh";
    // Unlisted languages play the English version.
    return "en";
  }

  function detectVideoOnlyBrowserLang() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var s = String(list[i] || "").toLowerCase().trim().replace(/_/g, "-");
      if (!s) continue;
      if (s === "pt" || s.indexOf("pt-") === 0) return "pt";
      if (s === "th" || s.indexOf("th-") === 0) return "th";
      if (/^(?:ko|en|ja|zh|id|in|de|ar)(?:-|$)/.test(s)) return "";
    }
    return "";
  }

  function detectDefaultKey() {
    try {
      var sp = new URLSearchParams(location.search);
      var q = sp.get("vlang") || sp.get("lang");
      if (q) {
        var qk = resolveTrailerKey(q);
        if (qk === "en") {
          var vOnlyQ = detectVideoOnlyBrowserLang();
          if (vOnlyQ) return vOnlyQ;
        }
        return qk;
      }
    } catch (e) {}
    var docLang = String(document.documentElement.getAttribute("lang") || "").toLowerCase();
    var navLang = (navigator.language || "").toLowerCase();
    // On zh pages, respect Simplified Chinese browser preference if no explicit ?lang=zh was passed.
    if (/^zh-(cn|sg|hans)/.test(navLang)) return "zh-cn";
    if (docLang.indexOf("en") === 0) {
      var vOnly = detectVideoOnlyBrowserLang();
      if (vOnly) return vOnly;
    }
    if (docLang) return resolveTrailerKey(docLang);
    return resolveTrailerKey(navLang);
  }

  function injectStyles() {
    if (document.getElementById("tk-trailer-modal-style")) return;
    var style = document.createElement("style");
    style.id = "tk-trailer-modal-style";
    style.textContent = [
      ".tk-tm-backdrop{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,8,10,.86);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);}",
      ".tk-tm-backdrop[hidden]{display:none;}",
      ".tk-tm-dialog{position:relative;width:min(400px,100%);max-height:94vh;display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid rgba(255,210,63,.42);border-radius:18px;background:#16161a;color:#ece6d6;box-shadow:0 24px 64px rgba(0,0,0,.72);}",
      ".tk-tm-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}",
      ".tk-tm-langs{display:flex;flex-wrap:wrap;gap:6px;}",
      ".tk-tm-lang{appearance:none;border:1px solid rgba(236,230,214,.22);border-radius:999px;background:#222228;color:#ece6d6;font:700 12px/1 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Hiragino Sans',sans-serif;padding:7px 10px;cursor:pointer;transition:border-color 140ms,background-color 140ms,color 140ms;}",
      ".tk-tm-lang:hover,.tk-tm-lang:focus-visible{border-color:rgba(255,210,63,.7);color:#fff;outline:none;}",
      ".tk-tm-lang.is-active{border-color:#ffd23f;background:rgba(255,210,63,.16);color:#ffd23f;}",
      ".tk-tm-close{flex:none;width:32px;height:32px;border:1px solid rgba(236,230,214,.22);border-radius:999px;background:#222228;color:#ece6d6;font-size:18px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;}",
      ".tk-tm-close:hover,.tk-tm-close:focus-visible{border-color:#ffd23f;color:#ffd23f;outline:none;}",
      ".tk-tm-stage{position:relative;width:100%;aspect-ratio:9/16;max-height:min(74vh,640px);margin:0 auto;border-radius:12px;overflow:hidden;background:#09090b;}",
      ".tk-tm-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;}",
      ".tk-tm-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:rgba(236,230,214,.7);}",
      ".tk-tm-ext{color:#ffd23f;font-weight:700;text-decoration:none;}",
      ".tk-tm-ext:hover,.tk-tm-ext:focus-visible{text-decoration:underline;}",
      ".hd-tenkey .hd-tk-trailer-btn{margin-top:18px;margin-left:10px;min-height:44px;padding:0 18px;appearance:none;cursor:pointer;font-family:inherit;border:1px solid rgba(255,210,63,.58);border-radius:999px;background:rgba(255,210,63,.08);color:#ffd23f;font-size:.88rem;font-weight:700;}",
      ".hd-tenkey .hd-tk-trailer-btn:hover,.hd-tenkey .hd-tk-trailer-btn:focus-visible{border-color:#ffd23f;background:rgba(255,210,63,.18);color:#ffd23f;}"
    ].join("");
    document.head.appendChild(style);
  }

  var modal = null;
  var stage = null;
  var extLink = null;
  var titleEl = null;
  var langBtns = [];
  var lastTrigger = null;

  function buildModal() {
    if (modal) return modal;
    injectStyles();
    modal = document.createElement("div");
    modal.className = "tk-tm-backdrop";
    modal.hidden = true;
    modal.setAttribute("data-tk-trailer-modal", "");

    var dialog = document.createElement("div");
    dialog.className = "tk-tm-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "10key Survival Trailer");

    var head = document.createElement("div");
    head.className = "tk-tm-head";
    var langs = document.createElement("div");
    langs.className = "tk-tm-langs";
    TRAILERS.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tk-tm-lang";
      b.textContent = t.label;
      b.setAttribute("lang", t.lang);
      b.setAttribute("data-tk-tm-key", t.key);
      b.addEventListener("click", function () { loadVideo(t.key); });
      langs.appendChild(b);
      langBtns.push(b);
    });

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tk-tm-close";
    closeBtn.setAttribute("aria-label", "Close trailer");
    closeBtn.textContent = "\u00d7";
    closeBtn.addEventListener("click", closeModal);

    head.appendChild(langs);
    head.appendChild(closeBtn);

    stage = document.createElement("div");
    stage.className = "tk-tm-stage";

    var foot = document.createElement("div");
    foot.className = "tk-tm-foot";
    titleEl = document.createElement("span");
    titleEl.textContent = "10key Survival";
    extLink = document.createElement("a");
    extLink.className = "tk-tm-ext";
    extLink.target = "_blank";
    extLink.rel = "noopener";
    extLink.textContent = "YouTube \u2197";
    foot.appendChild(titleEl);
    foot.appendChild(extLink);

    dialog.appendChild(head);
    dialog.appendChild(stage);
    dialog.appendChild(foot);
    modal.appendChild(dialog);

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) closeModal();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal && !modal.hidden) closeModal();
    });

    document.body.appendChild(modal);
    return modal;
  }

  function loadVideo(key) {
    var t = BY_KEY[key] || BY_KEY[resolveTrailerKey(key)] || BY_KEY.en;
    langBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-tk-tm-key") === t.key);
    });
    var frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(t.id) + "?autoplay=1&rel=0&playsinline=1";
    frame.title = "10key Survival Trailer (" + t.label + ")";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    stage.replaceChildren(frame);
    titleEl.textContent = "10key Survival \u00b7 " + t.label;
    extLink.href = "https://www.youtube.com/shorts/" + t.id;
  }

  function openModal(key, trigger) {
    lastTrigger = trigger || null;
    buildModal();
    modal.hidden = false;
    document.documentElement.style.overflow = "hidden";
    loadVideo(key);
    var closeBtn = modal.querySelector(".tk-tm-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.style.overflow = "";
    if (stage) stage.replaceChildren();
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  function extractId(href) {
    var m = String(href || "").match(/(?:shorts\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }

  function wire() {
    injectStyles();
    document.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button === 1) return;
      var target = ev.target;
      var el = target && target.closest ? target.closest(".tk-trailer-chip, [data-tk-play-trailer]") : null;
      if (!el) return;
      var explicitKey = el.getAttribute("data-trailer-lang") || el.getAttribute("data-tk-play-trailer");
      var id = el.getAttribute("data-trailer-id") || extractId(el.getAttribute("href"));
      var key = explicitKey === "auto"
        ? resolveTrailerKey(navigator.language || document.documentElement.getAttribute("lang") || "en")
        : (id && BY_ID[id]) ? BY_ID[id].key : (explicitKey ? resolveTrailerKey(explicitKey) : detectDefaultKey());
      ev.preventDefault();
      openModal(key, el);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
}());
