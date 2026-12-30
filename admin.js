/* HiJemba HQ web panel: "Yönetim" (Cem, 2026-12-30): the work that was still done in the old admin panel.
 *
 * Documents that wait for a person, jobs, category questions, subscriptions and the record of admin actions; and on a
 * person's page (people.js) their sign-ins, actions and test/founder mark. Like people.js this is personal data: it comes
 * straight from the HiJemba API (POST /api/hq/admin/...), which checks with GitHub that the key is the owner's, and it
 * lives only in this page's memory until sign-out or reload. Reviewers do not get these pages.
 * No pop-ups: an answer that needs words opens a box under its row, and errors stay in the row.
 */
(() => {
  "use strict";
  const PAGES = ["adm-docs", "adm-jobs", "adm-catalog", "adm-subs", "adm-log"];
  const CANCEL_TEXT = "HiJemba is currently open only for service professional registrations. We are not accepting customer requests yet; the site is live for testing. We'll let you know as soon as we start accepting requests. For this reason, your request has been cancelled for now.";
  const S = {
    tr: {title: "Yönetim", "tab-adm-docs": "Belge onayı", "tab-adm-jobs": "Talepler", "tab-adm-catalog": "Kategori soruları", "tab-adm-subs": "Abonelikler", "tab-adm-log": "İşlem geçmişi",
      loading: "Okunuyor…", none: "Kayıt yok.", none_waiting: "Kararını bekleyen belge yok.", more: "Daha fazla göster", again: "Yeniden dene", give_up: "Vazgeç", saved: "Kaydedildi ✓", private: "Bu sayfa yalnız sana görünür; GitHub'a yazılmaz, bakışlar kayda geçer.", find_job: "Talep, müşteri, mail ya da şehir ara", find_sub: "Ad ya da mail ara",
      e_owner_only: "Bunu yalnız yönetici görebilir. GitHub anahtarın yönetici anahtarı mı?", e_github_unavailable: "GitHub cevap vermedi, giriş doğrulanamadı. Biraz sonra yeniden dene.", e_many: "Çok hızlı istek gitti. Bir dakika sonra yeniden dene.", e_gone: "Bu kayıt artık yok.", e_net: "Sunucuya ulaşılamadı. Sunucunun yeni sürümü henüz yayında olmayabilir.", e_invalid: "Sunucu bu bilgiyi kabul etmedi.", e_already_decided: "Bu belge artık karar beklemiyor.", e_not_cancellable: "Bu talep artık iptal edilemez.", e_document_outside_storage: "Bu belge HiJemba'nın deposunda değil, açılmadı.", e_file_unavailable: "Belge şu an açılamadı. Biraz sonra yeniden dene.", e_special_type: "Bu sorunun özel bir türü var, buradan değişmez.", e_no_options: "Bu sorunun seçenekleri yok; seçmeli yapılamaz.", e_tags_not_ready: "İşaret listesi henüz bilgisayardan gelmedi. Bilgisayar açıkken biraz sonra yeniden dene.", e_empty: "Müşteriye gidecek metni yaz.", e_long: "Metin çok uzun.", e_blocked: "Tarayıcı yeni sekmeyi engelledi. Aşağıdaki bağlantıya dokun.",
      f_waiting: "Kararını bekleyen", f_pending: "Kontrol sürüyor", f_approved: "Onaylı", f_rejected: "Reddedilen", f_active: "Açık", f_booked: "İşe dönüşen", f_completed: "Biten", f_cancelled: "İptal", f_expired: "Süresi dolan", f_all: "Hepsi", f_paid: "Ücretli", f_changes: "Değişiklikler", f_looks: "Bakışlar", f_failed: "Başarısız",
      doc_why: "Belgeleri otomatik kontrol inceler. Emin olamadıkları buraya düşer.", open_doc: "Belgeyi aç", open_shot: "Kontrol görüntüsü", registry: "Resmi kayıt", approve: "Onayla", reject: "Reddet", approve_now: "Evet, onayla", reject_now: "Evet, reddet", note: "Not (istersen; pro bunu görür)", reason: "Ret nedeni", tap_open: "Belgeyi göster ↗", holder: "Belge sahibi", number: "Numara", issuer: "Veren", coverage: "Teminat", issued: "Veriliş", expires: "Geçerlilik sonu", sent: "Gönderildi", decided: "Karar", checks: "Otomatik kontrol",
      r_document_unreadable: "Belge okunmuyor", r_document_expired: "Süresi dolmuş", r_name_mismatch: "Ad uyuşmuyor", r_licence_not_found: "Lisans bulunamadı", r_wrong_document: "Yanlış belge", r_incomplete: "Eksik", r_registration_inactive: "Kayıt etkin değil", r_licence_inactive: "Lisans etkin değil", r_employee_declined: "Çalışan kabul etmedi", r_employee_no_answer: "Çalışan cevap vermedi", r_employee_left: "Çalışan ayrıldı", r_other: "Diğer",
      c_name: "ad", c_account: "hesap", c_coverage: "teminat", c_current: "güncel", c_document: "belge", c_expiry: "bitiş tarihi", c_good_standing: "iyi durumda", c_in_force: "yürürlükte", c_insurer: "sigortacı", c_issued: "veriliş tarihi", c_issuer: "veren kurum", c_known_form: "tanınan form", c_letter_date: "mektup tarihi", c_liability: "sorumluluk", c_licence_number: "lisans no", c_no_record: "kayıt yok", c_no_sign_of_record: "kayıt izi yok", c_not_expired: "süresi dolmamış", c_policy_number: "poliçe no", c_selfie: "yüz", c_type_match: "belge türü", c_worksafebc: "WorkSafeBC",
      cancel: "Talebi iptal et", cancel_now: "Evet, iptal et", cancel_text: "Müşteriye gidecek mesaj", cancel_note: "Müşteriye bu mesaj, teklif veren pro'lara da iptal bildirimi gider. Geri alınamaz.", cancelled: "Talep iptal edildi ✓", quotes: "teklif", created: "Açıldı",
      hide: "Pro'su olmayan kategorileri sitede gizle", hide_note: "Açıkken müşteri yalnız pro'su olan kategorileri görür.", on: "Açık", off: "Kapalı", services: "hizmet", questions: "soru", required: "Zorunlu", active: "Yayında", hidden_cat: "sitede kapalı", kind: "Cevap türü", q_single_choice: "Tek seçim", q_multi_choice: "Çok seçim", q_text: "Yazı", q_photo: "Fotoğraf", noq: "Bu hizmetin sorusu yok.",
      since: "Başlangıç", until: "Bitiş", promo: "Hediye", recorded: "kayıtlı paket", src: "Kaynak",
      by: "Yapan", failed: "başarısız", nochange: "Ayrıntı yok",
      a_verification_review: "Belge kararı", a_job_cancel: "Talep iptali", a_question_update: "Soru değişikliği", a_catalog_visibility_update: "Kategori görünürlüğü", a_account_tag: "Hesap işareti", a_subscription_create: "Paket verildi", a_subscription_update: "Paket değişti", a_pro_welcome_send: "Karşılama maili", a_commission_invoices_issue_missing: "Eksik faturalar kesildi", a_cra_part_xx_export: "Vergi raporu alındı", a_hq_documents_list: "Belge listesine bakıldı", a_hq_documents_open: "Belge açıldı", a_hq_jobs_list: "Talep listesine bakıldı", a_hq_people_activity: "Kişi hareketlerine bakıldı", a_hq_people_list: "Kişi listesine bakıldı", a_hq_people_view: "Kişi sayfasına bakıldı", a_hq_subscriptions_list: "Abonelik listesine bakıldı",
      k_required: "zorunlu", k_active: "yayında", k_type: "tür", k_status: "durum", k_text: "mesaj", k_value: "değer", k_tag: "işaret", k_reason_code: "neden", k_rejected_quotes: "kapanan teklif", k_plan: "paket", k_show: "liste", k_page: "sayfa", k_shown: "gösterilen", k_search: "arama", k_what: "ne", v_true: "evet", v_false: "hayır", v_open: "açık", v_quoted: "teklif aldı", v_cancelled: "iptal", v_pending: "bekliyor", v_approved: "onaylı", v_rejected: "reddedildi", v_test: "test", v_owner: "kurucu",
      moves: "Girişler ve hareketler", moves_open: "Göster", moves_note: "Son 90 gün. İçerik ve IP adresi gösterilmez.", logins: "Girişler", actions: "Yaptıkları", l_login: "Şifreyle giriş", l_social: "Google/Apple ile giriş", l_register: "Kayıt oldu", mark: "Hesap işareti", m_none: "Gerçek kullanıcı", m_test: "Test", m_owner: "Kurucu", mark_note: "Test ve kurucu hesapları rapora girmez."},
    en: {title: "Admin", "tab-adm-docs": "Document approval", "tab-adm-jobs": "Requests", "tab-adm-catalog": "Category questions", "tab-adm-subs": "Subscriptions", "tab-adm-log": "Action history",
      loading: "Loading…", none: "No records.", none_waiting: "No document waits for you.", more: "Show more", again: "Try again", give_up: "Cancel", saved: "Saved ✓", private: "Only you see this page; it is never written to GitHub, and each look is logged.", find_job: "Search request, customer, email or city", find_sub: "Search name or email",
      e_owner_only: "Only the owner can see this. Is your GitHub key the owner's key?", e_github_unavailable: "GitHub did not answer, so the sign-in could not be checked. Try again shortly.", e_many: "Too many requests. Try again in a minute.", e_gone: "This record no longer exists.", e_net: "The server could not be reached. Its new version may not be live yet.", e_invalid: "The server did not accept this.", e_already_decided: "This document no longer waits for a decision.", e_not_cancellable: "This request can no longer be cancelled.", e_document_outside_storage: "This document is not in HiJemba's storage, so it was not opened.", e_file_unavailable: "The document could not be opened now. Try again shortly.", e_special_type: "This question has a special type and can't be changed here.", e_no_options: "This question has no options, so it can't be a choice.", e_tags_not_ready: "The list of marks has not arrived from the computer yet. Try again later with the computer on.", e_empty: "Write the text for the customer.", e_long: "The text is too long.", e_blocked: "The browser blocked the new tab. Tap the link below.",
      f_waiting: "Waiting for you", f_pending: "Being checked", f_approved: "Approved", f_rejected: "Rejected", f_active: "Open", f_booked: "Booked", f_completed: "Completed", f_cancelled: "Cancelled", f_expired: "Expired", f_all: "All", f_paid: "Paid", f_changes: "Changes", f_looks: "Looks", f_failed: "Failed",
      doc_why: "The automatic check reviews documents. The ones it is not sure about come here.", open_doc: "Open document", open_shot: "Check screenshot", registry: "Official registry", approve: "Approve", reject: "Reject", approve_now: "Yes, approve", reject_now: "Yes, reject", note: "Note (optional; the pro sees it)", reason: "Reason", tap_open: "Show the document ↗", holder: "Holder", number: "Number", issuer: "Issuer", coverage: "Coverage", issued: "Issued", expires: "Valid until", sent: "Sent", decided: "Decided", checks: "Automatic check",
      r_document_unreadable: "Unreadable", r_document_expired: "Expired", r_name_mismatch: "Name does not match", r_licence_not_found: "Licence not found", r_wrong_document: "Wrong document", r_incomplete: "Incomplete", r_registration_inactive: "Registration not active", r_licence_inactive: "Licence not active", r_employee_declined: "Employee declined", r_employee_no_answer: "Employee did not answer", r_employee_left: "Employee left", r_other: "Other",
      c_name: "name", c_account: "account", c_coverage: "coverage", c_current: "current", c_document: "document", c_expiry: "expiry date", c_good_standing: "good standing", c_in_force: "in force", c_insurer: "insurer", c_issued: "issue date", c_issuer: "issuer", c_known_form: "known form", c_letter_date: "letter date", c_liability: "liability", c_licence_number: "licence no.", c_no_record: "no record", c_no_sign_of_record: "no sign of a record", c_not_expired: "not expired", c_policy_number: "policy no.", c_selfie: "selfie", c_type_match: "document type", c_worksafebc: "WorkSafeBC",
      cancel: "Cancel the request", cancel_now: "Yes, cancel it", cancel_text: "Message to the customer", cancel_note: "The customer gets this message, and pros who quoted are told it was cancelled. This can't be undone.", cancelled: "Request cancelled ✓", quotes: "quotes", created: "Posted",
      hide: "Hide categories without pros on the site", hide_note: "When on, customers see only categories that have a pro.", on: "On", off: "Off", services: "services", questions: "questions", required: "Required", active: "Live", hidden_cat: "off on the site", kind: "Answer type", q_single_choice: "One choice", q_multi_choice: "Several choices", q_text: "Text", q_photo: "Photo", noq: "This service has no questions.",
      since: "Started", until: "Ends", promo: "Gift", recorded: "recorded plan", src: "Source",
      by: "By", failed: "failed", nochange: "No details",
      a_verification_review: "Document decision", a_job_cancel: "Request cancelled", a_question_update: "Question changed", a_catalog_visibility_update: "Category visibility", a_account_tag: "Account mark", a_subscription_create: "Plan given", a_subscription_update: "Plan changed", a_pro_welcome_send: "Welcome email", a_commission_invoices_issue_missing: "Missing invoices issued", a_cra_part_xx_export: "Tax report exported", a_hq_documents_list: "Looked at the document list", a_hq_documents_open: "Opened a document", a_hq_jobs_list: "Looked at the request list", a_hq_people_activity: "Looked at a person's actions", a_hq_people_list: "Looked at a people list", a_hq_people_view: "Looked at a person's page", a_hq_subscriptions_list: "Looked at the subscription list",
      k_required: "required", k_active: "live", k_type: "type", k_status: "status", k_text: "message", k_value: "value", k_tag: "mark", k_reason_code: "reason", k_rejected_quotes: "quotes closed", k_plan: "plan", k_show: "list", k_page: "page", k_shown: "shown", k_search: "search", k_what: "what", v_true: "yes", v_false: "no", v_open: "open", v_quoted: "quoted", v_cancelled: "cancelled", v_pending: "pending", v_approved: "approved", v_rejected: "rejected", v_test: "test", v_owner: "founder",
      moves: "Sign-ins and actions", moves_open: "Show", moves_note: "Last 90 days. Content and IP addresses are not shown.", logins: "Sign-ins", actions: "Actions", l_login: "Password sign-in", l_social: "Google/Apple sign-in", l_register: "Signed up", mark: "Account mark", m_none: "Real user", m_test: "Test", m_owner: "Founder", mark_note: "Test and founder accounts are left out of the report."},
  };
  // Every list page: its API path, its filters (the first one is shown first) and its search box.
  const LISTS = {
    "adm-docs": {path: "documents", show: ["waiting", "pending", "approved", "rejected"]},
    "adm-jobs": {path: "jobs", show: ["active", "booked", "completed", "cancelled", "expired", "all"], find: "find_job"},
    "adm-subs": {path: "subscriptions", show: ["paid", "all"], find: "find_sub"},
    "adm-log": {path: "log", show: ["changes", "looks", "failed"]},
  };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const {num, cash} = window.HQ_SERVICES.kit, {pill, word, good, day, moment, calendar, safe} = window.HQ_PEOPLE.kit;
  let ctx = null, root = null, open = false, gen = 0, typing = null, painted = "", lang = "", catalog = null, waiting = null, warmed = false;
  const lists = {}, moves = new Map();
  const L = () => (ctx && ctx.lang() === "en" ? "en" : "tr");
  const T = (k) => S[L()][k] || k;
  const named = (p, k) => { const x = String(k || ""), key = p + x.replace(/\./g, "_"); return Object.hasOwn(S[L()], key) ? T(key) : x.replace(/[_.]/g, " ") || "–"; };
  const can = () => !!(ctx && ctx.admin && !ctx.viewer());
  const plain = () => location.hash.slice(1).split("/")[0];
  // Always one of our own names, never the text from the address itself.
  const pageOf = (id) => PAGES.find(p => p === id) || PAGES[0], section = () => pageOf(plain());
  const btn = (attr, text, cls = "") => `<button type="button" class="hqa-btn ${cls}" ${attr}>${esc(text)}</button>`;
  const seg = (attr, on, opts) => `<div class="hqp-seg hqa-seg" role="group">${opts.map(([v, l]) => `<button type="button" ${attr}="${v}" aria-pressed="${v === on}"${v === on ? ' class="on"' : ""}>${esc(l)}</button>`).join("")}</div>`;
  const facts = (l) => { const x = l.filter(r => r[1]); return x.length ? `<dl class="hqa-facts">${x.map(([k, v]) => `<div><dt>${esc(T(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""; };
  const person = (role, id, name) => id ? `<a href="#${role === "pro" ? "rep-pro" : "rep-home"}/${esc(id)}">${esc(name || "–")}</a>` : esc(name || "–");
  const wrong = (code) => code ? `<p class="hqa-err" role="alert">${esc(T("e_" + code))}</p>` : "";
  const problem = (code) => `<div class="hqm-err" role="alert"><p>${esc(T("e_" + code))}</p><button type="button" class="hqp-more" data-hqa-again>${esc(T("again"))}</button></div>`;

  async function ask(path, body = {}) {
    let res; try { res = await ctx.admin(path, body); } catch { throw "net"; }
    if (res.ok) return res.json();
    const out = await res.json().catch(() => ({}));
    throw res.status === 429 ? "many" : Object.hasOwn(S.tr, "e_" + out.code) ? out.code : "net";
  }
  const codeOf = (e) => typeof e === "string" ? e : "net";
  const listOf = (id) => lists[id] = lists[id] || {show: LISTS[id].show[0], q: "", items: [], total: 0, size: 50, at: 0, box: {}};

  const writing = (l) => Object.values(l.box).some(b => b.kind || b.busy);
  // "More" asks for the page that holds the next unseen row: decided rows have left the list, so the pages have moved up.
  async function load(id, more = false, quiet = false) {
    const g = gen, l = listOf(id), run = l.run = (l.run || 0) + 1, page = more ? Math.floor(l.items.length / (l.size || 50)) : 0;
    l.busy = true; l.error = "";
    try {
      const r = await ask(LISTS[id].path, {show: l.show, q: l.q.trim(), page}); if (g !== gen || run !== l.run) return;
      if (quiet && writing(l)) { l.busy = false; return; }
      const seen = new Set(more ? l.items.map(x => x.id) : []);
      Object.assign(l, {items: [...(more ? l.items : []), ...r.items.filter(x => !x.id || !seen.has(x.id))], total: r.total, size: r.page_size, at: Date.now(), ready: true});
      if (!more) l.box = {};
      if (r.reasons) l.reasons = r.reasons;
      if (id === "adm-docs") waiting = r.waiting;
      if (id === "adm-jobs") l.active = r.active;
      ctx.badge();
    } catch (e) { if (g !== gen || run !== l.run) return; l.error = codeOf(e); }
    l.busy = false; fill(id);
  }
  // A list that has been on the screen for a while is asked again when its page is opened, never under something being written.
  function renew(id, age) { const l = lists[id]; if (l && l.ready && !l.busy && !l.error && l.items.length <= l.size && !writing(l) && Date.now() - l.at > age) load(id, false, true); }
  async function loadCatalog() {
    const g = gen; catalog = {busy: true, open: (catalog && catalog.open) || new Set()};
    try { const r = await ask("catalog"); if (g !== gen) return; Object.assign(catalog, r); } catch (e) { if (g !== gen) return; catalog.error = codeOf(e); }
    catalog.busy = false; if (section() === "adm-catalog") paint(); ctx.badge();
  }
  // Only the rows are replaced, so the search box keeps its text and cursor while answers arrive.
  function fill(id) { const el = root && root.querySelector(`[data-hqa-rows="${id}"]`); if (el) el.innerHTML = rows(id); }
  function fillRow(id, key) {
    const l = lists[id], x = l && l.items.find(r => r.id === key), el = root && root.querySelector(`[data-hqa-row="${CSS.escape(key)}"]`); if (!x || !el) return;
    el.outerHTML = rowHtml(id, x, l);
  }

  // ---------- rows ----------
  const boxOf = (l, x) => l.box[x.id] || {};
  const ROW = {
    "adm-docs"(d, l) {
      const b = boxOf(l, d), checks = Object.entries(d.checks || {}), off = b.busy ? "disabled" : "", kind = b.kind === "reject" ? "reject" : "approve";
      const form = b.kind ? `<div class="hqa-box ${kind}">${kind === "reject" ? `<label>${esc(T("reason"))}<select data-hqa-f="reason">${(l.reasons || ["other"]).map(r => `<option value="${esc(r)}"${r === b.reason ? " selected" : ""}>${esc(named("r_", r))}</option>`).join("")}</select></label>` : ""}
        <label>${esc(T("note"))}<textarea rows="2" maxlength="500" data-hqa-f="note">${esc(b.note || "")}</textarea></label><div class="hqa-acts">${btn(`data-hqa-decide="${kind}" ${off}`, T(kind + "_now"), kind === "approve" ? "go" : "stop")}${btn(`data-hqa-close ${off}`, T("give_up"))}</div></div>` : "";
      return `<li class="hqa-item" data-hqa-row="${esc(d.id)}"><div class="hqa-top"><div><strong>${esc([word("d_", d.type), d.trade].filter(Boolean).join(" · "))}</strong><small>${person("pro", d.pro_id, d.pro)}</small></div>${pill(d.status === "pending" ? T(d.needs_person ? "f_waiting" : "f_pending") : word("s_", d.status), good(d.status) || "mid")}</div>
        ${facts([["holder", d.holder], ["number", d.number], ["issuer", d.authority || d.issuer], ["coverage", d.coverage ? cash(d.coverage, "CAD") : ""], ["issued", d.issued_at && calendar(d.issued_at)], ["expires", d.expires_at && calendar(d.expires_at)], ["sent", moment(d.submitted_at)], ["decided", moment(d.reviewed_at)], ["reason", d.status === "rejected" && d.reason ? named("r_", d.reason) : ""]])}
        ${d.note ? `<p class="hqa-note">${esc(d.note)}</p>` : ""}${checks.length ? `<div class="hqm-chips" aria-label="${esc(T("checks"))}">${checks.map(([k, ok]) => pill(`${ok ? "✓" : "✕"} ${named("c_", k)}`, ok ? "ok" : "bad")).join("")}</div>` : ""}
        <div class="hqa-acts">${d.has_document ? btn(`data-hqa-file="file" ${off}`, T("open_doc")) : ""}${d.has_screenshot ? btn(`data-hqa-file="screenshot" ${off}`, T("open_shot")) : ""}${safe(d.authority_url) ? `<a class="hqa-btn" href="${esc(d.authority_url)}" target="_blank" rel="noopener noreferrer">${esc(T("registry"))} ↗</a>` : ""}${d.needs_person && !b.kind ? btn(`data-hqa-box="approve" ${off}`, T("approve"), "go") + btn(`data-hqa-box="reject" ${off}`, T("reject"), "stop") : ""}</div>
        ${wrong(b.error)}${b.url ? `<p><a class="hqa-link" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(T("tap_open"))}</a></p>` : ""}${form}</li>`;
    },
    "adm-jobs"(j, l) {
      const b = boxOf(l, j), off = b.busy ? "disabled" : "";
      const form = b.kind ? `<div class="hqa-box reject"><label>${esc(T("cancel_text"))}<textarea rows="5" data-hqa-f="text">${esc(b.text == null ? CANCEL_TEXT : b.text)}</textarea></label><p class="hqp-say">${esc(T("cancel_note"))}</p><div class="hqa-acts">${btn(`data-hqa-cancel ${off}`, T("cancel_now"), "stop")}${btn(`data-hqa-close ${off}`, T("give_up"))}</div></div>` : "";
      return `<li class="hqa-item" data-hqa-row="${esc(j.id)}"><div class="hqa-top"><div><strong>${esc(j.title || "–")}</strong><small>${person("customer", j.customer_id, j.customer)}${j.email ? ` · ${esc(j.email)}` : ""}</small></div>${pill(word("s_", j.status), good(j.status))}</div>
        <p class="hqa-line">${esc([[j.category, j.service].filter(Boolean).join(" › "), j.city, `${T("created")} ${day(j.created_at)}`, `${num(j.quotes, 0)} ${T("quotes")}`].filter(Boolean).join(" · "))}</p>
        ${j.can_cancel && !b.kind ? `<div class="hqa-acts">${btn(`data-hqa-box="cancel" ${off}`, T("cancel"), "stop")}</div>` : ""}${wrong(b.error)}${form}</li>`;
    },
    "adm-subs"(s) {
      return `<li class="hqa-item"><div class="hqa-top"><div><strong>${person(s.role, s.profile_id, s.name)}</strong><small>${esc(s.email || "")}</small></div>${s.promo ? pill(T("promo"), "mid") : ""}${pill(word("p_", s.plan), /^(free|home_free)$/.test(s.plan) ? "" : "ok")}</div>
        <p class="hqa-line">${esc([s.recorded_plan && s.recorded_plan !== s.plan ? `${T("recorded")}: ${word("p_", s.recorded_plan)} (${s.status})` : "", s.started_at ? `${T("since")} ${day(s.started_at)}` : "", s.expires_at ? `${T("until")} ${day(s.expires_at)}` : "", s.source ? `${T("src")}: ${s.source}` : "", s.promo_reason].filter(Boolean).join(" · "))}</p></li>`;
    },
    "adm-log"(a) {
      const was = parse(a.before), now = parse(a.after), who = a.admin || now.by || "";
      const keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(k => k !== "by" && show(was[k]) !== show(now[k]));
      const lines = keys.slice(0, 8).map(k => `<li><span>${esc(named("k_", k.toLowerCase()))}</span> ${k in was ? `<s>${esc(said(was[k]))}</s> → ` : ""}<b>${esc(said(now[k]))}</b></li>`).join("");
      return `<li class="hqa-item"><div class="hqa-top"><div><strong>${esc(named("a_", a.action))}</strong><small>${esc([moment(a.at), who && `${T("by")}: ${who}`].filter(Boolean).join(" · "))}</small></div>${a.ok ? "" : pill(T("failed"), "bad")}</div>${lines ? `<ul class="hqa-diff">${lines}</ul>` : ""}${a.error ? `<p class="hqa-err">${esc(a.error)}</p>` : ""}</li>`;
    },
  };
  const rowHtml = (id, x, l) => { const make = Object.hasOwn(ROW, id) ? ROW[id] : null; return typeof make === "function" ? make(x, l) : ""; };
  function parse(x) { try { const o = typeof x === "string" ? JSON.parse(x) : x; return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } }
  const said = (v) => { const x = show(v); return Object.hasOwn(S[L()], "v_" + x) ? T("v_" + x) : x || "–"; };
  const show = (v) => v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v)).slice(0, 200);

  function rows(id) {
    const l = lists[id]; if (!l || (l.busy && !l.ready) || (!l.ready && !l.error)) return `<p class="hqp-say">${esc(T("loading"))}</p>`;
    if (l.error) return problem(l.error);
    if (!l.items.length) return `<p class="svc-empty">${esc(T(id === "adm-docs" && l.show === "waiting" ? "none_waiting" : "none"))}</p>`;
    return `<ul class="hqa-list">${l.items.map(x => rowHtml(id, x, l)).join("")}</ul>` + (l.items.length < l.total ? `<button type="button" class="hqp-more" data-hqa-more="${id}"${l.busy ? " disabled" : ""}>${esc(T("more"))} (${num(l.total - l.items.length, 0)})</button>` : "");
  }
  function listPage(id) {
    const l = listOf(id), def = LISTS[id]; if (!l.ready && !l.busy && !l.error) load(id);
    return `<div class="hqp-head"><h2 class="svc-h">${esc(T("tab-" + id))}</h2></div>${seg("data-hqa-show", l.show, def.show.map(s => [s, T("f_" + s)]))}
      <article class="svc-card hqm-box">${id === "adm-docs" ? `<p class="hqp-say">${esc(T("doc_why"))}</p>` : ""}${def.find ? `<input type="search" data-hqa-q="${id}" maxlength="100" autocomplete="off" spellcheck="false" value="${esc(l.q)}" placeholder="${esc(T(def.find))}" aria-label="${esc(T(def.find))}">` : ""}<div data-hqa-rows="${id}" aria-live="polite">${rows(id)}</div><p class="hqp-say">${esc(T("private"))}</p></article>`;
  }

  // ---------- categories and their questions ----------
  const sw = (attr, on, label, off) => `<button type="button" class="hqa-sw${on ? " on" : ""}" role="switch" aria-checked="${!!on}" ${attr}${off ? " disabled" : ""}><i></i>${esc(label)}</button>`;
  function question(q) {
    const kinds = catalog.types || [], special = !kinds.includes(q.type), opts = Array.isArray(q.options) ? q.options.map(o => typeof o === "object" && o ? o.label || o.value || "" : o).filter(Boolean) : [];
    return `<li data-hqa-question="${esc(q.id)}"><strong>${esc(q.text)}</strong>${opts.length ? `<small>${esc(opts.join(" · "))}</small>` : ""}<div class="hqa-acts">${special ? pill(String(q.type || "–").replace(/_/g, " ")) : `<select data-hqa-kind aria-label="${esc(T("kind"))}"${q.busy ? " disabled" : ""}>${kinds.map(k => `<option value="${esc(k)}"${k === q.type ? " selected" : ""}>${esc(named("q_", k))}</option>`).join("")}</select>`}${sw('data-hqa-flag="required"', q.required, T("required"), q.busy)}${sw('data-hqa-flag="active"', q.active, T("active"), q.busy)}</div>${wrong(q.error)}</li>`;
  }
  function catalogPage() {
    if (!catalog) loadCatalog();
    const top = `<div class="hqp-head"><h2 class="svc-h">${esc(T("tab-adm-catalog"))}</h2></div>`, c = catalog;
    if (c.error) return top + problem(c.error);
    if (!c.categories) return top + `<p class="notice">${esc(T("loading"))}</p>`;
    const fold = (id, title, count, body, off) => `<details class="hqa-fold" data-hqa-fold="${esc(id)}"${c.open.has(id) ? " open" : ""}><summary><strong>${esc(title)}</strong>${off ? pill(T("hidden_cat")) : ""}<em>${esc(count)}</em></summary>${body}</details>`;
    return top + `<article class="svc-card hqa-hide">${sw("data-hqa-hide", c.hide, T("hide"), c.hiding)}<p class="hqp-say">${esc(T("hide_note"))}</p>${wrong(c.hideError)}</article><article class="svc-card">${c.categories.map(k => fold(k.id, k.name, `${k.services.length} ${T("services")}`,
      k.services.map(s => fold(s.id, s.name, `${s.questions.length} ${T("questions")}`, s.questions.length ? `<ul class="hqa-qs">${s.questions.map(question).join("")}</ul>` : `<p class="hqp-say">${esc(T("noq"))}</p>`, !s.active)).join(""), !k.active)).join("")}</article>`;
  }
  const findQ = (id) => { for (const c of (catalog && catalog.categories) || []) for (const s of c.services) for (const q of s.questions) if (q.id === id) return q; return null; };
  async function change(id, patch) {
    const q = findQ(id), g = gen; if (!q || q.busy) return;
    q.busy = true; q.error = ""; draw(q);
    try { const r = await ask("catalog/question", {id, ...patch}); if (g !== gen) return; Object.assign(q, r); ctx.toast(T("saved")); } catch (e) { if (g !== gen) return; q.error = codeOf(e); }
    q.busy = false; draw(q);
  }
  function draw(q) { const el = root && root.querySelector(`[data-hqa-question="${CSS.escape(q.id)}"]`); if (el) el.outerHTML = question(q); }
  async function hideEmpty() {
    const g = gen, c = catalog; if (!c || c.hiding) return; c.hiding = true; c.hideError = ""; paint();
    try { const r = await ask("catalog/visibility", {hide: !c.hide}); if (g !== gen) return; c.hide = r.hide; ctx.toast(T("saved")); } catch (e) { if (g !== gen) return; c.hideError = codeOf(e); }
    c.hiding = false; paint();
  }

  // ---------- decisions ----------
  async function act(id, x, path, body, done) {
    const l = lists[id], b = l.box[x.id] = {...boxOf(l, x), busy: true, error: "", url: ""}, g = gen; fillRow(id, x.id);
    try { await ask(path, body); if (g !== gen) return; }
    catch (e) { if (g !== gen) return; b.busy = false; b.error = codeOf(e); fillRow(id, x.id); return; }
    ctx.toast(done);
    // The row leaves this list at once; the next one takes its place.
    if (l.items.includes(x)) { l.items = l.items.filter(r => r !== x); l.total--; delete l.box[x.id]; }
    if (id === "adm-docs" && waiting) waiting--;
    if (id === "adm-jobs" && l.active) l.active--;
    for (const k of Object.keys(lists)) if (k === "adm-log") delete lists[k];
    fill(id); ctx.badge();
    if ((l.show !== "waiting" && l.show !== "active") || (!l.items.length && l.total > 0)) load(id);
  }
  async function openFile(x, what) {
    const l = lists["adm-docs"], g = gen, tab = window.open("", "_blank"); // opened in the tap itself, or the phone blocks it
    if (tab) tab.opener = null;
    const b = l.box[x.id] = {...boxOf(l, x), busy: true, error: "", url: ""}; fillRow("adm-docs", x.id);
    try {
      const url = safe((await ask("documents/" + what, {id: x.id})).url); if (g !== gen) { if (tab) tab.close(); return; }
      if (!url) throw "file_unavailable";
      if (tab) tab.location.replace(url); else { b.url = url; b.error = "blocked"; }
    } catch (e) { if (tab) tab.close(); if (g !== gen) return; b.error = codeOf(e); }
    b.busy = false; fillRow("adm-docs", x.id);
  }

  // ---------- a person's page: sign-ins, actions, mark ----------
  function personHtml(id) {
    const m = moves.get(id), head = `<h3>${esc(T("moves"))}</h3>`;
    if (!m) return head + btn("data-hqa-moves", T("moves_open"));
    if (m.busy) return head + `<p class="hqp-say">${esc(T("loading"))}</p>`;
    if (m.error) return head + problem(m.error);
    const d = m.data, list = (l, f) => l.length ? `<ul class="hqa-moves">${l.map(f).join("")}</ul>` : `<p class="hqp-say">${esc(T("none"))}</p>`;
    return `${head}<h4>${esc(T("mark"))}</h4>${seg("data-hqa-mark", d.tag || "none", ["none", "test", "owner"].map(k => [k, T("m_" + k)]))}${wrong(m.markError || (d.tags_ready ? "" : "tags_not_ready"))}<p class="hqp-say">${esc(T("mark_note"))}</p>
      <div class="hqp-two"><div><h4>${esc(T("logins"))}</h4>${list(d.logins, x => `<li><b>${esc(named("l_", x.kind))}</b><small>${esc([moment(x.at), x.device].filter(Boolean).join(" · "))}</small></li>`)}</div><div><h4>${esc(T("actions"))}</h4>${list(d.actions, x => `<li><b>${esc(String(x.action || x.method || "–").replace(/\./g, " › ").replace(/([a-z])([A-Z])/g, "$1 $2"))}</b>${x.status >= 400 ? pill(T("failed"), "bad") : ""}<small>${esc([moment(x.at), x.device].filter(Boolean).join(" · "))}</small></li>`)}</div></div><p class="hqp-say">${esc(T("moves_note"))}</p>`;
  }
  const fillPerson = (id) => { const el = document.querySelector(`[data-hqa-person="${CSS.escape(id)}"]`); if (el) el.innerHTML = personHtml(id); };
  async function loadMoves(id) {
    const g = gen, m = {busy: true}; moves.set(id, m); fillPerson(id);
    try { const r = await ask("activity", {id}); if (g !== gen) return; m.data = r; } catch (e) { if (g !== gen) return; m.error = codeOf(e); }
    m.busy = false; fillPerson(id);
  }
  async function mark(id, tag) {
    const g = gen, m = moves.get(id); if (!m || !m.data || m.saving || (m.data.tag || "none") === tag) return; m.saving = true; m.markError = "";
    try { const r = await ask("tag", {id, tag: tag === "none" ? null : tag}); if (g !== gen) return; m.data.tag = r.tag; ctx.toast(T("saved")); } catch (e) { if (g !== gen) return; m.markError = codeOf(e); }
    m.saving = false; fillPerson(id);
  }

  // ---------- painting and events ----------
  function paint() {
    if (!root || !can()) return;
    const id = painted = section(); lang = L();
    root.innerHTML = id === "adm-catalog" ? catalogPage() : listPage(id);
  }
  const hit = (e, a) => e.target.closest(`[${a}]`);
  const rowOf = (el) => { const r = el.closest("[data-hqa-row]"), id = section(), l = lists[id]; return r && l ? [id, l, l.items.find(x => x.id === r.dataset.hqaRow)] : []; };
  document.addEventListener("click", e => {
    if (!can() || !e.target.closest) return; let el;
    const who = hit(e, "data-hqa-person");
    if (who) {
      const id = who.dataset.hqaPerson;
      if (hit(e, "data-hqa-moves") || hit(e, "data-hqa-again")) loadMoves(id); else if ((el = hit(e, "data-hqa-mark"))) mark(id, el.dataset.hqaMark);
      return;
    }
    if (!root || !root.contains(e.target)) return;
    const id = section();
    if ((el = hit(e, "data-hqa-show"))) { const l = listOf(id); l.show = el.dataset.hqaShow; l.items = []; l.ready = false; load(id); paint(); }
    else if ((el = hit(e, "data-hqa-more"))) { el.disabled = true; load(id, true); }
    else if (hit(e, "data-hqa-again")) { if (id === "adm-catalog") catalog = null; else load(id); paint(); }
    else if (hit(e, "data-hqa-hide")) hideEmpty();
    else if ((el = hit(e, "data-hqa-flag"))) { const q = findQ(el.closest("[data-hqa-question]").dataset.hqaQuestion); if (q) change(q.id, {[el.dataset.hqaFlag]: !q[el.dataset.hqaFlag]}); }
    else {
      const [list, l, x] = rowOf(e.target); if (!x) return; const b = boxOf(l, x);
      if ((el = hit(e, "data-hqa-box"))) { l.box[x.id] = {kind: el.dataset.hqaBox, reason: (l.reasons || [])[0]}; fillRow(list, x.id); }
      else if (hit(e, "data-hqa-close")) { delete l.box[x.id]; fillRow(list, x.id); }
      else if ((el = hit(e, "data-hqa-file"))) openFile(x, el.dataset.hqaFile);
      else if ((el = hit(e, "data-hqa-decide"))) { const yes = el.dataset.hqaDecide === "approve"; act(list, x, "documents/decide", {id: x.id, approve: yes, ...(yes ? {} : {reason: b.reason || "other"}), note: (b.note || "").trim() || null}, T("saved")); }
      else if (hit(e, "data-hqa-cancel")) {
        const text = (b.text == null ? CANCEL_TEXT : b.text).trim();
        if (!text || text.length > 2000) { b.error = text ? "long" : "empty"; fillRow(list, x.id); } else act(list, x, "jobs/cancel", {id: x.id, text}, T("cancelled"));
      }
    }
  });
  document.addEventListener("input", e => {
    if (!can() || !root || !root.contains(e.target)) return;
    if (e.target.matches("[data-hqa-q]")) { const id = pageOf(e.target.dataset.hqaQ), l = listOf(id); l.q = e.target.value; clearTimeout(typing); typing = setTimeout(() => { if (can()) load(id); }, 350); }
    else if (e.target.matches("[data-hqa-f]")) { const [, l, x] = rowOf(e.target); if (x && l.box[x.id]) l.box[x.id][e.target.dataset.hqaF] = e.target.value; }
  });
  document.addEventListener("change", e => {
    if (!can() || !root || !root.contains(e.target) || !e.target.matches("[data-hqa-kind]")) return;
    change(e.target.closest("[data-hqa-question]").dataset.hqaQuestion, {type: e.target.value});
  });
  document.addEventListener("toggle", e => { if (catalog && catalog.open && e.target.matches && e.target.matches("[data-hqa-fold]")) catalog.open[e.target.open ? "add" : "delete"](e.target.dataset.hqaFold); }, true);

  const COUNT = {"adm-docs": () => waiting, "adm-jobs": () => (lists["adm-jobs"] || {}).active, "adm-catalog": () => catalog && catalog.categories && catalog.categories.length, "adm-subs": () => { const l = lists["adm-subs"]; return l && l.show === "paid" && !l.q ? l.ready && l.total : null; }, "adm-log": () => "≡"};
  window.HQ_ADMIN = {
    id: "manage", pages: PAGES, section,
    worldOf: (id) => { const x = String(id || "").split("/")[0]; return x === "manage" || PAGES.includes(x) ? "manage" : undefined; },
    title: () => T("title"),
    badge: () => ({count: waiting == null ? "…" : waiting, todo: true}),
    tabs: () => PAGES.map(id => { const n = COUNT[id](); return {id, label: T("tab-" + id), count: n == null || n === false ? "…" : n, todo: id === "adm-docs"}; }),
    shell: () => '<div class="svc" id="manage" data-hqa-root></div>',
    use(c) { ctx = c; },
    // The panel repaints itself every few minutes: the page that is already there stays, with whatever is being written in it.
    keep() { const now = document.querySelector("[data-hqa-root]"); if (!now) return; if (root && lang === L() && root.hasChildNodes()) now.replaceWith(root); else { root = now; painted = ""; } },
    // How many documents wait is asked after sign-in and every 15 minutes, for the number on the button.
    warm() { if (!can()) return; if (!warmed) { warmed = true; load("adm-docs"); } else renew("adm-docs", 15 * 60000); },
    shown(on) { open = on; if (open && painted !== section()) paint(); if (open) renew(section(), 60000); },
    person: (id) => can() ? `<article class="svc-card hqa-person" data-hqa-person="${esc(id)}">${personHtml(id)}</article>` : "",
    reset() { gen++; clearTimeout(typing); for (const k of Object.keys(lists)) delete lists[k]; moves.clear(); ctx = null; root = null; open = false; catalog = null; waiting = null; warmed = false; painted = ""; },
    _test: {S, LISTS, ROW, lists, moves, rows, load, loadCatalog, catalogPage, personHtml, mark, change, act, loadMoves, renew, catalog: () => catalog, CANCEL_TEXT},
  };
})();
