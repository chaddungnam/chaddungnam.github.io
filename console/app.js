const CONSOLE_CONFIG = {
  clientId: "557794340183-s188b070e7f543o5f9nm3pfi408ma4kh.apps.googleusercontent.com",
  publishableKey: "sb_publishable_6yAW6MvHsXS9xv8kzu2YKA_D23JWWQ4",
  authUrl: "https://bbgwvpwzkyudbtcgrbtm.supabase.co/functions/v1/admin-auth",
  functionBaseUrl: "https://bbgwvpwzkyudbtcgrbtm.supabase.co/functions/v1",
};

// House Duck game server (one Supabase project for every game on it, separate from Quirky Ball's) — never merged into
// CONSOLE_CONFIG above so the Quirky Ball client's requests stay byte-for-byte unchanged. 10key Survival's admin
// function is tenkey-admin (console/tenkey*.js).
const HOUSEDUCK_CONFIG = {
  functionBaseUrl: "https://frepunpqswciugwoyvxo.supabase.co/functions/v1",
  publishableKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZyZXB1bnBxc3djaXVnd295dnhvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODQsImV4cCI6MjEwNzgxNjc4NH0.BTfi0LS35wVbsgLkdKpvRQN8e0pw2F7-vcJ2UEnWTv4",
  allowedFunctions: ["tenkey-admin", "tenkey-console-stats"],
};

