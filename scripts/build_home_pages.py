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
LANGS = ("en", "de", "ja", "zh-cn", "id", "ar")
LANG_FILES = {
    "en": "index_en.html",
    "de": "index_de.html",
    "ja": "index_ja.html",
    "zh-cn": "index_zh_cn.html",
    "id": "index_id.html",
    "ar": "index_ar.html",
}

# Korean -> (English, German, Japanese, Simplified Chinese [Mainland], Indonesian, Arabic).
# Matched against whole text nodes and attribute values.
TEXT = {
    "House Duck — 딸깍 서바이벌": (
        "House Duck — 10key Survival",
        "House Duck — 10key Survival",
        "House Duck — 10key Survival",
        "House Duck — 咔哒求生",
        "House Duck — 10key Survival",
        "House Duck — 10key Survival",
    ),
    "itch.io에서 플레이": (
        "Play on itch.io",
        "Auf itch.io spielen",
        "itch.ioでプレイ",
        "在 itch.io 游玩",
        "Main di itch.io",
        "العب على itch.io",
    ),
    "itch.io에서 플레이 ↗": (
        "Play on itch.io ↗",
        "Auf itch.io spielen ↗",
        "itch.ioでプレイ ↗",
        "在 itch.io 游玩 ↗",
        "Main di itch.io ↗",
        "العب على itch.io ↗",
    ),
    "키보드 액션 ASMR": (
        "KEYBOARD ACTION ASMR",
        "TASTATUR-ACTION ASMR",
        "キーボードアクションASMR",
        "机械键盘动作 ASMR",
        "AKSI KEYBOARD ASMR",
        "أكشن كيبورد ميكانيكي ASMR",
    ),
    "아래로 스크롤해서 확인해보세요! ↓": (
        "Scroll down to check it out! ↓",
        "Nach unten scrollen und ansehen! ↓",
        "下にスクロールしてチェック！ ↓",
        "往下滑看看！ ↓",
        "Gulir ke bawah untuk lihat! ↓",
        "انزل للأسفل واكتشف اللعبة! ↓",
    ),
    "▶ 한국어 예고편": (
        "▶ English Trailer",
        "▶ Deutscher Trailer",
        "▶ 日本語トレーラー",
        "▶ 简体中文预告",
        "▶ Trailer Bahasa Indonesia",
        "▶ الإعلان العربي",
    ),
    "한국어 예고편": (
        "English Trailer",
        "Deutscher Trailer",
        "日本語トレーラー",
        "简体中文预告",
        "Trailer Bahasa Indonesia",
        "الإعلان العربي",
    ),
    "▶ 클릭해서 바로 재생": (
        "▶ Click to play",
        "▶ Zum Abspielen klicken",
        "▶ クリックして再生",
        "▶ 点击立即播放",
        "▶ Klik untuk putar",
        "▶ اضغط للتشغيل فوراً",
    ),
    "공식 트레일러 · 49초": (
        "OFFICIAL TRAILER · 49 SEC",
        "OFFIZIELLER TRAILER · 49 SEK",
        "公式トレーラー · 49秒",
        "官方预告片 · 49 秒",
        "TRAILER RESMI · 49 DETIK",
        "الإعلان الرسمي · دقيقة",
    ),
    "49초 만에 보는 딸깍 서바이벌": (
        "Watch 10key Survival in 49 Seconds",
        "10key Survival in 49 Sekunden",
        "49秒でわかるポチサバイバー",
        "49 秒看懂《咔哒求生》",
        "Lihat 10key Survival dalam 49 Detik",
        "تعرّف على 10key Survival في دقيقة",
    ),
    "실제 기계식 스위치 타건 ASMR로 3D 키보드를 부수며 파고드는 액션 서바이벌. 페이지 이동 없이 여기서 바로 재생하고, 아래에서 핵심 모드를 확인하세요.": (
        "Smash through a 3D mechanical keyboard with real switch ASMR in this roguelite action survival game. Play right here with sound on, then check out the core modes below.",
        "Zertrümmere eine 3D-Tastatur mit echtem mechanischem Switch-ASMR in diesem Roguelite-Action-Survival. Direkt hier mit Ton abspielen und unten die Modi ansehen.",
        "実録メカニカル打鍵音ASMRとともに3Dキーボードを叩き割るアクションサバイバル。別ページに飛ばずここで即再生、下の主要モードもそのままチェック。",
        "伴随真实机械键盘实录音效，敲碎 3D 键帽一路向下突围的动作肉鸽。无需跳转就在这里直接播放，下方还能直接看核心玩法。",
        "Hancurkan keyboard mekanik 3D dengan ASMR switch asli dalam aksi roguelite cepat. Putar langsung di sini dengan suara nyala, lalu cek mode utamanya di bawah.",
        "حطّم لوحة مفاتيح ميكانيكية 3D مع صوت سويتش ASMR مسجّل واقعياً في لعبة أكشن روغلايت سريعة. شغّل الإعلان هنا مباشرة بالصوت وتعرّف على الأوضاع الأساسية بالأسفل.",
    ),
    "딸깍 서바이벌 핵심 특징": (
        "10key Survival highlights",
        "10key Survival Highlights",
        "ポチサバイバーの特徴",
        "咔哒求生核心亮点",
        "Fitur utama 10key Survival",
        "أبرز مميزات 10key Survival",
    ),
    "실제 타건음 ASMR": (
        "Real mechanical switch ASMR",
        "Echtes mechanisches Switch-ASMR",
        "実録メカニカル打鍵音ASMR",
        "真实机械轴体实录 ASMR",
        "ASMR switch mekanik asli",
        "صوت كيبورد ميكانيكي ASMR حقيقي",
    ),
    "키캡을 깰 때마다 터지는 청축·리니어 기계식 사운드": (
        "Tactile blue and linear switch sounds on every smashed keycap",
        "Knackiger Clicky- und Linear-Sound bei jeder zertrümmerten Taste",
        "キーキャップを割るたびに響く青軸・リニアのリアル打鍵音",
        "每次敲碎键帽都伴随清脆青轴与线性轴实录音效",
        "Suara clicky dan linear asli tiap kali keycap hancur",
        "صوت سويتشات زرقاء وخطية مسجّلة واقعياً مع كل مفتاح تحطّمه",
    ),
    "3D 키보드 · 스킬 3택": (
        "3D keyboard · 1-of-3 skills",
        "3D-Tastatur · 1-aus-3-Skills",
        "3Dキーボード · スキル3択",
        "3D 键盘 · 升级技能三选一",
        "Keyboard 3D · Pilih 1 dari 3 skill",
        "كيبورد 3D · اختر بطاقة من 3",
    ),
    "레벨업마다 빌드를 짜고 NUM LOCK 우리를 돌파": (
        "Build synergies on every level-up and crack NUM LOCK cages",
        "Stelle bei jedem Level-Up Builds zusammen und knacke NUM-LOCK-Käfige",
        "レベルアップごとにビルドを組み、NUM LOCKの檻を突破",
        "每次升级构筑强力流派，打穿 NUM LOCK 牢笼触发狂热",
        "Racik build tiap naik level dan jebol kurungan NUM LOCK",
        "اصنع توليفتك مع كل ترقية مستوى واكسر قفص NUM LOCK",
    ),
    "모바일 풀버전 · PC 체험": (
        "Full mobile app · Free PC demo",
        "Mobile-Vollversion · PC-Demo gratis",
        "モバイル製品版 · PCブラウザ体験",
        "手机完整版 · PC 网页免费试玩",
        "Versi penuh mobile · Demo PC gratis",
        "نسخة جوال كاملة · ديمو PC مجاني",
    ),
    "iOS·Android 정식 출시, PC는 브라우저에서 바로 체험": (
        "Out now on iOS &amp; Android, plus an instant free PC demo on itch.io",
        "Jetzt für iOS &amp; Android, plus kostenlose Browser-Demo auf itch.io",
        "iOS・Android配信中、PCはブラウザからそのまま無料体験",
        "现已登陆 iOS / Android，PC 打开浏览器即可免费试玩",
        "Tersedia di iOS &amp; Android, plus demo browser PC gratis di itch.io",
        "متوفرة الآن على iOS وAndroid، مع ديمو فوري مجاني للمتصفح على itch.io",
    ),
    "딸깍 서바이벌 게임 모드": (
        "10key Survival game modes",
        "10key Survival Spielmodi",
        "ポチサバイバーのゲームモード",
        "咔哒求生游戏模式",
        "Mode permainan 10key Survival",
        "أوضاع لعب 10key Survival",
    ),
    "10KEY 모드 플레이": (
        "10KEY Mode gameplay",
        "10KEY-Modus Gameplay",
        "10KEYモードプレイ映像",
        "10KEY 模式实机画面",
        "Gameplay Mode 10KEY",
        "لقطة لعب وضع 10KEY",
    ),
    "체험판 LV 1–8 · 정식판 LV 30+": (
        "DEMO LV 1–8 · FULL LV 30+",
        "DEMO LV 1–8 · VOLL LV 30+",
        "体験版 LV 1〜8 · 製品版 LV 30+",
        "试玩 LV 1–8 · 完整版 LV 30+",
        "DEMO LV 1–8 · PENUH LV 30+",
        "الديمو LV 1–8 · الكاملة LV 30+",
    ),
    "10KEY 모드": (
        "10KEY Mode",
        "10KEY-Modus",
        "10KEYモード",
        "10KEY 模式",
        "Mode 10KEY",
        "وضع 10KEY",
    ),
    "3D 키캡을 부수고 레벨업 스킬 3택을 고르세요. NUM LOCK 우리를 깨면 황금 피버가 터집니다.": (
        "Smash 3D keycaps, pick 1-of-3 skills, and crack NUM LOCK cages for Golden Fever.",
        "Zertrümmere 3D-Tastenkappen, wähle 1 von 3 Skills und knacke NUM-LOCK-Käfige für das Goldfieber.",
        "3Dキーキャップを割りながらスキルを3択。NUM LOCKの檻を砕くと黄金フィーバーが始まります。",
        "砸碎 3D 键帽、升级三选一技能，打穿 NUM LOCK 牢笼触发黄金狂热。",
        "Hancurkan keycap 3D, pilih 1 dari 3 skill, dan jebol kurungan NUM LOCK untuk Demam Emas.",
        "حطّم أغطية المفاتيح 3D، اختر مهارة من ثلاث، واكسر قفص NUM LOCK لإطلاق الحمّى الذهبية.",
    ),
    "오버클럭 레이싱 플레이": (
        "Overclock Racing gameplay",
        "Overclock-Rennen Gameplay",
        "オーバークロックレースプレイ映像",
        "超频竞速实机画面",
        "Gameplay Overclock Racing",
        "لقطة لعب سباق Overclock",
    ),
    "PC 체험판 하루 5판": (
        "FREE PC DEMO · 5 RUNS/DAY",
        "PC-DEMO · 5 LÄUFE/TAG",
        "PC体験版 1日5回",
        "PC 试玩每日 5 局",
        "DEMO PC · 5 KALI/HARI",
        "ديمو PC · 5 سباقات يومياً",
    ),
    "오버클럭 레이싱": (
        "Overclock Racing",
        "Overclock-Rennen",
        "オーバークロックレース",
        "超频竞速",
        "Overclock Racing",
        "سباق Overclock",
    ),
    "기판 트랙에서 드리프트로 충전하고 오버클럭 터보로 질주하세요. 레이저로 앞길을 뚫습니다.": (
        "Drift across the PCB track to charge, slam Overclock turbo, and clear the lane with lasers.",
        "Drifte über die Platine zum Aufladen, zünde den Overclock-Turbo und räume per Laser frei.",
        "基板トラックでドリフト充電してオーバークロック加速。レーザーで敵を吹き飛ばしながら駆け抜けます。",
        "在电路板赛道漂移蓄力，开启超频加速狂飙，用激光横扫前方障碍。",
        "Drift di lintasan PCB untuk isi daya, gas turbo Overclock, dan tembak laser pembersih jalan.",
        "انجرف على مضمار الدوائر لشحن الطاقة، شغّل تيربو Overclock، وافتح الطريق بالليزر.",
    ),
    "마우스모드와 강화 플레이": (
        "Mouse Mode &amp; Upgrades gameplay",
        "Maus-Modus &amp; Upgrades Gameplay",
        "マウスモード・強化プレイ映像",
        "鼠标模式与强化实机画面",
        "Gameplay Mode Mouse &amp; Upgrade",
        "لقطة لعب وضع الماوس والترقيات",
    ),
    "정식판 · 작업대·모듈": (
        "FULL APP · WORKBENCH &amp; MODULES",
        "VOLLVERSION · WERKBANK &amp; MODULE",
        "製品版 · 作業台＆モジュール",
        "完整版 · 工作台与模块",
        "VERSI PENUH · UPGRADE &amp; MODUL",
        "النسخة الكاملة · الترقيات والوحدات",
    ),
    "마우스모드 · 강화": (
        "Mouse Mode &amp; Upgrades",
        "Maus-Modus &amp; Upgrades",
        "マウスモード・強化",
        "鼠标模式 · 强化",
        "Mode Mouse &amp; Upgrade",
        "وضع الماوس · الترقيات",
    ),
    "붉은 곡면 기판 위에서 마우스로 질주하고, 작업대 강화와 희귀 모듈 뽑기로 3D 로봇까지 성장합니다.": (
        "Race as the mouse on a crimson curved PCB, upgrade at the workbench, and unbox rare modules up to 3D Robot.",
        "Rase als Maus über die rote Platine, werte an der Werkbank auf und ziehe seltene Module bis zum 3D-Roboter.",
        "真っ赤な曲面基板をマウス側で疾走。作業台強化とレアモジュール開封で3Dロボ変形まで成長します。",
        "操控鼠标冲上暗红曲面主板，在工作台强化并抽取稀有模块，一路进化至 3D 机器人。",
        "Main sebagai mouse di PCB merah lengkung, upgrade di meja kerja, dan buka modul langka sampai jadi Robot 3D.",
        "انطلق بالماوس فوق لوحة دوائر حمراء منحنية، طوّر قطعك وافتح الصناديق النادرة حتى تتحول لروبوت 3D.",
    ),
    "빠른 다운로드 사이드바": (
        "Quick download sidebar",
        "Schnell-Download-Seitenleiste",
        "クイックダウンロードサイドバー",
        "快捷下载侧栏",
        "Panel unduh cepat",
        "لوحة التحميل السريع",
    ),
    "« 앱 받기": (
        "« GET APP",
        "« APP LADEN",
        "« アプリ",
        "« 获取应用",
        "« UNDUH",
        "« تحميل",
    ),
    "다운로드 · 예고편": (
        "MOBILE · SHORTS",
        "MOBIL · SHORTS",
        "無料 · 動画",
        "下载 · 预告",
        "MOBILE · SHORTS",
        "جوال · إعلان",
    ),
    "다운로드 · 유튜브": (
        "MOBILE · DEMO",
        "MOBIL · DEMO",
        "無料 · YouTube",
        "下载 · 预告",
        "MOBILE · DEMO",
        "جوال · ديمو",
    ),
    "딸깍 서바이벌 다운로드": (
        "Download 10key Survival",
        "10key Survival herunterladen",
        "10key Survival ダウンロード",
        "下载《咔哒求生》",
        "Unduh 10key Survival",
        "تحميل 10key Survival",
    ),
    "✕ 닫기": (
        "✕ Close",
        "✕ Schließen",
        "✕ 閉じる",
        "✕ 关闭",
        "✕ Tutup",
        "✕ إغلاق",
    ),
    "독일 집오리 YouTube ↗": (
        "House Duck YouTube ↗",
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
        "عرض مجاني محدود",
    ),
    "공유": ("Share", "Teilen", "シェア", "分享", "Bagikan", "مشاركة"),
    "3D 물리 머지": (
        "3D Physics Merge",
        "3D-Physik-Merge",
        "3D物理マージ",
        "3D 物理合成",
        "Merge Fisika 3D",
        "دمج فيزيائي 3D",
    ),
    "무료 · 광고·인앱 구매 포함": (
        "Free · Ads &amp; IAP",
        "Gratis · Werbung &amp; IAP",
        "無料 · 広告・課金あり",
        "免费 · 含广告与内购",
        "Gratis · Iklan &amp; IAP",
        "مجانية · إعلانات ومشتريات",
    ),
    "채널 보기 ↗": ("Channel ↗", "Kanal ↗", "チャンネル ↗", "频道主页 ↗", "Lihat Kanal ↗", "القناة ↗"),
    "결제·복원": ("Purchases", "Käufe", "購入・復元", "购买与恢复", "Pembelian", "المشتريات"),
    "버그 제보": ("Bugs", "Fehler", "不具合", "问题反馈", "Bug", "الأخطاء"),
    "계정·데이터": ("Account", "Konto", "アカウント", "账号与数据", "Akun", "الحساب"),
    "문의하기 ↗": ("Support ↗", "Support ↗", "サポート ↗", "联系支持 ↗", "Hubungi Kami ↗", "تواصل معنا ↗"),
    "개인정보": ("Privacy", "Datenschutz", "プライバシー", "隐私政策", "Privasi", "الخصوصية"),
    "Android 무료 · iOS 유료(프로모션 변동) · 인앱·확률형 포함 ·": (
        "Android free · iOS paid (promo varies) · IAP &amp; draws ·",
        "Android gratis · iOS kostenpflichtig (Aktion vorbehalten) · IAP ·",
        "Android無料 · iOS有料（セール変動）· 課金・抽選あり ·",
        "Android 免费 · iOS 付费（活动期间变动）· 含内购与随机道具 ·",
        "Android gratis · iOS berbayar (promo bervariasi) · IAP &amp; gacha ·",
        "مجانية على Android · مدفوعة على iOS (حسب العروض) · مشتريات وصناديق ·",
    ),
    "PC 브라우저 무료 데모 (10KEY Lv 8 · 레이싱 하루 5판) ·": (
        "Free PC browser demo (10KEY Lv 1–8 · Racing 5 runs/day) ·",
        "Kostenlose PC-Browser-Demo (10KEY Lv 1–8 · Racing 5 Läufe/Tag) ·",
        "PCブラウザ無料デモ（10KEY Lv8・レーシング1日5回）・",
        "PC 浏览器免费试玩（10KEY Lv 1–8 · 竞速每日 5 局）·",
        "Demo browser PC gratis (10KEY Lv 1–8 · Balap 5 kali/hari) ·",
        "ديمو PC مجاني في المتصفح (10KEY Lv 1–8 · 5 سباقات يومياً) ·",
    ),
    "모바일 풀버전은 아래에서 다운로드": (
        "Full mobile app below",
        "Mobile-Vollversion weiter unten",
        "モバイル製品版は下からダウンロード",
        "手机完整版请在下方下载",
        "Unduh versi penuh mobile di bawah",
        "حمّل نسخة الجوال الكاملة بالأسفل",
    ),
    "소개·다운로드 보기 ↓": (
        "Overview & Download ↓",
        "Infos & Download ↓",
        "詳細・ダウンロード ↓",
        "介绍与下载 ↓",
        "Info & Unduh ↓",
        "التفاصيل والتحميل ↓",
    ),
    "Google Play에서 다운로드": (
        "Download on Google Play",
        "Bei Google Play herunterladen",
        "Google Playでダウンロード",
        "Google Play 下载",
        "Unduh di Google Play",
        "احصل عليه من Google Play",
    ),
    "App Store에서 다운로드": (
        "Download on the App Store",
        "Im App Store laden",
        "App Storeからダウンロード",
        "App Store 下载",
        "Unduh di App Store",
        "نزّله من App Store",
    ),
    "풀버전 무료": (
        "FULL GAME · FREE",
        "VOLLVERSION · KOSTENLOS",
        "製品版・無料",
        "完整版免费",
        "VERSI PENUH · GRATIS",
        "النسخة الكاملة · مجانية",
    ),
    "무료 이벤트 진행 중": (
        "FREE EVENT",
        "GRATIS-EVENT",
        "無料イベント開催中",
        "限时免费",
        "EVENT GRATIS",
        "عرض مجاني محدود",
    ),
    "Steam 출시 예정": (
        "Coming soon on Steam",
        "Bald auf Steam",
        "Steam 近日登場",
        "即将登陆 Steam",
        "Segera hadir di Steam",
        "قريباً على Steam",
    ),
    "2027 출시 예정": (
        "COMING SOON · 2027",
        "BALD VERFÜGBAR · 2027",
        "2027年配信予定",
        "2027 年推出",
        "SEGERA HADIR · 2027",
        "قريباً · 2027",
    ),
    "예고편 재생": ("Watch trailer", "Trailer ansehen", "トレーラー再生", "观看预告片", "Tonton trailer", "شاهد الإعلان"),
    "딸깍 서바이벌 트레일러": (
        "10key Survival trailer",
        "10key Survival Trailer",
        "10key Survival トレーラー",
        "咔哒求生预告片",
        "Trailer 10key Survival",
        "إعلان 10key Survival",
    ),
    "오버클럭 과속: 점프대에서 판이 뒤집히는 장면": (
        "Overclock speeding: board flipping off a ramp",
        "Overclock-Tempo: Sprung über die Rampe",
        "オーバークロック暴走：ジャンプ台で盤面が反転するシーン",
        "超频狂飙：冲上跳台掀翻电路板",
        "Overclock ngebut: papan melompat dari ramp",
        "سرعة Overclock القصوى: القفز والانقلاب فوق المنصة",
    ),
    "오버클럭 모드: 기판 위를 질주하는 장면": (
        "Overclock mode: racing across the circuit board",
        "Overclock-Modus: Rasen über die Platine",
        "オーバークロックモード：基板の上を疾走するシーン",
        "超频竞速：在 3D 电路板上全速冲刺",
        "Mode Overclock: balapan di atas papan sirkuit",
        "وضع Overclock: سباق سريع فوق لوحة الدوائر",
    ),
    "이 페이지를 친구에게 공유하거나 주소를 복사해요": (
        "Share this page with a friend or copy its address",
        "Diese Seite mit einem Freund teilen oder die Adresse kopieren",
        "このページを友だちにシェアするか、アドレスをコピーします",
        "把此页面分享给朋友或复制链接",
        "Bagikan halaman ini ke teman atau salin tautannya",
        "شارك هذه الصفحة مع صديق أو انسخ الرابط",
    ),
    "공유하기": ("Share", "Teilen", "シェア", "分享", "Bagikan", "مشاركة"),
    "링크 복사": ("Copy link", "Link kopieren", "リンクをコピー", "复制链接", "Salin tautan", "نسخ الرابط"),
    "딸깍 서바이벌": ("10key Survival", "10key Survival", "10key Survival", "咔哒求生", "10key Survival", "10key Survival"),
    "자세히 보기": ("Learn more", "Mehr erfahren", "詳しく見る", "查看详情", "Selengkapnya", "المزيد"),
    "확률 정보": ("Odds", "Wahrscheinlichkeiten", "確率情報", "概率公示", "Peluang", "النسب"),
    "개발실 기록": ("Lab notes", "Lab Notes", "開発室ノート", "开发日记", "Catatan Dev", "يوميات التطوير"),
    "개발실에서 생긴 일": (
        "Inside the dev room",
        "Aus dem Entwicklungsraum",
        "開発室のできごと",
        "开发室日常",
        "Dari Ruang Dev",
        "من غرفة التطوير",
    ),
    "채널에서 모두 보기 ↗": (
        "View channel ↗",
        "Zum Kanal ↗",
        "チャンネルを見る ↗",
        "查看频道 ↗",
        "Lihat kanal ↗",
        "زيارة القناة ↗",
    ),
    "고객지원": ("Player support", "Support", "サポート", "玩家支持", "Bantuan", "الدعم"),
    "막혔나요?": ("Stuck?", "Du kommst nicht weiter?", "困ったときは、", "遇到问题？", "Ada kendala?", "واجهت مشكلة؟"),
    "바로 도와드릴게요.": (
        "Let’s sort it out.",
        "Wir helfen dir.",
        "ここから。",
        "马上帮你解决。",
        "Kami bantu bereskan.",
        "نساعدك فوراً.",
    ),
    "로그인도, 긴 양식도 없이. 필요한 도움부터 골라주세요.": (
        "No sign-in. No long forms. Start with the help you need.",
        "Ohne Anmeldung. Ohne lange Formulare. Wähle dein Anliegen.",
        "ログインも長いフォームも不要。必要なサポートを選んでください。",
        "无需登录，无需填长表，直接选择你需要的帮助。",
        "Tanpa login, tanpa formulir panjang. Pilih bantuan yang kamu butuhkan.",
        "بلا تسجيل دخول أو نماذج طويلة. اختر نوع المساعدة التي تحتاجها.",
    ),
    "고객지원 열기": ("Get support", "Support öffnen", "サポートを開く", "联系支持", "Buka bantuan", "طلب الدعم"),
    "고객지원 주제": ("Support topics", "Support-Themen", "サポートのトピック", "支持分类", "Topik bantuan", "مواضيع الدعم"),
    "결제·구매 복원": ("Purchases &amp; restore", "Käufe &amp; Wiederherstellung", "購入・復元", "购买与恢复", "Pembelian &amp; pemulihan", "المشتريات والاستعادة"),
    "버그·플레이 문제": ("Bugs &amp; gameplay", "Fehler &amp; Spielablauf", "不具合・プレイ", "问题与游玩反馈", "Bug &amp; gameplay", "الأخطاء واللعب"),
    "계정·진행 데이터": ("Account &amp; progress", "Konto &amp; Fortschritt", "アカウント・進行", "账号与进度数据", "Akun &amp; progres", "الحساب والتقدم"),
    "계정 삭제": ("Delete account", "Konto löschen", "アカウント削除", "注销账号", "Hapus akun", "حذف الحساب"),
    "개인정보·데이터 권리 ↗": (
        "Privacy &amp; your data ↗",
        "Datenschutz &amp; deine Rechte ↗",
        "プライバシー・データの権利 ↗",
        "隐私与数据权利 ↗",
        "Privasi &amp; hak data ↗",
        "الخصوصية وحقوق البيانات ↗",
    ),
    "Quirky Ball 실제 플레이 영상": (
        "Quirky Ball gameplay video",
        "Quirky Ball Gameplay-Video",
        "Quirky Ballのプレイ映像",
        "Quirky Ball 实机演示",
        "Video gameplay Quirky Ball",
        "فيديو لعب Quirky Ball",
    ),
    "Quirky Ball 2.0 실제 플레이": (
        "Quirky Ball 2.0 gameplay",
        "Quirky Ball 2.0 Gameplay",
        "Quirky Ball 2.0のプレイ",
        "Quirky Ball 2.0 实机画面",
        "Gameplay Quirky Ball 2.0",
        "لقطة لعب Quirky Ball 2.0",
    ),
}
SUPPORT = {"en": "english", "de": "german", "ja": "japanese", "zh-cn": "english", "id": "english", "ar": "english"}
YOUTUBE_TITLES = re.compile(r'(<a class="youtube-card"[^>]*>.*?</a>)', re.S)  # video titles stay as published
SHORTS_LANGS_BAR = re.compile(r'(<div class="hd-tk-shorts-langs"[\s\S]*?</div>)', re.S)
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
    # Localize active Shorts language button & stash autonyms so Hangul check ignores the 한국어 switcher pill
    trailer_key = {"en": "en", "de": "en", "ja": "ja", "zh-cn": "zh-cn", "id": "id", "ar": "ar"}[lang]
    def localize_shorts_bar(m):
        bar = m.group(1)
        bar = bar.replace('class="hd-tk-shorts-lang is-active" data-hd-shorts-lang="ko" aria-pressed="true"', 'class="hd-tk-shorts-lang" data-hd-shorts-lang="ko" aria-pressed="false"')
        bar = bar.replace(f'class="hd-tk-shorts-lang" data-hd-shorts-lang="{trailer_key}" aria-pressed="false"', f'class="hd-tk-shorts-lang is-active" data-hd-shorts-lang="{trailer_key}" aria-pressed="true"')
        keep[f"\0{len(keep)}\0"] = bar
        return f"\0{len(keep) - 1}\0"
    main = SHORTS_LANGS_BAR.sub(localize_shorts_bar, main)
    if badges.get("ko") and badges.get(lang):
        main = main.replace(badges["ko"], badges[lang])
    main = re.sub(r">([^<>]+)<", lambda m: ">" + tr(m.group(1), i) + "<", main)
    main = re.sub(r'\b(aria-label|alt|title|data-[a-z-]+)="([^"]*)"', lambda m: f'{m.group(1)}="{tr(m.group(2), i)}"', main)
    main = re.sub(r'<span class="hd-title-alt"[^>]*>[^<]*</span>', "", main)
    # In EN/DE/ID/AR, 10key Survival is already in the logo — drop redundant hero sub-title; in JA/ZH-CN show localized name!
    if lang in ("en", "de", "id", "ar"):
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
        "ar": "10key/index_ar.html?lang=ar",
    }
    tenkey = tenkey_hrefs[lang]
    main = main.replace('href="10key/"', f'href="{tenkey}"')
    main = main.replace('href="10key/#prereg"', f'href="{tenkey}#prereg"')
    main = main.replace('href="10key/#itch-demo"', f'href="{tenkey}#itch-demo"')
    odds_lang = {"en": "en", "de": "de", "ja": "ja", "zh-cn": "zh", "id": "en", "ar": "en"}[lang]
    main = main.replace('href="10key/odds/ko.html"', f'href="10key/odds/{odds_lang}.html"')
    gp_badge = f'assets/store-badges/google-play-{lang}.svg' if lang in ("en", "de", "ja") else 'assets/store-badges/google-play-en.svg'
    ap_badge = f'assets/store-badges/app-store-{lang}.svg'
    main = main.replace('assets/store-badges/google-play-ko.svg', gp_badge)
    main = main.replace('assets/store-badges/app-store-ko.svg', ap_badge)
    ct_slug = lang.replace("-", "_")
    main = main.replace('data-ct="home_ko"', f'data-ct="home_{ct_slug}"')
    main = main.replace('data-ct="home_side_ko"', f'data-ct="home_side_{ct_slug}"')
    trailer_key = {"en": "en", "de": "de", "ja": "ja", "zh-cn": "zh-cn", "id": "id", "ar": "ar"}[lang]
    main = main.replace('data-tk-play-trailer="ko"', f'data-tk-play-trailer="{trailer_key}"')
    main = main.replace('data-hd-shorts="ko"', f'data-hd-shorts="{trailer_key}"')
    itch_hash = {"en": "", "de": "#custom-l-de", "ja": "#custom-l-ja", "zh-cn": "#custom-l-zhcn", "id": "#custom-l-id", "ar": "#custom-l-ar"}.get(lang, "")
    main = main.replace("https://houseduck.itch.io/10key-survival#custom-l-ko", f"https://houseduck.itch.io/10key-survival{itch_hash}")
    shorts_id = {"en": "DLD_NYvc4oE", "de": "yGVYVsFmOf0", "ja": "f5Jjwq0-doo", "zh-cn": "WxXnBfOUdQk", "id": "wtph06zrAvQ", "ar": "MRciUOBXxkk"}[lang]
    main = main.replace('data-side-shorts="zu7ADdtnHeA"', f'data-side-shorts="{shorts_id}"')
    main = main.replace('https://i.ytimg.com/vi/zu7ADdtnHeA/maxresdefault.jpg', f'https://i.ytimg.com/vi/{shorts_id}/maxresdefault.jpg')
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
    left = [line.strip()[:80] for line in SHORTS_LANGS_BAR.sub("", YOUTUBE_TITLES.sub("", main)).splitlines() if HANGUL.search(line)]
    if left:
        sys.exit(f"{lang}: untranslated Korean in <main>:\n  " + "\n  ".join(left))
    return main


