#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
console_dir="$repo_dir/console"

if ! command -v rg >/dev/null 2>&1; then
  rg() {
    if [[ " $* " == *" -F "* ]]; then grep -R "$@"; else grep -E -R "$@"; fi
  }
fi

for path in index.html styles.css model.js auth.js api.js app.js tenkey.js tenkey-overview.js tenkey-players.js tenkey-unlocks.js tenkey-crashes.js tenkey-notices.js tenkey-more.js tenkey-balance.js tenkey-reports.js tenkey-keep.js tenkey-issues.js tenkey-perf.js tenkey-economy.js tenkey-tax.js tax-receipts.js tenkey-quests.js tenkey-ads.js players.js analytics-exclusions.js announcement-editor.js operations.js purchases-model.js purchases.js audit.js gmail-model.js gmail-api.js cs-intelligence.js cs-templates.js cs.js; do
  test -f "$console_dir/$path"
done
rg -F -q 'https://www.googleapis.com/auth/gmail.modify' "$console_dir/gmail-api.js"
rg -F -q 'window.ConsoleCs.mount()' "$console_dir/app.js"
rg -F -q 'textContent = root.GmailModel.extractMessageText' "$console_dir/cs.js"
rg -F -q 'root.ConsoleApp.confirmChange("답변 발송 최종 확인"' "$console_dir/cs.js"
rg -F -q 'return { sent, statusUpdated }' "$console_dir/gmail-api.js"

