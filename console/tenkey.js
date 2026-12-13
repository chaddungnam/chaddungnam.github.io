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
    invalid_url: "유튜브 주소(https://youtube.com · www.youtube.com · m.youtube.com · youtu.be)만 넣을 수 있습니다. 비우면 기본 채널로 돌아갑니다.",
    reason_required: "변경 이유를 입력해 주세요.",
    invalid_knobs: "바꿀 밸런스 조정값이 없습니다.",
    invalid_knob_value: "밸런스 조정값은 0.70 ~ 1.30 사이의 숫자로 입력해 주세요.",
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
    invalid_season: "시즌 키 형식을 확인해 주세요 (예: week 또는 w2026-12-07).",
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
    invalid_source: "이슈 종류(크래시·앱 이상·1대1 문의)가 맞지 않습니다. 목록을 다시 불러와 주세요.",
    invalid_status: "상태는 열림·확인함·고침 가운데 하나를 골라 주세요.",
    invalid_build: "고친 빌드 번호는 1 이상의 정수로 입력해 주세요. 서버 쪽에서 고쳤으면 비워 두세요.",
    invalid_note: "메모는 300자까지 쓸 수 있습니다.",
    invalid_kind: "이 묶음의 종류 값이 맞지 않습니다. 목록을 다시 불러와 주세요.",
    invalid_receipt: "문의 번호가 맞지 않습니다. 목록을 다시 불러와 주세요.",
    ambiguous: "같은 문의 번호가 둘 이상이라 고를 수 없습니다. 서버에서 직접 확인해 주세요.",
    admin_session_required: "로그인이 만료되었습니다. 다시 로그인하면 7일 동안 유지됩니다.",
    admin_required: "이 Google 계정은 관리자 목록에 없습니다. 다른 관리자 계정으로 전환해 주세요.",
    origin_not_allowed: "허용되지 않은 주소에서 접속했습니다. houseduck.in에서 다시 열어 주세요.",
    admin_check_failed: "관리자 확인 서버에 일시적으로 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    console_invalid_response: "서버 응답을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    console_request_failed: "요청을 처리하지 못했습니다.",
  };
  const state = { bound: false, config: null };
  const pendingRequests = new WeakMap();

  const errorText = (error) => {
    if (error?.message === "rpc_failed") return `서버가 요청을 거부했습니다: ${error.detail || "알 수 없는 오류"}`;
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
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }) : "—";
  };
  const duration = (ms) => {
    const sec = Math.round(Number(ms) / 1000);
    if (!Number.isFinite(sec) || sec < 0) return "—";
    return sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec}초`;
  };
  const bytes = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    if (n >= 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
    return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`;
  };
  const pct = (part, whole) => (Number(whole) > 0 ? `${Math.round(Number(part) / Number(whole) * 1000) / 10}%` : "—");
  // The platform names the game sends (a run's platform, an install ping, a crash report): OS.get_name() lowercased for the
  // store apps and desktop builds, "web" for a web build with no portal, the portal builds by name. "mobile" = a guest
  // account the server cannot place (no stored run, no sign-in from the game's own HTTP client).
  const PLATFORM_NAMES = {
    android: "Android", ios: "iOS", windows: "Windows", macos: "Mac", linux: "Linux", steam: "Steam (PC)",
    web: "웹 (공통)", web_nekoland: "웹 · 네코랜드", web_gamepix: "웹 · GamePix", web_crazygames: "웹 · CrazyGames", crazygames: "웹 · CrazyGames", web_itch: "웹 · itch.io",
    mobile: "모름", unknown: "모름", supabase: "앱 계정", nekoland: "네코랜드" };
  // Store product ids as the owner knows them (owner 2026-11-12: raw ids like tk_gems_450 told nothing). Unknown ids stay as they are.
  const PRODUCT_NAMES = {
    tk_transformer: "로봇 팩", tk_transformer_offer: "로봇 팩 (할인)",
    tk_starter_pack: "초반 돌파 패키지", tk_starter_7d: "7일 스타터 패키지",
    tk_lv5_pack: "Lv 5 돌파 패키지", tk_lv10_pack: "Lv 10 돌파 패키지", tk_lv15_pack: "Lv 15 돌파 패키지",
    tk_mouse_mode: "마우스모드 해금", tk_mouse_pack: "마우스모드 돌파 패키지", tk_mouse_pack_offer: "마우스모드 돌파 패키지 (할인)",
    tk_hard_mode: "마우스모드 해금 (구)", tk_hard_pack: "마우스모드 팩 (구)", tk_hard_pack_offer: "마우스모드 팩 할인 (구)",
    tk_race_mode: "미니게임: 레이싱 모드 해금", tk_vip_attendance: "부티크 보석출석", tk_remove_ads: "광고 제거", tk_revive_pass: "리바이브 패스",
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
  const productName = (id) => { const g = /^tk_gems_(\d+)$/.exec(String(id || "")); return g ? `젬 ${g[1]}개` : PRODUCT_NAMES[id] || String(id || "—"); };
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
    const androidUrl = links.android || config.store_url_android || "";
    const iosUrl = links.ios || config.store_url_ios || "";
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

  const SWITCH_KEYS = [
    ["race_open_103", "1.0.3 레이싱 모드 정식 공개 (race_open_103)"],
    ["race_open", "1.0.2 구버전 레이싱 공개 (race_open)"],
    ["hard_open", "마우스모드 플레이 공개 (hard_open)"],
    ["hard_sale_open", "마우스모드 상점 판매 (hard_sale_open)"],
    ["iap_open", "인앱 결제 활성화 (iap_open)"],
  ];

  function fillForm(config) {
    const fields = byId("tenkeyConfigForm").elements;
    fields.minVersionCode.value = config.min_version_code ?? 0;
    fields.minBuildIos.value = config.min_build_ios ?? 0;
    fields.offlineOpen.checked = config.offline_open === true;
    const freeSaleForm = byId("tenkeyFreeSaleForm");
    const freeBadge = byId("tenkeyFreeSaleState");
    const freeOn = config.free_sale === true;
    if (freeSaleForm?.elements?.freeSale) freeSaleForm.elements.freeSale.checked = freeOn;
    if (freeBadge) {
      if (config.free_sale === undefined) {
        freeBadge.dataset.tone = "quiet";
        freeBadge.textContent = "미수신 (서버 1.0.3 대기)";
      } else {
        freeBadge.dataset.tone = freeOn ? "risk" : "good";
        freeBadge.textContent = freeOn ? "켜짐 (신규 모바일 계정 광고 ON)" : "꺼짐 (유료 앱 · 광고 OFF)";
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
    renderLinks(config);
    renderBuilds();
  }

  async function submitFreeSale(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finishRequest = root.ConsoleUiState.beginRequest(form);
    if (!finishRequest) return;
    try {
      if (!form.reportValidity()) return;
      const on = Boolean(form.elements.freeSale.checked);
      const reason = String(form.elements.reason.value ?? "").trim();
      if (!reason) {
        setMessage("tenkeyFreeSaleMessage", errorText({ message: "reason_required" }), true);
        return;
      }
      const desc = on
        ? "모바일 무료 세일을 켭니다.\n세일 중 새로 만드는 모바일 계정만 광고가 켜지며, 기존 계정은 광고 없음으로 유지됩니다."
        : "모바일 무료 세일을 끕니다.\n이후 새로 만드는 모바일 계정은 광고 없음(paid_app)으로 시작합니다.";
      if (!await root.ConsoleApp.confirmChange("모바일 무료 세일 변경", `${desc}\n사유: ${reason}`)) return;
      setMessage("tenkeyFreeSaleMessage", "적용하는 중입니다...");
      const result = await call("free_sale.set", { on, reason }, form);
      state.config = { ...(state.config || {}), free_sale: Boolean(result.data?.free_sale ?? on) };
      fillForm(state.config);
      form.elements.reason.value = "";
      setMessage("tenkeyFreeSaleMessage", on ? "모바일 무료 세일을 켰습니다." : "모바일 무료 세일을 껐습니다.");
    } catch (error) {
      report("tenkeyFreeSaleMessage", error);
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

  function mountConfig() {
    if (!state.bound) {
      state.bound = true;
      const form = byId("tenkeyConfigForm");
      form.addEventListener("submit", submitConfig);
      form.addEventListener("input", (event) => { if (NUMBER_FIELDS.includes(event.target?.name)) renderBuilds(); });
      byId("tenkeyFreeSaleForm")?.addEventListener("submit", submitFreeSale);
      byId("tenkeySwitchesForm")?.addEventListener("submit", submitSwitches);
    }
    loadConfig();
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
    const done = await Promise.all(langs.map(async (lang) => [lang, await browserTranslateOne(source, lang, maxT, maxB)]));
    return Object.fromEntries(done.filter(([, text]) => text));
  }

  root.ConsoleTenkey = {
    mountConfig, validate,
    call, stats, report, setMessage, errorText, pager, askReason,
    tr: { CORE_LANGS, PACK_LANGS, LANGS: ALL_TR_LANGS, browserTranslate },
    fmt: { esc, num, time, shortTime, dayText, duration, raceMs, bytes, pct, platformName, productName, cosmeticName, boardName, faceName, dummyChip, DUMMY_FACES },
  };
})(window);