const pageTitles = {
  analytics: "분석",
  "analytics-exclusions": "통계 제외 계정",
  players: "플레이어",
  player: "플레이어 상세",
  operations: "운영",
  purchases: "구매",
  cs: "CS",
  audit: "감사 기록",
  notes: "메모",
  "tenkey-overview": "한눈 요약",
  "tenkey-players": "플레이어",
  "tenkey-retention": "재방문",
  "tenkey-player": "플레이어 상세",
  "tenkey-crashes": "이슈발생",
  "tenkey-reports": "1대1 문의",
  "tenkey-notices": "공지",
  "tenkey-mail": "메일",
  "tenkey-purchases": "수익 · 구매",
  "tenkey-ranking": "랭킹",
  "tenkey-balance": "밸런스",
  "tenkey-config": "운영 설정",
  "tenkey-audit": "감사 기록",
  "tenkey-titles": "칭호",
  "tenkey-watch": "감시",
  "tenkey-issues": "이슈함",
  "tenkey-keep": "데이터 보관",
  "tenkey-perf": "성능",
  "tenkey-economy": "경제 흐름",
  "tenkey-quests": "퀘스트 밸런스",
  "tenkey-ads": "광고 성과",
  "tenkey-tax": "재무 · 세금",
};
const pageDescriptions = {
  analytics: "유입부터 플레이·유지율·수익까지 현재 상태와 다음 판단 근거를 봅니다.",
  "analytics-exclusions": "닉네임이 아니라 서버 계정 식별자로 운영 통계에서 제외된 계정을 확인합니다.",
  players: "계정을 찾고 플레이 기록과 재화 상태를 빠르게 확인합니다.",
  player: "한 플레이어의 계정 상태, 기록, 보상과 변경 이력을 처리합니다.",
  operations: "전체 보상, 최소 지원 버전, QA 권한처럼 영향이 큰 작업을 관리합니다.",
  purchases: "실제 스토어 구매·환불 기록과 검토가 필요한 결제를 확인합니다.",
  cs: "답변이 필요한 문의를 우선순위대로 확인하고 처리합니다.",
  audit: "누가 무엇을 바꿨는지 확인하고 가능한 변경만 안전하게 되돌립니다.",
  notes: "정한 것과 그 이유를 남겨 두고 나중에 같은 판단을 다시 찾습니다.",
  "tenkey-overview": "오늘과 최근 7일의 접속·설치·플레이·이슈발생·결제와 성장·마케팅·AI 검색 핵심 지표(PUR·CPI·ROAS·AIO·AEO)를 한눈에 봅니다.",
  "tenkey-players": "랭킹 서버에 있는 플레이어를 찾고 기록·구매·상태를 확인합니다.",
  "tenkey-retention": "로그인 계정의 재방문 코호트, 첫 행동 흐름과 최근 쉬기 시작한 계정의 고정 진단 신호를 확인합니다.",
  "tenkey-player": "한 플레이어의 계정, 기록, 구매와 젬 장부, 정지 여부를 확인하고 처리합니다.",
  "tenkey-crashes": "앱이 보낸 이슈발생·멈춤·오류 보고를 심각도 등급, 오류 내용, 버전, 기기별로 묶어 보고 로그를 확인합니다.",
  "tenkey-reports": "플레이어가 게임 설정의 문의하기 > 1대1 문의하기로 보낸 글과 답장 이메일을 최신순으로 봅니다. 보관 기간은 아래 표 설명에 서버 값으로 나옵니다. 아래에서 「유튜브에서 공개 소통하기」가 여는 링크를 정합니다.",
  "tenkey-mail": "계정 한 명 또는 전체에 보상을 보내고 수령 상태를 확인합니다.",
  "tenkey-notices": "게임 안 공지를 한국어로 작성·예약합니다. 다른 20개 언어(총 21개 언어)로 자동 번역·수정해 함께 나갑니다.",
  "tenkey-purchases": "Android 무료·iOS 유료 매출 분해, 광고 제거 코호트, 글로벌 고정 가격표(21티어), 스토어 구매·환불 기록과 보석 장부를 확인합니다.",
  "tenkey-ranking": "노멀·마우스모드(시즌·월·분기·레거시)와 레이싱 2주 시즌 랭킹 보드를 앱에 보이는 그대로 봅니다.",
  "tenkey-balance": "모든 판 기록으로 끝난 레벨·이유, DRIFT·로봇 도달, 레벨업 룰렛 스킬, 레이싱·마우스모드·고양이 앞발 라이브 조정값을 관리합니다.",
  "tenkey-config": "Android·iOS 무료·광고 스위치, 전역 기능 스위치(마우스·고양이 앞발·레이싱·결제), 2시간 자동 더미 랭킹, 강제 업데이트와 심사 코드를 관리합니다.",
  "tenkey-audit": "10KEY 관리자 변경(공지·정지·업데이트 번호·밸런스)을 누가 언제 왜 했는지 확인합니다.",
  "tenkey-titles": "서버가 부여한 칭호와 보유자 수를 확인합니다. 개별 플레이어 칭호는 상세 화면에서 관리합니다.",
  "tenkey-watch": "검수 모드·무적 모드 계정과 이번 시즌 TOP10 계정을 모아 보고, 이상한 판이 보이면 바로 처리합니다.",
  "tenkey-issues": "이슈발생(Critical)·앱 이상·1대1 문의를 심각도 등급별로 한곳에서 봅니다. 기본 1일 단위로 최신 이슈부터 확인합니다.",
  "tenkey-keep": "서버가 받는 데이터마다 무엇이 들어 있는지, 어느 빌드가 보내는지, 며칠 두는지, 지금 몇 줄인지, 마지막 정리에서 몇 줄을 지웠는지 봅니다.",
  "tenkey-economy": "젬·스크랩·부품이 날마다 어디서 얼마나 생기고 어디에 얼마나 쓰이는지, 플레이어가 얼마나 쥐고 있는지 봅니다 (서버 장부 기준, 통계 제외 계정 빼고).",
  "tenkey-perf": "폰 앱이 보낸 성능 보고(첫 화면까지 시간, 가장 느린 프레임, 메모리)를 기기·빌드별로, 웹 체험판의 버벅임 보고를 장소별로 봅니다.",
  "tenkey-quests": "일일·주간 퀘스트가 몇 번 제공되고, 완료되고, 수령됐는지와 날마다 나간 젬을 봅니다. 계정은 보이지 않습니다.",
  "tenkey-tax": "사업 전체(모든 게임)의 들어온 돈과 나간 돈을 해마다 모읍니다 (사업 시작일 2026-08-24부터). 스토어 정산서는 서버가 받아 두고, 영수증은 Gmail에서 가져옵니다. 세무사·ELSTER용 CSV를 언제든 받을 수 있습니다.",
  "tenkey-ads": "캠페인·플랫폼별 기록과 구매자(닉네임 완료)를 보고 Google Ads 업로드 파일을 받습니다.",
};

