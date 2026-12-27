// Google Ads conversion measurement for the 10key Survival pre-registration (owner 2026-10-30, consent mode 2026-10-31).
// Google consent mode, "advanced" (owner 2026-10-31: "ㅇㅇ", to count more of the pre-registrations that come from ads):
// - not answered yet: the Google tag (AW-18020492251) loads with every storage denied, so it sets and reads no cookie and only
//   sends cookieless signals (the visit from an ad click and a pre-registration). Privacy section 13: legitimate interest.
// - "Allow": ad_storage is granted, so the ad-measurement cookie is used as well (consent). ad_user_data and
//   ad_personalization stay denied: we only count, nothing is used for personalised ads.
// - "Decline" (objection): no further signal on this page, and on later visits nothing from Google loads at all.
// This tag never sends the email address to Google (the form's hashed customer match list is its own consent, owner 11-19 legal review). The choice is kept in localStorage "hd_ads_consent" ("granted" | "denied")
// and can be changed from the footer link [data-ads-settings]. Privacy policy section 13 ("10key-prereg").
(function () {
  "use strict";

  var TAG = "AW-18020492251";
  var SEND_TO = "AW-18020492251/h5j8CPjd7K4dENvH65BD";
  var KEY = "hd_ads_consent";
  var loaded = false;
  var blocked = false;

  var get = function () { try { return window.localStorage.getItem(KEY); } catch (_error) { return null; } };
  var put = function (v) { try { window.localStorage.setItem(KEY, v); } catch (_error) { /* storage can be blocked */ } };

  function load(granted) {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { ad_storage: granted ? "granted" : "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    window.gtag("set", "ads_data_redaction", false); // keep the ad click id in the cookieless signal, it is what makes it count
    window.gtag("js", new Date());
    window.gtag("config", TAG, { allow_enhanced_conversions: false });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + TAG;
    document.head.appendChild(s);
  }

  function send() {
    if (blocked || !loaded) return;
    window.gtag("event", "conversion", { send_to: SEND_TO });
  }

  var rawLang = String(document.documentElement.lang || "en").toLowerCase().trim();
  var lang = /^zh-(cn|sg|hans)/.test(rawLang) ? "zh-cn" : rawLang.slice(0, 2);
  var T = {
    ko: { text: "광고를 보고 온 방문이 사전예약으로 이어지는지 세기 위해 Google 광고 측정 쿠키를 써도 될까요? 이 쿠키로는 이메일 주소를 Google에 보내지 않아요.", yes: "허용", no: "거부", more: "자세히" },
    en: { text: "May we use a Google Ads measurement cookie to count whether visits from our ads lead to pre-registrations? This cookie never sends your email address to Google.", yes: "Allow", no: "Decline", more: "Details" },
    de: { text: "Dürfen wir ein Google-Ads-Messcookie verwenden, um zu zählen, ob Besuche über unsere Anzeigen zu Vorregistrierungen führen? Über dieses Cookie wird deine E-Mail-Adresse nie an Google gesendet.", yes: "Erlauben", no: "Ablehnen", more: "Details" },
    ja: { text: "広告から来た訪問が事前登録につながったかを数えるために、Google広告の測定用Cookieを使ってもよいですか？このCookieでメールアドレスがGoogleに送られることはありません。", yes: "許可", no: "拒否", more: "詳細（英語）" },
    zh: { text: "我們可以使用 Google Ads 成效衡量 Cookie，來計算從廣告進站的訪客是否完成事前預約嗎？這個 Cookie 不會把你的電子郵件地址傳給 Google。", yes: "允許", no: "拒絕", more: "詳細說明（英文）" },
    "zh-cn": { text: "是否允许使用 Google Ads 效果统计 Cookie，以统计通过广告访问的转化情况？该 Cookie 不会向 Google 发送你的邮箱地址。", yes: "允许", no: "拒绝", more: "详情（英文）" },
    id: { text: "Boleh kami memakai cookie pengukuran Google Ads untuk menghitung kunjungan dari iklan? Cookie ini tidak pernah mengirim alamat email kamu ke Google.", yes: "Izinkan", no: "Tolak", more: "Detail (EN)" },
    ar: { text: "هل تسمح لنا باستخدام ملف تعريف ارتباط قياس Google Ads لحساب الزيارات القادمة من الإعلانات؟ لا يُرسل هذا الملف بريدك الإلكتروني إلى Google مطلقاً.", yes: "سماح", no: "رفض", more: "التفاصيل (EN)" }
  }[lang === "ko" || lang === "de" || lang === "ja" || lang === "zh" || lang === "zh-cn" || lang === "id" || lang === "ar" ? lang : "en"];
  var privacy = lang === "ko" ? "/privacy/ko.html#10key-prereg" : lang === "de" ? "/privacy/de.html#10key-prereg" : "/privacy/en.html#10key-prereg";

  var bar = null;
  function hideBar() { if (bar) { bar.remove(); bar = null; } }
  function showBar() {
    if (bar) return;
    bar = document.createElement("div");
    bar.className = "tk-adsbar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", T.more);
    bar.innerHTML = '<p class="tk-adsbar-text"></p><div class="tk-adsbar-actions"><button type="button" class="tk-adsbar-no"></button><button type="button" class="tk-adsbar-yes"></button></div>';
    var p = bar.querySelector(".tk-adsbar-text");
    p.textContent = T.text + " ";
    var a = document.createElement("a");
    a.href = privacy;
    a.textContent = T.more;
    p.appendChild(a);
    bar.querySelector(".tk-adsbar-yes").textContent = T.yes;
    bar.querySelector(".tk-adsbar-no").textContent = T.no;
    bar.querySelector(".tk-adsbar-yes").addEventListener("click", function () {
      put("granted");
      blocked = false;
      hideBar();
      if (loaded) window.gtag("consent", "update", { ad_storage: "granted" });
      else load(true);
    });
    bar.querySelector(".tk-adsbar-no").addEventListener("click", function () {
      var was = get();
      put("denied");
      blocked = true;
      hideBar();
      if (loaded) window.gtag("consent", "update", { ad_storage: "denied" });
      if (was === "granted" && loaded) location.reload(); // drop the tag that already used the cookie
    });
    document.body.appendChild(bar);
  }

  window.hdAds = { conversion: send };

  document.querySelectorAll("[data-ads-settings]").forEach(function (link) {
    link.addEventListener("click", function (event) { event.preventDefault(); showBar(); });
  });

  var choice = get();
  if (choice === "granted") load(true);
  else if (choice === "denied") blocked = true;
  else { load(false); showBar(); }
})();
