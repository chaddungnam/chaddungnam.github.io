(function () {
  "use strict";

  if (typeof document === "undefined") return;

  var root = document.documentElement;
  var supportedLanguages = root.dataset.locales
    ? String(root.dataset.locales).split(",").map(function (item) { return item.trim().toLowerCase(); }).filter(Boolean)
    : ["ko", "en", "de", "ja"];
  root.dataset.theme = "light";

  function normalizeLanguage(value) {
    var raw = String(value || "").toLowerCase().trim().replace(/_/g, "-");
    if (!raw) return "";
    var candidate = "";
    if (/^zh-(cn|sg|hans)(?:-|$)/.test(raw)) {
      candidate = "zh-cn";
    } else if (/^zh-(tw|hk|mo|hant)(?:-|$)/.test(raw)) {
      candidate = "zh";
    } else if (raw === "zh") {
      candidate = supportedLanguages.indexOf("zh-cn") >= 0 ? "zh-cn" : "zh";
    } else if (/^(?:id|in)(?:-|$)/.test(raw)) {
      candidate = "id";
    } else {
      candidate = raw.split("-")[0];
    }
    return supportedLanguages.indexOf(candidate) >= 0 ? candidate : "";
  }

  function languageFile(language) {
    return language === "ko" ? "index.html" : "index_" + language.replace(/-/g, "_") + ".html";
  }

  var requestedLanguage = normalizeLanguage(
    new URLSearchParams(window.location.search).get("lang")
  );
  var locale = normalizeLanguage(root.dataset.locale) || "en";
  var controlLabels = {
    ko: {
      menuOpen: "메뉴 열기",
      menuClose: "메뉴 닫기",
    },
    en: {
      menuOpen: "Open menu",
      menuClose: "Close menu",
    },
    de: {
      menuOpen: "Menü öffnen",
      menuClose: "Menü schließen",
    },
    ja: {
      menuOpen: "メニューを開く",
      menuClose: "メニューを閉じる",
    },
    "zh-cn": {
      menuOpen: "打开菜单",
      menuClose: "关闭菜单",
    },
    id: {
      menuOpen: "Buka menu",
      menuClose: "Tutup menu",
    },
    ar: {
      menuOpen: "فتح القائمة",
      menuClose: "إغلاق القائمة",
    },
  };
  var controlCopy = controlLabels[locale] || controlLabels.en;

  if (requestedLanguage) {
    try {
      window.localStorage.setItem("house_duck_site_language", requestedLanguage);
    } catch (_error) {
      // The page remains usable when storage is blocked.
    }
  }

  var savedLanguage = "";
  try {
    savedLanguage = normalizeLanguage(
      window.localStorage.getItem("house_duck_site_language")
    );
  } catch (_error) {
    savedLanguage = "";
  }

  var browserLanguages = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || "en"];
  var browserLanguage = "";
  for (var languageIndex = 0; languageIndex < browserLanguages.length; languageIndex += 1) {
    browserLanguage = normalizeLanguage(browserLanguages[languageIndex]);
    if (browserLanguage) break;
  }

  // Auto language redirect only runs on language-neutral entry paths (`/` or `index.html`).
  // Explicit language files (`index_en.html`, `index_de.html`, `index_ja.html`, `index_ko.html`) keep their URL unless ?lang= is passed.
  // Search crawlers (Googlebot renders JS with an English browser language) also stay on the URL they asked for.
  var pathname = (window.location && window.location.pathname) || "";
  var isNeutralEntryPath = !pathname || /(?:^|\/)(?:index\.html)?$/.test(pathname);
  var isCrawler = /bot|crawl|spider|slurp|inspectiontool|lighthouse|yeti|facebookexternalhit/i.test(navigator.userAgent || "");
  var autoLanguage = !isCrawler && isNeutralEntryPath ? (savedLanguage || browserLanguage || "en") : locale;
  var targetLanguage = requestedLanguage || autoLanguage;
  if (targetLanguage !== locale) {
    window.location.replace(languageFile(targetLanguage));
  }

  document.addEventListener("DOMContentLoaded", function () {
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = "#f8f9fa";

    document.querySelectorAll("[data-current-year]").forEach(function (node) {
      node.textContent = String(new Date().getFullYear());
    });

    var nav = document.querySelector("[data-site-nav]");
    var menuButton = document.querySelector("[data-menu-button]");

    function setMenuState(isOpen) {
      if (!nav || !menuButton) return;
      if (isOpen) nav.classList.add("is-open");
      else nav.classList.remove("is-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute("aria-label", isOpen ? controlCopy.menuClose : controlCopy.menuOpen);
    }

    function closeMenu() {
      setMenuState(false);
    }

    if (nav && menuButton) {
      setMenuState(false);
      menuButton.addEventListener("click", function () {
        setMenuState(menuButton.getAttribute("aria-expanded") !== "true");
      });

      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMenu);
      });

      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
          closeMenu();
          menuButton.focus();
        }
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth > 720) closeMenu();
      });
    }

    document.querySelectorAll("[data-lang-link]").forEach(function (link) {
      link.addEventListener("click", function () {
        try {
          window.localStorage.setItem("house_duck_site_language", link.dataset.langLink || "en");
        } catch (_error) {
          // The link itself still changes language.
        }
      });
    });

    var reducedMotion = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.querySelectorAll("[data-typewriter]").forEach(function (heading) {
      var lines = Array.from(heading.querySelectorAll("[data-type-line]"));
      if (!lines.length || reducedMotion) {
        heading.dataset.typed = "true";
        return;
      }
      var source = lines.map(function (line) { return line.textContent; });
      lines.forEach(function (line) { line.textContent = ""; });
      var lineIndex = 0;
      var characterIndex = 0;

      function typeNextCharacter() {
        if (lineIndex >= lines.length) {
          heading.dataset.typed = "true";
          return;
        }
        if (characterIndex >= source[lineIndex].length) {
          lineIndex += 1;
          characterIndex = 0;
          window.setTimeout(typeNextCharacter, 150);
          return;
        }
        var character = source[lineIndex].charAt(characterIndex);
        lines[lineIndex].textContent += character;
        characterIndex += 1;
        window.setTimeout(typeNextCharacter, /[,.!?。]/.test(character) ? 150 : 38);
      }
      typeNextCharacter();
    });

    function animateIn(node) {
      if (reducedMotion || typeof node.animate !== "function") return;
      node.animate([
        { opacity: .35, filter: "blur(5px)", transform: "translateY(14px)" },
        { opacity: 1, filter: "blur(0)", transform: "translateY(0)" },
      ], { duration: 460, delay: Number(node.dataset.revealDelay || 0), easing: "cubic-bezier(.2,.75,.2,1)", fill: "backwards" });
    }

    var historyRevealNodes = Array.from(document.querySelectorAll(".history-heading, .history-event"));
    historyRevealNodes.forEach(function (node, index) { node.dataset.revealDelay = String(index * 90); });
    var revealNodes = Array.from(document.querySelectorAll(".reveal, .history-heading, .history-event"));
    if ("IntersectionObserver" in window) {
      var revealObserver = new window.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateIn(entry.target);
          revealObserver.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -8%", threshold: .08 });
      revealNodes.forEach(function (node) { revealObserver.observe(node); });
    } else {
      revealNodes.forEach(animateIn);
    }

    var previews = Array.from(document.querySelectorAll("[data-game-preview]"));
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reducedMotion || saveData) {
      previews.forEach(function (video) {
        video.autoplay = false;
        if (typeof video.pause === "function") video.pause();
      });
    } else if ("IntersectionObserver" in window) {
      var previewObserver = new window.IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var video = entry.target;
          if (!entry.isIntersecting) {
            video.pause();
            return;
          }
          if (video.dataset.userPaused === "true") return;
          var playback = video.play();
          if (playback && typeof playback.catch === "function") playback.catch(function () {});
        });
      }, { threshold: .2 });
      previews.forEach(function (video) { previewObserver.observe(video); });
    }

    document.querySelectorAll("[data-video-toggle]").forEach(function (button) {
      var device = button.closest(".hero-device");
      var video = device && device.querySelector("video");
      if (!video) return;

      function syncVideoButton() {
        button.dataset.paused = String(video.paused);
        button.setAttribute("aria-label", video.paused ? button.dataset.playLabel : button.dataset.pauseLabel);
      }

      button.addEventListener("click", function () {
        if (video.paused) {
          video.dataset.userPaused = "false";
          var playback = video.play();
          if (playback && typeof playback.catch === "function") playback.catch(syncVideoButton);
        } else {
          video.dataset.userPaused = "true";
          video.pause();
        }
        syncVideoButton();
      });
      video.addEventListener("play", syncVideoButton);
      video.addEventListener("pause", syncVideoButton);
      syncVideoButton();
    });
  });
}());
