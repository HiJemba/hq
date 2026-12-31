/* HiJemba HQ web panel: the one place to deploy (Cem, 2026-12-31), on GitHub's own machines.
 *
 * With the computer on, it first sends its own changes to GitHub (`pc`, pages.js); if that fails nothing starts. With the
 * computer off, the code on GitHub is deployed.
 * Starts deploy.yml in hijemba-backend (database, API) and hijemba-frontend (site, iOS, Android) and shows what those
 * runs did. The PIN leaves this page only RSA-encrypted, together with the request id, the target and the time; the
 * workflow opens it with a key from the AWS vault. Everything shown here is read from GitHub, not from the computer.
 */
(() => {
  "use strict";
  const REPO = {backend: "HiJemba/hijemba-backend", frontend: "HiJemba/hijemba-frontend"}, FLOW = "deploy.yml";
  // `job` is the job's name in the workflow; `skip` are paths that do not change what this step ships.
  const DOCS = /^(docs|\.github)\/|\.md$|\.spec\.ts$|(^|\/)version\.properties$/;
  const STEPS = [
    {id: "database", side: "backend", job: "Supabase", logo: "supabase", only: /^(db\/migrations|supabase\/functions)\//},
    {id: "api", side: "backend", job: "Elastic Beanstalk", logo: "aws", skip: /^(db|supabase|Tools|tests)\//},
    {id: "site", side: "frontend", job: "S3 + CloudFront", logo: "aws", skip: /^(android|ios|resources)\/|^codemagic\.yaml$/},
    {id: "ios", side: "frontend", job: "Codemagic iOS", logo: "codemagic", skip: /^android\//},
    {id: "android", side: "frontend", job: "Google Play", logo: "google-play", skip: /^ios\/|^codemagic\.yaml$/},
  ];
  // The user asked once (2026-12-24) to start from a clean page: tries that failed before this moment are not listed. GitHub keeps them.
  const CLEAN = "2026-12-24T22:15:00Z";
  const S = {
    tr: {database: "Supabase Migration / Functions", api: "Backend Elastic Beanstalk", site: "Frontend S3 + CloudFront", ios: "Codemagic iOS Build", android: "Android Deploy", all: "Hepsini yayınla",
      ready: "Her şey yayında", unsent: "Bilgisayarda yayınlanmamış değişiklik var", waits: "adımda yayınlanmamış kod var", fails: "adımda sorun var", partly: "adım buradan henüz yayınlanmadı", runs: "Yayın sürüyor", never: "Henüz yayın yapılmadı", live: "adım yayında", pc_on: "Önce bilgisayardaki değişiklikler gönderilir", pc_off: "Bilgisayar kapalı: GitHub'daki kod yayınlanır", pc_first: "Önce bilgisayardaki değişen dosyalar GitHub'a gider, testler geçerse yayın başlar.", pc_without: "Bilgisayar kapalı. Orada gönderilmemiş değişiklik varsa bu yayına girmez.", pc_sending: "Bilgisayardaki değişiklikler GitHub'a gönderiliyor… Bu sayfayı açık tut.",
      c_ok: "Güncel", c_new: "Yayınlanmamış yeni kod var", c_fail: "Son yayın hatalı bitti", c_busy: "Çalışıyor", c_queue: "Sırada", c_none: "Henüz çalışmadı", c_cancel: "Durduruldu", c_ask: "Veritabanı değişikliği onay bekliyor",
      s_ok: "Güncel", s_warn: "Dikkat", s_fail: "Sorun var", s_busy: "Çalışıyor", s_unknown: "Bilinmiyor",
      pin: "Deploy şifresi", go: "Başlat", pin_bad: "Şifre 6 ile 12 arası rakamdır.", note: "Şifre şifreli gider, kaydedilmez.", all_note: "Sıra: veritabanı, sunucu, site, sonra iPhone ve Android. Bir adım hata verirse sonrakiler başlamaz.", db_ok: "Bekleyen veritabanı değişikliğini de uygula", sending: "GitHub'a iletiliyor…", sent: "Başladı ✓ Testler geçince yayın kendiliğinden sürer. Bu sayfayı kapatabilirsin.", failed: "Başlatılamadı", nokey: "Şifreleme anahtarı okunamadı. Sayfayı yenile.", busy: "Süren bir yayın var; bitince yeniden başlatılabilir.", readonly: "Deploy'u yalnız yönetici başlatabilir.", nosetup: "GitHub'dan yayın henüz kurulmadı.",
      when: "Son yayın", took: "Süre", code: "Kod", log: "GitHub kaydı", close: "Kapat", why: "Neden", min: "dk", history: "Son yayınlar", loading: "Okunuyor…", stopped: "Son yayın başlamadı", unread: "Yeni kod var mı, okunamadı", late: "Dosyalar gönderildi ama yayın isteğinin süresi doldu. Düğmeye yeniden bas."},
    en: {database: "Supabase Migration / Functions", api: "Backend Elastic Beanstalk", site: "Frontend S3 + CloudFront", ios: "Codemagic iOS Build", android: "Android Deploy", all: "Deploy everything",
      ready: "Everything is live", unsent: "The computer has changes that are not live", waits: "steps with undeployed code", fails: "steps with a problem", partly: "steps not deployed from here yet", runs: "Deploy running", never: "No deploy yet", live: "steps live", pc_on: "The computer's changes are sent first", pc_off: "Computer off: the code on GitHub is deployed", pc_first: "The computer's changed files go to GitHub first; the deploy starts if the tests pass.", pc_without: "The computer is off. Changes there that were not sent are not part of this deploy.", pc_sending: "Sending the computer's changes to GitHub… Keep this page open.",
      c_ok: "Up to date", c_new: "New code not deployed yet", c_fail: "Last deploy failed", c_busy: "Running", c_queue: "Waiting its turn", c_none: "Has not run yet", c_cancel: "Stopped", c_ask: "A database change needs approval",
      s_ok: "Up to date", s_warn: "Attention", s_fail: "Problem", s_busy: "Running", s_unknown: "Unknown",
      pin: "Deploy PIN", go: "Start", pin_bad: "The PIN is 6 to 12 digits.", note: "The PIN is sent encrypted and not stored.", all_note: "Order: database, server, site, then iPhone and Android. If a step fails, the next ones do not start.", db_ok: "Also apply waiting database changes", sending: "Sending to GitHub…", sent: "Started ✓ The deploy goes on once the tests pass. You can close this page.", failed: "Could not start", nokey: "The encryption key could not be read. Reload the page.", busy: "A deploy is running; start again when it ends.", readonly: "Only the owner can start a deploy.", nosetup: "Deploying from GitHub is not set up yet.",
      when: "Last deploy", took: "Took", code: "Code", log: "GitHub log", close: "Close", why: "Why", min: "min", history: "Last deploys", loading: "Reading…", stopped: "The last deploy did not start", unread: "Could not check for new code", late: "The files were sent, but the deploy request expired. Press the button again."},
  };
  const SVC = window.HQ_SERVICES, {esc, ago, lamp, logo, loc} = SVC.kit;
  let ctx = null, pc = null, gen = 0, loading = false, sheetId = null, note = null, sending = false, missing = false, error = "";
  const runs = {backend: null, frontend: null}, jobs = new Map(), notes = new Map(), fresh = new Map();
  const L = () => (ctx && ctx.lang() === "en" ? "en" : "tr"), T = (k) => S[L()][k] || k;
  const active = (r) => r.status !== "completed";
  const target = (r) => (String(r.display_title || "").match(/^Deploy (\w+)/) || [])[1] || "";
  const hits = (r, step) => ["all", step.id].includes(target(r));
  const jobOf = (r, step) => (jobs.get(r.id) || []).find(j => j.name === step.job);
  const lockOf = (r) => (jobs.get(r.id) || []).find(j => j.name === "Kilit");

  // The newest run that really worked on this step. A run stopped at the lock never touched the step.
  function last(step) {
    for (const r of runs[step.side] || []) {
      if (!hits(r, step)) continue;
      const j = jobOf(r, step), lock = lockOf(r);
      if (active(r)) { if (j && j.status === "completed") { if (j.conclusion !== "skipped") return {r, j}; continue; } return {r, j: j || null, wait: !j || j.status !== "in_progress"}; }
      if (j && j.conclusion !== "skipped") return {r, j};
      if (lock && lock.conclusion === "failure") continue;
    }
    return null;
  }
  const lastGood = (step) => (runs[step.side] || []).find(r => { const j = jobOf(r, step); return j && j.conclusion === "success"; });
  function state(step) {
    const x = last(step); if (!x) return {s: "unknown", c: "c_none"};
    if (!x.j || x.j.status !== "completed") return {s: "busy", c: x.wait ? "c_queue" : "c_busy", ...x};
    if (x.j.conclusion === "success") { const n = fresh.get(freshKey(step, x.r)); return n === true ? {s: "warn", c: "c_new", ...x} : n === null ? {s: "warn", c: "unread", ...x} : {s: "ok", c: "c_ok", ...x}; }
    if (x.j.conclusion === "cancelled") return {s: "warn", c: "c_cancel", ...x};
    const why = notes.get(x.j.id) || []; return why.some(n => n.title === "db-pending") ? {s: "warn", c: "c_ask", why, ...x} : {s: "fail", c: "c_fail", why, ...x};
  }
  const freshKey = (step, r) => `${step.id}|${r.head_sha}|${heads[step.side]}`, heads = {};
  const ships = (step, f) => step.only ? step.only.test(f) : !DOCS.test(f) && !step.skip.test(f);
  const running = () => sending || Object.values(runs).some(l => (l || []).some(active));

  // ---------- reading GitHub ----------
  async function load() {
    if (!ctx || loading) return; loading = true; const g = gen, c = ctx, ok = () => { if (g !== gen) throw new Error("signed out"); };
    try {
      await Promise.all(Object.entries(REPO).map(async ([side, repo]) => {
        const [out, head] = await Promise.all([c.gh(`repos/${repo}/actions/workflows/${FLOW}/runs?per_page=50`), c.gh(`repos/${repo}/commits/main`)]); ok();
        runs[side] = out.workflow_runs || []; heads[side] = head.sha;
        const read = async (r) => {
          const try_ = r.run_attempt || 1; if (jobs.has(r.id) && jobs.get(r.id).final === try_) return; // a re-run keeps the id
          const l = (await c.gh(`repos/${repo}/actions/runs/${r.id}/jobs?per_page=30`)).jobs || []; ok(); l.final = active(r) ? 0 : try_; jobs.set(r.id, l);
          // The workflow says in one line why it stopped (::error title=...::).
          await Promise.all(l.filter(j => j.conclusion === "failure" && !notes.has(j.id)).map(async j => { const a = await c.gh(`repos/${repo}/check-runs/${j.id}/annotations`).catch(() => null); if (a) notes.set(j.id, a.filter(x => x.title && x.annotation_level === "failure").map(x => ({title: x.title, text: String(x.message).slice(0, 200)}))); }));
        };
        await Promise.all(runs[side].slice(0, 12).map(read));
        // A step that is deployed rarely can be further back: look until its last good deploy is found.
        for (const r of runs[side].slice(12)) if (STEPS.some(s => s.side === side && hits(r, s) && !lastGood(s))) await read(r);
        await Promise.all(STEPS.filter(s => s.side === side).map(async s => {
          const r = lastGood(s); if (!r) return; const k = freshKey(s, r); if (typeof fresh.get(k) === "boolean") return;
          if (r.head_sha === heads[side]) { fresh.set(k, false); return; }
          const d = await c.gh(`repos/${repo}/compare/${r.head_sha}...${heads[side]}`).catch(() => null); ok();
          fresh.set(k, d && d.files ? d.files.some(f => ships(s, f.filename)) || d.files.length >= 300 : null);
        }));
      }));
      missing = false; error = "";
    } catch (e) { if (g !== gen) return; if (e.status === 404) missing = true; else error = String(e.message || e).slice(0, 160); }
    finally { loading = false; }
  }

  const pcOff = () => !pc || pc.off();

  const halted = () => [...new Set(Object.values(runs).map(l => (l || [])[0]).filter(r => r && !active(r) && (lockOf(r) || {}).conclusion === "failure").flatMap(r => (notes.get(lockOf(r).id) || []).map(x => x.text)))];

  // ---------- page ----------
  // `sync` is the box that compares computer, GitHub and AWS (pages.js).
  function view(sync = "") {
    if (missing) return `<p class="notice">${esc(T("nosetup"))}</p>` + sync;
    if (!runs.backend || !runs.frontend) return `<p class="notice">${esc(error || T("loading"))}</p>` + sync;
    const st = STEPS.map(s => ({...s, ...state(s)})), n = (k) => st.filter(x => x.s === k).length, all = st.length, C = 2 * Math.PI * 52; let at = 0;
    const arcs = [["ok", n("ok")], ["run", n("busy")], ["warn", n("warn") + n("unknown")], ["fail", n("fail")]].map(([k, v]) => { if (!v) return ""; const len = C * v / all, a = `<circle class="arc ${k}" cx="60" cy="60" r="52" stroke-dasharray="${Math.max(0, len - (v === all ? 0 : 3)).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-at).toFixed(1)}"/>`; at += len; return a; }).join("");
    const w = !pcOff() && pc.waits(), unsent = w && (w.files || w.commits);
    const say = running() ? T("runs") : n("fail") ? `${n("fail")} ${T("fails")}` : n("unknown") === all ? T("never") : n("warn") ? `${n("warn")} ${T("waits")}` : n("unknown") ? `${n("unknown")} ${T("partly")}` : unsent ? T("unsent") : T("ready");
    const log = Object.entries(runs).flatMap(([side, l]) => l.filter(r => active(r) || r.conclusion === "success" || r.created_at > CLEAN).slice(0, 10).map(r => ({...r, side}))).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);
    // Newest run of each repository stopped before any step: wrong PIN, expired request or failing tests.
    const stop = halted();
    return (error ? `<p class="notice">${esc(error)}</p>` : "") + stop.map(x => `<p class="hqp-state fail">${esc(T("stopped"))}: ${esc(x)}</p>`).join("") + `<div class="svc-hero"><div class="svc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"/>${arcs}</svg><div><strong>${n("ok")}<small>/${all}</small></strong><span>${esc(T("live"))}</span></div></div><div class="svc-hero-main"><h2 class="hqp-say1">${esc(say)}</h2><div class="svc-pills"><span class="svc-pill flat">${esc(T(pcOff() ? "pc_off" : "pc_on"))}</span></div>${ctx.viewer() ? "" : `<button type="button" class="svc-go" data-hqc-step="all"${running() ? " disabled" : ""}>▶ ${esc(T("all"))}</button>`}</div></div>
      <ol class="hqp-steps">${st.map((s, i) => `<li><button type="button" class="${s.s}" data-hqc-step="${s.id}"><span class="no">${i + 1}</span>${logo(s.logo, 28)}<span class="tx"><strong>${esc(T(s.id))}</strong><small>${esc(T(s.c))}</small></span><em>${s.r ? esc(ago((s.j && s.j.completed_at) || s.r.created_at)) : ""}</em>${lamp(s.s)}</button></li>`).join("")}</ol>` + sync +
      (log.length ? `<article class="svc-card hqp-gap"><h3>${esc(T("history"))}</h3><ul class="hqp-log">${log.map(r => `<li>${lamp(active(r) ? "busy" : r.conclusion === "success" ? "ok" : r.conclusion === "cancelled" ? "unknown" : "fail")}<strong>${esc(target(r) === "all" ? `${T("all")} (${r.side})` : T(target(r)))}</strong><span>${esc(when(r.created_at))}</span></li>`).join("")}</ul></article>` : "");
  }
  const when = (x) => new Date(x).toLocaleString(loc(), {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"});

  function dialog() {
    let d = document.getElementById("hq-cloud");
    if (!d) { d = document.createElement("dialog"); d.id = "hq-cloud"; document.body.appendChild(d); d.addEventListener("close", () => { sheetId = null; note = null; }); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
    return d;
  }
  function sheet() {
    if (!sheetId) return; const d = dialog(), all = sheetId === "all", s = all ? null : STEPS.find(x => x.id === sheetId), st = all ? {s: running() ? "busy" : "unknown"} : state(s);
    const pin = d.querySelector("[data-hqc-pin]"), keep = pin ? pin.value : "", had = pin && document.activeElement === pin, tick = d.querySelector("[data-hqc-db]"), db = tick && tick.checked;
    const why = !all && st.why && st.why.length ? `<div><dt>${esc(T("why"))}</dt><dd>${esc(st.why.map(x => x.text).join(" "))}</dd></div>` : "";
    const facts = !all && st.r ? `<dl class="hqp-facts"><div><dt>${esc(T("when"))}</dt><dd>${esc(when((st.j && st.j.started_at) || st.r.created_at))}</dd></div>${st.j && st.j.completed_at ? `<div><dt>${esc(T("took"))}</dt><dd>${Math.max(1, Math.round((Date.parse(st.j.completed_at) - Date.parse(st.j.started_at)) / 60000))} ${esc(T("min"))}</dd></div>` : ""}<div><dt>${esc(T("code"))}</dt><dd>${esc(st.r.head_sha.slice(0, 7))}</dd></div>${why}</dl>` : "";
    const form = ctx.viewer() ? `<p class="hqp-lock">${esc(T("readonly"))}</p>` : running() && !sending ? `<p class="hqp-lock">${esc(T("busy"))}</p>` : `<form class="svc-sms" data-hqc-start="${sheetId}"><div><input type="password" inputmode="numeric" autocomplete="off" maxlength="12" data-hqc-pin placeholder="${esc(T("pin"))}" aria-label="${esc(T("pin"))}"><button type="submit"${sending ? " disabled" : ""}>▶ ${esc(T("go"))}</button></div>${all || sheetId === "database" ? `<label class="hqc-db"><input type="checkbox" data-hqc-db${db ? " checked" : ""}>${esc(T("db_ok"))}</label>` : ""}<small>${esc(T(pcOff() ? "pc_without" : "pc_first"))} ${esc(T("note"))}${all ? " " + esc(T("all_note")) : ""}</small></form>`;
    d.innerHTML = `<div class="svc-sh">${logo(all ? "github" : s.logo, 34)}<div><h2>${esc(T(sheetId))}</h2></div>${all ? "" : `<span class="svc-pill ${st.s}">${lamp(st.s)}${esc(T("s_" + st.s))}</span>`}<button type="button" class="svc-x" data-hqc-close aria-label="${esc(T("close"))}">✕</button></div>
      ${all ? "" : `<p class="hqp-state ${st.s}">${esc(T(st.c))}</p>`}${facts}${form}${note ? `<p class="hqp-note ${note.ok ? "ok" : "bad"}" role="status">${esc(note.text)}</p>` : ""}${st.r ? `<div class="svc-acts"><a class="svc-act account" href="${esc(st.r.html_url)}" target="_blank" rel="noopener noreferrer">${esc(T("log"))} ↗</a></div>` : ""}`;
    const now = d.querySelector("[data-hqc-pin]"); if (now && keep) now.value = keep; if (now && had) now.focus();
    if (!d.open) d.showModal();
  }

  // ---------- starting ----------
  const plan = (id) => id === "all" ? [["backend", "all"], ["frontend", "all"]] : [[STEPS.find(s => s.id === id).side, id]];
  async function seal(jwk, body) {
    const key = await crypto.subtle.importKey("jwk", jwk, {name: "RSA-OAEP", hash: "SHA-256"}, false, ["encrypt"]);
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({name: "RSA-OAEP"}, key, new TextEncoder().encode(JSON.stringify(body))))));
  }
  // Encrypts a start request now and hands back the function that sends it: the computer sends its code in between.
  // GitHub accepts a request for 5 minutes, so an older one is not sent.
  async function prepare(id, pin, db) {
    const c = ctx, g = gen, jwk = SVC.publicKey(), at = Date.now(); if (!jwk) throw new Error(T("nokey"));
    const request = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, "0")).join(""), parts = plan(id);
    // Encrypt everything first, so the PIN is not needed any more once the first request is out.
    const sealed = await Promise.all(parts.map(([side, t]) => seal(jwk, {p: pin, i: request, t: `${side}:${t}`, at, ...(db && side === "backend" ? {db: true} : {}), ...(id === "all" && side === "frontend" ? {w: true} : {})})));
    return async () => {
      if (Date.now() - at > 270000) throw new Error(T("late"));
      for (const [k, [side, t]] of parts.entries()) { if (g !== gen) return; await c.gh(`repos/${REPO[side]}/actions/workflows/${FLOW}/dispatches`, {method: "POST", body: {ref: "main", inputs: {target: t, request, unlock: sealed[k]}}}); }
    };
  }
  async function start(id, pin, db) {
    if (sending) return; const g = gen, c = ctx; if (!SVC.publicKey()) { note = {ok: false, text: T("nokey")}; repaint(); return; }
    sending = true; note = {ok: true, text: T("sending")}; repaint();
    try {
      const fire = await prepare(id, pin, db);
      if (!pcOff()) { note = {ok: true, text: T("pc_sending")}; repaint(); const why = await pc.send(pin); if (g !== gen) return; if (why) throw new Error(why); note = {ok: true, text: T("sending")}; repaint(); }
      await fire(); if (g !== gen) return;
      note = {ok: true, text: T("sent")}; c.toast(`${T(id)}: ${T("sent")}`);
      await new Promise(r => setTimeout(r, 4000)); await load(); // GitHub lists a new run a few seconds later
    } catch (e) { if (g === gen) note = {ok: false, text: `${T("failed")}: ${String(e.message || e).slice(0, 240)}`}; }
    finally { if (g === gen) { sending = false; repaint(); } }
  }
  let repaintPage = () => {};
  const repaint = () => { repaintPage(); sheet(); };

  document.addEventListener("click", e => {
    if (!ctx || !e.target.closest) return; const el = e.target.closest("[data-hqc-step]");
    if (e.target.closest("[data-hqc-close]")) dialog().close(); else if (el) { sheetId = el.dataset.hqcStep; note = null; dialog().innerHTML = ""; sheet(); } // a new request starts with an empty PIN and no database tick
  });
  document.addEventListener("submit", e => {
    if (!ctx || !e.target.matches("[data-hqc-start]")) return; e.preventDefault();
    const box = e.target.querySelector("[data-hqc-pin]"), pin = box.value.trim(), db = e.target.querySelector("[data-hqc-db]");
    if (!/^\d{6,12}$/.test(pin)) { note = {ok: false, text: T("pin_bad")}; sheet(); return; }
    const on = !!(db && db.checked); box.value = ""; start(e.target.dataset.hqcStart, pin, on);
  });

  window.HQ_DEPLOY = {
    view, running,
    ready: () => !!(runs.backend && runs.frontend),
    // The five live steps, for the box that compares computer, GitHub and AWS.
    rows: () => STEPS.map(s => ({id: s.id, logo: s.logo, title: T(s.id), ...state(s)})).map(x => ({id: x.id, logo: x.logo, title: x.title, s: x.s, text: T(x.c), at: x.r ? (x.j && x.j.completed_at) || x.r.created_at : null})),
    heads: () => heads, // newest commit of each repository
    failed: () => STEPS.some(s => state(s).s === "fail"),
    use(c, paint, computer) { ctx = c; repaintPage = paint; pc = computer || null; },
    load: async () => { await load(); if (sheetId) sheet(); },
    count: () => missing || !runs.backend || !runs.frontend ? "…" : `${STEPS.filter(s => state(s).s === "ok").length}/${STEPS.length}`,
    reset() { gen++; const d = document.getElementById("hq-cloud"); if (d) d.remove(); runs.backend = runs.frontend = null; delete heads.backend; delete heads.frontend; pc = null; for (const m of [jobs, notes, fresh]) m.clear(); ctx = null; sheetId = null; note = null; sending = false; missing = false; error = ""; },
    _test: {S, STEPS, state, plan, seal, ships, load, start, set: (c) => { ctx = c; }},
  };
})();
