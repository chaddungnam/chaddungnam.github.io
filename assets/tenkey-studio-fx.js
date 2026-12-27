(function () {
  "use strict";

  var langRaw = (document.documentElement.getAttribute("lang") || "en").toLowerCase();
  var lang = langRaw.indexOf("ko") === 0 ? "ko" : langRaw.indexOf("ja") === 0 ? "ja"
    : langRaw.indexOf("de") === 0 ? "de"
    : (langRaw === "id" || langRaw.indexOf("id-") === 0 || langRaw === "in" || langRaw.indexOf("in-") === 0) ? "id"
    : (langRaw === "ar" || langRaw.indexOf("ar-") === 0) ? "ar"
    : /^zh-(cn|sg|hans)/.test(langRaw) ? "zh-cn"
    : langRaw.indexOf("zh") === 0 ? "zh" : "en";
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_e) {}

  var COPY = {
    ko: {
      ticker: [
        ["REAL ASMR", "실제 녹음 기계식 타건음", ""],
        ["v1.0.4 LIVE", "오버클럭 레이싱 · 미니게임 허브", "is-gold"],
        ["21 LANGUAGES", "전 세계 21개 언어 지원", ""],
        ["FREE DEMO", "PC 브라우저 무료 · 10KEY Lv 3 + 레이싱 5판", ""],
        ["NEXT UPDATE", "마우스모드 붉은 곡면 기판 개발 중", ""],
        ["STEAM 2027", "PC 풀버전 출시 예정", ""]
      ],
      testerTitle: "직접 눌러보는 10KEY 타건감",
      testerSub: "아래 키캡을 클릭하거나 실제 키보드(W·A·S·D / Ctrl / Shift / Enter)를 눌러 실제 녹음 타건음을 체험해 보세요.",
      sw: [["clicky", "청축"], ["tactile", "갈축"], ["linear", "적축"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "업데이트 & 로드맵",
      roadSub: "계속 진화하는 딸깍 서바이벌의 현재와 다음 단계.",
      road: [
        ["v1.0.3", "출시 완료", "오버클럭 레이싱 정식 오픈", "2주 시즌 랭킹, 6종 레이싱 스킨, 7일 스타터 성장 추가.", ""],
        ["v1.0.4", "LIVE", "초저사양 60fps & 미니게임 허브", "메모리 극한 최적화, 곡선 드리프트 차징, 미니게임 선택 팝업 반영.", "is-live"],
        ["NEXT", "개발 중", "마우스모드 대형 업데이트", "붉은 곡면 기판, 공랭 쿨러, PC 부품 몹, 레벨 10 커피 보스전.", "is-next"],
        ["2027", "PC 확장", "Steam 정식 출시", "데스크톱 풀스크린·창모드 및 PC 키보드 전용 손맛 완성판.", "is-steam"]
      ],
      stickyDownload: "앱 다운로드",
      stickyDemo: "itch 데모",
      closeLabel: "닫기",
      prevLabel: "이전 이미지",
      nextLabel: "다음 이미지"
    },
    en: {
      ticker: [
        ["REAL ASMR", "Authentic recorded mechanical switches", ""],
        ["v1.0.4 LIVE", "Overclock Racing & Minigame Hub", "is-gold"],
        ["21 LANGUAGES", "Full global localization", ""],
        ["FREE DEMO", "Play in browser · 10KEY Lv 3 + 5 Racing runs/day", ""],
        ["NEXT UPDATE", "Mouse Mode on crimson curved PCB in progress", ""],
        ["STEAM 2027", "Full desktop release planned", ""]
      ],
      testerTitle: "Test the Mechanical Keycap Feel",
      testerSub: "Click the keycaps below or press W·A·S·D, Ctrl, Shift, or Enter on your keyboard to hear real recorded 10key audio.",
      sw: [["clicky", "Clicky"], ["tactile", "Tactile"], ["linear", "Linear"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "Updates & Roadmap",
      roadSub: "What is live today and what is coming next to the desk.",
      road: [
        ["v1.0.3", "SHIPPED", "Overclock Racing Launch", "2-week seasonal rankings, 6 custom keycap skins, and 7-day starter rewards.", ""],
        ["v1.0.4", "LIVE", "60fps Low-RAM & Minigame Hub", "Memory overhaul, curved drift charge bar, and seasonal Minigame Hub popup.", "is-live"],
        ["NEXT", "IN DEV", "Mouse Mode Major Update", "Play as the mouse on a crimson curved PCB with cooling fans and Coffee Boss.", "is-next"],
        ["2027", "PC EDITION", "Steam Full Launch", "Windowed & fullscreen PC release with full mechanical keyboard precision.", "is-steam"]
      ],
      stickyDownload: "Get the App",
      stickyDemo: "Play Demo",
      closeLabel: "Close",
      prevLabel: "Previous image",
      nextLabel: "Next image"
    },
    ja: {
      ticker: [
        ["REAL ASMR", "本物のメカニカル打鍵音を収録", ""],
        ["v1.0.4 LIVE", "オーバークロックレース＆ミニゲームハブ", "is-gold"],
        ["21 LANGUAGES", "21言語フル対応", ""],
        ["FREE DEMO", "PCブラウザ無料・10KEY Lv 3＋レース1日5回", ""],
        ["NEXT UPDATE", "マウスモード 紅い曲面基板 開発中", ""],
        ["STEAM 2027", "PC製品版リリース予定", ""]
      ],
      testerTitle: "打鍵感を今すぐテスト",
      testerSub: "下のキーを押すか、実際のキーボード（W·A·S·D / Ctrl / Shift / Enter）で実録サウンドを体験。",
      sw: [["clicky", "青軸"], ["tactile", "茶軸"], ["linear", "赤軸"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "アップデート＆ロードマップ",
      roadSub: "進化を続ける10key Survivalの現在とこれから。",
      road: [
        ["v1.0.3", "配信済", "オーバークロックレース開幕", "2週間シーズンランキング、6種のスキン、7日間スターター実装。", ""],
        ["v1.0.4", "LIVE", "60fps軽量化＆ミニゲームハブ", "省メモリ最適化、曲線ドリフトゲージ、ミニゲーム選択ポップアップ実装。", "is-live"],
        ["NEXT", "開発中", "マウスモード大型アプデ", "紅い曲面基板・空冷ファン・PCパーツ群れ・コーヒーボス戦。", "is-next"],
        ["2027", "PC展開", "Steam 製品版リリース", "ウィンドウ/フルスクリーン対応のPC完全版を準備中。", "is-steam"]
      ],
      stickyDownload: "アプリを入手",
      stickyDemo: "無料デモ",
      closeLabel: "閉じる",
      prevLabel: "前の画像",
      nextLabel: "次の画像"
    },
    de: {
      ticker: [
        ["REAL ASMR", "Echte mechanische Tastatur-Aufnahmen", ""],
        ["v1.0.4 LIVE", "Overclock-Rennen & Minigame-Hub", "is-gold"],
        ["21 SPRACHEN", "Weltweit spielbar", ""],
        ["GRATIS-DEMO", "Im Browser · 10KEY Lv 3 + 5 Rennen/Tag", ""],
        ["NÄCHSTES UPDATE", "Maus-Modus auf roter Platine in Entwicklung", ""],
        ["STEAM 2027", "PC-Vollversion geplant", ""]
      ],
      testerTitle: "Tastengefühl direkt testen",
      testerSub: "Klicke auf die Tasten oder drücke W·A·S·D, Ctrl, Shift oder Enter auf deiner Tastatur für echten 10key-Sound.",
      sw: [["clicky", "Clicky"], ["tactile", "Tactile"], ["linear", "Linear"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "Updates & Roadmap",
      roadSub: "Was jetzt live ist und was als Nächstes auf den Schreibtisch kommt.",
      road: [
        ["v1.0.3", "LIVE", "Overclock-Rennen Start", "2-Wochen-Ranglisten, 6 Skins und 7-Tage-Starterpaket.", ""],
        ["v1.0.4", "LIVE", "60fps-Tuning & Minigame-Hub", "Speicher-Optimierung, gebogene Drift-Leiste und Minigame-Auswahl.", "is-live"],
        ["NEXT", "IN ARBEIT", "Maus-Modus Update", "Spiele als Maus auf roter Platine mit Lüftern und Kaffee-Boss.", "is-next"],
        ["2027", "PC-EDITION", "Steam-Release", "Vollversion für Desktop mit Fenster- & Vollbildmodus.", "is-steam"]
      ],
      stickyDownload: "App laden",
      stickyDemo: "Gratis-Demo",
      closeLabel: "Schließen",
      prevLabel: "Vorheriges Bild",
      nextLabel: "Nächstes Bild"
    },
    zh: {
      ticker: [
        ["REAL ASMR", "真實錄製機械鍵盤敲擊音效", ""],
        ["v1.0.4 LIVE", "超頻競速＆迷你遊戲大廳", "is-gold"],
        ["21 LANGUAGES", "支援全球 21 種語言", ""],
        ["FREE DEMO", "瀏覽器即玩 · 10KEY Lv 3 + 每日 5 場競速", ""],
        ["NEXT UPDATE", "滑鼠模式暗紅曲面基板開發中", ""],
        ["STEAM 2027", "PC 正式版籌備中", ""]
      ],
      testerTitle: "立刻試按 10KEY 機械手感",
      testerSub: "點擊下方鍵帽或直接按實體鍵盤（W·A·S·D / Ctrl / Shift / Enter），體驗真實錄製的敲擊音效。",
      sw: [["clicky", "青軸"], ["tactile", "茶軸"], ["linear", "紅軸"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "更新與開發路線圖",
      roadSub: "持續進化的 10key Survival 現況與下一個里程碑。",
      road: [
        ["v1.0.3", "已上線", "超頻競速正式登場", "雙週賽季排行、6 款競速外觀與 7 日新手成長禮。", ""],
        ["v1.0.4", "LIVE", "低配 60fps 與迷你遊戲大廳", "極致記憶體優化、弧形甩尾充能條與迷你遊戲選擇彈窗。", "is-live"],
        ["NEXT", "開發中", "滑鼠模式大型更新", "化身滑鼠在暗紅曲面基板迎戰空冷風扇、零件怪與咖啡頭目。", "is-next"],
        ["2027", "PC 展開", "Steam 正式發行", "完整支援視窗／全螢幕與桌機鍵盤精準操作。", "is-steam"]
      ],
      stickyDownload: "下載遊戲",
      stickyDemo: "免費試玩",
      closeLabel: "關閉",
      prevLabel: "上一張",
      nextLabel: "下一張"
    },
    "zh-cn": {
      ticker: [
        ["REAL ASMR", "真实录制机械键盘敲击音效", ""],
        ["v1.0.6 LIVE", "超频竞速＆迷你游戏大厅", "is-gold"],
        ["21 LANGUAGES", "支持全球 21 种语言", ""],
        ["FREE DEMO", "浏览器即玩 · 10KEY Lv 1–8 + 每日 5 场竞速", ""],
        ["NEXT UPDATE", "鼠标模式暗红曲面基板开发中", ""],
        ["STEAM 2027", "PC 正式版筹备中", ""]
      ],
      testerTitle: "立刻试按 10KEY 机械手感",
      testerSub: "点击下方键帽或直接按实体键盘（W·A·S·D / Ctrl / Shift / Enter），体验真实录制的敲击音效。",
      sw: [["clicky", "青轴"], ["tactile", "茶轴"], ["linear", "红轴"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "更新与开发路线图",
      roadSub: "持续进化的《咔哒求生》现况与下一个里程碑。",
      road: [
        ["v1.0.3", "已上线", "超频竞速正式登场", "双周赛季排行、6 款竞速外观与 7 日新手成长礼。", ""],
        ["v1.0.6", "LIVE", "低配 60fps 与模块抽卡", "极致内存优化、弧形甩尾充能条与模块开箱系统。", "is-live"],
        ["NEXT", "开发中", "鼠标模式大型更新", "化身鼠标在暗红曲面基板迎战空冷风扇、零件怪与咖啡头目。", "is-next"],
        ["2027", "PC 展开", "Steam 正式发行", "完整支持窗口／全屏与桌机键盘精准操作。", "is-steam"]
      ],
      stickyDownload: "下载游戏",
      stickyDemo: "免费试玩",
      closeLabel: "关闭",
      prevLabel: "上一张",
      nextLabel: "下一张"
    },
    id: {
      ticker: [
        ["ASMR ASLI", "Rekaman suara switch mekanik asli", ""],
        ["v1.0.6 LIVE", "Overclock Racing & Unboxing Modul", "is-gold"],
        ["21 BAHASA", "Dukungan lengkap 21 bahasa", ""],
        ["DEMO GRATIS", "Main di browser · 10KEY Lv 1–8 + 5 balapan/hari", ""],
        ["UPDATE BERIKUTNYA", "Mode Mouse di PCB merah lengkung", ""],
        ["STEAM 2027", "Versi PC penuh segera hadir", ""]
      ],
      testerTitle: "Tes Sensasi Keycap 10KEY",
      testerSub: "Klik keycap di bawah atau tekan W·A·S·D, Ctrl, Shift, atau Enter di keyboardmu untuk mendengar rekaman suara asli.",
      sw: [["clicky", "Clicky"], ["tactile", "Tactile"], ["linear", "Linear"]],
      combo: "COMBO",
      roadKicker: "PATCH & ROADMAP",
      roadTitle: "Update & Roadmap",
      roadSub: "Yang sudah live sekarang dan update besar berikutnya.",
      road: [
        ["v1.0.3", "RILIS", "Overclock Racing Dibuka", "Ranking musim 2 mingguan, 6 skin balap, dan hadiah starter 7 hari.", ""],
        ["v1.0.6", "LIVE", "60fps Ringan & Unboxing Modul", "Optimasi memori ekstrem, gauge drift melengkung, dan modul unik.", "is-live"],
        ["NEXT", "DIKEMBANGKAN", "Update Besar Mode Mouse", "Main sebagai mouse di PCB merah lengkung melawan bos kopi.", "is-next"],
        ["2027", "VERSI PC", "Rilis Penuh Steam", "Mode windowed & fullscreen penuh dengan presisi keyboard mekanik.", "is-steam"]
      ],
      stickyDownload: "Unduh Game",
      stickyDemo: "Demo itch",
      closeLabel: "Tutup",
      prevLabel: "Gambar sebelumnya",
      nextLabel: "Gambar berikutnya"
    },
    ar: {
      ticker: [
        ["ASMR حقيقي", "أصوات سويتش كيبورد ميكانيكي مسجّلة واقعياً", ""],
        ["v1.0.6 متوفرة", "سباق Overclock وصناديق الوحدات", "is-gold"],
        ["21 لغة", "دعم كامل للغة العربية و20 لغة أخرى", ""],
        ["ديمو مجاني", "العب في المتصفح · 10KEY حتى Lv 8 + 5 سباقات يومياً", ""],
        ["التحديث القادم", "وضع الماوس على لوحة دوائر حمراء منحنية", ""],
        ["STEAM 2027", "نسخة الحاسوب الكاملة قريباً", ""]
      ],
      testerTitle: "جرّب صوت مفاتيح 10KEY الآن",
      testerSub: "اضغط المفاتيح بالأسفل أو استخدم لوحة مفاتيحك (W·A·S·D أو Ctrl أو Shift أو Enter) لسماع صوت السويتش الحقيقي.",
      sw: [["clicky", "أزرق Clicky"], ["tactile", "بني Tactile"], ["linear", "أحمر Linear"]],
      combo: "COMBO",
      roadKicker: "التحديثات وخارطة الطريق",
      roadTitle: "التحديثات وخارطة الطريق",
      roadSub: "المتوفر الآن وما نعمل عليه في التحديث الكبير القادم.",
      road: [
        ["v1.0.3", "متوفر", "انطلاق سباق Overclock", "تصنيف موسمي كل أسبوعين، 6 أشكال سباق وهدايا بداية لـ 7 أيام.", ""],
        ["v1.0.6", "الآن", "60fps سلس وصناديق الوحدات", "تحسين شامل للذاكرة والأداء مع عداد دريفت منحنٍ ونظام وحدات عميق.", "is-live"],
        ["القادم", "قيد التطوير", "تحديث وضع الماوس الكبير", "العب بشخصية الماوس على لوحة دوائر حمراء ضد زعيم القهوة ومبردات الحاسوب.", "is-next"],
        ["2027", "نسخة PC", "إطلاق Steam الكامل", "دعم الشاشة الكاملة والنافذة بدقة تحكم الكيبورد الميكانيكي.", "is-steam"]
      ],
      stickyDownload: "حمّل اللعبة",
      stickyDemo: "ديمو itch",
      closeLabel: "إغلاق",
      prevLabel: "الصورة السابقة",
      nextLabel: "الصورة التالية"
    }
  };
  var T = COPY[lang] || COPY.en;

  // 1. Top 2px scroll progress bar
  var bar = document.createElement("div");
  bar.className = "tk-scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var updateProgress = function () {
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
    bar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  // 2. Add pulsing live dot to hero 1.0.4 chip
  var chips = document.querySelectorAll(".tk-chips li");
  chips.forEach(function (li) {
    if (/1\.0\.4/.test(li.textContent || "")) {
      var dot = document.createElement("span");
      dot.className = "tk-live-dot";
      dot.setAttribute("aria-hidden", "true");
      li.insertBefore(dot, li.firstChild);
    }
  });

  // 3. Insert Arcade Feature Ticker right after .tk-hero
  var hero = document.querySelector(".tk-hero");
  if (hero) {
    var ticker = document.createElement("div");
    ticker.className = "tk-ticker";
    ticker.setAttribute("aria-hidden", "true");
    var track = document.createElement("div");
    track.className = "tk-ticker-track";
    var buildPass = function () {
      T.ticker.forEach(function (row) {
        var item = document.createElement("span");
        item.className = "tk-ticker-item " + row[2];
        var b = document.createElement("b");
        b.textContent = row[0];
        var txt = document.createElement("span");
        txt.textContent = row[1];
        item.appendChild(b);
        item.appendChild(txt);
        track.appendChild(item);
        var sep = document.createElement("span");
        sep.className = "tk-ticker-sep";
        track.appendChild(sep);
      });
    };
    buildPass();
    buildPass();
    ticker.appendChild(track);
    hero.insertAdjacentElement("afterend", ticker);
  }

  // 4. Auto-pause all card <video> loops when off-screen
  var cardVideos = Array.prototype.slice.call(document.querySelectorAll("video[data-card-video]"));
  if (cardVideos.length && "IntersectionObserver" in window && !reduceMotion) {
    var vidObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) {
          var p = v.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.12 });
    cardVideos.forEach(function (v) { vidObs.observe(v); });
  } else if (reduceMotion) {
    cardVideos.forEach(function (v) { v.removeAttribute("autoplay"); v.pause(); });
  }

  // 5. Real recorded audio + Interactive 3D Mechanical Keycap Tester inside #controls
  var controlsSec = document.getElementById("controls");
  var controlsWrap = controlsSec && controlsSec.querySelector(".tk-wrap");
  var switchMode = "clicky";
  var combo = 0;
  var audioCtx = null;
  var buffers = {};
  var sfxFiles = {
    click: "/assets/media/tenkey-page/v4/sfx/key_click.mp3",
    thock: "/assets/media/tenkey-page/v4/sfx/key_thock.mp3",
    turbo: "/assets/media/tenkey-page/v4/sfx/key_turbo.mp3"
  };

  var ensureAudio = function () {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      return;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
    Object.keys(sfxFiles).forEach(function (k) {
      fetch(sfxFiles[k]).then(function (r) { return r.ok ? r.arrayBuffer() : null; })
        .then(function (ab) { return ab ? audioCtx.decodeAudioData(ab) : null; })
        .then(function (buf) { if (buf) buffers[k] = buf; })
        .catch(function () {});
    });
  };

  var playKeySfx = function (kind) {
    ensureAudio();
    if (!audioCtx) return;
    var buf = buffers[kind] || buffers.click;
    var rate = switchMode === "clicky" ? 1.14 : (switchMode === "linear" ? 0.86 : 1.0);
    rate += (Math.random() - 0.5) * 0.08 + Math.min(0.18, combo * 0.008);
    if (buf) {
      var src = audioCtx.createBufferSource();
      var gain = audioCtx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate;
      gain.gain.value = kind === "turbo" ? 0.50 : 0.44;
      src.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(0);
      return;
    }
    // Crisp mechanical transient fallback while MP3s warm up on first tap
    var osc = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    osc.type = switchMode === "clicky" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(switchMode === "clicky" ? 560 : (switchMode === "linear" ? 240 : 380), audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(95, audioCtx.currentTime + 0.045);
    g.gain.setValueAtTime(0.18, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.055);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  };

  var spawnSparks = function (el, color) {
    if (reduceMotion || !el) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width * 0.5;
    var cy = r.top + r.height * 0.35;
    for (var i = 0; i < 6; i++) {
      var sp = document.createElement("span");
      sp.className = "tk-spark";
      sp.style.left = cx + "px";
      sp.style.top = cy + "px";
      sp.style.background = color;
      var ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
      var dist = 26 + Math.random() * 28;
      sp.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      sp.style.setProperty("--dy", (Math.sin(ang) * dist - 14).toFixed(1) + "px");
      document.body.appendChild(sp);
      setTimeout(function (node) { node.remove(); }, 440, sp);
    }
  };

  var keyMap = {};
  var comboEl = null;
  if (controlsWrap) {
    var tester = document.createElement("div");
    tester.className = "tk-tester";
    var head = document.createElement("div");
    head.className = "tk-tester-head";
    var titleBox = document.createElement("div");
    var h3 = document.createElement("h3");
    h3.className = "tk-tester-title";
    h3.textContent = T.testerTitle;
    var sub = document.createElement("p");
    sub.className = "tk-tester-sub";
    sub.textContent = T.testerSub;
    titleBox.appendChild(h3);
    titleBox.appendChild(sub);

    var ctrlBar = document.createElement("div");
    ctrlBar.className = "tk-tester-bar";
    var swGroup = document.createElement("div");
    swGroup.className = "tk-sw-group";
    swGroup.setAttribute("role", "group");
    T.sw.forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tk-sw-btn" + (pair[0] === switchMode ? " is-on" : "");
      b.textContent = pair[1];
      b.addEventListener("click", function () {
        switchMode = pair[0];
        swGroup.querySelectorAll(".tk-sw-btn").forEach(function (x) { x.classList.remove("is-on"); });
        b.classList.add("is-on");
        playKeySfx("click");
      });
      swGroup.appendChild(b);
    });
    comboEl = document.createElement("span");
    comboEl.className = "tk-tester-combo";
    comboEl.textContent = T.combo + " x0";
    ctrlBar.appendChild(swGroup);
    ctrlBar.appendChild(comboEl);
    head.appendChild(titleBox);
    head.appendChild(ctrlBar);

    var deck = document.createElement("div");
    deck.className = "tk-tester-deck";
    var keysDef = [
      { label: "W / 8", sub: "UP", codes: ["KeyW", "ArrowUp", "Numpad8"], kind: "click", cls: "", col: "#ece6d6" },
      { label: "A / 4", sub: "LEFT", codes: ["KeyA", "ArrowLeft", "Numpad4"], kind: "click", cls: "", col: "#ece6d6" },
      { label: "S / 5", sub: "DOWN", codes: ["KeyS", "ArrowDown", "Numpad5"], kind: "click", cls: "", col: "#ece6d6" },
      { label: "D / 6", sub: "RIGHT", codes: ["KeyD", "ArrowRight", "Numpad6"], kind: "click", cls: "", col: "#ece6d6" },
      { label: "CTRL", sub: "DRIFT", codes: ["ControlLeft", "ControlRight"], kind: "turbo", cls: "is-mod", col: "#ffd23f" },
      { label: "SHIFT", sub: "LASER", codes: ["ShiftLeft", "ShiftRight"], kind: "thock", cls: "is-wide", col: "#ffd23f" },
      { label: "ENT", sub: "SMASH", codes: ["Enter", "NumpadEnter"], kind: "thock", cls: "is-wide", col: "#ffd23f" }
    ];

    var triggerKey = function (def, btn) {
      combo += 1;
      playKeySfx(def.kind);
      spawnSparks(btn, def.col);
      if (comboEl) {
        comboEl.textContent = T.combo + " x" + combo;
        comboEl.classList.add("is-pop");
        setTimeout(function () { comboEl.classList.remove("is-pop"); }, 110);
      }
      btn.classList.add("is-down");
      setTimeout(function () { btn.classList.remove("is-down"); }, 120);
    };

    keysDef.forEach(function (def) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tk-mech-key " + def.cls;
      var st = document.createElement("strong");
      st.textContent = def.label;
      var sm = document.createElement("small");
      sm.textContent = def.sub;
      btn.appendChild(st);
      btn.appendChild(sm);
      btn.addEventListener("pointerdown", function () { triggerKey(def, btn); });
      deck.appendChild(btn);
      def.codes.forEach(function (c) { keyMap[c] = { def: def, btn: btn }; });
    });

    tester.appendChild(head);
    tester.appendChild(deck);
    controlsWrap.appendChild(tester);

    // Physical keyboard live sync with soundboard + <kbd> tags in Controls
    var kbdNodes = Array.prototype.slice.call(controlsSec.querySelectorAll("kbd"));
    window.addEventListener("keydown", function (ev) {
      if (ev.repeat || ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
      var hit = keyMap[ev.code];
      if (hit) {
        var r = controlsSec.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          triggerKey(hit.def, hit.btn);
        }
      }
      var kUpper = (ev.key || "").toUpperCase();
      kbdNodes.forEach(function (k) {
        var txt = (k.textContent || "").trim().toUpperCase();
        if (txt === kUpper || (txt === "CTRL" && ev.key === "Control") || (txt === "SHIFT" && ev.key === "Shift") || (txt === "ESC" && ev.key === "Escape")) {
          k.classList.add("is-live-hit");
          setTimeout(function () { k.classList.remove("is-live-hit"); }, 160);
        }
      });
    });
  }

  // 7. Visual Patch & Roadmap Timeline Section (inserted right after #full)
  var fullSec = document.getElementById("full");
  if (fullSec) {
    var rmSec = document.createElement("section");
    rmSec.className = "tk-section";
    rmSec.id = "roadmap";
    var rmWrap = document.createElement("div");
    rmWrap.className = "tk-wrap";
    var kicker = document.createElement("p");
    kicker.className = "tk-kicker";
    kicker.setAttribute("lang", "en");
    kicker.textContent = T.roadKicker;
    var h2 = document.createElement("h2");
    h2.className = "tk-h2";
    h2.textContent = T.roadTitle;
    var small = document.createElement("small");
    small.textContent = T.roadSub;
    h2.appendChild(small);
    var grid = document.createElement("div");
    grid.className = "tk-roadmap-grid";
    T.road.forEach(function (r) {
      var card = document.createElement("article");
      card.className = "tk-roadmap-card " + r[4];
      var tag = document.createElement("span");
      tag.className = "tk-roadmap-tag";
      if (r[4] === "is-live") {
        tag.appendChild(document.createTextNode(r[0] + " · " + r[1]));
      } else {
        tag.appendChild(document.createTextNode(r[0] + " · " + r[1]));
      }
      var ch3 = document.createElement("h3");
      ch3.textContent = r[2];
      var cp = document.createElement("p");
      cp.textContent = r[3];
      card.appendChild(tag);
      card.appendChild(ch3);
      card.appendChild(cp);
      grid.appendChild(card);
    });
    rmWrap.appendChild(kicker);
    rmWrap.appendChild(h2);
    rmWrap.appendChild(grid);
    rmSec.appendChild(rmWrap);
    fullSec.insertAdjacentElement("afterend", rmSec);
  }

  // 8. Interactive Screenshot Lightbox Modal
  var zoomImgs = Array.prototype.slice.call(document.querySelectorAll(".tk-step img, .tk-threat img, .tk-evo-step img, .tk-update img, .tk-keyart img"));
  if (zoomImgs.length) {
    var lb = document.createElement("div");
    lb.className = "tk-lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.innerHTML = '<button class="tk-lightbox-btn tk-lightbox-close" type="button" aria-label="' + T.closeLabel + '">×</button>'
      + '<button class="tk-lightbox-btn tk-lightbox-prev" type="button" aria-label="' + T.prevLabel + '">‹</button>'
      + '<div class="tk-lightbox-stage"><img class="tk-lightbox-img" alt=""><p class="tk-lightbox-cap"></p></div>'
      + '<button class="tk-lightbox-btn tk-lightbox-next" type="button" aria-label="' + T.nextLabel + '">›</button>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector(".tk-lightbox-img");
    var lbCap = lb.querySelector(".tk-lightbox-cap");
    var curIdx = 0;

    var showLb = function (idx) {
      curIdx = (idx + zoomImgs.length) % zoomImgs.length;
      var src = zoomImgs[curIdx];
      lbImg.src = src.currentSrc || src.src;
      lbImg.alt = src.alt || "";
      lbCap.textContent = src.alt || "";
      lb.classList.add("is-open");
    };
    var closeLb = function () { lb.classList.remove("is-open"); };

    zoomImgs.forEach(function (img, idx) {
      img.classList.add("tk-zoomable");
      img.addEventListener("click", function () { showLb(idx); });
    });
    lb.querySelector(".tk-lightbox-close").addEventListener("click", closeLb);
    lb.querySelector(".tk-lightbox-prev").addEventListener("click", function () { showLb(curIdx - 1); });
    lb.querySelector(".tk-lightbox-next").addEventListener("click", function () { showLb(curIdx + 1); });
    lb.addEventListener("click", function (ev) { if (ev.target === lb) closeLb(); });
    window.addEventListener("keydown", function (ev) {
      if (!lb.classList.contains("is-open")) return;
      if (ev.key === "Escape") closeLb();
      else if (ev.key === "ArrowLeft") showLb(curIdx - 1);
      else if (ev.key === "ArrowRight") showLb(curIdx + 1);
    });
  }

  // 9. Sticky Floating Quick-Play / Download Bar (appears after scrolling past hero)
  var dismissed = false;
  var sticky = document.createElement("aside");
  sticky.className = "tk-sticky-cta";
  var getHref = "/10key/get/?src=site_" + lang.replace("-", "_") + "_sticky&lang=" + lang;
  var demoHref = (window.TENKEY_LAUNCH && typeof window.TENKEY_LAUNCH.itchUrl === "function")
    ? window.TENKEY_LAUNCH.itchUrl(langRaw)
    : "https://houseduck.itch.io/10key-survival";
  sticky.innerHTML = '<div class="tk-sticky-brand"><strong>10key Survival</strong><span>v1.0.6</span></div>'
    + '<div class="tk-sticky-actions">'
    + '<a class="tk-sticky-btn is-primary" href="' + getHref + '">' + T.stickyDownload + '</a>'
    + '<a class="tk-sticky-btn is-demo" href="' + demoHref + '" target="_blank" rel="noopener">' + T.stickyDemo + ' ↗</a>'
    + '</div>'
    + '<button class="tk-sticky-close" type="button" aria-label="' + T.closeLabel + '">×</button>';
  document.body.appendChild(sticky);
  sticky.querySelector(".tk-sticky-close").addEventListener("click", function () {
    dismissed = true;
    sticky.classList.remove("is-show");
  });
  var finalSec = document.querySelector(".tk-final");
  var syncSticky = function () {
    if (dismissed || !hero) return;
    if (document.querySelector(".tk-adsbar")) {
      sticky.classList.remove("is-show");
      return;
    }
    var pastHero = hero.getBoundingClientRect().bottom < 60;
    var nearFinal = finalSec ? finalSec.getBoundingClientRect().top < window.innerHeight - 80 : false;
    sticky.classList.toggle("is-show", pastHero && !nearFinal);
  };
  window.addEventListener("scroll", syncSticky, { passive: true });
  if ("MutationObserver" in window) {
    new MutationObserver(syncSticky).observe(document.body, { childList: true });
  }
  syncSticky();
})();
