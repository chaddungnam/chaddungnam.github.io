// 10key Survival: 밸런스. Every finished run's short anonymous record (tenkey.run_stats_v1, owner 2026-10-25) and its timeline
// (run_trace_v1), read through tenkey-console-stats "balance.v4" (owner 2026-11-17: "클라이언트에 밸런스 기록, 어느 숫자를 바꿔야 하는지
// 보이게"); a server without it answers unknown_action and tenkey-admin "balance.get" (admin_balance_v3) is read as before: where and
// why runs end, how far DRIFT and the robot go, which level-up cards are taken and when, the mobs met, per day / build / knob
// version, and from v4 the account-growth bands, level bands, offered vs picked cards, idle time and the run counters, with a
// "여기 보기" mark where the reading guide (docs/server/tenkey_server.md 25) says to look. The device filter starts on 앱 (TK-482:
// the web demo ends at Lv 3, so its runs never steer the main curve; they are listed apart). Keyed by a random install id.
// Below it the four server balance values (tenkey-admin config.get "balance" / knobs.set): store apps take them at launch
// and use them from the next run; each save is a new version the runs above are split by.
// The detailed dials (owner 11-25: "콘솔에도 반영수치 보여줄 수 있도록") come from the server's one table
// (tenkey_private.balance_tune_bounds via config.get "balance_bounds"): label, group, range, integer, the 1.0.1 code default.
// Each dial shows the value the apps get now: the server's, or "기본값 X" when unset. A new dial = one server row, no edit here.
(function attachConsoleTenkeyBalance(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, duration, pct, time } = T.fmt;
  const byId = (id) => document.getElementById(id);
  // bounds: undefined = not read yet, null = a server without the table (dials hidden, a save never sends tune).
  // target: "103" = live 1.0.3+/1.0.5/1.0.6 (balance_103 / knobs103.set, default), "102" = legacy 1.0.2 (balance / knobs.set).
  const state = { bound: false, q: { days: 7, build: "", mode: "", platform: "app" }, bounds: undefined, tune: {}, target: "103", tuneGroup: "all", tuneQuery: "", knobsByTarget: { "102": null, "103": null } };
  const KNOBS = ["xp_scale", "mouse_pace", "battery_drain_scale", "robot_power_scale"];
  const KNOB_NAMES = { xp_scale: "경험치 배율", mouse_pace: "마우스 속도", battery_drain_scale: "배터리 소모 배율", robot_power_scale: "로봇 공격력" };
  const TUNE_BUILDS = "읽는 빌드: 라이브 스토어 앱 (1.0.5 · 1.0.6+, 기본 선택) · 1.0.2 구버전은 상단 레거시 탭에서 별도 관리 · 웹은 일일 퀘스트 목표만";
  const TUNE_SCOPE = { "강화 비용": "강화 화면 가격 = 서버 청구 가격 · 앱을 켤 때 받은 값 · 마우스모드 포함", "보상": "판 밖 · 퀘스트/광고/룰렛 보상 · 앱을 켤 때 받은 값", "해금": "홈 HUD · 하단 탭 해금 필요 판수 · 앱·웹 켤 때 받은 값", "초대": "친구 초대 이벤트 3단계 누적 보상 · 14일 유효기간 · 입력 조건 · 즉시 서버 반영", "레이싱": "레이싱 · 고양이 앞발 미니게임 · 판 시작 때 고정", "압박": "노멀 후반 · 마우스모드 체력/피해/체험 설정", "기판": "노멀 기본 타격속도 · 키캡 내구도" };
  const BALANCE_DIAL_META = [
    { name: "drift_speed_base", group: "DRIFT", label: "DRIFT 기본 속도 배율", min: 1.0, max: 1.3, step: 0.01, int: false, default: 1.02, since: "1.0.3" },
    { name: "drift_speed_top", group: "DRIFT", label: "DRIFT 최고 속도 배율", min: 1.15, max: 1.7, step: 0.01, int: false, default: 1.15, since: "1.0.3" },
    { name: "drift_straight_mult", group: "DRIFT", label: "DRIFT 직진 타격 배율", min: 0.8, max: 3.0, step: 0.05, int: false, default: 1.05, since: "1.0.3" },
    { name: "drift_snap_burst_sec", group: "DRIFT", label: "90° 스냅 서지 지속(초)", min: 0.2, max: 1.5, step: 0.02, int: false, default: 0.48, since: "1.0.3" },
    { name: "drift_snap_mult", group: "DRIFT", label: "DRIFT 스냅 서지 절단 배율", min: 1.2, max: 6.0, step: 0.05, int: false, default: 1.55, since: "1.0.3" },
    { name: "drift_drain_wear_x", group: "DRIFT", label: "DRIFT 내구·배터리 소모 비중", min: 0.4, max: 1.2, step: 0.05, int: false, default: 0.95, since: "1.0.3" },
    { name: "late_lv10_hp_mult", group: "압박", label: "Lv 10–14+ 키캡 내구 배율", min: 1.0, max: 2.5, step: 0.02, int: false, default: 1.52, since: "1.0.3" },
    { name: "late_lv10_tempo_mult", group: "압박", label: "Lv 10–14+ 위협 템포 배율", min: 1.0, max: 2.0, step: 0.02, int: false, default: 1.28, since: "1.0.3" },
    { name: "hit_wear", group: "압박", label: "노멀·DRIFT 타격당 기본 내구 마모", min: 0.02, max: 0.12, step: 0.002, int: false, default: 0.056, since: "1.0.3" },
    { name: "brink_enabled", group: "압박", label: "빈사 생존 버퍼 (0=끔, 1=켬)", min: 0, max: 1, step: 1, int: true, default: 1, since: "1.0.3" },
    { name: "ovc_from_lv", group: "오버클럭", label: "오버클럭 키가 처음 나오는 레벨", min: 1, max: 5, step: 1, int: true, default: 3, since: "1.0.3" },
    { name: "prd_enabled", group: "보상", label: "비과금 인런 PRD (0=끔, 1=켬)", min: 0, max: 1, step: 1, int: true, default: 1, since: "1.0.3" },
    { name: "free7d_runs", group: "해금", label: "7일 출석체크 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 2, since: "1.0.6" },
    { name: "remove_ads_runs", group: "해금", label: "홈 광고제거 HUD 노출 필요 판수", min: 0, max: 10, step: 1, int: true, default: 3, since: "1.0.6" },
    { name: "quest_runs", group: "해금", label: "퀘스트 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 3, since: "1.0.6" },
    { name: "report_runs", group: "해금", label: "홈 제보 HUD 노출 필요 판수", min: 0, max: 10, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "friends_runs", group: "해금", label: "홈 친구 HUD 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "mailbox_runs", group: "해금", label: "홈 우편함 HUD 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "race_home_runs", group: "해금", label: "홈 레이싱 진입판 노출 필요 판수", min: 0, max: 10, step: 1, int: true, default: 2, since: "1.0.6" },
    { name: "starter7d_runs", group: "해금", label: "홈 7일 스타터 HUD 노출 필요 판수", min: 0, max: 10, step: 1, int: true, default: 0, since: "1.0.6" },
    { name: "tab_research_runs", group: "해금", label: "하단 강화 탭 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "tab_modules_runs", group: "해금", label: "하단 모듈 탭 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "tab_ranking_runs", group: "해금", label: "하단 랭킹 탭 해금 필요 판수", min: 0, max: 10, step: 1, int: true, default: 2, since: "1.0.6" },
    { name: "qn_d_gem_spend", group: "보상", label: "일일 보석 소비 퀘스트 목표", min: 5, max: 500, step: 5, int: true, default: 30, since: "1.0.4" },
    { name: "qn_d_ad_watch", group: "보상", label: "일일 광고 시청 퀘스트 목표", min: 1, max: 10, step: 1, int: true, default: 2, since: "1.0.4" },
    { name: "qn_w_gem_spend", group: "보상", label: "주간 보석 소비 퀘스트 목표", min: 10, max: 2000, step: 10, int: true, default: 150, since: "1.0.4" },
    { name: "qn_w_ad_watch", group: "보상", label: "주간 광고 시청 퀘스트 목표", min: 1, max: 30, step: 1, int: true, default: 8, since: "1.0.4" },
    { name: "gem_daily_free_event", group: "보상", label: "무료 계정 일일 무료 보석", min: 0, max: 50, step: 1, int: true, default: 5, since: "1.0.4" },
    { name: "ad_gems_amt", group: "보상", label: "보상형 광고 1회 보석 지급량", min: 1, max: 100, step: 1, int: true, default: 10, since: "1.0.4" },
    { name: "ad_gems_cap", group: "보상", label: "보상형 광고 보석 하루 상한", min: 0, max: 10, step: 1, int: true, default: 2, since: "1.0.4" },
    { name: "ad_box_cap", group: "보상", label: "모듈 광고 상자 하루 상한", min: 0, max: 10, step: 1, int: true, default: 1, since: "1.0.4" },
    { name: "module_power_x", group: "강화 비용", label: "모듈 능력치 전체 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.4" },
    { name: "module_oc_gem_x", group: "강화 비용", label: "모듈 오버클럭 보석 비용 배수", min: 0.5, max: 3.0, step: 0.05, int: false, default: 1.0, since: "1.0.4" },
    { name: "norm_attack_spd_x", group: "기판", label: "노말 기본 타격속도 배수", min: 0.7, max: 1.6, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_demo_runs", group: "압박", label: "마우스모드 체험 해금 노말 판수", min: 0, max: 10, step: 1, int: true, default: 3, since: "1.0.5" },
    { name: "hard_demo_cap", group: "압박", label: "마우스모드 체험 종료 레벨", min: 3, max: 15, step: 1, int: true, default: 5, since: "1.0.5" },
    { name: "hard_xp_x", group: "압박", label: "마우스모드 경험치 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_enemy_hp_x", group: "압박", label: "마우스모드 일반몹 체력 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_boss_hp_x", group: "압박", label: "마우스모드 보스 체력 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_dmg_x", group: "압박", label: "마우스모드 피격 내구도 피해 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_drain_x", group: "압박", label: "마우스모드 배터리 소모 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "hard_speed_x", group: "압박", label: "마우스모드 이동·타격 템포 배수", min: 0.75, max: 1.35, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "roulette_reroll_gems", group: "보상", label: "레벨업 룰렛 기본 리롤 보석 비용", min: 1, max: 30, step: 1, int: true, default: 5, since: "1.0.5" },
    { name: "roulette_free_max_lv", group: "보상", label: "룰렛 첫 리롤 무료 적용 상한 레벨", min: 0, max: 15, step: 1, int: true, default: 5, since: "1.0.5" },
    { name: "roulette_max_rerolls", group: "보상", label: "레벨업당 룰렛 최대 리롤 횟수", min: 1, max: 5, step: 1, int: true, default: 2, since: "1.0.5" },
    { name: "bug_swat_speed_x", group: "레이싱", label: "나노버그 스매시 벌레 속도 배수", min: 0.6, max: 1.8, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "bug_swat_spawn_x", group: "레이싱", label: "나노버그 스매시 스폰 속도 배수", min: 0.6, max: 1.8, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "bug_swat_miss_dmg_x", group: "레이싱", label: "나노버그 스매시 헛방 피해 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.5" },
    { name: "early_press_5", group: "압박", label: "초반 Lv 5 내구도 압박 배율", min: 0.4, max: 1.2, step: 0.02, int: false, default: 0.72, since: "1.0.6" },
    { name: "early_press_6", group: "압박", label: "초반 Lv 6 내구도 압박 배율", min: 0.44, max: 1.3, step: 0.02, int: false, default: 0.84, since: "1.0.6" },
    { name: "early_press_7", group: "압박", label: "초반 Lv 7 내구도 압박 배율", min: 0.5, max: 1.4, step: 0.02, int: false, default: 0.94, since: "1.0.6" },
    { name: "late_wall_lv", group: "압박", label: "후반 급경사 벽 시작 레벨", min: 15, max: 28, step: 1, int: true, default: 22, since: "1.0.6" },
    { name: "late_wall_22", group: "압박", label: "Lv 22~30 후반 벽 내구도 압박 배수", min: 1.0, max: 2.5, step: 0.02, int: false, default: 1.68, since: "1.0.6" },
    { name: "xp_post15_x", group: "성장", label: "Lv 16+ 경험치 요구량 배수", min: 0.5, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.6" },
    { name: "roulette_dud_pct", group: "보상", label: "레벨업 룰렛 꽝 확률 (%)", min: 0.0, max: 25.0, step: 0.5, int: false, default: 8.0, since: "1.0.6" },
    { name: "roulette_debuff_pct", group: "보상", label: "레벨업 룰렛 디버프 확률 (%)", min: 0.0, max: 20.0, step: 0.5, int: false, default: 7.0, since: "1.0.6" },
    { name: "roulette_demerit_min_lv", group: "보상", label: "룰렛 꽝·디버프 시작 최소 레벨", min: 1, max: 15, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "roulette_dud_free_max_lv", group: "보상", label: "룰렛 꽝 무료(광고 없음) 재굴림 상한 레벨", min: 0, max: 20, step: 1, int: true, default: 6, since: "1.0.6" },
    { name: "roulette_demerit_streak_cap", group: "보상", label: "룰렛 연속 디메리트 방지 상한", min: 1, max: 5, step: 1, int: true, default: 2, since: "1.0.6" },
    { name: "temp_robot_pct", group: "로봇", label: "일회성 체험 로봇 등장 확률 (%)", min: 0.0, max: 35.0, step: 0.5, int: false, default: 10.0, since: "1.0.6" },
    { name: "temp_robot_min_lv", group: "로봇", label: "체험 로봇 등장 시작 레벨", min: 1, max: 15, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "temp_robot_max_lv", group: "로봇", label: "체험 로봇 등장 종료 레벨 (미보유)", min: 4, max: 20, step: 1, int: true, default: 10, since: "1.0.6" },
    { name: "temp_robot_pack_max_lv", group: "로봇", label: "체험 로봇 등장 종료 레벨 (로봇팩 보유)", min: 4, max: 25, step: 1, int: true, default: 14, since: "1.0.6" },
    { name: "temp_robot_cap_free", group: "로봇", label: "한 판 체험 로봇 최대 횟수 (미보유)", min: 0, max: 5, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "temp_robot_cap_pack", group: "로봇", label: "한 판 체험 로봇 최대 횟수 (로봇팩 보유)", min: 0, max: 10, step: 1, int: true, default: 3, since: "1.0.6" },
    { name: "race_box_repair_w", group: "레이싱", label: "레이싱 아이템박스 수리 비중", min: 0.05, max: 0.5, step: 0.01, int: false, default: 0.26, since: "1.0.6" },
    { name: "race_box_laser_w", group: "레이싱", label: "레이싱 아이템박스 레이저 비중", min: 0.05, max: 0.5, step: 0.01, int: false, default: 0.26, since: "1.0.6" },
    { name: "race_box_slow_w", group: "레이싱", label: "레이싱 아이템박스 감속 디버프 비중", min: 0.0, max: 0.25, step: 0.01, int: false, default: 0.07, since: "1.0.6" },
    { name: "race_box_wear_w", group: "레이싱", label: "레이싱 아이템박스 내구도 충격 비중", min: 0.0, max: 0.25, step: 0.01, int: false, default: 0.06, since: "1.0.6" },
    { name: "race_box_slow_sec", group: "레이싱", label: "레이싱 감속 디버프 지속시간 (초)", min: 1.0, max: 8.0, step: 0.5, int: false, default: 3.5, since: "1.0.6" },
    { name: "race_box_slow_mul", group: "레이싱", label: "레이싱 감속 디버프 속도 배율", min: 0.6, max: 0.95, step: 0.01, int: false, default: 0.84, since: "1.0.6" },
    { name: "race_box_wear_pct", group: "레이싱", label: "레이싱 내구도 충격 비율", min: 0.02, max: 0.25, step: 0.01, int: false, default: 0.08, since: "1.0.6" },
    { name: "race_box_streak_cap", group: "레이싱", label: "레이싱 아이템박스 연속 악재 방지 상한", min: 1, max: 5, step: 1, int: true, default: 2, since: "1.0.6" },
    { name: "revive_ad_share", group: "보상", label: "광고 부활 시 내구도·배터리 회복 비율", min: 0.4, max: 1.0, step: 0.05, int: false, default: 1.0, since: "1.0.6" },
    { name: "jackpot_chance", group: "보상", label: "레벨업 잭팟 이벤트 등장 확률", min: 0.0, max: 0.5, step: 0.01, int: false, default: 0.08, since: "1.0.6" },
    { name: "fever_chance_x", group: "보상", label: "골든 피버 등장 확률 배수", min: 0.3, max: 2.0, step: 0.05, int: false, default: 1.0, since: "1.0.6" },
    { name: "gacha_dud_scrap_x", group: "보상", label: "가챠 꽝 재활용 부품 배수 (일반 1k~4k / 레어 2k~8k)", min: 0.5, max: 3.0, step: 0.05, int: false, default: 1.0, since: "1.0.6" },
    { name: "qn_d_gacha5", group: "보상", label: "일일 가챠 페이백 목표 횟수 (회)", min: 1, max: 20, step: 1, int: true, default: 5, since: "1.0.6" },
    { name: "q_d_gacha5", group: "보상", label: "일일 가챠 페이백 지급 상자 수 (기본)", min: 1, max: 10, step: 1, int: true, default: 5, since: "1.0.6" },
    { name: "qn_d_roulette", group: "보상", label: "일일 레벨업 룰렛 당첨 퀘스트 목표", min: 1, max: 30, step: 1, int: true, default: 5, since: "1.0.6" },
    { name: "qn_d_revive", group: "보상", label: "일일 부활 퀘스트 목표", min: 1, max: 10, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "qn_w_friend_add", group: "보상", label: "주간 친구 추가 퀘스트 목표", min: 1, max: 10, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "qn_w_roulette", group: "보상", label: "주간 레벨업 룰렛 당첨 퀘스트 목표", min: 5, max: 100, step: 5, int: true, default: 30, since: "1.0.6" },
    { name: "qn_w_revive", group: "보상", label: "주간 부활 퀘스트 목표", min: 1, max: 20, step: 1, int: true, default: 5, since: "1.0.6" },
    { name: "invite_max_count", group: "초대", label: "친구 초대 최대 보상 인원 (명)", min: 1, max: 10, step: 1, int: true, default: 3, since: "1.0.6" },
    { name: "invite_window_days", group: "초대", label: "초대 이벤트 유효기간 (팝업 첫 진입 후 일)", min: 3, max: 60, step: 1, int: true, default: 14, since: "1.0.6" },
    { name: "invite_min_runs", group: "초대", label: "초대 코드 입력 최소 플레이 판수", min: 1, max: 20, step: 1, int: true, default: 4, since: "1.0.6" },
    { name: "invite_min_level", group: "초대", label: "초대 코드 입력 최소 달성 레벨", min: 1, max: 15, step: 1, int: true, default: 3, since: "1.0.6" },
    { name: "invite_entry_gems", group: "초대", label: "코드 입력자 보상: 보석", min: 10, max: 500, step: 10, int: true, default: 100, since: "1.0.6" },
    { name: "invite_entry_basic_box", group: "초대", label: "코드 입력자 보상: 기본 모듈 상자", min: 0, max: 5, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "invite_step1_gems", group: "초대", label: "초대 1명 누적 보상: 보석", min: 10, max: 500, step: 10, int: true, default: 100, since: "1.0.6" },
    { name: "invite_step2_gems", group: "초대", label: "초대 2명 누적 보상: 보석", min: 10, max: 500, step: 10, int: true, default: 150, since: "1.0.6" },
    { name: "invite_step2_basic_box", group: "초대", label: "초대 2명 누적 보상: 기본 모듈 상자", min: 0, max: 5, step: 1, int: true, default: 1, since: "1.0.6" },
    { name: "invite_step3_gems", group: "초대", label: "초대 3명 누적 보상: 보석", min: 10, max: 1000, step: 10, int: true, default: 250, since: "1.0.6" },
    { name: "invite_step3_rare_box", group: "초대", label: "초대 3명 누적 보상: 레어 모듈 상자", min: 0, max: 5, step: 1, int: true, default: 1, since: "1.0.6" },
  ];
  const DIAL_META_BY_NAME = Object.fromEntries(BALANCE_DIAL_META.map((m) => [m.name, m]));

  // The game's own Korean words (scripts/i18n: shell.result.cause.*, dig.sk.*, dig.dperk.*, dig.rsk.*, shop.tf.*).
  const CAUSES = { battery: "배터리 방전", mouse: "마우스 포획", durability: "텐키 파손", spacebar: "스페이스바에 깔림", wheel_mouse: "휠 마우스에 치임", cat_paw: "고양이의 샷건에 맞음", flip: "과속 점프로 뒤집힘", clear: "10key 모드 완주", quit: "스스로 그만둠", demo_end: "체험판 끝", app_closed: "앱을 닫음" };
  // owner 2026-11-12: "드리프트가 된적이있는데 기록되지 않았고": the web demo's runs are counted too now, and every row says where it was played.
  const PLATFORMS = { android: "Android", ios: "iOS", web_itch: "웹 체험판 (itch)", web_nekoland: "웹 체험판 (네코랜드)", web_gamepix: "웹 (GamePix)", windows: "PC (Windows)", macos: "PC (Mac)", linux: "PC (Linux)" };
  const CRISES = { numlock: "NUM LOCK 철창", mouse: "마우스", wheel_mouse: "휠 마우스", spacebar: "스페이스바", cat_paw: "고양이 앞발" };
  const CHANCE = { f: "골든 피버", d: "DRIFT", t: "로봇 변신" };
  const NOT_YET = "아직 받은 기록 없음 · 앱 다음 빌드부터 집계";
  // Hard mode meter slots, in the order of scripts/data/hard_meter_data.gd (SRC_NAMES / REF_NAMES / DMG_NAMES).
  const LOST = ["시간 소모", "칸 이동", "집게 조임", "키보드 / 스페이스바 내려치기", "보스 충격파", "거인 주먹", "DEL 다이너마이트", "트랜지스터", "로봇 텐키 던지기", "고양이 앞발", "NUM LOCK 철창 시간 초과", "임플란트 대가", "기타"];
  const REFILL = ["건전지", "상자", "카드", "탈출 보상", "클립", "수리 키트", "완충", "저장", "부활", "기타"];
  const DEALT = ["클릭", "스크롤", "레이저", "더블클릭", "커서 자국", "우클릭 메뉴", "로봇 펀치", "로봇 쿵 밟기", "폭발", "기타"];
  const FORMS = { tenkey: "텐키 그대로", drift: "DRIFT", robot: "로봇" };
  const MOBS = { mouse: "마우스", wheel_mouse: "휠 마우스", spacebar: "스페이스바", cat_paw: "고양이 앞발" };
  const CARDS = {
    dash: "돌진", overclock: "오버클럭 (1.0.1부터 카드 없음)", recharge: "충전", shock: "충격파", laser: "레이저", turbo: "터보", eco: "절전", bomb: "폭탄", goldrush: "골드 러시",
    nitro: "니트로", drift_blast: "드리프트 폭발", grip: "그립", chain: "연속 드리프트", rainbow_trail: "무지개 자국",
    rocket_punch: "로켓 펀치", robo_laser: "로봇 레이저", robo_dash: "로봇 돌진", stomp: "쿵 밟기", barrier: "배리어",
    drift: "DRIFT 카드", transform: "로봇 변신 카드", fever: "골든 피버 카드",
    battery: "배터리 충전", scrap: "고철", repair: "텐키 수리", powersave: "절전 모드",
  };
  const KINDS = { n: "새 스킬", u: "스킬 강화", p: "DRIFT·로봇 능력", d: "DRIFT", t: "로봇 변신", f: "골든 피버", c: "즉시 효과" };
  // DigBalCount names (scripts/dig/dig_bal_count.gd callers); a name not listed shows as the game wrote it.
  const COUNTERS = { keys_broken: "부순 키", numlock_seen: "NUM LOCK 철창이 나온 횟수", numlock_caught: "NUM LOCK 철창에 갇힌 횟수", numlock_caught_in_drift: "DRIFT 중 철창에 갇힌 횟수",
    drift_time: "DRIFT로 보낸 시간(초)", robot_time: "로봇으로 보낸 시간(초)", drift_break_turn: "DRIFT 회전으로 부순 키", robot_break: "로봇이 부순 키", xp_robot: "로봇이 얻은 경험치",
    life_drain: "생명줄: 시간이 지나 닳음", life_hurt: "생명줄: 맞아서 닳음", life_grab: "생명줄: 집게에 잡혀 닳음", life_cage: "생명줄: NUM LOCK 철창에서 닳음",
    ovc_pick: "오버클럭 키를 먹은 횟수", ovc_ssr: "SSR 카드 보너스로 받은 오버클럭 횟수",
    drift_snaps: "DRIFT 90° 스냅 횟수", brink_saves: "빈사 생존 버퍼 발동 횟수", prd_saves: "비과금 인런 PRD 보정 횟수" };
  // One line under each panel: what it is built from and how long the server keeps that (keep.get; never a number written here).
  const KEEP_LINES = [["tenkeyBalanceWhere", "판 기록 (앱·웹 체험판이 판마다 보냄)", "run_stats"], ["tenkeyBalanceLevels", "판 기록의 끝난 레벨·이유", "run_stats"],
    ["tenkeyBalanceForms", "판 기록의 끝날 때 모습, DRIFT·로봇이 된 레벨", "run_stats"], ["tenkeyBalanceCards", "판 기록의 레벨업 룰렛 획득 스킬 (한 판 24회까지)", "run_stats"],
    ["tenkeyBalanceMobs", "판 기록의 만난 적", "run_stats"], ["tenkeyBalanceTrace", "판 흐름 기록의 위기·카드 룰렛", "run_trace"],
    ["tenkeyBalanceReach", "판 기록의 레벨 시간, 없으면 판 흐름 기록의 레벨업 시각", "run_trace"], ["tenkeyBalanceAcct", "판 흐름 기록의 판 시작 때 계정 강화 정도", "run_trace"],
    ["tenkeyBalanceBands", "판 흐름 기록의 레벨 구간별 시간·피해", "run_trace"], ["tenkeyBalanceOffers", "판 흐름 기록의 나온 카드·손 놓은 시간", "run_trace"],
    ["tenkeyBalanceCounters", "판 흐름 기록의 판 안 숫자", "run_trace"], ["tenkeyBalanceDaily", "판 기록의 날짜·빌드·조정값 번호", "run_stats"],
    ["tenkeyBalanceHard", "판 흐름 기록의 마우스모드 측정값", "run_trace"]];
  const name = (map, id) => map[id] || id || "기록 없음";
  // "여기 보기": the reading guide's thresholds (tenkey_server.md 25), shown next to the number they are about.
  const look = (why) => `<span class="tk-badge tk-look" data-tone="risk">여기 보기</span><span class="tk-sub">${esc(why)}</span>`;

  function bars(rows, total, label, extra = () => "") {
    if (!rows.length) return '<p class="overview-drill-note">아직 기록이 없습니다.</p>';
    const max = Math.max(1, ...rows.map((r) => Number(r.n || 0)));
    return `<ul class="overview-bars">${rows.map((r) => `<li><span class="bar-label">${esc(label(r))}</span><span class="bar-track"><span class="bar-fill" style="width:${(Number(r.n) / max * 100).toFixed(1)}%"></span></span><span class="bar-value">${esc(num(r.n))} · ${esc(pct(r.n, total))}${esc(extra(r))}</span></li>`).join("")}</ul>`;
  }
  // Level 1..60 (60 = 60 and up) in steps of five, so a 30-level run reads as one short list.
  function levelSteps(levels) {
    const steps = new Map();
    for (const l of levels) {
      const from = Math.floor((Number(l.lv) - 1) / 5) * 5 + 1;
      steps.set(from, (steps.get(from) || 0) + Number(l.n));
    }
    return [...steps].sort((a, b) => a[0] - b[0]).map(([from, n]) => ({ n, label: from >= 56 ? "Lv 56 이상" : `Lv ${from}–${from + 4}` }));
  }
  // Each cell carries its column's name, so a phone can stack a wide row as "name: value" lines (.tk-stack).
  // A cell is [value, numeric, extra]: extra is markup this file builds (the "여기 보기" mark), added after the escaped value.
  const rowsOf = (list, heads, cells) => list.map((r) => `<tr>${cells(r).map(([v, numeric, extra], i) => `<td data-label="${esc(heads[i])}"${numeric ? ' class="tk-num"' : ""}>${esc(v)}${extra || ""}</td>`).join("")}</tr>`).join("");
  const avgLv = (v) => (v === null || v === undefined ? "—" : `Lv ${v}`);

  const lineRows = (arr, names) => (arr || []).map((v, i) => ({ n: Number(v), label: names[i] || `#${i}` })).filter((r) => r.n > 0);
  const sumOf = (rows) => rows.reduce((a, r) => a + r.n, 0);
  const emptyRow = (cols) => `<tr><td colspan="${cols}" class="empty-panel">이 기간에 기록이 없습니다.</td></tr>`;
  const topCard = (d, kind) => (d.skills || []).filter((x) => x.kind === kind).sort((a, b) => Number(b.runs) - Number(a.runs))[0];

  // Which device the runs were played on, and whether a hard run exists at all (these ignore the device / mode filters).
  function renderWhere(d) {
    byId("tenkeyBalanceWhere").hidden = !d.platforms;
    if (!d.platforms) return;
    byId("tenkeyBalancePlatforms").innerHTML = d.platforms.length ? rowsOf(d.platforms, ["기기", "판", "기기 수", "DRIFT까지 간 판", "평균 끝 레벨"], (p) => [[name(PLATFORMS, p.platform)], [num(p.runs), true], [num(p.installs), true], [`${num(p.drift)} · ${pct(p.drift, p.runs)}`, true], [avgLv(p.avg_level), true]]) : emptyRow(5);
    const mode = (m) => (d.modes || []).find((x) => x.mode === m);
    byId("tenkeyBalanceModes").textContent = `10key 모드 ${num(mode("classic")?.runs || 0)}판 · ${mode("hard") ? `마우스모드 ${num(mode("hard").runs)}판` : "마우스모드 판 없음"}`;
    const web = d.platforms.filter((p) => String(p.platform).startsWith("web")).reduce((n, p) => n + Number(p.runs || 0), 0);
    byId("tenkeyBalanceWebApart").textContent = state.q.platform === "app" && web > 0 ? `웹 체험판 ${num(web)}판은 따로 셉니다: 이 표 아래 숫자에는 들어가지 않습니다 (체험판은 Lv 8에서 끝남).` : "";
  }

  // Crises met and the chance cards (GOLDEN FEVER / DRIFT / robot), from the run timeline the apps and the web demo send.
  function renderTrace(d) {
    const tr = d.trace;
    byId("tenkeyBalanceTrace").hidden = !tr;
    if (!tr) return;
    const n = Number(tr.runs);
    byId("tenkeyBalanceTraceNote").textContent = n ? `상세 기록(판의 시간 흐름)을 보낸 ${num(n)}판 기준 · 위 판 기록과는 따로 모입니다.` : "이 조건에서 상세 기록을 보낸 판이 아직 없습니다.";
    byId("tenkeyBalanceCrises").innerHTML = bars((tr.crises || []).map((c) => ({ n: c.runs, id: c.id, times: c.n })), n, (r) => name(CRISES, r.id), (r) => ` · 모두 ${num(r.times)}번`);
    const cards = (tr.cards || []).filter((c) => CHANCE[c.kind]);
    byId("tenkeyBalanceChance").innerHTML = cards.length ? rowsOf(cards, ["카드", "나온 횟수", "성공 횟수", "성공 비율", "고를 때 평균 레벨"], (c) => [[CHANCE[c.kind]], [num(c.offered), true], [num(c.won), true], [pct(c.won, c.offered), true], [avgLv(topCard(d, c.kind)?.avg_pick_level), true]]) : emptyRow(5);
    const f = tr.form_s || {};
    byId("tenkeyBalanceFormTime").textContent = n ? `한 판에서 평균 DRIFT ${num(f.drift)}초 · 로봇 ${num(f.robot)}초 · 골든 피버 ${num(f.fever)}초` : "";
  }

  // How long a level takes to reach and how long a run stays DRIFT / robot: only the builds that send level times.
  function renderReach(d) {
    byId("tenkeyBalanceReach").hidden = !d.reach;
    if (!d.reach) return;
    const has = d.reach.length > 0;
    const from = d.reach_src === "trace" ? "판 흐름 기록의 레벨업 시각 기준 (판 기록에 레벨 시간이 없는 빌드)" : `레벨 시간을 보낸 ${num(d.times?.n)}판 기준`;
    byId("tenkeyBalanceReachNote").textContent = has ? `${from} · DRIFT 평균 ${duration(d.times?.drift_ms)} · 로봇 평균 ${duration(d.times?.robot_ms)}` : NOT_YET;
    // How long a level holds the player (the next level's median minus this one's); far above both neighbours = "여기 보기".
    const at = new Map(d.reach.map((r) => [Number(r.lv), Number(r.median_ms)]));
    const stay = (lv) => (at.has(lv) && at.has(lv + 1) ? at.get(lv + 1) - at.get(lv) : null);
    const slow = (lv) => { const s = stay(lv), a = stay(lv - 1), b = stay(lv + 1); return s !== null && a !== null && b !== null && s > 0 && a > 0 && b > 0 && s > 2 * ((a + b) / 2); };
    const shown = d.reach.filter((r) => Number(r.lv) % 5 === 0 || Number(r.lv) <= 3 || slow(Number(r.lv)));
    byId("tenkeyBalanceReachRows").innerHTML = has ? rowsOf(shown, ["레벨", "도착한 판", "가운데 값", "느린 쪽 10%", "다음 레벨까지"], (r) => [[`Lv ${r.lv}`], [num(r.n), true], [duration(r.median_ms), true], [duration(r.p90_ms), true],
      [stay(Number(r.lv)) === null ? "—" : duration(stay(Number(r.lv))), true, slow(Number(r.lv)) ? look("이 레벨에 앞뒤 레벨보다 두 배 넘게 머묾") : ""]]) : emptyRow(5);
  }

  // Hard mode (apps only): its own run records and the meter every hard run carries.
  function renderHard(d) {
    const h = d.hard;
    byId("tenkeyBalanceHard").hidden = !h;
    if (!h) return;
    const stored = Number((d.modes || []).find((m) => m.mode === "hard")?.runs || 0);
    const none = Number(h.runs) === 0 && stored === 0;
    byId("tenkeyBalanceHardEmpty").hidden = !none;
    byId("tenkeyBalanceHardBody").hidden = none;
    if (none) return;
    byId("tenkeyBalanceHardNote").textContent = `마우스모드 ${num(stored)}판 기록 · 상세 기록을 보낸 ${num(h.runs)}판 (기기 ${num(h.installs)}) · 그중 측정값이 있는 판 ${num(h.with_meter)}`;
    byId("tenkeyBalanceBosses").innerHTML = rowsOf(h.bosses || [], ["보스", "만난 횟수", "이긴 횟수", "이긴 비율", "한 번에 걸린 시간"], (b) => [[`Lv ${b.lv} 보스`], [num(b.met), true], [num(b.won), true], [pct(b.won, b.met), true], [Number(b.met) > 0 ? duration(Number(b.sec) / Number(b.met) * 1000) : "—", true]]);
    const m = h.meter || {};
    const meter = (id, arr, names) => { const rows = lineRows(arr, names); byId(id).innerHTML = Number(h.with_meter) ? bars(rows, sumOf(rows), (r) => r.label) : `<p class="overview-drill-note">${NOT_YET}</p>`; };
    meter("tenkeyBalanceLostBat", m.lb, LOST); meter("tenkeyBalanceLostDur", m.ld, LOST);
    meter("tenkeyBalanceRefillBat", m.rb, REFILL); meter("tenkeyBalanceRefillDur", m.rd, REFILL); meter("tenkeyBalanceDealt", m.dm, DEALT);
    const cl = m.cl || [];
    byId("tenkeyBalanceClamp").textContent = Number(cl[0]) > 0 ? `집게에 잡힌 ${num(cl[0])}번 중 ${num(cl[1])}번 스스로 빠져나옴 · 한 번에 평균 ${num(Math.round(Number(cl[4]) / Number(cl[0]) * 10) / 10)}초 잡혀 있음` : "";
  }

  // balance.v4 only (tenkey.admin_balance_v4, hexaworld 20261117130200): each panel stays hidden while the server does not send its
  // list ([] = sent, nothing yet = NOT_YET). acct band = the sum of the account's upgrade tiers (160 = UpgradeStageData.TOTAL_TIERS,
  // all done; 'none' = a build before acct); bands 0..4 = Lv 1-6 / 7-13 / 14-19 / 20-29 / 30+, each an average over the runs that
  // reached it; counters = {name: sum} over counter_runs runs (the runs that sent them).
  const ACCT = { none: "모름 (강화 정도를 보내기 전 빌드)", 0: "강화 안 한 계정 (강화 합 0)", "1-9": "강화 합 1–9", "10-24": "강화 합 10–24", "25-39": "강화 합 25–39",
    "40-159": "강화 합 40–159", "160+": "모두 강화한 계정 (강화 합 160)" };
  const BANDS = ["Lv 1–6", "Lv 7–13", "Lv 14–19", "Lv 20–29", "Lv 30 이상"];
  function renderV4(d) {
    const panel = (id, list) => { byId(id).hidden = list === undefined || list === null; return Array.isArray(list) ? list : []; };
    const acct = panel("tenkeyBalanceAcct", d.acct);
    byId("tenkeyBalanceAcctRows").innerHTML = acct.some((r) => r.band !== "none") ? rowsOf(acct, ["강화 정도", "판", "평균 끝 레벨", "한 판 길이 (가운데)"],
      (r) => [[ACCT[r.band] || String(r.band ?? "—")], [num(r.runs), true], [avgLv(r.avg_lv), true], [r.median_ms == null ? "—" : duration(r.median_ms), true]]) : `<tr><td colspan="4" class="empty-panel">${NOT_YET}</td></tr>`;
    // start = runs by the level they began at (tenkey.admin_balance_v5, hexaworld draft 20261117170000, cqa1117): hidden while the
    // server sends no list, and while every run began at Lv 1 (nothing to tell apart yet)
    const start = panel("tenkeyBalanceStart", d.start);
    if (!start.some((r) => Number(r.start) > 1)) byId("tenkeyBalanceStart").hidden = true;
    byId("tenkeyBalanceStartRows").innerHTML = rowsOf(start, ["시작 레벨", "판", "평균 끝 레벨", "한 판 길이 (가운데)", "끝까지 깬 판"],
      (r) => [[Number(r.start) > 1 ? `Lv ${r.start}에서 시작` : "Lv 1부터"], [num(r.runs), true], [avgLv(r.avg_lv), true], [r.median_ms == null ? "—" : duration(r.median_ms), true], [num(r.cleared), true]]);
    const bands = panel("tenkeyBalanceBands", d.bands);
    byId("tenkeyBalanceBandRows").innerHTML = bands.length ? rowsOf(bands, ["구간", "지나간 판", "머문 시간 (평균)", "부순 키 (판당)", "받은 피해 (판당)", "부활"],
      (r) => [[BANDS[r.band] || `구간 ${r.band}`], [num(r.runs), true], [r.secs == null ? "—" : duration(Number(r.secs) * 1000), true], [r.keys == null ? "—" : num(r.keys), true], [r.dmg == null ? "—" : `${num(r.dmg)}%`, true], [num(r.revives), true]]) : emptyRow(6);
    const offers = d.offers === undefined && d.idle === undefined ? null : d.offers || [];
    const shown = panel("tenkeyBalanceOffersPanel", offers);
    byId("tenkeyBalanceOffers").innerHTML = shown.length ? rowsOf([...shown].sort((a, b) => Number(b.offered) - Number(a.offered)), ["카드", "나온 횟수", "고른 횟수", "고른 비율"], (r) => {
      const low = Number(r.offered) >= 10 && Number(r.picked) / Number(r.offered) < 0.15;
      return [[name(CARDS, r.skill)], [num(r.offered), true], [num(r.picked), true], [pct(r.picked, r.offered), true, low ? look("1/3보다 한참 낮음") : ""]];
    }) : emptyRow(4);
    const idle = d.idle || null;
    const n = Number(idle?.runs || 0);
    byId("tenkeyBalanceIdle").innerHTML = n ? `<dl class="tk-detail-grid">${[
      ["상세 기록을 보낸 판", num(n), ""], ["판 시간 중 손 놓은 비율", `${num(idle.idle_share_pct)}%`, Number(idle.idle_share_pct) > 10 ? look("10%를 넘음") : ""],
      ["30초 넘게 손 놓은 판", `${num(idle.long_idle_runs)} · ${pct(idle.long_idle_runs, n)}`, Number(idle.long_idle_runs) / n > 0.25 ? look("네 판에 한 판 넘게") : ""],
      ["가장 길게 손 놓은 시간 (가운데)", idle.p50_longest_s == null ? "—" : duration(Number(idle.p50_longest_s) * 1000), ""],
    ].map(([k, v, extra]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${extra}</dd></div>`).join("")}</dl>` : `<p class="overview-drill-note">${NOT_YET}</p>`;
    const list = d.counters && typeof d.counters === "object" ? Object.entries(d.counters).map(([key, sum]) => ({ key, sum })).sort((a, b) => Number(b.sum) - Number(a.sum)) : d.counters;
    const counters = panel("tenkeyBalanceCountersPanel", list);
    const runs = Number(d.counter_runs || 0);
    byId("tenkeyBalanceCounters").innerHTML = counters.length ? rowsOf(counters, ["센 것", "센 판", "모두", "판당"],
      (r) => [[name(COUNTERS, r.key)], [num(runs), true], [num(r.sum), true], [runs > 0 ? num(Math.round(Number(r.sum) / runs * 10) / 10) : "—", true]]) : emptyRow(4);
  }

  // Where the numbers came from: the newest record of each table and how many rows the server holds in all (v4 tables: the whole
  // table, not this filter), or which server answered.
  function renderFresh(d) {
    const parts = [];
    const t = d.tables && typeof d.tables === "object" ? d.tables : null;
    if (t) parts.push(`마지막으로 받은 판 기록 ${time(t.run_stats?.last_received_at)} · 판 흐름 기록 ${time(t.run_trace?.last_received_at)} · 서버에 남아 있는 줄 (기간·조건과 상관없이 모두): 판 기록 ${num(t.run_stats?.rows)}, 판 흐름 기록 ${num(t.run_trace?.rows)}.`);
    if (d._src === "v4+v3") parts.push("계정 강화 정도·레벨 구간·나온 카드·손 놓은 시간·센 것 표는 아직 빌드·모드를 가리지 않은 값입니다.");
    if (d._src === "v3") parts.push("서버가 아직 이전 버전이라 계정 강화 정도·레벨 구간·나온 카드·손 놓은 시간·센 것 표는 빠졌습니다.");
    byId("tenkeyBalanceFresh").hidden = !parts.length;
    byId("tenkeyBalanceFresh").textContent = parts.join(" ");
  }

  const RACE_BANDS = [["0-600k", "0–600k (초반 직선)"], ["600-1200k", "600–1200k (오르막)"], ["1200-1800k", "1200–1800k (고가 스카이)"], ["1800-2400k", "1800–2400k (하강·결승)"]];
  function renderRaceAnd103(d) {
    const host = byId("tenkeyBalanceRace103");
    if (!host) return;
    const race = d?.racing || d?.race || null;
    const cmpRaw = d?.version_compare || d?.drift_compare || null;
    const hasRace = Boolean(race && (race.runs != null || race.racer_d1 != null || race.lift || race.wreck_bands));
    const hasCmp = Boolean(Array.isArray(cmpRaw) ? cmpRaw.length : cmpRaw && Object.keys(cmpRaw).length);
    const has103 = hasRace || hasCmp;

    const lift = race?.lift || race || {};
    const fmtPct = (v) => (v == null || !Number.isFinite(Number(v)) ? "—" : `${Number(v).toFixed(1)}%`);
    // Server admin_balance_v6 already returns racer_d1/d7 & finish_rate on 0..100 scale — never multiply (0,1]% by 100!
    const fmtShare01 = (v) => (v == null || !Number.isFinite(Number(v)) ? "—" : `${(Number(v) * 100).toFixed(1)}%`);
    const liftDiff = (a, b) => {
      if (a == null || b == null || !Number.isFinite(Number(a)) || !Number.isFinite(Number(b))) return "레이싱 집계 대기";
      const delta = Math.round((Number(a) - Number(b)) * 10) / 10;
      return `리프트 ${delta >= 0 ? "+" : ""}${delta}%p`;
    };
    const kpi = (label, value, note, tone = "neutral") =>
      `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;

    const raceKpis = [
      kpi("D1 재방문 (레이싱 vs 미플레이)", lift.racer_d1 != null ? `${fmtPct(lift.racer_d1)} / ${fmtPct(lift.non_racer_d1)}` : "—",
        liftDiff(lift.racer_d1, lift.non_racer_d1), lift.racer_d1 != null ? "good" : "quiet"),
      kpi("D7 재방문 (레이싱 vs 미플레이)", lift.racer_d7 != null ? `${fmtPct(lift.racer_d7)} / ${fmtPct(lift.non_racer_d7)}` : "—",
        liftDiff(lift.racer_d7, lift.non_racer_d7), lift.racer_d7 != null ? "good" : "quiet"),
      kpi("오버클럭 가동 비중", race?.overclock_pct != null ? fmtPct(race.overclock_pct) : race?.overclock_share != null ? fmtShare01(race.overclock_share) : "—",
        race?.runs != null ? `무료 티켓 ${num(race.free_runs || 0)} · 보석 ${num(race.gem_runs || 0)}` : "티켓 vs 보석 입장 대기", "watch"),
      kpi("트랙 완주율", race?.finish_rate != null ? fmtPct(race.finish_rate) : "—",
        race?.runs != null ? `레이싱 ${num(race.runs)}판` : "레이싱 집계 대기", "neutral"),
    ].join("");

    const bandsRaw = race?.wreck_bands;
    let bandRows = [];
    if (Array.isArray(bandsRaw)) {
      bandRows = bandsRaw.map((b) => ({ label: RACE_BANDS.find(([k]) => k === b.band)?.[1] || b.band || "구간", n: Number(b.n || b.wrecks || 0) }));
    } else if (bandsRaw && typeof bandsRaw === "object") {
      bandRows = RACE_BANDS.map(([k, label]) => ({ label, n: Number(bandsRaw[k] || 0) })).filter((r) => r.n > 0);
    }
    const bandTotal = bandRows.reduce((s, r) => s + r.n, 0);
    const bandHtml = bandRows.length && bandTotal > 0
      ? bars(bandRows, bandTotal, (r) => r.label)
      : '<p class="empty-panel">이 기간에 기록된 레이싱 거리 구간별 파손(0–600k ~ 1800–2400k) 데이터가 없습니다.</p>';

    const normVer = (v) => {
      const s = String(v || "").trim();
      const m = s.match(/^(\d+\.\d+\.\d+)/);
      return m ? m[1] : s;
    };
    const cmpVerDesc = (a, b) => {
      const pa = normVer(a).split(".").map((n) => Number(n));
      const pb = normVer(b).split(".").map((n) => Number(n));
      for (let i = 0; i < 3; i++) {
        const da = Number.isFinite(pa[i]) ? pa[i] : -1;
        const db = Number.isFinite(pb[i]) ? pb[i] : -1;
        if (db !== da) return db - da;
      }
      return String(b).localeCompare(String(a));
    };
    const cmpList = Array.isArray(cmpRaw) ? cmpRaw
      : cmpRaw && typeof cmpRaw === "object" ? Object.entries(cmpRaw).map(([app_version, r]) => ({ app_version, ...(r || {}) }))
      : [];
    const byVer = new Map();
    for (const r of cmpList) {
      const ver = normVer(r.app_version || r.version || "");
      if (!ver) continue;
      const prev = byVer.get(ver);
      if (!prev || Number(r.runs || 0) > Number(prev.runs || 0)) byVer.set(ver, r);
    }
    const buildByVer = new Map();
    for (const b of d?.builds || []) {
      const ver = normVer(b.version || "");
      if (!ver) continue;
      const cur = buildByVer.get(ver) || { app_version: ver, runs: 0, lvSum: 0 };
      const rN = Number(b.runs || 0);
      cur.runs += rN;
      cur.lvSum += Number(b.avg_level || 0) * rN;
      buildByVer.set(ver, cur);
    }
    const versions = [...new Set([...byVer.keys(), ...buildByVer.keys()])].sort(cmpVerDesc);
    const cmpRows = versions.map((ver) => {
      const r = byVer.get(ver);
      const fb = buildByVer.get(ver);
      const runs = r?.runs ?? fb?.runs ?? 0;
      const avgEnd = r?.lv10_14_avg_end_lv ?? r?.avg_end_lv ?? (fb && fb.runs > 0 ? Math.round(fb.lvSum / fb.runs * 10) / 10 : null);
      const snaps = r?.drift_snaps_per_run != null ? num(Math.round(Number(r.drift_snaps_per_run) * 10) / 10)
        : r?.drift_snaps != null && runs > 0 ? num(Math.round(Number(r.drift_snaps) / runs * 10) / 10) : "—";
      const reach = r?.lv10_14_reach_pct != null ? fmtPct(r.lv10_14_reach_pct) : "—";
      const brink = r?.brink_saves != null ? num(r.brink_saves) : "—";
      return [ver, runs ? num(runs) : "0", snaps, reach, avgEnd != null ? `Lv ${avgEnd}` : "—", brink];
    });
    const cmpTable = cmpRows.length
      ? rowsOf(cmpRows, ["앱 버전", "판 수", "판당 DRIFT 스냅", "Lv 10–14 도달률", "평균 끝 레벨", "빈사 유예"], (r) => [
          [r[0]], [r[1], true], [r[2], true], [r[3], true], [r[4], true], [r[5], true],
        ])
      : '<tr><td colspan="6" class="empty-panel">이 기간에 기록된 버전별 비교 데이터가 없습니다.</td></tr>';

    host.innerHTML = `<div class="panel-heading"><div><p class="eyebrow">RACING &amp; VERSION COMPARE</p><h2 id="tenkeyBalanceRace103Title">레이싱 리프트 · 버전별 DRIFT/후반 비교</h2><small>레이싱 플레이어 D1/D7 리프트, 거리 구간별 파손 분포, 버전별 DRIFT 스냅·후반(Lv 10–14) 허들을 비교합니다.</small></div><span class="tk-badge" data-tone="${has103 ? "good" : "quiet"}">${has103 ? "라이브" : "집계 대기"}</span></div>
      <div class="purchase-summary tenkey-summary">${raceKpis}</div>
      <div class="tk-103-split"><div><h3>거리 구간별 파손 분포</h3>${bandHtml}</div><div><h3>버전별 DRIFT · 후반(Lv 10–14) 비교</h3><div class="table-scroll tk-stack"><table><thead><tr><th>앱 버전</th><th class="tk-num">판 수</th><th class="tk-num">판당 DRIFT 스냅</th><th class="tk-num">Lv 10–14 도달률</th><th class="tk-num">평균 끝 레벨</th><th class="tk-num">빈사 유예</th></tr></thead><tbody>${cmpTable}</tbody></table></div></div></div>`;
  }

  function render(d) {
    renderWhere(d); renderRaceAnd103(d); renderHard(d); renderFresh(d);
    const t = d.total || {};
    const runs = Number(t.runs || 0);
    byId("tenkeyBalanceEmpty").hidden = runs > 0;
    byId("tenkeyBalanceBody").hidden = runs === 0;
    const fever = topCard(d, "f");
    const builds = byId("tenkeyBalanceBuild");
    builds.innerHTML = ['<option value="">전체</option>', ...(d.builds || []).map((b) => `<option value="${esc(b.build)}">빌드 ${esc(b.build)}${b.version ? ` (${esc(b.version)})` : ""}</option>`)].join("");
    builds.value = state.q.build;
    const set = (key, value) => { byId("tenkeyBalanceSummary").querySelector(`[data-tk-summary="${key}"]`).textContent = value; };
    set("runs", num(runs)); set("installs", num(t.installs)); set("time", runs ? duration(t.median_ms) : "—");
    set("level", runs ? `Lv ${t.median_level}` : "—"); set("drift", pct(t.drift, runs)); set("robot", pct(t.robot, runs));
    set("back", num(t.robot_returned)); set("clear", pct(t.cleared, runs));
    set("revive", runs ? `${num(t.revived)} / ${num(t.revive_offered)}` : "—"); set("owned", pct(t.transformer_owned, runs));
    set("fever", runs ? pct(fever?.runs || 0, runs) : "—");
    if (!runs) return;
    renderTrace(d); renderReach(d); renderV4(d);
    byId("tenkeyBalanceLevels").innerHTML = bars(levelSteps(d.levels || []), runs, (r) => r.label);
    byId("tenkeyBalanceCauses").innerHTML = bars(d.causes || [], runs, (r) => name(CAUSES, r.cause), (r) => ` · 평균 Lv ${r.avg_level}`);
    byId("tenkeyBalanceForms").innerHTML = bars(d.forms || [], runs, (r) => name(FORMS, r.form));
    byId("tenkeyBalanceDriftLv").innerHTML = bars(d.drift_levels || [], t.drift, (r) => `Lv ${r.lv}`);
    byId("tenkeyBalanceRobotLv").innerHTML = bars(d.robot_levels || [], t.robot, (r) => `Lv ${r.lv}`);
    const cards = d.skills || [];
    byId("tenkeyBalanceAvg").textContent = `전체 판의 평균 끝 레벨 Lv ${t.avg_level}`;
    byId("tenkeyBalanceCards").innerHTML = cards.length ? rowsOf(cards, ["스킬", "종류", "획득 판 · 비율", "획득 횟수", "획득 평균 레벨", "그 판의 평균 끝 레벨"], (s) => [[name(CARDS, s.skill)], [KINDS[s.kind] || s.kind], [`${num(s.runs)} · ${pct(s.runs, runs)}`, true], [num(s.picks), true], [avgLv(s.avg_pick_level), true], [avgLv(s.avg_end_level), true]])
      : '<tr><td colspan="6" class="empty-panel">이 기간에 기록된 스킬이 없습니다.</td></tr>';
    const mobs = (d.encounters || []).filter((e) => Number(e.met) > 0);
    byId("tenkeyBalanceMobs").innerHTML = mobs.length ? rowsOf(mobs, ["적", "만난 판 · 비율", "만난 횟수", "이긴 횟수", "이긴 비율"], (e) => [[name(MOBS, e.id)], [`${num(e.runs)} · ${pct(e.runs, runs)}`, true], [num(e.met), true], [num(e.won), true], [pct(e.won, e.met), true]])
      : '<tr><td colspan="5" class="empty-panel">이 기간에 만난 적이 없습니다.</td></tr>';
    byId("tenkeyBalanceDaily").innerHTML = rowsOf([...(d.daily || [])].reverse(), ["날짜", "판", "기기", "평균 끝 레벨"], (r) => [[r.day], [num(r.runs), true], [num(r.installs), true], [avgLv(r.avg_level), true]]);
    byId("tenkeyBalanceBuilds").innerHTML = rowsOf(d.builds || [], ["빌드", "버전", "판", "평균 끝 레벨"], (b) => [[`빌드 ${b.build}`], [b.version || "—"], [num(b.runs), true], [avgLv(b.avg_level), true]]);
    const knobs = d.knobs || [];
    byId("tenkeyBalanceKnobPanel").hidden = !knobs.some((k) => Number(k.kv) > 0);
    byId("tenkeyBalanceKnobs").innerHTML = rowsOf(knobs, ["조정값", "판", "평균 끝 레벨"], (k) => [[Number(k.kv) > 0 ? `${k.kv}번` : "게임 기본값"], [num(k.runs), true], [avgLv(k.avg_level), true]]);
  }

  // balance.v4 first; unknown_action = a server without it -> balance.get (v3). When v4 does not echo a build / mode filter it was
  // sent, v3 answers the filtered numbers and v4 keeps only its own new lists (renderFresh says they are unfiltered).
  async function fetchBalance(q) {
    const params = { days: q.days, platform: q.platform || undefined, build: q.build === "" ? undefined : Number(q.build), mode: q.mode || undefined };
    let v4 = null;
    try {
      v4 = (await T.stats("balance.v4", params)) || {};
    } catch (error) {
      if (error?.message !== "unknown_action") throw error;
      return { ...((await T.call("balance.get", params)).data || {}), _src: "v3" };
    }
    if ((params.build === undefined || v4.build != null) && (!params.mode || v4.mode != null)) return { ...v4, _src: "v4" };
    return { ...v4, ...((await T.call("balance.get", params)).data || {}), _src: "v4+v3" };
  }

  async function load() {
    const req = ++state.loadReq || (state.loadReq = 1);
    T.setMessage("tenkeyBalanceMessage", "판 기록을 불러오는 중입니다...");
    try {
      const data = await fetchBalance(state.q);
      if (req !== state.loadReq) return;
      render(data);
      T.setMessage("tenkeyBalanceMessage", "");
    } catch (error) {
      if (req !== state.loadReq) return;
      T.report("tenkeyBalanceMessage", error);
    }
  }

  // ── 무적 테스트 판 (godlab1119, owner 2026-11-19: "무적모드일때는 밸런스 수집도 무적인거 감안하고 수집해야한다") ──
  // tenkey-console-stats "balance.god" = tenkey.admin_god_runs_v1 (hexaworld 20261119150000): the god accounts' normal runs with
  // their test setup (up / mod %, 0 = the real save) and the shadow life (die_* = the first place a mortal run would have died).
  // Hidden while the server has no such read (unknown_action) and never mixed into the tables above.
  const pctOr = (v) => (Number(v) ? `${Number(v)}%` : "저장 그대로");
  const setup = (r) => (Number(r.up) === 0 && Number(r.mod) === 0 ? "내 저장 그대로" : `강화 ${pctOr(r.up)} · 모듈 ${pctOr(r.mod)}`);
  const sec = (s) => (s === null || s === undefined ? "—" : duration(Number(s) * 1000));
  const died = (d) => (Array.isArray(d) && d.length >= 2 && d[0] != null ? `Lv ${d[0]} · ${sec(d[1])}${d[2] ? ` · ${name(CAUSES, d[2])}` : ""}${d[3] ? ` · ${name(FORMS, d[3])}` : ""}` : "안 죽음");
  function renderGod(g) {
    const rows = Array.isArray(g?.rows) ? g.rows : [];
    byId("tenkeyBalanceGod").hidden = !g;
    byId("tenkeyBalanceGodEmpty").hidden = rows.length > 0;
    byId("tenkeyBalanceGodBody").hidden = rows.length === 0;
    byId("tenkeyBalanceGodPresets").innerHTML = rowsOf(g?.presets || [], ["테스트 설정", "판", "평균 도달 레벨", "최고 레벨", "죽었을 판", "죽었을 레벨 (가운데)", "죽었을 때 평균 시간"],
      (p) => [[setup(p)], [num(p.runs), true], [avgLv(p.avg_level), true], [avgLv(p.max_level), true], [`${num(p.died)} · ${pct(p.died, p.runs)}`, true], [avgLv(p.die_level_p50), true], [sec(p.die_sec_avg), true]]);
    byId("tenkeyBalanceGodRows").innerHTML = rowsOf(rows, ["시각", "플레이어", "테스트 설정", "도달 레벨", "판 길이", "죽었을 곳", "두 번째로 죽었을 곳", "로봇 에너지가 다 떨어진 곳", "무적이 채워 준 내구도"],
      (r) => [[time(r.at)], [r.name || "—"], [setup(r)], [`Lv ${r.level}${r.clear ? " · 완주" : ""}`, true], [sec(r.sec), true],
        [died([r.die_level, r.die_sec, r.die_cause, r.die_form])], [(r.deaths || []).length > 1 ? died(r.deaths[1]) : "—"],
        [(r.rb || []).length ? `Lv ${r.rb[0][0]} · ${sec(r.rb[0][1])}` : "—"], [num(r.floor_pts), true]]);
  }
  async function loadGod() {
    try {
      renderGod(await T.stats("balance.god", { days: state.q.days }));
      T.setMessage("tenkeyBalanceGodMessage", "");
    } catch (error) {
      if (error?.message === "unknown_action") { renderGod(null); return; }
      byId("tenkeyBalanceGod").hidden = false;
      T.report("tenkeyBalanceGodMessage", error);
    }
  }

  // ── 서버 밸런스 조정값 (라이브 1.0.5/1.0.6+ 기본 · 레거시 1.0.2 보조) ──
  const targetLabel = (t) => (t === "103" ? "라이브 (1.0.5 · 1.0.6+)" : "레거시 (1.0.2)");
  function renderTargetBar() {
    const bar = byId("tenkeyKnobTargetBar");
    if (!bar) return;
    const has103 = state.knobsByTarget["103"] != null;
    const verText = (b) => {
      if (!b) return "미연결";
      const v = Number(b.ver || 0);
      return v > 0 ? `v${v}` : "기본값";
    };
    bar.querySelectorAll("[data-knob-target]").forEach((btn) => {
      const t = btn.getAttribute("data-knob-target");
      const active = state.target === t;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.className = active ? "primary-button" : "ghost-button";
      btn.disabled = t === "103" && !has103;
      btn.textContent = `${targetLabel(t)} · ${verText(state.knobsByTarget[t])}`;
    });
    const note = byId("tenkeyKnobTargetNote");
    if (note) {
      note.textContent = state.target === "103"
        ? "지금 선택: 라이브 (1.0.5 · 1.0.6+) — 현재 스토어 라이브 앱(1.0.5)과 다음 버전(1.0.6+)에 바로 반영됩니다."
        : has103
          ? "지금 선택: 레거시 (1.0.2) — 구버전 1.0.2 앱 전용 표입니다. 라이브(1.0.5+) 값은 건드리지 않습니다."
          : "지금 선택: 레거시 (1.0.2) — 서버에 라이브 표가 없어 기본 밸런스 표만 표시합니다.";
    }
    const submitBtn = byId("tenkeyKnobForm")?.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = state.target === "103" ? "라이브 조정값 저장" : "레거시(1.0.2) 조정값 저장";
  }

  // b = the server's "balance" ({ver, the four, tune?}); bounds = config.get "balance_bounds" (undefined = keep the last read).
  function fillKnobs(b, bounds) {
    const form = byId("tenkeyKnobForm");
    if (bounds !== undefined) state.bounds = Array.isArray(bounds) && bounds.length ? bounds : null;
    for (const k of KNOBS) form.elements[k].value = Number(b?.[k] ?? 1).toFixed(2);
    state.tune = Number(b?.ver) > 0 && b?.tune && typeof b.tune === "object" ? b.tune : {};
    state.hadTune = Object.keys(state.tune).length > 0;
    renderTargetBar();
    renderTune();
    const ver = Number(b?.ver || 0);
    const prefix = state.target === "103" ? "[라이브] " : "[레거시 1.0.2] ";
    byId("tenkeyKnobVersion").textContent = ver > 0
      ? `${prefix}지금 조정값 ${ver}번 · ${time(b.updated_at)}${b.updated_by ? ` · ${b.updated_by}` : ""}`
      : `${prefix}아직 바꾼 적 없음: 모두 게임에 들어 있는 값 (1.00)`;
  }

  function selectTarget(next) {
    if (next !== "102" && next !== "103") return;
    if (next === "103" && !state.knobsByTarget["103"]) return;
    state.target = next;
    fillKnobs(state.knobsByTarget[next]);
    T.setMessage("tenkeyKnobMessage", "");
  }

  function previewDial(m) {
    const step = m.int ? 1 : Number(m.step) > 0 ? Number(m.step) : "any";
    const searchText = `${m.label} ${m.name} ${m.group} ${m.since || ""}`.toLowerCase();
    return `<label class="tk-tune-preview tk-tune-dial" data-tune-group="${esc(m.group)}" data-tune-since="${esc(m.since || "")}" data-tune-changed="0" data-tune-search="${esc(searchText)}">${esc(m.label)} <span class="tk-badge" data-tone="quiet">서버 미등록</span>`
      + `<input data-tune-meta="${esc(m.name)}" type="number" min="${Number(m.min)}" max="${Number(m.max)}" step="${step}" placeholder="${esc(String(m.default))}" disabled>`
      + `<small>기본값 <strong>${esc(String(m.default))}</strong> · 범위 ${Number(m.min)}~${Number(m.max)}${m.int ? " (정수)" : step !== "any" ? ` (${step} 단위)` : ""} · ${esc(m.name)}${m.since ? ` · ${esc(m.since)}부터` : ""}</small></label>`;
  }

  function applyTuneFilter() {
    const panel = byId("tenkeyTunePanel");
    if (!panel || typeof panel.querySelectorAll !== "function") return;
    const q = (state.tuneQuery || "").trim().toLowerCase();
    const grp = state.tuneGroup || "all";
    panel.querySelectorAll("[data-tune-pill]").forEach((p) => {
      p.setAttribute("aria-pressed", p.dataset.tunePill === grp ? "true" : "false");
    });
    panel.querySelectorAll(".tk-tune-group-wrap").forEach((wrap) => {
      let visible = 0;
      wrap.querySelectorAll(".tk-tune-dial").forEach((el) => {
        const matchGrp = grp === "all"
          || (grp === "changed" ? el.dataset.tuneChanged === "1"
            : grp === "v106" ? el.dataset.tuneSince === "1.0.6"
              : el.dataset.tuneGroup === grp);
        const matchQ = !q || (el.dataset.tuneSearch || "").includes(q);
        const show = matchGrp && matchQ;
        el.hidden = !show;
        if (show) visible += 1;
      });
      wrap.hidden = visible === 0;
    });
  }

  // The dials by group, each with the value the apps get now (the server's, else the table default) and its range.
  function renderTune() {
    const panel = byId("tenkeyTunePanel");
    const rows = state.bounds;
    if (rows === undefined) { panel.innerHTML = "<summary>세부 조정값 · 라이브 (불러오는 중)</summary>"; return; }
    if (!rows) {
      panel.innerHTML = "<summary>세부 조정값 · 라이브 (서버 표 없음)</summary><p class=\"impact-note\">서버에 조정값 표가 아직 없어 세부 조정값을 보여 주지 않고, 저장할 때도 보내지 않습니다. 전역 배율 4개는 그대로 바꿀 수 있습니다.</p>"
        + `<h3 class="tk-tune-group">세부 조정값 메타데이터 <small>서버 표 적용 전 읽기 전용</small></h3><div class="form-pair">${BALANCE_DIAL_META.map(previewDial).join("")}</div>`;
      return;
    }
    const groups = [];
    for (const r of rows) {
      let g = groups.find((x) => x.name === r.group);
      if (!g) groups.push(g = { name: r.group, rows: [], previews: [] });
      g.rows.push(r);
    }
    for (const m of BALANCE_DIAL_META) {
      if (rows.some((r) => r.name === m.name)) continue;
      let g = groups.find((x) => x.name === m.group);
      if (!g) groups.push(g = { name: m.group, rows: [], previews: [] });
      g.previews.push(m);
    }
    const onServer = rows.filter((r) => state.tune[r.name] != null).length;
    const count106 = rows.filter((r) => (r.since || DIAL_META_BY_NAME[r.name]?.since) === "1.0.6").length;
    const pills = [
      ["all", `전체 (${rows.length})`],
      ["v106", `1.0.6 신규 (${count106})`],
      ["changed", `변경된 값만 (${onServer})`],
      ...groups.map((g) => [g.name, `${g.name} (${g.rows.length})`]),
    ];
    panel.innerHTML = `<summary>세부 조정값 (${rows.length}개 · 서버 적용 중 ${onServer}개)</summary>`
      + `<p class="impact-note">${esc(TUNE_BUILDS)}. 빈칸 = 기본값(게임 코드의 값)을 씁니다.</p>`
      + `<div class="tk-tune-toolbar"><input id="tenkeyTuneSearch" type="search" placeholder="다이얼 이름·키 검색 (예: 룰렛, 마우스, 드랍, bug_swat)" value="${esc(state.tuneQuery)}" aria-label="세부 조정값 검색"></div>`
      + `<div class="tk-tune-pills" role="group" aria-label="조정값 분류">${pills.map(([k, lbl]) => `<button type="button" class="tk-tune-pill" data-tune-pill="${esc(k)}" aria-pressed="${state.tuneGroup === k ? "true" : "false"}">${esc(lbl)}</button>`).join("")}</div>`
      + groups.map((g) => `<div class="tk-tune-group-wrap"><h3 class="tk-tune-group">${esc(g.name)} <small>${esc(TUNE_SCOPE[g.name] || "노멀 판만 · 판 시작 때 고정")}</small></h3>`
        + `<div class="form-pair">${g.rows.map(dial).join("")}${g.previews.map(previewDial).join("")}</div></div>`).join("");
    applyTuneFilter();
  }

  function dial(r) {
    const v = state.tune[r.name];
    const changed = v != null;
    const meta = DIAL_META_BY_NAME[r.name];
    const def = esc(String(r.default));
    const applied = changed ? `적용 중 <strong>${esc(String(v))}</strong> (서버 값) · 기본값 ${def}` : `적용 중 기본값 <strong>${def}</strong>`;
    const sinceTag = r.since || meta?.since;
    const since = sinceTag && sinceTag !== "1.0.1" ? ` · ${esc(sinceTag)}부터` : "";
    const step = r.int ? 1 : Number(r.step) > 0 ? Number(r.step) : (meta?.step || "any");
    const searchText = `${r.label} ${r.name} ${r.group} ${sinceTag || ""}`.toLowerCase();
    return `<label class="tk-tune-dial${changed ? " tk-tune-changed" : ""}" data-tune-group="${esc(r.group)}" data-tune-since="${esc(sinceTag || "")}" data-tune-changed="${changed ? "1" : "0"}" data-tune-search="${esc(searchText)}">${esc(r.label)}<input name="tune_${esc(r.name)}" type="number" min="${Number(r.min)}" max="${Number(r.max)}" step="${step}" placeholder="${def}" value="${changed ? esc(String(v)) : ""}">`
      + `<small data-tune-applied="${esc(r.name)}">${applied} · 범위 ${Number(r.min)}~${Number(r.max)}${r.int ? " (정수)" : step !== "any" ? ` (${step} 단위)` : ""} · ${esc(r.name)}${since}</small></label>`;
  }

  async function loadKnobs() {
    try {
      const data = (await T.call("config.get", {})).data;
      state.knobsByTarget["102"] = data?.balance ?? null;
      state.knobsByTarget["103"] = data?.balance_103 ?? null;
      if (state.target === "103" && !state.knobsByTarget["103"]) state.target = "102";
      fillKnobs(state.knobsByTarget[state.target], data?.balance_bounds ?? null);
      T.setMessage("tenkeyKnobMessage", "");
    } catch (error) {
      T.report("tenkeyKnobMessage", error);
    }
  }

  async function submitKnobs(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const knobs = Object.fromEntries(KNOBS.map((k) => [k, Math.round(Number(form.elements[k].value) * 100) / 100]));
      if (Object.values(knobs).some((v) => !Number.isFinite(v) || v < 0.7 || v > 1.3)) {
        T.setMessage("tenkeyKnobMessage", T.errorText({ message: "invalid_knob_value" }), true);
        return;
      }
      const reason = form.elements.reason.value.trim();
      const lines = KNOBS.map((k) => `${KNOB_NAMES[k]} ${knobs[k].toFixed(2)}`);
      const tune = {};
      for (const r of state.bounds || []) {
        const raw = (form.elements[`tune_${r.name}`]?.value || "").trim();
        const was = state.tune[r.name];
        if (raw) {
          const value = Number(raw);
          const stepBase = Number.isFinite(Number(r.min)) ? Number(r.min) : 0;
          const off = Number(r.step) > 0 && Math.abs((value - stepBase) / r.step - Math.round((value - stepBase) / r.step)) > 1e-6;
          if (!Number.isFinite(value) || value < r.min || value > r.max || (r.int && !Number.isInteger(value)) || off) {
            T.setMessage("tenkeyKnobMessage", `${r.label}: ${r.min}~${r.max}${r.int ? " 정수" : off ? ` ${r.step} 단위` : ""}만 입력하세요.`, true);
            return;
          }
          tune[r.name] = value;
        }
        // The confirm lists only the dials this save changes: before -> after, "기본값 X" for an unset one.
        if (tune[r.name] !== (was ?? undefined)) {
          const word = (x) => (x != null ? String(x) : `기본값 ${r.default}`);
          lines.push(`${r.label} ${word(was)} → ${word(tune[r.name])}`);
        }
      }
      if (state.bounds && (Object.keys(tune).length || state.hadTune)) knobs.tune = tune;
      if (state.hadTune && !Object.keys(tune).length) lines.push("세부 조정값 모두 해제: 코드 기본값 사용");
      const is103 = state.target === "103";
      const confirmTitle = is103 ? "10KEY 라이브 밸런스 조정값 변경" : "10KEY 레거시(1.0.2) 밸런스 조정값 변경";
      const confirmScope = is103
        ? "현재 스토어 라이브 앱(1.0.5 · 1.0.6+)이 다음에 켤 때 받아 그다음 판부터 씁니다."
        : "레거시 1.0.2 앱이 다음에 켤 때 받아 그다음 판부터 씁니다 (라이브 1.0.5+ 값은 그대로 유지).";
      if (!await root.ConsoleApp.confirmChange(confirmTitle, [...lines, confirmScope, `변경 이유: ${reason}`].join("\n"))) return;
      T.setMessage("tenkeyKnobMessage", "저장하는 중입니다...");
      const result = await T.call(is103 ? "knobs103.set" : "knobs.set", { knobs, reason }, form);
      const d = result.data || {};
      const saved = { ...d.balance, updated_at: new Date().toISOString() };
      state.knobsByTarget[state.target] = saved;
      fillKnobs(saved);
      form.elements.reason.value = "";
      const prefix = is103 ? "[라이브] " : "[레거시 1.0.2] ";
      T.setMessage("tenkeyKnobMessage", d.unchanged
        ? `${prefix}지금 값과 같아서 그대로 두었습니다.`
        : `${prefix}조정값 ${d.balance?.ver}번으로 저장했습니다. ${is103 ? "라이브 앱은" : "레거시(1.0.2) 앱은"} 다음에 켤 때 받아 그다음 판부터 씁니다.`);
    } catch (error) {
      T.report("tenkeyKnobMessage", error);
    } finally {
      finish();
    }
  }

  function mountBalance() {
    if (!state.bound) {
      state.bound = true;
      const form = byId("tenkeyKnobForm");
      byId("tenkeyKnobVersion").insertAdjacentHTML("beforebegin",
        '<div id="tenkeyKnobTargetBar" class="form-pair" role="group" aria-label="밸런스 버전 선택">'
        + '<button type="button" class="primary-button" data-knob-target="103" aria-pressed="true">라이브 (1.0.5 · 1.0.6+)</button>'
        + '<button type="button" class="ghost-button" data-knob-target="102" aria-pressed="false">레거시 (1.0.2)</button>'
        + '</div><p id="tenkeyKnobTargetNote" class="impact-note"></p>');
      byId("tenkeyKnobTargetBar").addEventListener("click", (event) => {
        const btn = event.target.closest("[data-knob-target]");
        if (btn && !btn.disabled) selectTarget(btn.getAttribute("data-knob-target"));
      });
      form.elements.reason.closest("label").insertAdjacentHTML("beforebegin", '<details id="tenkeyTunePanel"></details>');
      const tunePanel = byId("tenkeyTunePanel");
      tunePanel.addEventListener("click", (event) => {
        const pill = event.target.closest("[data-tune-pill]");
        if (!pill) return;
        state.tuneGroup = pill.dataset.tunePill || "all";
        applyTuneFilter();
      });
      tunePanel.addEventListener("input", (event) => {
        if (event.target?.id !== "tenkeyTuneSearch") return;
        state.tuneQuery = event.target.value || "";
        applyTuneFilter();
      });
      renderTargetBar();
      renderTune();
      for (const [id, what, tbl] of KEEP_LINES) {
        const box = byId(id)?.closest(".panel");
        if (box && !box.querySelector(":scope > .tk-keep-line")) box.insertAdjacentHTML("beforeend", `<p class="tk-keep-line">모으는 것: ${esc(what)} · 서버 보관 <span data-tk-keep="${tbl}">—</span></p>`);
      }
      byId("tenkeyKnobForm").addEventListener("submit", submitKnobs);
      byId("tenkeyKnobDefaults").addEventListener("click", () => {
        for (const k of KNOBS) form.elements[k].value = "1.00";
        for (const r of state.bounds || []) form.elements[`tune_${r.name}`].value = "";
      });
      byId("tenkeyBalanceForm").addEventListener("submit", (event) => {
        event.preventDefault();
        state.q = { days: Number(byId("tenkeyBalanceDays").value), build: byId("tenkeyBalanceBuild").value, mode: byId("tenkeyBalanceMode").value, platform: byId("tenkeyBalancePlatform").value };
        load();
        loadGod();
      });
    }
    T.fillKeep(byId("tenkeyBalanceView"));
    load();
    loadGod();
    loadKnobs();
  }

  T.mountBalance = mountBalance;
  T.balanceDialMeta = BALANCE_DIAL_META;
  T.renderBalanceRace103 = renderRaceAnd103;
  T.gameNames = { cards: CARDS, crises: CRISES };  // the issue page puts trail steps ("pick laser", "crisis numlock") in the game's words
})(window);
