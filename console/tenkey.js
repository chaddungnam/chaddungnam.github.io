// 10key Survival ("10KEY") project of the console: shared helpers, the admin call and the force-update page.
// Every call goes to the House Duck game server's tenkey-admin function (the console ticket + the admin allow list, see
// server docs docs/server/tenkey_server.md §15). The other 10KEY pages (tenkey-overview.js, tenkey-players.js,
// tenkey-crashes.js, tenkey-notices.js, tenkey-more.js) add their mount functions to window.ConsoleTenkey.
(function attachConsoleTenkey(root) {
  const byId = (id) => document.getElementById(id);
  const FORM_MESSAGE = "tenkeyConfigFormMessage";
  const PAGE_MESSAGE = "tenkeyConfigMessage";
  // One number per store since 2026-10-25 (owner: the two-number form with typed store links was too much): the minimum
  // build. It is sent as both min and latest, so the skippable "new version" prompt never shows on its own; the links are
  // the server's (Google Play; iOS = TestFlight until the hourly App Store lookup finds the game).
  const NUMBER_FIELDS = ["minVersionCode", "minBuildIos"];
  const STORES = [{ platform: "android", field: "minVersionCode", body: "tenkeyBuildsAndroid", name: "Android" },
    { platform: "ios", field: "minBuildIos", body: "tenkeyBuildsIos", name: "iOS" }];
  const ERROR_MESSAGES = {
    unknown_action: "서버에 10KEY 기능이 아직 배포되지 않았습니다.",
    invalid_number: "빌드 번호는 0 이상의 정수로 입력해 주세요 (0은 꺼짐).",
    min_above_latest_android: "Android 최소 versionCode는 최신 versionCode보다 클 수 없습니다.",
    min_above_latest_ios: "iOS 최소 빌드 번호는 최신 빌드 번호보다 클 수 없습니다.",
    invalid_store_url: "스토어 링크는 비우거나 https://로 시작해야 합니다.",
    invalid_url: "허용된 SNS·커뮤니티 https 주소를 입력해 주세요. 비우면 기본 주소로 돌아갑니다.",
    reason_required: "변경 이유를 입력해 주세요.",
    invalid_knobs: "바꿀 밸런스 조정값이 없습니다.",
    invalid_knob_value: "밸런스 조정값이 허용 범위 또는 입력 단위를 벗어났습니다.",
    invalid_request_id: "요청 번호를 만들지 못했습니다. 새로고침 후 다시 시도해 주세요.",
    invalid_title: "제목을 확인해 주세요 (한국어 1~80자).",
    invalid_body: "본문을 확인해 주세요 (한국어 1~2000자).",
    invalid_translations: "번역 글을 확인해 주세요 (언어마다 제목 1~300자, 본문 1~8000자).",
    notice_translation_unavailable: "자동 번역 서버가 응답하지 않았습니다. 쓴 글은 그대로 있으니 잠시 후 다시 눌러 주세요. 아직 발행하지 않았습니다.",
    invalid_priority: "우선순위는 -100에서 100 사이 정수여야 합니다.",
    invalid_starts_at: "게시 시작 시각을 확인해 주세요.",
    invalid_ends_at: "게시 종료는 시작보다 뒤여야 합니다.",
    invalid_notice: "공지 형식을 확인해 주세요.",
    not_found: "이미 삭제되었거나 없는 항목입니다. 목록을 새로고침해 주세요.",
    invalid_player_id: "플레이어 번호 형식이 맞지 않습니다.",
    player_not_found: "플레이어를 찾지 못했습니다. 공개 코드·닉네임을 확인하거나 목록을 새로고침해 주세요.",
    invalid_title_id: "칭호를 선택해 주세요.",
    title_not_found: "칭호 목록이 바뀌었습니다. 새로고침해 주세요.",
    invalid_on: "켜기 / 끄기 값 형식이 맞지 않습니다.",
    invalid_ad_free: "광고 제거 설정 값 형식이 맞지 않습니다.",
    invalid_switches: "전역 기능 스위치 형식이 맞지 않습니다.",
    invalid_switch: "스위치 이름 또는 값 형식이 맞지 않습니다.",
    invalid_rare_draw_id: "레어 뽑기 방송 번호 형식이 맞지 않습니다.",
    invalid_season: "시즌 키 형식을 확인해 주세요 (예: week 또는 b2026-12-20).",
    invalid_enabled: "자동 더미 켜기/끄기 값 형식이 맞지 않습니다.",
    invalid_per_tick: "2시간당 더미 추가 수는 0~10 사이 정수여야 합니다.",
    invalid_max_per_season: "시즌 더미 상한은 0~200 사이 정수여야 합니다.",
    invalid_ttl_months: "더미 유효 기간은 1~24개월 사이 정수여야 합니다.",
    no_review_account: "이 계정은 검수 모드를 쓴 적이 없습니다.",
    invalid_banned: "정지 값 형식이 맞지 않습니다.",
    invalid_nickname: "새 닉네임을 입력해 주세요.",
    invalid_length: "닉네임은 2~10자여야 합니다.",
    invalid_chars: "닉네임에는 한글·영문·숫자만 쓸 수 있습니다.",
    banned_word: "쓸 수 없는 단어가 들어 있습니다.",
    taken: "다른 플레이어가 이미 쓰는 닉네임입니다.",
    same_name: "지금 닉네임과 같습니다.",
    no_account: "웹(CrazyGames) 플레이어의 이름은 CrazyGames에서 오므로 여기서 바꿀 수 없습니다.",
    invalid_range: "기간 값을 확인해 주세요.",
    invalid_platform: "플랫폼 값을 확인해 주세요.",
    invalid_query: "검색어는 100자 이하여야 합니다.",
    invalid_limit: "조회 건수는 1~100 사이로 설정해 주세요.",
    invalid_recipient: "받는 사람 또는 전체 발송 설정을 확인해 주세요.",
    invalid_attachments: "보상 종류와 수량을 확인해 주세요. 종류는 중복할 수 없습니다.",
    invalid_expiry: "메일 만료 시각은 현재부터 30일 이내여야 합니다.",
    invalid_mail: "메일 문구와 첨부 보상을 확인해 주세요.",
    already_cancelled: "이미 취소된 메일입니다. 목록을 새로고침해 주세요.",
    invalid_sort: "정렬 값을 확인해 주세요.",
    invalid_group: "묶는 기준을 확인해 주세요.",
    invalid_filter: "필터 값을 확인해 주세요.",
    invalid_board: "보드 이름을 확인해 주세요.",
    invalid_name: "닉네임은 1~32자로 입력해 주세요.",
    invalid_score: "점수는 0 이상의 정수로 입력해 주세요.",
    invalid_face: "스킨을 선택해 주세요 (기본 텐키 · 드리프트 키 · 골드 키 · 로봇 스킨).",
    invalid_level: "레벨은 1~99 사이 정수로 입력해 주세요.",
    invalid_time_ms: "플레이 시간은 0 이상의 정수로 입력해 주세요.",
    invalid_depth: "깊이는 0 이상의 정수로 입력해 주세요.",
    invalid_cleared: "클리어 여부 형식이 맞지 않습니다.",
    not_dummy: "더미 항목이 아니라 수정하거나 삭제할 수 없습니다 (실제 플레이어는 보호됩니다).",
    // 이슈함 처리 상태 (tenkey-admin issues.mark, fw8)
    invalid_source: "이슈 종류(이슈발생·앱 이상·1대1 문의)가 맞지 않습니다. 목록을 다시 불러와 주세요.",
    invalid_status: "상태는 열림·확인함·고침 가운데 하나를 골라 주세요.",
    invalid_build: "고친 빌드 번호는 1 이상의 정수로 입력해 주세요. 서버 쪽에서 고쳤으면 비워 두세요.",
    invalid_note: "메모는 300자까지 쓸 수 있습니다.",
    invalid_kind: "이 묶음의 종류 값이 맞지 않습니다. 목록을 다시 불러와 주세요.",
    invalid_receipt: "문의 번호가 맞지 않습니다. 목록을 다시 불러와 주세요.",
    ambiguous: "같은 문의 번호가 둘 이상이라 고를 수 없습니다. 서버에서 직접 확인해 주세요.",
    invalid_webhook: "웹훅 주소는 허용된 HTTPS 주소(ntfy·Discord·Slack 등 공개 호스트)여야 합니다.",
    invalid_signal_phone: "시그널 번호(+국가번호 포함) 또는 CallMeBot UUID 형식을 확인해 주세요.",
    invalid_schedule: "발송 시작 시각은 마감 시각보다 늦을 수 없으며, 간격(1~12시간)·최대 횟수(1~24회) 범위를 확인해 주세요.",
    invalid_segment: "푸시 대상 세그먼트를 다시 선택해 주세요.",
    invalid_reason: "푸시 알림 분류를 다시 선택해 주세요.",
    invalid_copy: "푸시 제목과 본문을 모두 입력해 주세요.",
    invalid_day: "날짜 형식이 맞지 않습니다.",
    invalid_label: "이벤트 라벨은 1~80자로 입력해 주세요.",
    invalid_category: "이벤트 분류를 다시 선택해 주세요.",
    no_channel: "먼저 시그널 UUID(또는 번호)와 CallMeBot 인증키를 입력하고 저장해 주세요.",
    admin_session_required: "로그인이 만료되었습니다. 다시 로그인하면 7일 동안 유지됩니다.",
    admin_required: "이 Google 계정은 관리자 목록에 없습니다. 다른 관리자 계정으로 전환해 주세요.",
    origin_not_allowed: "허용되지 않은 주소에서 접속했습니다. houseduck.in에서 다시 열어 주세요.",
    rate_limited: "요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.",
    admin_check_failed: "관리자 확인 서버에 일시적으로 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    console_invalid_response: "서버 응답을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    console_request_failed: "요청을 처리하지 못했습니다.",
  };
  const state = { bound: false, config: null };
  const pendingRequests = new WeakMap();

  const errorText = (error) => {
    if (error?.message === "rpc_failed") return `서버가 요청을 거부했습니다: ${error.detail || "알 수 없는 오류"}`;
    if (error?.message === "rate_limited" && error.retryAfter) return `요청이 너무 빠릅니다. 약 ${error.retryAfter}초 후 다시 시도해 주세요.`;
    return ERROR_MESSAGES[error?.message] || `요청을 처리하지 못했습니다: ${error?.message || "알 수 없는 오류"}`;
  };

  // ── small formatters shared by every 10KEY page ──
  const esc = (value) => String(value ?? "").replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" })[c]);
  const num = (value) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value))) ? "—" : Number(value).toLocaleString("ko-KR");
  const time = (value) => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "—";
  };
  const shortTime = (value) => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "—";
  };
  const dayText = (value) => {
    if (!value) return "—";
    const s = String(value);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (m) return `${Number(m[2])}. ${Number(m[3])}.`;
    const date = new Date(s);
    return !Number.isNaN(date.getTime()) ? date.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "—";
  };
  const duration = (ms) => {
    if (ms === null || ms === undefined || ms === "") return "—";
    const sec = Math.round(Number(ms) / 1000);
    if (!Number.isFinite(sec) || sec < 0) return "—";
    return sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec}초`;
  };
  const bytes = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return "—";
    if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
    return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
  };
  const pct = (part, whole) => {
    if (part === null || part === undefined || part === "" || !Number.isFinite(Number(part))) return "—";
    return Number(whole) > 0 ? `${Math.round(Number(part) / Number(whole) * 1000) / 10}%` : "—";
  };
  // The platform names the game sends (a run's platform, an install ping, a crash report): OS.get_name() lowercased for the
  // store apps and desktop builds, "web" for a web build with no portal, the portal builds by name. "mobile" = a guest
  // account the server cannot place (no stored run, no sign-in from the game's own HTTP client).
  const PLATFORM_NAMES = {
    android: "Android", ios: "iOS", windows: "Windows", macos: "Mac", linux: "Linux", steam: "Steam (PC)",
    web: "웹 (공통)", web_nekoland: "웹 · 네코랜드", web_gamepix: "웹 · GamePix", web_crazygames: "웹 · CrazyGames", crazygames: "웹 · CrazyGames", web_itch: "웹 · itch.io",
    mobile: "모름", unknown: "모름", supabase: "앱 계정", nekoland: "네코랜드" };
  // Store product ids as the owner knows them (aligned with Senior PD 21-tier pricing & ₩150K 7-tier gem canon).
  const GEM_PACK_GRANTS = {
    tk_gems_60: 80, tk_gems_200: 260, tk_gems_450: 560, tk_gems_1200: 1150,
    tk_gems_2800: 2500, tk_gems_6500: 6200, tk_gems_15000: 15000,
  };
  const PRODUCT_NAMES = {
    tk_gems_60: "보석 80개", tk_gems_200: "보석 260개", tk_gems_450: "보석 560개", tk_gems_1200: "보석 1,150개",
    tk_gems_2800: "보석 2,500개", tk_gems_6500: "보석 6,200개", tk_gems_15000: "보석 15,000개",
    tk_transformer: "로봇 팩", tk_transformer_offer: "로봇 팩 (할인)",
    tk_starter_pack: "초반 돌파 패키지", tk_starter_7d: "7일 스타터 패키지",
    tk_lv5_pack: "Lv 5 돌파 패키지", tk_lv10_pack: "Lv 10 돌파 패키지", tk_lv15_pack: "Lv 15 돌파 패키지",
    tk_mouse_mode: "마우스모드 해금", tk_mouse_mode_offer: "마우스모드 해금 (할인)",
    tk_mouse_pack: "마우스모드 돌파 패키지", tk_mouse_pack_offer: "마우스모드 돌파 패키지 (할인)",
    tk_hard_mode: "마우스모드 해금 (구)", tk_hard_pack: "마우스모드 팩 (구)", tk_hard_pack_offer: "마우스모드 팩 할인 (구)",
    tk_race_mode: "미니게임: 레이싱 모드 해금", tk_vip_attendance: "부티크 보석출석",
    tk_remove_ads: "광고 제거", tk_remove_ads_offer: "광고 제거 (48시간 할인)",
    tk_remove_ads_plus: "광고 제거 Plus", tk_remove_ads_plus_offer: "광고 제거 Plus (48시간 할인)",
    tk_growth_fund: "성장 펀드",
    tk_skin_race_black_red: "레이스 스킨 · 블랙 레드", tk_skin_race_clear: "레이스 스킨 · 프로스트 클리어",
    tk_skin_race_ultra_clear: "레이스 스킨 · 울트라 클리어", tk_skin_race_aluminum: "레이스 스킨 · 브러시드 알루미늄",
    tk_skin_race_steel: "레이스 스킨 · 다크 스틸", tk_skin_race_duck_yellow: "레이스 스킨 · 하우스덕 옐로우",
    tk_cos_case_anodized_navy: "케이스 · 아노다이징 네이비", tk_cos_case_brushed_brass: "케이스 · 브러시드 황동",
    tk_cos_kc_retro_beige: "키캡 · 레트로 터미널", tk_cos_kc_cobalt_abs: "키캡 · 코발트 골드",
    tk_cos_kc_jelly_ice: "키캡 · 아이스 레진", tk_cos_kc_amber_resin: "키캡 · 앰버 레진",
    tk_cos_sw_clicky_blue: "스위치 · 블루 클릭", tk_cos_sw_thock_linear: "스위치 · 딥 톡 리니어",
    tk_cos_sw_silent_linear: "스위치 · 사일런트 댐프", tk_cos_sw_bump_tactile: "스위치 · 라운드 택타일",
    tk_cos_sw_jade_clicky: "스위치 · 제이드 클릭바",
    tk_cos_jw_gold_frame: "보석 · 골드 베젤", tk_cos_jw_emerald: "보석 · 에메랄드 인레이",
    tk_cos_jw_ruby: "보석 · 루비 코어", tk_cos_jw_holo: "보석 · 홀로 프리즘",
  };
  // House Duck Senior PD Global Fixed Pricing Canon (21 tiers, no FX auto-convert: JP=0, US/EU=.99, HK/CN=8).
  const PRICING_TIERS = [
    { usd: "$0.99", krw: "₩1,100", jpy: "¥150", eur: "€0.99", hkd: "HK$8", twd: "NT$30", skus: "보석 80개" },
    { usd: "$1.99", krw: "₩3,300", jpy: "¥300", eur: "€1.99", hkd: "HK$18", twd: "NT$60", skus: "초반 돌파 · 레이싱 스킨 · 일반 코스메틱" },
    { usd: "$2.99", krw: "₩4,400", jpy: "¥500", eur: "€2.99", hkd: "HK$22", twd: "NT$90", skus: "보석 260개 · 7일 스타터 · Lv 5 돌파 · 로봇 할인" },
    { usd: "$3.99", krw: "₩5,500", jpy: "¥600", eur: "€3.99", hkd: "HK$32", twd: "NT$120", skus: "광고 제거 할인 · 마우스 해금/돌파 할인 · 고급 코스메틱" },
    { usd: "$4.49", krw: "₩6,600", jpy: "¥700", eur: "€4.99", hkd: "HK$38", twd: "NT$150", skus: "광고 제거 (정가)" },
    { usd: "$5.49", krw: "₩7,500", jpy: "¥900", eur: "€5.99", hkd: "HK$42", twd: "NT$190", skus: "보석 560개 · 로봇 팩 · 마우스 돌파 · Lv 10 돌파" },
    { usd: "$6.99", krw: "₩9,900", jpy: "¥1,100", eur: "€7.99", hkd: "HK$58", twd: "NT$220", skus: "마우스모드 해금 (정가)" },
    { usd: "$7.99", krw: "₩11,000", jpy: "¥1,300", eur: "€8.99", hkd: "HK$58", twd: "NT$290", skus: "광고 제거 Plus 할인 · 프리미엄 보석 코스메틱" },
    { usd: "$8.99", krw: "₩12,000", jpy: "¥1,500", eur: "€9.99", hkd: "HK$68", twd: "NT$290", skus: "광고 제거 Plus (정가)" },
    { usd: "$9.99", krw: "₩14,000", jpy: "¥1,500", eur: "€9.99", hkd: "HK$88", twd: "NT$320", skus: "보석 1,150개 · 성장 펀드 · Lv 15 돌파" },
    { usd: "$10.99", krw: "₩15,000", jpy: "¥1,800", eur: "€11.99", hkd: "HK$88", twd: "NT$390", skus: "—" },
    { usd: "$11.99", krw: "₩18,000", jpy: "¥2,000", eur: "€12.99", hkd: "HK$88", twd: "NT$390", skus: "—" },
    { usd: "$12.99", krw: "₩19,000", jpy: "¥2,000", eur: "€14.99", hkd: "HK$98", twd: "NT$390", skus: "—" },
    { usd: "$15.99", krw: "₩22,000", jpy: "¥2,500", eur: "€17.99", hkd: "HK$128", twd: "NT$490", skus: "—" },
    { usd: "$17.99", krw: "₩25,000", jpy: "¥2,800", eur: "€19.99", hkd: "HK$148", twd: "NT$590", skus: "—" },
    { usd: "$19.99", krw: "₩33,000", jpy: "¥3,000", eur: "€22.99", hkd: "HK$148", twd: "NT$690", skus: "보석 2,500개 · 부티크 보석출석 (30일 VIP)" },
    { usd: "$29.99", krw: "₩44,000", jpy: "¥5,000", eur: "€34.99", hkd: "HK$228", twd: "NT$990", skus: "—" },
    { usd: "$39.99", krw: "₩55,000", jpy: "¥6,000", eur: "€44.99", hkd: "HK$288", twd: "NT$1,290", skus: "—" },
    { usd: "$44.99", krw: "₩65,000", jpy: "¥7,000", eur: "€49.99", hkd: "HK$368", twd: "NT$1,490", skus: "보석 6,200개" },
    { usd: "$64.99", krw: "₩99,000", jpy: "¥11,000", eur: "€69.99", hkd: "HK$488", twd: "NT$1,990", skus: "—" },
    { usd: "$99.99", krw: "₩150,000", jpy: "¥15,000", eur: "€99.99", hkd: "HK$788", twd: "NT$2,990", skus: "보석 15,000개 (최상위 앵커)" },
  ];
  const COSMETIC_ALIASES = {
    case_anodized_navy: "tk_cos_case_anodized_navy", case_brushed_brass: "tk_cos_case_brushed_brass",
    kc_retro_beige: "tk_cos_kc_retro_beige", kc_cobalt_abs: "tk_cos_kc_cobalt_abs",
    kc_jelly_ice: "tk_cos_kc_jelly_ice", kc_amber_resin: "tk_cos_kc_amber_resin",
    sw_clicky_blue: "tk_cos_sw_clicky_blue", sw_thock_linear: "tk_cos_sw_thock_linear",
    sw_silent_linear: "tk_cos_sw_silent_linear", sw_bump_tactile: "tk_cos_sw_bump_tactile", sw_jade_clicky: "tk_cos_sw_jade_clicky",
    jw_gold_frame: "tk_cos_jw_gold_frame", jw_emerald: "tk_cos_jw_emerald", jw_ruby: "tk_cos_jw_ruby", jw_holo: "tk_cos_jw_holo",
    black_red: "tk_skin_race_black_red", clear: "tk_skin_race_clear", ultra_clear: "tk_skin_race_ultra_clear",
    aluminum: "tk_skin_race_aluminum", steel: "tk_skin_race_steel", duck_yellow: "tk_skin_race_duck_yellow",
    race_black_red: "tk_skin_race_black_red", race_clear: "tk_skin_race_clear", race_ultra_clear: "tk_skin_race_ultra_clear",
    race_aluminum: "tk_skin_race_aluminum", race_steel: "tk_skin_race_steel", race_duck_yellow: "tk_skin_race_duck_yellow",
  };
  const productName = (id) => {
    const key = String(id || "");
    if (PRODUCT_NAMES[key]) return PRODUCT_NAMES[key];
    if (GEM_PACK_GRANTS[key]) return `보석 ${num(GEM_PACK_GRANTS[key])}개`;
    const g = /^tk_gems_(\d+)$/.exec(key);
    return g ? `보석 ${num(Number(g[1]))}개` : key || "—";
  };
  const cosmeticName = (id) => {
    const raw = String(id || "");
    if (!raw) return "—";
    if (PRODUCT_NAMES[raw]) return PRODUCT_NAMES[raw];
    if (PRODUCT_NAMES[`tk_${raw}`]) return PRODUCT_NAMES[`tk_${raw}`];
    if (COSMETIC_ALIASES[raw]) return PRODUCT_NAMES[COSMETIC_ALIASES[raw]];
    const stripped = raw.replace(/^cos_/, "");
    return PRODUCT_NAMES[`tk_cos_${stripped}`] || PRODUCT_NAMES[COSMETIC_ALIASES[stripped]] || raw;
  };
  const raceMs = (ms) => {
    if (ms === null || ms === undefined || ms === "") return "—";
    const n = Number(ms);
    if (!Number.isFinite(n) || n < 0) return "—";
    const total = Math.round(n);
    const min = Math.floor(total / 60000);
    const sec = Math.floor((total % 60000) / 1000);
    const rem = total % 1000;
    return `${min}:${String(sec).padStart(2, "0")}.${String(rem).padStart(3, "0")}`;
  };
  // Board keys: "all", "week" (= the running season), "legacy", "mYYYY-MM" and "q2026-4".
  const boardName = (board) => {
    const q = /^q(\d{4})-(\d)$/.exec(String(board || ""));
    const m = /^m(\d{4})-(\d{2})$/.exec(String(board || ""));
    return board === "legacy" ? "레거시 랭킹"
      : board === "all" ? "전체 기간"
      : board === "week" ? "이번 시즌"
      : q ? `${q[1]}년 ${q[2]}분기 시즌`
      : m ? `${m[1]}년 ${Number(m[2])}월 시즌`
      : /^b\d/.test(String(board)) ? `${String(board).slice(1)} 시작 2주`
      : /^w\d/.test(String(board)) ? `${String(board).slice(1)} 시작 주`
      : String(board || "—");
  };
  const platformName = (value) => PLATFORM_NAMES[String(value || "").toLowerCase()] || String(value || "—");
  const DUMMY_FACES = { tenkey: "기본 텐키", drift_key: "드리프트 키", gold_key: "골드 키", robot: "로봇 스킨" };
  const faceName = (face) => DUMMY_FACES[String(face || "")] || String(face || "—");
  const dummyChip = () => '<span class="tk-badge tk-dummy-chip" data-tone="dummy" title="운영자가 등록한 랭킹 더미 (통계·시즌 칭호 제외)">[더미]</span>';

  function setMessage(id, value, error = false) {
    const el = byId(id);
    root.ConsoleUiState.setMessage(el, value, error);
    el.style.color = error ? "var(--coral)" : "";
    const stray = el.nextElementSibling;
    if (stray?.dataset?.tenkeyAuthRecovery === "true") stray.remove();
  }

  // 403 admin_session_required: since 2026-11-03 both servers check the same 7-day console ticket (and fall back to the
  // Google ID token), so this answer means the ticket and the Google token are both gone: go back to the sign-in +
  // question gate, which issues a fresh 7-day ticket. admin_required (not on the allow list): the inline Google button.
  function report(id, error) {
    setMessage(id, errorText(error), true);
    if (error?.status === 403 && error.message === "admin_session_required" && root.ConsoleAuth?.requireChallenge) {
      root.ConsoleAuth.requireChallenge();
      return;
    }
    if (error?.status !== 403 || !["admin_session_required", "admin_required"].includes(error.message)) return;
    const panel = document.createElement("div");
    panel.dataset.tenkeyAuthRecovery = "true";
    panel.className = "read-only-banner console-auth-recovery";
    root.ConsoleAuth.renderGoogleButton(panel, { text: "signin_with", size: "medium" });
    byId(id).insertAdjacentElement("afterend", panel);
  }

  // The server answers validation failures as HTTP 200 with data.ok === false: re-throw as an Error
  // whose message is the server code, so every caller has one catch path.
  function unwrap(result) {
    if (result?.data?.ok === false) throw new Error(result.data.error || result.data.err || "rpc_failed");
    return result;
  }
  // A write gets a fresh request_id, reused only when the exact same payload is retried from the
  // same form (network hiccup), so a retry never double-applies (a notice create is idempotent by it).
  async function call(action, params, formKey) {
    const body = { action, params };
    if (formKey) {
      const fingerprint = JSON.stringify({ action, params });
      const pending = pendingRequests.get(formKey);
      body.request_id = pending?.fingerprint === fingerprint ? pending.requestId : crypto.randomUUID();
      pendingRequests.set(formKey, { fingerprint, requestId: body.request_id });
    }
    try {
      const result = unwrap(await root.ConsoleAPI.postProject("houseduck", "tenkey-admin", body));
      if (formKey) pendingRequests.delete(formKey);
      return result;
    } catch (error) {
      if (formKey && Number(error?.status) >= 400 && Number(error?.status) < 500) pendingRequests.delete(formKey);
      throw error;
    }
  }

  // A read from the tenkey-console-stats function (deployed on its own, so new read pages need no tenkey-admin redeploy): the
  // edge answers {ok, data: <rpc result>}; an RPC refusal ({ok:false, error}) is thrown like call() does. Returns the data.
  async function stats(action, params = {}) {
    return unwrap(await root.ConsoleAPI.postProject("houseduck", "tenkey-console-stats", { action, params })).data;
  }

  // A small dialog that asks for the reason a list action (end / delete) is audited with; resolves with the text or null.
  function askReason(title, body) {
    const dialog = byId("tenkeyReasonDialog");
    if (dialog.open) return Promise.resolve(null);
    const input = byId("tenkeyReasonInput");
    byId("tenkeyReasonTitle").textContent = title;
    byId("tenkeyReasonBody").textContent = body;
    input.value = "";
    dialog.returnValue = "cancel";
    dialog.showModal();
    return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm" ? input.value.trim() || null : null), { once: true }));
  }

  // Pagination used by every list: `loader(page)` fetches and renders, `render` shows "n / N".
  function pager(ids, pageSize, loader) {
    const st = { page: 1, total: 0 };
    const draw = () => {
      const last = Math.max(1, Math.ceil(st.total / pageSize));
      byId(ids.label).textContent = `${st.page} / ${last}`;
      byId(ids.prev).disabled = st.page <= 1;
      byId(ids.next).disabled = st.page >= last;
    };
    byId(ids.prev).addEventListener("click", () => { if (st.page > 1) { st.page -= 1; loader(st.page); } });
    byId(ids.next).addEventListener("click", () => { if (st.page * pageSize < st.total) { st.page += 1; loader(st.page); } });
    return { st, draw, reset() { st.page = 1; } };
  }

  // Form values -> {config, reason}, or {error: <server error code>}. Mirrors the server checks so
  // the admin gets the message before the confirm dialog; the server stays the final judge.
  function validate(values) {
    const n = {};
    for (const key of NUMBER_FIELDS) {
      const text = String(values[key] ?? "").trim();
      if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) return { error: "invalid_number" };
      n[key] = Number(text);
    }
    const reason = String(values.reason ?? "").trim();
    if (!reason) return { error: "reason_required" };
    return {
      reason,
      config: {
        min_version_code: n.minVersionCode, latest_version_code: n.minVersionCode,
        min_build_ios: n.minBuildIos, latest_build_ios: n.minBuildIos,
        offline_open: values.offlineOpen === "on",
      },
    };
  }

  // Builds in use (config.get `builds`) that a minimum would block: an app below a minimum above 0.
  const blocked = (builds, platform, min) => (builds || []).filter((b) => b.platform === platform && min > 0 && Number(b.build) < min);
  const whoText = (b) => [b.installs ? `켠 기기 ${num(b.installs)}` : "", b.players ? `판 한 사람 ${num(b.players)}` : ""].filter(Boolean).join(" · ");

  function summary(config, reason) {
    const builds = state.config?.builds || [];
    const hit = [["Android", "android", config.min_version_code], ["iOS", "ios", config.min_build_ios]]
      .flatMap(([name, platform, min]) => blocked(builds, platform, min).map((b) => `${name} 빌드 ${b.build} (${whoText(b) || "기록 없음"})`));
    return [
      `Android 최소 빌드 ${config.min_version_code}${config.min_version_code ? "" : " (끔)"}`,
      `iOS 최소 빌드 ${config.min_build_ios}${config.min_build_ios ? "" : " (끔)"}`,
      `막히는 빌드: ${hit.length ? hit.join(", ") : "없음 (지금 쓰는 빌드 기준)"}`,
      `오프라인 보상: ${config.offline_open ? "켬" : "끔"}`,
      `변경 이유: ${reason}`,
    ].join("\n");
  }

  // The builds in use per store, each marked with what the number in the box would do to it (redrawn as it is typed).
  function renderBuilds() {
    const fields = byId("tenkeyConfigForm").elements;
    const builds = state.config?.builds || [];
    for (const store of STORES) {
      const min = Number(fields[store.field].value) || 0;
      const rows = builds.filter((b) => b.platform === store.platform).map((b) => {
        const stop = min > 0 && Number(b.build) < min;
        return `<tr><td>빌드 ${esc(b.build)}</td><td class="tk-num">${esc(num(b.installs))}</td><td class="tk-num">${esc(num(b.players))}</td>
          <td><span class="tk-gate ${stop ? "is-blocked" : "is-open"}">${stop ? "막힘 · 업데이트 창" : "그대로 플레이"}</span></td></tr>`;
      });
      byId(store.body).innerHTML = rows.join("") || `<tr><td colspan="4">최근 기록이 없습니다.</td></tr>`;
    }
  }

  function renderLinks(config) {
    const links = config.links || {};
    const android = byId("tenkeyLinkAndroid");
    const ios = byId("tenkeyLinkIos");
    const safeHttps = (u) => (/^https:\/\//i.test(String(u || "")) ? String(u) : "");
    const androidUrl = safeHttps(links.android || config.store_url_android || "");
    const iosUrl = safeHttps(links.ios || config.store_url_ios || "");
    android.textContent = androidUrl ? "Google Play" : "없음";
    android.href = androidUrl || "#";
    android.title = androidUrl;
    ios.textContent = !iosUrl ? "없음" : links.ios_official ? "App Store" : /testflight\.apple\.com/.test(iosUrl) ? "TestFlight 공개 링크" : "App Store";
    ios.href = iosUrl || "#";
    ios.title = iosUrl;
    byId("tenkeyLinkIosNote").textContent = links.ios_official
      ? "App Store에 나온 것을 서버가 찾아 저절로 바꾼 링크입니다."
      : `App Store에 나오면 저절로 바뀝니다${links.ios_checked_at ? ` · 마지막 확인 ${time(links.ios_checked_at)} (아직 없음)` : ""}.`;
  }

  const HOTFIX_FEATURES = [
    ["ad_double_result", "게임오버 광고 2배 부품"],
    ["ad_double_race", "레이싱 광고 2배 부품"],
    ["ad_double_offline", "오프라인 광고 2배 부품"],
    ["ad_double_bugswat", "고양이 앞발 광고 2배"],
    ["gacha_50x", "모듈 50연차 뽑기"],
    ["temp_robot", "인게임 체험 로봇"],
  ];

  function fillHotfix(hf) {
    const form = byId("tenkeyHotfixForm");
    if (!form?.elements) return;
    const data = hf && typeof hf === "object" ? hf : {};
    const dis = Array.isArray(data.disabled_features) ? data.disabled_features.map((x) => String(x).toLowerCase()) : [];
    HOTFIX_FEATURES.forEach(([k]) => {
      if (form.elements[`hf_dis_${k}`]) form.elements[`hf_dis_${k}`].checked = dis.includes(k);
    });
    const joinList = (arr) => (Array.isArray(arr) ? arr.join(", ") : "");
    if (form.elements.hf_gpu_low) form.elements.hf_gpu_low.value = joinList(data.gpu_low_tier_prefixes);
    if (form.elements.hf_gpu_safe) form.elements.hf_gpu_safe.value = joinList(data.gpu_safe_prefixes);
    if (form.elements.hf_gpu_ultra) form.elements.hf_gpu_ultra.value = joinList(data.gpu_ultra_prefixes);
    if (form.elements.hf_tier_android) form.elements.hf_tier_android.value = data.max_tier_android || "";
    if (form.elements.hf_tier_ios) form.elements.hf_tier_ios.value = data.max_tier_ios || "";
    if (form.elements.hf_tier_web) form.elements.hf_tier_web.value = data.max_tier_web || "";
    const bm = data.banner && typeof data.banner === "object" ? data.banner : {};
    if (form.elements.hf_banner_ko) form.elements.hf_banner_ko.value = bm.ko || "";
    if (form.elements.hf_banner_en) form.elements.hf_banner_en.value = bm.en || "";
    const badge = byId("tenkeyHotfixState");
    if (badge) {
      const n = Object.entries(data).filter(([, v]) => {
        if (v == null || v === "") return false;
        if (Array.isArray(v)) return v.length > 0;
        if (typeof v === "object") return Object.values(v).some((x) => x != null && String(x).trim() !== "");
        return true;
      }).length;
      badge.dataset.tone = n > 0 ? "risk" : "good";
      badge.textContent = n > 0 ? `활성 항목 ${n}개` : "적용 없음 (정상)";
    }
  }

  function readHotfixForm(form) {
    const parseCsv = (s) => String(s || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const out = {};
    const dis = HOTFIX_FEATURES.filter(([k]) => form.elements[`hf_dis_${k}`]?.checked).map(([k]) => k);
    if (dis.length) out.disabled_features = dis;
    const gLow = parseCsv(form.elements.hf_gpu_low?.value);
    const gSafe = parseCsv(form.elements.hf_gpu_safe?.value);
    const gUltra = parseCsv(form.elements.hf_gpu_ultra?.value);
    if (gLow.length) out.gpu_low_tier_prefixes = gLow;
    if (gSafe.length) out.gpu_safe_prefixes = gSafe;
    if (gUltra.length) out.gpu_ultra_prefixes = gUltra;
    for (const [el, key] of [["hf_tier_android", "max_tier_android"], ["hf_tier_ios", "max_tier_ios"], ["hf_tier_web", "max_tier_web"]]) {
      const v = String(form.elements[el]?.value || "").trim().toLowerCase();
      if (v) out[key] = v;
    }
    const bKo = String(form.elements.hf_banner_ko?.value || "").trim();
    const bEn = String(form.elements.hf_banner_en?.value || "").trim();
    if (bKo || bEn) {
      out.banner = {};
      if (bKo) out.banner.ko = bKo;
      if (bEn) out.banner.en = bEn;
    }
    return out;
  }

  async function submitHotfix(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const reason = String(form.elements.reason.value ?? "").trim();
      if (!reason) { setMessage("tenkeyHotfixMessage", errorText({ message: "reason_required" }), true); return; }
      const hotfix = readHotfixForm(form);
      const summaryLines = [
        `차단 기능: ${hotfix.disabled_features?.length ? hotfix.disabled_features.join(", ") : "없음"}`,
        `GPU 저사양/안전모드: ${[...(hotfix.gpu_low_tier_prefixes || []), ...(hotfix.gpu_safe_prefixes || []), ...(hotfix.gpu_ultra_prefixes || [])].join(", ") || "없음"}`,
        `OS 품질 상한: Android=${hotfix.max_tier_android || "없음"} · iOS=${hotfix.max_tier_ios || "없음"} · Web=${hotfix.max_tier_web || "없음"}`,
        `긴급 배너: ${hotfix.banner?.ko || hotfix.banner?.en || "없음"}`,
        `사유: ${reason}`,
      ];
      if (!await root.ConsoleApp.confirmChange("1.0.6+ 원격 긴급 핫픽스 저장", summaryLines.join("\n"))) return;
      setMessage("tenkeyHotfixMessage", "원격 핫픽스를 저장하는 중입니다...");
      const result = await call("hotfix.set", { hotfix, reason }, form);
      state.config = { ...(state.config || {}), hotfix: result.data?.hotfix ?? hotfix };
      fillHotfix(state.config.hotfix);
      form.elements.reason.value = "";
      setMessage("tenkeyHotfixMessage", Object.keys(state.config.hotfix || {}).length
        ? "원격 긴급 핫픽스를 저장했습니다. 1.0.6+ 앱이 다음 실행 시 즉시 반영합니다."
        : "모든 원격 핫픽스를 해제했습니다 (정상 상태).");
    } catch (error) {
      report("tenkeyHotfixMessage", error);
    } finally {
      finishRequest();
    }
  }

  const SWITCH_KEYS = [
    ["race_open_103", "레이싱 모드 공개 (라이브)"],
    ["hard_open", "마우스모드 플레이 공개 (hard_open)"],
    ["hard_sale_open", "마우스모드 상점 판매 (hard_sale_open)"],
    ["bug_swat_open", "고양이 앞발 미니게임 (bug_swat_open)"],
    ["iap_open", "인앱 결제 활성화 (iap_open)"],
    ["race_open", "구버전(1.0.2) 레이싱 스위치"],
  ];

  function fillForm(config) {
    const fields = byId("tenkeyConfigForm").elements;
    fields.minVersionCode.value = config.min_version_code ?? 0;
    fields.minBuildIos.value = config.min_build_ios ?? 0;
    fields.offlineOpen.checked = config.offline_open === true;
    const freeSaleForm = byId("tenkeyFreeSaleForm");
    const freeBadge = byId("tenkeyFreeSaleState");
    const androidOn = config.free_sale_android !== undefined ? config.free_sale_android === true : config.free_sale === true;
    const iosOn = config.free_sale_ios !== undefined ? config.free_sale_ios === true : config.free_sale === true;
    if (freeSaleForm?.elements?.freeSaleAndroid) freeSaleForm.elements.freeSaleAndroid.checked = androidOn;
    if (freeSaleForm?.elements?.freeSaleIos) freeSaleForm.elements.freeSaleIos.checked = iosOn;
    const aBadge = byId("tenkeyFreeAndroidState");
    const iBadge = byId("tenkeyFreeIosState");
    if (aBadge) {
      aBadge.dataset.tone = config.free_sale_android === undefined && config.free_sale === undefined ? "quiet" : androidOn ? "good" : "watch";
      aBadge.textContent = config.free_sale_android === undefined && config.free_sale === undefined ? "미수신" : androidOn ? "무료 · 광고 ON" : "유료 · 광고 OFF";
    }
    if (iBadge) {
      iBadge.dataset.tone = config.free_sale_ios === undefined && config.free_sale === undefined ? "quiet" : iosOn ? "risk" : "good";
      iBadge.textContent = config.free_sale_ios === undefined && config.free_sale === undefined ? "미수신" : iosOn ? "무료 세일 · 광고 ON" : "유료 · 광고 OFF";
    }
    if (freeBadge) {
      if (config.free_sale_android === undefined && config.free_sale_ios === undefined && config.free_sale === undefined) {
        freeBadge.dataset.tone = "quiet";
        freeBadge.textContent = "미수신";
      } else {
        freeBadge.dataset.tone = iosOn ? "risk" : androidOn ? "good" : "watch";
        freeBadge.textContent = `Android ${androidOn ? "무료(광고 ON)" : "유료(광고 OFF)"} · iOS ${iosOn ? "무료 세일(광고 ON)" : "유료(광고 OFF)"}`;
      }
    }
    const swForm = byId("tenkeySwitchesForm");
    const swBag = config.switches && typeof config.switches === "object" ? config.switches : config;
    if (swForm) {
      SWITCH_KEYS.forEach(([key]) => {
        const val = swBag[key];
        if (swForm.elements?.[key]) swForm.elements[key].checked = val === true;
        const badge = typeof swForm.querySelector === "function" ? swForm.querySelector(`[data-switch-state="${key}"]`) : null;
        if (badge) {
          badge.dataset.tone = val === undefined ? "quiet" : val === true ? "good" : "watch";
          badge.textContent = val === undefined ? "미수신" : val === true ? "켜짐" : "꺼짐";
        }
      });
    }
    const revNote = byId("tenkeyReviewBuildsNote");
    if (revNote) {
      const rIos = Number(config.review_build_ios || 0);
      const rAos = Number(config.review_build_android || 0);
      revNote.textContent = rIos || rAos
        ? `심사 지정 빌드(읽기 전용): iOS ${rIos ? `빌드 ${rIos}` : "없음"} · Android ${rAos ? `빌드 ${rAos}` : "없음"}`
        : "심사 지정 빌드(읽기 전용): 없음 (코드 입력 방식 검수만 사용)";
    }
    renderLinks(config);
    renderBuilds();
    fillHotfix(config.hotfix);
  }

  async function submitFreeSale(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const nextA = Boolean(form.elements.freeSaleAndroid?.checked);
      const nextI = Boolean(form.elements.freeSaleIos?.checked);
      const prevA = state.config?.free_sale_android !== undefined ? state.config.free_sale_android === true : state.config?.free_sale === true;
      const prevI = state.config?.free_sale_ios !== undefined ? state.config.free_sale_ios === true : state.config?.free_sale === true;
      const reason = String(form.elements.reason.value ?? "").trim();
      if (!reason) {
        setMessage("tenkeyFreeSaleMessage", errorText({ message: "reason_required" }), true);
        return;
      }
      const changes = [];
      if (nextA !== prevA) changes.push(["android", nextA]);
      if (nextI !== prevI) changes.push(["ios", nextI]);
      if (!changes.length) {
        setMessage("tenkeyFreeSaleMessage", "현재 서버 설정과 같습니다.");
        return;
      }
      const lines = [
        `Android: ${prevA ? "무료(광고 ON)" : "유료(광고 OFF)"} → ${nextA ? "무료(광고 ON)" : "유료(광고 OFF)"}`,
        `iOS: ${prevI ? "무료 세일(광고 ON)" : "유료(광고 OFF)"} → ${nextI ? "무료 세일(광고 ON)" : "유료(광고 OFF)"}`,
        nextI && !prevI ? "주의: iOS를 무료 세일로 켜면 이후 신규 iOS 계정에 광고가 열립니다." : "",
        "기존 유료 구매자(grandfathered)와 광고 제거 구매 계정은 변경 후에도 계속 광고 없음으로 유지됩니다.",
        `사유: ${reason}`,
      ].filter(Boolean);
      if (!await root.ConsoleApp.confirmChange("플랫폼별 무료·광고 스위치 변경", lines.join("\n"))) return;
      setMessage("tenkeyFreeSaleMessage", "적용하는 중입니다...");
      for (const [platform, on] of changes) {
        const result = await call("free_event.set", { platform, on, reason }, form);
        const d = result.data || {};
        state.config = {
          ...(state.config || {}),
          free_sale_android: Boolean(d.free_sale_android ?? (platform === "android" ? on : state.config?.free_sale_android)),
          free_sale_ios: Boolean(d.free_sale_ios ?? (platform === "ios" ? on : state.config?.free_sale_ios)),
          free_sale: Boolean(d.free_sale ?? ((platform === "android" ? on : state.config?.free_sale_android) && (platform === "ios" ? on : state.config?.free_sale_ios))),
        };
        fillForm(state.config);
      }
      form.elements.reason.value = "";
      setMessage("tenkeyFreeSaleMessage", `저장했습니다 (Android ${state.config.free_sale_android ? "무료·광고 ON" : "유료·광고 OFF"} / iOS ${state.config.free_sale_ios ? "무료 세일·광고 ON" : "유료·광고 OFF"}).`);
    } catch (error) {
      report("tenkeyFreeSaleMessage", error);
    } finally {
      finishRequest();
    }
  }

  function renderDummyTrick(d) {
    const form = byId("tenkeyDummyTrickForm");
    const statsEl = byId("tenkeyDummyTrickStats");
    if (!form || !statsEl) return;
    if (!d) {
      statsEl.innerHTML = '<div><dt>자동 더미 상태</dt><dd>서버 응답 대기</dd></div>';
      return;
    }
    const cron = d.last_cron;
    const cronText = cron ? `${cron.status === "succeeded" ? "성공" : cron.status || "—"} · ${time(cron.start_time)} (${cron.schedule || "2시간 주기"})` : "크론 기록 없음";
    statsEl.innerHTML = [
      ["자동 실행", d.enabled ? "켜짐 (2시간마다)" : "꺼짐"],
      ["현재 레이싱 2주 시즌", d.cur_season || "—"],
      ["노멀 활성 더미", `${num(d.normal_active)}명 (자동 만료 대상 ${num(d.normal_auto_active)}명)`],
      ["레이싱 시즌 더미", `${num(d.race_season_active)}명`],
      ["다국어 닉네임 풀", `${num(d.pool_used)} / ${num(d.pool_total)} 사용`],
      ["캠페인 종료일", d.campaign_until ? dayText(d.campaign_until) + ` (${String(d.campaign_until).slice(0, 10)})` : "—"],
      ["마지막 크론", cronText],
    ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    if (form.elements.enabled) form.elements.enabled.checked = d.enabled === true;
    if (form.elements.per_tick && d.per_tick != null) form.elements.per_tick.value = String(d.per_tick);
    if (form.elements.max_per_season && d.max_per_season != null) form.elements.max_per_season.value = String(d.max_per_season);
    if (form.elements.ttl_months && d.ttl_months != null) form.elements.ttl_months.value = String(d.ttl_months);
  }

  async function loadDummyTrick() {
    if (!byId("tenkeyDummyTrickForm")?.elements) return;
    try {
      const data = (await call("dummy_trick.get", {})).data || null;
      state.dummyTrick = data;
      renderDummyTrick(data);
      setMessage("tenkeyDummyTrickMessage", "");
    } catch (error) {
      if (error?.message === "unknown_action") { renderDummyTrick(null); setMessage("tenkeyDummyTrickMessage", "서버에 자동 더미 조회 기능이 아직 배포되지 않았습니다."); return; }
      report("tenkeyDummyTrickMessage", error);
    }
  }

  async function submitDummyTrick(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const enabled = Boolean(form.elements.enabled.checked);
      const per_tick = Number(form.elements.per_tick.value);
      const max_per_season = Number(form.elements.max_per_season.value);
      const ttl_months = Number(form.elements.ttl_months.value);
      const reason = String(form.elements.reason.value ?? "").trim();
      if (!reason) { setMessage("tenkeyDummyTrickMessage", errorText({ message: "reason_required" }), true); return; }
      const body = [
        `자동 실행: ${enabled ? "켜짐" : "꺼짐"}`,
        `2시간당 추가: ${per_tick}명 · 시즌 상한: ${max_per_season}명 · 유효 기간: ${ttl_months}개월`,
        `사유: ${reason}`,
      ].join("\n");
      if (!await root.ConsoleApp.confirmChange("자동 더미 랭킹 설정 변경", body)) return;
      setMessage("tenkeyDummyTrickMessage", "저장하는 중입니다...");
      const result = await call("dummy_trick.set", { enabled, per_tick, max_per_season, ttl_months, reason }, form);
      state.dummyTrick = result.data?.state || { ...(state.dummyTrick || {}), enabled, per_tick, max_per_season, ttl_months };
      renderDummyTrick(state.dummyTrick);
      form.elements.reason.value = "";
      setMessage("tenkeyDummyTrickMessage", result.data?.changed === false ? "이미 같은 설정입니다." : "자동 더미 랭킹 설정을 저장했습니다.");
    } catch (error) {
      report("tenkeyDummyTrickMessage", error);
    } finally {
      finishRequest();
    }
  }

  async function submitSwitches(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const reason = String(form.elements.reason.value ?? "").trim();
      if (!reason) {
        setMessage("tenkeySwitchesMessage", errorText({ message: "reason_required" }), true);
        return;
      }
      const switches = {};
      SWITCH_KEYS.forEach(([key]) => { switches[key] = Boolean(form.elements[key]?.checked); });
      const prevBag = state.config?.switches && typeof state.config.switches === "object" ? state.config.switches : state.config || {};
      const lines = SWITCH_KEYS.map(([key, label]) => {
        const before = prevBag[key];
        const word = (v) => (v === undefined ? "미수신" : v ? "켜짐" : "꺼짐");
        return `${label}: ${word(before)} → ${switches[key] ? "켜짐" : "꺼짐"}`;
      });
      if (!await root.ConsoleApp.confirmChange("전역 기능 스위치 변경", [...lines, `사유: ${reason}`].join("\n"))) return;
      setMessage("tenkeySwitchesMessage", "전역 스위치를 저장하는 중입니다...");
      const result = await call("switches.set", { switches, reason }, form);
      const nextSwitches = result.data?.switches || switches;
      state.config = { ...(state.config || {}), ...(result.data?.config || {}), ...nextSwitches, switches: nextSwitches };
      fillForm(state.config);
      form.elements.reason.value = "";
      setMessage("tenkeySwitchesMessage", result.data?.changed === false ? "이미 같은 설정입니다." : "전역 스위치를 저장했습니다. 다음에 앱을 켤 때 반영됩니다.");
    } catch (error) {
      report("tenkeySwitchesMessage", error);
    } finally {
      finishRequest();
    }
  }

  async function loadConfig() {
    setMessage(PAGE_MESSAGE, "10KEY 설정을 불러오는 중입니다...");
    try {
      state.config = (await call("config.get", {})).data || {};
      fillForm(state.config);
      const saved = state.config.updated_at ? new Date(state.config.updated_at) : null;
      const savedText = saved && !Number.isNaN(saved.getTime()) ? ` 마지막 저장: ${saved.toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" })}` : "";
      setMessage(PAGE_MESSAGE, `서버에 저장된 현재 값입니다.${savedText}`);
    } catch (error) {
      report(PAGE_MESSAGE, error);
    }
  }

  async function submitConfig(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const checked = validate(Object.fromEntries(new FormData(form)));
      if (checked.error) {
        setMessage(FORM_MESSAGE, errorText({ message: checked.error }), true);
        return;
      }
      const { config, reason } = checked;
      if (!await root.ConsoleApp.confirmChange("10KEY 앱 설정 변경", summary(config, reason))) return;
      setMessage(FORM_MESSAGE, "저장하는 중입니다...");
      const result = await call("config.set", { config, reason }, form);
      state.config = result.data?.config || { ...state.config, ...config };
      fillForm(state.config);
      form.elements.reason.value = "";
      setMessage(FORM_MESSAGE, "");
      const q = result.data?.push_queued || {};
      const sent = [["Android", q.android], ["iOS", q.ios]].filter(([, n]) => Number.isInteger(n)).map(([os, n]) => `${os} ${n}대`);
      setMessage(PAGE_MESSAGE, "앱 설정을 저장했습니다. 다음에 앱을 켤 때부터 적용됩니다."
        + (sent.length ? ` 업데이트 기기 알림: ${sent.join(", ")} (밤이면 그 폰 시계로 아침 9시에)` : ""));
    } catch (error) {
      report(FORM_MESSAGE, error);
    } finally {
      finishRequest();
    }
  }

  function updateOpsSchedulePreview(sentToday = null) {
    const form = byId("tenkeyOpsAlertsForm");
    const box = byId("tenkeyOpsSchedulePreview");
    if (!form || !form.elements || !box) return;
    const f = form.elements;
    const sh = Math.max(0, Math.min(23, Number(f.active_start_hour?.value ?? 9)));
    const eh = Math.max(0, Math.min(23, Number(f.active_end_hour?.value ?? 18)));
    const iv = Math.max(1, Math.min(12, Number(f.interval_hours?.value ?? 3)));
    const mx = Math.max(1, Math.min(24, Number(f.max_per_day?.value ?? 4)));
    if (sh > eh) {
      box.textContent = "시작 시각은 마감 시각보다 빠르거나 같아야 합니다.";
      return;
    }
    const slots = [];
    for (let h = sh; h <= eh && slots.length < mx; h += iv) {
      slots.push(`${String(h).padStart(2, "0")}:00`);
    }
    const sentPart = sentToday != null ? ` · 오늘 ${num(sentToday)}/${num(mx)}회 발송` : "";
    box.textContent = `독일시간(베를린) 기준 매일 ${slots.join(" · ")} (하루 최대 ${mx}회 · 야간 완전 무음${sentPart})`;
  }

  function fillOpsAlerts(data) {
    const form = byId("tenkeyOpsAlertsForm");
    if (!form || !form.elements) return;
    const cfg = data?.config || {};
    const f = form.elements;
    if (f.enabled) f.enabled.checked = Boolean(cfg.enabled);
    if (f.signal_phone) {
      f.signal_phone.value = "";
      f.signal_phone.placeholder = cfg.has_signal
        ? `저장됨 (${cfg.signal_phone_masked || "Signal"}) · 바꿀 때만 새로 입력`
        : "답장의 UUID(xxxxxxxx-xxxx-...) 또는 링크 전체 붙여넣기";
    }
    if (f.signal_token) f.signal_token.value = "";
    if (f.clear_signal) f.clear_signal.checked = false;
    if (f.alert_crash) f.alert_crash.checked = cfg.alert_crash !== false;
    if (f.alert_low_review) f.alert_low_review.checked = cfg.alert_low_review !== false;
    if (f.daily_digest_enabled) f.daily_digest_enabled.checked = cfg.daily_digest_enabled !== false;
    if (f.alert_dau_drop_pct) f.alert_dau_drop_pct.value = cfg.alert_dau_drop_pct ?? 30;
    if (f.alert_server_err_spike) f.alert_server_err_spike.value = cfg.alert_server_err_spike ?? 20;
    if (f.active_start_hour) f.active_start_hour.value = cfg.active_start_hour ?? 9;
    if (f.active_end_hour) f.active_end_hour.value = cfg.active_end_hour ?? 18;
    if (f.interval_hours) f.interval_hours.value = cfg.interval_hours ?? 3;
    if (f.max_per_day) f.max_per_day.value = cfg.max_per_day ?? 4;
    updateOpsSchedulePreview(cfg.sent_today ?? 0);

    const st = byId("tenkeyOpsAlertsState");
    if (st) {
      const hasCh = Boolean(cfg.has_signal);
      st.textContent = cfg.enabled
        ? (hasCh ? "켜짐 · 자동 발송 대기 중" : "켜짐 · 시그널 미연결")
        : (hasCh ? "시그널 저장됨 · 자동 알림 꺼짐 (아래 체크 켜기 필요)" : "꺼짐");
      st.dataset.tone = cfg.enabled && hasCh ? "good" : hasCh ? "watch" : "quiet";
    }
    const savedEl = byId("tenkeyOpsAlertsSavedAt");
    if (savedEl) {
      savedEl.textContent = cfg.updated_at ? `· 마지막 저장 ${shortTime(cfg.updated_at)}` : "";
    }
    const sb = byId("tenkeyOpsSignalBadge");
    if (sb) {
      sb.textContent = cfg.has_signal ? `저장됨 (${cfg.signal_phone_masked || "Signal"})` : "미설정";
      sb.dataset.tone = cfg.has_signal ? "good" : "quiet";
    }
    const logs = Array.isArray(data?.logs) ? data.logs : [];
    const wrap = byId("tenkeyOpsAlertsLogsWrap");
    const tbody = byId("tenkeyOpsAlertsLogs");
    if (wrap && tbody) {
      wrap.hidden = !logs.length;
      tbody.innerHTML = logs.map((l) => `<tr>
        <td data-label="시각">${esc(shortTime(l.created_at))}</td>
        <td data-label="종류">${esc(l.kind)}</td>
        <td data-label="채널">${esc(l.channel)}</td>
        <td data-label="내용">${esc(l.title)}</td>
        <td data-label="결과"><span class="tk-badge" data-tone="${l.ok ? "good" : "risk"}">${l.ok ? "성공" : esc(l.detail || "실패")}</span></td>
      </tr>`).join("");
    }
  }

  async function loadOpsAlerts() {
    const form = byId("tenkeyOpsAlertsForm");
    if (!form || !form.elements) return;
    try {
      const data = await stats("alerts.get", {});
      fillOpsAlerts(data);
    } catch { /* optional panel on older backends */ }
  }

  function parseCallmebotPaste(form) {
    const f = form?.elements;
    if (!f?.signal_phone) return;
    const raw = String(f.signal_phone.value || "").trim();
    const urlMatch = raw.match(/https?:\/\/[^\s"'<>]*callmebot\.com[^\s"'<>]*/i);
    if (!urlMatch) return;
    const link = urlMatch[0];
    const phoneMatch = link.match(/[?&]phone=([^&#\s]+)/i);
    const keyParam = "api" + "key";
    const keyMatch = new RegExp(`[?&]${keyParam}=([^&#\\s]+)`, "i").exec(link);
    if (phoneMatch) {
      let ph = phoneMatch[1];
      try { ph = decodeURIComponent(ph); } catch { /* keep raw */ }
      f.signal_phone.value = ph.trim();
    }
    if (keyMatch && f.signal_token) {
      let ky = keyMatch[1];
      try { ky = decodeURIComponent(ky); } catch { /* keep raw */ }
      f.signal_token.value = ky.trim();
    }
  }

  async function submitOpsAlerts(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      parseCallmebotPaste(form);
      const f = form.elements;
      const newPhone = (f.signal_phone?.value || "").trim();
      const newTok = (f.signal_token?.value || "").trim();
      const clearSig = Boolean(f.clear_signal?.checked);
      const enableNow = Boolean(f.enabled?.checked) || Boolean(!clearSig && newPhone && newTok);
      setMessage("tenkeyOpsAlertsMessage", "시그널 설정을 저장하는 중입니다...");
      const res = await stats("alerts.set", {
        enabled: enableNow,
        signal_phone: newPhone,
        signal_token: newTok,
        clear_signal: clearSig,
        webhook_url: "",
        clear_webhook: false,
        telegram_bot_token: "",
        clear_telegram: false,
        telegram_chat_id: "",
        alert_crash: Boolean(f.alert_crash?.checked),
        alert_low_review: Boolean(f.alert_low_review?.checked),
        daily_digest_enabled: Boolean(f.daily_digest_enabled?.checked),
        alert_dau_drop_pct: f.alert_dau_drop_pct?.value === "" ? 30 : Number(f.alert_dau_drop_pct?.value ?? 30),
        alert_server_err_spike: f.alert_server_err_spike?.value === "" ? 20 : Number(f.alert_server_err_spike?.value ?? 20),
        active_start_hour: f.active_start_hour?.value === "" ? 9 : Number(f.active_start_hour?.value ?? 9),
        active_end_hour: f.active_end_hour?.value === "" ? 18 : Number(f.active_end_hour?.value ?? 18),
        interval_hours: f.interval_hours?.value === "" ? 3 : Number(f.interval_hours?.value ?? 3),
        max_per_day: f.max_per_day?.value === "" ? 4 : Number(f.max_per_day?.value ?? 4),
      });
      await loadOpsAlerts();
      const msgEl = byId("tenkeyOpsAlertsMessage");
      setMessage("tenkeyOpsAlertsMessage", res?.ok
        ? `저장 완료 (${enableNow ? "자동 알림 켜짐" : "자동 알림 꺼짐"}). 바로 '테스트 알림 보내기'로 시그널 수신을 확인하세요.`
        : "설정을 저장했습니다.");
      if (msgEl && res?.ok) msgEl.style.color = "var(--hd-green)";
    } catch (error) {
      report("tenkeyOpsAlertsMessage", error);
    } finally {
      finish();
    }
  }

  async function testOpsAlerts() {
    const btn = byId("tenkeyOpsAlertsTest");
    if (btn) btn.disabled = true;
    setMessage("tenkeyOpsAlertsMessage", "시그널로 테스트 알림을 보내는 중입니다...");
    try {
      const res = await stats("alerts.test", {});
      await loadOpsAlerts();
      const dels = Array.isArray(res?.deliveries) ? res.deliveries : [];
      const okN = dels.filter((d) => d.ok).length;
      const errDetail = dels.filter((d) => !d.ok).map((d) => d.detail).filter(Boolean).join(" · ");
      const msgEl = byId("tenkeyOpsAlertsMessage");
      setMessage("tenkeyOpsAlertsMessage", okN > 0
        ? "시그널 테스트 알림 전송 성공! 지금 시그널 앱을 확인해 보세요."
        : `시그널 전송 실패: ${errDetail || "UUID와 인증키를 확인해 주세요."}`, okN === 0);
      if (msgEl && okN > 0) msgEl.style.color = "var(--hd-green)";
    } catch (error) {
      report("tenkeyOpsAlertsMessage", error);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function mountConfig() {
    if (!state.bound) {
      state.bound = true;
      const form = byId("tenkeyConfigForm");
      form.addEventListener("submit", submitConfig);
      form.addEventListener("input", (event) => { if (NUMBER_FIELDS.includes(event.target?.name)) renderBuilds(); });
      byId("tenkeyFreeSaleForm")?.addEventListener("submit", submitFreeSale);
      byId("tenkeySwitchesForm")?.addEventListener("submit", submitSwitches);
      byId("tenkeyHotfixForm")?.addEventListener("submit", submitHotfix);
      byId("tenkeyHotfixReset")?.addEventListener("click", () => fillHotfix({}));
      byId("tenkeyDummyTrickForm")?.addEventListener("submit", submitDummyTrick);
      byId("tenkeyOpsAlertsForm")?.addEventListener("submit", submitOpsAlerts);
      byId("tenkeyOpsAlertsForm")?.addEventListener("input", (event) => {
        if (event.target?.name === "signal_phone") parseCallmebotPaste(event.currentTarget);
        if (["active_start_hour", "active_end_hour", "interval_hours", "max_per_day"].includes(event.target?.name)) {
          updateOpsSchedulePreview();
        }
      });
      byId("tenkeyOpsAlertsTest")?.addEventListener("click", testOpsAlerts);
    }
    loadConfig();
    loadDummyTrick();
    loadOpsAlerts();
  }

  // Shared 21-language notice/mail translation definitions & browser Google Translate helper.
  const CORE_LANGS = [
    ["en", "영어"], ["ja", "일본어"], ["de", "독일어"], ["zh_TW", "중국어(번체)"],
    ["fr", "프랑스어"], ["es", "스페인어"], ["pt", "포르투갈어"],
  ];
  const PACK_LANGS = [
    ["zh_CN", "중국어(간체)"], ["it", "이탈리아어"], ["nl", "네덜란드어"], ["pl", "폴란드어"],
    ["tr", "튀르키예어"], ["ru", "러시아어"], ["uk", "우크라이나어"], ["sv", "스웨덴어"],
    ["nb", "노르웨이어(보크몰)"], ["id", "인도네시아어"], ["vi", "베트남어"], ["th", "태국어"], ["ar", "아랍어"],
  ];
  const ALL_TR_LANGS = [...CORE_LANGS, ...PACK_LANGS];
  const GTX_URL = "https://translate.googleapis.com/translate_a/single";
  const GTX_TARGET = {
    en: "en", ja: "ja", de: "de", zh_TW: "zh-TW", fr: "fr", es: "es", pt: "pt",
    zh_CN: "zh-CN", it: "it", nl: "nl", pl: "pl", tr: "tr", ru: "ru", uk: "uk",
    sv: "sv", nb: "no", id: "id", vi: "vi", th: "th", ar: "ar",
  };
  const GAME_NAME = {
    en: "10key Survival", ja: "ポチサバイバー", de: "Klick-Survival", zh_TW: "咔噠求生",
    fr: "Clic Survie", es: "Clic Survival", pt: "Clique Survival", zh_CN: "咔哒求生",
    it: "10key Survival", nl: "10key Survival", pl: "10key Survival", tr: "10key Survival",
    ru: "10key Survival", uk: "10key Survival", sv: "10key Survival", nb: "10key Survival",
    id: "10key Survival", vi: "10key Survival", th: "10key Survival", ar: "10key Survival",
  };
  const GAME_TOKEN = "TKZQ";
  const trLines = (text) => String(text || "").replace(/\r\n?/g, "\n").split("\n");
  const trShape = (text) => trLines(text).map((line) => (line.trim() ? "t" : "b")).join("");
  const trPause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function browserTranslateOne(source, lang, maxTitleLen = 300, maxBodyLen = 8000) {
    const tl = GTX_TARGET[lang];
    if (!tl) return null;
    for (const delay of [0, 500, 1500]) {
      if (delay) await trPause(delay);
      try {
        const response = await fetch(GTX_URL, {
          method: "POST", credentials: "omit", signal: AbortSignal.timeout(15000),
          body: new URLSearchParams({ client: "gtx", sl: "ko", tl, dt: "t", q: source }),
        });
        const data = await response.json();
        const parts = response.ok && Array.isArray(data?.[0]) ? data[0] : [];
        const out = parts.map((part) => (Array.isArray(part) && typeof part[0] === "string" ? part[0] : "")).join("").replaceAll(GAME_TOKEN, GAME_NAME[lang] || "10key Survival");
        if (!out || trShape(out) !== trShape(source)) continue;
        const [first, ...rest] = trLines(out);
        const text = { title: first.trim(), body: rest.join("\n").trim() };
        if (text.title && text.body && text.title.length <= maxTitleLen && text.body.length <= maxBodyLen) return text;
      } catch { /* next retry */ }
    }
    return null;
  }

  async function browserTranslate({ title, body }, langs, limits = {}) {
    const source = `${title}\n${trLines(body).join("\n")}`.replace(/딸깍\s*서바이벌/g, GAME_TOKEN).replace(/하우스\s*덕/g, "House Duck");
    const maxT = limits.maxTitle || 300;
    const maxB = limits.maxBody || 8000;
    const out = {};
    const queue = [...langs];
    let failed = 0;
    let aborted = false;
    const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
      while (queue.length && !aborted) {
        const lang = queue.shift();
        const text = await browserTranslateOne(source, lang, maxT, maxB);
        if (text) {
          out[lang] = text;
        } else {
          failed += 1;
          if (failed >= 4 && Object.keys(out).length === 0) aborted = true;
        }
      }
    });
    await Promise.all(workers);
    return out;
  }

  // Single Source of Truth for 10KEY issue severity grading (owner 2026-12-25: Critical = 실제 크래시/저장 손상만, 멈춤 후 재개=Medium, 단순 버벅임=Low).
  const SEV_META = {
    critical: { level: "critical", label: "Critical", rank: 4, help: "즉시 조치 필요 (실제 앱 크래시·강제종료·저장 데이터 손상)" },
    high: { level: "high", label: "High", rank: 3, help: "우선 확인 필요 (앱 종료 없는 스크립트·서버 오류·메모리 경고·결제 문의)" },
    medium: { level: "medium", label: "Medium", rank: 2, help: "관찰·개선 권장 (일시 멈춤 후 정상 재개·화면 실패 문구·버그 문의)" },
    low: { level: "low", label: "Low", rank: 1, help: "단순 버벅임·경미한 경고·일반 문의" },
  };
  function issueSeverity(kind, source = "", extraText = "") {
    const src = String(source || "").toLowerCase();
    const k = String(kind || "").toLowerCase().trim();
    if (["unclean_exit", "native_crash", "fatal", "oom", "sigsegv", "sigabrt", "save_issue", "suspect"].includes(k)) {
      return SEV_META.critical;
    }
    if (["script_error", "server_error", "memory_warning", "native_missing", "timeout", "auth_error", "purchase_error"].includes(k)) {
      return SEV_META.high;
    }
    if (["anr_suspect", "stall", "ux_fail"].includes(k)) {
      return SEV_META.medium;
    }
    if (["hitch", "network_retry", "warn"].includes(k)) {
      return SEV_META.low;
    }
    if (src === "ask") {
      const txt = `${k} ${String(extraText || "")}`;
      if (/(결제|환불|구매|사라|초기화|실행\s*안|튕|꺼짐|크래시|crash|refund|payment|purchase|lost\s*save)/i.test(txt)) return SEV_META.high;
      if (/(버그|오류|에러|멈춤|렉|안\s*돼|bug|error|freeze|lag)/i.test(txt)) return SEV_META.medium;
      return SEV_META.low;
    }
    if (/(crash|fatal|oom|panic|corrupt)/i.test(k)) return SEV_META.critical;
    if (/(error|err|fail|timeout|memory)/i.test(k)) return SEV_META.high;
    if (/(anr|stall|freeze|ux)/i.test(k)) return SEV_META.medium;
    if (/(warn|hitch|slow)/i.test(k)) return SEV_META.low;
    return SEV_META.low;
  }
  function triageState(triage) {
    if (!triage || triage.status !== "fixed") {
      return { resolved: false, pendingRelease: false, regressed: false, fixedBuild: triage?.fixed_in_build ?? null };
    }
    if (triage.back) {
      return { resolved: false, pendingRelease: false, regressed: true, fixedBuild: triage.fixed_in_build ?? null };
    }
    const pendingRelease = Boolean(
      triage.pending_release
      || (triage.fixed_in_build != null && triage.live_build != null && Number(triage.fixed_in_build) > Number(triage.live_build))
    );
    return { resolved: true, pendingRelease, regressed: false, fixedBuild: triage.fixed_in_build ?? null };
  }
  function severityBadge(kind, source = "", extraText = "", triage = null) {
    const s = issueSeverity(kind, source, extraText);
    const st = triageState(triage);
    if (st.resolved) {
      if (st.pendingRelease) {
        const tip = `원래 ${s.label} · 다음 빌드(${st.fixedBuild})에서 해결 예정${triage?.note ? ` · ${triage.note}` : ""}`;
        return `<span class="tk-sev" data-sev="next-build" title="${esc(tip)}">다음 빌드 해결</span>`;
      }
      const tip = `원래 ${s.label} · 해결 완료${st.fixedBuild ? ` (빌드 ${st.fixedBuild})` : ""}${triage?.note ? ` · ${triage.note}` : ""}`;
      return `<span class="tk-sev" data-sev="resolved" title="${esc(tip)}">해결됨</span>`;
    }
    const tip = st.regressed ? `${s.help} · 고친 뒤 재발` : s.help;
    return `<span class="tk-sev" data-sev="${s.level}" title="${esc(tip)}">${esc(s.label)}</span>`;
  }

  root.ConsoleTenkey = {
    mountConfig, validate, PRICING_TIERS, GEM_PACK_GRANTS,
    call, stats, report, setMessage, errorText, pager, askReason,
    issueSeverity, severityBadge, triageState,
    tr: { CORE_LANGS, PACK_LANGS, LANGS: ALL_TR_LANGS, browserTranslate },
    fmt: { esc, num, time, shortTime, dayText, duration, raceMs, bytes, pct, platformName, productName, cosmeticName, boardName, faceName, dummyChip, DUMMY_FACES },
  };
})(window);
