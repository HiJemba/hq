/* HiJemba HQ web panel: the people behind the business report's numbers (Cem, 2026-12-24).
 *
 * A tap on a number of "Homeowner" or "Pro'lar" opens the names behind it (#rep-home/week), a tap on a name opens that
 * person's profile page (#rep-home/<id>).
 * Unlike the report, this is personal data, so it is never written to a file or a branch: it comes straight from the
 * HiJemba API (POST /api/hq/people), which checks with GitHub that the signed-in key belongs to the owner, and it lives
 * only in this page's memory until sign-out or reload. Reviewers do not get the list.
 */
(() => {
  "use strict";
  const SITE = "https://www.hijemba.com";
  const S = {
    tr: {g_all: "Hepsi", g_today: "Bugün gelenler", g_week: "Bu hafta gelenler", g_email: "E-postası onaylı", g_asking: "Talep açanlar", g_repeat: "Birden çok talep açanlar", g_hired: "Pro tutanlar", g_available: "İşe açık olanlar", g_services: "Hizmet seçenler", g_verified: "Belgesi onaylı", g_quoting: "Teklif verenler", g_done: "İş bitirenler", hidden: "Test ve kurucu hesapları rapordaki sayıya girmez ama bu listede görünür.", find: "Ad, mail, telefon ya da adres ara", loading: "Okunuyor…", none: "Kimse bulunamadı.", more: "Daha fazla göster", again: "Yeniden dene", private: "Bu liste yalnız sana görünür; GitHub'a yazılmaz, bakışlar kayda geçer.",
      e_owner_only: "Bu bilgileri yalnız yönetici görebilir. GitHub anahtarın yönetici anahtarı mı?", e_github_unavailable: "GitHub cevap vermedi, giriş doğrulanamadı. Biraz sonra yeniden dene.", e_many: "Çok hızlı istek gitti. Bir dakika sonra yeniden dene.", e_gone: "Bu kişi bulunamadı.", e_net: "Kişi bilgileri okunamadı. Sunucunun yeni sürümü henüz yayında olmayabilir.",
      back_customer: "Homeowner", back_pro: "Pro'lar", customer: "Homeowner", pro: "Pro", ok: "onaylı", notok: "onaysız", closed: "Hesap kapalı", joined: "Kayıt", seen: "Son görülme", never: "Yok", call: "Ara", mail: "Mail yaz", site: "Sitede gör", noaddr: "Adres yok", nophone: "Telefon yok", nomail: "Mail yok",
      contact: "İletişim ve kayıt", email: "E-posta", phone: "Telefon", signins: "Giriş sayısı", plan: "Paket", source: "Nereden geldi", terms: "Şartları kabul", company: "Şirket", gst: "GST no", pst: "PST no", area: "Bölge", addresses: "Adresler", primary: "ana adres", billing: "fatura adresi", bed: "oda", bath: "banyo",
      jobs: "Talepler", hired: "Tuttuğu pro'lar", quotes: "Teklifler", works: "Aldığı işler", documents: "Belgeler", services: "Hizmetler", areas: "Çalıştığı yerler", reviews: "Yorumlar", photos: "Fotoğraflar", business: "İşletme", nothing: "Henüz yok", n_jobs: "talep", n_quotes: "teklif", n_done: "biten iş", n_reviews: "yorum", years: "yıl deneyim", open_work: "İşe açık", closed_work: "İşe kapalı", legal: "Yasal ad", seller: "Satıcı türü", bn: "Business number", address: "İş adresi", radius: "Çalışma alanı", payouts: "Kartla ödeme alabilir", yes: "Evet", no: "Hayır", until: "geçerli:", last20: "Her listede en çok son 20 kayıt var.",
      p_free: "Ücretsiz", p_growth: "Silver", p_pro: "Platinum", p_home_free: "Ücretsiz", p_home_ai: "AI paketi", d_license: "Lisans", d_certificate: "Sertifika", d_insurance: "Sigorta", d_worksafebc: "WorkSafeBC", d_id: "Kimlik", d_background: "Sabıka kaydı", d_business: "Şirket kaydı",
      s_open: "Açık", s_quoted: "Teklif aldı", s_booked: "İşe dönüştü", s_cancelled: "İptal", s_completed: "Tamamlandı", s_confirmed: "Onaylı", s_in_progress: "Sürüyor", s_pending: "Bekliyor", s_expired: "Süresi doldu", s_approved: "Onaylı", s_rejected: "Reddedildi", s_disputed: "Anlaşmazlık", s_closed: "Kapandı", s_accepted: "Kabul edildi", s_withdrawn: "Geri çekildi", s_date_pending: "Tarih bekliyor"},
    en: {g_all: "Everyone", g_today: "Joined today", g_week: "Joined this week", g_email: "Email confirmed", g_asking: "Posted a job", g_repeat: "Posted more than one job", g_hired: "Hired a pro", g_available: "Open to work", g_services: "Picked services", g_verified: "Document approved", g_quoting: "Sent a quote", g_done: "Finished a job", hidden: "Test and founder accounts are left out of the report's number but appear in this list.", find: "Search name, email, phone or address", loading: "Loading…", none: "Nobody found.", more: "Show more", again: "Try again", private: "Only you see this list; it is never written to GitHub, and each look is logged.",
      e_owner_only: "Only the owner can see this. Is your GitHub key the owner's key?", e_github_unavailable: "GitHub did not answer, so the sign-in could not be checked. Try again shortly.", e_many: "Too many requests. Try again in a minute.", e_gone: "This person was not found.", e_net: "The details could not be read. The server's new version may not be live yet.",
      back_customer: "Homeowners", back_pro: "Pros", customer: "Homeowner", pro: "Pro", ok: "confirmed", notok: "not confirmed", closed: "Account closed", joined: "Joined", seen: "Last seen", never: "None", call: "Call", mail: "Email", site: "View on the site", noaddr: "No address", nophone: "No phone", nomail: "No email",
      contact: "Contact and sign-up", email: "Email", phone: "Phone", signins: "Sign-ins", plan: "Plan", source: "Came from", terms: "Accepted terms", company: "Company", gst: "GST no.", pst: "PST no.", area: "Area", addresses: "Addresses", primary: "main", billing: "billing", bed: "bed", bath: "bath",
      jobs: "Jobs posted", hired: "Pros hired", quotes: "Quotes", works: "Jobs won", documents: "Documents", services: "Services", areas: "Works in", reviews: "Reviews", photos: "Photos", business: "Business", nothing: "None yet", n_jobs: "jobs", n_quotes: "quotes", n_done: "jobs done", n_reviews: "reviews", years: "years of experience", open_work: "Open to work", closed_work: "Not taking work", legal: "Legal name", seller: "Seller type", bn: "Business number", address: "Business address", radius: "Service radius", payouts: "Can take card payments", yes: "Yes", no: "No", until: "valid until", last20: "Each list shows the latest 20 records at most.",
      p_free: "Free", p_growth: "Silver", p_pro: "Platinum", p_home_free: "Free", p_home_ai: "AI plan", d_license: "Licence", d_certificate: "Certificate", d_insurance: "Insurance", d_worksafebc: "WorkSafeBC", d_id: "ID", d_background: "Background check", d_business: "Business registration",
      s_open: "Open", s_quoted: "Quoted", s_booked: "Booked", s_cancelled: "Cancelled", s_completed: "Completed", s_confirmed: "Confirmed", s_in_progress: "In progress", s_pending: "Pending", s_expired: "Expired", s_approved: "Approved", s_rejected: "Rejected", s_disputed: "Disputed", s_closed: "Closed", s_accepted: "Accepted", s_withdrawn: "Withdrawn", s_date_pending: "Date pending"},
  };
  const HOME = {customer: "rep-home", pro: "rep-pro"};
  const GROUPS = {customer: ["all", "today", "week", "email", "asking", "repeat", "hired"], pro: ["all", "today", "week", "email", "available", "services", "verified", "quoting", "done"]};
  const {esc, num, cash, ago, loc} = window.HQ_SERVICES.kit;
  let ctx = null, repaint = () => {}, gen = 0, typing = null;
  const from = {}; // the list a profile was opened from: its back button returns there
  const lists = {}, cards = {};
  const L = () => (ctx && ctx.lang() === "en" ? "en" : "tr");
  const T = (k) => S[L()][k] || k;
  const word = (p, k) => { const x = String(k || "").toLowerCase(); return Object.hasOwn(S[L()], p + x) ? T(p + x) : x.replace(/_/g, " ") || "–"; };
  const can = () => !!(ctx && ctx.people && !ctx.viewer());
  const day = (x) => x ? new Date(x).toLocaleDateString(loc(), {timeZone: "America/Vancouver", day: "numeric", month: "long", year: "numeric"}) : "";
  const moment = (x) => x ? new Date(x).toLocaleString(loc(), {timeZone: "America/Vancouver", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"}) : "";
  // A calendar date (document expiry) is the same day everywhere.
  const calendar = (x) => new Date(x).toLocaleDateString(loc(), {timeZone: "UTC", day: "numeric", month: "long", year: "numeric"});
  const phone = (x) => String(x || "").replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "+1 $1 $2 $3");
  const safe = (u) => /^https:\/\//i.test(u || "") ? u : "";
  const face = (p, cls = "") => { const n = String(p.name || "?").trim().split(/\s+/), i = ((n[0] || "?")[0] + (n.length > 1 ? n[n.length - 1][0] : "")).toLocaleUpperCase(loc()); return `<span class="hqm-face ${cls}" aria-hidden="true">${esc(i)}${safe(p.avatar) ? `<img src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer" data-hqm-img>` : ""}</span>`; };
  const pill = (text, cls = "") => `<span class="hqm-pill ${cls}">${esc(text)}</span>`;
  const tick = (ok) => pill(ok ? `✓ ${T("ok")}` : T("notok"), ok ? "ok" : "mid");
  const problem = (code) => `<div class="hqm-err" role="alert"><p>${esc(T("e_" + code))}</p><button type="button" class="hqp-more" data-hqm-again>${esc(T("again"))}</button></div>`;

  async function ask(path, body) {
    let res; try { res = await ctx.people(path, body); } catch { throw "net"; }
    if (res.ok) return res.json();
    const out = await res.json().catch(() => ({}));
    throw res.status === 429 ? "many" : Object.hasOwn(S.tr, "e_" + out.code) ? out.code : res.status === 404 && out.error ? "gone" : "net";
  }
  async function load(key, more = false) {
    const [role, group] = key.split(":");
    const g = gen, l = lists[key] = lists[key] || {q: "", items: [], total: 0, page: 0}, run = l.run = (l.run || 0) + 1, page = more ? l.page + 1 : 0;
    l.busy = true; l.error = "";
    try {
      const r = await ask("", {role, group, q: l.q.trim(), page}); if (g !== gen || run !== l.run) return;
      const seen = new Set(more ? l.items.map(x => x.id) : []);
      Object.assign(l, {items: [...(more ? l.items : []), ...r.people.filter(x => !seen.has(x.id))], total: r.total, page, ready: true, size: r.page_size});
    } catch (e) { if (g !== gen || run !== l.run) return; l.error = typeof e === "string" ? e : "net"; }
    l.busy = false; fill(key);
  }
  async function open(id) {
    const g = gen, c = cards[id] = {busy: true};
    try { const r = await ask("/one", {id}); if (g !== gen) return; c.data = r; } catch (e) { if (g !== gen) return; c.error = typeof e === "string" ? e : "net"; }
    c.busy = false; repaint();
  }
  // Only the rows are replaced, so the search box keeps its text and cursor while answers arrive.
  function fill(key) { const el = document.querySelector(`[data-hqm-rows="${key}"]`), n = document.querySelector("[data-hqm-total]"); if (el) { el.innerHTML = rows(key); if (n) n.textContent = lists[key].ready ? num(lists[key].total, 0) : ""; } }

  function rows(key) {
    const role = key.split(":")[0], l = lists[key]; if (!l || (!l.ready && !l.error)) return `<p class="hqp-say">${esc(T("loading"))}</p>`;
    if (l.error) return problem(l.error);
    if (!l.items.length) return `<p class="svc-empty">${esc(T("none"))}</p>`;
    return `<ul class="hqm-list">${l.items.map(p => `<li><a href="#${HOME[role]}/${esc(p.id)}">${face(p)}
      <span class="nm"><strong>${esc(p.name || "–")}</strong>${p.company && p.company !== p.name ? `<small>${esc(p.company)}</small>` : ""}${p.active ? "" : pill(T("closed"), "bad")}</span>
      <span class="ct"><b>${esc(p.email || T("nomail"))}</b><b class="${p.phone ? "" : "no"}">${esc(phone(p.phone) || T("nophone"))}</b><small>${esc(p.address || T("noaddr"))}</small></span>
      <span class="dt"><small>${esc(T("joined"))}</small><b>${esc(day(p.created_at))}</b><em>${role === "pro" ? `${num(p.quotes, 0)} ${esc(T("n_quotes"))}` : `${num(p.jobs, 0)} ${esc(T("n_jobs"))}`}</em></span><i aria-hidden="true">›</i></a></li>`).join("")}</ul>` +
      (l.items.length < l.total ? `<button type="button" class="hqp-more" data-hqm-more="${key}"${l.busy ? " disabled" : ""}>${esc(T("more"))} (${num(l.total - l.items.length, 0)})</button>` : "");
  }
  // The names behind one number.
  function names(role, group, hidden) {
    const key = role + ":" + group, back = `<a class="hqp-back" href="#${HOME[role]}">‹ ${esc(T("back_" + role))}</a>`;
    if (!can()) return `<div class="hqp-land">${back}</div><p class="notice">${esc(T("e_owner_only"))}</p>`;
    from[role] = group; if (!lists[key]) load(key);
    const l = lists[key];
    return `<div class="hqp-land">${back}<h2>${esc(T("g_" + group))} <em class="hqm-n" data-hqm-total>${l.ready ? num(l.total, 0) : ""}</em></h2></div>
      <article class="svc-card hqm-box"><input type="search" data-hqp-people="${key}" data-hqm-q="${key}" maxlength="100" autocomplete="off" spellcheck="false" value="${esc(l.q)}" placeholder="${esc(T("find"))}" aria-label="${esc(T("find"))}"><div data-hqm-rows="${key}" aria-live="polite">${rows(key)}</div><p class="hqp-say">${esc(T("private"))}${hidden ? ` ${esc(T("hidden"))}` : ""}</p></article>`;
  }

  // ---------- one person: the same look as the profile page on hijemba.com ----------
  const block = (title, body, count) => `<article class="svc-card"><h3>${esc(title)}${count != null ? ` <em class="hqm-n">${count}</em>` : ""}</h3>${body || `<p class="hqp-say">${esc(T("nothing"))}</p>`}</article>`;
  const facts = (l) => { const x = l.filter(r => r[1]); return x.length ? `<dl class="hqm-facts">${x.map(([k, v, extra]) => `<div><dt>${esc(T(k))}</dt><dd>${esc(v)}${extra || ""}</dd></div>`).join("")}</dl>` : ""; };
  const chips = (l) => l.length ? `<div class="hqm-chips">${l.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : "";
  const good = (s) => /^(approved|completed|accepted|confirmed)$/.test(s) ? "ok" : /^(rejected|cancelled|expired|disputed)$/.test(s) ? "bad" : /pending/.test(s) ? "mid" : "";
  const work = (l) => l.length ? `<ul class="hqm-work">${l.map(x => `<li><div><strong>${esc(x.title || "–")}</strong><small>${esc([x.with, x.address || x.city, day(x.created_at), x.quotes != null ? `${x.quotes} ${T("n_quotes")}` : ""].filter(Boolean).join(" · "))}</small></div>${x.amount ? `<b>${esc(cash(x.amount, "CAD"))}</b>` : ""}${pill(word("s_", x.status), good(x.status))}</li>`).join("")}</ul>` : "";
  function page(role, id) {
    const back = `<div class="hqp-land"><a class="hqp-back" href="#${HOME[role]}${from[role] ? "/" + from[role] : ""}">‹ ${esc(from[role] ? T("g_" + from[role]) : T("back_" + role))}</a></div>`;
    if (!can()) return back + `<p class="notice">${esc(T("e_owner_only"))}</p>`;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return back + `<p class="notice">${esc(T("e_gone"))}</p>`;
    const c = cards[id]; if (!c) open(id);
    if (!c || c.busy) return back + `<p class="notice">${esc(T("loading"))}</p>`;
    if (c.error) return back + problem(c.error);
    const p = c.data, w = p.pro, title = (w && w.company) || p.name, mail = /^[^\s@<>"]+@[^\s@<>"]+$/.test(p.email || "") ? p.email : "", tel = String(p.phone || "").replace(/[^\d+]/g, "");
    const seen = p.last_seen_at ? `${T("seen")}: ${ago(p.last_seen_at)}` : "";
    const hero = `<section class="hqm-hero">${face({...p, name: title}, "big")}<div><p class="eb">${esc(T(w ? "pro" : "customer"))}</p><h2>${esc(title || "–")}</h2>${title !== p.name ? `<p class="sb">${esc(p.name)}</p>` : p.company && p.company !== p.name ? `<p class="sb">${esc(p.company)}</p>` : ""}${w && w.bio ? `<p class="bio">${esc(w.bio)}</p>` : ""}
      <div class="hqm-chips">${p.active ? "" : pill(T("closed"), "bad")}${w ? `${w.rating ? pill(`★ ${num(w.rating, 1)}`) : ""}${pill(`${w.review_count} ${T("n_reviews")}`)}${pill(`${w.completed} ${T("n_done")}`)}${w.years ? pill(`${w.years} ${T("years")}`) : ""}${pill(T(w.available ? "open_work" : "closed_work"), w.available ? "ok" : "")}` : pill(`${p.jobs.length} ${T("n_jobs")}`)}${seen ? pill(seen) : ""}</div>
      <div class="hqm-acts">${tel ? `<a href="tel:${esc(tel)}">${esc(T("call"))}</a>` : ""}${mail ? `<a href="mailto:${esc(encodeURIComponent(mail).replace("%40", "@"))}">${esc(T("mail"))}</a>` : ""}${w && p.active ? `<a href="${SITE}/pros/${esc(p.id)}" target="_blank" rel="noopener noreferrer">${esc(T("site"))} ↗</a>` : ""}</div></div></section>`;
    const contact = block(T("contact"), facts([["email", p.email || T("nomail"), p.email ? tick(p.email_ok) : ""], ["phone", phone(p.phone) || T("nophone"), p.phone ? tick(p.phone_ok) : ""], ["joined", moment(p.created_at)], ["seen", moment(p.last_seen_at) || T("never")], ["signins", String(p.sign_ins)], ["plan", w ? word("p_", w.plan) : word("p_", p.home_plan || "home_free")], ["area", p.area], ["company", w ? "" : p.company], ["gst", w ? "" : p.gst], ["pst", w ? "" : p.pst], ["source", p.source], ["terms", moment(p.terms_at)]]));
    const places = block(T("addresses"), p.addresses.length ? `<ul class="hqm-work">${p.addresses.map(a => `<li><div><strong>${esc(a.line)}</strong><small>${esc([a.label, a.type, a.sqft ? `${num(a.sqft, 0)} sqft` : "", a.bedrooms != null ? `${a.bedrooms} ${T("bed")}` : "", a.bathrooms != null ? `${a.bathrooms} ${T("bath")}` : ""].filter(Boolean).join(" · "))}</small></div>${a.primary ? pill(T("primary"), "ok") : ""}${a.billing ? pill(T("billing")) : ""}</li>`).join("")}</ul>` : "", p.addresses.length);
    const asHome = block(T("jobs"), work(p.jobs), p.jobs.length) + block(T("hired"), work(p.bookings), p.bookings.length);
    const moves = window.HQ_ADMIN ? window.HQ_ADMIN.person(p.id) : "";
    if (!w) return back + `<div class="hqm">${hero}<div class="hqp-two">${contact}${places}${asHome}</div>${moves}<p class="hqp-say">${esc(T("last20"))}</p></div>`;
    const papers = w.documents.length ? `<ul class="hqm-work">${w.documents.map(d => `<li><div><strong>${esc([word("d_", d.type), d.trade].filter(Boolean).join(" · "))}</strong><small>${esc([d.authority || d.issuer, d.number, d.coverage ? cash(d.coverage, "CAD") : "", day(d.submitted_at), d.expires_at ? `${T("until")} ${calendar(d.expires_at)}` : ""].filter(Boolean).join(" · "))}</small></div>${pill(word("s_", d.status), good(d.status))}</li>`).join("")}</ul>` : "";
    const firm = block(T("business"), facts([["company", w.company], ["legal", w.legal_name], ["address", w.address], ["seller", w.seller_type], ["bn", w.business_number], ["gst", w.gst], ["pst", w.pst], ["radius", w.radius_km ? `${w.radius_km} km` : ""], ["payouts", T(w.payouts_ready ? "yes" : "no")]]));
    const photos = w.photos.filter(safe), stars = w.reviews.length ? `<ul class="hqm-work">${w.reviews.map(r => `<li><div><strong>${"★".repeat(Math.max(0, Math.min(5, r.rating)))}</strong>${r.comment ? `<p>${esc(r.comment)}</p>` : ""}<small>${esc(day(r.created_at))}</small></div></li>`).join("")}</ul>` : "";
    return back + `<div class="hqm">${hero}<div class="hqp-two">${contact}${firm}${block(T("services"), chips(w.services), w.services.length)}${block(T("areas"), chips(w.areas), w.areas.length)}${block(T("documents"), papers, w.documents.length)}${block(T("quotes"), work(w.quotes), w.quotes.length)}${block(T("works"), work(w.bookings), w.bookings.length)}${block(T("reviews"), stars, w.reviews.length)}${p.addresses.length ? places : ""}${p.jobs.length ? asHome : ""}</div>${photos.length ? block(T("photos"), `<div class="hqm-photos">${photos.map(u => `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-hqm-img>`).join("")}</div>`) : ""}${moves}<p class="hqp-say">${esc(T("last20"))}</p></div>`;
  }

  // A photo that cannot be shown leaves the initials behind it. "error" does not bubble, hence the capture.
  document.addEventListener("error", e => { if (e.target.matches && e.target.matches("[data-hqm-img]")) e.target.remove(); }, true);
  document.addEventListener("input", e => {
    if (!ctx || !e.target.matches("[data-hqm-q]")) return;
    const key = e.target.dataset.hqmQ, l = lists[key]; if (!l) return; l.q = e.target.value; clearTimeout(typing); typing = setTimeout(() => { if (can()) load(key); }, 350);
  });
  document.addEventListener("click", e => {
    if (!can() || !e.target.closest) return; let el;
    if ((el = e.target.closest("[data-hqm-more]"))) { el.disabled = true; load(el.dataset.hqmMore, true); }
    else if ((el = e.target.closest("[data-hqm-again]"))) {
      const r = el.closest("[data-hqm-rows]");
      if (r) { el.disabled = true; load(r.dataset.hqmRows); } else { for (const k of Object.keys(cards)) if (cards[k].error) delete cards[k]; repaint(); }
    }
  });

  window.HQ_PEOPLE = {
    use(c, paint) { ctx = c; repaint = paint; },
    // What follows "#rep-home/": the name of a number, or a person's id.
    view: (role, sub, hidden) => GROUPS[role].includes(sub) ? names(role, sub, hidden) : page(role, sub),
    // Where a number leads; nothing for a reviewer or for a zero.
    href: (role, group, n) => can() && n > 0 && GROUPS[role].includes(group) ? `${HOME[role]}/${group}` : "",
    // "Yenile" on the report also reads the people again.
    refresh() { for (const k of Object.keys(cards)) delete cards[k]; for (const k of Object.keys(lists)) if (can()) load(k); },
    kit: {pill, word, good, day, moment, calendar, safe}, // the same words and marks on the "Yönetim" pages (admin.js)
    reset() { gen++; clearTimeout(typing); ctx = null; for (const o of [lists, cards, from]) for (const k of Object.keys(o)) delete o[k]; },
    _test: {S, GROUPS, lists, cards, rows, load, open},
  };
})();
