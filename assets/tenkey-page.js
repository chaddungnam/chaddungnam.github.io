(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("tk-js");

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_error) { reduceMotion = false; }

  document.querySelectorAll("[data-current-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  // Remember the language the visitor picked, the same key the House Duck home reads.
  document.querySelectorAll("[data-lang-link]").forEach(function (link) {
    link.addEventListener("click", function () {
      try { window.localStorage.setItem("house_duck_site_language", link.getAttribute("data-lang-link")); } catch (_error) { /* storage can be blocked */ }
    });
  });

  // Gameplay loops (three side by side since 2026-11-26): play while on screen, pause off screen, stay posters for reduced
  // motion, and one pause button drives all of them.
  var videos = Array.prototype.slice.call(document.querySelectorAll("[data-tk-video]"));
  var video = videos[0];
  var toggle = document.querySelector("[data-tk-video-toggle]");
  var userPaused = reduceMotion;
  var onScreen = true;

  function setToggle() {
    if (!toggle || !video) return;
    var paused = videos.every(function (v) { return v.paused; });
    toggle.setAttribute("data-state", paused ? "paused" : "playing");
    var label = toggle.getAttribute(paused ? "data-play-label" : "data-pause-label");
    if (label) toggle.setAttribute("aria-label", label);
  }

  function playAll() {
    videos.forEach(function (v) {
      var attempt = v.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(function () { setToggle(); });
    });
  }

  function pauseAll() { videos.forEach(function (v) { v.pause(); }); }

  if (video) {
    if (reduceMotion) {
      videos.forEach(function (v) { v.removeAttribute("autoplay"); });
      pauseAll();
    }

    videos.forEach(function (v) {
      v.addEventListener("play", setToggle);
      v.addEventListener("pause", setToggle);
    });

    if (toggle) {
      toggle.addEventListener("click", function () {
        if (videos.every(function (v) { return v.paused; })) {
          userPaused = false;
          playAll();
        } else {
          userPaused = true;
          pauseAll();
        }
      });
    }

    if ("IntersectionObserver" in window) {
      var host = video.closest(".tk-trio") || video;
      new IntersectionObserver(function (entries) {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (!onScreen) pauseAll();
        else if (!userPaused) playAll();
      }, { threshold: 0.15 }).observe(host);
    }

    setToggle();
  }

  // Sections fade up once as they arrive.
  var items = document.querySelectorAll(".tk-reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach(function (item) { item.classList.add("is-in"); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        seen.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (item) { seen.observe(item); });
  }
  // Pre-registration (owner 2026-10-24). The form posts text/plain JSON to the tenkey-prereg edge function, so the browser
  // sends no CORS preflight. Single step since 2026-10-30 (owner): submitting IS the pre-registration; the function mails
  // one receipt from support@houseduck.in. Mail language = the House Duck page language the visitor used (owner 10-30):
  // ?lang=ko|en|de|ja (the de/ja home links add it), else the language saved by the site switcher, else this page's.
  // On success the Google Ads conversion is sent through tenkey-ads.js, only if the visitor allowed it there.
  // The submit button ships disabled and is enabled here, so without this script the form can never submit natively (which
  // would put the email in the address bar); a small inline script then says to reload instead.
  // itch.io play is a pre-registration perk (owner 2026-11-03): the itch.io link shows only after a successful sign-up, and
  // this browser remembers it (a re-sign-up with the same email also works: the function answers ok and mails nothing).
  // Until then the gated links ([data-itch-gate]) open a pre-registration popup instead (below).
  var ITCH_URL = "https://houseduck.itch.io/10key-survival";
  var DONE_KEY = "tenkey_prereg_done";
  var unlockItch = function (fresh) {
    root.classList.add("tk-itch-open");
    document.querySelectorAll("[data-itch-unlock]").forEach(function (node) { node.hidden = false; });
    document.querySelectorAll("[data-itch-locked]").forEach(function (node) { node.hidden = true; });
    document.querySelectorAll("[data-itch-gate]").forEach(function (link) {
      link.setAttribute("href", ITCH_URL);
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener");
      var label = link.querySelector("[data-gate-label]");
      if (label && label.getAttribute("data-unlocked-label")) label.textContent = label.getAttribute("data-unlocked-label");
      var lock = link.querySelector(".tk-lock-icon");
      if (lock) lock.className = "tk-play-icon";
    });
    if (fresh) { try { window.localStorage.setItem(DONE_KEY, "1"); } catch (_error) { /* storage can be blocked */ } }
  };
  var remembered = false;
  try { remembered = window.localStorage.getItem(DONE_KEY) === "1"; } catch (_error) { remembered = false; }
  if (remembered) unlockItch(false);

  var box = document.querySelector("[data-prereg]");
  var form = box && box.querySelector("[data-prereg-form]");
  if (box && form) {
    var status = box.querySelector("[data-prereg-status]");
    var emailInput = form.querySelector("input[name='email']");
    var consentInput = form.querySelector("input[name='consent']");
    var trap = form.querySelector("input[name='website']");
    var button = form.querySelector("button[type='submit']");
    var msgs = {};
    try { msgs = JSON.parse(box.getAttribute("data-msgs") || "{}"); } catch (_error) { msgs = {}; }
    var sending = false;
    var mailLocale = (function () {
      var ok = { ko: 1, en: 1, de: 1, ja: 1, zh: 1 };
      var fromUrl = null;
      var saved = null;
      try { fromUrl = new URLSearchParams(location.search).get("lang"); } catch (_error) { fromUrl = null; }
      try { saved = window.localStorage.getItem("house_duck_site_language"); } catch (_error) { saved = null; }
      var pageLocale = box.getAttribute("data-locale") || "en";
      if (fromUrl && ok[fromUrl]) return fromUrl;
      // The de/ja/zh pages (owner 2026-11-04) and the ko page always mail in their own language.
      if (pageLocale !== "en") return pageLocale;
      // On the English page a saved de/ja/zh choice still wins (the visitor picked it on the site).
      if (saved === "de" || saved === "ja" || saved === "zh") return saved;
      return pageLocale;
    })();

    var say = function (text, tone) {
      status.textContent = text || "";
      if (tone) status.setAttribute("data-tone", tone); else status.removeAttribute("data-tone");
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending) return;
      var email = String(emailInput.value || "").trim();
      var looksRight = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email) && email.length <= 254;
      emailInput.setAttribute("aria-invalid", looksRight ? "false" : "true");
      if (!looksRight) { say(msgs.invalid, "err"); emailInput.focus(); return; }
      if (!consentInput.checked) { say(msgs.consent, "err"); consentInput.focus(); return; }
      sending = true;
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      say(msgs.sending);
      fetch(box.getAttribute("data-endpoint"), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ v: 1, action: "signup", email: email, locale: mailLocale, consent: box.getAttribute("data-consent-version"), hp: trap ? trap.value : "" })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
      }).then(function (r) {
        if (r.status === 200 && r.data && r.data.ok) {
          box.classList.add("is-done");
          say(msgs.ok, "ok");
          unlockItch(true);
          try { if (window.hdAds) window.hdAds.conversion(); } catch (_error) { /* measurement must never break the form */ }
          return;
        }
        var code = r.data && r.data.error;
        if (code === "invalid_email") { emailInput.setAttribute("aria-invalid", "true"); say(msgs.invalid, "err"); }
        else if (code === "consent_required") say(msgs.consent, "err");
        else if (code === "busy") say(msgs.busy, "err");
        else say(msgs.error, "err");
      }).catch(function () {
        say(msgs.error, "err");
      }).then(function () {
        sending = false;
        button.disabled = false;
        button.removeAttribute("aria-busy");
      });
    });

    button.disabled = false;
    box.setAttribute("data-ready", "");

    // Every "pre-register" link lands on the card and puts the cursor in the email box.
    var jumpToForm = function () {
      box.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      box.classList.remove("tk-flash");
      void box.offsetWidth;
      box.classList.add("tk-flash");
      if (!box.classList.contains("is-done")) window.setTimeout(function () { emailInput.focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
      try { history.replaceState(null, "", location.pathname + location.search + "#prereg"); } catch (_error) { /* ignore */ }
    };
    document.querySelectorAll("[data-prereg-jump]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
        jumpToForm();
      });
    });

    // Before sign-up the itch.io demo buttons and menu open a short popup (owner 2026-11-03, ko/en/de/ja): pre-registering
    // unlocks the demo on itch.io; its button goes to the form. The home's demo buttons land here with #itch-demo.
    var GATE_TEXT = {
      ko: { title: "itch.io 데모는 사전예약 특전이에요", body: "사전예약을 하면 itch.io에서 데모(레벨 8까지)를 플레이할 수 있어요. 이메일만 남기면 플레이 링크가 바로 떠요. PC에서 플레이하는 걸 권장해요.", go: "사전예약하러 가기", close: "닫기", paid: "정식판은 유료 앱이고 인앱 구매가 있어요. itch.io 데모는 무료예요." },
      en: { title: "The itch.io demo is a pre-registration perk", body: "Pre-register and you can play the demo (up to level 8) on itch.io. Leave your email and the play link appears right away. Best played on a PC.", go: "Go to pre-registration", close: "Close", paid: "The full game is a paid app with in-app purchases. The itch.io demo is free." },
      de: { title: "Die itch.io-Demo gibt es mit der Vorregistrierung", body: "Wenn du dich vorregistrierst, kannst du die Demo (bis Level 8) auf itch.io spielen. Gib deine E-Mail-Adresse ein, dann erscheint sofort der Link zum Spielen. Am besten am PC spielen.", go: "Zur Vorregistrierung", close: "Schließen", paid: "Die Vollversion ist eine kostenpflichtige App mit In-App-Käufen. Die itch.io-Demo ist kostenlos." },
      zh: { title: "itch.io 試玩版是事前預約特典", body: "完成事前預約，就能在 itch.io 試玩（最多到第 8 關）。留下電子郵件，遊玩連結馬上出現。建議用 PC 遊玩。", go: "前往事前預約", close: "關閉", paid: "正式版是付費 App，含 App 內購買。itch.io 試玩版免費。" },
      ja: { title: "itch.ioのデモは事前登録の特典です", body: "事前登録すると、itch.ioでデモ（レベル8まで）をプレイできます。メールアドレスを登録すると、すぐにプレイリンクが表示されます。PCでのプレイをおすすめします。", go: "事前登録へ進む", close: "閉じる", paid: "製品版は有料アプリ（アプリ内課金あり）です。itch.ioのデモは無料です。" }
    };
    var gate = null;
    var openGate = function () {
      if (!gate) {
        var t = GATE_TEXT[mailLocale] || GATE_TEXT.en;
        gate = document.createElement("dialog");
        gate.className = "tk-gate";
        gate.setAttribute("aria-labelledby", "tk-gate-title");
        gate.setAttribute("data-itch-popup", "");
        gate.lang = mailLocale;
        gate.innerHTML = '<span class="tk-lock-icon" aria-hidden="true"></span><h2 id="tk-gate-title"></h2><p></p><p class="tk-gate-paid"></p><div class="tk-gate-actions"><button class="tk-key" type="button" data-gate-go><span class="tk-key-face"></span></button><button class="tk-gate-close" type="button" data-gate-close></button></div>';
        gate.querySelector("h2").textContent = t.title;
        gate.querySelector("p").textContent = t.body;
        gate.querySelector(".tk-gate-paid").textContent = t.paid;
        gate.querySelector("[data-gate-go] .tk-key-face").textContent = t.go;
        gate.querySelector("[data-gate-close]").textContent = t.close;
        gate.querySelector("[data-gate-go]").addEventListener("click", function () { gate.close(); jumpToForm(); });
        gate.querySelector("[data-gate-close]").addEventListener("click", function () { gate.close(); });
        gate.addEventListener("click", function (event) { if (event.target === gate) gate.close(); });
        document.body.appendChild(gate);
      }
      if (typeof gate.showModal === "function") gate.showModal(); else jumpToForm();
    };
    document.querySelectorAll("[data-itch-gate]").forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (root.classList.contains("tk-itch-open")) return; // unlocked: the link opens itch.io
        event.preventDefault();
        openGate();
      });
    });
    if (location.hash === "#itch-demo" && !root.classList.contains("tk-itch-open")) openGate();
  }

  // 10key YouTube devlogs: show ONLY the single unlisted promo Short matching this page's language (DE/other -> EN)
  // first, followed by regular non-trailer devlogs from assets/tenkey-devlogs.json. On non-Korean pages, prioritize
  // videos with localized YouTube thumbnails (vi_lc) and localized titles, falling back to English (never Korean).
  var devlogFeed = document.querySelector("[data-tenkey-devlog-feed]");
  var devlogMore = document.querySelector("[data-tenkey-devlog-more]");
  if (devlogFeed) {
    var INITIAL_DEVLOGS = 3;
    var PROMO_BY_LANG = {
      ko: { videoId: "zu7ADdtnHeA", title: "대놓고 광고영상임 ㅋㅋ [딸깍 서바이벌]", lang: "ko", isPromo: true },
      en: { videoId: "DLD_NYvc4oE", title: "Not Even Hiding It, This Is an Ad lmao [10key Survival]", lang: "en", isPromo: true },
      de: { videoId: "yGVYVsFmOf0", title: "Klick-Survival (10key Survival) – Offizieller Gameplay-Trailer (Deutsch)", lang: "de", isPromo: true },
      ja: { videoId: "f5Jjwq0-doo", title: "ガチで隠す気ゼロの広告動画w [ポチサバイバー]", lang: "ja", isPromo: true },
      zh: { videoId: "_0IX_JzNKt8", title: "不演了這就是廣告片笑死 [咔噠求生]", lang: "zh", isPromo: true },
      "zh-cn": { videoId: "WxXnBfOUdQk", title: "不装了这就是明牌硬广笑死 [咔哒求生]", lang: "zh-cn", isPromo: true },
      id: { videoId: "wtph06zrAvQ", title: "Semua Yang Cowok Demen Masuk Ke Keyboard wkwk [10key Survival]", lang: "id", isPromo: true },
      ar: { videoId: "MRciUOBXxkk", title: "كل شي يحبه الشباب جمعناه بكيبورد واحد [10key Survival]", lang: "ar", isPromo: true },
      pt: { videoId: "vvc9efW8F88", title: "Tudo que homem curte socado num teclado [Clique Survival]", lang: "pt", isPromo: true },
      th: { videoId: "NMeBkzpuQxY", title: "ยัดของที่ผู้ชายคลั่งลงคีย์บอร์ดเดียว 555 [10key Survival]", lang: "th", isPromo: true }
    };
    var ALL_PROMO_IDS = {
      zu7ADdtnHeA: 1, DLD_NYvc4oE: 1, yGVYVsFmOf0: 1, "f5Jjwq0-doo": 1, _0IX_JzNKt8: 1, WxXnBfOUdQk: 1, yGZkQyy7YIc: 1, wtph06zrAvQ: 1,
      MRciUOBXxkk: 1, vvc9efW8F88: 1, NMeBkzpuQxY: 1,
      VbHA6_nGiVI: 1, z_RwB9lTz9E: 1, tKDISPJ8Sas: 1, bxTgm99iEoo: 1, "7OCIJfpy8q0": 1
    };
    var detectDevlogLang = function () {
      var docLang = String(document.documentElement.getAttribute("lang") || "").toLowerCase();
      var navLang = String(navigator.language || "").toLowerCase();
      var qLang = "";
      var qVLang = "";
      try {
        var sp = new URLSearchParams(location.search);
        qLang = String(sp.get("lang") || "").toLowerCase().replace(/_/g, "-");
        qVLang = String(sp.get("vlang") || "").toLowerCase().replace(/_/g, "-");
      } catch (e) {}
      if (docLang.indexOf("ko") === 0) return "ko";
      if (docLang.indexOf("de") === 0) return "de";
      if (docLang.indexOf("ja") === 0) return "ja";
      if (docLang.indexOf("id") === 0) return "id";
      if (docLang.indexOf("ar") === 0) return "ar";
      if (docLang.indexOf("zh") === 0) {
        if (qLang === "zh-cn" || qLang === "zh-hans" || (!qLang && /^zh-(cn|sg|hans)/.test(navLang))) return "zh-cn";
        return "zh";
      }
      if (docLang.indexOf("en") === 0) {
        var explicit = qVLang || qLang;
        if (explicit === "pt" || explicit.indexOf("pt-") === 0) return "pt";
        if (explicit === "th" || explicit.indexOf("th-") === 0) return "th";
        var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navLang];
        for (var i = 0; i < list.length; i++) {
          var s = String(list[i] || "").toLowerCase().trim().replace(/_/g, "-");
          if (!s) continue;
          if (s === "pt" || s.indexOf("pt-") === 0) return "pt";
          if (s === "th" || s.indexOf("th-") === 0) return "th";
          if (/^(?:ko|en|ja|zh|id|in|de|ar)(?:-|$)/.test(s)) break;
        }
      }
      // German (de) and all unsupported languages fall back to English.
      return "en";
    };
    var devlogLang = detectDevlogLang();
    var langChain = devlogLang === "ko" ? ["ko"]
      : devlogLang === "zh-cn" ? ["zh-cn", "zh", "en"]
      : devlogLang === "en" ? ["en"]
      : [devlogLang, "en"];
    var featuredPromo = PROMO_BY_LANG[devlogLang] || PROMO_BY_LANG.en;
    var resolveTitle = function (video) {
      var map = video.titles || {};
      for (var i = 0; i < langChain.length; i++) {
        if (map[langChain[i]]) return map[langChain[i]];
      }
      return map.en || video.title;
    };
    var resolveThumb = function (video) {
      if (video.isPromo) return "https://i.ytimg.com/vi/" + video.videoId + "/maxresdefault.jpg";
      if (devlogLang !== "ko" && video.thumbs) {
        for (var i = 0; i < langChain.length; i++) {
          if (video.thumbs[langChain[i]]) return video.thumbs[langChain[i]];
        }
      }
      return "https://i.ytimg.com/vi/" + video.videoId + "/hqdefault.jpg";
    };
    var thumbPriority = function (video) {
      if (devlogLang === "ko") return 0;
      var thumbs = video.thumbs || {};
      for (var i = 0; i < langChain.length; i++) {
        if (thumbs[langChain[i]]) return i;
      }
      return 99;
    };
    var allDevlogs = [];
    var expanded = false;

    var makeDevlogCard = function (video) {
      var card = document.createElement("a");
      card.className = "tk-devlog-card";
      card.setAttribute("data-devlog-card", "");
      if (video.isPromo) {
        card.href = "https://www.youtube.com/shorts/" + video.videoId;
        card.setAttribute("data-tk-play-trailer", video.lang);
        card.setAttribute("data-trailer-id", video.videoId);
      } else {
        card.href = "https://www.youtube.com/watch?v=" + video.videoId;
      }
      card.target = "_blank";
      card.rel = "noopener";

      var thumb = document.createElement("span");
      thumb.className = "tk-devlog-thumb";
      var img = document.createElement("img");
      var thumbSrc = resolveThumb(video);
      var isHd = thumbSrc.indexOf("maxresdefault") !== -1;
      img.src = thumbSrc;
      img.width = isHd ? 1280 : 480;
      img.height = isHd ? 720 : 360;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        if (img.dataset.fb) return;
        img.dataset.fb = "1";
        img.src = "https://i.ytimg.com/vi/" + video.videoId + "/hqdefault.jpg";
      });
      var badge = document.createElement("span");
      badge.className = "tk-devlog-play";
      badge.setAttribute("aria-hidden", "true");
      thumb.appendChild(img);
      thumb.appendChild(badge);

      var body = document.createElement("span");
      body.className = "tk-devlog-body";
      var title = document.createElement("strong");
      title.textContent = video.isPromo ? video.title : resolveTitle(video);
      body.appendChild(title);

      card.appendChild(thumb);
      card.appendChild(body);
      return card;
    };

    var renderDevlogs = function () {
      if (!allDevlogs.length) return;
      var visible = expanded ? allDevlogs : allDevlogs.slice(0, INITIAL_DEVLOGS);
      devlogFeed.replaceChildren.apply(devlogFeed, visible.map(makeDevlogCard));
      if (devlogMore) {
        if (allDevlogs.length > INITIAL_DEVLOGS && !expanded) {
          devlogMore.hidden = false;
        } else {
          devlogMore.hidden = true;
        }
      }
    };

    if (devlogMore) {
      devlogMore.addEventListener("click", function () {
        expanded = true;
        renderDevlogs();
      });
    }

    fetch("/assets/tenkey-devlogs.json", { cache: "no-cache" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var regular = Array.isArray(data && data.videos)
          ? data.videos.filter(function (v) { return v && /^[A-Za-z0-9_-]{11}$/.test(v.videoId) && v.title && !ALL_PROMO_IDS[v.videoId]; })
          : [];
        if (devlogLang !== "ko") {
          regular = regular.map(function (v, idx) { return { v: v, idx: idx, p: thumbPriority(v) }; })
            .sort(function (a, b) { return (a.p - b.p) || (a.idx - b.idx); })
            .map(function (x) { return x.v; });
        }
        allDevlogs = [featuredPromo].concat(regular.slice(0, 5));
        renderDevlogs();
      })
      .catch(function () { /* keep static fallback cards */ });
  }

  // Initial-entry scroll invitation ribbon: smooth scroll to the next section on click, hide once window.scrollY > 80.
  var scrollRibbon = document.querySelector("[data-tk-scroll-cue]");
  if (scrollRibbon) {
    var syncScrollRibbon = function () {
      scrollRibbon.classList.toggle("is-hidden", window.scrollY > 80);
    };
    window.addEventListener("scroll", syncScrollRibbon, { passive: true });
    syncScrollRibbon();
    scrollRibbon.addEventListener("click", function () {
      var hero = document.querySelector(".tk-hero");
      var next = (hero && hero.nextElementSibling) || document.getElementById("devlog") || document.getElementById("how");
      if (next && typeof next.scrollIntoView === "function") {
        next.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    });
  }
})();
