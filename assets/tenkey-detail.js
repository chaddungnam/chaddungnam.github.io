/* 10key Survival Detail Page Runtime (v3, 2026-12-25):
   - Identical 6s CRT Boot Opening Choreography + Early-Action 5.5x Fast-Forward
   - Half-Beat Silky Inertia Wheel Scroll + Overscroll Rubber-Band Edge Glow
   - Transparent-over-Hero Header + Dropdown Language Picker + Mobile Menu
   - 0.8s Sequential Scroll-Arrival Hover-Wave across Button Rows
   - Inline Click-to-Play Multi-Language Teaser Shorts Player (Right Column) */
(function () {
  "use strict";

  var TRAILERS = [
    { key: "ko", label: "한국어", title: "한국어 예고편", id: "zu7ADdtnHeA" },
    { key: "en", label: "EN", title: "English Trailer", id: "DLD_NYvc4oE" },
    { key: "de", label: "DE", title: "Deutscher Trailer", id: "yGVYVsFmOf0" },
    { key: "ja", label: "日本語", title: "日本語トレーラー", id: "f5Jjwq0-doo" },
    { key: "zh", label: "繁體", title: "繁體中文預告", id: "_0IX_JzNKt8" },
    { key: "zh-cn", label: "简体", title: "简体中文预告", id: "WxXnBfOUdQk" },
    { key: "id", label: "ID", title: "Trailer Bahasa Indonesia", id: "wtph06zrAvQ" },
    { key: "ar", label: "العربية", title: "الإعلان العربي", id: "MRciUOBXxkk" },
    { key: "pt", label: "PT", title: "Trailer PT-BR", id: "vvc9efW8F88" },
    { key: "th", label: "ไทย", title: "ตัวอย่างไทย", id: "NMeBkzpuQxY" }
  ];
  var BY_KEY = {};
  TRAILERS.forEach(function (t) { BY_KEY[t.key] = t; });

  var INTRO_NAMES = {
    tkmHeroCrtPower: 1,
    tkmHeroCrtFxIn: 1,
    tkmHeroRobotIn: 1,
    tkmHeroWordIn: 1,
    tkmHeroTitleIn: 1,
    tkmHeroAsmrIn: 1,
    tkmBubbleSnappyIn: 1,
    tkmHeaderDrop: 1
  };

  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  var reduced = false;
  try { reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  var introLocked = false;
  function syncScrollLock() {
    document.documentElement.classList.toggle("tkm-scroll-locked", introLocked);
  }

  /* 1. 6s CRT Boot Opening + Early-Action Fast-Forward */
  function setupOpeningIntro() {
    var hero = document.querySelector(".tkm-intro-hero");
    if (!hero || reduced || (location.hash && location.hash !== "#studio") || window.scrollY > 40) {
      document.body.dataset.hdIntro = "done";
      introLocked = false;
      syncScrollLock();
      return;
    }
    var TOTAL_MS = 4500;
    var FAST_RATE = 5.5;
    var startAt = performance.now();
    var accelerated = false;
    var done = false;
    var unlockTimer = 0;

    document.body.dataset.hdIntro = "playing";
    introLocked = true;
    syncScrollLock();

    var removeListeners = function () {
      window.removeEventListener("wheel", accelerate, { capture: true });
      window.removeEventListener("touchstart", accelerate, { capture: true });
      window.removeEventListener("pointerdown", accelerate, { capture: true });
      window.removeEventListener("keydown", accelerate, { capture: true });
    };

    var finish = function () {
      if (done) return;
      done = true;
      clearTimeout(unlockTimer);
      introLocked = false;
      document.body.dataset.hdIntro = "done";
      syncScrollLock();
      removeListeners();
    };

    function accelerate(ev) {
      if (done) return;
      if (ev && ev.type === "keydown" && /^(Shift|Control|Alt|Meta)$/.test(ev.key)) return;
      if (ev && ev.type === "wheel" && ev.cancelable) ev.preventDefault();
      if (accelerated) return;
      accelerated = true;
      var elapsed = performance.now() - startAt;
      var remaining = Math.max(120, TOTAL_MS - elapsed);
      try {
        if (typeof document.getAnimations === "function") {
          document.getAnimations().forEach(function (anim) {
            if (INTRO_NAMES[anim.animationName]) anim.playbackRate = FAST_RATE;
          });
        }
      } catch (e) {}
      clearTimeout(unlockTimer);
      unlockTimer = setTimeout(finish, Math.max(140, Math.round(remaining / FAST_RATE) + 60));
    }

    window.addEventListener("wheel", accelerate, { passive: false, capture: true });
    window.addEventListener("touchstart", accelerate, { passive: true, capture: true });
    window.addEventListener("pointerdown", accelerate, { passive: true, capture: true });
    window.addEventListener("keydown", accelerate, { passive: true, capture: true });

    unlockTimer = setTimeout(finish, TOTAL_MS);
  }

  /* 2. Header Theme Over Hero + Dropdown Language Picker + Mobile Menu */
  function setupHeaderAndLanguage() {
    var hero = document.querySelector(".tkm-intro-hero");
    var cue = document.querySelector("[data-speech-cue]");
    var updateScrollState = function () {
      var overHero = hero ? window.scrollY < Math.max(120, hero.offsetHeight - 96) : false;
      if (overHero) document.body.setAttribute("data-hd-over-hero", "");
      else document.body.removeAttribute("data-hd-over-hero");
      if (cue) cue.classList.toggle("is-hidden", window.scrollY > 90);
    };
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });
    updateScrollState();

    var picker = document.querySelector(".language-picker");
    if (picker) {
      document.addEventListener("click", function (ev) {
        if (picker.open && !picker.contains(ev.target)) picker.open = false;
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && picker.open) picker.open = false;
      });
    }

    var menuBtn = document.querySelector("[data-menu-button]");
    var nav = document.querySelector("[data-site-nav]");
    if (menuBtn && nav) {
      var setMenu = function (on) {
        menuBtn.setAttribute("aria-expanded", on ? "true" : "false");
        nav.classList.toggle("is-open", !!on);
      };
      menuBtn.addEventListener("click", function () {
        setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
      });
      document.addEventListener("click", function (ev) {
        if (nav.classList.contains("is-open") && !nav.contains(ev.target) && !menuBtn.contains(ev.target)) setMenu(false);
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && nav.classList.contains("is-open")) setMenu(false);
      });
    }
  }

  /* 3. Half-Beat Silky Wheel Inertia + Overscroll Edge Bounce Glow */
  function setupSmoothScroll() {
    if (reduced) return;
    if (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) return;
    var currentY = window.scrollY;
    var targetY = currentY;
    var rafId = 0;
    var lastT = 0;
    var wheelActive = false;

    var maxY = function () { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); };
    var edgeTop = document.querySelector(".hd-edge-top");
    var edgeBot = document.querySelector(".hd-edge-bot");
    var edgeTopT = 0;
    var edgeBotT = 0;

    var pulseEdge = function (el, isTop) {
      if (!el) return;
      el.classList.add("is-hit");
      if (isTop) {
        clearTimeout(edgeTopT);
        edgeTopT = setTimeout(function () { el.classList.remove("is-hit"); }, 360);
      } else {
        clearTimeout(edgeBotT);
        edgeBotT = setTimeout(function () { el.classList.remove("is-hit"); }, 360);
      }
    };

    var tick = function (now) {
      if (introLocked) {
        rafId = 0; lastT = 0; wheelActive = false;
        return;
      }
      var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
      lastT = now;
      var diff = targetY - currentY;
      if (Math.abs(diff) < 0.45) {
        currentY = targetY;
        window.scrollTo({ top: Math.round(currentY), left: 0, behavior: "instant" });
        rafId = 0; lastT = 0; wheelActive = false;
        return;
      }
      var factor = 1 - Math.exp(-dt * 7.2);
      currentY += diff * factor;
      window.scrollTo({ top: currentY, left: 0, behavior: "instant" });
      rafId = requestAnimationFrame(tick);
    };

    var start = function () {
      if (!rafId) { lastT = 0; rafId = requestAnimationFrame(tick); }
    };

    window.addEventListener("wheel", function (ev) {
      if (ev.ctrlKey || ev.defaultPrevented) return;
      if (introLocked) { if (ev.cancelable) ev.preventDefault(); return; }
      if (ev.target && ev.target.closest && ev.target.closest("[role='dialog'], .tk-tm-backdrop")) return;
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      ev.preventDefault();
      if (!wheelActive) {
        currentY = window.scrollY;
        targetY = currentY;
        wheelActive = true;
      }
      var limit = maxY();
      if (ev.deltaY < 0 && currentY <= 1 && targetY <= 1) pulseEdge(edgeTop, true);
      else if (ev.deltaY > 0 && currentY >= limit - 1 && targetY >= limit - 1) pulseEdge(edgeBot, false);
      var modeMult = ev.deltaMode === 1 ? 32 : ev.deltaMode === 2 ? window.innerHeight : 1;
      targetY = clamp(targetY + ev.deltaY * modeMult, 0, limit);
      start();
    }, { passive: false });

    window.addEventListener("scroll", function () {
      if (!rafId) { currentY = window.scrollY; targetY = currentY; }
    }, { passive: true });

    document.addEventListener("click", function (ev) {
      if (introLocked) return;
      var link = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
      if (!link || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      var id = link.getAttribute("href").slice(1);
      if (!id) return;
      var el = document.getElementById(id);
      if (!el) return;
      ev.preventDefault();
      currentY = window.scrollY;
      wheelActive = true;
      targetY = clamp(Math.round(el.getBoundingClientRect().top + window.scrollY - (id === "studio" ? 0 : 72)), 0, maxY());
      start();
      history.replaceState(null, "", "#" + id);
    });
  }

  /* 4. 0.8s Sequential Scroll-Arrival Hover-Wave across Button Groups */
  function setupButtonHoverWaves() {
    if (reduced || typeof IntersectionObserver === "undefined") return;
    var groups = Array.prototype.slice.call(document.querySelectorAll("[data-hover-wave]"));
    if (!groups.length) return;
    var playGroup = function (group) {
      if (group.dataset.wavePlayed === "1") return;
      if (introLocked) {
        setTimeout(function () { playGroup(group); }, 260);
        return;
      }
      var items = Array.prototype.slice.call(group.querySelectorAll("a, button")).filter(function (el) {
        if (el.hidden || el.closest("[hidden]")) return false;
        var r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (!items.length) return;
      group.dataset.wavePlayed = "1";
      var step = Math.min(185, Math.max(115, Math.round(580 / Math.max(1, items.length))));
      items.forEach(function (el, idx) {
        setTimeout(function () {
          el.classList.add("is-wave");
          setTimeout(function () { el.classList.remove("is-wave"); }, 420);
        }, 120 + idx * step);
      });
    };
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        playGroup(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.30, rootMargin: "0px 0px -8% 0px" });
    groups.forEach(function (g) { obs.observe(g); });
  }

  function detectVideoOnlyBrowserLang() {
    try {
      var sp = new URLSearchParams(location.search);
      var q = String(sp.get("vlang") || sp.get("lang") || "").toLowerCase().trim().replace(/_/g, "-");
      if (q === "pt" || q.indexOf("pt-") === 0) return "pt";
      if (q === "th" || q.indexOf("th-") === 0) return "th";
    } catch (e) {}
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

  /* 5. Inline Click-to-Play Multi-Language Teaser Shorts Player */
  function setupInlineTeaser() {
    var root = document.querySelector("[data-tkm-teaser]");
    if (!root) return;
    var stage = root.querySelector("[data-tkm-teaser-stage]");
    var labelEl = root.querySelector("[data-tkm-teaser-label]");
    var langBtns = Array.prototype.slice.call(root.querySelectorAll("[data-teaser-lang]"));
    var activeKey = root.getAttribute("data-tkm-teaser") || "en";
    if (!BY_KEY[activeKey]) activeKey = "en";
    var docLang = String(document.documentElement.getAttribute("lang") || "").toLowerCase();
    var browserVideoLang = (activeKey === "en" && docLang.indexOf("en") === 0) ? detectVideoOnlyBrowserLang() : "";
    if (browserVideoLang && BY_KEY[browserVideoLang]) {
      activeKey = browserVideoLang;
      var autoT = BY_KEY[activeKey];
      var initPoster = stage && stage.querySelector("img.tkm-teaser-poster");
      if (initPoster) {
        initPoster.src = "https://i.ytimg.com/vi/" + autoT.id + "/maxresdefault.jpg";
        initPoster.alt = autoT.title;
      }
      var initPlay = stage && stage.querySelector("[data-tkm-teaser-play]");
      if (initPlay) initPlay.setAttribute("aria-label", autoT.title);
      Array.prototype.forEach.call(document.querySelectorAll('a[href="https://houseduck.itch.io/10key-survival"]'), function (a) {
        a.href = "https://houseduck.itch.io/10key-survival#custom-vl-en-" + activeKey;
      });
    }

    function markActive(key) {
      activeKey = BY_KEY[key] ? key : "en";
      var t = BY_KEY[activeKey];
      langBtns.forEach(function (b) {
        var on = b.getAttribute("data-teaser-lang") === t.key;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (labelEl) labelEl.textContent = t.title;
    }

    function playKey(key) {
      markActive(key);
      var t = BY_KEY[activeKey];
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(t.id) + "?autoplay=1&rel=0&playsinline=1";
      iframe.title = "10key Survival — " + t.title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      stage.classList.add("is-playing");
      stage.replaceChildren(iframe);
    }

    var posterImg = stage && stage.querySelector("img.tkm-teaser-poster");
    if (posterImg) {
      posterImg.addEventListener("load", function () {
        if (posterImg.naturalWidth <= 120 && posterImg.src.indexOf("maxresdefault") !== -1) {
          posterImg.src = posterImg.src.replace("maxresdefault.jpg", "hqdefault.jpg");
        }
      });
      posterImg.addEventListener("error", function () {
        if (posterImg.src.indexOf("maxresdefault") !== -1) {
          posterImg.src = posterImg.src.replace("maxresdefault.jpg", "hqdefault.jpg");
        }
      });
    }

    var playBtn = stage && stage.querySelector("[data-tkm-teaser-play]");
    if (playBtn) {
      playBtn.addEventListener("click", function () { playKey(activeKey); });
    }
    langBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        playKey(btn.getAttribute("data-teaser-lang"));
      });
    });
    markActive(activeKey);
  }

  /* 6. Viewport & Active-Tab Video Lifecycle (prevents idle/background video decoder RAM) */
  function setupVideos() {
    var vids = Array.prototype.slice.call(document.querySelectorAll(".tkm-clash-video, .tkm-crt-video, [data-tk-video]"));
    if (!vids.length) return;
    if (reduced) {
      vids.forEach(function (v) { v.autoplay = false; v.pause(); });
      return;
    }
    var visibleSet = new Set();
    function sync(v) {
      if (!document.hidden && visibleSet.has(v)) {
        v.autoplay = true;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.pause();
      }
    }
    if (typeof IntersectionObserver !== "undefined") {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) visibleSet.add(e.target);
          else visibleSet.delete(e.target);
          sync(e.target);
        });
      }, { threshold: 0.15 });
      vids.forEach(function (v) { obs.observe(v); });
    }
    document.addEventListener("visibilitychange", function () {
      vids.forEach(sync);
    });
  }

  function init() {
    setupOpeningIntro();
    setupHeaderAndLanguage();
    setupSmoothScroll();
    setupButtonHoverWaves();
    setupInlineTeaser();
    setupVideos();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
