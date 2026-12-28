#!/usr/bin/env python3
"""Build all seven localized 10key Survival detail pages (ko, en, de, ja, zh, zh-cn, id) cleanly.

Preserves every page's exact <head> SEO metadata, Open Graph tags, JSON-LD, while synchronizing
hreflang alternates, browser language router, and the v5 minimal layout:
  - Fixed header matching houseduck.in (transparent over hero, expandable <details class="language-picker">, NO download CTA)
  - Act I: Identical 4.5s CRT boot opening choreography (mono->color clash loop, Robot icon + white speech bubble, early fast-forward)
  - Act II: Left CRT monitor (official #FA5C5C itch.io keycap) + Stores (rainbow loop + external link badge) | Right Click-to-Play Multi-Language Trailer Shorts Player (zero TEASER badge, zero GIFs)
  - Footer: High-contrast visible Terms, Privacy Policy, Odds, Impressum, Licenses, Support
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

YT_SVG = '<svg class="hd-brand-ico hd-ico-yt" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="#FF0033" d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.56 9.38.56 9.38.56s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8z"/><path fill="#fff" d="M9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>'
THREADS_SVG = '<svg class="hd-brand-ico hd-ico-threads" viewBox="0 0 192 192" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M141.537 88.988a66.667 66.667 0 0 0-2.518-1.143c-1.482-27.307-16.403-42.94-41.457-43.1h-.34c-14.986 0-27.449 6.396-35.12 18.036l13.779 9.452c5.73-8.695 14.724-10.548 21.348-10.548h.229c8.249.053 14.474 2.452 18.503 7.129 2.932 3.405 4.893 8.111 5.864 14.05-7.314-1.243-15.224-1.626-23.68-1.14-23.82 1.371-39.134 15.264-38.105 34.568.522 9.792 5.4 18.216 13.735 23.719 7.047 4.652 16.124 6.927 25.557 6.412 12.458-.683 22.231-5.436 29.049-14.127 5.178-6.6 8.453-15.153 9.899-25.93 5.937 3.583 10.337 8.298 12.767 13.966 4.132 9.635 4.373 25.468-8.546 38.376-11.319 11.308-24.925 16.2-45.488 16.351-22.809-.169-40.06-7.484-51.275-21.742C35.236 139.966 29.808 120.682 29.605 96c.203-24.682 5.63-43.966 16.133-57.317C56.954 24.425 74.204 17.11 97.013 16.94c22.975.17 40.526 7.52 52.171 21.847 5.71 7.026 10.015 15.86 12.853 26.162l16.147-4.308c-3.44-12.68-8.853-23.606-16.219-32.668C147.036 9.607 125.202.195 97.07 0h-.113C68.882.195 47.292 9.643 32.788 28.08 19.882 44.485 13.224 67.315 13.001 95.932L13 96v.067c.224 28.617 6.882 51.447 19.788 67.854C47.292 182.358 68.882 191.806 96.957 192h.113c24.96-.173 42.554-6.708 57.048-21.19 18.963-18.944 18.392-42.691 12.142-57.27-4.484-10.454-13.033-18.945-24.723-24.552zm-43.091 40.919c-10.44.588-21.286-4.098-21.82-14.135-.397-7.442 5.296-15.746 22.461-16.735 1.966-.113 3.895-.169 5.79-.169 6.235 0 12.068.606 17.371 1.765-1.978 24.702-13.58 28.713-23.802 29.274z"/></svg>'
IG_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>'
ITCH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.13 1.338C2.08 1.96.02 4.328 0 4.95v1.03c0 1.303 1.22 2.45 2.325 2.45 1.33 0 2.436-1.102 2.436-2.41 0 1.308 1.07 2.41 2.4 2.41 1.328 0 2.362-1.102 2.362-2.41 0 1.308 1.137 2.41 2.466 2.41h.024c1.33 0 2.466-1.102 2.466-2.41 0 1.308 1.034 2.41 2.363 2.41 1.33 0 2.4-1.102 2.4-2.41 0 1.308 1.106 2.41 2.435 2.41C22.78 8.43 24 7.282 24 5.98V4.95c-.02-.62-2.082-2.99-3.13-3.612-3.253-.114-5.508-.134-8.87-.133-3.362 0-7.945.053-8.87.133zm6.376 6.477a2.74 2.74 0 0 1-.468.602c-.5.49-1.19.795-1.947.795a2.786 2.786 0 0 1-1.95-.795c-.182-.178-.32-.37-.446-.59-.127.222-.303.412-.486.59a2.788 2.788 0 0 1-1.95.795c-.092 0-.187-.025-.264-.052-.107 1.113-.152 2.175-.168 2.95v.005l-.006 1.167c.02 2.334-.23 7.564 1.03 8.85 1.952.454 5.545.662 9.15.663 3.605 0 7.198-.21 9.15-.664 1.26-1.284 1.01-6.514 1.03-8.848l-.006-1.167v-.004c-.016-.776-.06-1.838-.168-2.951-.077.027-.172.052-.263.052a2.788 2.788 0 0 1-1.95-.795c-.184-.178-.36-.368-.486-.59-.127.22-.265.412-.447.59a2.786 2.786 0 0 1-1.95.794c-.756 0-1.446-.304-1.946-.794a2.74 2.74 0 0 1-.469-.602 2.78 2.78 0 0 1-.49.602 2.786 2.786 0 0 1-1.95.794h-.12a2.786 2.786 0 0 1-1.95-.794 2.78 2.78 0 0 1-.49-.602zm-.448 2.576c.794 0 1.503.001 2.382.93h1.12c.879-.93 1.588-.93 2.382-.93 1.258 0 2.362 1.06 2.362 2.362 0 .454-.12.9-.356 1.298l.95 3.694c.233.903-.043 1.883-.912 2.132-.868.248-1.693-.18-2.062-1.014l-.932-2.094c-.787.12-1.565.174-2.062.174-.497 0-1.275-.054-2.062-.174l-.932 2.094c-.37.834-1.194 1.262-2.062 1.014-.869-.25-1.145-1.23-.912-2.132l.95-3.694a2.473 2.473 0 0 1-.356-1.298c0-1.302 1.104-2.362 2.362-2.362zm2.942 2.323l-1.95 2.043h1.16v1.696h1.58v-1.696h1.16l-1.95-2.043z"/></svg>'
STEAM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.98 0a12 12 0 0 0-11.9 10.67l6.43 2.66a3.43 3.43 0 0 1 1.94-.6c.06 0 .13 0 .19.01l2.86-4.14v-.06a4.58 4.58 0 1 1 4.58 4.58h-.11l-4.08 2.91v.14a3.44 3.44 0 0 1-6.82.68L.46 14.9A12 12 0 1 0 11.98 0z"/></svg>'

TENKEY_ROUTER_SCRIPT = (
    '<script>/* 10key language routing (owner 2026-12-27): ?lang=ko|en|de|ja|zh|zh-cn|id|ar picks the page; '
    'without it the browser language does (Traditional Chinese zh-TW/HK/MO/Hant -> zh, Simplified Chinese zh-CN/SG/Hans -> zh-cn, '
    'Indonesian id/in -> id, Arabic ar -> ar, Japanese, German, Korean; everything else English). */'
    'try{var q=new URLSearchParams(location.search),r=String(q.get("lang")||"").toLowerCase().replace(/_/g,"-"),'
    'h=location.pathname.split("/").pop()||"index.html",'
    'P={ko:"index.html",en:"index_en.html",de:"index_de.html",ja:"index_ja.html",zh:"index_zh.html","zh-cn":"index_zh_cn.html",id:"index_id.html",ar:"index_ar.html"};'
    'var l=/^zh-(cn|sg|hans)/.test(r)?"zh-cn":/^zh-(tw|hk|mo|hant)/.test(r)?"zh":r==="in"?"id":r;'
    'if(!l&&/bot|crawl|spider|slurp|inspectiontool|lighthouse|yeti|facebookexternalhit/i.test(navigator.userAgent||""))l="-";'
    'if(!l){var n=String(navigator.language||"").toLowerCase().replace(/_/g,"-");'
    'l=n.indexOf("ko")===0?"ko":/^zh-(tw|hk|mo|hant)/.test(n)?"zh":/^zh(?:-|$)/.test(n)?"zh-cn":/^(?:id|in)(?:-|$)/.test(n)?"id":n.indexOf("ar")===0?"ar":n.indexOf("ja")===0?"ja":n.indexOf("de")===0?"de":"en";}'
    'if(P[l]&&P[l]!==h)location.replace(P[l]+location.search+location.hash);}catch(e){}</script>'
)

HREFLANG_BLOCK = """  <link rel="alternate" hreflang="ko" href="https://houseduck.in/10key/">
  <link rel="alternate" hreflang="en" href="https://houseduck.in/10key/index_en.html">
  <link rel="alternate" hreflang="de" href="https://houseduck.in/10key/index_de.html">
  <link rel="alternate" hreflang="ja" href="https://houseduck.in/10key/index_ja.html">
  <link rel="alternate" hreflang="zh-Hant" href="https://houseduck.in/10key/index_zh.html">
  <link rel="alternate" hreflang="zh-Hans" href="https://houseduck.in/10key/index_zh_cn.html">
  <link rel="alternate" hreflang="id" href="https://houseduck.in/10key/index_id.html">
  <link rel="alternate" hreflang="ar" href="https://houseduck.in/10key/index_ar.html">
  <link rel="alternate" hreflang="x-default" href="https://houseduck.in/10key/index_en.html">"""

PAGES = [
    {
        "file": "10key/index.html",
        "code": "ko",
        "code_label": "KO",
        "skip": "본문으로 바로가기",
        "menu_aria": "메뉴 열기",
        "nav_aria": "주요 메뉴",
        "lang_aria": "언어 선택",
        "home_href": "../?lang=ko",
        "home_aria": "House Duck 홈",
        "games_href": "../?lang=ko#games",
        "games_label": "Games",
        "press_href": "press/",
        "press_label": "프레스킷",
        "support_href": "/support/?game=tenkey&amp;lang=ko",
        "support_label": "고객지원",
        "sr_title": "10key Survival 딸깍 서바이벌",
        "ktitle": "딸깍 서바이벌",
        "sec_title": "딸깍 서바이벌",
        "pitch": "키보드 액션 ASMR",
        "bubble": "아래로 스크롤해서 확인해보세요! ↓",
        "gp_svg": "/assets/store-badges/google-play-ko.svg",
        "gp_alt": "Google Play에서 다운로드",
        "ap_svg": "/assets/store-badges/app-store-ko.svg",
        "ap_alt": "App Store에서 다운로드",
        "free_cap": "풀버전 무료",
        "event_cap": "무료 이벤트",
        "ct": "site_ko",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-ko",
        "itch_label": "itch.io에서 플레이",
        "has_threads_pill": True,
        "share_open": "공유",
        "share_copy": "링크 복사",
        "teaser_key": "ko",
        "teaser_id": "zu7ADdtnHeA",
        "teaser_label": "한국어 예고편",
        "teaser_play_cta": "▶ 클릭해서 바로 재생",
        "fine": 'Android 무료 · iOS 유료(프로모션 변동) · 인앱·확률형 포함 · <a href="odds/ko.html">확률 정보</a>',
        "footer_aria": "약관과 지원",
        "terms_href": "terms/",
        "terms_label": "이용약관",
        "privacy_href": "privacy/",
        "privacy_label": "개인정보처리방침",
        "odds_href": "odds/ko.html",
        "odds_label": "확률 정보",
        "licenses_label": "오픈소스 라이선스",
        "impressum_href": "/impressum/ko.html",
        "ai_label": "AI 정책",
        "home_foot_label": "House Duck 홈",
        "ads_label": "광고 측정 설정",
    },
    {
        "file": "10key/index_en.html",
        "code": "en",
        "code_label": "EN",
        "skip": "Skip to content",
        "menu_aria": "Open menu",
        "nav_aria": "Primary navigation",
        "lang_aria": "Language",
        "home_href": "../index_en.html?lang=en",
        "home_aria": "House Duck Home",
        "games_href": "../index_en.html?lang=en#games",
        "games_label": "Games",
        "press_href": "press/en.html",
        "press_label": "Press Kit",
        "support_href": "/support/?game=tenkey&amp;lang=en",
        "support_label": "Support",
        "sr_title": "10key Survival",
        "ktitle": "",
        "sec_title": "10key Survival",
        "pitch": "KEYBOARD ACTION ASMR",
        "bubble": "Scroll down to check it out! ↓",
        "gp_svg": "/assets/store-badges/google-play-en.svg",
        "gp_alt": "Get it on Google Play",
        "ap_svg": "/assets/store-badges/app-store-en.svg",
        "ap_alt": "Download on the App Store",
        "free_cap": "FULL GAME · FREE",
        "event_cap": "FREE EVENT",
        "ct": "site_en",
        "itch_href": "https://houseduck.itch.io/10key-survival",
        "itch_label": "Play on itch.io",
        "has_threads_pill": False,
        "share_open": "Share",
        "share_copy": "Copy link",
        "teaser_key": "de",
        "teaser_id": "yGVYVsFmOf0",
        "teaser_label": "Deutscher Trailer",
        "teaser_play_cta": "▶ Click to play",
        "fine": 'Android free · iOS paid (promo varies) · IAP &amp; draws · <a href="odds/en.html">Odds</a>',
        "footer_aria": "Terms and support",
        "terms_href": "terms/",
        "terms_label": "Terms",
        "privacy_href": "privacy/",
        "privacy_label": "Privacy Policy",
        "odds_href": "odds/en.html",
        "odds_label": "Odds",
        "licenses_label": "Open Source Licenses",
        "impressum_href": "/impressum/en.html",
        "ai_label": "AI Policy",
        "home_foot_label": "House Duck Home",
        "ads_label": "Ad measurement settings",
    },
    {
        "file": "10key/index_de.html",
        "code": "de",
        "code_label": "DE",
        "skip": "Zum Inhalt springen",
        "menu_aria": "Menü öffnen",
        "nav_aria": "Hauptnavigation",
        "lang_aria": "Sprache",
        "home_href": "../index_de.html?lang=de",
        "home_aria": "House Duck Startseite",
        "games_href": "../index_de.html?lang=de#games",
        "games_label": "Games",
        "press_href": "press/en.html",
        "press_label": "Press Kit",
        "support_href": "/support/?game=tenkey&amp;lang=de",
        "support_label": "Support",
        "sr_title": "10key Survival",
        "ktitle": "",
        "sec_title": "10key Survival",
        "pitch": "TASTATUR-ACTION ASMR",
        "bubble": "Nach unten scrollen und ansehen! ↓",
        "gp_svg": "/assets/store-badges/google-play-de.svg",
        "gp_alt": "Bei Google Play herunterladen",
        "ap_svg": "/assets/store-badges/app-store-de.svg",
        "ap_alt": "Im App Store laden",
        "free_cap": "VOLLVERSION · GRATIS",
        "event_cap": "GRATIS-EVENT",
        "ct": "site_de",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-de",
        "itch_label": "Auf itch.io spielen",
        "has_threads_pill": False,
        "share_open": "Teilen",
        "share_copy": "Link kopieren",
        "teaser_key": "de",
        "teaser_id": "yGVYVsFmOf0",
        "teaser_label": "Deutscher Trailer",
        "teaser_play_cta": "▶ Zum Abspielen klicken",
        "fine": 'Android gratis · iOS kostenpflichtig (Aktion vorbehalten) · IAP · <a href="odds/de.html">Wahrscheinlichkeiten</a>',
        "footer_aria": "Rechtliches und Support",
        "terms_href": "/10key/terms/de.html",
        "terms_label": "Nutzungsbedingungen",
        "privacy_href": "/privacy/de.html#section-13",
        "privacy_label": "Datenschutz",
        "odds_href": "odds/de.html",
        "odds_label": "Wahrscheinlichkeiten",
        "licenses_label": "Open-Source-Lizenzen",
        "impressum_href": "/impressum/de.html",
        "ai_label": "AI Policy",
        "home_foot_label": "House Duck Home",
        "ads_label": "Werbeeinstellungen",
    },
    {
        "file": "10key/index_ja.html",
        "code": "ja",
        "code_label": "JA",
        "skip": "本文へ移動",
        "menu_aria": "メニューを開く",
        "nav_aria": "メインメニュー",
        "lang_aria": "言語選択",
        "home_href": "../index_ja.html?lang=ja",
        "home_aria": "House Duck ホーム",
        "games_href": "../index_ja.html?lang=ja#games",
        "games_label": "Games",
        "press_href": "press/en.html",
        "press_label": "プレスキット",
        "support_href": "/support/?game=tenkey&amp;lang=ja",
        "support_label": "サポート",
        "sr_title": "10key Survival ポチサバイバー",
        "ktitle": "ポチサバイバー",
        "sec_title": "10key Survival",
        "pitch": "キーボードアクションASMR",
        "bubble": "下にスクロールしてチェック！ ↓",
        "gp_svg": "/assets/store-badges/google-play-ja.svg",
        "gp_alt": "Google Playで手に入れよう",
        "ap_svg": "/assets/store-badges/app-store-ja.svg",
        "ap_alt": "App Storeからダウンロード",
        "free_cap": "製品版・無料",
        "event_cap": "無料セール",
        "ct": "site_ja",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-ja",
        "itch_label": "itch.ioでプレイ",
        "has_threads_pill": False,
        "share_open": "シェア",
        "share_copy": "リンクをコピー",
        "teaser_key": "ja",
        "teaser_id": "f5Jjwq0-doo",
        "teaser_label": "日本語トレーラー",
        "teaser_play_cta": "▶ クリックして再生",
        "fine": 'Android無料 · iOS有料（セール変動）· 課金・抽選あり · <a href="odds/ja.html">確率情報</a>',
        "footer_aria": "規約とサポート",
        "terms_href": "terms/en.html",
        "terms_label": "利用規約（英語）",
        "privacy_href": "/privacy/en.html#section-13",
        "privacy_label": "プライバシーポリシー（英語）",
        "odds_href": "odds/ja.html",
        "odds_label": "提供割合",
        "licenses_label": "オープンソースライセンス",
        "impressum_href": "/impressum/ja.html",
        "ai_label": "AI Policy",
        "home_foot_label": "House Duck ホーム",
        "ads_label": "広告計測の設定",
    },
    {
        "file": "10key/index_zh.html",
        "code": "zh",
        "code_label": "繁中",
        "skip": "跳至主要內容",
        "menu_aria": "開啟選單",
        "nav_aria": "主要導覽",
        "lang_aria": "語言選擇",
        "home_href": "../index_en.html?lang=en",
        "home_aria": "House Duck 首頁",
        "games_href": "../index_en.html?lang=en#games",
        "games_label": "Games",
        "press_href": "press/en.html",
        "press_label": "媒體資料",
        "support_href": "/support/?game=tenkey&amp;lang=en",
        "support_label": "客服",
        "sr_title": "10key Survival 咔噠求生",
        "ktitle": "咔噠求生",
        "sec_title": "10key Survival",
        "pitch": "鍵盤動作 ASMR",
        "bubble": "向下捲動查看！ ↓",
        "gp_svg": "/assets/store-badges/google-play-en.svg",
        "gp_alt": "Google Play 下載",
        "ap_svg": "/assets/store-badges/app-store-zh.svg",
        "ap_alt": "App Store 下載",
        "free_cap": "完整版免費",
        "event_cap": "限時免費",
        "ct": "site_zh",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-zhtw",
        "itch_label": "在 itch.io 試玩",
        "has_threads_pill": False,
        "share_open": "分享",
        "share_copy": "複製連結",
        "teaser_key": "zh",
        "teaser_id": "_0IX_JzNKt8",
        "teaser_label": "繁體中文預告",
        "teaser_play_cta": "▶ 點擊立即播放",
        "fine": 'Android 免費 · iOS 付費（特惠浮動）· 含內購與抽獎 · <a href="odds/zh.html">機率資訊</a>',
        "footer_aria": "條款與支援",
        "terms_href": "terms/en.html",
        "terms_label": "使用條款（英文）",
        "privacy_href": "/privacy/en.html#section-13",
        "privacy_label": "隱私權政策（英文）",
        "odds_href": "odds/zh.html",
        "odds_label": "機率資訊",
        "licenses_label": "開放原始碼授權",
        "impressum_href": "/impressum/en.html",
        "ai_label": "AI Policy",
        "home_foot_label": "House Duck 首頁",
        "ads_label": "廣告衡量設定",
    },
    {
        "file": "10key/index_zh_cn.html",
        "code": "zh-cn",
        "code_label": "简中",
        "skip": "跳至正文",
        "menu_aria": "打开菜单",
        "nav_aria": "主导航",
        "lang_aria": "选择语言",
        "home_href": "../index_zh_cn.html?lang=zh-cn",
        "home_aria": "House Duck 首页",
        "games_href": "../index_zh_cn.html?lang=zh-cn#games",
        "games_label": "游戏",
        "press_href": "press/en.html",
        "press_label": "媒体资料",
        "support_href": "/support/?game=tenkey&amp;lang=en",
        "support_label": "支持",
        "sr_title": "10key Survival 咔哒求生",
        "ktitle": "咔哒求生",
        "sec_title": "咔哒求生",
        "pitch": "机械键盘动作 ASMR",
        "bubble": "往下滑看看！ ↓",
        "gp_svg": "/assets/store-badges/google-play-en.svg",
        "gp_alt": "Google Play 下载",
        "ap_svg": "/assets/store-badges/app-store-zh-cn.svg",
        "ap_alt": "App Store 下载",
        "free_cap": "完整版免费",
        "event_cap": "限时免费",
        "ct": "site_zh_cn",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-zhcn",
        "itch_label": "在 itch.io 游玩",
        "has_threads_pill": False,
        "share_open": "分享",
        "share_copy": "复制链接",
        "teaser_key": "zh-cn",
        "teaser_id": "WxXnBfOUdQk",
        "teaser_label": "简体中文预告",
        "teaser_play_cta": "▶ 点击立即播放",
        "fine": 'Android 免费 · iOS 付费（活动期间变动）· 含内购与随机道具 · <a href="odds/zh.html">概率公示</a>',
        "footer_aria": "法律条款与支持",
        "terms_href": "terms/en.html",
        "terms_label": "使用条款（英文）",
        "privacy_href": "/privacy/en.html#section-13",
        "privacy_label": "隐私政策（英文）",
        "odds_href": "odds/zh.html",
        "odds_label": "概率公示",
        "licenses_label": "开源许可",
        "impressum_href": "/impressum/en.html",
        "ai_label": "AI 政策",
        "home_foot_label": "House Duck 首页",
        "ads_label": "广告统计设置",
    },
    {
        "file": "10key/index_id.html",
        "code": "id",
        "code_label": "ID",
        "skip": "Langsung ke konten",
        "menu_aria": "Buka menu",
        "nav_aria": "Navigasi utama",
        "lang_aria": "Pilih bahasa",
        "home_href": "../index_id.html?lang=id",
        "home_aria": "Beranda House Duck",
        "games_href": "../index_id.html?lang=id#games",
        "games_label": "Game",
        "press_href": "press/en.html",
        "press_label": "Press Kit",
        "support_href": "/support/?game=tenkey&amp;lang=en",
        "support_label": "Bantuan",
        "sr_title": "10key Survival",
        "ktitle": "",
        "sec_title": "10key Survival",
        "pitch": "AKSI KEYBOARD ASMR",
        "bubble": "Gulir ke bawah untuk lihat! ↓",
        "gp_svg": "/assets/store-badges/google-play-en.svg",
        "gp_alt": "Unduh di Google Play",
        "ap_svg": "/assets/store-badges/app-store-id.svg",
        "ap_alt": "Unduh di App Store",
        "free_cap": "VERSI PENUH · GRATIS",
        "event_cap": "EVENT GRATIS",
        "ct": "site_id",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-id",
        "itch_label": "Main di itch.io",
        "has_threads_pill": False,
        "share_open": "Bagikan",
        "share_copy": "Salin tautan",
        "teaser_key": "id",
        "teaser_id": "wtph06zrAvQ",
        "teaser_label": "Trailer Bahasa Indonesia",
        "teaser_play_cta": "▶ Klik untuk putar",
        "fine": 'Android gratis · iOS berbayar (promo bervariasi) · IAP &amp; gacha · <a href="odds/en.html">Peluang</a>',
        "footer_aria": "Ketentuan dan bantuan",
        "terms_href": "terms/en.html",
        "terms_label": "Ketentuan (EN)",
        "privacy_href": "/privacy/en.html#section-13",
        "privacy_label": "Privasi (EN)",
        "odds_href": "odds/en.html",
        "odds_label": "Peluang",
        "licenses_label": "Lisensi Open Source",
        "impressum_href": "/impressum/en.html",
        "ai_label": "AI Policy",
        "home_foot_label": "Beranda House Duck",
        "ads_label": "Pengaturan iklan",
    },
    {
        "file": "10key/index_ar.html",
        "code": "ar",
        "code_label": "AR",
        "skip": "الانتقال إلى المحتوى",
        "menu_aria": "فتح القائمة",
        "nav_aria": "القائمة الرئيسية",
        "lang_aria": "اختر اللغة",
        "home_href": "../index_ar.html?lang=ar",
        "home_aria": "الرئيسية House Duck",
        "games_href": "../index_ar.html?lang=ar#games",
        "games_label": "الألعاب",
        "press_href": "press/en.html",
        "press_label": "الملف الصحفي",
        "support_href": "/support/?game=tenkey&amp;lang=en",
        "support_label": "الدعم",
        "sr_title": "10key Survival",
        "ktitle": "",
        "sec_title": "10key Survival",
        "pitch": "أكشن كيبورد ميكانيكي ASMR",
        "bubble": "انزل للأسفل واكتشف اللعبة! ↓",
        "gp_svg": "/assets/store-badges/google-play-en.svg",
        "gp_alt": "احصل عليه من Google Play",
        "ap_svg": "/assets/store-badges/app-store-ar.svg",
        "ap_alt": "نزّله من App Store",
        "free_cap": "النسخة الكاملة · مجانية",
        "event_cap": "عرض مجاني محدود",
        "ct": "site_ar",
        "itch_href": "https://houseduck.itch.io/10key-survival#custom-l-ar",
        "itch_label": "العب على itch.io",
        "has_threads_pill": False,
        "share_open": "مشاركة",
        "share_copy": "نسخ الرابط",
        "teaser_key": "ar",
        "teaser_id": "MRciUOBXxkk",
        "teaser_label": "الإعلان العربي",
        "teaser_play_cta": "▶ اضغط للتشغيل فوراً",
        "fine": 'مجانية على Android · مدفوعة على iOS (حسب العروض) · مشتريات داخل التطبيق وصناديق · <a href="odds/en.html">النسب</a>',
        "footer_aria": "الشروط والدعم",
        "terms_href": "terms/en.html",
        "terms_label": "الشروط (EN)",
        "privacy_href": "/privacy/en.html#section-13",
        "privacy_label": "الخصوصية (EN)",
        "odds_href": "odds/en.html",
        "odds_label": "النسب",
        "licenses_label": "التراخيص المفتوحة",
        "impressum_href": "/impressum/en.html",
        "ai_label": "سياسة AI",
        "home_foot_label": "الرئيسية House Duck",
        "ads_label": "إعدادات الإعلانات",
    },
]

LANG_MENU_ITEMS = [
    ("ko", "index.html?lang=ko", "ko", "ko", "한국어"),
    ("en", "index_en.html?lang=en", "en", "en", "English"),
    ("de", "index_de.html?lang=de", "de", "de", "Deutsch"),
    ("ja", "index_ja.html?lang=ja", "ja", "ja", "日本語"),
    ("zh", "index_zh.html?lang=zh", "zh-Hant", "zh-Hant", "繁體中文"),
    ("zh-cn", "index_zh_cn.html?lang=zh-cn", "zh-Hans", "zh-Hans", "简体中文"),
    ("id", "index_id.html?lang=id", "id", "id", "Bahasa Indonesia"),
    ("ar", "index_ar.html?lang=ar", "ar", "ar", "العربية"),
]


def build_lang_menu(active_code: str) -> str:
    parts = []
    for code, href, lang_attr, hreflang_attr, label in LANG_MENU_ITEMS:
        cur = ' aria-current="page"' if code == active_code else ""
        parts.append(f'<a href="{href}" lang="{lang_attr}" hreflang="{hreflang_attr}" data-lang-link="{code}"{cur}>{label}</a>')
    return "".join(parts)


def update_head(head_html: str) -> str:
    head_html = re.sub(r'<script>/\* 10key language routing[\s\S]*?</script>', TENKEY_ROUTER_SCRIPT, head_html)
    head_html = re.sub(
        r'  <link rel="alternate" hreflang="ko" href="https://houseduck\.in/10key/">[\s\S]*?<link rel="alternate" hreflang="x-default" href="https://houseduck\.in/10key/index_en\.html">',
        HREFLANG_BLOCK,
        head_html,
    )
    head_html = re.sub(r'<link rel="stylesheet" href="/assets/brand-site\.css[^"]*">', '<link rel="stylesheet" href="/assets/brand-site.css?v=20261227-ar1">', head_html)
    head_html = re.sub(r'<link rel="stylesheet" href="/assets/tenkey-minimal\.css[^"]*">', '<link rel="stylesheet" href="/assets/tenkey-minimal.css?v=20261227-ar1">', head_html)
    head_html = re.sub(r'<script src="/assets/tenkey-launch\.js[^"]*" defer></script>', '<script src="/assets/tenkey-launch.js?v=20261227-ar1" defer></script>', head_html)
    head_html = re.sub(r'<script src="/assets/tenkey-trailer-player\.js[^"]*" defer></script>', '<script src="/assets/tenkey-trailer-player.js?v=20261228-de1" defer></script>', head_html)
    head_html = re.sub(r'<script src="/assets/tenkey-page\.js[^"]*" defer></script>', '<script src="/assets/tenkey-page.js?v=20261228-de1" defer></script>', head_html)
    head_html = re.sub(r'<script src="/assets/tenkey-studio-fx\.js[^"]*" defer></script>', '<script src="/assets/tenkey-studio-fx.js?v=20261227-ar1" defer></script>', head_html)
    head_html = re.sub(r'<script src="/assets/share-sheet\.js[^"]*" defer></script>', '<script src="/assets/share-sheet.js?v=20261227-ar1" defer></script>', head_html)
    head_html = re.sub(r'\s*<script src="/assets/tenkey-detail\.js[^"]*" defer></script>', "", head_html)
    head_html = re.sub(r'<script src="/assets/tenkey-ads\.js[^"]*" defer></script>', '<script src="/assets/tenkey-detail.js?v=20261228-de1" defer></script>\n  <script src="/assets/tenkey-ads.js?v=20261227-ar1" defer></script>', head_html)
    head_html = re.sub(r'<link rel="preload" href="/assets/media/tenkey-gameplay-poster\.webp"[^>]*>', '<link rel="preload" href="/assets/media/home/tenkey-hero-clash.jpg" as="image">', head_html)
    return head_html


def render_body(p: dict) -> str:
    ktitle_html = f'\n          <p class="tkm-ktitle">{p["ktitle"]}</p>' if p["ktitle"] else ""
    threads_pill = (
        f'\n              <a class="tkm-social-pill" href="https://www.threads.com/@houseduck_germany" target="_blank" rel="noopener" aria-label="Threads">{THREADS_SVG}<span>Threads</span><span class="tkm-pill-ext" aria-hidden="true">↗</span></a>'
        if p["has_threads_pill"]
        else ""
    )
    teaser_lang_btns = "".join(
        f'<button type="button" class="tkm-teaser-lang{" is-active" if k == p["teaser_key"] else ""}" data-teaser-lang="{k}" aria-pressed="{"true" if k == p["teaser_key"] else "false"}">{lbl}</button>'
        for k, lbl in [("ko", "한국어"), ("en", "EN"), ("de", "DE"), ("ja", "日本語"), ("zh", "繁體"), ("zh-cn", "简体"), ("id", "ID"), ("ar", "العربية"), ("pt", "PT"), ("th", "ไทย")]
    )
    return f"""<body class="tk-page" data-page="tenkey" data-hd-over-hero>
  <a class="skip-link" href="#main-content">{p["skip"]}</a>
  <header class="site-header"><div class="tk-wrap header-inner">
    <a class="brand-lockup" href="{p["home_href"]}" aria-label="{p["home_aria"]}"><img class="brand-duck-image" src="/assets/house-duck-logo-96.webp" width="96" height="96" alt="" decoding="async"><img class="brand-wordmark-image" src="/assets/house-duck-wordmark-360.webp" width="360" height="84" alt="House Duck" decoding="async"></a>
    <button class="menu-button" type="button" aria-expanded="false" aria-controls="tk-site-navigation" aria-label="{p["menu_aria"]}" data-menu-button><span class="menu-button-lines" aria-hidden="true"></span></button>
    <nav class="site-nav" id="tk-site-navigation" aria-label="{p["nav_aria"]}" data-site-nav>
      <a href="https://www.youtube.com/@Sergeant_Houseduck" target="_blank" rel="noopener">{YT_SVG}<span>YouTube</span></a>
      <a href="https://www.threads.com/@houseduck_germany" target="_blank" rel="noopener">{THREADS_SVG}<span>Threads</span></a>
      <a href="{p["games_href"]}">{p["games_label"]}</a>
      <a href="{p["press_href"]}">{p["press_label"]}</a>
      <a href="{p["support_href"]}">{p["support_label"]}</a>
      <details class="language-picker"><summary aria-label="{p["lang_aria"]}">{p["code_label"]}</summary><div class="language-menu">{build_lang_menu(p["code"])}</div></details>
    </nav>
  </div></header>

  <main id="main-content">
    <div class="hd-edge-top" aria-hidden="true"></div>
    <div class="hd-edge-bot" aria-hidden="true"></div>

    <section class="tkm-intro-hero" id="studio" aria-labelledby="game-title">
      <div class="tkm-clash-bg" aria-hidden="true">
        <video class="tkm-clash-video" autoplay muted loop playsinline preload="auto" poster="/assets/media/home/tenkey-hero-clash.jpg" width="1440" height="810" aria-hidden="true"><source src="/assets/media/home/tenkey-hero-clash-loop.mp4" type="video/mp4"></video>
        <span class="tkm-clash-crt-fx"></span>
        <span class="tkm-clash-glow"></span>
      </div>
      <div class="tk-wrap tkm-intro-stage">
        <div class="tkm-intro-lockup">
          <h1 id="game-title"><span class="hd-visually-hidden">{p["sr_title"]}</span><span class="tkm-robot-anchor"><span class="tkm-speech-wrap" data-speech-cue><a class="tkm-speech-cue" href="#play">{p["bubble"]}</a></span><img class="tkm-robot-img" src="/assets/media/home/tenkey-robot-icon.png" width="242" height="257" alt="" decoding="async"></span><img class="tkm-word-img" src="/assets/media/home/tenkey-wordmark.png" width="823" height="176" alt="10key Survival" decoding="async"></h1>{ktitle_html}
          <p class="tkm-asmr">{p["pitch"]}</p>
        </div>
      </div>
    </section>

    <section class="tkm-play-sec" id="play" aria-labelledby="play-title">
      <div class="tk-wrap">
        <div class="tkm-play-grid">
          <div class="tkm-left-col">
            <h2 class="tkm-sec-title" id="play-title">{p["sec_title"]}</h2>
            <p class="tkm-sec-pitch">{p["pitch"]}</p>
            <div class="tkm-stores" data-hover-wave>
              <div class="tkm-store-item">
                <span class="tkm-dl-slot"><a class="tkm-rgb" href="https://play.google.com/store/apps/details?id=com.houseduck.tenkeysurvival" data-launch-store="android" data-ct="{p["ct"]}" target="_blank" rel="noopener" aria-label="{p["gp_alt"]}"><img src="{p["gp_svg"]}" width="155" height="46" alt="{p["gp_alt"]}" decoding="async"></a><span class="tkm-ext-chip" aria-hidden="true">↗</span></span>
                <span class="tkm-cap tkm-cap-free">{p["free_cap"]}</span>
              </div>
              <div class="tkm-store-item">
                <span class="tkm-dl-slot"><a class="tkm-rgb" href="https://apps.apple.com/app/10key-survival/id6824972492" data-launch-store="ios" data-ct="{p["ct"]}" target="_blank" rel="noopener" aria-label="{p["ap_alt"]}"><img src="{p["ap_svg"]}" width="138" height="46" alt="{p["ap_alt"]}" decoding="async"></a><span class="tkm-ext-chip" aria-hidden="true">↗</span></span>
                <span class="tkm-cap tkm-cap-event">{p["event_cap"]}</span>
              </div>
              <div class="tkm-store-item">
                <span class="tkm-steam">{STEAM_SVG}<span><small>COMING SOON</small><strong>Steam</strong></span></span>
                <span class="tkm-cap">2027</span>
              </div>
            </div>
            <div class="tkm-action-row" data-hover-wave>{threads_pill}
              <a class="tkm-social-pill tkm-social-ig" href="https://www.instagram.com/sergeant_houseduck/" target="_blank" rel="noopener" aria-label="Instagram">{IG_SVG}<span>Instagram</span><span class="tkm-pill-ext" aria-hidden="true">↗</span></a>
              <div class="hd-share-row" role="group" data-share-row hidden><button class="hd-share-key" type="button" data-share-open>{p["share_open"]}</button><button class="hd-share-key" type="button" data-share-copy>{p["share_copy"]}</button><span class="hd-share-note" role="status" aria-live="polite" data-share-status></span></div>
            </div>
            <div class="tkm-crt">
              <div class="tkm-crt-screen">
                <video class="tkm-crt-video" data-tk-video muted loop playsinline preload="none" poster="/assets/media/home/tenkey-title-poster.webp" aria-hidden="true"><source src="/assets/media/home/tenkey-title-loop.mp4" type="video/mp4"></video>
                <a class="tkm-crt-cta" href="{p["itch_href"]}" target="_blank" rel="noopener">{ITCH_SVG}<span>{p["itch_label"]}</span><span class="tkm-key-ext" aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div>

          <div class="tkm-right-col">
            <div class="tkm-teaser-card" data-tkm-teaser="{p["teaser_key"]}">
              <div class="tkm-teaser-head">
                <span class="tkm-teaser-brand">{YT_SVG}<img class="tkm-duck" src="/assets/house-duck-logo-96.webp" width="26" height="26" alt="" decoding="async"><span data-tkm-teaser-label>{p["teaser_label"]}</span></span>
              </div>
              <div class="tkm-teaser-stage" data-tkm-teaser-stage>
                <button type="button" class="tkm-teaser-play" data-tkm-teaser-play aria-label="{p["teaser_label"]}">
                  <img class="tkm-teaser-poster" src="https://i.ytimg.com/vi/{p["teaser_id"]}/maxresdefault.jpg" width="720" height="1280" alt="{p["teaser_label"]}" decoding="async">
                  <span class="tkm-teaser-play-icon" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#FF0033" d="M17.77 10.32c-.77-.32-1.2-.5-1.2-.5L18 9.06c1.84-.96 2.53-3.23 1.56-5.06s-3.24-2.53-5.07-1.56L6 6.94c-1.29.68-2.07 2.04-2 3.49.07 1.42.93 2.67 2.22 3.25.03.01 1.2.5 1.2.5L6 14.93c-1.83.97-2.53 3.24-1.56 5.07.97 1.83 3.24 2.53 5.07 1.56l8.5-4.5c1.29-.68 2.06-2.04 1.99-3.49-.07-1.42-.94-2.68-2.23-3.25z"/><path fill="#ffffff" d="M10 14.65v-5.3L15 12l-5 2.65z"/></svg></span>
                  <span class="tkm-teaser-play-cta">{p["teaser_play_cta"]}</span>
                </button>
              </div>
              <div class="tkm-teaser-langs" data-hover-wave role="group" aria-label="Trailer language">{teaser_lang_btns}</div>
            </div>
          </div>
        </div>
        <p class="tkm-fine">{p["fine"]}</p>
      </div>
    </section>
  </main>

  <footer class="tk-footer"><div class="tk-wrap tk-footer-inner">
    <div class="tkm-footer-brand">
      <div class="tkm-footer-brand-row"><img class="brand-duck-image" src="/assets/house-duck-logo-96.webp" width="96" height="96" alt="" loading="lazy" decoding="async"><img class="footer-wordmark-image" src="/assets/house-duck-wordmark-360.webp" width="360" height="84" alt="House Duck" loading="lazy" decoding="async"></div>
      <small>© <span data-current-year>2026</span> House Duck</small>
    </div>
    <ul class="tk-footer-links" aria-label="{p["footer_aria"]}">
      <li><a class="tkm-legal-pill" href="{p["terms_href"]}">{p["terms_label"]}</a></li>
      <li><a class="tkm-legal-pill" href="{p["privacy_href"]}">{p["privacy_label"]}</a></li>
      <li><a href="{p["odds_href"]}">{p["odds_label"]}</a></li>
      <li><a href="licenses/">{p["licenses_label"]}</a></li>
      <li><a href="{p["impressum_href"]}">Impressum</a></li>
      <li><a href="/ai-policy/" hreflang="en">{p["ai_label"]}</a></li>
      <li><a href="{p["support_href"]}">{p["support_label"]}</a></li>
      <li><a href="{p["press_href"]}">{p["press_label"]}</a></li>
      <li><a href="{p["home_href"]}">{p["home_foot_label"]}</a></li>
      <li><button type="button" data-ads-settings>{p["ads_label"]}</button></li>
    </ul>
  </div></footer>
</body>
</html>
"""


def main():
    for p in PAGES:
        path = ROOT / p["file"]
        raw = path.read_text(encoding="utf-8")
        head_end = raw.index("</head>") + len("</head>")
        new_head = update_head(raw[:head_end])
        path.write_text(new_head + "\n" + render_body(p), encoding="utf-8")
        print("built", p["file"])


if __name__ == "__main__":
    main()