rg -q 'id="googleButton"' "$console_dir/index.html"
rg -q '내가 처음 한 게임 이름은?' "$console_dir/index.html"
rg -q 'id="challengeForm"' "$console_dir/index.html"
rg -q 'id="consoleApp"' "$console_dir/index.html"
rg -q 'data-route="analytics"' "$console_dir/index.html"
rg -q 'data-route="analytics-exclusions"' "$console_dir/index.html"
rg -q 'data-route="players"' "$console_dir/index.html"
rg -q 'data-route="operations"' "$console_dir/index.html"
rg -q 'data-route="purchases"' "$console_dir/index.html"
rg -q 'id="purchaseFilterForm"' "$console_dir/index.html"
rg -q 'id="purchaseSummary"' "$console_dir/index.html"
rg -q 'id="purchasesTable"' "$console_dir/index.html"
rg -q 'id="purchaseSyncStatus"' "$console_dir/index.html"
rg -F -q 'window.ConsolePurchases.mount()' "$console_dir/app.js"
rg -F -q 'window.ConsoleAnalyticsExclusions.mount()' "$console_dir/app.js"
rg -F -q 'action: "purchases.list"' "$console_dir/purchases.js"
rg -F -q 'rangeDays: Number(byId("purchaseRange").value)' "$console_dir/purchases.js"
rg -q 'data-route="cs"' "$console_dir/index.html"
rg -q 'data-route="audit"' "$console_dir/index.html"
! rg -q -i 'hexaworld|Comrade' "$console_dir/index.html" "$console_dir/app.js"
rg -q 'data-route="tenkey-overview"' "$console_dir/index.html"
rg -q 'data-route="tenkey-crashes"' "$console_dir/index.html"
rg -q 'data-route="tenkey-notices"' "$console_dir/index.html"
rg -F -q 'postProject("houseduck", "tenkey-admin"' "$console_dir/tenkey.js"
# 11-17: 이슈함 / 데이터 보관 / 성능 pages; every retention number comes from keep.get (data-tk-keep), none is written in a page.
rg -q 'data-route="tenkey-issues"' "$console_dir/index.html"
rg -q 'data-route="tenkey-keep"' "$console_dir/index.html"
rg -q 'data-route="tenkey-perf"' "$console_dir/index.html"
rg -q 'data-route="tenkey-quests"' "$console_dir/index.html"
rg -F -q '"tenkey-console-stats", { action, params }' "$console_dir/tenkey.js"
rg -F -q '"keep.get"' "$console_dir/tenkey-keep.js"
rg -F -q '"issues.list"' "$console_dir/tenkey-issues.js"
rg -F -q '"telemetry.get"' "$console_dir/tenkey-perf.js"
rg -F -q '"quest.balance"' "$console_dir/tenkey-quests.js"
rg -F -q '"balance.v4"' "$console_dir/tenkey-balance.js"
rg -F -q 'QA_WORLD_SEED' "$console_dir/tenkey-issues.js"
rg -q 'data-tk-keep="issue_reports"' "$console_dir/index.html"
! rg -q '7일만|7일 보관|service_role|기록 삭제|계정 삭제' "$console_dir"/index.html "$console_dir"/tenkey*.js
rg -q 'id="projectTenkey"' "$console_dir/index.html"
rg -q '자동 동기화 미연동' "$console_dir/index.html"
rg -q 'sessionStorage' "$console_dir/auth.js"
rg -q 'X-Admin-Session' "$console_dir/auth.js"
rg -q 'admin-auth' "$console_dir/app.js"
rg -q 'name="reason"' "$console_dir/index.html"
rg -q 'expectedVersion' "$console_dir/players.js"
rg -q 'mutations_enabled' "$console_dir/players.js"
rg -q 'safeConsoleReturnHash' "$console_dir/model.js" "$console_dir/players.js"
rg -q 'pendingRequests' "$console_dir/operations.js"
rg -q 'id="playerDirection"' "$console_dir/index.html"
rg -q 'analytics_exclusions.list' "$console_dir/analytics-exclusions.js" "$console_dir/players.js"
rg -q 'id="csWeeklyBrief"' "$console_dir/index.html"
rg -q 'data-cs-view="kanban"' "$console_dir/index.html"
rg -q 'data-cs-view="calendar"' "$console_dir/index.html"
rg -q 'id="csKanban"' "$console_dir/index.html"
rg -q 'id="csCalendar"' "$console_dir/index.html"
rg -q 'data-calendar-range="week"' "$console_dir/index.html"
rg -q 'data-calendar-range="month"' "$console_dir/index.html"
rg -q 'data-calendar-range="year"' "$console_dir/index.html"
rg -q 'id="csThreadSummary"' "$console_dir/index.html"
rg -q 'name="templateKey"' "$console_dir/index.html"
rg -q 'overflow-y: auto' "$console_dir/styles.css"
rg -F -q 'max-height: min(62vh, 680px)' "$console_dir/styles.css"
rg -q 'action: "audit.revert"' "$console_dir/audit.js"
# 10KEY (10key Survival) force-update page: second project card, its own menu, pages and tenkey-admin actions.
rg -q 'id="tenkeyNav"' "$console_dir/index.html"
rg -q 'data-route="tenkey-config"' "$console_dir/index.html"
rg -q 'id="tenkeyConfigForm"' "$console_dir/index.html"
rg -F -q '"tenkey-config": ["mountConfig", "mountReviewCode"]' "$console_dir/app.js"  # TENKEY_MOUNTS (11-17)
rg -F -q '"config.get"' "$console_dir/tenkey.js"
rg -F -q '"config.set"' "$console_dir/tenkey.js"
for action in reward_mail.broadcast min_version.update qa_access.set; do
  rg -F -q "action: \"$action\"" "$console_dir/operations.js"
done
if rg -q '제목<input name="title"|본문<textarea name="body" maxlength="800"' "$console_dir/index.html"; then
  echo "reward mail must use fixed localization templates" >&2
  exit 1
fi

if rg -n -i 'service[_-]?role|admin_challenge|gmail.*access.*token|password\s*=' "$console_dir"; then
  echo "console contains a server secret or secret assignment" >&2
  exit 1
fi

if rg -n 'localStorage|sessionStorage|indexedDB|document\.cookie|console\.(log|warn|error)|/functions/.*gmail' "$console_dir/gmail-api.js" "$console_dir/gmail-model.js"; then
  echo "Gmail token or mail data must stay in browser memory and out of logs/proxies" >&2
  exit 1
fi

if rg -n 'https://www\.googleapis\.com/auth/gmail\.' "$console_dir/gmail-api.js" |
  grep -F -v 'https://www.googleapis.com/auth/gmail.modify'; then
  echo "Gmail scope is broader than gmail.modify" >&2
  exit 1