let currentProjectKey = "";
let renderedRouteKey = "";
const byId = (id) => document.getElementById(id);

function confirmChange(title, body) {
  const dialog = byId("confirmDialog");
  if (dialog.open) return Promise.resolve(false);
  byId("confirmTitle").textContent = title;
  byId("confirmBody").textContent = body;
  dialog.returnValue = "cancel";
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true }));
}

window.ConsoleApp = { confirmChange };

function showOnly(elementId) {
  ["loginPanel", "challengePanel", "projectPicker", "consoleApp"].forEach((id) => {
    byId(id).hidden = id !== elementId;
  });
  byId("skipLink").href = elementId === "consoleApp" ? "#mainContent" : `#${elementId}`;
}

function renderAuth(authState = window.ConsoleAuth.snapshot()) {
  byId("userEmail").textContent = authState.email || "";
  byId("challengeEmail").textContent = authState.email || "";
  if (!authState.signedIn) {
    currentProjectKey = "";
    renderedRouteKey = "";
    showOnly("loginPanel");
  } else if (!authState.unlocked) {
    currentProjectKey = "";
    renderedRouteKey = "";
    showOnly("challengePanel");
    byId("challengeAnswer").focus();
  } else if (currentProjectKey) {
    showOnly("consoleApp");
    renderRoute();
  } else {
    showOnly("projectPicker");
  }
}

const QB_ROUTE_PATTERN = /^#\/(analytics(?:-exclusions)?|players|operations|purchases|cs|audit|notes)(?:[/?]|$)/;
// Built from model.js's page list (tenkey-player = a player id under tenkey-players/, so the list covers it).
const TENKEY_ROUTE_PATTERN = new RegExp(`^#\\/(${window.ConsoleModel.tenkeyPages.join("|")})(?:[/?]|$)`);
// Each 10KEY page's mount functions on window.ConsoleTenkey (console/tenkey*.js), one row per page of model.js's list.
const TENKEY_MOUNTS = {
  "tenkey-overview": ["mountOverview"], "tenkey-players": ["mountPlayers"], "tenkey-retention": ["mountRetention"], "tenkey-crashes": ["mountCrashes"],
  "tenkey-reports": ["mountReports"], "tenkey-notices": ["mountNotices"], "tenkey-mail": ["mountMail"], "tenkey-purchases": ["mountPurchases"],
  "tenkey-ranking": ["mountRanking"], "tenkey-balance": ["mountBalance"], "tenkey-audit": ["mountAudit"], "tenkey-config": ["mountConfig", "mountReviewCode"],
  "tenkey-watch": ["mountWatch", "mountRareDraws"], "tenkey-titles": ["mountTitles"], "tenkey-issues": ["mountIssues"], "tenkey-keep": ["mountKeep"], "tenkey-perf": ["mountPerf"],
  "tenkey-economy": ["mountEconomy"],
  "tenkey-quests": ["mountQuests"],
  "tenkey-ads": ["mountAds"],
  "tenkey-tax": ["mountTax"],
};

// One row per game: title in the sidebar, its <nav>, the hash routes it owns and its landing page.
const PROJECTS = {
  quirky_ball: { title: "Quirky Ball", nav: "consoleNav", routePattern: QB_ROUTE_PATTERN, home: "#/analytics" },
  tenkey: { title: "10key Survival", nav: "tenkeyNav", routePattern: TENKEY_ROUTE_PATTERN, home: "#/tenkey-overview" },
};

