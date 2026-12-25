#!/usr/bin/env python3
"""Build the English, German, Japanese, Simplified Chinese, and Indonesian home pages from the Korean one.

index.html (Korean) is the source of the home's <main>. For index_{en,de,ja,zh_cn,id}.html this script keeps each
page's own <head> (meta, Open Graph, JSON-LD, hreflang), skip link, header and footer, aligns the home's stylesheet
and script tags with the Korean page, and replaces <main> with a translated copy of the Korean one. Edit the Korean
page, then run:

    python3 scripts/build_home_pages.py

Any Korean text left in a translated <main> fails the build, so a new Korean string must get a row in TEXT first.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("en", "de", "ja", "zh-cn", "id")
LANG_FILES = {
    "en": "index_en.html",
    "de": "index_de.html",
    "ja": "index_ja.html",
    "zh-cn": "index_zh_cn.html",
    "id": "index_id.html",
}

# Korean -> (English, German, Japanese, Simplified Chinese [Mainland], Indonesian).
# Matched against whole text nodes and attribute values.
TEXT = {
    "House Duck — 딸깍 서바이벌": (
        "House Duck — 10key Survival",
        "House Duck — 10key Survival",
        "House Duck — 10key Survival",
        "House Duck — 咔哒求生",
        "House Duck — 10key Survival",
    ),
    "itch.io에서 플레이": (
        "Play on itch.io",
        "Auf itch.io spielen",
        "itch.ioでプレイ",
        "在 itch.io 游玩",
        "Main di itch.io",
    ),
    "itch.io에서 플레이 ↗": (
        "Play on itch.io ↗",
        "Auf itch.io spielen ↗",
        "itch.ioでプレイ ↗",
        "在 itch.io 游玩 ↗",
        "Main di itch.io ↗",
    ),
    "키보드 액션 ASMR": (
        "KEYBOARD ACTION ASMR",
        "TASTATUR-ACTION ASMR",
        "キーボードアクションASMR",
        "机械键盘动作 ASMR",
        "AKSI KEYBOARD ASMR",
    ),
    "아래로 스크롤해서 확인해보세요! ↓": (
        "Scroll down to check it out! ↓",
        "Nach unten scrollen und ansehen! ↓",
        "下にスクロールしてチェック！ ↓",
        "往下滑看看！ ↓",
        "Gulir ke bawah untuk lihat! ↓",
    ),
    "▶ 한국어 예고편": (
        "▶ English Trailer",
        "▶ English Trailer",
        "▶ 日本語トレーラー",
        "▶ 简体中文预告",
        "▶ Trailer (EN)",
    ),
    "한국어 예고편": (
        "English Trailer",
        "English Trailer",
        "日本語トレーラー",
        "简体中文预告",
        "Trailer (EN)",
    ),
    "빠른 다운로드 사이드바": (
        "Quick download sidebar",
        "Schnell-Download-Seitenleiste",
        "クイックダウンロードサイドバー",
        "快捷下载侧栏",
        "Panel unduh cepat",
    ),
    "« 앱 받기": (
        "« GET APP",
        "« APP LADEN",
        "« アプリ",
        "« 获取应用",
        "« UNDUH",
    ),
    "다운로드 · 예고편": (
        "MOBILE · SHORTS",
        "MOBIL · SHORTS",
        "無料 · 動画",
        "下载 · 预告",
        "MOBILE · SHORTS",
    ),
    "다운로드 · 유튜브": (
        "MOBILE · DEMO",
        "MOBIL · DEMO",
        "無料 · YouTube",
        "下载 · 预告",
        "MOBILE · DEMO",
    ),
    "딸깍 서바이벌 다운로드": (
        "Download 10key Survival",
        "10key Survival herunterladen",
        "10key Survival ダウンロード",
        "下载《咔哒求生》",
        "Unduh 10key Survival",
    ),
    "✕ 닫기": (
        "✕ Close",
        "✕ Schließen",
        "✕ 閉じる",
        "✕ 关闭",
        "✕ Tutup",
    ),
    "독일 집오리 YouTube ↗": (
        "House Duck YouTube ↗",
        "House Duck YouTube ↗",
        "House Duck YouTube ↗",
        "House Duck YouTube ↗",
        "House Duck YouTube ↗",
    ),
    "무료 이벤트": (
        "FREE EVENT",
        "GRATIS-EVENT",
        "無料セール",
        "限时免费",
        "EVENT GRATIS",
    ),
    "공유": ("Share", "Teilen", "シェア", "分享", "Bagikan"),
    "3D 물리 머지": (
        "3D Physics Merge",
        "3D-Physik-Merge",
        "3D物理マージ",
        "3D 物理合成",
        "Merge Fisika 3D",
    ),
    "무료 · 광고·인앱 구매 포함": (
        "Free · Ads &amp; IAP",
        "Gratis · Werbung &amp; IAP",
        "無料 · 広告・課金あり",
        "免费 · 含广告与内购",
        "Gratis · Iklan &amp; IAP",
    ),
    "채널 보기 ↗": ("Channel ↗", "Kanal ↗", "チャンネル ↗", "频道主页 ↗", "Lihat Kanal ↗"),
    "결제·복원": ("Purchases", "Käufe", "購入・復元", "购买与恢复", "Pembelian"),
    "버그 제보": ("Bugs", "Fehler", "不具合", "问题反馈", "Bug"),
    "계정·데이터": ("Account", "Konto", "アカウント", "账号与数据", "Akun"),
    "문의하기 ↗": ("Support ↗", "Support ↗", "サポート ↗", "联系支持 ↗", "Hubungi Kami ↗"),
    "개인정보": ("Privacy", "Datenschutz", "プライバシー", "隐私政策", "Privasi"),
    "Android 무료 · iOS 유료(프로모션 변동) · 인앱·확률형 포함 ·": (
        "Android free · iOS paid (promo varies) · IAP &amp; draws ·",
        "Android gratis · iOS kostenpflichtig (Aktion vorbehalten) · IAP ·",
        "Android無料 · iOS有料（セール変動）· 課金・抽選あり ·",
        "Android 免费 · iOS 付费（活动期间变动）· 含内购与随机道具 ·",
        "Android gratis · iOS berbayar (promo bervariasi) · IAP &amp; gacha ·",
    ),
    "PC 브라우저 무료 데모 (10KEY Lv 8 · 레이싱 하루 5판) ·": (
        "Free PC browser demo (10KEY Lv 1–8 · Racing 5 runs/day) ·",
        "Kostenlose PC-Browser-Demo (10KEY Lv 1–8 · Racing 5 Läufe/Tag) ·",
        "PCブラウザ無料デモ（10KEY Lv8・レーシング1日5回）・",
        "PC 浏览器免费试玩（10KEY Lv 1–8 · 竞速每日 5 局）·",
        "Demo browser PC gratis (10KEY Lv 1–8 · Balap 5 kali/hari) ·",
    ),
    "모바일 풀버전은 아래에서 다운로드": (
        "Full mobile app below",
        "Mobile-Vollversion weiter unten",
        "モバイル製品版は下からダウンロード",
        "手机完整版请在下方下载",
        "Unduh versi penuh mobile di bawah",
    ),
    "소개·다운로드 보기 ↓": (
        "Overview & Download ↓",
        "Infos & Download ↓",
        "詳細・ダウンロード ↓",
        "介绍与下载 ↓",
        "Info & Unduh ↓",
    ),
    "Google Play에서 다운로드": (
        "Download on Google Play",
        "Bei Google Play herunterladen",
        "Google Playでダウンロード",
        "Google Play 下载",
        "Unduh di Google Play",
    ),
    "App Store에서 다운로드": (
        "Download on the App Store",
        "Im App Store laden",
        "App Storeからダウンロード",
        "App Store 下载",
        "Unduh di App Store",
    ),
    "풀버전 무료": (
        "FULL GAME · FREE",
        "VOLLVERSION · KOSTENLOS",
        "製品版・無料",
        "完整版免费",
        "VERSI PENUH · GRATIS",
    ),
    "무료 이벤트 진행 중": (
        "FREE EVENT",
        "GRATIS-EVENT",
        "無料イベント開催中",
        "限时免费",
        "EVENT GRATIS",
    ),
    "Steam 출시 예정": (
        "Coming soon on Steam",
        "Bald auf Steam",
        "Steam 近日登場",
        "即将登陆 Steam",
        "Segera hadir di Steam",
    ),
    "2027 출시 예정": (
        "COMING SOON · 2027",
        "BALD VERFÜGBAR · 2027",
        "2027年配信予定",
        "2027 年推出",
        "SEGERA HADIR · 2027",
    ),
    "예고편 재생": ("Watch trailer", "Trailer ansehen", "トレーラー再生", "观看预告片", "Tonton trailer"),
    "딸깍 서바이벌 트레일러": (
        "10key Survival trailer",
        "10key Survival Trailer",
        "10key Survival トレーラー",
        "咔哒求生预告片",
        "Trailer 10key Survival",
    ),
    "오버클럭 과속: 점프대에서 판이 뒤집히는 장면": (
        "Overclock speeding: board flipping off a ramp",
        "Overclock-Tempo: Sprung über die Rampe",
        "オーバークロック暴走：ジャンプ台で盤面が反転するシーン",
        "超频狂飙：冲上跳台掀翻电路板",
        "Overclock ngebut: papan melompat dari ramp",
    ),
    "오버클럭 모드: 기판 위를 질주하는 장면": (
        "Overclock mode: racing across the circuit board",
        "Overclock-Modus: Rasen über die Platine",
        "オーバークロックモード：基板の上を疾走するシーン",
        "超频竞速：在 3D 电路板上全速冲刺",
        "Mode Overclock: balapan di atas papan sirkuit",
    ),
    "이 페이지를 친구에게 공유하거나 주소를 복사해요": (
        "Share this page with a friend or copy its address",
        "Diese Seite mit einem Freund teilen oder die Adresse kopieren",
        "このページを友だちにシェアするか、アドレスをコピーします",
        "把此页面分享给朋友或复制链接",
        "Bagikan halaman ini ke teman atau salin tautannya",
    ),
    "공유하기": ("Share", "Teilen", "シェア", "分享", "Bagikan"),
    "링크 복사": ("Copy link", "Link kopieren", "リンクをコピー", "复制链接", "Salin tautan"),
    "딸깍 서바이벌": ("10key Survival", "10key Survival", "10key Survival", "咔哒求生", "10key Survival"),
    "자세히 보기": ("Learn more", "Mehr erfahren", "詳しく見る", "查看详情", "Selengkapnya"),
    "확률 정보": ("Odds", "Wahrscheinlichkeiten", "確率情報", "概率公示", "Peluang"),
    "개발실 기록": ("Lab notes", "Lab Notes", "開発室ノート", "开发日记", "Catatan Dev"),
    "개발실에서 생긴 일": (
        "Inside the dev room",
        "Aus dem Entwicklungsraum",
        "開発室のできごと",
        "开发室日常",
        "Dari Ruang Dev",
    ),
    "채널에서 모두 보기 ↗": (
        "View channel ↗",
        "Zum Kanal ↗",
        "チャンネルを見る ↗",
        "查看频道 ↗",
        "Lihat kanal ↗",
    ),
    "고객지원": ("Player support", "Support", "サポート", "玩家支持", "Bantuan"),
    "막혔나요?": ("Stuck?", "Du kommst nicht weiter?", "困ったときは、", "遇到问题？", "Ada kendala?"),
    "바로 도와드릴게요.": (
        "Let’s sort it out.",
        "Wir helfen dir.",
        "ここから。",
        "马上帮你解决。",
        "Kami bantu bereskan.",
    ),
    "로그인도, 긴 양식도 없이. 필요한 도움부터 골라주세요.": (
        "No sign-in. No long forms. Start with the help you need.",
        "Ohne Anmeldung. Ohne lange Formulare. Wähle dein Anliegen.",
        "ログインも長いフォームも不要。必要なサポートを選んでください。",
        "无需登录，无需填长表，直接选择你需要的帮助。",
        "Tanpa login, tanpa formulir panjang. Pilih bantuan yang kamu butuhkan.",
    ),
    "고객지원 열기": ("Get support", "Support öffnen", "サポートを開く", "联系支持", "Buka bantuan"),
    "고객지원 주제": ("Support topics", "Support-Themen", "サポートのトピック", "支持分类", "Topik bantuan"),
    "결제·구매 복원": ("Purchases &amp; restore", "Käufe &amp; Wiederherstellung", "購入・復元", "购买与恢复", "Pembelian &amp; pemulihan"),
    "버그·플레이 문제": ("Bugs &amp; gameplay", "Fehler &amp; Spielablauf", "不具合・プレイ", "问题与游玩反馈", "Bug &amp; gameplay"),
    "계정·진행 데이터": ("Account &amp; progress", "Konto &amp; Fortschritt", "アカウント・進行", "账号与进度数据", "Akun &amp; progres"),
    "계정 삭제": ("Delete account", "Konto löschen", "アカウント削除", "注销账号", "Hapus akun"),
    "개인정보·데이터 권리 ↗": (
        "Privacy &amp; your data ↗",
        "Datenschutz &amp; deine Rechte ↗",
        "プライバシー・データの権利 ↗",
        "隐私与数据权利 ↗",
        "Privasi &amp; hak data ↗",
    ),
    "Quirky Ball 실제 플레이 영상": (
        "Quirky Ball gameplay video",
        "Quirky Ball Gameplay-Video",
        "Quirky Ballのプレイ映像",
        "Quirky Ball 实机演示",
        "Video gameplay Quirky Ball",
    ),
    "Quirky Ball 2.0 실제 플레이": (
        "Quirky Ball 2.0 gameplay",
        "Quirky Ball 2.0 Gameplay",
        "Quirky Ball 2.0のプレイ",
        "Quirky Ball 2.0 实机画面",
        "Gameplay Quirky Ball 2.0",
    ),
}
SUPPORT = {"en": "english", "de": "german", "ja": "japanese", "zh-cn": "english", "id": "english"}
YOUTUBE_TITLES = re.compile(r'(<a class="youtube-card"[^>]*>.*?</a>)', re.S)  # video titles stay as published
HANGUL = re.compile(r"[가-힣]")


def tr(text, i):
    core = text.strip()
    if not core:
        return text
    if core not in TEXT:
        return text
    return text.replace(core, TEXT[core][i])


def translate_main(main, lang, badges):
    i = LANGS.index(lang)
    keep = {}

    def stash(m):
        keep[f"\0{len(keep)}\0"] = m.group(1)
        return f"\0{len(keep) - 1}\0"
    main = YOUTUBE_TITLES.sub(stash, main)
    if badges.get("ko") and badges.get(lang):
        main = main.replace(badges["ko"], badges[lang])
    main = re.sub(r">([^<>]+)<", lambda m: ">" + tr(m.group(1), i) + "<", main)
    main = re.sub(r'\b(aria-label|alt|title|data-[a-z-]+)="([^"]*)"', lambda m: f'{m.group(1)}="{tr(m.group(2), i)}"', main)
    main = re.sub(r'<span class="hd-title-alt"[^>]*>[^<]*</span>', "", main)
    # In EN/DE/ID, 10key Survival is already in the logo — drop redundant hero sub-title; in JA/ZH-CN show localized name!
    if lang in ("en", "de", "id"):
        main = re.sub(r'\s*<p class="hd-hero-ktitle">[^<]*</p>', "", main)
    elif lang == "ja":
        main = re.sub(r'<p class="hd-hero-ktitle">[^<]*</p>', '<p class="hd-hero-ktitle">ポチサバイバー</p>', main)
    elif lang == "zh-cn":
        main = re.sub(r'<p class="hd-hero-ktitle">[^<]*</p>', '<p class="hd-hero-ktitle">咔哒求生</p>', main)
    qb_lang = lang if lang in ("en", "de", "ja") else "en"
    main = main.replace('href="quirky-ball/?lang=ko"', f'href="quirky-ball/?lang={qb_lang}"')
    tenkey_hrefs = {
        "en": "10key/index_en.html",
        "de": "10key/index_de.html?lang=de",
        "ja": "10key/index_ja.html?lang=ja",
        "zh-cn": "10key/index_zh_cn.html?lang=zh-cn",
        "id": "10key/index_id.html?lang=id",
    }
    tenkey = tenkey_hrefs[lang]
    main = main.replace('href="10key/"', f'href="{tenkey}"')
    main = main.replace('href="10key/#prereg"', f'href="{tenkey}#prereg"')
    main = main.replace('href="10key/#itch-demo"', f'href="{tenkey}#itch-demo"')
    odds_lang = {"en": "en", "de": "de", "ja": "ja", "zh-cn": "zh", "id": "en"}[lang]
    main = main.replace('href="10key/odds/ko.html"', f'href="10key/odds/{odds_lang}.html"')
    gp_badge = f'assets/store-badges/google-play-{lang}.svg' if lang in ("en", "de", "ja") else 'assets/store-badges/google-play-en.svg'
    ap_badge = f'assets/store-badges/app-store-{lang}.svg'
    main = main.replace('assets/store-badges/google-play-ko.svg', gp_badge)
    main = main.replace('assets/store-badges/app-store-ko.svg', ap_badge)
    ct_slug = lang.replace("-", "_")
    main = main.replace('data-ct="home_ko"', f'data-ct="home_{ct_slug}"')
    main = main.replace('data-ct="home_side_ko"', f'data-ct="home_side_{ct_slug}"')
    trailer_key = {"en": "en", "de": "en", "ja": "ja", "zh-cn": "zh-cn", "id": "en"}[lang]
    main = main.replace('data-tk-play-trailer="ko"', f'data-tk-play-trailer="{trailer_key}"')
    itch_hash = {"en": "", "de": "#custom-l-de", "ja": "#custom-l-ja", "zh-cn": "#custom-l-zhcn", "id": ""}.get(lang, "")
    main = main.replace("https://houseduck.itch.io/10key-survival#custom-l-ko", f"https://houseduck.itch.io/10key-survival{itch_hash}")
    shorts_id = {"en": "DLD_NYvc4oE", "de": "DLD_NYvc4oE", "ja": "f5Jjwq0-doo", "zh-cn": "WxXnBfOUdQk", "id": "DLD_NYvc4oE"}[lang]
    main = main.replace('data-side-shorts="zu7ADdtnHeA"', f'data-side-shorts="{shorts_id}"')
    # Threads quick-link pill in #games & sidebar is Korean page ONLY (owner 2026-12-25)
    main = re.sub(r'\s*<a[^>]*data-ko-only-threads[^>]*>[\s\S]*?</a>', "", main)
    # YouTube sidebar invite is ONLY shown for Korean & Japanese visitors
    if lang not in ("ko", "ja"):
        main = re.sub(r'\s*<a[^>]*data-side-yt-only="ko,ja"[^>]*>[\s\S]*?</a>', "", main)
    shot_lang = lang if lang in ("en", "de", "ja") else "en"
    main = re.sub(r'(assets/media/tenkey-itch/shot-[a-z]+)-ko\.webp', rf'\1-{shot_lang}.webp', main)
    legal_lang = lang if lang in ("en", "de", "ja") else "en"
    main = main.replace('href="quirky-ball/privacy/delete_ko.html"', f'href="quirky-ball/privacy/delete_{legal_lang}.html"')
    main = main.replace('href="privacy/ko.html"', f'href="privacy/{legal_lang}.html"')
    support_anchor = lang if lang in ("en", "de", "ja") else "en"
    main = re.sub(r'href="support/#ko-', f'href="support/#{support_anchor}-', main)
    main = main.replace('href="support/"', f'href="support/#{SUPPORT[lang]}"')
    main = main.replace(badges["ko"], badges[lang])
    for k, v in keep.items():
        main = main.replace(k, v)
    left = [line.strip()[:80] for line in YOUTUBE_TITLES.sub("", main).splitlines() if HANGUL.search(line)]
    if left:
        sys.exit(f"{lang}: untranslated Korean in <main>:\n  " + "\n  ".join(left))
    return main


def badge_block(html):
    m = re.search(r'<div class="release-actions"><a class="store-button google-play-badge"[\s\S]*?</a><a class="store-button app-store-badge"[\s\S]*?</a></div>', html)
    return m.group(0) if m else None


def home_tags(ko):
    css = re.findall(r'<link rel="stylesheet" href="assets/(?:home(?:-desk)?|share-sheet)\.css[^"]*">', ko)
    js = re.findall(r'<script src="assets/(?:home(?:-desk)?|share-sheet)\.js[^"]*" defer></script>', ko)
    return "".join(css), "".join(js)


def align_head(page, css, js):
    """Swap the old home tags (studio-home.*) or earlier home.* tags for the Korean page's current ones."""
    page = re.sub(r'<link rel="stylesheet" href="assets/(?:studio-home|home-desk|studio-music)\.css[^"]*">\s*', "", page)
    page = re.sub(r'<script src="assets/(?:studio-home|home-desk|studio-music)\.js[^"]*" defer></script>\s*', "", page)
    page = re.sub(r'<link rel="stylesheet" href="assets/(?:home|share-sheet)\.css[^"]*">', "", page)
    page = re.sub(r'<script src="assets/(?:home|share-sheet)\.js[^"]*" defer></script>', "", page)
    page = re.sub(r'<link rel="preload" href="assets/media/home/[^"]+" as="image">\s*', "", page)
    page = re.sub(r'<script src="assets/community-stats\.js[^"]*" defer></script>\s*', "", page)
    page = page.replace('<link rel="manifest" href="assets/icons/house-duck.webmanifest">', '<link rel="manifest" href="assets/icons/house-duck.webmanifest">\n  <link rel="preload" href="assets/media/home/tenkey-hero-clash.jpg" as="image">', 1)
    page = re.sub(r'<meta name="theme-color" content="[^"]+">', '<meta name="theme-color" content="#08090c">', page)
    brand_css = re.search(r'<link rel="stylesheet" href="assets/brand-site\.css[^"]*">', page).group(0)
    brand_js = re.search(r'<script src="assets/brand-site\.js[^"]*" defer></script>', page).group(0)
    page = page.replace(brand_css, brand_css + css, 1).replace(brand_js, brand_js + js, 1)
    return page


def main():
    ko = (ROOT / "index.html").read_text(encoding="utf-8")
    ko_main = ko[ko.index("<main"):ko.index("</main>") + len("</main>")]
    ko_body = re.search(r"<body[^>]*>", ko).group(0)
    badges = {"ko": badge_block(ko_main)}
    stored = json.loads((ROOT / "scripts" / "home_store_badges.json").read_text(encoding="utf-8"))
    for lang in LANGS:
        badges[lang] = stored[lang]
    css, js = home_tags(ko)
    for lang in LANGS:
        path = ROOT / LANG_FILES[lang]
        page = align_head(path.read_text(encoding="utf-8"), css, js)
        page = re.sub(r"<body[^>]*>", ko_body, page, count=1)
        page = page[:page.index("<main")] + translate_main(ko_main, lang, badges) + page[page.index("</main>") + len("</main>"):]
        page = re.sub(r'\s*<nav class="section-rail"[\s\S]*?</nav>', "", page)
        path.write_text(page, encoding="utf-8")
        print("built", path.name)


if __name__ == "__main__":
    main()
