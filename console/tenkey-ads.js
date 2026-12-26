// Owner 2026-11-25 adconsole102 + 2026-12-25 campaign efficiency upgrade:
// Splits Google Ads gad_campaignid (JP/ZH/ZH-CN/KR/EN) and pairs install -> signup conversion with target-locale D1/D7/PUR/ARPU.
(function attachConsoleTenkeyAds(root) {
  const T = root.ConsoleTenkey;
  const { esc, num, pct } = T.fmt;
  const byId = (id) => document.getElementById(id);
  let generation = 0;
  const tableMessage = (text) => { byId("tenkeyAdsTable").innerHTML = `<tr><td colspan="7" class="empty-panel">${esc(text)}</td></tr>`; };

  const GADS_CAMPAIGNS = {
    "24659927928": { label: "Google Ads · KR (한국)", locale: "ko", isPaid: true },
    "24659942088": { label: "Google Ads · JP (일본)", locale: "ja", isPaid: true },
    "24664733021": { label: "Google Ads · ZH (번체)", locale: "zh_TW", isPaid: true },
    "24671317102": { label: "Google Ads · ZH-CN (간체)", locale: "zh_CN", isPaid: true },
    "24671264371": { label: "Google Ads · EN (영어)", locale: "en", isPaid: true },
    home_ko: { label: "공식 홈페이지 (KR)", locale: "ko", isPaid: false },
    site_ko: { label: "브랜드 사이트 (KR)", locale: "ko", isPaid: false },
    shorts_ja: { label: "쇼츠 유입 (JP)", locale: "ja", isPaid: false },
    get: { label: "스토어 단축링크 (/get)", locale: "", isPaid: false },
  };
  const fmtRate = (v) => (v == null || !Number.isFinite(Number(v)) ? "—" : `${Number(v).toFixed(1)}%`);

  function renderSummary(rows, pulse) {
    const host = byId("tenkeyAdsSummary");
    if (!host) return;
    const totalRows = rows.reduce((s, r) => s + Number(r.rows || 0), 0);
    const totalBuyers = rows.reduce((s, r) => s + Number(r.buyers || 0), 0);
    const paidRows = rows.reduce((s, r) => s + Number(r.with_gclid || 0), 0);
    const paidCamps = rows.filter((r) => Boolean(GADS_CAMPAIGNS[r.utm_campaign]?.isPaid));
    const uniquePaidCampCount = new Set(paidCamps.map((r) => r.utm_campaign)).size;
    const paidInstalls = paidCamps.reduce((s, r) => s + Number(r.rows || 0), 0);
    const paidSignups = paidCamps.reduce((s, r) => s + Number(r.buyers || 0), 0);
    const admob = pulse?.admob_api;
    const card = (label, value, note, tone = "neutral") =>
      `<article data-tone="${tone}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small class="tk-sub">${esc(note)}</small></article>`;
    const admobLabel = admob?.d30 ? "AdMob 실시간 수익 (30일)" : "AdMob 실시간 수익 (7일)";
    host.innerHTML = [
      card("전체 설치 기록", `${num(totalRows)}건`, `닉네임 가입 ${num(totalBuyers)}명 (${pct(totalBuyers, totalRows)})`, "neutral"),
      card("Google Ads 캠페인 유입", `${num(paidInstalls)}명`, paidInstalls > 0 ? `가입 ${num(paidSignups)}명 (${pct(paidSignups, paidInstalls)}) · ${uniquePaidCampCount}개 국가 캠페인` : `광고 클릭 ID ${num(paidRows)}건`, paidInstalls > 0 ? "good" : "quiet"),
      card("광고 클릭 보유 (업로드 대상)", `${num(paidRows)}건`, "GCLID · GBRAID · WBRAID 포함 설치", "watch"),
      card(admobLabel, admob?.ok ? `$${Number((admob.d30 || admob.d7)?.earnings_usd || 0).toFixed(2)}` : "—",
        admob?.ok ? `오늘 ${num(admob.d1?.impressions || 0)}회 ($${Number(admob.d1?.earnings_usd || 0).toFixed(2)}) · 7일 ${num(admob.d7?.impressions || 0)}회` : "AdMob API 확인 중", admob?.ok ? "good" : "quiet"),
    ].join("");
  }

  async function load() {
    const request = ++generation;
    const days = Number(byId("tenkeyAdsDays").value);
    tableMessage("불러오는 중입니다.");
    T.setMessage("tenkeyAdsMessage", "광고 성과를 불러오는 중입니다.");
    try {
      const [rows, ovRes, pulse] = await Promise.all([
        T.stats("ads.summary", { days }),
        T.call("overview.get", { days: Math.min(90, Math.max(7, days)) }).catch(() => null),
        T.stats("overview.pulse", { days: Math.min(days, 90) }).catch(() => null),
      ]);
      if (request !== generation) return;
      if (!Array.isArray(rows)) throw new Error("집계 응답 형식을 확인해 주세요.");
      const roiMap = new Map(((ovRes?.data?.locale_roi) || []).map((r) => [r.locale, r]));
      renderSummary(rows, pulse);

      // Sort Google Ads campaigns near the top (by paid clicks desc, then buyers desc)
      const sorted = [...rows].sort((a, b) => {
        const pa = GADS_CAMPAIGNS[a.utm_campaign]?.isPaid ? 1 : 0;
        const pb = GADS_CAMPAIGNS[b.utm_campaign]?.isPaid ? 1 : 0;
        if (pb !== pa) return pb - pa;
        return Number(b.buyers || 0) - Number(a.buyers || 0) || Number(b.rows || 0) - Number(a.rows || 0);
      });

      byId("tenkeyAdsTable").innerHTML = sorted.map((r) => {
        const meta = GADS_CAMPAIGNS[r.utm_campaign];
        const nameHtml = meta
          ? `<strong>${esc(meta.label)}</strong>${meta.isPaid ? ` <span class="tk-badge" data-tone="good">집행 중</span><span class="tk-sub">ID ${esc(r.utm_campaign)}</span>` : `<span class="tk-sub">${esc(r.utm_campaign)}</span>`}`
          : (r.utm_campaign === "(none)" ? "오가닉 · 캠페인 표시 없음" : esc(r.utm_campaign));
        const roi = meta?.locale ? roiMap.get(meta.locale) : null;
        const retCell = roi ? `D1 ${fmtRate(roi.d1_pct)} · D7 ${fmtRate(roi.d7_pct)}<span class="tk-sub">${esc(meta.locale)} 활성 ${esc(num(roi.users))}명</span>` : "—";
        const payCell = roi ? `${fmtRate(roi.paying_pct)} · €${Number(roi.arpu_eur || 0).toFixed(2)}<span class="tk-sub">${roi.payers > 0 ? `결제 ${esc(num(roi.payers))}명 · €${Number(roi.revenue_eur || 0).toFixed(2)}` : "결제 대기"}</span>` : "—";
        const conv = Number(r.rows || 0) > 0 ? pct(r.buyers, r.rows) : "—";
        return `<tr>
          <td class="tk-wrap" data-label="캠페인">${nameHtml}</td>
          <td data-label="플랫폼">${esc(({ android: "Android", ios: "iOS" })[r.platform] || r.platform)}</td>
          <td class="tk-num" data-label="설치 기록">${esc(num(r.rows))}</td>
          <td class="tk-num" data-label="가입 완료 (전환율)"><strong>${esc(num(r.buyers))}</strong> <span class="tk-sub">(${esc(conv)})</span></td>
          <td class="tk-num" data-label="광고 클릭">${esc(num(r.with_gclid))}</td>
          <td class="tk-num" data-label="타겟 언어 D1 / D7">${retCell}</td>
          <td class="tk-num" data-label="타겟 과금율 · ARPU">${payCell}</td>
        </tr>`;
      }).join("");
      if (!sorted.length) tableMessage("이 기간에 기록이 없습니다.");
      T.setMessage("tenkeyAdsMessage", `최근 ${days}일 · ${sorted.length}개 캠페인·플랫폼 묶음`);
    } catch (error) {
      if (request !== generation) return;
      tableMessage("집계를 불러오지 못했습니다.");
      T.report("tenkeyAdsMessage", error);
    }
  }

  async function download(event) {
    event.preventDefault();
    if (byId("tenkeyAdsDownload").disabled || !byId("tenkeyAdsUploadForm").reportValidity()) return;
    const day = byId("tenkeyAdsSince").value;
    const date = new Date(`${day}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
      T.setMessage("tenkeyAdsUploadMessage", "시작 날짜를 확인해 주세요.", true);
      return;
    }
    const format = event.submitter?.value === "data_manager" ? "data_manager" : "legacy";
    byId("tenkeyAdsDownload").disabled = byId("tenkeyAdsAllClicks").disabled = true;
    T.setMessage("tenkeyAdsUploadMessage", "업로드 파일을 만드는 중입니다.");
    try {
      const data = await T.stats("ads.upload", { since: `${day}T00:00:00Z`, format });
      if (!data || typeof data.csv !== "string") throw new Error("파일 응답 형식을 확인해 주세요.");
      const url = URL.createObjectURL(new Blob([data.csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `10key-buyers-${day}-${format}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      T.setMessage("tenkeyAdsUploadMessage", `${num(data.rows)}건 다운로드함 · Google에 아직 전송하지 않았습니다.`
        + (data.omitted ? ` GBRAID/WBRAID ${num(data.omitted)}건은 전체 클릭용 파일에서 받으세요.` : ""));
    } catch (error) {
      T.report("tenkeyAdsUploadMessage", error.message === "unsafe_click_id"
        ? new Error("광고 클릭 ID에 파일로 내보낼 수 없는 문자가 있습니다. 원본 기록을 확인해 주세요.") : error);
    } finally {
      byId("tenkeyAdsDownload").disabled = byId("tenkeyAdsAllClicks").disabled = false;
    }
  }

  function mountAds() {
    const form = byId("tenkeyAdsForm");
    if (form.dataset.wired !== "1") {
      form.dataset.wired = "1";
      form.addEventListener("submit", (event) => { event.preventDefault(); return load(); });
      byId("tenkeyAdsDays").addEventListener("change", load);
      byId("tenkeyAdsUploadForm").addEventListener("submit", download);
      const today = new Date();
      byId("tenkeyAdsSince").max = today.toISOString().slice(0, 10);
      byId("tenkeyAdsSince").value = new Date(today.getTime() - 7 * 86400000).toISOString().slice(0, 10);
    }
    load();
  }
  T.mountAds = mountAds;
})(window);