function selectProject(projectKey) {
  const project = PROJECTS[projectKey];
  if (!project) return;
  currentProjectKey = projectKey;
  byId("currentProject").textContent = project.title;
  Object.values(PROJECTS).forEach((entry) => { byId(entry.nav).hidden = entry !== project; });
  showOnly("consoleApp");
  const nextHash = project.routePattern.test(window.location.hash) ? window.location.hash : project.home;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    renderRoute();
  }
}

function returnToProjectPicker() {
  currentProjectKey = "";
  showOnly("projectPicker");
}

function renderRoute() {
  if (!currentProjectKey || !window.ConsoleAuth.isUnlocked()) return;
  const route = window.ConsoleModel.routeFromHash(window.location.hash);
  document.querySelectorAll(".route-view").forEach((view) => {
    view.hidden = view.dataset.route !== route.page;
  });
  document.querySelectorAll(Object.values(PROJECTS).map((entry) => `#${entry.nav} a`).join(", ")).forEach((link) => {
    const parent = route.page === "player" ? "players" : route.page === "tenkey-player" ? "tenkey-players" : route.page;
    if (link.dataset.page === route.page || link.dataset.page === parent) {
      link.setAttribute("aria-current", "page");
      if (link.classList?.contains("nav-archive-item")) {
        byId("tenkeyNav")?.classList?.add("is-archive-open");
        byId("tenkeyNavArchiveToggle")?.setAttribute?.("aria-expanded", "true");
      }
    } else link.removeAttribute("aria-current");
  });
  const routeKey = `${route.page}:${route.userId || ""}`;
  const routeChanged = routeKey !== renderedRouteKey;
  renderedRouteKey = routeKey;
  byId("pageTitle").textContent = pageTitles[route.page] || "분석";
  byId("pageDescription").textContent = pageDescriptions[route.page] || pageDescriptions.analytics;
  byId("consoleStatus").textContent = `${byId("pageTitle").textContent} 화면`;
  byId("mainContent").focus({ preventScroll: true });
  if (routeChanged && typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "auto" });
  if (route.page === "analytics") { window.ConsoleAnalytics.mount(); window.ConsoleLab?.loadAnalytics(); }
  if (route.page === "analytics-exclusions") window.ConsoleAnalyticsExclusions.mount();
  if (route.page === "players") window.ConsolePlayers.mountList();
  if (route.page === "player") window.ConsolePlayers.mountDetail(route.userId);
  if (route.page === "operations") { window.ConsoleOperations.mount(); window.ConsoleLiveops?.mount(); }
  if (route.page === "purchases") window.ConsolePurchases.mount();
  if (route.page === "cs") { window.ConsoleCs.mount(); window.ConsoleLab?.loadReports(); }
  if (route.page === "audit") window.ConsoleAudit.mount();
  if (route.page === "notes") window.ConsoleNotes.mount();
  if (route.page === "tenkey-player") window.ConsoleTenkey.mountPlayer(route.userId);
  (TENKEY_MOUNTS[route.page] || []).forEach((name) => window.ConsoleTenkey[name]?.());
}