def badge_block(html):
    m = re.search(r'<div class="release-actions"><a class="store-button google-play-badge"[\s\S]*?</a><a class="store-button app-store-badge"[\s\S]*?</a></div>', html)
    return m.group(0) if m else None


def home_tags(ko):
    css = re.findall(r'<link rel="stylesheet" href="assets/(?:home(?:-desk)?|share-sheet)\.css[^"]*">', ko)
    js = re.findall(r'<script src="assets/(?:home(?:-desk)?|share-sheet|tenkey-trailer-player)\.js[^"]*" defer></script>', ko)
    return "".join(css), "".join(js)


def align_head(page, css, js):
    """Swap the old home tags (studio-home.*) or earlier home.* tags for the Korean page's current ones."""
    page = re.sub(r'<link rel="stylesheet" href="assets/(?:studio-home|home-desk|studio-music)\.css[^"]*">\s*', "", page)
    page = re.sub(r'<script src="assets/(?:studio-home|home-desk|studio-music)\.js[^"]*" defer></script>\s*', "", page)
    page = re.sub(r'<link rel="stylesheet" href="assets/(?:home|share-sheet)\.css[^"]*">', "", page)
    page = re.sub(r'<script src="assets/(?:home|share-sheet|tenkey-trailer-player)\.js[^"]*" defer></script>\s*', "", page)
    page = re.sub(r'<link rel="preload" href="assets/media/home/[^"]+" as="image">\s*', "", page)
    page = re.sub(r'<script src="assets/community-stats\.js[^"]*" defer></script>\s*', "", page)
    page = page.replace('<link rel="manifest" href="assets/icons/house-duck.webmanifest">', '<link rel="manifest" href="assets/icons/house-duck.webmanifest">\n  <link rel="preload" href="assets/media/home/tenkey-hero-clash.jpg" as="image">', 1)
    page = re.sub(r'<meta name="theme-color" content="[^"]+">', '<meta name="theme-color" content="#08090c">', page)
    page = re.sub(r'data-locales="[^"]+"', 'data-locales="ko,en,de,ja,zh-cn,id,ar"', page, count=1)
    if 'hreflang="ar"' not in page:
        page = page.replace(
            '<link rel="alternate" hreflang="id" href="https://houseduck.in/index_id.html">',
            '<link rel="alternate" hreflang="id" href="https://houseduck.in/index_id.html"><link rel="alternate" hreflang="ar" href="https://houseduck.in/index_ar.html">',
            1,
        )
    page = page.replace('"inLanguage":["ko","en","de","ja","zh-Hans","id"]', '"inLanguage":["ko","en","de","ja","zh-Hans","id","ar"]')
    if 'data-lang-link="ar"' not in page:
        page = page.replace(
            'data-lang-link="id">Bahasa Indonesia</a></div></details>',
            'data-lang-link="id">Bahasa Indonesia</a><a href="index_ar.html?lang=ar" lang="ar" hreflang="ar" data-lang-link="ar">العربية</a></div></details>',
            1,
        )
        page = page.replace(
            'data-lang-link="id" aria-current="page">Bahasa Indonesia</a></div></details>',
            'data-lang-link="id" aria-current="page">Bahasa Indonesia</a><a href="index_ar.html?lang=ar" lang="ar" hreflang="ar" data-lang-link="ar">العربية</a></div></details>',
            1,
        )
    page = re.sub(r'<link rel="stylesheet" href="assets/brand-site\.css[^"]*">', '<link rel="stylesheet" href="assets/brand-site.css?v=20261227-ar1">', page)
    page = re.sub(r'<script src="assets/brand-site\.js[^"]*" defer></script>', '<script src="assets/brand-site.js?v=20261227-ar1" defer></script>', page)
    page = re.sub(r'<script src="assets/tenkey-launch\.js[^"]*" defer></script>', '<script src="assets/tenkey-launch.js?v=20261227-ar1" defer></script>', page)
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