fi

if rg -n '/rest/v1/(analytics_events|account_states|game_records)' "$console_dir"; then
  echo "console must use secured Edge Functions" >&2
  exit 1
fi

if rg -n '기록 삭제|계정 삭제' "$console_dir"; then
  echo "console must use correction/exclusion language, not destructive deletion" >&2
  exit 1
fi

# QB-119 — 광고 실패 reason·날짜 분해가 콘솔 표에 실제로 붙어 있는지 고정한다.
# 서버가 breakdown을 돌려줘도 콘솔이 렌더링하지 않으면 콘솔에서는 여전히 안 보인다.
rg -F -q '<th>실패 사유</th><th>일별 실패(최근순)</th>' "$console_dir/index.html"
rg -F -q 'function formatAdFailureReasons(' "$console_dir/analytics.js"
rg -F -q 'function formatAdFailureDays(' "$console_dir/analytics.js"
rg -F -q 'formatAdFailureReasons(row.failuresByReason)' "$console_dir/analytics.js"
rg -F -q 'formatAdFailureDays(row.failuresByDay)' "$console_dir/analytics.js"

# 광고 피로도는 전체 광고가 아니라 강제 전면광고로 판단하고, 기존 이벤트만으로
# 신규 유입 품질과 광고 제거 구매 퍼널을 운영 화면에 표시한다.
rg -q 'id="acquisitionQuality"' "$console_dir/index.html"
rg -q 'id="adFormatSummary"' "$console_dir/index.html"
rg -q 'id="removeAdsFunnel"' "$console_dir/index.html"
rg -F -q 'QA 기능·TestFlight·Google Play 테스트 결제를 제외한 운영 구매만' "$console_dir/index.html"
rg -F -q 'const purchaseExclusions = state.payload?.purchaseExclusions' "$console_dir/analytics.js"
rg -F -q 'function renderDecisionPanels()' "$console_dir/analytics.js"
rg -F -q 'format === "interstitial"' "$repo_dir/analytics/pulse-model.js"
rg -F -q 'first_open", "첫 실행"' "$repo_dir/analytics/pulse-model.js"

node "$repo_dir/scripts/test_console_audit_navigation.js"
node "$repo_dir/scripts/test_console_request_safety.js"
node "$repo_dir/scripts/test_tenkey_console.js"
echo "House Duck console contract: PASS"

# Console 2.0 uses existing admin gates; new reads fail independently of 1.x panels.
for path in lab.js liveops.js; do
  test -f "$console_dir/$path"
  node --check "$console_dir/$path"
done
for element in liveopsPanel rankingPanel labAnalyticsPanel issueReportsPanel purchaseEnvironment; do
  rg -F -q "id=\"$element\"" "$console_dir/index.html"
done
rg -F -q 'action:"lab.get"' "$console_dir/lab.js"
rg -F -q "action:'liveops.preview'" "$console_dir/liveops.js"
rg -F -q 'ConsoleApp.confirmChange' "$console_dir/liveops.js"
rg -F -q 'pending.set(form,{fingerprint,requestId})' "$console_dir/liveops.js"
rg -F -q '표본 부족' "$console_dir/model.js"
rg -F -q '@media (max-width: 600px)' "$console_dir/styles.css"
node "$repo_dir/scripts/test_console_model.js"
node "$repo_dir/scripts/test_tenkey_outside_links.js"

# 메모(판단 기록) 페이지: 명시 저장 + 저장 안 한 변경 경고 + 삭제 확인
test -f "$console_dir/notes.js"
rg -q 'data-route="notes"' "$console_dir/index.html"
rg -q 'href="#/notes" data-page="notes"' "$console_dir/index.html"
rg -F -q 'window.ConsoleNotes.mount()' "$console_dir/app.js"
rg -F -q 'action: "notes.save"' "$console_dir/notes.js"
rg -F -q 'action: "notes.delete"' "$console_dir/notes.js"
rg -F -q 'beforeunload' "$console_dir/notes.js"
rg -F -q 'root.ConsoleApp.confirmChange("메모 삭제"' "$console_dir/notes.js"
