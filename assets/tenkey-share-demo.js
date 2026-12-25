// /10key/share/ — interactive share card for 10key Survival (free demo + optional run result params).
// Handles missing/malformed/XSS-like query params safely (strict textContent + whitelists), localized preview art
// with graceful fallback, staged entrance, pointer-tilt + diagonal holo-sheen (prefers-reduced-motion safe),
// clipboard copy, native phone share sheet, X, and Threads.
(function () {
  "use strict";

  var DEMO_URL = "https://houseduck.itch.io/10key-survival";
  var LANGS = { ko: 1, en: 1, de: 1, ja: 1, zh: 1 };
  var PREVIEW_IMG = {
    ko: "/assets/media/share/tenkey-share-ko.png?v=20261225",
    en: "/assets/media/share/tenkey-share-en.png?v=20261225",
    de: "/assets/media/share/tenkey-share-de.png?v=20261225",
    ja: "/assets/media/share/tenkey-share-ja.png?v=20261225",
    zh: "/assets/media/share/tenkey-share-zh.png?v=20261225"
  };

  var STR = {
    ko: {
      skip: "본문으로 바로가기",
      gamePage: "게임 페이지",
      pressKit: "프레스킷",
      kicker: "10KEY SURVIVAL · 무료 데모",
      kickerRun: "10KEY SURVIVAL · 플레이 기록",
      badge: "LV 1–8 · 실제 타건음 ASMR",
      title: "딸깍 서바이벌 공유하기",
      titleRun: "딸깍 서바이벌 기록 공유",
      intro: "무료 체험판 링크를 복사해서 친구에게 보내 주세요.",
      introRun: "아래 링크를 공유해 친구도 바로 3D 키보드 채굴에 도전하게 해 보세요.",
      addr: "링크",
      copy: "링크 복사",
      copied: "복사했어요",
      fail: "복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요.",
      phone: "휴대폰 공유창",
      x: "X에 올리기",
      threads: "Threads에 올리기",
      back: "itch.io 무료 데모 플레이 ↗",
      official: "공식 게임 페이지 →",
      scoreLabel: "점수",
      levelLabel: "레벨",
      keysLabel: "파괴한 키",
      imgAlt: "딸깍 서바이벌 공유 그림: 3D 키보드 위의 텐키와 마우스",
      modes: { classic: "클래식", overclock: "오버클럭", hard: "하드모드", demo: "웹 데모" },
      forms: { tenkey: "텐키", drift: "드리프트", robot: "로봇" },
      text: "딸깍 서바이벌: 살아 있는 텐키가 되어 끝없는 키보드를 파고 내려가는 게임이에요. 브라우저에서 무료 체험판을 해 보세요!"
    },
    en: {
      skip: "Skip to content",
      gamePage: "Game Page",
      pressKit: "Press Kit",
      kicker: "10KEY SURVIVAL · FREE DEMO",
      kickerRun: "10KEY SURVIVAL · RUN CARD",
      badge: "LV 1–8 · REAL KEYBOARD ASMR",
      title: "Share 10key Survival",
      titleRun: "Share This Run",
      intro: "Copy the link to the free demo and send it to a friend.",
      introRun: "Send the link so a friend can jump into the 3D keyboard demo right in their browser.",
      addr: "Link",
      copy: "Copy link",
      copied: "Copied!",
      fail: "Could not copy. Press and hold the address above to copy it.",
      phone: "Phone share sheet",
      x: "Post on X",
      threads: "Post on Threads",
      back: "Play the free demo ↗",
      official: "Official 10key page →",
      scoreLabel: "Score",
      levelLabel: "Level",
      keysLabel: "Keys Broken",
      imgAlt: "10key Survival share artwork: the living numpad and computer mouse on a 3D keyboard",
      modes: { classic: "Classic", overclock: "Overclock", hard: "Hard Mode", demo: "Web Demo" },
      forms: { tenkey: "Tenkey", drift: "Drift", robot: "Robot" },
      text: "10key Survival: dig down an endless keyboard as a living numpad. Play the free demo in your browser!"
    },
    de: {
      skip: "Zum Inhalt springen",
      gamePage: "Spielseite",
      pressKit: "Pressekit",
      kicker: "10KEY SURVIVAL · GRATIS-DEMO",
      kickerRun: "10KEY SURVIVAL · RUN-KARTE",
      badge: "LV 1–8 · ECHTES TASTATUR-ASMR",
      title: "10key Survival teilen",
      titleRun: "Diesen Run teilen",
      intro: "Kopier den Link zur kostenlosen Demo und schick ihn einem Freund.",
      introRun: "Teile den Link, damit ein Freund die 3D-Tastatur-Demo direkt im Browser ausprobieren kann.",
      addr: "Link",
      copy: "Link kopieren",
      copied: "Kopiert!",
      fail: "Kopieren hat nicht geklappt. Die Adresse oben lange drücken und kopieren.",
      phone: "Teilen-Menü",
      x: "Auf X posten",
      threads: "Auf Threads posten",
      back: "Gratis-Demo spielen ↗",
      official: "Offizielle Spielseite →",
      scoreLabel: "Punkte",
      levelLabel: "Level",
      keysLabel: "Tasten",
      imgAlt: "10key-Survival-Teilen-Bild: der Ziffernblock und die Maus auf einer 3D-Tastatur",
      modes: { classic: "Klassisch", overclock: "Overclock", hard: "Hard Mode", demo: "Web-Demo" },
      forms: { tenkey: "Tenkey", drift: "Drift", robot: "Roboter" },
      text: "10key Survival: Du gräbst dich als lebendiger Ziffernblock durch eine endlose Tastatur. Probier die kostenlose Demo im Browser!"
    },
    ja: {
      skip: "本文へ移動",
      gamePage: "ゲームページ",
      pressKit: "プレスキット",
      kicker: "10KEY SURVIVAL · 無料デモ",
      kickerRun: "10KEY SURVIVAL · プレイ記録",
      badge: "LV 1–8 · 実録キーボードASMR",
      title: "10key Survivalをシェア",
      titleRun: "プレイ記録をシェア",
      intro: "無料体験版のリンクをコピーして、友だちに送ろう。",
      introRun: "リンクをシェアして、友だちにも3Dキーボード掘りを楽しんでもらおう。",
      addr: "リンク",
      copy: "リンクをコピー",
      copied: "コピーしました",
      fail: "コピーできませんでした。上のアドレスを長押ししてコピーしてください。",
      phone: "スマホの共有メニュー",
      x: "Xに投稿",
      threads: "Threadsに投稿",
      back: "itch.io無料デモを遊ぶ ↗",
      official: "公式ゲームページ →",
      scoreLabel: "スコア",
      levelLabel: "レベル",
      keysLabel: "壊したキー",
      imgAlt: "10key Survivalのシェア画像：3Dキーボードの上のテンキとマウス",
      modes: { classic: "クラシック", overclock: "オーバークロック", hard: "ハードモード", demo: "Webデモ" },
      forms: { tenkey: "テンキ", drift: "ドリフト", robot: "ロボット" },
      text: "10key Survival：生きたテンキになって、終わりのないキーボードを掘り進むゲーム。ブラウザで無料デモを遊ぼう！"
    },
    zh: {
      skip: "跳到主要內容",
      gamePage: "遊戲頁面",
      pressKit: "媒體資料",
      kicker: "10KEY SURVIVAL · 免費試玩",
      kickerRun: "10KEY SURVIVAL · 遊玩紀錄",
      badge: "LV 1–8 · 實錄機械鍵盤 ASMR",
      title: "分享《咔噠求生》",
      titleRun: "分享這次紀錄",
      intro: "複製免費試玩版的連結，傳給朋友吧。",
      introRun: "把連結傳給朋友，一起在瀏覽器裡挖穿 3D 鍵盤吧。",
      addr: "連結",
      copy: "複製連結",
      copied: "已複製！",
      fail: "複製失敗。請長按上方網址手動複製。",
      phone: "手機分享選單",
      x: "發佈到 X",
      threads: "發佈到 Threads",
      back: "前往 itch.io 免費試玩 ↗",
      official: "官方遊戲頁面 →",
      scoreLabel: "分數",
      levelLabel: "等級",
      keysLabel: "破壞鍵數",
      imgAlt: "《咔噠求生》分享圖片：3D 鍵盤上的數字鍵與滑鼠",
      modes: { classic: "經典", overclock: "超頻", hard: "困難模式", demo: "網頁試玩" },
      forms: { tenkey: "數字鍵盤", drift: "甩尾", robot: "機器人" },
      text: "《咔噠求生》（10key Survival）：化身活生生的數字鍵盤，挖穿無盡的鍵盤。在瀏覽器免費試玩！"
    }
  };

  function cleanNick(raw) {
    if (!raw) return "";
    // Strip control chars and zero-width chars, collapse whitespace, cap to 24 visible codepoints.
    var s = String(raw).replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    var chars = Array.from(s);
    return chars.length > 24 ? chars.slice(0, 23).join("") + "…" : s;
  }

  function parseBoundedInt(raw, min, max) {
    if (raw === null || raw === undefined || raw === "") return null;
    if (!/^\d{1,12}$/.test(String(raw).trim())) return null;
    var n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max) return null;
    return Math.floor(n);
  }

  function formatNumber(n, lang) {
    try {
      var loc = lang === "zh" ? "zh-Hant" : lang;
      return new Intl.NumberFormat(loc).format(n);
    } catch (_err) {
      return String(n);
    }
  }

  function setupTilt(wrap, reducedMotion) {
    if (!wrap || reducedMotion) return;
    var card = wrap.querySelector(".tk-share-card");
    if (!card) return;
    var coarse = false;
    try { coarse = window.matchMedia("(pointer: coarse)").matches; } catch (_e) { coarse = false; }
    if (coarse) return;

    var rafId = 0;
    var targetRx = 0;
    var targetRy = 0;
    var targetGx = 50;
    var targetGy = 25;

    function paint() {
      rafId = 0;
      card.style.setProperty("--rx", targetRx.toFixed(2) + "deg");
      card.style.setProperty("--ry", targetRy.toFixed(2) + "deg");
      card.style.setProperty("--gx", targetGx.toFixed(1) + "%");
      card.style.setProperty("--gy", targetGy.toFixed(1) + "%");
    }

    wrap.addEventListener("pointermove", function (event) {
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      var py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      targetRy = (px - 0.5) * 7.5;
      targetRx = (0.5 - py) * 6.5;
      targetGx = px * 100;
      targetGy = py * 100;
      card.classList.add("is-tilting");
      if (!rafId) rafId = window.requestAnimationFrame(paint);
    }, { passive: true });

    wrap.addEventListener("pointerleave", function () {
      targetRx = 0;
      targetRy = 0;
      targetGx = 50;
      targetGy = 25;
      card.classList.remove("is-tilting");
      if (!rafId) rafId = window.requestAnimationFrame(paint);
    });
  }

  function start() {
    var htmlLang = String(document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    var lang = LANGS[htmlLang] ? htmlLang : "en";
    var T = STR[lang] || STR.en;

    var reducedMotion = false;
    try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_e) { reducedMotion = false; }

    var params = new URLSearchParams(window.location.search);
    var nick = cleanNick(params.get("nick") || params.get("name"));
    var score = parseBoundedInt(params.get("score"), 0, 999999999);
    var level = parseBoundedInt(params.get("lv") || params.get("level"), 1, 999);
    var keys = parseBoundedInt(params.get("keys") || params.get("depth"), 1, 9999999);

    var rawMode = String(params.get("mode") || "").trim().toLowerCase();
    var modeLabel = Object.prototype.hasOwnProperty.call(T.modes, rawMode) ? T.modes[rawMode] : "";

    var rawForm = String(params.get("form") || "").trim().toLowerCase();
    var formLabel = Object.prototype.hasOwnProperty.call(T.forms, rawForm) ? T.forms[rawForm] : "";

    var hasRun = Boolean(nick || score !== null || level !== null || keys !== null || modeLabel || formLabel);

    // Apply base localized strings
    document.querySelectorAll("[data-share-t]").forEach(function (node) {
      var key = node.getAttribute("data-share-t");
      if (key === "title" && hasRun) { node.textContent = T.titleRun; return; }
      if (key === "intro" && hasRun) { node.textContent = T.introRun; return; }
      if (T[key]) node.textContent = T[key];
    });

    var kicker = document.querySelector("[data-share-kicker]");
    if (kicker) kicker.textContent = hasRun ? T.kickerRun : T.kicker;

    var badge = document.querySelector("[data-share-badge]");
    if (badge) badge.textContent = modeLabel ? (modeLabel + (formLabel ? " · " + formLabel : "")) : T.badge;

    document.title = (hasRun ? T.titleRun : T.title) + " | House Duck";

    // Localized preview image with rock-solid error fallback (zero broken image icon)
    var previewImg = document.querySelector("[data-share-preview]");
    var previewFigure = document.querySelector("[data-share-visual]");
    if (previewImg) {
      previewImg.alt = T.imgAlt;
      previewImg.addEventListener("error", function onPreviewErr() {
        if (!previewImg.dataset.fallbackTried && previewImg.getAttribute("src") !== PREVIEW_IMG.en) {
          previewImg.dataset.fallbackTried = "1";
          previewImg.src = PREVIEW_IMG.en;
        } else {
          previewImg.removeEventListener("error", onPreviewErr);
          if (previewFigure) previewFigure.classList.add("is-fallback");
        }
      });
      previewImg.src = PREVIEW_IMG[lang] || PREVIEW_IMG.en;
    }

    // Optional run summary card (strict textContent only)
    var runBox = document.querySelector("[data-share-run]");
    if (runBox && hasRun) {
      var nickEl = runBox.querySelector("[data-share-nick]");
      var modeEl = runBox.querySelector("[data-share-mode]");
      var formEl = runBox.querySelector("[data-share-form]");
      var statsEl = runBox.querySelector("[data-share-stats]");

      if (nickEl) {
        nickEl.textContent = nick || "10KEY";
        nickEl.hidden = false;
      }
      if (modeEl && modeLabel) {
        modeEl.textContent = modeLabel;
        modeEl.hidden = false;
      }
      if (formEl && formLabel) {
        formEl.textContent = formLabel;
        formEl.hidden = false;
      }

      var anyStat = false;
      if (score !== null) {
        var scoreWrap = runBox.querySelector("[data-stat-score]");
        var scoreVal = runBox.querySelector("[data-share-score]");
        if (scoreWrap && scoreVal) { scoreVal.textContent = formatNumber(score, lang); scoreWrap.hidden = false; anyStat = true; }
      }
      if (level !== null) {
        var lvWrap = runBox.querySelector("[data-stat-level]");
        var lvVal = runBox.querySelector("[data-share-level]");
        if (lvWrap && lvVal) { lvVal.textContent = "LV " + formatNumber(level, lang); lvWrap.hidden = false; anyStat = true; }
      }
      if (keys !== null) {
        var keysWrap = runBox.querySelector("[data-stat-keys]");
        var keysVal = runBox.querySelector("[data-share-keys]");
        if (keysWrap && keysVal) { keysVal.textContent = formatNumber(keys, lang); keysWrap.hidden = false; anyStat = true; }
      }
      if (statsEl) statsEl.hidden = !anyStat;
      runBox.hidden = false;
    }

    // Share text payload (enriched safely when run stats exist)
    var shareText = T.text;
    if (hasRun) {
      var bits = [];
      if (nick) bits.push(nick);
      if (level !== null) bits.push("LV " + level);
      if (score !== null) bits.push(formatNumber(score, lang) + " pts");
      if (modeLabel) bits.push(modeLabel);
      if (bits.length) shareText = "[" + bits.join(" · ") + "] " + T.text;
    }

    var addr = document.querySelector("[data-share-addr]");
    var status = document.querySelector("[data-share-status]");
    var copyBtn = document.querySelector("[data-share-copy]");
    var copyLabel = document.querySelector("[data-share-copy-label]");
    var phoneBtn = document.querySelector("[data-share-phone]");
    var xLink = document.querySelector("[data-share-x]");
    var threadsLink = document.querySelector("[data-share-threads]");

    if (addr) {
      addr.value = DEMO_URL;
      addr.addEventListener("focus", function () { addr.select(); });
    }
    if (xLink) xLink.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(shareText) + "&url=" + encodeURIComponent(DEMO_URL);
    if (threadsLink) threadsLink.href = "https://www.threads.net/intent/post?text=" + encodeURIComponent(shareText + " " + DEMO_URL);

    function legacyCopy() {
      if (!addr) return false;
      addr.focus();
      addr.select();
      addr.setSelectionRange(0, DEMO_URL.length);
      try { return document.execCommand("copy"); } catch (_err) { return false; }
    }

    function showCopyFeedback(ok) {
      if (status) {
        status.textContent = ok ? T.copied : T.fail;
        status.classList.toggle("tk-sr", ok);
      }
      if (!copyBtn) return;
      clearTimeout(copyBtn._t);
      if (ok) {
        copyBtn.classList.add("is-copied");
        if (copyLabel) copyLabel.textContent = T.copied;
        copyBtn._t = window.setTimeout(function () {
          copyBtn.classList.remove("is-copied");
          if (copyLabel) copyLabel.textContent = T.copy;
          if (status) status.textContent = "";
        }, 2000);
      } else if (addr) {
        addr.focus();
        addr.select();
      }
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
          navigator.clipboard.writeText(DEMO_URL).then(
            function () { showCopyFeedback(true); },
            function () { showCopyFeedback(legacyCopy()); }
          );
        } else {
          showCopyFeedback(legacyCopy());
        }
      });
    }

    if (phoneBtn && navigator.share) {
      phoneBtn.hidden = false;
      phoneBtn.addEventListener("click", function () {
        navigator.share({ title: T.title, text: shareText, url: DEMO_URL }).catch(function () {});
      });
    }

    // Tactile emblem keycap click bounce
    var emblem = document.querySelector("[data-share-emblem]");
    if (emblem && !reducedMotion) {
      emblem.addEventListener("click", function () {
        emblem.classList.remove("is-popped");
        void emblem.offsetWidth;
        emblem.classList.add("is-popped");
      });
    }

    // Trigger staged entrance and interactive tilt/sheen
    var tiltWrap = document.querySelector("[data-share-tilt]");
    document.body.classList.add("tk-share-ready");
    setupTilt(tiltWrap, reducedMotion);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
