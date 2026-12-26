// 10key Survival: 공지. In-game notices live in tenkey.notices; the app reads the active ones through tenkey.notices_v1(lang)
// (priority high first, then newest) in its own language. This page creates / edits / schedules / ends / deletes them. Times
// are typed and shown in KST (computed by hand, not the admin's browser time zone).
// Owner 2026-10-25 ("내가 한국어를 작성하면 나머지도 알아서 번역되게끔 (쿼키볼 공지사항처럼)"): only Korean is typed. The other seven
// game languages come from the same keyless Google translation as Quirky Ball's notices, asked from this browser first (it
// refused the Supabase servers with HTTP 429 on the first live try) and from tenkey-admin (notices.translate) for whatever the
// browser could not get: "번역 미리 보기" fills the preview cards, and publishing translates whatever is still missing first,
// so a notice is never saved half translated. A card can be corrected by hand ("고치기"); a correction is kept while the Korean stays the same,
// and changing the Korean marks the translations as old (they are made again on publish).
(function attachConsoleTenkeyNotices(root) {
  const T = root.ConsoleTenkey;
  const { esc, num } = T.fmt;
  const { CORE_LANGS, PACK_LANGS, LANGS, browserTranslate } = T.tr;
  const byId = (id) => document.getElementById(id);
  const state = { bound: false, packOpen: false, tab: "inapp", notices: new Map(), tr: emptyTranslations(), pushPreview: null, pushTr: { source: "", texts: {}, busy: false } };
  const PUSH_SEG = { all: "전체 기기", dormant_3d: "3일+ 휴면", dormant_7d: "7일+ 장기 휴면", outdated: "구버전 앱" };
  const STATUS = { live: ["게시 중", "good"], scheduled: ["예약", "watch"], ended: ["종료", "quiet"], off: ["꺼짐", "risk"] };
  const KST_OFFSET_MIN = 9 * 60;
  const TOTAL_LANGS = 1 + LANGS.length;
  const pad = (n) => String(n).padStart(2, "0");

  // source = the Korean (title, body) the texts were made for; texts = {lang: {title, body}}; edited = langs fixed by hand.
  function emptyTranslations() { return { source: "", texts: {}, edited: new Set(), editing: "", busy: false }; }

  function isoToKstInput(value) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "";
    const s = new Date(date.getTime() + KST_OFFSET_MIN * 60000);
    return `${s.getUTCFullYear()}-${pad(s.getUTCMonth() + 1)}-${pad(s.getUTCDate())}T${pad(s.getUTCHours())}:${pad(s.getUTCMinutes())}`;
  }
  function kstInputToIso(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(value || ""));
    if (!m) return "";
    const [y, mo, d, h, mi] = m.slice(1).map(Number);
    return new Date(Date.UTC(y, mo - 1, d, h, mi) - KST_OFFSET_MIN * 60000).toISOString();
  }
  const kstText = (value) => {
    const input = isoToKstInput(value);
    return input ? `${input.replace("T", " ")} KST` : "—";
  };

  const korean = () => {
    const f = byId("tenkeyNoticeForm").elements;
    return { title: f.titleKo.value.trim(), body: f.bodyKo.value.trim() };
  };
  const sourceKey = ({ title, body }) => JSON.stringify([title, body]);
  const fresh = () => state.tr.source !== "" && state.tr.source === sourceKey(korean());
  const missingLangs = () => LANGS.map(([lang]) => lang).filter((lang) => !fresh() || !state.tr.texts[lang]);
  const missingPackLangs = () => PACK_LANGS.map(([lang]) => lang).filter((lang) => !fresh() || !state.tr.texts[lang]);

  async function serverTranslate(ko, langs) {
    const notice = { title_ko: ko.title, body_ko: ko.body };
    try {
      return await T.call("notices.translate", { notice, langs });
    } catch (error) {
      if (error?.message === "unknown_action") {
        return await T.call("notice.translate", { notice, langs });
      }
      throw error;
    }
  }

  // Languages a saved notice already has (old rows have only the English columns).
  function savedTexts(notice) {
    const texts = {};
    LANGS.forEach(([lang]) => {
      const t = notice?.translations?.[lang];
      if (t && t.title && t.body) texts[lang] = { title: t.title, body: t.body };
    });
    if (!texts.en && notice?.title_en && notice?.body_en) texts.en = { title: notice.title_en, body: notice.body_en };
    return texts;
  }
  const languageCount = (notice) => 1 + Object.keys(savedTexts(notice)).length;

  function card(lang, name, text, { note = "", edited = false, editable = false, editing = false, old = false } = {}) {
    const badge = edited ? '<span class="tk-badge" data-tone="watch">직접 고침</span>' : "";
    const actions = editable
      ? `<div class="tenkey-tr-actions"><button type="button" class="tenkey-tr-edit" data-tr-toggle="${lang}">${editing ? "고치기 끝" : "고치기"}</button><button type="button" class="tenkey-tr-clear" data-tr-clear="${lang}">초기화</button></div>`
      : "";
    const body = editing
      ? `<label>제목<input data-tr-lang="${lang}" data-tr-field="title" maxlength="300" value="${esc(text.title)}"></label><label>본문<textarea data-tr-lang="${lang}" data-tr-field="body" maxlength="8000" rows="6">${esc(text.body)}</textarea></label>`
      : `<strong>${esc(text.title || "(제목 없음)")}</strong><p>${esc(text.body || "(본문 없음)")}</p>`;
    return `<article class="tenkey-notice-card${old ? " is-old" : ""}${editing ? " is-editing" : ""}" lang="${esc(lang.replace("_", "-"))}">
      <header class="tenkey-card-head"><span class="tenkey-card-lang">${esc(name)}</span>${badge}${actions}</header>${body}${note ? `<small>${esc(note)}</small>` : ""}</article>`;
  }

  function groupCards(list, tr, isFresh, waitNote) {
    const done = list.filter(([lang]) => tr.texts[lang]);
    const waiting = list.filter(([lang]) => !tr.texts[lang]);
    const out = done.map(([lang, name]) => card(lang, name, tr.texts[lang], {
      edited: tr.edited.has(lang), editable: isFresh && !tr.busy, editing: isFresh && tr.editing === lang, old: !isFresh,
    }));
    if (waiting.length) {
      out.push(`<article class="tenkey-notice-card is-waiting"><header class="tenkey-card-head"><span class="tenkey-card-lang">${esc(waiting.map(([, name]) => name).join(" · "))}</span></header>
        <p>${tr.busy ? "번역하는 중입니다…" : waitNote}</p></article>`);
    }
    return { done, waiting, html: out.join("") };
  }

  function updatePreview() {
    const f = byId("tenkeyNoticeForm").elements;
    const ko = korean();
    const period = `${f.startsAt.value ? f.startsAt.value.replace("T", " ") : "—"} → ${f.endsAt.value ? f.endsAt.value.replace("T", " ") : "계속"} (KST)`;
    const tr = state.tr;
    const isFresh = fresh();
    const done = LANGS.filter(([lang]) => tr.texts[lang]);
    const waiting = LANGS.filter(([lang]) => !tr.texts[lang]);
    const koCard = card("ko", "한국어 (직접 쓴 글)", ko, { note: `우선순위 ${f.priority.value || 0} · ${period}` });
    const core = groupCards(CORE_LANGS, tr, isFresh, "발행할 때 자동으로 번역됩니다. 먼저 보려면 위의 ‘번역 미리 보기’를 누르세요.");
    const pack = groupCards(PACK_LANGS, tr, isFresh, "‘미번역 13개국어 채우기’ 또는 ‘번역 미리 보기’로 채우거나 발행 시 자동 번역됩니다.");
    const packSummary = `확장 언어 13개 (${pack.done.length}/13 준비${pack.waiting.length ? ` · 미번역 ${pack.waiting.length}개` : " · 완료"})`;
    byId("tenkeyNoticePreviews").innerHTML = `<div class="tenkey-previews">${koCard}${core.html}</div>`
      + `<details id="tenkeyNoticePackGroup" class="tenkey-pack-group"${state.packOpen ? " open" : ""}>`
      + `<summary>${esc(packSummary)}</summary><div class="tenkey-previews">${pack.html}</div></details>`;

    let status;
    if (tr.busy) status = "20개 언어로 번역하는 중입니다…";
    else if (!done.length) status = "다른 언어는 아직 없음 (1/21) · 발행할 때 21개 언어 자동 번역";
    else if (!isFresh) status = `한국어가 바뀌어 아래 번역은 예전 글입니다 · 발행할 때 21개 언어 다시 번역${tr.edited.size ? " (직접 고친 번역도 다시 만들어짐)" : ""}`;
    else if (waiting.length) status = `${done.length + 1}/${TOTAL_LANGS} 언어 준비 · 나머지 ${waiting.length}개는 미번역 (발행할 때 자동 번역)`;
    else status = `${TOTAL_LANGS}/${TOTAL_LANGS} 언어 준비 완료${tr.edited.size ? ` · 직접 고친 것 ${tr.edited.size}개` : ""} · 이대로 발행됩니다`;
    byId("tenkeyNoticeTrStatus").textContent = status;
    const button = byId("tenkeyNoticeTranslate");
    button.textContent = isFresh && !waiting.length ? "다시 번역" : "번역 미리 보기";
    button.disabled = tr.busy;
    const fillPackBtn = byId("tenkeyNoticeFillPack");
    if (fillPackBtn) {
      fillPackBtn.disabled = tr.busy;
      fillPackBtn.textContent = isFresh && !pack.waiting.length ? "13개국어 다시 채우기" : "미번역 13개국어 채우기";
    }
  }

  function updateCounters() {
    const form = byId("tenkeyNoticeForm");
    form.querySelectorAll("[data-counter]").forEach((el) => {
      const field = form.elements[el.dataset.counter];
      el.textContent = `${Array.from(field.value).length} / ${field.maxLength}자`;
    });
  }

  function syncSubmitLabel() {
    const form = byId("tenkeyNoticeForm");
    const editing = Boolean(form.elements.noticeId.value);
    const button = form.querySelector("button[type=submit]");
    button.textContent = editing ? button.dataset.editLabel : button.dataset.submitLabel;
    byId("tenkeyNoticeFormTitle").textContent = editing ? `공지 수정 #${form.elements.noticeId.value}` : "공지 작성";
  }

  function resetForm() {
    const form = byId("tenkeyNoticeForm");
    form.reset();
    form.elements.noticeId.value = "";
    form.elements.active.checked = true;
    form.elements.priority.value = 0;
    form.elements.startsAt.value = isoToKstInput(new Date().toISOString());
    state.tr = emptyTranslations();
    syncSubmitLabel();
    updateCounters();
    updatePreview();
    T.setMessage("tenkeyNoticeFormMessage", "");
  }

  function fillForm(notice) {
    const form = byId("tenkeyNoticeForm");
    const f = form.elements;
    f.noticeId.value = notice.id;
    f.titleKo.value = notice.title_ko || "";
    f.bodyKo.value = notice.body_ko || "";
    f.priority.value = Number.isInteger(notice.priority) ? notice.priority : 0;
    f.active.checked = notice.active !== false;
    f.startsAt.value = isoToKstInput(notice.starts_at);
    f.endsAt.value = isoToKstInput(notice.ends_at);
    f.reason.value = "";
    state.tr = { ...emptyTranslations(), source: sourceKey(korean()), texts: savedTexts(notice) };
    syncSubmitLabel();
    updateCounters();
    updatePreview();
    form.scrollIntoView({ block: "start" });
    f.titleKo.focus();
  }

  // Fills the preview: the browser first, tenkey-admin for the languages it could not get. keep = the Korean has not changed,
  // so languages already there (loaded or fixed by hand) stay and only the missing ones are taken.
  async function translate(keep, serverFirst = false, targetLangs = LANGS.map(([lang]) => lang)) {
    const ko = korean();
    const key = sourceKey(ko);
    const kept = keep ? { ...state.tr.texts } : {};
    const todo = targetLangs.filter((lang) => !kept[lang]);
    state.tr.busy = true;
    state.tr.editing = "";
    updatePreview();
    const store = (got) => {
      const texts = {};
      LANGS.forEach(([lang]) => {
        const t = kept[lang] || got[lang];
        if (t && t.title && t.body) texts[lang] = { title: t.title, body: t.body };
      });
      state.tr = { ...state.tr, source: key, texts, edited: keep ? state.tr.edited : new Set() };
      return targetLangs.every((lang) => texts[lang]);
    };
    try {
      if (serverFirst) {
        let srv = {};
        let srvErr = null;
        try {
          const result = await serverTranslate(ko, todo);
          srv = result.data?.translations || {};
        } catch (err) {
          srvErr = err;
        }
        if (sourceKey(korean()) !== key) return false;
        if (store(srv)) return true;
        const left = todo.filter((lang) => !srv[lang]);
        const br = left.length ? await browserTranslate(ko, left) : {};
        if (sourceKey(korean()) !== key) return false;
        const ok = store({ ...srv, ...br });
        if (!ok && srvErr && !Object.keys(br).length) throw srvErr;
        return ok;
      }
      const got = await browserTranslate(ko, todo);
      if (sourceKey(korean()) !== key) return false;
      if (store(got)) return true;
      const missingAfterBrowser = todo.filter((lang) => !got[lang]);
      const result = await serverTranslate(ko, missingAfterBrowser);
      if (sourceKey(korean()) !== key) return false;
      return store({ ...result.data?.translations, ...got });
    } finally {
      state.tr.busy = false;
      updatePreview();
    }
  }

  async function previewTranslations() {
    const form = byId("tenkeyNoticeForm");
    const f = form.elements;
    if (!f.titleKo.reportValidity() || !f.bodyKo.reportValidity()) return;
    const keep = fresh() && missingLangs().length > 0;
    T.setMessage("tenkeyNoticeFormMessage", "");
    try {
      await translate(keep);
    } catch (error) {
      T.report("tenkeyNoticeFormMessage", error);
    }
  }

  async function fillMissingPack() {
    const form = byId("tenkeyNoticeForm");
    const f = form.elements;
    if (!f.titleKo.reportValidity() || !f.bodyKo.reportValidity()) return;
    const isFresh = fresh();
    const packIds = PACK_LANGS.map(([lang]) => lang);
    const missing = missingPackLangs();
    const keep = isFresh && missing.length > 0;
    state.packOpen = true;
    T.setMessage("tenkeyNoticeFormMessage", "");
    try {
      await translate(keep, true, keep ? missing : packIds);
    } catch (error) {
      T.report("tenkeyNoticeFormMessage", error);
    }
  }

  function rowMarkup(n) {
    const [label, tone] = STATUS[n.status] || [n.status, "quiet"];
    const canEnd = n.status === "live" || n.status === "scheduled";
    const excerpt = Array.from(String(n.body_ko || "").replace(/\s+/g, " ")).slice(0, 110).join("");
    const langs = languageCount(n);
    const langBadge = langs >= TOTAL_LANGS
      ? `<span class="tk-badge" data-tone="good">${langs}/${TOTAL_LANGS} 완료</span>`
      : `<span class="tk-badge" data-tone="watch" title="수정에서 미번역 언어를 채우거나 다시 발행하면 ${TOTAL_LANGS}/${TOTAL_LANGS}이 됩니다">${langs}/${TOTAL_LANGS}${langs === 1 ? " · 한국어만" : ""}</span>`;
    return `<article class="audit-item" data-notice-id="${esc(n.id)}">
      <div><strong>#${esc(n.id)} ${esc(n.title_ko)} ${langBadge}</strong>
      <small>${esc(kstText(n.starts_at))} → ${n.ends_at ? esc(kstText(n.ends_at)) : "계속"} · 우선순위 ${esc(n.priority)}</small></div>
      <p>${esc(excerpt)}</p>
      <div class="audit-meta"><span class="tk-badge" data-tone="${tone}">${esc(label)}</span><small>${esc(n.updated_by || n.created_by || "")}</small></div>
      <div class="tk-actions"><button type="button" class="warning-button" data-edit-notice="${esc(n.id)}">수정</button>${canEnd ? `<button type="button" data-end-notice="${esc(n.id)}">지금 종료</button>` : ""}<button type="button" class="danger-button" data-delete-notice="${esc(n.id)}" aria-label="공지 #${esc(n.id)} 삭제">삭제</button></div>
    </article>`;
  }

  function renderList() {
    const rows = Array.from(state.notices.values());
    byId("tenkeyNoticesTotal").textContent = `${num(rows.length)}건`;
    byId("tenkeyNoticesListing").innerHTML = rows.length ? rows.map(rowMarkup).join("") : '<p class="empty-panel">등록된 공지가 없습니다.</p>';
  }

  async function load() {
    T.setMessage("tenkeyNoticesMessage", "공지 목록을 불러오는 중입니다...");
    try {
      const result = await T.call("notices.list", {});
      state.notices.clear();
      (Array.isArray(result.data) ? result.data : []).forEach((n) => state.notices.set(Number(n.id), n));
      renderList();
      T.setMessage("tenkeyNoticesMessage", "종료는 기록으로 남고 앱에서만 사라지며, 삭제는 되돌릴 수 없습니다. 종료한 공지는 1년 뒤 자동으로 지워집니다.");
    } catch (error) {
      T.report("tenkeyNoticesMessage", error);
    }
  }

  function collect(form) {
    const f = form.elements;
    const startsAt = kstInputToIso(f.startsAt.value);
    const endsAt = f.endsAt.value ? kstInputToIso(f.endsAt.value) : "";
    const translations = {};
    LANGS.forEach(([lang]) => {
      const t = state.tr.texts[lang];
      if (t) translations[lang] = { title: t.title.trim(), body: t.body.trim() };
    });
    return {
      reason: f.reason.value.trim(),
      notice: {
        ...(f.noticeId.value ? { id: Number(f.noticeId.value) } : {}),
        title_ko: f.titleKo.value.trim(), body_ko: f.bodyKo.value.trim(), translations,
        priority: Number(f.priority.value || 0), active: f.active.checked,
        starts_at: startsAt, ends_at: endsAt,
      },
    };
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const starts = kstInputToIso(form.elements.startsAt.value);
      const ends = form.elements.endsAt.value ? kstInputToIso(form.elements.endsAt.value) : "";
      if (!starts) { T.setMessage("tenkeyNoticeFormMessage", T.errorText({ message: "invalid_starts_at" }), true); return; }
      if (ends && Date.parse(ends) <= Date.parse(starts)) { T.setMessage("tenkeyNoticeFormMessage", T.errorText({ message: "invalid_ends_at" }), true); return; }
      if (missingLangs().length) {
        T.setMessage("tenkeyNoticeFormMessage", "다른 언어로 번역하는 중입니다...");
        if (!await translate(fresh())) {
          T.setMessage("tenkeyNoticeFormMessage", "번역을 마치지 못해 아직 발행하지 않았습니다. 다시 눌러 주세요.", true);
          return;
        }
      }
      const blank = LANGS.find(([lang]) => !state.tr.texts[lang]?.title.trim() || !state.tr.texts[lang]?.body.trim());
      if (blank) { T.setMessage("tenkeyNoticeFormMessage", `${blank[1]} 번역의 제목이나 본문이 비어 있습니다. ‘고치기’로 채워 주세요.`, true); return; }
      state.tr.editing = "";
      updatePreview();
      const { notice, reason } = collect(form);
      const scheduled = Date.parse(notice.starts_at) > Date.now();
      const summary = [`제목: ${notice.title_ko}`, `영어 제목: ${notice.translations.en.title}`,
        `언어: 한국어 + 자동 번역 ${LANGS.length}개 (총 ${TOTAL_LANGS}개 언어${state.tr.edited.size ? `, 직접 고친 것 ${state.tr.edited.size}개` : ""}) · 번역은 아래 미리보기에서 확인`,
        `게시: ${kstText(notice.starts_at)} → ${notice.ends_at ? kstText(notice.ends_at) : "계속"}`,
        scheduled ? "시작 시각 전까지는 앱에 보이지 않습니다 (예약)." : "지금부터 앱에 보입니다.", `켜짐: ${notice.active ? "예" : "아니오"} · 우선순위 ${notice.priority}`, `사유: ${reason}`].join("\n");
      if (!await root.ConsoleApp.confirmChange(notice.id ? `공지 #${notice.id} 수정` : "공지 발행", summary)) return;
      T.setMessage("tenkeyNoticeFormMessage", "저장하는 중입니다...");
      await T.call("notices.save", { notice, reason }, form);
      resetForm();
      await load();
      T.setMessage("tenkeyNoticesMessage", `${scheduled ? "공지를 예약했습니다" : "공지를 발행했습니다"} (${TOTAL_LANGS}개 언어).`);
    } catch (error) {
      T.report("tenkeyNoticeFormMessage", error);
    } finally {
      finish();
    }
  }

  async function act(action, id, title, body) {
    const reason = await T.askReason(title, body);
    if (!reason) return;
    try {
      await T.call(action, { id, reason }, byId(`tenkeyNoticesListing`));
      await load();
      T.setMessage("tenkeyNoticesMessage", action === "notices.end" ? "공지를 종료했습니다." : "공지를 삭제했습니다.");
    } catch (error) {
      T.report("tenkeyNoticesMessage", error);
    }
  }

  // ── Target Push Campaign tab (2026-12-26) ──
  function setNoticeTab(tab) {
    state.tab = tab === "push" ? "push" : "inapp";
    const inapp = byId("tenkeyNoticeInappPane");
    const push = byId("tenkeyNoticePushPane");
    if (inapp) inapp.hidden = state.tab !== "inapp";
    if (push) push.hidden = state.tab !== "push";
    document.querySelectorAll("[data-notice-tab]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.noticeTab === state.tab));
    });
    if (state.tab === "push") loadPushPreview();
  }

  function updatePushLegalHint() {
    const form = byId("tenkeyPushForm");
    const hint = byId("tenkeyPushLegalHint");
    if (!form || !hint) return;
    const promo = Boolean(form.elements.promotional?.checked);
    const title = (form.elements.titleKo?.value || "").trim() || "제목";
    hint.textContent = promo
      ? `한국어 기기 미리보기: "(광고) ${title}" · 본문 끝에 "수신거부: 설정 > 알림"이 자동 추가됩니다.`
      : "이벤트·할인·혜택 홍보는 정보통신망법상 '(광고)' 표기를 권장합니다. 단순 업데이트·시즌 안내는 체크 해제 가능합니다.";
  }

  function renderPushTr() {
    const status = byId("tenkeyPushTrStatus");
    const list = byId("tenkeyPushTrList");
    const btn = byId("tenkeyPushTranslate");
    const form = byId("tenkeyPushForm");
    if (!status || !list || !form) return;
    const key = sourceKey({ title: form.elements.titleKo.value.trim(), body: form.elements.bodyKo.value.trim() });
    const isFresh = state.pushTr.source !== "" && state.pushTr.source === key;
    const entries = LANGS.filter(([l]) => isFresh && state.pushTr.texts[l]);
    if (btn) btn.disabled = state.pushTr.busy;
    if (state.pushTr.busy) {
      status.textContent = "20개 언어로 자동 번역하는 중입니다...";
    } else if (entries.length) {
      status.textContent = `${entries.length + 1}/${TOTAL_LANGS} 언어 준비 완료 (마우스를 올리면 번역문 확인)`;
    } else {
      status.textContent = "아직 번역 전 · 발송 전 자동 번역되거나 위 버튼으로 미리 확인합니다.";
    }
    list.innerHTML = entries.map(([code, name]) => {
      const t = state.pushTr.texts[code];
      return `<span class="tk-push-loc" title="${esc(`${name}\n${t.title}\n${t.body}`)}">${esc(code)} ✓</span>`;
    }).join("");
  }

  async function translatePushCopy() {
    const form = byId("tenkeyPushForm");
    if (!form) return false;
    const title = form.elements.titleKo.value.trim();
    const body = form.elements.bodyKo.value.trim();
    if (!title || !body) { form.elements.titleKo.reportValidity(); form.elements.bodyKo.reportValidity(); return false; }
    const key = sourceKey({ title, body });
    if (state.pushTr.source === key && Object.keys(state.pushTr.texts).length >= LANGS.length) return true;
    state.pushTr = { source: key, texts: {}, busy: true };
    renderPushTr();
    try {
      const allCodes = LANGS.map(([c]) => c);
      let got = await browserTranslate({ title, body }, allCodes, { maxTitle: 100, maxBody: 320 });
      const missing = allCodes.filter((c) => !got[c]);
      if (missing.length) {
        try {
          const srv = await serverTranslate({ title, body }, missing);
          got = { ...(srv.data?.translations || {}), ...got };
        } catch { /* keep browser translations */ }
      }
      if (sourceKey({ title: form.elements.titleKo.value.trim(), body: form.elements.bodyKo.value.trim() }) !== key) return false;
      state.pushTr = { source: key, texts: got, busy: false };
      renderPushTr();
      return Object.keys(got).length > 0;
    } finally {
      state.pushTr.busy = false;
      renderPushTr();
    }
  }

  async function loadPushPreview() {
    const req = (state.pushPreviewReq = (state.pushPreviewReq || 0) + 1);
    const previewEl = byId("tenkeyPushPreview");
    const form = byId("tenkeyPushForm");
    if (!previewEl || !form) return;
    const segment = form.elements.segment.value || "dormant_3d";
    const platform = form.elements.platform.value || undefined;
    previewEl.textContent = "대상 기기 수를 계산하는 중입니다...";
    try {
      const d = await T.stats("push.preview", { segment, platform });
      if (req !== state.pushPreviewReq) return;
      state.pushPreview = d;
      const locs = (d.locales || []).slice(0, 8).map((l) => `<span class="tk-push-loc">${esc(l.locale)} ${esc(num(l.count))}</span>`).join("");
      previewEl.innerHTML = `<div class="tk-push-count"><strong>${esc(num(d.total || 0))}대</strong><span class="tk-sub">예상 수신 기기 · Android ${esc(num(d.android || 0))} · iOS ${esc(num(d.ios || 0))}</span></div><div class="tk-push-locales">${locs || '<span class="tk-sub">해당 기기 없음</span>'}</div>`;
      const camps = Array.isArray(d.campaigns) ? d.campaigns : [];
      const totalEl = byId("tenkeyPushHistoryTotal");
      const tbody = byId("tenkeyPushHistoryTable");
      if (totalEl) totalEl.textContent = `${num(camps.length)}건`;
      if (tbody) {
        tbody.innerHTML = camps.length ? camps.map((c) => `<tr>
          <td data-label="시각">${esc(T.fmt.shortTime(c.created_at))}</td>
          <td data-label="대상 · 플랫폼">${esc(PUSH_SEG[c.segment] || c.segment)}${c.platform ? ` · ${esc(c.platform.toUpperCase())}` : ""}</td>
          <td data-label="제목">${c.promotional ? '<span class="tk-badge" data-tone="watch">(광고)</span> ' : ""}${esc(c.title_ko)}</td>
          <td data-label="대상" class="tk-num">${esc(num(c.target_count))}</td>
          <td data-label="큐 등록" class="tk-num">${esc(num(c.queued_count))}</td>
          <td data-label="발송자"><span class="tk-sub">${esc(String(c.created_by || "").split("@")[0])}</span></td>
        </tr>`).join("") : '<tr><td colspan="6" class="empty-panel">아직 발송한 타겟 푸시 캠페인이 없습니다.</td></tr>';
      }
    } catch (error) {
      previewEl.textContent = "대상 기기 수를 불러오지 못했습니다.";
      T.report("tenkeyPushMessage", error);
    }
  }

  async function submitPush(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const finish = root.ConsoleUiState.beginRequest(form);
    if (!finish) return;
    try {
      if (!form.reportValidity()) return;
      const f = form.elements;
      const segment = f.segment.value;
      const platform = f.platform.value || null;
      const reason = f.reason.value;
      const promotional = Boolean(f.promotional.checked);
      const titleKo = f.titleKo.value.trim();
      const bodyKo = f.bodyKo.value.trim();
      const auditReason = f.auditReason.value.trim();
      T.setMessage("tenkeyPushMessage", "21개 언어로 자동 번역하는 중입니다...");
      const translatedOk = await translatePushCopy();
      if (!translatedOk) {
        T.setMessage("tenkeyPushMessage", "자동 번역에 실패해 발송을 중단했습니다. 다시 시도해 주세요.", true);
        return;
      }
      const enTitle = state.pushTr.texts.en?.title || titleKo;
      const targetN = state.pushPreview?.total ?? "—";
      const summary = [
        `대상: ${PUSH_SEG[segment] || segment} (${platform ? platform.toUpperCase() : "Android + iOS"} · 예상 ${num(targetN)}대)`,
        `광고 표기: ${promotional ? "(광고) + 수신거부 문구 자동 부착" : "일반 안내"}`,
        `한국어: ${titleKo}`,
        `영어: ${enTitle}`,
        `언어: 한국어 + 자동 번역 ${Object.keys(state.pushTr.texts).length}개`,
        `사유: ${auditReason}`,
        "현지 야간(21:00~09:00)은 자동으로 아침 9시 이후에 발송됩니다.",
      ].join("\n");
      if (!await root.ConsoleApp.confirmChange("타겟 푸시 발송 예약", summary)) {
        T.setMessage("tenkeyPushMessage", "");
        return;
      }
      T.setMessage("tenkeyPushMessage", "푸시 발송 큐에 등록하는 중입니다...");
      const res = await T.call("push.send", {
        segment,
        platform,
        reason,
        promotional,
        title_ko: titleKo,
        body_ko: bodyKo,
        translations: state.pushTr.texts,
        audit_reason: auditReason,
      }, form);
      const q = res.data?.queued_count ?? 0;
      const t = res.data?.target_count ?? 0;
      f.titleKo.value = "";
      f.bodyKo.value = "";
      f.auditReason.value = "";
      state.pushTr = { source: "", texts: {}, busy: false };
      renderPushTr();
      updatePushLegalHint();
      await loadPushPreview();
      T.setMessage("tenkeyPushMessage", `타겟 푸시 캠페인 #${res.data?.campaign_id || ""} 예약 완료 (대상 ${num(t)}대 · 큐 등록 ${num(q)}대, 10분 이내 순차 발송).`);
    } catch (error) {
      T.report("tenkeyPushMessage", error);
    } finally {
      finish();
    }
  }

  function mountNotices() {
    if (!state.bound) {
      state.bound = true;
      byId("tenkeyNoticesTabs")?.addEventListener("click", (event) => {
        const b = event.target.closest("[data-notice-tab]");
        if (b) setNoticeTab(b.dataset.noticeTab);
      });
      const pushForm = byId("tenkeyPushForm");
      if (pushForm) {
        pushForm.addEventListener("submit", submitPush);
        byId("tenkeyPushSegment")?.addEventListener("change", loadPushPreview);
        byId("tenkeyPushPlatform")?.addEventListener("change", loadPushPreview);
        pushForm.addEventListener("input", () => { updatePushLegalHint(); renderPushTr(); });
        pushForm.elements.promotional?.addEventListener("change", updatePushLegalHint);
        byId("tenkeyPushTranslate")?.addEventListener("click", async () => {
          T.setMessage("tenkeyPushMessage", "");
          await translatePushCopy();
        });
      }
      const form = byId("tenkeyNoticeForm");
      form.addEventListener("submit", submit);
      form.addEventListener("input", (event) => {
        const field = event.target.closest("[data-tr-lang]");
        if (field) {  // a hand correction of one translation: keep it, do not redraw (the caret stays where it is)
          const text = state.tr.texts[field.dataset.trLang];
          if (text) { text[field.dataset.trField] = field.value; state.tr.edited.add(field.dataset.trLang); }
          return;
        }
        updateCounters();
        updatePreview();
      });
      byId("tenkeyNoticePreviews").addEventListener("click", (event) => {
        const packSummary = event.target.closest("#tenkeyNoticePackGroup > summary");
        if (packSummary) {
          const details = packSummary.parentElement;
          queueMicrotask(() => { state.packOpen = Boolean(details.open); });
          return;
        }
        const clear = event.target.closest("[data-tr-clear]");
        if (clear) {
          const lang = clear.dataset.trClear;
          delete state.tr.texts[lang];
          state.tr.edited.delete(lang);
          if (state.tr.editing === lang) state.tr.editing = "";
          updatePreview();
          return;
        }
        const toggle = event.target.closest("[data-tr-toggle]");
        if (!toggle) return;
        const lang = toggle.dataset.trToggle;
        state.tr.editing = state.tr.editing === lang ? "" : lang;
        updatePreview();
        if (state.tr.editing) byId("tenkeyNoticePreviews").querySelector(`[data-tr-lang="${lang}"][data-tr-field="title"]`)?.focus();
      });
      byId("tenkeyNoticeTranslate").addEventListener("click", previewTranslations);
      byId("tenkeyNoticeFillPack")?.addEventListener("click", fillMissingPack);
      byId("tenkeyNoticeReset").addEventListener("click", resetForm);
      byId("tenkeyNoticesListing").addEventListener("click", (event) => {
        const edit = event.target.closest("[data-edit-notice]");
        const end = event.target.closest("[data-end-notice]");
        const del = event.target.closest("[data-delete-notice]");
        if (edit) fillForm(state.notices.get(Number(edit.dataset.editNotice)));
        if (end) { const n = state.notices.get(Number(end.dataset.endNotice)); act("notices.end", n.id, `공지 #${n.id} 지금 종료`, `${n.title_ko}\n앱에서 바로 사라집니다 (기록은 남음).`); }
        if (del) { const n = state.notices.get(Number(del.dataset.deleteNotice)); act("notices.delete", n.id, `공지 #${n.id} 삭제`, `${n.title_ko}\n지우면 되돌릴 수 없습니다.`); }
      });
      resetForm();
      updatePushLegalHint();
    }
    load();
    if (state.tab === "push") loadPushPreview();
  }

  T.mountNotices = mountNotices;
})(window);