function challengeErrorMessage(error) {
  const messages = {
    challenge_invalid: "답이 맞지 않습니다.",
    challenge_locked: "시도가 잠겼습니다. 15분 뒤 다시 시도해 주세요.",
    admin_required: "이 Google 계정에는 관리자 권한이 없습니다.",
    invalid_google_identity: "Google 로그인이 만료되었습니다. 다시 로그인해 주세요.",
    server_not_configured: "서버 인증 설정이 아직 완료되지 않았습니다.",
  };
  return messages[error?.message] || "관리자 확인을 완료하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}

byId("challengeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const answerInput = byId("challengeAnswer");
  const finishRequest = window.ConsoleUiState.beginRequest(event.currentTarget);
  if (!finishRequest) return;
  let failed = false;
  window.ConsoleUiState.setMessage(byId("challengeMessage"), "확인 중...");
  try {
    await window.ConsoleAuth.unlock(answerInput.value);
    window.ConsoleUiState.setMessage(byId("challengeMessage"), "");
  } catch (error) {
    if (error?.message === "invalid_google_identity") {
      window.ConsoleUiState.setMessage(byId("challengeMessage"), "");
      window.ConsoleUiState.setMessage(byId("loginMessage"), challengeErrorMessage(error), true);
      window.ConsoleAuth.logout();
    } else {
      failed = true;
      window.ConsoleUiState.setMessage(byId("challengeMessage"), challengeErrorMessage(error), true);
    }
  } finally {
    answerInput.value = "";
    finishRequest();
    if (failed) answerInput.focus();
  }
});

byId("projectQuirkyBall").addEventListener("click", () => selectProject("quirky_ball"));
byId("projectTenkey").addEventListener("click", () => selectProject("tenkey"));
byId("tenkeyNavArchiveToggle")?.addEventListener("click", () => {
  const nav = byId("tenkeyNav");
  const btn = byId("tenkeyNavArchiveToggle");
  if (!nav || !btn) return;
  const open = nav.classList.toggle("is-archive-open");
  btn.setAttribute("aria-expanded", String(open));
});
byId("changeProjectButton").addEventListener("click", returnToProjectPicker);
["challengeLogout", "pickerLogout", "logoutButton"].forEach((id) => byId(id).addEventListener("click", () => window.ConsoleAuth.logout()));
byId("refreshRouteButton").addEventListener("click", () => {
  const button = byId("refreshRouteButton");
  button.classList.add("is-refreshing");
  renderRoute();
  window.setTimeout(() => button.classList.remove("is-refreshing"), 650);
});
byId("scrollToTop").addEventListener("click", () => {
  if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "smooth" });
});
byId("mainContent").addEventListener("click", (event) => {
  const button = event.target.closest("[data-console-jump]");
  if (!button) return;
  const target = byId(button.dataset.consoleJump);
  if (!target) return;
  for (let node = target; node; node = node.parentElement) {
    if (node.tagName === "DETAILS") node.open = true;
  }
  target.scrollIntoView({ block: "start", behavior: "auto" });
  const focus = target.matches("details") ? target.querySelector("summary") : target.querySelector("h2, h3");
  if (focus) { if (!target.matches("details")) focus.tabIndex = -1; focus.focus({ preventScroll: true }); }
});
window.addEventListener("scroll", () => {
  byId("scrollToTop").hidden = !(Number(window.scrollY) > 640);
});
window.addEventListener("hashchange", renderRoute);
window.addEventListener("console-auth-change", (event) => renderAuth(event.detail));

(async () => {
  window.ConsoleAPI.initialize({ functionBaseUrl: CONSOLE_CONFIG.functionBaseUrl });
  window.ConsoleAPI.initializeProject?.("houseduck", HOUSEDUCK_CONFIG);
  const finishLogin = window.ConsoleUiState.beginRequest(byId("loginPanel"));
  window.ConsoleUiState.setMessage(byId("loginMessage"), "Google 로그인 버튼을 불러오는 중입니다.");
  try {
    const authState = await window.ConsoleAuth.initialize(CONSOLE_CONFIG);
    window.GmailAPI.initialize({ clientId: CONSOLE_CONFIG.clientId });
    window.ConsoleUiState.setMessage(byId("loginMessage"), "");
    renderAuth(authState);
  } catch (_error) {
    renderAuth({ signedIn: false, unlocked: false, email: "" });
    window.ConsoleUiState.setMessage(byId("loginMessage"), "Google 로그인 버튼을 불러오지 못했습니다. 공개 주소에서 다시 열어 주세요.", true);
  } finally {
    finishLogin?.();
  }
})();
