/* House Duck share sheet (owner 2026-11-06). One small script for every "share" key on the site.
 *
 *   <div class="hd-share-row" data-share-row hidden>
 *     <button type="button" data-share-open>Share</button>
 *     <button type="button" data-share-copy>Copy link</button>
 *     <span role="status" data-share-status></span>
 *   </div>
 *
 * Share key: the phone's own share sheet with the picture + text + link when the browser can send files, else text + link,
 * else this page's own sheet (X, Threads, copy text and link, save the picture, the phone share key when there is one).
 * In the KakaoTalk / Instagram / Facebook in-app browsers the sheet opens first with "copy" in front and a long-press hint
 * on the picture. KakaoTalk share (owner 2026-11-08): Korean pages only, a "카카오톡으로 공유" key in the row and in the sheet,
 * through Kakao's own JavaScript SDK. The SDK is fetched from Kakao's CDN (pinned version + integrity hash) only when the visitor
 * reaches for it (hover / touch / focus on that key, or the sheet opening), never at page load. No key set, or the SDK fails to
 * load: the Kakao key is not there / goes away and the sheet opens instead. The row stays hidden until this script runs, so no key
 * is ever dead. */
(function () {
  "use strict";
  /* Kakao app "딸깍 서바이벌": its JavaScript key (developers.kakao.com > 앱 > 플랫폼 키 > JavaScript 키). A public client key that
     Kakao accepts only from the domains registered there (houseduck.in). Empty = no KakaoTalk key anywhere. Never put the REST,
     Admin or native keys here. */
  var KAKAO_JS_KEY = "cc6a61ebc793ae6d6f4548989bd29a5c";
  var KAKAO_SDK = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js";
  var KAKAO_SRI = "sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w"; // from Kakao's download page for 2.8.4
  var ORIGIN = "https://houseduck.in";
  var RAW_LANG = String(document.documentElement.lang || "en").toLowerCase().trim();
  var LANG = /^zh-(cn|sg|hans)/.test(RAW_LANG) ? "zh-cn" : RAW_LANG.slice(0, 2);
  var KAKAO_ON = LANG === "ko" && !!KAKAO_JS_KEY;
  var PATH = { ko: "/10key/", en: "/10key/index_en.html", de: "/10key/index_de.html", ja: "/10key/index_ja.html", zh: "/10key/index_zh.html", "zh-cn": "/10key/index_zh_cn.html", id: "/10key/index_id.html", ar: "/10key/index_ar.html" };
  var IMAGE = {};
  ["ko", "en", "de", "ja", "zh"].forEach(function (l) { IMAGE[l] = "/assets/media/share/tenkey-share-" + l + ".png?v=20261225"; });
  IMAGE["zh-cn"] = "/assets/media/share/tenkey-share-en.png?v=20261225";
  IMAGE.id = "/assets/media/share/tenkey-share-en.png?v=20261225";
  IMAGE.ar = "/assets/media/share/tenkey-share-en.png?v=20261225";
  var STR = {
    ko: { title: "공유하기", intro: "딸깍 서바이벌을 친구에게 알려 주세요.", phone: "휴대폰 공유창", x: "X에 올리기", threads: "Threads에 올리기", copyAll: "글과 링크 복사", copyLink: "링크 복사", save: "그림 저장", hint: "그림을 길게 눌러 저장하세요.", inapp: "이 앱 안에서는 복사가 가장 확실해요. 복사한 뒤 카카오톡이나 인스타그램에 붙여 넣으세요.", copied: "복사됨", copiedMsg: "복사했어요.", fail: "복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요.", close: "닫기", kakao: "카카오톡으로 공유", kakaoMore: "자세히 보기", imgAlt: "딸깍 서바이벌 공유 그림: 3D 키보드 위의 텐키와 마우스", text: "딸깍 서바이벌: 살아 있는 텐키가 되어 끝없는 키보드를 파고 내려가는 게임이에요. 컴퓨터에서는 무료 데모를 바로 해 볼 수 있어요!" },
    en: { title: "Share", intro: "Tell a friend about 10key Survival.", phone: "Phone share sheet", x: "Post on X", threads: "Post on Threads", copyAll: "Copy text and link", copyLink: "Copy link", save: "Save picture", hint: "Press and hold the picture to save it.", inapp: "Copying works best inside this app. Copy, then paste it into KakaoTalk or Instagram.", copied: "Copied", copiedMsg: "Copied.", fail: "Could not copy. Press and hold the address above to copy it.", close: "Close", imgAlt: "10key Survival share picture: the numpad and the mouse on a 3D keyboard", text: "10key Survival: a game where you dig down an endless keyboard as a living numpad. Play the free demo on a PC right now!" },
    de: { title: "Teilen", intro: "Erzähl einem Freund von 10key Survival.", phone: "Teilen-Menü des Handys", x: "Auf X posten", threads: "Auf Threads posten", copyAll: "Text und Link kopieren", copyLink: "Link kopieren", save: "Bild speichern", hint: "Bild lange drücken, um es zu speichern.", inapp: "In dieser App klappt Kopieren am besten. Kopieren und dann in KakaoTalk oder Instagram einfügen.", copied: "Kopiert", copiedMsg: "Kopiert.", fail: "Kopieren hat nicht geklappt. Die Adresse oben lange drücken und kopieren.", close: "Schließen", imgAlt: "10key-Survival-Teilen-Bild: der Ziffernblock und die Maus auf einer 3D-Tastatur", text: "10key Survival: Du gräbst dich als lebendiger Ziffernblock durch eine endlose Tastatur. Die Gratis-Demo läuft sofort am PC!" },
    ja: { title: "シェア", intro: "10key Survivalを友だちに教えよう。", phone: "スマホの共有メニュー", x: "Xに投稿", threads: "Threadsに投稿", copyAll: "文とリンクをコピー", copyLink: "リンクをコピー", save: "画像を保存", hint: "画像を長押しして保存してください。", inapp: "このアプリ内ではコピーが確実です。コピーして、KakaoTalkやInstagramに貼り付けてください。", copied: "コピーしました", copiedMsg: "コピーしました。", fail: "コピーできませんでした。上のアドレスを長押ししてコピーしてください。", close: "閉じる", imgAlt: "10key Survivalのシェア画像：3Dキーボードの上のテンキとマウス", text: "10key Survival：生きたテンキになって、終わりのないキーボードを掘り進むゲーム。PCなら無料デモをすぐに遊べます！" },
    zh: { title: "分享", intro: "把《咔噠求生》介紹給朋友。", phone: "手機分享選單", x: "發佈到 X", threads: "發佈到 Threads", copyAll: "複製文字與連結", copyLink: "複製連結", save: "儲存圖片", hint: "長按圖片即可儲存。", inapp: "在這個 App 內複製最穩。複製後貼到 KakaoTalk 或 Instagram。", copied: "已複製", copiedMsg: "已複製。", fail: "複製失敗。請長按上方網址手動複製。", close: "關閉", imgAlt: "《咔噠求生》分享圖片：3D 鍵盤上的數字鍵與滑鼠", text: "《咔噠求生》（10key Survival）：化身活生生的數字鍵盤，挖穿無盡的鍵盤。電腦上馬上就能免費試玩！" },
    "zh-cn": { title: "分享", intro: "把《咔哒求生》安利给朋友。", phone: "系统分享菜单", x: "发布到 X", threads: "发布到 Threads", copyAll: "复制文案与链接", copyLink: "复制链接", save: "保存图片", hint: "长按图片即可保存。", inapp: "当前应用内直接复制更稳，复制后粘贴发送即可。", copied: "已复制", copiedMsg: "已复制。", fail: "复制失败，请长按上方网址手动复制。", close: "关闭", imgAlt: "《咔哒求生》分享图：3D 键盘上的数字小键盘与鼠标", text: "《咔哒求生》（10key Survival）：化身活生生的数字小键盘，伴随真实机械键盘音效挖穿无尽键盘。电脑浏览器马上就能免费试玩！" },
    id: { title: "Bagikan", intro: "Ajak teman main 10key Survival.", phone: "Menu bagikan ponsel", x: "Bagikan ke X", threads: "Bagikan ke Threads", copyAll: "Salin teks & tautan", copyLink: "Salin tautan", save: "Simpan gambar", hint: "Tekan lama gambar untuk menyimpan.", inapp: "Salin tautan paling lancar di aplikasi ini, lalu tempel ke WhatsApp atau Instagram.", copied: "Tersalin", copiedMsg: "Tautan tersalin.", fail: "Gagal menyalin. Tekan lama alamat di atas untuk menyalin.", close: "Tutup", imgAlt: "Gambar bagikan 10key Survival: numpad dan mouse di atas keyboard 3D", text: "10key Survival: game roguelite aksi ASMR keyboard mekanik asli. Coba demo PC gratis di browser atau main versi penuh di Android & iOS!" },
    ar: { title: "مشاركة", intro: "شارك 10key Survival مع أصدقائك.", phone: "قائمة المشاركة", x: "نشر على X", threads: "نشر على Threads", copyAll: "نسخ النص والرابط", copyLink: "نسخ الرابط", save: "حفظ الصورة", hint: "اضغط مطوّلاً على الصورة لحفظها.", inapp: "النسخ أسهل داخل هذا التطبيق — انسخ الرابط ثم الصقه في واتساب أو إنستغرام.", copied: "تم النسخ", copiedMsg: "تم نسخ الرابط.", fail: "تعذر النسخ. اضغط مطوّلاً على الرابط أعلاه لنسخه.", close: "إغلاق", imgAlt: "صورة مشاركة 10key Survival: لوحة الأرقام والماوس فوق كيبورد 3D", text: "10key Survival: لعبة أكشن روغلايت بصوت كيبورد ميكانيكي ASMR حقيقي! جرّب الديمو المجاني على المتصفح أو حمّلها على أندرويد وiOS." }
  };
  var T = STR[LANG] || STR.en;
  var UA = navigator.userAgent || "";
  var IN_APP = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB/i.test(UA);
  var IS_IOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var URL_ = ORIGIN + (PATH[LANG] || PATH.en);
  var IMG_URL = IMAGE[LANG] || IMAGE.en;
  var dlg = null, opener = null, fileP = null, copyTimer = 0;
  /* the page a share sends: this 10key page, or the address a row names (data-share-url, /10key/get/, owner 2026-11-21) */
  var SHARE_URL = URL_;
  function rowUrl(node) {
    if (!node || !node.closest) return URL_;
    if (node.closest("dialog.hd-share")) return SHARE_URL;           // a key in the sheet shares what its row opened
    var row = node.closest("[data-share-row]");
    return (row && row.getAttribute("data-share-url")) || URL_;
  }
  /* KakaoTalk's own share symbol (Kakao Developers design resources: kakaotalk_sharing_btn), unmodified, owner 2026-11-21 */
  var KAKAO_ICON = "/assets/media/share/kakaotalk-share.png";
  /* the share key's icon (three linked dots), added by this script so every share row looks the same */
  var SHARE_SVG = '<svg class="hd-share-ico-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  var X_SVG = '<svg class="hd-share-item-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
  var THREADS_SVG = '<svg class="hd-share-item-ico" viewBox="0 0 192 192" fill="currentColor" aria-hidden="true" focusable="false"><path d="M141.537 88.988a66.667 66.667 0 0 0-2.518-1.143c-1.482-27.307-16.403-42.94-41.457-43.1h-.34c-14.986 0-27.449 6.396-35.12 18.036l13.779 9.452c5.73-8.695 14.724-10.548 21.348-10.548h.229c8.249.053 14.474 2.452 18.503 7.129 2.932 3.405 4.893 8.111 5.864 14.05-7.314-1.243-15.224-1.626-23.68-1.14-23.82 1.371-39.134 15.264-38.105 34.568.522 9.792 5.4 18.216 13.735 23.719 7.047 4.652 16.124 6.927 25.557 6.412 12.458-.683 22.231-5.436 29.049-14.127 5.178-6.6 8.453-15.153 9.899-25.93 5.937 3.583 10.337 8.298 12.767 13.966 4.132 9.635 4.373 25.468-8.546 38.376-11.319 11.308-24.925 16.2-45.488 16.351-22.809-.169-40.06-7.484-51.275-21.742C35.236 139.966 29.808 120.682 29.605 96c.203-24.682 5.63-43.966 16.133-57.317C56.954 24.425 74.204 17.11 97.013 16.94c22.975.17 40.526 7.52 52.171 21.847 5.71 7.026 10.015 15.86 12.853 26.162l16.147-4.308c-3.44-12.68-8.853-23.606-16.219-32.668C147.036 9.607 125.202.195 97.07 0h-.113C68.882.195 47.292 9.643 32.788 28.08 19.882 44.485 13.224 67.315 13.001 95.932L13 96v.067c.224 28.617 6.882 51.447 19.788 67.854C47.292 182.358 68.882 191.806 96.957 192h.113c24.96-.173 42.554-6.708 57.048-21.19 18.963-18.944 18.392-42.691 12.142-57.27-4.484-10.454-13.033-18.945-24.723-24.552zm-43.091 40.919c-10.44.588-21.286-4.098-21.82-14.135-.397-7.442 5.296-15.746 22.461-16.735 1.966-.113 3.895-.169 5.79-.169 6.235 0 12.068.606 17.371 1.765-1.978 24.702-13.58 28.713-23.802 29.274z"/></svg>';

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  /* the picture as a File for navigator.share; started early (hover / touch / focus) so the click itself never waits */
  function loadFile() {
    if (!fileP) {
      fileP = fetch(IMG_URL).then(function (r) { if (!r.ok) throw new Error("img"); return r.blob(); })
        .then(function (b) { return new File([b], "10key-survival.png", { type: "image/png" }); })
        .catch(function () { fileP = null; return null; });
    }
    return fileP;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = el("textarea", { readonly: "", "aria-hidden": "true", tabindex: "-1" });
    ta.value = text; ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove(); return ok;
  }

  /* a button shows "복사됨" for 2 s after a copy; a polite live region says it too */
  function flash(btn, statusEl, ok) {
    var label = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", label);
    clearTimeout(btn._t);
    if (ok) { btn.textContent = T.copied; btn.setAttribute("data-state", "copied"); }
    if (statusEl) statusEl.textContent = ok ? T.copiedMsg : T.fail;
    btn._t = setTimeout(function () { btn.textContent = label; btn.removeAttribute("data-state"); if (statusEl) statusEl.textContent = ""; }, 2000);
  }

  function payload() { return { title: document.title, text: T.text, url: SHARE_URL }; }

  function nativeShare() {
    var p = payload();
    if (!navigator.share) return Promise.reject(new Error("no-share"));
    return loadFile().then(function (file) {
      var data = { title: p.title, text: p.text, url: p.url };
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
      else if (navigator.canShare && !navigator.canShare(data)) delete data.title;
      return navigator.share(data);
    });
  }

  /* KakaoTalk: the SDK once (Kakao's CDN, integrity-checked), then Kakao.init with the JavaScript key */
  var kakaoP = null;
  function kakaoReady() { var K = window.Kakao; return !!(K && K.Share && K.isInitialized && K.isInitialized()); }
  function loadKakao() {
    if (!kakaoP) {
      kakaoP = new Promise(function (ok, no) {
        if (window.Kakao && window.Kakao.init) { ok(); return; }
        var s = el("script", { src: KAKAO_SDK, integrity: KAKAO_SRI, crossorigin: "anonymous", referrerpolicy: "strict-origin" });
        s.async = true; s.onload = ok; s.onerror = function () { no(new Error("kakao-sdk")); };
        document.head.appendChild(s);
      }).then(function () {
        var K = window.Kakao;                // Kakao.Share only exists after Kakao.init
        if (!K || !K.init) throw new Error("kakao-sdk");
        if (!K.isInitialized()) K.init(KAKAO_JS_KEY);
        if (!K.Share || !K.Share.sendDefault) throw new Error("kakao-share");
        return K;
      }).catch(function (err) { kakaoOff(); throw err; });
    }
    return kakaoP;
  }
  /* the SDK did not load or start: take every Kakao key away, so none is left that does nothing */
  function kakaoOff() {
    KAKAO_ON = false;
    document.querySelectorAll("[data-share-kakao]").forEach(function (b) { (b.closest("li") || b).remove(); });
  }
  function kakaoSend() {
    var link = { webUrl: SHARE_URL, mobileWebUrl: SHARE_URL };
    var cut = T.text.indexOf(": ");          // "딸깍 서바이벌: ..." -> title + description
    window.Kakao.Share.sendDefault({
      objectType: "feed",
      content: { title: cut > 0 ? T.text.slice(0, cut) : document.title, description: cut > 0 ? T.text.slice(cut + 2) : T.text, imageUrl: ORIGIN + IMG_URL, imageWidth: 1200, imageHeight: 630, link: link },
      buttons: [{ title: T.kakaoMore, link: link }]
    });
  }
  function shareKakao(btn) {
    SHARE_URL = rowUrl(btn);
    var go = function () { try { kakaoSend(); } catch (e) { kakaoOff(); opener = btn; openSheet(); } };
    if (kakaoReady()) go();                  // already warm: straight from the click
    else loadKakao().then(go, function () { opener = btn; openSheet(); });
  }
  function warmKakao(node) {
    ["pointerenter", "touchstart", "focus"].forEach(function (t) { node.addEventListener(t, function () { loadKakao().catch(function () {}); }, { once: true, passive: true }); });
  }
  function kakaoKey(cls) {
    var b = el("button", { type: "button", class: cls + " is-kakao", "data-share-kakao": "" });
    b.appendChild(el("img", { class: "hd-share-kakao-ico", src: KAKAO_ICON, width: "24", height: "24", alt: "" }));
    b.appendChild(document.createTextNode(T.kakao));
    b.addEventListener("click", function () { shareKakao(b); });
    warmKakao(b);
    return b;
  }

  function openFrom(btn) {
    opener = btn;
    SHARE_URL = rowUrl(btn);
    if (!IN_APP && navigator.share) {
      nativeShare().catch(function (err) {
        if (err && err.name === "AbortError") return;      // the person closed the phone's share sheet
        openSheet();
      });
    } else openSheet();
  }

  function buildSheet() {
    var d = el("dialog", { class: "hd-share", "aria-labelledby": "hd-share-title", lang: LANG });
    var head = el("div", { class: "hd-share-head" });
    head.appendChild(el("h2", { id: "hd-share-title" }, T.title));
    var x = el("button", { type: "button", class: "hd-share-x", "aria-label": T.close, "data-share-close": "" });
    x.appendChild(el("span", { "aria-hidden": "true" }));
    head.appendChild(x);
    d.appendChild(head);
    d.appendChild(el("p", { class: "hd-share-intro" }, T.intro));

    var fig = el("figure", { class: "hd-share-pic" });
    var img = el("img", { src: IMG_URL, width: "1200", height: "630", alt: T.imgAlt, decoding: "async" });
    fig.appendChild(img);
    if (IN_APP || IS_IOS) fig.appendChild(el("figcaption", {}, T.hint));
    d.appendChild(fig);
    if (IN_APP) d.appendChild(el("p", { class: "hd-share-inapp" }, T.inapp));

    var addr = el("input", { class: "hd-share-addr", type: "text", readonly: "", value: URL_, "aria-label": T.copyLink });
    addr.addEventListener("focus", function () { addr.select(); });
    d.appendChild(addr);

    var list = el("ul", { class: "hd-share-list" });
    var items = [];
    function add(key, node) { var li = el("li", { "data-k": key }); li.appendChild(node); items.push(li); }
    function btn(label, fn, cls) { var b = el("button", { type: "button", class: "hd-share-item" + (cls ? " " + cls : "") }, label); b.addEventListener("click", function () { fn(b); }); return b; }
    var p = payload();
    var status = el("p", { class: "hd-share-status", role: "status", "aria-live": "polite" });

    add("copyAll", btn(T.copyAll, function (b) { copyText(p.text + "\n" + p.url).then(function (ok) { flash(b, status, ok); if (!ok) addr.select(); }); }, "is-primary"));
    if (KAKAO_ON) add("kakao", kakaoKey("hd-share-item"));
    add("copyLink", btn(T.copyLink, function (b) { copyText(p.url).then(function (ok) { flash(b, status, ok); if (!ok) addr.select(); }); }));
    if (navigator.share) add("phone", btn(T.phone, function () { nativeShare().catch(function () {}); }));
    var ax = el("a", { class: "hd-share-item", href: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(p.text) + "&url=" + encodeURIComponent(p.url), target: "_blank", rel: "noopener noreferrer" }, T.x);
    ax.insertAdjacentHTML("afterbegin", X_SVG);
    add("x", ax);
    var at = el("a", { class: "hd-share-item", href: "https://www.threads.net/intent/post?text=" + encodeURIComponent(p.text + " " + p.url), target: "_blank", rel: "noopener noreferrer" }, T.threads);
    at.insertAdjacentHTML("afterbegin", THREADS_SVG);
    add("threads", at);
    var sv = el("a", { class: "hd-share-item", href: IMG_URL, download: "10key-survival.png" }, T.save);
    add("save", sv);

    /* in-app browsers: copy first (already first); everywhere else the phone share key leads when there is one */
    if (!IN_APP) {
      var ph = items.filter(function (li) { return li.getAttribute("data-k") === "phone"; })[0];
      if (ph) { items.splice(items.indexOf(ph), 1); items.unshift(ph); ph.firstChild.classList.add("is-primary"); }
      var ca = items.filter(function (li) { return li.getAttribute("data-k") === "copyAll"; })[0];
      if (ph && ca) ca.firstChild.classList.remove("is-primary");
    }
    items.forEach(function (li) { list.appendChild(li); });
    d.appendChild(list);
    d.appendChild(status);

    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-share-close]")) closeSheet(); });
    d.addEventListener("close", function () { if (opener && opener.focus) opener.focus(); });
    document.body.appendChild(d);
    return d;
  }

  function openSheet() {
    if (!dlg) dlg = buildSheet();
    if (KAKAO_ON) loadKakao().catch(function () {});
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    var first = dlg.querySelector(".hd-share-item"); if (first) first.focus();
  }
  function closeSheet() { if (!dlg) return; if (typeof dlg.close === "function") dlg.close(); else { dlg.removeAttribute("open"); if (opener) opener.focus(); } }

  function init() {
    var rows = document.querySelectorAll("[data-share-row]");
    if (!rows.length) return;
    rows.forEach(function (row) {
      var status = row.querySelector("[data-share-status]");
      var open = row.querySelector("[data-share-open]");
      var copy = row.querySelector("[data-share-copy]");
      if (open) {
        open.addEventListener("click", function () { openFrom(open); });
        ["pointerenter", "touchstart", "focus"].forEach(function (t) { open.addEventListener(t, function () { if (navigator.share && !IN_APP) loadFile(); }, { once: true, passive: true }); });
      }
      if (open && !open.querySelector("svg")) open.insertAdjacentHTML("afterbegin", SHARE_SVG);
      if (copy) copy.addEventListener("click", function () { copyText(rowUrl(copy)).then(function (ok) { flash(copy, status, ok); }); });
      if (KAKAO_ON && (copy || open)) (copy || open).insertAdjacentElement("afterend", kakaoKey("hd-share-key"));
      row.hidden = false;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
