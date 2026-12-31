/* HiJemba HQ web panel.
 *
 * A static page: it has no server and holds no data or keys. Each person signs in with
 * their own GitHub token (kept only in this browser's localStorage) and the page reads and
 * writes GitHub directly, exactly like the desktop HQ panel (src/hijemba_hq/github_reports.py,
 * decisions.py, workforce.py). Approvals, decisions and work orders are recorded under the
 * signed-in person's own GitHub account and name.
 */
(() => {
  "use strict";
  const API = "https://api.github.com";
  const OWNER = "HiJemba";
  const REPORT_REPO = "HiJemba/hijemba-hq";
  const PR_REPOS = ["HiJemba/hijemba-backend", "HiJemba/hijemba-frontend", "HiJemba/hijemba-hq"];
  const REPORT_LABEL = "agent-report";
  const TASK_PREFIX = "agent:";
  const DECISION_LABEL = "karar";
  const DATA_BRANCH = "hq-data";
  const DATA_BASE = "hq/001-foundation";
  const ATTACHMENT_BRANCH = "hq-attachments";
  const RECIPIENTS_PATH = "meeting-recipients.json";
  const STATE_PATH = "agent-state.json";
  const USAGE_PATH = "actions-usage.json";
  const USAGE_PUBLISH_MS = 30 * 60 * 1000;
  const RUNNING_LABEL = "calisiyor";
  const RUNNING_MAX_MS = 90 * 60 * 1000;
  const REFRESH_MS = 5 * 60000;  // 5 min: keeps the shared hourly GitHub limit well clear
  const TOKEN_KEY = "hq-web-token";
  const LANG_KEY = "hq-web-lang";
  const NAME_KEY = "hq-web-name";
  const ROLE_KEY = "hq-web-role";  // "viewer" = read-only reviewer who sends suggestions to Cem
  const SUGGEST_LABEL = "hq-oneri";
  const VIEWER_TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?name=HiJemba%20HQ%20inceleme&description=Read-only%20HQ%20web%20panel&expires_in=90&contents=read&issues=write&pull_requests=read&checks=read&actions=read";  // who is using this device (e.g. Melike on Cem's account); shown in records
  const TOKEN_URL = "https://github.com/settings/tokens/new?scopes=repo,workflow,read:org,manage_billing:enterprise&description=HiJemba%20HQ%20web%20panel";
  const TOKEN_RE = /^(ghp_|github_pat_|gho_|ghu_)[A-Za-z0-9_]{20,255}$/;
  const OUTCOMES = {approve: ["karar:onaylandi", "Onaylandı"], reject: ["karar:reddedildi", "Reddedildi"], answer: ["karar:yanitlandi", "Yanıtlandı"]};
  const OUTCOME_BY_LABEL = Object.fromEntries(Object.entries(OUTCOMES).map(([k, v]) => [v[0], k]));
  const RECORD_MARK = "<!-- hq-decision -->";
  const MAX_FILES_SHOWN = 4, MAX_PATCH_LINES = 40, EXCERPT = 600, LOG_VISIBLE = 5;
  const MAX_ORDER = 60000, MAX_NOTE = 10000;  // characters; GitHub itself takes 65,536 per record. Never cut a text silently (Cem, 2026-12-25).

  const {TEXT, ROSTER, TEAM} = window.HQ_I18N;
  const AGENT_IDS = ROSTER.map(r => r[0]);
  let lang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "tr";
  let t = TEXT[lang];
  let token = localStorage.getItem(TOKEN_KEY) || "";
  let me = null;           // {login, name}
  let data = null;         // last collected snapshot
  let updatedAt = null;

  // ---------- helpers ----------
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const link = (url, label) => (url && String(url).startsWith("https://github.com/"))
    ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : esc(label);
  const viewer = () => localStorage.getItem(ROLE_KEY) === "viewer";
  const actor = () => (localStorage.getItem(NAME_KEY) || "").trim() || ((me && me.name) ? me.name.trim().split(/\s+/)[0] : (me && me.login)) || "?";
  const b64encode = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
  const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(String(b64 || "").replace(/\s/g, "")), c => c.charCodeAt(0)));
  const labelsOf = (issue) => (issue.labels || []).map(l => (typeof l === "string" ? l : l.name) || "");
  const remaining = (n) => `<span class="remain${n ? " on" : ""}" aria-label="${n} ${esc(t.remaining)}">${n} ${esc(t.remaining)}</span>`;
  const paras = (text) => String(text || "").split(/\n\s*\n/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join("");

  class GitHubError extends Error {
    constructor(status, message, reset) {
      super(`GitHub ${status}: ${message}`.slice(0, 300)); this.status = status;
      this.rateLimited = (status === 403 || status === 429) && (reset !== null || /rate limit/i.test(String(message)));
      this.resetAt = reset;  // Date when the hourly GitHub limit opens again, if known
    }
  }

  // GitHub allows 5,000 API calls an hour per account (Cem and Melike share one). Answers that did not
  // change come back as "304 Not Modified" when we send the ETag we saw last time, and those are free.
  const etags = new Map();
  let rateResetAt = null;
  async function gh(path, {method = "GET", body, raw = false} = {}) {
    const url = path.startsWith("https://") ? path : `${API}/${path}`;
    const cached = method === "GET" && !raw ? etags.get(url) : null, mine = session;
    if (rateResetAt && Date.now() < rateResetAt.getTime()) {
      if (cached) return cached.data;
      throw new GitHubError(403, "API rate limit exceeded", rateResetAt);
    }
    const res = await fetch(url, {
      method, cache: "no-store",
      headers: {"Accept": raw ? "application/vnd.github.raw" : "application/vnd.github+json",
                "Authorization": `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28",
                ...(cached ? {"If-None-Match": cached.etag} : {}),
                ...(body !== undefined ? {"Content-Type": "application/json"} : {})},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.status === 304 && cached) return cached.data;
    const text = await res.text();
    let out = null; try { out = text ? JSON.parse(text) : {}; } catch (_) { out = text; }
    if (!res.ok) {
      const remaining = res.headers.get("x-ratelimit-remaining"), reset = Number(res.headers.get("x-ratelimit-reset"));
      const retry = Number(res.headers.get("retry-after"));
      const limited = (res.status === 403 || res.status === 429) && (remaining === "0" || retry > 0 || /rate limit/i.test((out && out.message) || ""));
      let resetAt = null;
      if (limited) {
        resetAt = reset ? new Date(reset * 1000) : new Date(Date.now() + (retry > 0 ? retry * 1000 : 15 * 60000));
        if (mine === session) rateResetAt = resetAt;
        if (cached) return cached.data;  // keep showing the last known answer
      }
      throw new GitHubError(res.status, (out && out.message) || res.statusText, resetAt);
    }
    const etag = res.headers.get("etag");
    if (etag && method === "GET" && !raw && mine === session) etags.set(url, {etag, data: out});
    return out;
  }

  function rateLimitText(e) {
    const tr = lang === "tr", at = e && e.resetAt ? e.resetAt.toLocaleTimeString(tr ? "tr-TR" : "en-CA", {hour: "2-digit", minute: "2-digit"}) : "";
    return tr ? `GitHub'ın saatlik sorgu limiti doldu${at ? `, ${at}'de açılır` : ""}. Girişin duruyor; panel o saatte kendini yeniler.`
              : `GitHub's hourly request limit is used up${at ? `; it opens again at ${at}` : ""}. You stay signed in; the panel refreshes itself then.`;
  }

  function showRateLimit(e) {
    $("main").innerHTML = `<section class="panel"><p class="notice">${esc(rateLimitText(e))}</p><button type="button" data-reload>${esc(t.reload)}</button></section>`;
    const wait = e && e.resetAt ? Math.max(5000, e.resetAt.getTime() - Date.now() + 5000) : 15 * 60000;
    clearTimeout(showRateLimit.timer);
    showRateLimit.timer = setTimeout(() => { rateResetAt = null; start(); }, wait);
  }

  async function pool(items, size, fn) {
    const out = new Array(items.length); let i = 0;
    await Promise.all(Array.from({length: Math.min(size, items.length)}, async () => {
      while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
    }));
    return out;
  }

  // ---------- parsing (ports of github_reports.py / decisions.py) ----------
  function section(body, ...names) {
    for (const name of names) {
      const n = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = new RegExp(`^#+\\s*${n}[^\\n]*\\n([\\s\\S]*?)(?=^#+\\s|^---\\s*$|${RECORD_MARK.replace(/[!-]/g, "\\$&")}|(?![\\s\\S]))`, "im").exec(body || "");
      if (m && m[1].trim()) return m[1].trim();
    }
    return "";
  }

  // Small, safe Markdown renderer for agent reports: everything is HTML-escaped first, then only a fixed
  // set of formats is turned into tags (headings, lists, tables, quotes, code, bold, links to https://).
  // Code spans and link tags are parked as placeholders until the end, so no later rule can rewrite the
  // inside of a tag (a bare-link rule matching inside an href would break out of the attribute).
  function mdInline(text) {
    const parked = [];
    const park = (html) => `\u0000${parked.push(html) - 1}\u0000`;
    const anchor = (url, label) => park(`<a href="${url}" target="_blank" rel="noopener noreferrer">`) + label + park("</a>");
    const s = esc(String(text ?? "").replace(/\u0000/g, ""))
         .replace(/`([^`]+)`/g, (_, c) => park(`<code>${c}</code>`))
         .replace(/\[([^\]]+)\]\((https:\/\/[^)\s\u0000]+)\)|(^|[\s(])(https:\/\/[^\s<)\u0000]+)/g,
           (_, label, url, pre, bare) => url ? anchor(url, label) : pre + anchor(bare, park(bare)))
         .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/__([^_]+)__/g, "<strong>$1</strong>")
         .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>").replace(/(^|[\s(])_([^_\s][^_]*)_(?=[\s.,;:)!?]|$)/g, "$1<em>$2</em>")
         .replace(/^\[ \] /, "☐ ").replace(/^\[x\] /i, "☑ ");
    return s.replace(/\u0000(\d+)\u0000/g, (_, k) => parked[Number(k)]);
  }

  function md(body) {
    const src = String(body || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?(details|summary|br|p|div|sub|sup)[^>]*>/gi, "\n")
      .replace(/\r/g, "").replace(/\n-{3,}\n+_Generated by \[Claude Code\][^\n]*\s*$/, "");
    const lines = src.split("\n"), out = [];
    let i = 0;
    const isTable = (l) => /^\s*\|.*\|\s*$/.test(l);
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        const buf = [];
        for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) buf.push(lines[i]);
        i++; out.push(`<pre class="mdcode">${esc(buf.join("\n"))}</pre>`); continue;
      }
      let m;
      if ((m = /^\s*(#{1,6})\s+(.*)$/.exec(line))) { const n = Math.min(6, m[1].length + 2); out.push(`<h${n}>${mdInline(m[2].replace(/\s#+\s*$/, ""))}</h${n}>`); i++; continue; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
      if (isTable(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
        const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
        const head = cells(line); i += 2;
        const rows = [];
        while (i < lines.length && isTable(lines[i])) rows.push(cells(lines[i++]));
        out.push(`<div class="table-wrap"><table><tr>${head.map(c => `<th>${mdInline(c)}</th>`).join("")}</tr>` +
          rows.map(r => `<tr>${r.map((c, k) => `<td data-label="${esc(String(head[k] || "").replace(/[*_`]/g, ""))}">${mdInline(c)}</td>`).join("")}</tr>`).join("") + "</table></div>");
        continue;
      }
      if (/^\s*>/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
        out.push(`<blockquote>${md(buf.join("\n"))}</blockquote>`); continue;
      }
      if ((m = /^(\s*)([-*+]|\d+[.)])\s+/.exec(line))) {
        const ordered = /\d/.test(m[2]), tag = ordered ? "ol" : "ul", items = [];
        while (i < lines.length && (m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i])) && /\d/.test(m[2]) === ordered) {
          let text = m[3]; i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) text += " " + lines[i++].trim();
          items.push(`<li${m[1].length >= 2 ? ' class="sub"' : ""}>${mdInline(text)}</li>`);
        }
        out.push(`<${tag}>${items.join("")}</${tag}>`); continue;
      }
      if (!line.trim()) { i++; continue; }
      const buf = [line.trim()];
      for (i++; i < lines.length && lines[i].trim() && !/^\s*(#{1,6}\s|```|>|[-*+]\s|\d+[.)]\s|\|)/.test(lines[i]); i++) buf.push(lines[i].trim());
      out.push(`<p>${buf.map(mdInline).join("<br>")}</p>`);
    }
    return out.join("");
  }

  function excerpt(body, limit = EXCERPT) {
    let text = body || "";
    const cut = /^#*\s*\**\s*Technical details/im.exec(text);
    if (cut) text = text.slice(0, cut.index);
    text = text.replace(/^---\s*$[\s\S]*/m, "").replace(/[#*_`>]+/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\s+/g, " ").trim();
    return text.length <= limit ? text : text.slice(0, limit - 1).trimEnd() + "…";
  }

  // What an open work order is about, for its card. A decision shows its question, proposal and Cem's answer; a work order
  // its "Neden" and "Yapılacak" parts (as headings or bold labels), or simply its opening text and the rest.
  function workSummary(issue) {
    const title = String(issue.title || "").replace(/^\[[^\]]*\]\s*/, "");
    const text = String(issue.body || "").replace(/\r/g, "").replace(/!\[/g, "[")
      .replace(/\n-{3,}\s*\n_(?:Generated by \[Claude Code\]|[^\n]*HQ web panel)[^\n]*/g, "")
      .replace(/^_[^\n]*(?:tarafından|dağıtıldı)[^\n]*_\s*$/gm, "").trim();
    if (labelsOf(issue).includes(DECISION_LABEL)) {
      const x = parseDecision(issue);
      return {title, text, fields: [["question", section(text, "Soru") || x.question], ["proposal", section(text, "Öneri")],
        ["your_decision", x.outcome ? `**${t["out_" + x.outcome]}**${x.note ? "\n\n" + x.note : ""}` : ""]].filter(f => f[1])};
    }
    const part = (...names) => section(text, ...names) || names.map(n => {
      const m = new RegExp(`^\\*\\*${n}(?![a-zçğıöşü])[^*\\n]*\\*\\*:?\\s*([\\s\\S]*?)(?=\\n\\*\\*[^*\\n]+:\\*\\*|\\n#+\\s|\\n-{3,}|(?![\\s\\S]))`, "im").exec(text);
      return m ? m[1].trim() : "";
    }).find(Boolean) || "";
    const plain = text.split(/^#+\s*Ekran görüntüleri/im)[0].trim();
    // The panel makes the first line of a hand-written order its title; do not repeat it.
    const lines = plain.split("\n"), rest = lines[0].trim() === title.trim() && lines.length > 1 ? lines.slice(1).join("\n").trim() : plain;
    const cut = rest.search(/\n\s*\n/), lead = cut < 0 ? rest : rest.slice(0, cut), after = cut < 0 ? "" : rest.slice(cut).trim();
    const todo = part("Yapılacak", "İstenen", "Ne istiyoruz"), why = part("Neden", "Sorun");
    return {title, text, fields: [["about", why || lead], ["todo", todo || (why ? "" : after)]].filter(f => f[1])};
  }

  function prSummary(body) {
    const tr = section(body, "Özet (TR)", "Özet");
    const f = {};
    if (tr) {
      for (const [key, label] of [["problem", "Sorun"], ["solution", "Çözüm"], ["risk", "Risk"], ["tests", "Test"]]) {
        const m = new RegExp(`^\\W*${label}\\S*?\\W*[:：]\\s*(.+)$`, "im").exec(tr);
        if (m) f[key] = m[1].trim().slice(0, EXCERPT);
      }
      if (!Object.keys(f).length) f.solution = excerpt(tr);
      return f;
    }
    const what = section(body, "What", "Ne değişti"), why = section(body, "Why", "Neden"), tests = section(body, "Tests", "Verification", "Doğrulama");
    if (why) f.problem = excerpt(why);
    if (what) f.solution = excerpt(what);
    if (tests) f.tests = excerpt(tests, 300);
    return f;
  }

  const agentOfBody = (body) => { const m = /^\s*Agent:\s*([A-Za-z]+)/m.exec(body || ""); return m ? m[1].toUpperCase() : null; };
  const agentOfTitle = (title) => { const m = /^\s*\[([A-Z]+)\]/.exec(title || ""); return m ? m[1] : (title || "?").slice(0, 20); };
  const isRunning = (issue) => labelsOf(issue).includes(RUNNING_LABEL) && (Date.now() - Date.parse(issue.updated_at || 0) <= RUNNING_MAX_MS);

  function parseDecision(issue) {
    const body = issue.body || "";
    const outcome = labelsOf(issue).map(l => OUTCOME_BY_LABEL[l]).find(Boolean) || null;
    const rec = /<!-- hq-decision -->\s*\*\*Karar:\*\*\s*([^·\n]+)·\s*([^·\n]+?)\s*·\s*([^\n]+)(?:\s*\n\*\*Not:\*\*\s*([\s\S]*))?/.exec(body);
    const proposer = /^\s*Öneren:\s*([A-Za-z]+)/im.exec(body);
    let question = section(body, "Soru");
    if (!question) question = body.split(RECORD_MARK)[0].trim();
    return {number: issue.number, title: issue.title || "", url: issue.html_url,
            proposer: proposer ? proposer[1].toUpperCase() : "", question: question.slice(0, 1500),
            proposal: section(body, "Öneri").slice(0, 1500), created_at: issue.created_at, state: issue.state,
            outcome, decided_at: rec ? rec[2].trim() : null, decided_by: rec ? rec[3].trim() : "",
            note: rec ? (rec[4] || "").trim().slice(0, 600) : ""};
  }

  // GitHub keeps every run of a check on a commit. Only the newest run per check name counts, and a cancelled
  // one is unfinished, not failed (Cem, 2026-12-22). Job names are unique within each of our repositories.
  function checksSummary(runs) {
    const newest = new Map(), order = (r) => r.started_at || "9999";  // a queued run has no start time yet
    for (const r of runs || []) { const old = newest.get(r.name); if (!old || order(r) >= order(old)) newest.set(r.name, r); }
    const all = [...newest.values()], names = (list) => list.map(r => r.name || "?");
    const unfinished = all.filter(r => r.status !== "completed"), done = all.filter(r => r.status === "completed");
    const cancelled = done.filter(r => r.conclusion === "cancelled");
    const failing = done.filter(r => !["success", "neutral", "skipped", "cancelled"].includes(r.conclusion));
    return {state: !all.length ? "none" : failing.length ? "failing" : unfinished.length ? "pending" : cancelled.length ? "cancelled" : "passing",
            failing: names(failing), pending: names(unfinished)};
  }

  // All open PRs of the three repos with checks, mergeability and file list in ONE GraphQL call (its own
  // hourly budget), instead of ~3 REST calls per PR on every refresh.
  async function openPullsGraphQL() {
    const part = (repo, k) => { const [owner, name] = repo.split("/");
      return `r${k}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { pullRequests(states: OPEN, first: 100, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes {
        number title body url isDraft updatedAt headRefOid mergeable additions deletions changedFiles
        files(first: ${MAX_FILES_SHOWN}) { nodes { path additions deletions } }
        commits(last: 1) { nodes { commit { statusCheckRollup { state contexts(first: 100) { nodes { __typename ... on CheckRun { name status conclusion startedAt } ... on StatusContext { context state } } } } } } } } } }`; };
    try {
      const res = await gh("graphql", {method: "POST", body: {query: `query { ${PR_REPOS.map(part).join(" ")} }`}});
      if (!res.data || res.errors) throw new Error((res.errors || []).map(e => e.message).join("; ") || "no data");
      return PR_REPOS.map((_, k) => (((res.data[`r${k}`] || {}).pullRequests || {}).nodes) || []);
    } catch (e) {
      if (e.rateLimited) throw e;
      return openPullsRest();  // GraphQL unavailable: same shape from REST, slower and costlier
    }
  }

  async function openPullsRest() {
    return Promise.all(PR_REPOS.map(async repo => {
      const list = await gh(`repos/${repo}/pulls?state=open&per_page=100`);
      return pool(list, 4, async pr => {
        const node = {number: pr.number, title: pr.title, body: pr.body, url: pr.html_url, isDraft: !!pr.draft, updatedAt: pr.updated_at, headRefOid: pr.head.sha};
        if (!agentOfBody(pr.body)) return node;
        const [full, runs, files] = await Promise.all([
          gh(`repos/${repo}/pulls/${pr.number}`).catch(() => ({})),
          gh(`repos/${repo}/commits/${pr.head.sha}/check-runs?per_page=100`).then(x => x.check_runs || []).catch(() => null),
          gh(`repos/${repo}/pulls/${pr.number}/files?per_page=${MAX_FILES_SHOWN}`).catch(() => [])]);
        const c = runs === null ? {state: "unknown", failing: []} : checksSummary(runs);
        return Object.assign(node, {mergeable: full.mergeable === false || full.mergeable_state === "dirty" ? "CONFLICTING" : full.mergeable == null ? "UNKNOWN" : "MERGEABLE",
          additions: full.additions, deletions: full.deletions, changedFiles: full.changed_files,
          files: {nodes: files.map(f => ({path: f.filename, additions: f.additions, deletions: f.deletions}))}, restChecks: c});
      });
    }));
  }

  function rollupChecks(pr) {
    if (pr.restChecks) return pr.restChecks;
    const c = (((pr.commits || {}).nodes || [])[0] || {}).commit || {}, roll = c.statusCheckRollup;
    if (!roll) return {state: "none", failing: []};
    // Same shape as REST check runs, so both sources are judged by the same rule.
    return checksSummary((((roll.contexts || {}).nodes) || []).map(x => x.__typename === "CheckRun"
      ? {name: x.name, status: String(x.status).toLowerCase(), conclusion: String(x.conclusion || "").toLowerCase(), started_at: x.startedAt}
      : {name: x.context, status: ["PENDING", "EXPECTED"].includes(x.state) ? "queued" : "completed", conclusion: x.state === "SUCCESS" ? "success" : "failure"}));
  }

  // The diff of a PR is fetched only when someone opens it (one call per PR, then kept).
  const patchCache = new Map();
  async function loadPatches(repo, number, sha) {
    const key = `${repo}#${number}@${sha}`;
    if (!patchCache.has(key)) patchCache.set(key, gh(`repos/${repo}/pulls/${number}/files?per_page=${MAX_FILES_SHOWN}`).catch(() => []));
    return patchCache.get(key);
  }

  // Closed PRs only feed the counters, so they are refreshed at most every 30 minutes.
  let closedCache = null;
  async function closedPullsCached() {
    if (closedCache && Date.now() - closedCache.at < 30 * 60000) return closedCache.lists;
    const mine = session, lists = await Promise.all(PR_REPOS.map(closedPulls));
    if (mine === session) closedCache = {at: Date.now(), lists};
    return lists;
  }

  async function closedPulls(repo) {
    const rows = [];
    for (let page = 1; page <= 10; page++) {
      const batch = await gh(`repos/${repo}/pulls?state=closed&per_page=100&page=${page}`);
      rows.push(...batch);
      if (batch.length < 100) break;
    }
    return rows;
  }

  async function readData(path, fallback) {
    try {
      const item = await gh(`repos/${REPORT_REPO}/contents/${path}?ref=${encodeURIComponent(DATA_BRANCH)}`);
      return {sha: item.sha, value: JSON.parse(b64decode(item.content))};
    } catch (e) {
      if (e.status === 404) return {sha: null, value: fallback};
      throw e;
    }
  }

  // GitHub Actions minutes this month. An org admin's token reads GitHub's own billing summary
  // and refreshes the shared hq-data copy; everyone else reads that copy.
  function billingMinutes(summary) {
    const items = summary && summary.usageItems;
    if (!Array.isArray(items)) return null;
    let total = 0;
    for (const it of items) {
      if (String(it.product || "").toLowerCase() !== "actions" || String(it.unitType || "").toLowerCase() !== "minutes") continue;
      const sku = String(it.sku || "").toLowerCase();
      total += (Number(it.grossQuantity) || 0) * (sku.includes("windows") ? 2 : sku.includes("macos") ? 10 : 1);
    }
    return Math.round(total);
  }

  // GitHub's own numbers first: the Actions billing endpoint gives used AND included minutes,
  // the enhanced-billing summary gives used only. No limit is ever typed in here (Cem, 2026-12-31).
  async function githubBilling(now) {
    try {
      const d = await gh(`orgs/${OWNER}/settings/billing/actions`);
      if (typeof d.total_minutes_used === "number") return {used: Math.round(d.total_minutes_used), included: Number(d.included_minutes) > 0 ? Number(d.included_minutes) : null};
    } catch (_) { /* retired or no permission: try the next source */ }
    try {
      const used = billingMinutes(await gh(`organizations/${OWNER}/settings/billing/usage/summary?year=${now.getUTCFullYear()}&month=${now.getUTCMonth() + 1}&product=actions`));
      if (used !== null) return {used, included: null};
    } catch (_) { /* no permission */ }
    return null;
  }

  // This month's billable Actions minutes from job run times, rounded up per job, Windows x2 and macOS x10
  // (same rule as actions_usage.py). Finished runs never change, so they are cached in this browser.
  let estimating = false;
  async function estimateUsage(now) {
    const month = now.toISOString().slice(0, 7), today = now.toISOString().slice(0, 10);
    const KEY = `hq-usage-runs-${month}`;
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (_) { cache = {}; }
    for (const k of Object.keys(localStorage)) if (k.startsWith("hq-usage-runs-") && k !== KEY) localStorage.removeItem(k);
    const jobMinutes = (job) => {
      const a = Date.parse(job.started_at), b = Date.parse(job.completed_at);
      if (!(a && b && b > a)) return 0;
      const labels = (job.labels || []).join(" ").toLowerCase();
      return Math.ceil((b - a) / 60000) * (labels.includes("windows") ? 2 : labels.includes("macos") ? 10 : 1);
    };
    const by_repo = {}; let used = 0, usedToday = 0;
    for (const repo of PR_REPOS) {
      const runs = [];
      for (let page = 1; page <= 30; page++) {
        const r = await gh(`repos/${repo}/actions/runs?created=%3E%3D${month}-01&per_page=100&page=${page}`);
        runs.push(...(r.workflow_runs || []));
        if ((r.workflow_runs || []).length < 100) break;
      }
      const rows = await pool(runs, 6, async run => {
        const key = `${repo}:${run.id}:${run.run_attempt || 1}`;
        if (cache[key]) return cache[key];
        let minutes = 0;
        for (let page = 1; page <= 5; page++) {
          const j = await gh(`repos/${repo}/actions/runs/${run.id}/jobs?filter=all&per_page=100&page=${page}`);
          minutes += (j.jobs || []).reduce((n, job) => n + jobMinutes(job), 0);
          if ((j.jobs || []).length < 100) break;
        }
        const row = [String(run.run_started_at || run.created_at || "").slice(0, 10), minutes];
        if (run.status === "completed") cache[key] = row;
        return row;
      });
      const total = rows.reduce((n, r) => n + r[1], 0);
      usedToday += rows.filter(r => r[0] === today).reduce((n, r) => n + r[1], 0);
      by_repo[repo.split("/")[1]] = total; used += total;
    }
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (_) { /* full: next time recounts */ }
    return {used, today: usedToday, by_repo};
  }

  async function fetchUsage() {
    const now = new Date();
    const resets = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
    const shared = await readData(USAGE_PATH, null).catch(() => ({sha: null, value: null}));
    const old = shared.value || {};
    const known = old.included_source === "github" && Number(old.included_minutes) > 0;  // a limit GitHub itself reported with the last reading
    const base = {included_minutes: known ? Number(old.included_minutes) : null, included_source: known ? "github" : null, resets_on: old.resets_on || resets};
    const usage = typeof old.used_minutes === "number" ? {...old, ...base} : null;
    const fresh_enough = old.source === "billing" && old.updated_at && now - new Date(old.updated_at) < USAGE_PUBLISH_MS;
    if (fresh_enough && usage) return usage;
    const live = viewer() ? null : await githubBilling(now);
    if (!live) {
      // No billing access with this token (classic tokens can't read org billing): the admin's browser
      // adds up this month's Actions job times instead and shares the result in hq-data for everyone.
      const age = old.updated_at ? now - new Date(old.updated_at) : Infinity;
      if (!viewer() && (age >= USAGE_PUBLISH_MS || !usage) && !estimating) {
        estimating = true;
        estimateUsage(now).then(est => {
          const fresh = {...base, used_minutes: est.used, today_minutes: est.today, by_repo: est.by_repo, source: "estimate",
                         updated_at: new Date().toISOString().slice(0, 19) + "Z", resets_on: resets};
          if (data) { data.usage = fresh; paintUsage(data); }
          return readData(USAGE_PATH, null).then(cur => writeData(USAGE_PATH, fresh, cur.sha, `HQ web panel: Actions usage ${fresh.used_minutes} min (estimate)`));
        }).catch(() => {}).finally(() => { estimating = false; });
      }
      return usage || {missing: true, ...base};
    }
    const fresh = {used_minutes: live.used, updated_at: now.toISOString().slice(0, 19) + "Z", source: "billing", resets_on: resets,
                   included_minutes: live.included, included_source: live.included ? "github" : null};
    const age = old.updated_at ? now - new Date(old.updated_at) : Infinity;
    if (old.source !== "billing" || ((old.used_minutes !== fresh.used_minutes || old.included_minutes !== fresh.included_minutes) && age >= USAGE_PUBLISH_MS)) {
      writeData(USAGE_PATH, fresh, shared.sha, `HQ web panel: Actions usage ${fresh.used_minutes} min`).catch(() => {});
    }
    return fresh;
  }

  async function fetchDecisions() {
    const seen = new Map();
    for (let page = 1; page <= 10; page++) {
      const rows = await gh(`repos/${REPORT_REPO}/issues?labels=${DECISION_LABEL}&state=open&per_page=100&page=${page}`);
      rows.forEach(r => seen.has(r.number) || seen.set(r.number, r));
      if (rows.length < 100) break;
    }
    (await gh(`repos/${REPORT_REPO}/issues?labels=${DECISION_LABEL}&state=closed&sort=updated&per_page=50`))
      .forEach(r => seen.has(r.number) || seen.set(r.number, r));
    return [...seen.values()].filter(x => !x.pull_request).map(parseDecision).sort((a, b) => b.number - a.number);
  }

  function normState(v) {
    if (!v || typeof v !== "object" || typeof (v.emergency_stop ?? false) !== "boolean" || !Array.isArray(v.stopped ?? []) || !Array.isArray(v.log ?? []))
      throw new Error("state_unreadable");
    return {emergency_stop: !!v.emergency_stop, stopped: (v.stopped || []).filter(a => AGENT_IDS.includes(a)),
            log: (v.log || []).filter(e => e && typeof e === "object").slice(0, 50)};
  }

  // Suggestions from a read-only reviewer (Melike) live as comments on one hijemba-hq issue
  // labelled hq-oneri, each with a machine-readable marker. Latest per PR/decision wins.
  const SUGGEST_RE = /<!-- hq-suggestion (\{[^\n]*?\}) -->/;
  async function fetchSuggestions() {
    const issues = await gh(`repos/${REPORT_REPO}/issues?labels=${SUGGEST_LABEL}&state=open&per_page=5`);
    const issue = issues.find(x => !x.pull_request);
    if (!issue) return {issue: null, items: {}};
    const items = {};
    const last = Math.max(1, Math.ceil((issue.comments || 0) / 100));
    for (let page = Math.max(1, last - 1); page <= last; page++) {
      for (const c of await gh(`repos/${REPORT_REPO}/issues/${issue.number}/comments?per_page=100&page=${page}`)) {
        const m = SUGGEST_RE.exec(c.body || ""); if (!m) continue;
        let v; try { v = JSON.parse(m[1]); } catch (_) { continue; }
        if (!v || typeof v.key !== "string") continue;
        items[v.key] = {vote: ["approve", "reject", "note"].includes(v.vote) ? v.vote : "note", by: String(v.by || "").slice(0, 40),
                        note: String(v.note || "").slice(0, 1000), at: c.created_at, url: c.html_url};
      }
    }
    return {issue: issue.number, items};
  }

  async function suggest(key, label, vote, note) {
    const s = (data && data.suggestions) || {};
    if (!s.issue) throw new Error(lang === "tr" ? "Öneri kaydı bulunamadı (hq-oneri etiketli açık kayıt yok)." : "Suggestion issue not found.");
    const who = actor();
    const words = {approve: "Onaylansın", reject: "Reddedilsin", note: "Not"};
    const marker = JSON.stringify({key, vote, by: who, note: note.slice(0, 1000)}).replace(/-->/g, "--\\u003e");
    const body = `<!-- hq-suggestion ${marker} -->\n**${who} → Cem:** ${words[vote]} · ${label}` +
      (note ? "\n\n" + note.split("\n").map(l => "> " + l).join("\n") : "") + "\n\n_HQ web paneli (inceleme)_";
    await gh(`repos/${REPORT_REPO}/issues/${s.issue}/comments`, {method: "POST", body: {body}});
  }

  function suggestionHtml(key) {
    const x = data && data.suggestions && data.suggestions.items[key];
    if (!x) return "";
    const word = {approve: lang === "tr" ? "Onaylansın" : "Approve", reject: lang === "tr" ? "Reddedilsin" : "Reject", note: lang === "tr" ? "Not" : "Note"}[x.vote];
    return `<p class="suggest ${x.vote}">💬 <strong>${esc(x.by || "?")}</strong>: ${esc(word)}${x.note ? " · " + esc(x.note) : ""} ` +
      `<small class="muted">${esc(String(x.at || "").slice(0, 16).replace("T", " "))} UTC · ${link(x.url, lang === "tr" ? "kayıt" : "record")}</small></p>`;
  }

  function suggestForm(key, label) {
    const tr = lang === "tr";
    return `<form class="suggestform" data-suggest="${esc(key)}" data-label="${esc(label)}"><textarea name="note" rows="2" data-max="1000" placeholder="${tr ? "Cem'e notun (isteğe bağlı)" : "Your note to Cem (optional)"}"></textarea>` +
      `<div class="actions"><button class="primary" type="button" data-vote="approve">${tr ? "Onaylansın derim" : "I'd approve"}</button>` +
      `<button class="danger" type="button" data-vote="reject">${tr ? "Reddedilsin derim" : "I'd reject"}</button>` +
      `<button class="ghost" type="button" data-vote="note">${tr ? "Sadece not gönder" : "Send note only"}</button></div></form>`;
  }

  // Work the person just finished here. It leaves the screen at once, and stays gone even if GitHub's
  // lists still return the old state for a moment.
  const HANDLED_MS = 5 * 60000;
  const handled = new Map();  // "pr:<repo>#<n>" or "karar:<n>" -> {at, patch}
  function applyHandled(d) {
    for (const [key, h] of handled) if (Date.now() - h.at > HANDLED_MS) handled.delete(key);
    d.pulls = d.pulls.filter(p => !handled.has(`pr:${p.full_repo}#${p.number}`));
    d.decisions = d.decisions.map(x => { const h = handled.get(`karar:${x.number}`); return h && !x.outcome ? {...x, ...h.patch} : x; });
    return d;
  }

  async function collect() {
    const issues = (await gh(`repos/${REPORT_REPO}/issues?labels=${REPORT_LABEL}&state=open&per_page=50`)).filter(x => !x.pull_request);
    const openIssues = await gh(`repos/${REPORT_REPO}/issues?state=open&per_page=100`);
    const tasks = [];
    for (const issue of openIssues) {
      if (issue.pull_request) continue;
      for (const name of labelsOf(issue)) {
        const agent = name.startsWith(TASK_PREFIX) ? name.slice(TASK_PREFIX.length).toUpperCase() : "";
        if (AGENT_IDS.includes(agent)) tasks.push({agent, number: issue.number, title: issue.title, url: issue.html_url, issue});
      }
    }
    const [comments, openLists, closedLists, projects] = await Promise.all([
      pool(issues, 6, i => i.comments > 0 ? gh(`repos/${REPORT_REPO}/issues/${i.number}/comments?per_page=1&page=${i.comments}`).then(r => r[r.length - 1] || null) : null),
      openPullsGraphQL(),
      closedPullsCached(),
      PROJECTS.collect(openIssues),
    ]);
    const reports = issues.map((issue, k) => ({
      agent: agentOfTitle(issue.title), issue_number: issue.number, issue_url: issue.html_url, runs: issue.comments || 0,
      last_report_at: comments[k] ? comments[k].created_at : null, last_report_url: comments[k] ? comments[k].html_url : null,
      summary: comments[k] ? excerpt(comments[k].body) : "", body: comments[k] ? comments[k].body : "", running: isRunning(issue) || (labelsOf(issue).includes(RUNNING_LABEL) && PROJECTS.stillRunning(agentOfTitle(issue.title), projects.orders)),
    })).sort((a, b) => a.issue_number - b.issue_number);
    const pulls = [], agentPrs = [];
    PR_REPOS.forEach((repo, k) => openLists[k].forEach(pr => {
      const item = {repo: repo.split("/")[1], full_repo: repo, number: pr.number, title: pr.title, url: pr.url,
                    draft: !!pr.isDraft, agent: agentOfBody(pr.body), updated_at: pr.updatedAt, head_sha: pr.headRefOid};
      if (item.agent) {
        item.summary = prSummary(pr.body || "");
        Object.assign(item, {files_changed: pr.changedFiles || 0, additions: pr.additions || 0, deletions: pr.deletions || 0,
          checks: rollupChecks(pr), conflict: pr.mergeable === "CONFLICTING",
          files: ((pr.files && pr.files.nodes) || []).slice(0, MAX_FILES_SHOWN).map(f => ({filename: f.path, additions: f.additions || 0, deletions: f.deletions || 0, patch: null}))});
        if (pr.mergeable === "UNKNOWN") agentPrs.push([repo, pr, item]);
      }
      pulls.push(item);
    }));
    // GitHub works out mergeability lazily; ask REST once for the few still "unknown" so a conflict never shows an active Merge.
    await pool(agentPrs, 3, async ([repo, pr, item]) => {
      const full = await gh(`repos/${repo}/pulls/${pr.number}`).catch(() => ({}));
      item.conflict = full.mergeable === false || full.mergeable_state === "dirty";
    });
    pulls.sort((a, b) => (a.agent === null) - (b.agent === null));
    const stats = {};
    const bump = (a, key) => { const s = stats[a] || (stats[a] = {total: 0, merged: 0, open: 0, rejected: 0}); s.total++; s[key]++; };
    pulls.forEach(p => p.agent && bump(p.agent, "open"));
    const recent = [];
    PR_REPOS.forEach((repo, k) => closedLists[k].forEach(pr => {
      const agent = agentOfBody(pr.body); if (!agent) return;
      const merged = !!pr.merged_at; bump(agent, merged ? "merged" : "rejected");
      recent.push({agent, repo: repo.split("/")[1], number: pr.number, title: pr.title, url: pr.html_url, merged, closed_at: pr.merged_at || pr.closed_at});
    }));
    recent.sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at)));
    const [suggestions, decisions, recipients, workforce, usage] = await Promise.all([
      fetchSuggestions().catch(() => ({issue: null, items: {}})),
      fetchDecisions().catch(() => []),
      readData(RECIPIENTS_PATH, {recipients: []}).then(r => (r.value.recipients || []).map(x => typeof x === "string" ? {name: "", email: x} : x).filter(x => x && x.email)).catch(() => null),
      readData(STATE_PATH, null).then(r => r.value ? normState(r.value) : {emergency_stop: false, stopped: [], log: []}).catch(() => null),
      fetchUsage(),
    ]);
    return applyHandled({status: "ok", reports, pulls, tasks, agent_stats: stats, recent, decisions, recipients, workforce, usage, suggestions, projects});
  }

  // ---------- writes (ports of PullRequestActions, DecisionActions, AgentTasks, RecipientStore, WorkforceStore) ----------
  async function mergePr(repo, number, sha) {
    if (!PR_REPOS.includes(repo)) throw new Error("repository_not_allowed");
    const pr = await gh(`repos/${repo}/pulls/${number}`);
    if (pr.state !== "open") throw new Error(lang === "tr" ? "Bu PR artık açık değil. Sayfayı yenile." : "This PR is no longer open. Refresh.");
    if (pr.head.sha !== sha) throw new Error(lang === "tr" ? "PR bu arada değişti. Sayfayı yenileyip tekrar bak." : "The PR changed meanwhile. Refresh and review again.");
    if (pr.draft) {
      await gh("graphql", {method: "POST", body: {query: "mutation($id:ID!){markPullRequestReadyForReview(input:{pullRequestId:$id}){pullRequest{isDraft}}}", variables: {id: pr.node_id}}});
    }
    try {
      const out = await gh(`repos/${repo}/pulls/${number}/merge`, {method: "PUT", body: {merge_method: "squash", sha}});
      if (!out.merged) throw new Error(String(out.message || "merge_failed"));
    } catch (e) {
      if (e.status === 405 && /conflict/i.test(e.message)) {
        const b = document.querySelector(`button[data-pr-action=merge][data-repo="${repo}"][data-number="${number}"]`);
        if (b) { b.setAttribute("data-conflict", ""); b.title = t.conflict_hint; }
        throw new Error(t.conflict_hint);
      }
      if (e.status === 403 || e.status === 404) {
        const files = await gh(`repos/${repo}/pulls/${number}/files?per_page=100`).catch(() => []);
        if (files.some(f => String(f.filename).startsWith(".github/workflows/")))
          throw new Error((lang === "tr" ? "Bu PR GitHub otomasyon dosyalarını değiştiriyor; anahtarında \"workflow\" izni gerekli. Çıkış yapıp yeni anahtarla gir. " : "This PR changes GitHub workflow files; your key needs the \"workflow\" permission. Sign out and sign in with a new key. ") + `(${e.message})`);
      }
      throw e;
    }
  }

  async function closePr(repo, number, reason) {
    if (!PR_REPOS.includes(repo)) throw new Error("repository_not_allowed");
    await gh(`repos/${repo}/issues/${number}/comments`, {method: "POST", body: {
      body: `${actor()} bu PR'ı HQ web panelinden reddetti / Rejected from the HQ web panel:\n\n` + reason.split("\n").map(l => "> " + l).join("\n")}});
    await gh(`repos/${repo}/pulls/${number}`, {method: "PATCH", body: {state: "closed"}});
  }

  function stamp() {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    const off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-", a = Math.abs(off);
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())} (UTC${sign}${p(Math.floor(a / 60))}:${p(a % 60)})`;
  }

  async function decide(number, outcome, note) {
    const issue = await gh(`repos/${REPORT_REPO}/issues/${number}`);
    const labels = labelsOf(issue);
    if (!labels.includes(DECISION_LABEL) || issue.pull_request) throw new Error("not_a_decision");
    if (labels.some(l => OUTCOME_BY_LABEL[l])) throw new Error(lang === "tr" ? "Bu soru zaten karara bağlanmış. Sayfayı yenile." : "Already decided. Refresh.");
    const [label, word] = OUTCOMES[outcome];
    const when = stamp(), who = actor();
    let record = `\n\n---\n${RECORD_MARK}\n**Karar:** ${word} · ${when} · ${who}`;
    if (note) record += "\n**Not:** " + note;
    const proposerM = /^\s*Öneren:\s*([A-Za-z]+)/im.exec(issue.body || "");
    const proposer = proposerM ? proposerM[1].toUpperCase() : "";
    const newLabels = new Set([...labels, label]);
    if (outcome !== "reject" && AGENT_IDS.includes(proposer)) newLabels.add(TASK_PREFIX + proposer);
    const patch = {body: (issue.body || "") + record, labels: [...newLabels].sort()};
    if (outcome === "reject") patch.state = "closed";
    await gh(`repos/${REPORT_REPO}/issues/${number}`, {method: "PATCH", body: patch});
    let comment = `**Karar: ${word}** · ${when} · ${who} (HQ web paneli)`;
    if (note) comment += "\n\n" + note.split("\n").map(l => "> " + l).join("\n");
    if (outcome !== "reject" && AGENT_IDS.includes(proposer)) comment += `\n\n${proposer}: bu karara göre ilerle, bitince bu kaydı kapat.`;
    await gh(`repos/${REPORT_REPO}/issues/${number}/comments`, {method: "POST", body: {body: comment}}).catch(() => {});
  }

  // Cem's decision or comment on a result report or a package: one comment on that order. Nothing else changes there.
  // The text he read must still be the newest one, so an approval never covers something he has not seen.
  async function sendFeedback({number, target, version, updated, label, ask, say, note}) {
    if (!["approve", "change", "note"].includes(say) || !["result", "package"].includes(target)) throw new Error("bad_request");
    const mark = `<!-- hq-${target} -->`;
    const recent = await gh(`repos/${REPORT_REPO}/issues/${number}/comments?per_page=100&since=${encodeURIComponent(new Date(Date.parse(updated) - 60000).toISOString())}`);
    const newest = recent.filter(c => String(c.body || "").includes(mark) && !String(c.body).includes("<!-- hq-decision:")).pop();
    if (!newest || newest.id !== version || newest.updated_at !== updated)
      throw new Error(lang === "tr" ? "Bu metin sen okurken güncellendi. Hiçbir şey gönderilmedi; yazdığın duruyor. Yenile'ye basıp yeni metne bak." : "This text was updated while you were reading. Nothing was sent; what you wrote is still here. Press Refresh and read the new text.");
    const word = {approve: "Karar: Onaylandı", change: "Karar: Değişiklik istendi", note: "Yorum"}[say], quote = (s) => s.split("\n").map(l => "> " + l).join("\n");
    const body = `<!-- hq-decision:${say}:${target} -->\n**${word}** · ${stamp()} · ${actor()} (HQ web paneli)\n\n**Konu:** ${label}` +
      (say === "approve" && ask ? `\n\n**Onaylanan:**\n\n${quote(ask)}` : "") + (note ? `\n\n**${say === "note" ? "Metin" : "Yorum"}:**\n\n${note}` : "");
    if (body.length > 65000) throw new Error(lang === "tr" ? "Metin çok uzun. Hiçbir şey gönderilmedi." : "The text is too long. Nothing was sent.");
    await gh(`repos/${REPORT_REPO}/issues/${number}/comments`, {method: "POST", body: {body}});
  }

  async function ensureBranch(branch) {
    try { await gh(`repos/${REPORT_REPO}/git/ref/heads/${branch}`); return; }
    catch (e) { if (e.status !== 404) throw e; }
    const base = await gh(`repos/${REPORT_REPO}/git/ref/heads/${DATA_BASE}`);
    await gh(`repos/${REPORT_REPO}/git/refs`, {method: "POST", body: {ref: `refs/heads/${branch}`, sha: base.object.sha}});
  }

  async function createTask(agents, text, images) {
    agents = [...new Set(agents)].filter(a => AGENT_IDS.includes(a));
    if (!agents.length) throw new Error(t.pick_one);
    text = (text || "").trim();
    if (!text) throw new Error(lang === "tr" ? "Önce bir metin yaz." : "Write some text first.");
    let attachments = "";
    if (images && images.length) {
      await ensureBranch(ATTACHMENT_BRANCH);
      const day = new Date().toISOString().slice(0, 10);
      const lines = ["", "", "### Ekran görüntüleri / Screenshots"], paths = [];
      for (let i = 0; i < images.length; i++) {
        const [, mime, b64] = /^data:image\/(png|jpeg|gif|webp);base64,(.*)$/.exec(images[i]) || [];
        if (!b64) throw new Error(lang === "tr" ? "Ekran görüntüsü okunamadı." : "Could not read a screenshot.");
        const ext = mime === "jpeg" ? "jpg" : mime;
        const rnd = [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, "0")).join("");
        const path = `attachments/${day}/${rnd}.${ext}`;
        await gh(`repos/${REPORT_REPO}/contents/${path}`, {method: "PUT", body: {message: `HQ web panel screenshot ${i + 1}`, branch: ATTACHMENT_BRANCH, content: b64}});
        paths.push(path);
        lines.push(`![ekran-${i + 1}](https://github.com/${REPORT_REPO}/blob/${ATTACHMENT_BRANCH}/${path}?raw=true)`);
      }
      lines.push("", "_Agents: download each screenshot and look at it before working, e.g._ " +
        `\`gh api "repos/${REPORT_REPO}/contents/${paths[0]}?ref=${ATTACHMENT_BRANCH}" -H "Accept: application/vnd.github.raw" > ekran-1.${paths[0].split(".").pop()}\``);
      attachments = lines.join("\n");
    }
    const first = text.split("\n")[0].trim();
    const prefix = agents.length <= 3 ? agents.join("·") : agents.length === AGENT_IDS.length ? "Tüm ekip" : `${agents.length} agent`;
    const title = `[${prefix}] ` + (first.length <= 90 ? first : first.slice(0, 89) + "…");
    const who = actor();
    return gh(`repos/${REPORT_REPO}/issues`, {method: "POST", body: {
      title, labels: agents.map(a => TASK_PREFIX + a),
      body: text + attachments + `\n\n---\n_${who} tarafından HQ web panelinden yazıldı / Written by ${who} from the HQ web panel (@${me.login})_`}});
  }

  async function writeData(path, value, sha, message) {
    const body = {message, branch: DATA_BRANCH, content: b64encode(JSON.stringify(value, null, 2) + "\n")};
    if (sha) body.sha = sha;
    await gh(`repos/${REPORT_REPO}/contents/${path}`, {method: "PUT", body});
  }

  async function saveRecipients(members) {
    const EMAIL = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/;
    const clean = [];
    for (const m of members) {
      const name = m.name.replace(/[\x00-\x1f\x7f<>"]/g, " ").split(/\s+/).filter(Boolean).join(" "), email = m.email.trim();
      if (!name && !email) continue;
      if (name.length > 80 || !EMAIL.test(email)) throw new Error(lang === "tr" ? "Adreslerden biri geçerli bir e-posta değil." : "One of the addresses is not a valid email.");
      if (!clean.some(x => x.email.toLowerCase() === email.toLowerCase())) clean.push({name, email});
    }
    if (clean.length > 30) throw new Error(lang === "tr" ? "En çok 30 adres eklenebilir." : "Up to 30 addresses.");
    await ensureBranch(DATA_BRANCH);
    const cur = await readData(RECIPIENTS_PATH, null);
    await writeData(RECIPIENTS_PATH, {recipients: clean}, cur.sha, `HQ web panel (${me.login}): update board (meeting-notes recipients)`);
  }

  async function workforce(action, agent) {
    await ensureBranch(DATA_BRANCH);
    const cur = await readData(STATE_PATH, null);
    const state = cur.value ? normState(cur.value) : {emergency_stop: false, stopped: [], log: []};
    if (action === "stop" && !state.stopped.includes(agent)) state.stopped.push(agent);
    else if (action === "start") state.stopped = state.stopped.filter(a => a !== agent);
    else if (action === "emergency_stop") state.emergency_stop = true;
    else if (action === "emergency_resume") state.emergency_stop = false;
    const entry = {at: new Date().toISOString().replace(/\.\d+Z$/, "+00:00"), action, by: actor()};
    if (agent && (action === "stop" || action === "start")) entry.agent = agent;
    state.log = [entry, ...state.log].slice(0, 50);
    const label = entry.agent ? `${action} ${agent}` : action;
    await writeData(STATE_PATH, state, cur.sha, `HQ web panel (${me.login}): ${label}`);
  }

  // ---------- rendering (ports of control_center.py panels; same CSS classes) ----------
  const shortTitle = (title) => {
    const m = /^\[([A-Z]+(?:·[A-Z]+){3,})\]\s*/.exec(title || "");
    return m ? `[${m[1].split("·").length} ${lang === "tr" ? "agent" : "agents"}] ` + title.slice(m[0].length) : (title || "");
  };
  const role = (row) => lang === "tr" ? row[1] : row[2];
  const roleOf = (agent) => { const row = ROSTER.find(r => r[0] === agent); return row ? role(row) : ""; };
  const starts = (row) => lang === "tr" ? row[3] : row[4];
  // How an agent works (config/team-working-mode.json): what starts it, what it does, when it stops.
  const modeHtml = (agent, all) => {
    const m = TEAM[lang].agents[agent], rows = [[t.runs_at, m.starts], [t.wm_works, m.works], [t.wm_stops, m.stops], ...(all ? [[t.wm_hands, m.hands_to]] : [])];
    return `<span class="wmode"><b>${esc(TEAM[lang].label)}</b>${rows.map(([k, v]) => `<span><i>${esc(k)}</i>${esc(v)}</span>`).join("")}</span>`;
  };

  function diffHtml(patch) {
    return patch.split("\n").map(l => `<span class="${l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : l.startsWith("@@") ? "hunk" : ""}">${esc(l)}</span>`).join("");
  }

  // Compact minutes chip on the right of the "Agent Ekibi" title (Cem, 2026-12-21); full details in its tooltip.
  function paintUsage(d) {
    const bar = document.getElementById("usagebar");
    if (bar) bar.hidden = true;
    const el = document.getElementById("uchip");
    const u = d && d.usage;
    if (!el || !u) return;
    const tr = lang === "tr", unit = tr ? "dk" : "min";
    const num = (n) => Math.round(n).toLocaleString(tr ? "tr-TR" : "en-CA");
    const inc = u.included_source === "github" ? Number(u.included_minutes) || 0 : 0;
    if (u.missing || typeof u.used_minutes !== "number") {
      el.className = "uchip";
      el.innerHTML = `<b>Actions</b> ${esc(tr ? (viewer() ? "sayı yok" : "hesaplanıyor…") : (viewer() ? "no number" : "counting…"))}`;
      return;
    }
    const ratio = inc ? u.used_minutes / inc : 0, pct = Math.round(ratio * 100);
    const level = ratio >= 1 ? "over" : ratio >= 0.9 ? "high" : ratio >= 0.7 ? "mid" : "ok";
    const upd = u.updated_at ? new Date(u.updated_at) : null;
    const tip = [`${t.minutes}: ${num(u.used_minutes)}${inc ? ` / ${num(inc)}` : ""} ${unit}`,
      u.source === "estimate" ? (tr ? "tahmini" : "estimated") : (tr ? "GitHub faturalama verisi" : "GitHub billing data"),
      typeof u.today_minutes === "number" ? `${tr ? "bugün" : "today"}: ${num(u.today_minutes)} ${unit}` : "",
      u.resets_on ? `${tr ? "sıfırlanma" : "resets"}: ${u.resets_on}` : "",
      upd && !isNaN(upd) ? `${t.minutes_updated} ${upd.toLocaleString(tr ? "tr-TR" : "en-CA", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"})}` : "",
      level === "over" ? (tr ? "Limit doldu: GitHub testleri ay başına kadar durur." : "Limit reached: GitHub tests stop until the month resets.") : ""].filter(Boolean).join(" · ");
    el.className = `uchip ${level}`;
    el.title = tip;
    el.innerHTML = `<b>GitHub Actions</b> <strong>${num(u.used_minutes)}</strong>${inc ? ` / ${num(inc)} ${unit} · ${tr ? "%" + pct : pct + "%"}` : ` ${unit} · ${tr ? "bu ay" : "this month"}`}` +
      `${u.source === "estimate" ? ` <i>(${tr ? "tahmini" : "est."})</i>` : ""}${inc ? `<span class="umeter" aria-hidden="true"><span></span></span>` : ""}` +
      (u.source === "estimate" && !viewer() ? ` <a class="ufix" href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer">${tr ? "izin ekle" : "add permission"}</a>` : "");
    if (inc) el.querySelector(".umeter span").style.width = `${Math.min(100, Math.max(pct, 1))}%`;
  }

  function kpis(d) {
    const s = Object.values(d.agent_stats || {}), sum = (k) => s.reduce((a, x) => a + x[k], 0);
    return `<section class="summary" aria-label="${esc(t.dashboard)}">` +
      `<a class="kpi" href="#team"><span>${esc(t.kpi_brought)}</span><strong>${sum("total")}</strong></a>` +
      `<a class="kpi" href="#team"><span>${esc(t.kpi_approved)}</span><strong>${sum("merged")}</strong></a>` +
      `<a class="kpi" href="#review"><span>${esc(t.kpi_waiting)}</span><strong>${readyPrs(d).length}</strong></a>` +
      `<a class="kpi" href="#projects"><span>${esc(t.kpi_tasks)}</span><strong>${PROJECTS.count(d)}</strong></a></section>`;
  }

  const pendingDecisions = (d) => d.decisions.filter(x => !x.outcome && x.state === "open");
  // Ready = tests passed (or none) and no conflict; the rest wait in their own folded group (Cem, 2026-12-21).
  const isReady = (p) => !p.conflict && ["passing", "none"].includes((p.checks || {}).state || "none");
  const readyPrs = (d) => d.pulls.filter(p => p.agent && isReady(p));

  // Page tabs (Cem, 2026-12-22): equal-size buttons with their number underneath, always on screen;
  // the open one is green. Each tab shows only its own page, so nothing has to be scrolled for.
  function tabList(d) {
    const list = hqTabs(d), pages = list.filter(x => x.id !== "services" && !PAGES.ids.includes(x.id)).length + SERVICES.tabs().length + PAGES.ids.reduce((n, id) => n + PAGES.tabs(id).length, 0);
    return [...list, {id: "guide", label: GUIDE.title(), count: GUIDE.count(pages + 1)}];
  }
  function hqTabs(d) {
    const running = d.reports.filter(r => r.running).length, wf = d.workforce;
    const stopped = wf ? (wf.emergency_stop ? ROSTER.length : wf.stopped.length) : 0;
    return [
      {id: "decisions", label: t.tab_decisions, count: pendingDecisions(d).length, todo: true},
      {id: "review", label: t.tab_review, count: readyPrs(d).length, todo: true},
      {id: "services", label: t.tab_services, ...SERVICES.badge()},
      ...PAGES.ids.map(id => ({id, label: PAGES.title(id), count: ""})),
      {id: "team", label: t.team, count: `${running}/${ROSTER.length}`, live: running > 0, hint: `${running} ${t.nav_running}`},
      {id: "projects", label: PROJECTS.title("projects"), count: PROJECTS.count(d), live: running > 0 && PROJECTS.count(d) > 0},
      {id: "periodic", label: PROJECTS.title("periodic"), count: PROJECTS.jobs},
      {id: "new-order", label: t.new_order, count: "+"},
      {id: "workforce", label: t.wf_title, count: wf ? ROSTER.length - stopped : "?", alarm: !!(wf && wf.emergency_stop), hint: `${stopped} ${t.wf_stopped_n}`},
      ...(viewer() ? [] : [{id: "recipients", label: t.recipients, count: d.recipients ? d.recipients.length : "?"}]),
    ];
  }

  // Top row: one button per world, each with its own row of pages (Cem, 2026-12-24). A page moved here from
  // the admin panel becomes one more entry: {id, label, href, open, pages, on, ...its number}.
  let hqTab = "decisions";  // the HQ page to come back to
  function worlds(d) {
    const outside = tab === "services", moved = PAGES.worldOf(tab);
    if (!outside && !moved && tab) hqTab = tab;
    return [
      {id: "outside", label: t.tab_services, href: "services", open: outside, pages: SERVICES.tabs, on: SERVICES.section, columns: "five", ...SERVICES.badge()},
      ...PAGES.ids.map(id => ({id, label: PAGES.title(id), href: id, open: moved === id, pages: () => PAGES.tabs(id), on: () => PAGES.section(id), columns: ["", "", "two", "", "", "five"][PAGES.tabs(id).length], ...PAGES.badge(id)})),
      {id: "hq", label: t.tab_hq, href: hqTab, open: !outside && !moved, pages: () => tabList(d).filter(x => x.id !== "services" && !PAGES.ids.includes(x.id)), on: () => tab, columns: viewer() ? "" : "five hq", count: pendingDecisions(d).length + readyPrs(d).length, todo: true},
    ];
  }

  function paintTabs() {
    const nav = $("#tabs");
    nav.hidden = !data;
    nav.setAttribute("aria-label", t.nav_label);
    if (!data) { nav.innerHTML = ""; return; }
    const button = (x, href, on, current) => {
      const cls = [on ? "on" : "", x.todo && x.count ? "todo" : "", x.live ? "live-tab" : "", x.alarm ? "alarm" : ""].filter(Boolean).join(" ");
      return `<a href="#${href}"${cls ? ` class="${cls}"` : ""}${on ? ` aria-current="${current}"` : ""}${x.hint ? ` title="${esc(x.hint)}"` : ""}><span>${esc(x.label)}</span><b>${esc(x.count)}</b></a>`;
    };
    const all = worlds(data), w = all.find(x => x.open), on = w.on();
    nav.innerHTML = `<div class="modes">${all.map(x => button(x, x.href, x.open, "true")).join("")}</div>` +
      `<div class="pagetabs${w.columns ? " " + w.columns : ""}">${w.pages().map(x => button(x, x.id, x.id === on, "page")).join("")}</div>`;
  }

  function teamPanel(d) {
    const reports = Object.fromEntries(d.reports.map(r => [r.agent, r]));
    const wf = d.workforce || {};
    const buttons = [], details = [];
    for (const row of ROSTER) {
      const agent = row[0];
      const myPrs = d.pulls.filter(p => p.agent === agent), myTasks = d.tasks.filter(x => x.agent === agent);
      const report = reports[agent] || {}, st = d.agent_stats[agent] || {total: 0, merged: 0, open: 0, rejected: 0};
      const halted = wf.emergency_stop || (wf.stopped || []).includes(agent);
      const cls = (myPrs.length ? " hot" : "") + (report.running ? " running" : "") + (halted ? " halted" : "");
      buttons.push(`<a class="agentbtn${cls}" href="#agent-${agent}"><strong>${agent}${report.running ? `<span class="live">${esc(t.live)}</span>` : ""}` +
        `${halted ? `<span class="halt">${esc(t.wf_stopped)}</span>` : ""}</strong><small>${esc(role(row))}</small>${modeHtml(agent)}` +
        `<span class="counts"><span class="cnt">${st.total} ${esc(t.brought)}</span><span class="cnt ok">${st.merged} ${esc(t.approved)}</span>` +
        `<span class="cnt${myPrs.length ? " on" : ""}">${myPrs.length} ${esc(t.waiting)}</span><span class="cnt${myTasks.length ? " on" : ""}">${myTasks.length} ${esc(t.open_tasks)}</span></span></a>`);
      const none = `<li class="muted">${esc(t.none)}</li>`;
      const prItems = myPrs.map(p => `<li>${link(p.url, `${p.repo} #${p.number} · ${p.title}`)}</li>`).join("") || none;
      const taskItems = myTasks.map(x => `<li><a href="#order-${x.number}">${esc(`#${x.number} · ${shortTitle(x.title)}`)}</a></li>`).join("") || none;
      const done = d.recent.filter(r => r.agent === agent).slice(0, 6).map(r =>
        `<li><span class="badge ${r.merged ? "check-passing" : "check-failing"}">${esc(r.merged ? t.merged_tag : t.rejected_tag)}</span> ${link(r.url, `${r.repo} #${r.number} · ${r.title}`)} <small class="muted">${esc(String(r.closed_at || "").slice(0, 10))}</small></li>`).join("") || none;
      details.push(`<section class="panel agentdetail" id="agent-${agent}"><div class="prtop"><div class="who"><span class="av">${agent}</span>` +
        `<div><h3>${esc(role(row))}</h3><small>${esc(t.last_run)}: ${esc(report.last_report_at ? fmtDate(report.last_report_at) : t.never)}</small></div></div>` +
        `<a class="back" href="#team">✕ ${esc(t.close_detail)}</a></div>${modeHtml(agent, true)}<h4>${esc(t.latest_report)}${report.last_report_at ? ` <small class="muted">${esc(fmtDate(report.last_report_at))}</small>` : ""}</h4>${report.body ? `<div class="md">${md(report.body)}</div>` : `<p>${esc(t.never)}</p>`}<p>${report.issue_url ? link(report.last_report_url || report.issue_url, t.open_report) : ""}</p>` +
        `<div class="fields"><div><h4>${esc(t.agent_prs)}</h4><ul>${prItems}</ul></div><div><h4>${esc(t.agent_tasks)}</h4><ul>${taskItems}</ul></div>` +
        `<div><h4>${esc(t.recent_done)} (${st.merged} ${esc(t.approved)}, ${st.rejected} ${esc(t.rejected)})</h4><ul>${done}</ul></div></div>` +
        (`<h4>${esc(t.write_agent)}</h4><form class="taskform" data-agent-task="${agent}"><textarea name="text" rows="3" data-max="${MAX_ORDER}" required></textarea>` +
        `<p class="sub">${esc(t.write_hint)}</p><button class="primary" type="submit">${esc(t.send)}</button></form>`) + `</section>`);
    }
    const running = d.reports.filter(r => r.running).map(r => r.agent);
    const status = running.length ? `<p class="livebar on"><span class="dot"></span>${esc(t.running_now)}: <strong>${esc(running.join(", "))}</strong></p>`
                                  : `<p class="livebar"><span class="dot"></span>${esc(t.running_none)}</p>`;
    const m = TEAM[lang], how = `<div class="teamhow"><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p><ol>${m.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` +
      `<p>${esc(m.start_note)} <strong>${esc(m.never)}</strong></p></div>`;
    return `<section class="panel team" id="team"><h2 class="withcount">${esc(t.team)}<span id="uchip" class="uchip" role="status"></span></h2>${status}${how}<div class="agentbar">${buttons.join("")}</div></section>${details.join("")}`;
  }

  // When a list is empty, point to the other list that still waits for the person.
  const nextUp = (id, count, label) => count ? `<p><a class="btnlink" href="#${id}">${esc(label)} (${count}) →</a></p>` : "";

  function reviewPanel(d) {
    const prs = d.pulls.filter(p => p.agent);
    const card = p => {
      const s = p.summary || {};
      const fields = ["problem", "solution", "risk", "tests"].filter(k => s[k]).map(k => `<div><h4>${esc(t[k])}</h4><p>${esc(s[k])}</p></div>`).join("");
      const state = (p.checks || {}).state || "none", failing = ((p.checks || {}).failing || []).join(", ");
      let badge = `<span class="badge check-${esc(state)}">${esc(t["checks_" + state])}${failing ? ": " + esc(failing) : ""}</span>`;
      if (p.conflict) badge = `<span class="badge check-failing">${esc(t.conflict_badge)}</span>` + badge;
      const diffs = (p.files || []).map(f => `<details data-patch="${esc(f.filename)}" data-repo="${esc(p.full_repo)}" data-number="${p.number}" data-sha="${esc(p.head_sha)}"><summary>${esc(f.filename)} <span class="plus">+${f.additions}</span> <span class="minus">−${f.deletions}</span></summary>` +
        `<pre class="diff">${esc(t.loading)}</pre></details>`).join("");
      const attrs = `data-repo="${esc(p.full_repo)}" data-number="${p.number}" data-sha="${esc(p.head_sha)}"`;
      const mergeAttrs = p.conflict ? ` disabled data-conflict title="${esc(t.conflict_hint)}"` : "";
      return `<article class="prcard" data-card="pr:${esc(p.full_repo)}#${p.number}"><div class="prtop"><div class="who"><span class="av">${esc(p.agent)}</span><div><h3>${esc(p.title)}</h3>` +
        `<small>${esc(p.repo)} #${p.number} · ${link(p.url, t.view_github)}</small></div></div>${badge}</div><div class="fields">${fields}</div>` +
        `<h4>${esc(t.code_change)} · ${p.files_changed || 0} ${esc(t.files)} <span class="plus">+${p.additions || 0}</span> <span class="minus">−${p.deletions || 0}</span></h4>${diffs}` +
        (p.conflict ? `<p class="notice conflictnote">${esc(t.conflict_hint)}</p>` : "") +
        suggestionHtml(`pr:${p.full_repo}#${p.number}`) +
        (viewer() ? suggestForm(`pr:${p.full_repo}#${p.number}`, `${p.repo} #${p.number} ${p.title}`)
          : `<div class="actions"><button class="primary" data-pr-action="merge" ${attrs}${mergeAttrs}>${esc(t.merge)}</button>` +
            `<button class="danger" data-pr-action="close" ${attrs}>${esc(t.close_pr)}</button></div>`) + `</article>`;
    };
    const ok = prs.filter(isReady), wait = prs.filter(p => !isReady(p));
    const tr = lang === "tr";
    const cards = (ok.map(card).join("") || `<p class="notice">${esc(prs.length ? (tr ? "Birleştirmeye hazır iş yok; hepsinin testi sürüyor ya da düzeltiliyor." : "Nothing ready to merge; all are still testing or being fixed.") : t.no_agent_prs)}</p>${nextUp("decisions", pendingDecisions(d).length, t.next_decisions)}`) +
      (wait.length ? `<details class="notready"><summary>${tr ? "Testi henüz geçmemiş" : "Tests not passed yet"} <span class="cnt">${wait.length}</span>` +
        `<small>${tr ? "Testi süren, kırmızı olan ya da çakışan işler. Ajanlar düzeltiyor; hazır olunca yukarı çıkar." : "Still testing, failing or conflicting. Agents are fixing them; they move up once ready."}</small></summary>${wait.map(card).join("")}</details>` : "");
    return `<section class="panel review" id="review"><h2 class="withcount">${esc(t.review_title)}${remaining(ok.length)}</h2><p class="sub">${esc(t.review_sub)}</p>${cards}</section>`;
  }

  function decisionsPanel(d) {
    const pending = pendingDecisions(d);
    const cards = pending.map(x => {
      const who = esc(x.proposer || "?");
      let fields = `<div><h4>${esc(t.question)}</h4>${paras(x.question)}</div>`;
      if (x.proposal) fields += `<div><h4>${esc(t.proposal)}</h4>${paras(x.proposal)}</div>`;
      return `<article class="prcard decision" data-card="karar:${Number(x.number)}"><div class="prtop"><div class="who"><span class="av">${who}</span><div><h3>${link(x.url, `#${x.number} · ${x.title}`)}</h3>` +
        `<small>${esc(t.proposer)}: ${who} · ${esc(String(x.created_at || "").slice(0, 10))}</small></div></div></div><div class="fields">${fields}</div>` +
        suggestionHtml(`karar:${x.number}`) + (viewer() ? suggestForm(`karar:${x.number}`, `karar #${x.number} ${x.title}`) :
        `<form class="decisionform" data-decision="${Number(x.number)}"><textarea name="note" rows="2" data-max="${MAX_NOTE}" placeholder="${esc(t.decision_note)}" aria-label="${esc(t.note)}"></textarea>` +
        `<div class="actions"><button class="primary" type="button" data-outcome="approve">${esc(t.approve_d)}</button>` +
        `<button class="danger" type="button" data-outcome="reject">${esc(t.reject_d)}</button><button class="ghost" type="button" data-outcome="answer">${esc(t.answer_d)}</button></div></form>`) + `</article>`;
    }).join("") || `<p class="notice">${esc(t.decisions_none)}</p>${nextUp("review", readyPrs(d).length, t.next_review)}`;
    return `<section class="panel review decisions" id="decisions"><h2 class="withcount">${esc(t.decisions)}${remaining(pending.length)}</h2>${cards}</section>`;
  }

  function decisionLogPanel(d) {
    const log = d.decisions.filter(x => x.outcome).slice(0, 25);
    if (!log.length) return "";
    const head = `<tr><th>${esc(t.decided_on)}</th><th>${esc(t.topic)}</th><th>${esc(t.proposer)}</th><th>${esc(t.outcome)}</th><th>${esc(t.note)}</th></tr>`;
    const rows = (items) => items.map(x => `<tr><td>${esc(x.decided_at || "")}${x.decided_by ? `<br><small class="muted">${esc(x.decided_by)}</small>` : ""}</td>` +
      `<td>${link(x.url, `#${x.number} · ${x.title}`)}</td><td>${esc(x.proposer)}</td>` +
      `<td><span class="badge ${x.outcome === "reject" ? "check-failing" : "check-passing"}">${esc(t["out_" + x.outcome])}</span></td><td class="note">${esc(x.note)}</td></tr>`).join("");
    const more = log.slice(LOG_VISIBLE);
    return `<section class="panel decisions decisionlog" id="decision-log"><h2>${esc(t.decision_log)}</h2><div class="table-wrap"><table>${head}${rows(log.slice(0, LOG_VISIBLE))}</table></div>` +
      (more.length ? `<details class="logmore"><summary>${esc(t.show_all)} (${log.length})</summary><div class="table-wrap"><table>${head}${rows(more)}</table></div></details>` : "") + "</section>";
  }

  function newOrderPanel() {
    const boxes = ROSTER.map(r => `<label class="pick"><input type="checkbox" name="agents" value="${r[0]}"${r[0] === "NEXUS" ? " checked" : ""}><span><strong>${r[0]}</strong> · ${esc(role(r))}</span></label>`).join("");
    return `<section class="panel neworder" id="new-order"><h2>${esc(t.new_order)}</h2><p class="sub">${esc(t.new_order_hint)}</p>` +
      `<form class="taskform" data-new-order><textarea name="text" rows="5" data-max="${MAX_ORDER}" required></textarea>` +
      (viewer() ? "" : `<div class="shots"><label class="ghost shotbtn">${esc(t.add_shot)}<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple data-shot-input hidden></label>` +
      `<span class="muted">${esc(t.shot_hint)}</span><div class="shotlist" data-shot-list></div></div>`) +
      `<div class="pickhead"><h4>${esc(t.pick_agents)}</h4><button type="button" class="ghost" data-select-all>${esc(t.select_all)}</button></div><div class="picks">${boxes}</div>` +
      `<p><button class="primary" type="submit">${esc(t.create_order)}</button></p></form></section>`;
  }

  function workforcePanel(d) {
    const wf = d.workforce;
    if (!wf) return `<section class="panel" id="workforce"><h2>${esc(t.wf_title)}</h2><p class="notice">${esc(t.wf_unavailable)}</p></section>`;
    const reports = Object.fromEntries(d.reports.map(r => [r.agent, r]));
    const rows = ROSTER.map(row => {
      const agent = row[0], report = reports[agent] || {}, stopped = wf.stopped.includes(agent);
      const state = (wf.emergency_stop || stopped) ? `<span class="badge check-failing">${esc(t.wf_stopped)}</span>`
        : report.running ? `<span class="badge check-passing">${esc(t.live)}</span>` : `<span class="badge">${esc(t.wf_active)}</span>`;
      const btn = viewer() ? "" : stopped ? `<button class="ghost" type="button" data-wf="start" data-agent="${agent}">${esc(t.wf_start)}</button>`
                          : `<button class="danger" type="button" data-wf="stop" data-agent="${agent}">${esc(t.wf_stop)}</button>`;
      return `<tr><td><strong>${agent}</strong></td><td>${esc(role(row))}</td><td>${esc(starts(row))}</td><td>${esc(report.last_report_at ? fmtDate(report.last_report_at) : t.never)}</td><td>${state}</td><td>${btn}</td></tr>`;
    }).join("");
    const banner = viewer() ? (wf.emergency_stop ? `<div class="estop on"><strong>${esc(t.wf_emergency_on)}</strong></div>` : "") : wf.emergency_stop
      ? `<div class="estop on"><strong>${esc(t.wf_emergency_on)}</strong><button class="primary" type="button" data-wf="emergency_resume">${esc(t.wf_resume_all)}</button></div>`
      : `<div class="estop"><span>${esc(t.wf_emergency_hint)}</span><button class="danger" type="button" data-wf="emergency_stop">${esc(t.wf_emergency)}</button></div>`;
    const names = {stop: t.wf_stop, start: t.wf_start, emergency_stop: t.wf_emergency, emergency_resume: t.wf_resume_all};
    const log = (wf.log || []).slice(0, 8).map(e => `<li><small class="muted">${esc(String(e.at || "").slice(0, 16).replace("T", " "))} UTC</small> · ` +
      `${esc(names[e.action] || e.action)}${e.agent ? " · " + esc(e.agent) : ""}${e.by ? ` <small class="muted">(${esc(e.by)})</small>` : ""}</li>`).join("");
    const n = wf.emergency_stop ? ROSTER.length : wf.stopped.length;
    return `<section class="panel workforce" id="workforce"><h2 class="withcount">${esc(t.wf_title)}<span class="remain${n ? " on" : ""}">${n} ${esc(t.wf_stopped_n)}</span></h2>` +
      `<p class="sub">${esc(t.wf_sub)}</p>${banner}<div class="table-wrap"><table><tr><th>${esc(t.agent)}</th><th>${esc(t.wf_role)}</th><th>${esc(t.runs_at)}</th>` +
      `<th>${esc(t.last_run)}</th><th>${esc(t.status)}</th><th></th></tr>${rows}</table></div>` + (log ? `<h3>${esc(t.wf_log)}</h3><ul class="wflog">${log}</ul>` : "") + "</section>";
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? String(iso || "") : d.toLocaleString(lang === "tr" ? "tr-TR" : "en-CA", {day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"});
  }

  // Pull requests that no agent opened; shown under the periodic work, folded into one table.
  function otherPrsPanel(d) {
    const rows = d.pulls.filter(p => !p.agent).map(p => `<tr><td>${esc(p.repo)} #${p.number}</td><td>${link(p.url, p.title)}</td>` +
      `<td>${p.draft ? "✓" : ""}</td><td>${esc(fmtDate(p.updated_at))}</td></tr>`).join("");
    return `<p>${link("https://github.com/HiJemba/hijemba-hq/issues?q=label%3Aagent-report", t.all_reports)}</p>` + (rows ? `<section class="panel"><h2>${esc(t.other_prs)}</h2><div class="table-wrap"><table><tr><th>${esc(t.repo)}</th><th>${esc(t.pr_title)}</th>` +
      `<th>${esc(t.draft)}</th><th></th></tr>${rows}</table></div></section>` : "");
  }

  function recipientsPanel(d) {
    const head = `<div class="prtop"><h2>${esc(t.recipients)}${d.recipients ? ` <span class="cnt">${d.recipients.length}</span>` : ""}</h2></div>`;
    if (d.recipients === null) return `<section class="panel" id="recipients">${head}<p class="notice">${esc(t.recipients_unavailable)}</p></section>`;
    const row = (m) => `<div class="member"><input name="name" maxlength="80" value="${esc(m.name)}" placeholder="${esc(t.member_name)}" aria-label="${esc(t.member_name)}">` +
      `<input name="email" type="email" maxlength="254" value="${esc(m.email)}" placeholder="ornek@hijemba.com" aria-label="${esc(t.member_email)}">` +
      `<button type="button" class="memberdel" data-member-remove aria-label="${esc(t.member_remove)}" title="${esc(t.member_remove)}">✕</button></div>`;
    return `<section class="panel" id="recipients">${head}<p class="sub">${esc(t.recipients_hint)}</p><form class="taskform" data-recipients>` +
      `<div class="memberhead"><span>${esc(t.member_name)}</span><span>${esc(t.member_email)}</span></div>` +
      `<div class="members">${(d.recipients.length ? d.recipients : [{name: "", email: ""}]).map(row).join("")}</div>` +
      `<template data-member-template>${row({name: "", email: ""})}</template><div class="actions"><button type="button" class="ghost" data-member-add>${esc(t.member_add)}</button>` +
      `<button class="primary" type="submit">${esc(t.save)}</button></div></form></section>`;
  }

  // ---------- page shell ----------
  const $ = (sel) => document.querySelector(sel);

  function header() {
    const who = me ? `<span class="whoami">${esc(t.signed_in_as)}: <strong>${esc(actor())}</strong>${localStorage.getItem(NAME_KEY) ? ` <small>(@${esc(me.login)})</small>` : ""}${viewer() ? ` <span class="badge">${lang === "tr" ? "İnceleme" : "Review"}</span>` : ""} <button type="button" class="ghost" data-logout>${esc(t.logout)}</button></span>` : "";
    $("header").innerHTML = `<div class="brand"><img src="logo.png" alt="HiJemba"><span class="tag">HQ</span></div>` +
      `${who}<button type="button" class="lang" data-lang>${lang === "tr" ? "EN" : "TR"}</button>`;
    document.documentElement.lang = lang;
    paintTabs();
  }

  function loginView(message) {
    tab = null; paintTabs();
    $("header").innerHTML = `<div class="brand"><img src="logo.png" alt="HiJemba"><span class="tag">HQ</span></div>` +
      `<button type="button" class="lang" data-lang>${lang === "tr" ? "EN" : "TR"}</button>`;
    const tr = lang === "tr";
    const isViewer = viewer();
    const steps = (isViewer
      ? (tr ? ["Telefonda ya da bilgisayarda github.com'a Cem'in HiJemba hesabıyla giriş yapılmış olsun.",
               "Aşağıdaki \"GitHub'da inceleme anahtarı oluştur\" düğmesine bas.",
               "\"Repository access\" bölümünde \"All repositories\" seç.",
               "\"Permissions\" bölümünde şunları seç (sayfa çoğunu hazır getirir): Contents: Read-only, Pull requests: Read-only, Issues: Read and write, Checks: Read-only, Actions: Read-only. Başka hiçbir izin verme.",
               "En alttaki yeşil \"Generate token\" düğmesine bas, github_pat_ ile başlayan anahtarı kopyala.",
               "Bu sayfaya dön, adını ve anahtarı yaz, Giriş yap'a bas."]
            : ["Be signed in to github.com with Cem's HiJemba account on this device.", "Press \"Create a review key on GitHub\" below.",
               "Under \"Repository access\" choose \"All repositories\".", "Under \"Permissions\" choose: Contents Read-only, Pull requests Read-only, Issues Read and write, Checks Read-only, Actions Read-only. Nothing else.",
               "Press the green \"Generate token\" button and copy the key that starts with github_pat_.", "Come back, enter your name and the key, press Sign in."])
      : ["login_s1", "login_s2", "login_s3", "login_s4", "login_s5"].map(k => t[k])).map(x => `<li>${esc(x)}</li>`).join("");
    const roles = `<div class="roles" role="radiogroup"><label class="pick"><input type="radio" name="role" value="admin"${isViewer ? "" : " checked"}><span><strong>${tr ? "Yönetici" : "Owner"}</strong> · ${tr ? "onaylar, birleştirir, iş emri açar (Cem)" : "approves, merges, opens work orders (Cem)"}</span></label>` +
      `<label class="pick"><input type="radio" name="role" value="viewer"${isViewer ? " checked" : ""}><span><strong>${tr ? "İnceleyici" : "Reviewer"}</strong> · ${tr ? "sadece okur, önerisini Cem'e gönderir (Melike)" : "reads only, sends suggestions to Cem"}</span></label></div>`;
    $("main").innerHTML = `<section class="panel ghconnect login" id="github"><h2>${esc(t.login_title)}</h2>` +
      (message ? `<p class="notice error">${esc(message)}</p>` : "") +
      `<p>${esc(t.login_intro)}</p>${roles}<ol>${steps}</ol><p><a class="btnlink" href="${isViewer ? VIEWER_TOKEN_URL : TOKEN_URL}" target="_blank" rel="noopener noreferrer">${esc(isViewer ? (tr ? "GitHub'da inceleme anahtarı oluştur" : "Create a review key on GitHub") : t.gh_open)} ↗</a></p>` +
      `<form class="ghform" data-login><input name="who" maxlength="40" autocomplete="given-name" value="${esc(localStorage.getItem(NAME_KEY) || "")}" placeholder="${esc(t.login_name)}" aria-label="${esc(t.login_name)}"><input type="password" name="token" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(t.gh_paste)}" required>` +
      `<button class="primary" type="submit">${esc(t.login_btn)}</button></form><p class="sub">${esc(t.login_note)}</p></section>`;
  }

  function viewerBanner() {
    return `<p class="notice viewerbar">${lang === "tr" ? "İnceleme modundasın: birleştiremez ya da karar veremezsin. Kartların altındaki düğmelerle önerini Cem'e gönderirsin. Ajanlara iş emri ya da mesaj yazabilirsin (ekran görüntüsü eklemek yalnızca Cem'in girişinde var)."
      : "Review mode: you can't merge or decide. Use the buttons under each card to send your suggestion to Cem. You can write work orders and messages to agents (screenshots only in Cem's sign-in)."}</p>`;
  }

  let tab = null;  // id of the open tab
  const tabOf = (id) => id.startsWith("agent-") ? "team" : id.startsWith("order-") || id.startsWith("report-") || id === "open-work" || id === "finished-work" ? "projects" : id === "reports" ? "periodic" : id === "decision-log" ? "decisions" : id.startsWith("guide/") ? "guide" : id.startsWith("svc-") ? "services" : PAGES.worldOf(id) || id;
  const hashId = () => location.hash.slice(1);

  function pages(d) {
    return {decisions: decisionsPanel(d) + decisionLogPanel(d), review: reviewPanel(d), team: kpis(d) + teamPanel(d), services: SERVICES.shell(), ...Object.fromEntries(PAGES.ids.map(id => [id, PAGES.shell(id)])), projects: PROJECTS.projects(d), periodic: PROJECTS.periodic(d) + otherPrsPanel(d),
            "new-order": newOrderPanel(), workforce: workforcePanel(d), guide: GUIDE.shell(), ...(viewer() ? {} : {recipients: recipientsPanel(d)})};
  }

  // Shows the open tab's page and, on the team page, the agent named in the address.
  function showTab() {
    document.querySelectorAll("main > .tabpage").forEach(p => { p.hidden = p.dataset.page !== tab; });
    document.querySelectorAll("main .agentdetail").forEach(x => x.classList.toggle("open", x.id === hashId()));
    paintTabs();
    SERVICES.shown(tab === "services");
    PAGES.shown(tab);
    GUIDE.shown(tab === "guide");
  }

  // Top of a page = just under the tab bar, without jumping back up to the logo.
  const toPageTop = () => window.scrollTo(0, Math.min(window.scrollY, $("header").offsetHeight));

  // A link may point into a closed list row: open everything around it first.
  function reveal(el) {
    for (let x = el.closest("details"); x; x = x.parentElement && x.parentElement.closest("details")) x.open = true;
    el.scrollIntoView({block: "start"});
  }

  function go(id) {
    if (!data || !id || !tabList(data).some(x => x.id === tabOf(id))) return;
    tab = tabOf(id);
    showTab();
    if (id === tab || tab === "services" || tab === "guide" || PAGES.worldOf(id)) toPageTop(); else { const el = document.getElementById(id); if (el) reveal(el); }
  }
  window.addEventListener("hashchange", () => go(hashId()));
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href") !== location.hash) return;
    e.preventDefault();  // same address: no hashchange fires, and the browser's own jump would hide the title behind the tabs
    go(hashId());
  });

  // A repaint must not lose what the person is writing or a button that is still working, on any tab:
  // those pieces of the old page are moved into the new one.
  const FORM_KEYS = ["newOrder", "decision", "agentTask", "suggest", "recipients", "feedback"];
  const pieceKey = (el) => el.matches("form") ? "form:" + FORM_KEYS.filter(k => k in el.dataset).map(k => `${k}=${el.dataset[k]}`).join()
    : el.dataset.card ? "card:" + el.dataset.card : "section:" + el.id;
  const changed = (el) => (el.type === "checkbox" || el.type === "radio") ? el.checked !== el.defaultChecked
    : (el.type !== "hidden" && el.type !== "file" && el.value !== el.defaultValue);
  const isTyping = (el) => !!el && /^(TEXTAREA|INPUT|SELECT)$/.test(el.tagName);
  function keepPieces() {
    const focus = document.activeElement, main = $("main");
    const kept = [...main.querySelectorAll("form, article[data-card], section[id]")].filter(el => !("sent" in el.dataset) && ("busy" in el.dataset ||
      (el.matches("form") && ("dirty" in el.dataset || (isTyping(focus) && el.contains(focus)) || ("newOrder" in el.dataset && shots.length > 0) || [...el.querySelectorAll("textarea, input")].some(changed)))));
    const boxes = [...main.querySelectorAll("article[data-card]:not([data-busy]):not([data-sent]) .rejectbox")].map(b => [b.closest("article").dataset.card, b]);
    // A fresh error stays readable when another card's action repaints the page.
    const errors = [...main.querySelectorAll(".inlinemsg")].filter(m => Date.now() - Number(m.dataset.at) < 60000)
      .map(m => [m.closest("form, article[data-card], section[id]"), m]).filter(([box]) => box && !kept.some(k => k.contains(box))).map(([box, m]) => [pieceKey(box), m]);
    const open = [...main.querySelectorAll("details.notready[open], details.logmore[open]")].map(x => x.className);
    const reading = [...main.querySelectorAll("details[data-work][open]")].map(x => x.dataset.work);
    return () => {
      const fresh = new Map([...main.querySelectorAll("form, article[data-card], section[id]")].map(el => [pieceKey(el), el]));
      kept.forEach(el => { const now = fresh.get(pieceKey(el)); if (!now) return;
        if ("feedback" in el.dataset) Object.assign(el.dataset, {version: now.dataset.version, updated: now.dataset.updated, label: now.dataset.label, ask: now.dataset.ask});  // the text above it is new too
        now.replaceWith(el); });
      boxes.forEach(([card, b]) => { const now = fresh.get("card:" + card), a = now && now.querySelector(":scope > .actions"); if (a) a.after(b); });
      errors.forEach(([key, m]) => { const now = fresh.get(key); if (now) now.appendChild(m); });
      reading.forEach(n => { const x = main.querySelector(`details[data-work="${n}"]`); if (x) x.open = true; });
      open.forEach(c => { const x = main.querySelector("details." + c); if (x) x.open = true; });
      if (isTyping(focus) && focus !== document.activeElement && main.contains(focus)) focus.focus({preventScroll: true});
    };
  }

  const SERVICES = window.HQ_SERVICES;  // web/services.js: the "Servisler" page
  const PROJECTS = window.HQ_PROJECTS;  // web/projects.js: projects and periodic work
  const ADMIN = window.HQ_ADMIN, MOVED = window.HQ_PAGES;
  // web/pages.js: report, traffic, deploy; web/admin.js: "Yönetim", which only the owner gets.
  const from = (w) => w === ADMIN.id ? ADMIN : MOVED;
  const PAGES = {
    get ids() { return viewer() ? MOVED.ids : [...MOVED.ids, ADMIN.id]; },
    worldOf: (id) => MOVED.worldOf(id) || (viewer() ? undefined : ADMIN.worldOf(id)),
    title: (w) => from(w).title(w), badge: (w) => from(w).badge(w), tabs: (w) => from(w).tabs(w), section: (w) => from(w).section(w), shell: (w) => from(w).shell(w),
    mount(c, w) { ADMIN.use(c); MOVED.mount(c, w); ADMIN.warm(); },
    shown(w) { MOVED.shown(w); ADMIN.shown(!viewer() && ADMIN.worldOf(w) !== undefined); },
    reset() { MOVED.reset(); ADMIN.reset(); },
  };
  const GUIDE = window.HQ_GUIDE;  // web/guide.js: slides that explain every page, and their PDF
  // People behind the report (people.js) and the admin pages (admin.js): the only calls that leave GitHub. The API checks the key with GitHub and
  // answers only the owner; the key goes in the body so that no address or log ever holds it.
  const api = (area) => (path, body) => fetch("https://www.hijemba.com/api/hq/" + area + path, {method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", headers: {"Content-Type": "application/json"}, body: JSON.stringify({...body, key: token})});
  const servicesContext = {gh, people: api("people"), admin: api("admin/"), readData, writeData, ensureData: () => ensureBranch(DATA_BRANCH), actor, viewer, lang: () => lang, toast, badge: () => { paintTabs(); if (tab === "guide") GUIDE.fresh(); }};

  PROJECTS.use({gh, repo: REPORT_REPO, esc, md, mdInline, link, excerpt, labelsOf, lang: () => lang, agents: AGENT_IDS, role: roleOf, fmtDate, readAt: () => updatedAt, orderText: (issue) => workSummary(issue).text, viewer, suggestForm, suggestionHtml});
  // The slides follow the panel itself: its pages with their names and numbers, the agents and the stop switch.
  GUIDE.use({lang: () => lang, roster: () => ROSTER.map(r => [r[0], role(r), starts(r)]), names: (id) => SERVICES.names(id), stopped: () => !!(data && data.workforce && data.workforce.emergency_stop),
    worlds: () => worlds(data).map(w => ({label: w.label, pages: w.pages().map(p => ({id: p.id, label: p.label, count: p.count}))}))});

  function render() {
    const d = data, restore = keepPieces(), ids = tabList(d).map(x => x.id), first = !tab;
    if (!ids.includes(tab)) {
      const want = tabOf(hashId());
      tab = ids.includes(want) ? want : pendingDecisions(d).length ? "decisions" : readyPrs(d).length ? "review" : "team";
    }
    header();
    $("main").innerHTML = (viewer() ? viewerBanner() : "") +
      Object.entries(pages(d)).map(([id, html]) => `<div class="tabpage" data-page="${id}">${html}</div>`).join("");
    ADMIN.use(servicesContext); ADMIN.keep();
    restore();
    paintUsage(d);
    SERVICES.mount(servicesContext, tab === "services");
    PAGES.mount(servicesContext, tab);
    GUIDE.mount();
    showTab();
    if (first && hashId() !== tab) { const el = document.getElementById(hashId()); if (el && !el.closest("[hidden]")) reveal(el); }
  }

  // After an answer, merge or rejection: the card leaves at once and the next one takes its place under the tab bar.
  function finishCard(button, patch) {
    const card = button.closest("article[data-card]"), key = card.dataset.card, page = card.closest(".tabpage");
    const cards = () => [...$(`.tabpage[data-page="${page.dataset.page}"]`).querySelectorAll("section > article[data-card]")];
    const index = cards().indexOf(card), box = card.getBoundingClientRect(), focus = document.activeElement;
    // Leave the view alone if the person has already moved on to something else.
    const follow = !page.hidden && index >= 0 && box.bottom > 0 && box.top < window.innerHeight && !(isTyping(focus) && !card.contains(focus));
    handled.set(key, {at: Date.now(), patch});
    data = applyHandled(data);
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
    if (!follow) return;
    const left = cards();
    if (left.length) left[Math.min(index, left.length - 1)].scrollIntoView({block: "start"}); else toPageTop();
  }

  let session = 0;  // bumped on sign-out so a load still in flight can't repaint private data

  async function load({quietFail = false, auto = false} = {}) {
    const mine = session;
    try {
      const fresh = await collect();
      if (mine !== session) return;
      // An automatic refresh must not wipe text the person started typing while it ran.
      if (auto && !quiet()) return;
      data = fresh;
      updatedAt = new Date();
      const y = window.scrollY; render(); window.scrollTo(0, y);
    } catch (e) {
      if (mine !== session) return;
      if (e.rateLimited) { if (data) toast(rateLimitText(e)); else showRateLimit(e); return; }
      if (e.status === 401) { signOut(lang === "tr" ? "GitHub anahtarı geçersiz ya da süresi dolmuş. Yeni anahtarla tekrar giriş yap." : "The GitHub key is invalid or expired. Sign in again with a new key."); return; }
      if (e.status === 404) { signOut(noAccess(e)); return; }
      if (!quietFail || !data) $("main").innerHTML = `<section class="panel"><p class="notice">${esc(t.reports_error)}: ${esc(e.message)}</p><button type="button" data-reload>${esc(t.reload)}</button></section>`;
    }
  }

  // Why a key can't see the repos, in plain words, plus GitHub's own message.
  function noAccess(e) {
    const tr = lang === "tr", fine = token.startsWith("github_pat_");
    const hint = fine
      ? (tr ? "Bu bir ince ayarlı (github_pat_) anahtar: oluştururken \"Resource owner\" olarak HiJemba seçilmeli ve \"All repositories\" işaretli olmalı; kuruluş onay isterse Cem'in onaylaması gerekir."
            : "This is a fine-grained (github_pat_) key: pick HiJemba as \"Resource owner\" and \"All repositories\"; if the organization asks for approval, Cem must approve it.")
      : (tr ? "Yönetici girişi için aşağıdaki \"GitHub'da anahtar oluştur\" düğmesiyle yeni bir anahtar oluştur; izin kutuları hazır işaretli gelir, sadece en alttaki yeşil düğmeye bas."
            : "For the admin sign-in, make a new key with the \"Create key on GitHub\" button below; the permission boxes come ticked, just press the green button at the bottom.");
    return `${t.no_access} ${hint}${e && e.message ? ` (GitHub: ${e.message})` : ""}`;
  }

  function signOut(message) {
    // Answers read with this person's key must not reach whoever signs in next in the same tab.
    SERVICES.reset(); PAGES.reset(); GUIDE.reset();
    etags.clear(); patchCache.clear(); closedCache = null; handled.clear(); shots.splice(0);
    rateResetAt = null; clearTimeout(showRateLimit.timer);
    session++; token = ""; me = null; localStorage.removeItem(NAME_KEY); localStorage.removeItem(ROLE_KEY); data = null; localStorage.removeItem(TOKEN_KEY); loginView(message);
  }

  async function start() {
    if (!token) { loginView(); return; }
    $("main").innerHTML = `<p class="notice">${esc(t.loading)}</p>`;
    const mine = session;
    try {
      const user = await gh("user");
      if (mine !== session) return;
      me = user;
      await gh(`repos/${REPORT_REPO}`);
      if (mine !== session) return;
    } catch (e) {
      if (mine !== session) return;
      if (e.rateLimited) return showRateLimit(e);
      if (e.status === 401) return signOut(lang === "tr" ? "GitHub bu anahtarı kabul etmedi. Yeni bir anahtar oluşturup tekrar dene." : "GitHub rejected this key. Create a new one and try again.");
      if (e.status === 404 || e.status === 403) return signOut(noAccess(e));
      $("main").innerHTML = `<section class="panel"><p class="notice">${esc(t.reports_error)}: ${esc(e.message)}</p><button type="button" data-reload>${esc(t.reload)}</button></section>`;
      return;
    }
    await load();
  }

  // ---------- feedback without pop-ups ----------
  // Errors appear inside the card/form that was used; successes as a short toast at the bottom.
  function inlineError(anchor, text) {
    const box = (anchor && anchor.closest("form, article, section")) || $("main");
    box.querySelectorAll(":scope > .inlinemsg").forEach(x => x.remove());
    const p = document.createElement("p"); p.className = "inlinemsg"; p.setAttribute("role", "alert"); p.textContent = text; p.dataset.at = String(Date.now());
    box.appendChild(p);
  }
  let toastTimer = null;
  function toast(text) {
    let el = $("#hq-toast");
    if (!el) { el = document.createElement("div"); el.id = "hq-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = text; el.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 3500);
  }

  // A text field shows its length near the limit and says so when the text is too long, instead of cutting it.
  const num = (n) => Number(n).toLocaleString(lang === "tr" ? "tr-TR" : "en-CA");
  const tooLong = (el) => lang === "tr" ? `Metin çok uzun: ${num(el.value.length)} karakter, sınır ${num(el.dataset.max)}. Hiçbir şey gönderilmedi; metni kısalt ya da ikiye böl.`
    : `The text is too long: ${num(el.value.length)} characters, the limit is ${num(el.dataset.max)}. Nothing was sent; shorten or split it.`;
  function countText(el) {
    const max = Number(el.dataset.max), n = el.value.length;
    let out = el.nextElementSibling;
    if (!out || !out.matches(".textcount")) { out = document.createElement("small"); out.className = "textcount"; el.after(out); }
    out.classList.toggle("over", n > max);
    out.textContent = n > Math.min(1000, max * 0.8) ? `${num(n)} / ${num(max)} ${lang === "tr" ? "karakter" : "characters"}` : "";
  }
  document.addEventListener("input", (ev) => { if (ev.target.matches && ev.target.matches("textarea[data-max]")) countText(ev.target); });

  // ---------- events ----------
  // `finish` (optional) updates the page right after the action, before the slower reload from GitHub.
  const busy = async (button, fn, done, finish) => {
    const form = button.closest("form, article, section");
    const buttons = form ? [...form.querySelectorAll("button")] : [button];
    const long = form && [...form.querySelectorAll("textarea[data-max]")].find(x => x.value.length > Number(x.dataset.max));
    if (long) { countText(long); inlineError(button, tooLong(long)); long.focus(); return false; }
    const old = button.textContent; buttons.forEach(b => { b.disabled = true; }); button.textContent = lang === "tr" ? "İşleniyor…" : "Working…";
    if (form) form.dataset.busy = "";
    try { await fn(); }
    catch (e) { if (form) delete form.dataset.busy;
                buttons.forEach(b => { b.disabled = b.hasAttribute("data-conflict"); }); button.textContent = old;
                inlineError(button, `${lang === "tr" ? "İşlem başarısız" : "Action failed"}: ${String(e.message).slice(0, 400)}`); return false; }
    if (form) { delete form.dataset.busy; form.dataset.sent = ""; }
    if (done) toast(done);
    if (finish && data) finish();
    await load({quietFail: !!finish});
    return true;
  };

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest("button, [data-lang]");
    if (!el) return;
    if (el.matches("[data-lang]")) { lang = lang === "tr" ? "en" : "tr"; t = TEXT[lang]; localStorage.setItem(LANG_KEY, lang); data ? render() : loginView(); return; }
    if (el.matches("[data-logout]")) { signOut(); return; }
    if (el.matches("[data-reload]")) { start(); return; }
    if (el.matches("[data-refresh]")) { el.disabled = true; el.textContent = t.loading; await load({quietFail: true}); el.disabled = false; el.textContent = t.reload; return; }  // keeps unsent text
    if (el.matches("[data-select-all]")) {
      const boxes = [...el.closest("form").querySelectorAll("input[name=agents]")]; const all = boxes.every(x => x.checked);
      boxes.forEach(x => { x.checked = !all; }); el.textContent = all ? t.select_all : t.clear_all; return;
    }
    if (el.matches("[data-member-add]")) {
      const form = el.closest("form"); const row = form.querySelector("template").content.firstElementChild.cloneNode(true);
      form.querySelector(".members").appendChild(row); form.dataset.dirty = "1"; row.querySelector("input").focus(); return;
    }
    if (el.matches("[data-member-remove]")) {
      const form = el.closest("form"); form.dataset.dirty = "1";
      if (form.querySelector(".members").children.length > 1) el.closest(".member").remove(); else el.closest(".member").querySelectorAll("input").forEach(i => { i.value = ""; });
      return;
    }
    if (el.matches("[data-pr-action]")) {
      const repo = el.dataset.repo, number = Number(el.dataset.number), label = `${repo.split("/")[1]} #${number}`;
      if (el.dataset.prAction === "merge") {
        await busy(el, () => mergePr(repo, number, el.dataset.sha), `${label} ${lang === "tr" ? "birleştirildi ✓" : "merged ✓"}`, () => finishCard(el));
      } else {
        // Reject: ask for the reason inside the card, not in a pop-up.
        const card = el.closest("article");
        let box = card.querySelector(".rejectbox");
        if (!box) {
          box = document.createElement("div"); box.className = "rejectbox";
          box.innerHTML = `<textarea rows="2" data-max="1000" placeholder="${esc(lang === "tr" ? "Neden reddediyorsun? (agent bunu okuyacak)" : "Why are you rejecting it? (the agent will read this)")}"></textarea>` +
            `<div class="actions"><button class="danger" type="button" data-pr-reject-confirm>${esc(lang === "tr" ? "Reddet ve kapat" : "Reject and close")}</button>` +
            `<button class="ghost" type="button" data-pr-reject-cancel>${esc(lang === "tr" ? "Vazgeç" : "Cancel")}</button></div>`;
          el.closest(".actions").after(box);
        }
        box.querySelector("textarea").focus();
      }
      return;
    }
    if (el.matches("[data-pr-reject-cancel]")) { el.closest(".rejectbox").remove(); return; }
    if (el.matches("[data-pr-reject-confirm]")) {
      const card = el.closest("article"), src = card.querySelector("[data-pr-action=close]");
      const reason = card.querySelector(".rejectbox textarea").value.trim();
      if (!reason) { inlineError(el, lang === "tr" ? "Önce reddetme nedenini yaz." : "Write the reason first."); return; }
      const repo = src.dataset.repo, number = Number(src.dataset.number);
      await busy(el, () => closePr(repo, number, reason.slice(0, 1000)), `${repo.split("/")[1]} #${number} ${lang === "tr" ? "reddedildi" : "rejected"}`, () => finishCard(el));
      return;
    }
    if (el.matches("form[data-decision] button[data-outcome]")) {
      const form = el.closest("form"), outcome = el.dataset.outcome, note = form.note.value.trim();
      if (outcome === "answer" && !note) { inlineError(el, lang === "tr" ? "Sadece yanıtlamak için bir not yaz." : "Write a note to answer."); return; }
      await busy(el, () => decide(Number(form.dataset.decision), outcome, note), lang === "tr" ? "Karar kaydedildi ✓" : "Decision saved ✓",
        () => finishCard(el, {outcome, note: note.slice(0, 600), decided_at: stamp(), decided_by: actor()}));
      return;
    }
    if (!viewer() && el.matches("form[data-feedback] button[data-say]")) {
      const form = el.closest("form"), say = el.dataset.say, note = form.note.value.trim(), [number, target] = form.dataset.feedback.split(":");
      if (say !== "approve" && !note) { inlineError(el, lang === "tr" ? "Önce ne istediğini yaz." : "Write what you want first."); form.note.focus(); return; }
      form.querySelectorAll(".inlinemsg").forEach(x => x.remove());
      await busy(el, () => sendFeedback({number: Number(number), target, version: Number(form.dataset.version), updated: form.dataset.updated, label: form.dataset.label, ask: form.dataset.ask, say, note}),
        lang === "tr" ? "Kaydedildi ✓" : "Saved ✓");
      return;
    }
    if (el.matches("form[data-suggest] button[data-vote]")) {
      const form = el.closest("form"), vote = el.dataset.vote, note = form.note.value.trim();
      if (vote === "note" && !note) { inlineError(el, lang === "tr" ? "Önce bir not yaz." : "Write a note first."); return; }
      await busy(el, () => suggest(form.dataset.suggest, form.dataset.label, vote, note), lang === "tr" ? "Cem'e gönderildi ✓" : "Sent to Cem ✓");
      return;
    }
    if (viewer() && el.matches("button[data-pr-action], button[data-outcome], button[data-wf], [data-member-add], [data-member-remove]")) return;
    if (el.matches("button[data-wf]")) {
      const action = el.dataset.wf, agent = el.dataset.agent || null;
      const ask = lang === "tr"
        ? {stop: `${agent} durdurulsun mu? Bir sonraki çalışmasında iş yapmadan kapanır.`, emergency_stop: "Tüm ajanlar, görev dağıtıcı ve haftalık rapor durdurulsun mu? Yeniden başlatana kadar hiçbiri iş yapmaz.", emergency_resume: "Tüm ajanlar yeniden başlatılsın mı?"}[action]
        : {stop: `Stop ${agent}? Its next run exits without doing any work.`, emergency_stop: "Stop all agents, the task dispatcher and the weekly report?", emergency_resume: "Restart all agents?"}[action];
      if (action === "emergency_stop" && !window.confirm(ask)) return;
      await busy(el, () => workforce(action, agent));
    }
  });

  // screenshots for new work orders (file picker works on phones; paste works on computers)
  const shots = [];
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1920 / img.width), c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        resolve({data: c.toDataURL("image/jpeg", 0.85), url});
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(lang === "tr" ? "Bu dosya bir resim değil." : "This file is not an image.")); };
      img.src = url;
    });
  }
  function drawShots() {
    const list = $("[data-shot-list]"); if (!list) return;
    list.replaceChildren(...shots.map((s, i) => {
      const box = document.createElement("div"); box.className = "shot";
      const img = document.createElement("img"); img.src = s.url; img.alt = `ekran-${i + 1}`;
      const del = document.createElement("button"); del.type = "button"; del.textContent = "×";
      del.addEventListener("click", () => { URL.revokeObjectURL(s.url); shots.splice(i, 1); drawShots(); });
      box.append(img, del); return box;
    }));
  }
  let shotQueue = Promise.resolve();
  function addShots(files) {
    shotQueue = shotQueue.then(async () => {
      for (const f of files) {
        if (shots.length >= 4) { inlineError($("[data-shot-list]"), lang === "tr" ? "En çok 4 ekran görüntüsü eklenebilir." : "Up to 4 screenshots."); break; }
        try { shots.push(await shrink(f)); } catch (e) { inlineError($("[data-shot-list]"), e.message); }
      }
      drawShots();
    });
  }
  document.addEventListener("change", (ev) => {
    if (ev.target.matches && ev.target.matches(".roles input[name=role]")) {
      localStorage.setItem(ROLE_KEY, ev.target.value); loginView(); return;
    }
    const input = ev.target.closest && ev.target.closest("[data-shot-input]");
    if (input) { addShots([...input.files]); input.value = ""; }
  });
  document.addEventListener("paste", (ev) => {
    if (!(ev.target.closest && ev.target.closest("form[data-new-order]"))) return;
    const files = [...(ev.clipboardData ? ev.clipboardData.items : [])].filter(x => x.kind === "file" && x.type.startsWith("image/")).map(x => x.getAsFile());
    if (files.length) { ev.preventDefault(); addShots(files); }
  });

  document.addEventListener("submit", async (ev) => {
    const form = ev.target; ev.preventDefault();
    const button = form.querySelector("button[type=submit]");
    if (form.matches("[data-login]")) {
      const value = form.token.value.trim();
      if (!TOKEN_RE.test(value)) { inlineError(button, lang === "tr" ? "Bu bir GitHub anahtarına benzemiyor (ghp_ ile başlamalı)." : "This does not look like a GitHub key (it should start with ghp_)."); return; }
      const who = form.who.value.replace(/[\x00-\x1f\x7f<>"·*_`\[\]]/g, " ").split(/\s+/).filter(Boolean).join(" ").slice(0, 40);
      if (who) localStorage.setItem(NAME_KEY, who); else localStorage.removeItem(NAME_KEY);
      token = value; localStorage.setItem(TOKEN_KEY, value); start(); return;
    }
    if (form.matches("[data-new-order]")) {
      await shotQueue;
      const agents = [...form.querySelectorAll("input[name=agents]:checked")].map(x => x.value);
      if (!agents.length) { inlineError(button, t.pick_one); return; }
      await busy(button, async () => { const c = await createTask(agents, form.text.value, shots.map(s => s.data)); shots.splice(0); toast(`${t.order_created}: #${c.number} ✓`); });
      return;
    }
    if (form.matches("[data-agent-task]")) { await busy(button, () => createTask([form.dataset.agentTask], form.text.value, []), lang === "tr" ? "Gönderildi ✓" : "Sent ✓"); return; }
    if (form.matches("[data-recipients]")) {
      const members = [...form.querySelectorAll(".members .member")].map(r => ({name: r.querySelector("[name=name]").value, email: r.querySelector("[name=email]").value}));
      await busy(button, () => saveRecipients(members), lang === "tr" ? "Kaydedildi ✓" : "Saved ✓");
    }
  });

  // Auto-refresh every 90 s, but never while the person is typing, has picked something,
  // is reading a diff or an action is in flight (same rule as the desktop panel).
  const quiet = () => {
    if (!data || document.visibilityState !== "visible") return false;
    if (isTyping(document.activeElement)) return false;
    if (document.querySelector("main form[data-dirty]") || shots.length) return false;
    if ([...document.querySelectorAll("main textarea, main input")].some(changed)) return false;
    return !document.querySelector("main button:disabled:not([data-conflict]), main .prcard details[open], main details.logmore[open], main details.repbody[open], main details.notready[open], main .tabpage:not([hidden]) details.workmore[open], main .tabpage:not([hidden]) details.pjfin[open], main .tabpage:not([hidden]) details.pjdetail[open], main .tabpage:not([hidden]) details.pjrow.job[open]");
  };
  setInterval(() => { if (quiet()) load({quietFail: true, auto: true}); }, REFRESH_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && data && updatedAt && Date.now() - updatedAt > REFRESH_MS && quiet()) load({quietFail: true, auto: true}); });

  // A file's diff loads the first time its row is opened.
  document.addEventListener("toggle", async ev => {
    const el = ev.target;
    if (!(el instanceof HTMLDetailsElement) || !el.open || !el.dataset.patch || el.dataset.loaded) return;
    el.dataset.loaded = "1";
    const files = await loadPatches(el.dataset.repo, el.dataset.number, el.dataset.sha);
    const f = files.find(x => x.filename === el.dataset.patch);
    const lines = ((f && f.patch) || "").split("\n");
    el.querySelector("pre").innerHTML = f && f.patch ? diffHtml(lines.slice(0, MAX_PATCH_LINES).join("\n")) + (lines.length > MAX_PATCH_LINES ? "\n" + esc(t.more_lines) : "")
                                                      : esc(lang === "tr" ? "Bu dosyanın farkı gösterilemiyor." : "No diff to show for this file.");
  }, true);

  // exported for tests only
  window.HQ_TEST = {workSummary, parseDecision, prSummary, excerpt, section, rollupChecks, checksSummary, md};
  start();
})();
