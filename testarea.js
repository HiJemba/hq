/* HiJemba HQ web panel: the test area (Cem, 2026-12-24), a separate server and database that is open only when needed.
 *
 * "Aç" starts test-area.yml in hijemba-backend (database, server) and hijemba-frontend (site); "Kapat" starts the close run.
 * The workflow also closes it every night. What is shown is read from those runs: the address and the sign-in code are
 * notices the open run leaves (title=test-site, title=test-login). The live site is never touched from here.
 */
(() => {
  "use strict";
  const REPO = {backend: "HiJemba/hijemba-backend", frontend: "HiJemba/hijemba-frontend"}, FLOW = "test-area.yml", PER_HOUR = 0.03;
  const S = {
    tr: {title: "Deneme alanı", s_open: "Deneme alanı açık", s_closed: "Deneme alanı kapalı", s_opening: "Hazırlanıyor, yaklaşık 15 dakika", s_closing: "Kapanıyor", s_half: "Açılamadı", s_none: "Deneme alanı henüz kurulmadı.",
      apart: "Canlıdan ayrı", cost: "Saatte yaklaşık 0,03 $", spent: "Bu açılışta yaklaşık", night: "Unutulursa kendiliğinden kapanır", open: "Aç", update: "Yeniden yükle", close: "Kapat", visit: "Deneme sitesini aç", code: "Denenecek kod", main: "Canlıdaki kod (main)",
      login: "Giriş", login_say: "E-posta ile giriş seçin, kod yerine bunu yazın.", customer: "Müşteri", pro: "Usta", server: "Sunucu ve veritabanı", site: "Site", ok: "Hazır", busy: "Çalışıyor", fail: "Hata", off: "Kapalı", log: "GitHub kaydı",
      sent: "Başladı ✓ Bu sayfayı kapatabilirsin.", sending: "GitHub'a iletiliyor…", failed: "Başlatılamadı", loading: "Okunuyor…", still: "Açılış yarıda kaldı. Ücret birikmesin diye Kapat'a basın ya da yeniden deneyin.", limits: "Burada olmayanlar: e-posta, SMS, ödeme ve Google / Apple / Microsoft girişi. Kişi kayıtları canlıdan alınmaz."},
    en: {title: "Test area", s_open: "The test area is open", s_closed: "The test area is closed", s_opening: "Getting ready, about 15 minutes", s_closing: "Closing", s_half: "Could not open", s_none: "The test area is not set up yet.",
      apart: "Separate from live", cost: "About US$0.03 an hour", spent: "This time about", night: "Closes by itself if forgotten", open: "Open", update: "Load again", close: "Close", visit: "Open the test site", code: "Code to try", main: "Live code (main)",
      login: "Sign in", login_say: "Choose sign-in by e-mail and type this as the code.", customer: "Customer", pro: "Pro", server: "Server and database", site: "Site", ok: "Ready", busy: "Running", fail: "Failed", off: "Closed", log: "GitHub log",
      sent: "Started ✓ You can close this page.", sending: "Sending to GitHub…", failed: "Could not start", loading: "Reading…", still: "Opening stopped halfway. Press Close so it does not cost anything, or try again.", limits: "Not available here: e-mail, SMS, payments and Google / Apple / Microsoft sign-in. No personal records are copied from live."},
  };
  const SVC = window.HQ_SERVICES, {esc, ago, lamp, logo} = SVC.kit;
  let ctx = null, gen = 0, loading = false, sending = false, missing = false, error = "", note = null, picked = "main", repaint = () => {};
  const runs = {backend: null, frontend: null}, info = new Map(), branches = {backend: [], frontend: []};
  const T = (k) => S[ctx && ctx.lang() === "en" ? "en" : "tr"][k] || k;
  const active = (r) => r.status !== "completed", what = (r) => (String(r.display_title || "").match(/^Test (open|close)\b/) || [])[1] || "";
  const refOf = (r) => String(r.display_title || "").replace(/^Test \w+ /, "");

  let autoClosed = null;
  // The newest server run decides. A failed open may have left something running, so it is not "closed".
  function state() {
    if (missing) return "none"; if (!runs.backend) return "loading";
    const r = runs.backend.find(x => what(x) && x.conclusion !== "skipped"); if (!r) return "closed";
    if (active(r)) return what(r) === "open" ? "opening" : "closing";
    if (what(r) === "close") return r.conclusion === "success" ? "closed" : "half";
    if (r.conclusion !== "success") return "half";
    const s = site(r); return !s ? "half" : active(s) ? "opening" : s.conclusion !== "success" ? "half" : "open"; // no site run: its start failed
  }
  const last = () => (runs.backend || []).find(x => what(x) && x.conclusion !== "skipped");
  // The site run that was started together with this server run.
  const site = (r) => (runs.frontend || []).find(x => Math.abs(Date.parse(x.created_at) - Date.parse(r.created_at)) < 300000);
  const keyOf = (r) => `${r.id}/${r.run_attempt || 1}`; // a re-run keeps the id
  const running = () => sending || ["opening", "closing"].includes(state());

  async function load() {
    if (!ctx || loading) return; loading = true; const g = gen, c = ctx, ok = () => { if (g !== gen) throw new Error("signed out"); };
    try {
      await Promise.all(Object.entries(REPO).map(async ([side, repo]) => {
        const [out, prs] = await Promise.all([c.gh(`repos/${repo}/actions/workflows/${FLOW}/runs?per_page=10`).catch(e => { if (side === "backend" && e.status === 404) { ok(); missing = true; } throw e; }), c.gh(`repos/${repo}/pulls?state=open&per_page=50`)]); ok();
        if (side === "backend") missing = false; // only the server's workflow decides, so "Kapat" never disappears while something may be running
        runs[side] = out.workflow_runs || []; branches[side] = prs.filter(p => p.head.repo && p.head.repo.full_name === repo && p.base.ref === "main").map(p => ({ref: p.head.ref, title: p.title}));
      }));
      error = "";
      const r = last(); if (r && !active(r) && what(r) === "open" && !info.has(keyOf(r))) {
        const jobs = (await c.gh(`repos/${REPO.backend}/actions/runs/${r.id}/jobs`)).jobs || [], found = {}; ok();
        for (const j of jobs) for (const a of await c.gh(`repos/${REPO.backend}/check-runs/${j.id}/annotations`)) { ok(); const m = String(a.message || "");
          if (a.title === "test-site" && /^https:\/\/[a-z0-9]+\.cloudfront\.net$/.test(m)) found.url = m;
          if (a.title === "test-login" && /^[\w.@,-]+ \d{8}$/.test(m)) { const [mails, code] = m.split(" "); found.mails = mails.split(","); found.code = code; }
          if (a.annotation_level === "failure" && a.title) found.why = m.slice(0, 200); }
        info.set(keyOf(r), found);
      }
    } catch (e) { if (g !== gen) return; error = String(e.message || e).slice(0, 160); }
    finally { loading = false; }
    if (g === gen && !error) forgotten(); // only on a fresh list: an old one could close an area that was opened again
  }
  // GitHub's clock skipped the nightly close on the very first night (2026-12-25), so the panel closes an area left open for 12 hours too.
  function forgotten() {
    const r = last(); if (!r || active(r) || what(r) !== "open" || sending || ctx.viewer() || autoClosed === r.id || Date.now() - Date.parse(r.updated_at) < 12 * 36e5) return;
    autoClosed = r.id; start("close");
  }

  function view() {
    const st = state(); if (st === "none" || st === "loading") return `<p class="notice">${esc(st === "none" ? T("s_none") : error || T("loading"))}</p>`;
    const r = last(), s = r && what(r) === "open" ? site(r) : null, x = (r && info.get(keyOf(r))) || {}, light = {open: "ok", closed: "unknown", opening: "busy", closing: "busy", half: "fail"}[st], busy = running(), can = !ctx.viewer();
    const refs = [...new Map([...branches.backend, ...branches.frontend].map(b => [b.ref, b])).values()]; if (picked !== "main" && !refs.some(b => b.ref === picked)) picked = "main";
    const hours = r && r.updated_at ? Math.max(0, (Date.now() - Date.parse(r.created_at)) / 36e5) : 0, row = (name, icon, k, run) => `<li><a class="${k}" href="${esc(run.html_url)}" target="_blank" rel="noopener noreferrer">${logo(icon, 28)}<span class="tx"><strong>${esc(name)}</strong><small>${esc(T(k))}</small></span><em>${esc(ago(run.created_at))}</em>${lamp(k)}</a></li>`;
    const k = (run) => active(run) ? "busy" : run.conclusion === "success" ? "ok" : "fail";
    return (error ? `<p class="notice">${esc(error)}</p>` : "") + `<div class="svc-hero"><div class="hqt-lamp ${light}">${logo("aws", 40)}</div><div class="svc-hero-main"><h2 class="hqp-say1">${esc(T("s_" + st))}</h2>
      <div class="svc-pills"><span class="svc-pill">${esc(T("apart"))}</span><span class="svc-pill">${esc(st === "open" ? `${T("spent")} ${(hours * PER_HOUR).toFixed(2)} $` : T("cost"))}</span><span class="svc-pill">${esc(T("night"))}</span></div>
      ${st === "open" && x.url ? `<a class="svc-go hqt-visit" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(T("visit"))} ↗</a>` : ""}</div></div>
      ${st === "half" ? `<p class="hqp-state fail">${esc(x.why ? x.why + " " : "")}${esc(T("still"))}</p>` : ""}
      ${st === "open" && x.code ? `<article class="svc-card hqp-gap"><h3>${esc(T("login"))}</h3><ul class="hqt-login">${x.mails.map((m, i) => `<li><span>${esc(T(i ? "pro" : "customer"))}</span><strong>${esc(m)}</strong></li>`).join("")}</ul><p class="hqt-code">${esc(x.code)}</p><p>${esc(T("login_say"))}</p></article>` : ""}
      ${can ? `<article class="svc-card hqp-gap"><label class="hqt-pick"><span>${esc(T("code"))}</span><select data-hqt-ref${busy ? " disabled" : ""}><option value="main">${esc(T("main"))}</option>${refs.map(b => `<option value="${esc(b.ref)}"${b.ref === picked ? " selected" : ""}>${esc(b.title)}</option>`).join("")}</select></label>
      <div class="hqt-acts"><button type="button" class="on" data-hqt="open"${busy ? " disabled" : ""}>▶ ${esc(T(st === "open" ? "update" : "open"))}</button>${st === "closed" ? "" : `<button type="button" class="off" data-hqt="close"${sending || st === "closing" ? " disabled" : ""}>■ ${esc(T("close"))}</button>`}</div>${note ? `<p class="hqp-note ${note.ok ? "ok" : "bad"}" role="status">${esc(note.text)}</p>` : ""}</article>` : ""}
      ${r && what(r) === "open" ? `<ol class="hqp-steps hqt-steps">${row(T("server"), "aws", k(r), r)}${s ? row(T("site"), "aws", k(s), s) : ""}</ol>` : ""}<p class="hqp-say">${esc(T("limits"))}</p>`;
  }

  async function start(action) {
    if (sending || !ctx || ctx.viewer()) return; const g = gen, c = ctx, ref = picked, has = (side) => branches[side].some(b => b.ref === ref) ? ref : "main";
    sending = true; note = {ok: true, text: T("sending")}; repaint();
    try {
      await c.gh(`repos/${REPO.backend}/actions/workflows/${FLOW}/dispatches`, {method: "POST", body: {ref: "main", inputs: {action, ref: action === "open" ? has("backend") : "main"}}});
      if (g !== gen) return;
      if (action === "open") await c.gh(`repos/${REPO.frontend}/actions/workflows/${FLOW}/dispatches`, {method: "POST", body: {ref: "main", inputs: {ref: has("frontend")}}});
      note = {ok: true, text: T("sent")}; await new Promise(r => setTimeout(r, 4000)); await load(); // GitHub lists a new run a few seconds later
    } catch (e) { if (g === gen) note = {ok: false, text: `${T("failed")}: ${String(e.message || e).slice(0, 160)}`}; }
    finally { if (g === gen) { sending = false; repaint(); } }
  }
  document.addEventListener("click", e => { const el = ctx && e.target.closest && e.target.closest("[data-hqt]"); if (el) start(el.dataset.hqt); });
  document.addEventListener("change", e => { if (ctx && e.target.matches && e.target.matches("[data-hqt-ref]")) picked = e.target.value; });

  window.HQ_TEST = {
    view, load, running, use(c, paint) { ctx = c; repaint = paint; },
    count: () => ({open: "●", opening: "…", closing: "…", half: "!"}[state()] || "–"),
    reset() { gen++; runs.backend = runs.frontend = null; branches.backend = []; branches.frontend = []; info.clear(); ctx = null; note = null; picked = "main"; sending = false; missing = false; error = ""; autoClosed = null; },
    _test: {S, state, start, runs, info, branches, set: (c, p) => { ctx = c; if (p) picked = p; }},
  };
})();
