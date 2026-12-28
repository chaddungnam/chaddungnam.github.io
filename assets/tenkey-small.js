// /10key/prereg/ (confirm or unsubscribe from the pre-registration mail) and /10key/get/ (the one download link of the
// launch mail). Owner 2026-10-24. Language: ?lang=ko|en|de|ja|zh (de/ja since 2026-10-30, zh = Traditional Chinese since 2026-11-04, the mail language), else the
// browser language. Elements carry data-ko/data-en only; de and ja fall back to the English text.
(function () {
  "use strict";

  var ENDPOINT = "https://frepunpqswciugwoyvxo.supabase.co/functions/v1/tenkey-prereg";
  // Fallback only: the launch flags live in assets/tenkey-launch.js (window.TENKEY_LAUNCH). Until a store is live there,
  // /10key/get/ shows the pre-registration page link.
  var STORES = {
    ios: { live: false, url: "https://apps.apple.com/app/10key-survival/id6824972492" },
    android: { live: false, url: "https://play.google.com/store/apps/details?id=com.houseduck.tenkeysurvival" }
  };

  var params = new URLSearchParams(location.search);
  var lang = params.get("lang");
  if (lang !== "ko" && lang !== "en" && lang !== "de" && lang !== "ja" && lang !== "zh" && lang !== "ar") {
    var navFull = String(navigator.language || "").toLowerCase();
    var nav = navFull.slice(0, 2);
    lang = nav === "ko" || nav === "de" || nav === "ja" || nav === "ar" ? nav : /^zh-(tw|hk|mo|hant)/.test(navFull) ? "zh" : "en";
  }
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : lang;
  if (lang === "ar") document.documentElement.dir = "rtl";
  // Language switcher in the header (/10key/get/, owner 2026-11-21): the same page in another language; ?src and the other
  // parameters stay, so a shared or ad link keeps counting where the visit came from.
  document.querySelectorAll("[data-lang-link]").forEach(function (a) {
    var code = a.getAttribute("data-lang-link");
    var q = new URLSearchParams(location.search);
    q.set("lang", code);
    a.setAttribute("href", location.pathname + "?" + q.toString());
    if (code === lang) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  var ui = lang === "ko" ? "ko" : "en";
  document.querySelectorAll("[data-ko]").forEach(function (node) {
    node.textContent = node.getAttribute("data-" + lang) || node.getAttribute("data-" + ui);
  });
  // Official store badges per language (assets/store-badges): src and alt follow the page language.
  document.querySelectorAll("[data-img-ko]").forEach(function (img) {
    img.src = img.getAttribute("data-img-" + lang) || img.getAttribute("data-img-en");
    img.alt = img.getAttribute("data-alt-" + lang) || img.getAttribute("data-alt-en");
    if (lang === "zh" && img.hasAttribute("data-padded-zh")) img.classList.add("is-padded");
  });
  document.querySelectorAll("[data-href-ko]").forEach(function (node) {
    node.setAttribute("href", node.getAttribute("data-href-" + lang) || node.getAttribute("data-href-" + ui));
  });
  document.querySelectorAll("[data-current-year]").forEach(function (node) { node.textContent = String(new Date().getFullYear()); });

  var T = {
    ko: {
      storeSoon: ["{store} 출시 준비 중이에요", "곧 출시돼요. 조금 뒤에 이 링크를 다시 열어 주세요."],
      opening: ["{store} 여는 중…", "자동으로 안 열리면 아래 버튼을 눌러 주세요."],
      working: ["확인하는 중…", "잠시만 기다려 주세요."],
      confirmed: ["사전예약 완료!", "출시되는 날 이 주소로 다운로드 링크를 보내 드릴게요."],
      unsubscribed: ["수신 거부했어요", "이 주소로는 더 이상 사전예약 메일을 보내지 않아요. 남은 정보는 30일 안에 삭제돼요."],
      invalid: ["링크가 맞지 않아요", "이미 처리됐거나 만료된 링크예요. 다시 사전예약하려면 게임 페이지에서 신청해 주세요."],
      error: ["연결에 실패했어요", "잠시 뒤에 이 페이지를 새로고침해 주세요."],
      soon: ["아직 출시 전이에요", "딸깍 서바이벌은 곧 iOS·Android로 출시돼요. 출시되면 이 링크에서 바로 받을 수 있어요."],
      pick: ["딸깍 서바이벌 받기", "내 기기의 스토어를 골라 주세요."],
      landing: ["딸깍 서바이벌", "10개 키캡 위에서 살아남는 3D 아케이드 · 아래 스토어에서 바로 설치하세요."]
    },
    en: {
      storeSoon: ["{store} is coming soon", "It is almost ready. Please open this link again a little later."],
      opening: ["Opening {store}…", "If nothing happens, tap the button below."],
      working: ["Checking…", "One moment."],
      confirmed: ["You are pre-registered!", "We will send the download link to this address on launch day."],
      unsubscribed: ["You are unsubscribed", "We will not send pre-registration email to this address again. What is left is deleted within 30 days."],
      invalid: ["This link does not work", "It was already used or has expired. To pre-register again, use the game page."],
      error: ["Connection failed", "Please reload this page in a moment."],
      soon: ["Not out yet", "10key Survival is about to come out for iOS and Android. Once it is out, this link takes you straight to your store."],
      pick: ["Get 10key Survival", "Pick the store for your device."],
      landing: ["10key Survival", "Survive on a 3D mechanical numpad · Install directly from the store below."]
    },
    de: {
      storeSoon: ["{store} kommt bald", "Es ist fast so weit. Öffne diesen Link bitte etwas später noch einmal."],
      opening: ["{store} wird geöffnet…", "Falls nichts passiert, tippe unten auf den Button."],
      working: ["Wird geprüft…", "Einen Moment bitte."],
      confirmed: ["Sie sind vorregistriert!", "Am Starttag senden wir den Download-Link an diese Adresse."],
      unsubscribed: ["Vorregistrierung storniert", "Wir senden keine Vorregistrierungs-E-Mails mehr an diese Adresse. Die übrigen Daten werden innerhalb von 30 Tagen gelöscht."],
      invalid: ["Dieser Link funktioniert nicht", "Er wurde schon verwendet oder ist abgelaufen. Für eine neue Vorregistrierung nutzen Sie die Spielseite."],
      error: ["Verbindung fehlgeschlagen", "Bitte laden Sie diese Seite gleich neu."],
      soon: ["Noch nicht erschienen", "10key Survival erscheint gleich für iOS und Android. Danach bringt dich dieser Link direkt in deinen Store."],
      pick: ["10key Survival holen", "Wählen Sie den Store für Ihr Gerät."],
      landing: ["10key Survival", "Überlebe auf einem 3D-Ziffernblock · Direkt unten im Store laden."]
    },
    ja: {
      storeSoon: ["{store}版は準備中です", "もうすぐ配信です。少し後で、このリンクをもう一度開いてください。"],
      opening: ["{store}を開いています…", "自動で開かない場合は、下のボタンを押してください。"],
      working: ["確認しています…", "少々お待ちください。"],
      confirmed: ["事前登録が完了しました！", "リリース日にこのアドレスへダウンロードリンクをお送りします。"],
      unsubscribed: ["事前登録を取り消しました", "このアドレスには事前登録のメールをお送りしません。残りの情報は30日以内に削除します。"],
      invalid: ["このリンクは使えません", "すでに使われたか、期限が切れています。もう一度事前登録するには、ゲームのページからお申し込みください。"],
      error: ["接続できませんでした", "少し待ってから、このページを再読み込みしてください。"],
      soon: ["まだリリース前です", "10key SurvivalはまもなくiOS・Androidで配信されます。配信後は、このリンクからストアが開きます。"],
      pick: ["10key Survivalを入手", "お使いの端末のストアを選んでください。"],
      landing: ["ポチサバイバー", "3Dテンキーで生き残るアーケード · 下のストアからすぐインストール。"]
    },
    zh: {
      storeSoon: ["{store} 版即將推出", "就快上市了。請稍後再打開這個連結。"],
      opening: ["正在開啟 {store}…", "如果沒有自動開啟，請點下方按鈕。"],
      working: ["確認中…", "請稍候。"],
      confirmed: ["事前預約完成！", "上市當天會把下載連結寄到這個信箱。"],
      unsubscribed: ["已取消事前預約", "之後不會再寄事前預約相關信件到這個信箱。其餘資料會在 30 天內刪除。"],
      invalid: ["這個連結無法使用", "連結已使用過或已過期。若要重新預約，請到遊戲頁面申請。"],
      error: ["連線失敗", "請稍後重新整理這個頁面。"],
      soon: ["尚未上市", "咔噠求生即將在 iOS 與 Android 上市。上市後，這個連結會直接開啟商店。"],
      pick: ["取得咔噠求生", "請選擇你裝置的商店。"],
      landing: ["咔噠求生", "在 3D 數字鍵盤上生存 · 點擊下方商店立即安裝。"]
    },
    ar: {
      storeSoon: ["نسخة {store} قادمة قريباً", "أوشكت على الجاهزية. افتح هذا الرابط مجدداً بعد قليل."],
      opening: ["جارٍ فتح {store}…", "إذا لم يفتح تلقائياً، اضغط الزر أدناه."],
      working: ["جارٍ التحقق…", "لحظة واحدة."],
      confirmed: ["تم التسجيل المسبق!", "سنرسل رابط التحميل إلى هذا البريد يوم الإطلاق."],
      unsubscribed: ["تم إلغاء الاشتراك", "لن نرسل رسائل تسجيل مسبق لهذا البريد مجدداً. تُحذف البيانات المتبقية خلال 30 يوماً."],
      invalid: ["الرابط غير صالح", "تم استخدامه مسبقاً أو انتهت صلاحيته."],
      error: ["فشل الاتصال", "أعد تحميل الصفحة بعد لحظة."],
      soon: ["لم تصدر بعد", "10key Survival قادمة قريباً على iOS وAndroid."],
      pick: ["حمّل 10key Survival", "اختر المتجر المناسب لجهازك."],
      landing: ["10key Survival", "أكشن كيبورد ميكانيكي ASMR · حمّلها الآن من المتجر أدناه."]
    }
  }[lang];

  var title = document.querySelector("[data-title]");
  var text = document.querySelector("[data-text]");
  var show = function (pair) { title.textContent = pair[0]; text.textContent = pair[1]; document.title = pair[0] + " | 10key Survival"; };
  var reveal = function (sel) { document.querySelectorAll(sel).forEach(function (n) { n.hidden = false; }); };

  var page = document.body.getAttribute("data-small");

  if (page === "prereg") {
    var action = params.get("a");
    var token = params.get("t") || "";
    // No mail token at all: the shared pre-registration link of 2026-11-23, closed on 2026-11-24 (owner). Go to the game
    // page in this language (the normal launch version with the store badges).
    if (!params.has("a") && !params.has("t")) {
      var game = document.querySelector("[data-show-game] a");
      location.replace((game && game.getAttribute("href")) || "/10key/");
      return;
    }
    if ((action !== "confirm" && action !== "unsub") || !/^[0-9a-f-]{36}$/i.test(token)) { show(T.invalid); reveal("[data-show-game]"); return; }
    show(T.working);
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ v: 1, action: action === "confirm" ? "confirm" : "unsubscribe", token: token })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
    }).then(function (r) {
      if (r.status === 200 && r.data.ok) show(action === "confirm" ? T.confirmed : T.unsubscribed);
      else if (r.status === 404 || r.status === 400) show(T.invalid);
      else show(T.error);
      reveal("[data-show-game]");
    }).catch(function () { show(T.error); reveal("[data-show-game]"); });
    return;
  }

  if (page === "get") {
    // One link for ads, the launch mail and the Shorts (owner 2026-11-09). Phones go straight to their store once it is
    // live; a computer gets the store choice (QR code, copy link) and the computer options (itch.io demo, Steam soon).
    // ?preview=pc|ios|android shows the after-launch view without redirecting; ?preview=android-soon|ios-soon shows a phone
    // whose store is not live yet while the other store is.
    var preview = params.get("preview");
    var ua = navigator.userAgent || "";
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/i.test(ua);
    if (preview === "ios") { isIOS = true; isAndroid = false; }
    if (preview === "android") { isIOS = false; isAndroid = true; }
    if (preview === "pc") { isIOS = false; isAndroid = false; }
    // ?preview=android-soon / ios-soon: only the other store is live (one store launches first).
    if (preview === "android-soon") { isIOS = false; isAndroid = true; }
    if (preview === "ios-soon") { isIOS = true; isAndroid = false; }
    // Launch flags come from assets/tenkey-launch.js (one switch for the 10key pages, the home pages and this page);
    // ?launch=preview there shows this page as after launch, without leaving for a store.
    var LAUNCH = window.TENKEY_LAUNCH;
    if (!preview && LAUNCH && LAUNCH.preview) preview = isIOS ? "ios" : (isAndroid ? "android" : "pc");
    var isLive = function (key) {
      if (preview === "android-soon") return key === "ios";
      if (preview === "ios-soon") return key === "android";
      if (preview) return true;
      // Owner 2026-11-19: this link was already handed out and posts go up ahead of the store release, so /10key/get/
      // acts as launched now: a store counts as live here when its live flag is on, independent of TENKEY_LAUNCH.released
      // (the 10key and home pages switch their badges only when the owner says so, owner 2026-11-19).
      if (LAUNCH) return !!(LAUNCH.on && LAUNCH.stores[key] && LAUNCH.stores[key].live);
      return STORES[key].live;
    };
    // Store links carry where the visit came from (?src=, e.g. ads_kr, mail, shorts; default "get"), so App Store
    // Connect (campaign links, pt = House Duck provider id) and Play Console (utm referrer) can count downloads per source.
    var src = String(params.get("src") || "get").replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "get";
    // Optional non-redirect landing mode (?noredirect=1) keeps mobile visitors on the store-choice card instead of
    // auto-redirecting. Default /10key/get/ links (Google Ads / Shorts / QR) auto-redirect directly to the matching store.
    var noRedirect = params.get("noredirect") === "1";
    // Click identifiers from Google Ads auto-tagging are carried through to Google Play Install Referrer.
    var clickId = function (name) {
      var v = String(params.get(name) || "").replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 200);
      return v ? name + "=" + v : "";
    };
    var storeUrl = function (key) {
      if (key === "ios") return "https://apps.apple.com/app/10key-survival/id6824972492?pt=129265473&ct=" + src + "&mt=8";
      var referrer = ["utm_source=houseduck", "utm_medium=get", "utm_campaign=" + src, clickId("gclid"), clickId("gbraid"), clickId("wbraid"), clickId("utm_content")]
        .filter(Boolean).join("&");
      return STORES.android.url + "&referrer=" + encodeURIComponent(referrer);
    };
    var mineKey = isIOS ? "ios" : (isAndroid ? "android" : null);
    if (mineKey && isLive(mineKey)) {
      var name = mineKey === "ios" ? "App Store" : "Google Play";
      if (noRedirect) {
        document.documentElement.classList.add("tk-noredirect-landing");
        title.textContent = T.landing[0];
        text.textContent = T.landing[1].replace("{store}", name);
        document.title = T.landing[0] + " | House Duck";
        reveal("[data-card-banner]");
        var keyIcon = document.querySelector(".tk-card-key");
        if (keyIcon) keyIcon.hidden = true;
        var actionsBox = document.querySelector("[data-get-card] .tk-actions");
        var order = mineKey === "ios" ? ["ios", "android"] : ["android", "ios"];
        order.forEach(function (k) {
          if (!isLive(k)) return;
          var b = document.querySelector("[data-store='" + k + "']");
          if (!b) return;
          b.href = storeUrl(k);
          b.hidden = false;
          b.classList.toggle("is-primary-store", k === mineKey);
          b.classList.toggle("is-alt-store", k !== mineKey);
          if (actionsBox) actionsBox.appendChild(b);
        });
      } else {
        title.textContent = T.opening[0].replace("{store}", name);
        text.textContent = T.opening[1];
        document.title = name + " | 10key Survival";
        var btn = document.querySelector("[data-store='" + mineKey + "']");
        if (btn) { btn.href = storeUrl(mineKey); btn.hidden = false; }
      }
      // Owner 2026-11-24: for the visitor who comes back from the store, the free demo note, the share keys and the
      // YouTube / Threads links under the store button.
      reveal("[data-get-extra]");
      // Owner 2026-11-24 (iPhone Safari): jumping to the store at once cancelled the card's image loads (the key and the
      // official badge came back as broken pictures). Wait until the card's images are in (at most 1.5 s), then jump; when
      // the visitor comes back to this tab, load any picture that still broke again.
      var cardImgs = Array.prototype.slice.call(document.querySelectorAll("[data-get-card] img"));
      var retry = function () {
        cardImgs.forEach(function (img) {
          if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) { var u = img.getAttribute("src"); img.removeAttribute("src"); img.setAttribute("src", u); }
        });
      };
      window.addEventListener("pageshow", retry);
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") retry(); });
      if (!preview && !noRedirect) {
        var jumped = false;
        var jump = function () { if (jumped) return; jumped = true; location.replace(storeUrl(mineKey)); };
        var left = cardImgs.filter(function (img) { return !img.complete; }).length;
        if (!left) window.setTimeout(jump, 150);
        cardImgs.forEach(function (img) {
          if (img.complete) return;
          var done = function () { left -= 1; if (left <= 0) window.setTimeout(jump, 150); };
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
        });
        window.setTimeout(jump, 1500);
      }
      return;
    }
    if (!isLive("ios") && !isLive("android")) { show(T.soon); reveal("[data-show-prereg]"); return; }
    // A phone whose own store is not live yet while the other one is (e.g. iOS first): say so and link the game page
    // (pre-registration closed 2026-11-18),
    // instead of the computer page with only the other store's button (owner 2026-11-18).
    if (mineKey) {
      var soonName = mineKey === "ios" ? "App Store" : "Google Play";
      title.textContent = T.storeSoon[0].replace("{store}", soonName);
      text.textContent = T.storeSoon[1];
      document.title = T.storeSoon[0].replace("{store}", soonName) + " | 10key Survival";
      reveal("[data-show-prereg]");
      return;
    }
    // Launch sale price (owner 2026-11-21): $4.99 struck through and $2.99 until TENKEY_LAUNCH.saleTo (end of 11-27
    // German time). Independent of TENKEY_LAUNCH.released, like the store flags above.
    var saleTo = LAUNCH && LAUNCH.saleTo ? LAUNCH.saleTo : Date.UTC(2026, 10, 27, 23, 0, 0);
    if ((Date.now() < saleTo && params.get("sale") !== "off") || params.get("sale") === "on") document.documentElement.classList.add("tk-get-sale");
    // Computer (or a phone whose store is not live yet): the full choice page.
    document.querySelectorAll("[data-get-link='ios'], [data-get-link='android']").forEach(function (a) {
      var key = a.getAttribute("data-get-link");
      a.href = storeUrl(key);
      var item = a.closest(".tk-badge-item");
      if (!isLive(key)) { a.hidden = true; if (item) item.classList.add("is-soon"); }
    });
    var card = document.querySelector("[data-get-card]");
    if (card) card.hidden = true;
    reveal("[data-get-pc]");
    document.title = (document.querySelector(".tk-get-title") || {}).textContent + " | House Duck";
    document.querySelectorAll("[data-copy-link]").forEach(function (b) {
      b.addEventListener("click", function () {
        var url = b.getAttribute("data-copy-link");
        var face = b.querySelector(".tk-key-face");
        var before = face.textContent;
        var done = function () {
          face.textContent = b.getAttribute("data-done-" + lang) || b.getAttribute("data-done-en");
          window.setTimeout(function () { face.textContent = before; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt("", url); });
        else window.prompt("", url);
      });
    });

    // Resolve browser-preferred video-only language (PT / TH) when page UI falls back to English.
    var detectVideoOnlyLang = function () {
      var qv = String(params.get("vlang") || params.get("lang") || "").toLowerCase().trim().replace(/_/g, "-");
      if (qv === "pt" || qv.indexOf("pt-") === 0) return "pt";
      if (qv === "th" || qv.indexOf("th-") === 0) return "th";
      var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ""];
      for (var i = 0; i < list.length; i++) {
        var s = String(list[i] || "").toLowerCase().trim().replace(/_/g, "-");
        if (!s) continue;
        if (s === "pt" || s.indexOf("pt-") === 0) return "pt";
        if (s === "th" || s.indexOf("th-") === 0) return "th";
        if (/^(?:ko|en|ja|zh|id|in|de)(?:-|$)/.test(s)) return "";
      }
      return "";
    };
    var videoOnlyLang = (lang === "en") ? detectVideoOnlyLang() : "";

    // Highlight and move the active page language's trailer chip first.
    var trailerList = document.querySelector("[data-get-trailer-list]");
    if (trailerList) {
      var navRaw = String(navigator.language || "").toLowerCase();
      var qRaw = String(params.get("lang") || "").toLowerCase();
      var tKey = (lang === "ko" || lang === "de" || lang === "ja" || lang === "id" || lang === "ar") ? lang
        : (qRaw === "ar" || (!qRaw && /^ar(?:-|$)/.test(navRaw))) ? "ar"
        : (qRaw === "id" || (!qRaw && /^(?:id|in)(?:-|$)/.test(navRaw))) ? "id"
        : (qRaw === "de" || (!qRaw && /^de(?:-|$)/.test(navRaw))) ? "de"
        : (qRaw === "zh-cn" || qRaw === "zh-hans" || (!qRaw && /^zh-(cn|sg|hans)/.test(navRaw))) ? "zh-cn"
        : (lang === "zh") ? "zh"
        : videoOnlyLang ? videoOnlyLang
        : "en";
      var mineChip = trailerList.querySelector("[data-trailer-lang='" + tKey + "']") || trailerList.querySelector("[data-trailer-lang='en']");
      if (mineChip) {
        mineChip.classList.add("is-mine");
        var mineLi = mineChip.closest("li");
        if (mineLi && trailerList.firstElementChild !== mineLi) trailerList.insertBefore(mineLi, trailerList.firstElementChild);
      }
    }

    // Synced 10key YouTube devlogs: show ONLY the 1 matching language unlisted promo Short first (DE/other -> EN),
    // followed by regular non-trailer devlogs prioritizing localized thumbnails (vi_lc) & titles on foreign pages.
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
      var navRaw2 = String(navigator.language || "").toLowerCase();
      var qRaw2 = String(params.get("lang") || "").toLowerCase();
      var devlogLangKey = (lang === "ko" || lang === "de" || lang === "ja" || lang === "id" || lang === "ar") ? lang
        : (qRaw2 === "ar" || (!qRaw2 && /^ar(?:-|$)/.test(navRaw2))) ? "ar"
        : (qRaw2 === "de" || (!qRaw2 && /^de(?:-|$)/.test(navRaw2))) ? "de"
        : (qRaw2 === "id" || (!qRaw2 && /^(?:id|in)(?:-|$)/.test(navRaw2))) ? "id"
        : (qRaw2 === "zh-cn" || qRaw2 === "zh-hans" || (!qRaw2 && /^zh-(cn|sg|hans)/.test(navRaw2))) ? "zh-cn"
        : (lang === "zh") ? "zh"
        : videoOnlyLang ? videoOnlyLang
        : "en";
      var langChain = devlogLangKey === "ko" ? ["ko"]
        : devlogLangKey === "zh-cn" ? ["zh-cn", "zh", "en"]
        : devlogLangKey === "en" ? ["en"]
        : [devlogLangKey, "en"];
      var featuredPromo = PROMO_BY_LANG[devlogLangKey] || PROMO_BY_LANG.en;
      var resolveTitle = function (video) {
        var map = video.titles || {};
        for (var i = 0; i < langChain.length; i++) {
          if (map[langChain[i]]) return map[langChain[i]];
        }
        return map.en || video.title;
      };
      var resolveThumb = function (video) {
        if (video.isPromo) return "https://i.ytimg.com/vi/" + video.videoId + "/maxresdefault.jpg";
        if (devlogLangKey !== "ko" && video.thumbs) {
          for (var i = 0; i < langChain.length; i++) {
            if (video.thumbs[langChain[i]]) return video.thumbs[langChain[i]];
          }
        }
        return "https://i.ytimg.com/vi/" + video.videoId + "/hqdefault.jpg";
      };
      var thumbPriority = function (video) {
        if (devlogLangKey === "ko") return 0;
        var thumbs = video.thumbs || {};
        for (var i = 0; i < langChain.length; i++) {
          if (thumbs[langChain[i]]) return i;
        }
        return 99;
      };
      var allDevlogs = [];
      var expanded = false;
      var makeDevlogCard = function (video) {
        var cardEl = document.createElement("a");
        cardEl.className = "tk-devlog-card";
        cardEl.setAttribute("data-devlog-card", "");
        if (video.isPromo) {
          cardEl.href = "https://www.youtube.com/shorts/" + video.videoId;
          cardEl.setAttribute("data-tk-play-trailer", video.lang);
          cardEl.setAttribute("data-trailer-id", video.videoId);
        } else {
          cardEl.href = "https://www.youtube.com/watch?v=" + video.videoId;
        }
        cardEl.target = "_blank";
        cardEl.rel = "noopener";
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
        var strong = document.createElement("strong");
        strong.textContent = video.isPromo ? video.title : resolveTitle(video);
        body.appendChild(strong);
        cardEl.appendChild(thumb);
        cardEl.appendChild(body);
        return cardEl;
      };
      var renderDevlogs = function () {
        if (!allDevlogs.length) return;
        var visible = expanded ? allDevlogs : allDevlogs.slice(0, INITIAL_DEVLOGS);
        devlogFeed.replaceChildren.apply(devlogFeed, visible.map(makeDevlogCard));
        if (devlogMore) devlogMore.hidden = !(allDevlogs.length > INITIAL_DEVLOGS && !expanded);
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
          if (devlogLangKey !== "ko") {
            regular = regular.map(function (v, idx) { return { v: v, idx: idx, p: thumbPriority(v) }; })
              .sort(function (a, b) { return (a.p - b.p) || (a.idx - b.idx); })
              .map(function (x) { return x.v; });
          }
          allDevlogs = [featuredPromo].concat(regular.slice(0, 5));
          renderDevlogs();
        })
        .catch(function () { /* keep static fallback cards */ });
    }
  }
})();
