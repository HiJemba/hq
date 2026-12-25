/* HiJemba HQ web panel: "Projeler" and "Periyodik İşler" (Cem, 2026-12-25).
 *
 * Projects: every open work order with its stage, its owners, who is working right now, the "done" criteria and what
 * the agents answered. Orders that share a code (STR-001, STR-001/1, …) are shown as one project. Everything comes
 * from the GitHub records the agents already keep: agent:X labels, "calisiyor", "kontrol-hazir" and their comments
 * (<!-- hq-progress:X -->, <!-- hq-package -->, <!-- hq-dispatch -->, <!-- hq-limit:X -->). Nothing here writes.
 * Layout (Cem, 2026-12-25): one list row per project (state, percentage, owner, time); an open row draws the flow from
 * left to right: project -> parts -> hand-overs -> merge -> result. A box opens its full details under the flow.
 * Result report (Cem, 2026-12-25): the result box opens NEXUS's report (<!-- hq-result --> on the main order) and every
 * package (<!-- hq-package -->), each with Cem's own records (<!-- hq-decision:approve|change|note:result|package -->)
 * and a form for a new one. app.js posts it as a comment on the same order.
 * Periodic work: the fixed weekly timetable, who runs when and what they do. Times are Vancouver time.
 */
(() => {
  "use strict";
  const ZONE = "America/Vancouver", DISPATCH_MINUTE = 53, RUNNING_MAX_MS = 90 * 60000;
  const S = {
    tr: {projects: "Projeler", periodic: "Periyodik İşler", projects_sub: "Verdiğin iş emirleri: hangi aşamada, kim ne yapıyor, ne cevap geldi.", periodic_sub: "Belli gün ve saatte kendiliğinden çalışan işler. Saatler Vancouver saatidir ve birkaç dakika oynayabilir.",
      now: "Şu an çalışan", now_none: "Şu an çalışan ajan yok.", next_round: "Görevi olan ajanlar için sıradaki başlatma turu", own_work: "kendi periyodik işi", read_at: "GitHub'dan okundu", reload: "Yenile", halted_all: "Acil durdurma açık, hiçbir ajan başlatılmaz.",
      phase: "Aşama", phases: "Projenin aşamaları", main_order: "Ana iş emri", jobs: "iş", agents: "ajan", working: "çalışıyor", criteria: "Bitti ölçütleri", delivered_n: "teslim edildi", crit_short: "ölçüt teslim edildi", criteria_hint: "Bir ölçüt, sahibi olan ajan işini teslim edince işaretlenir.",
      s1: "Görev dağılımı", s2: "Hazırlık", s3: "Birleştirme", s4: "Son kontrol", done: "Bitti", cancelled: "İptal",
      st_running: "Şu an çalışıyor", st_delivered: "Teslim etti", st_cancelled: "İptal edildi", st_waiting: "Sırasını bekliyor", st_new: "Henüz başlamadı", st_stopped: "Durduruldu", st_limit: "Takıldı, kontrol gerekiyor",
      next: "Sıradaki adım", last: "Son yazdığı", own: "kendi listesi", read: "Ajanın cevabını oku", notes: "NEXUS'un planı ve diğer notlar", pack: "Hazırlanan paket", order: "İş emrinin tamamı", updated: "güncellendi", no_answer: "Henüz cevap yazmadı.",
      unread: "Bu işin cevapları şu an GitHub'dan okunamadı. Panel birazdan yeniden dener.", empty: "Açık iş emri yok.", finished: "Son biten işler", finished_sub: "Cevapları okumak için işe dokun.", loading: "Yükleniyor…", no_comments: "Bu işte ajan cevabı yok.", github: "GitHub'da gör",
      today: "Bugün", tomorrow: "Yarın", when: "Ne zaman", does: "Ne yapıyor", next_run: "Sıradaki", last_report: "Son rapor", never: "Henüz rapor yok", hourly: "Her saat :53", every: "Her", weekdays: "Hafta içi her gün", dispatcher: "Görev dağıtıcı", dispatcher_role: "Otomatik başlatıcı", meeting: "Toplantı notu", meeting_role: "NEXUS hazırlar", run_now: "Çalışıyor",
      col_project: "Proje", col_state: "Durum", col_progress: "İlerleme", col_owner: "Sorumlu", col_time: "Süre", col_job: "İş", col_period: "Periyot", col_next: "Kalan süre", in_time: "sonra", elapsed: "geçti", took: "sürdü", started: "Başladı", spent: "Geçen süre", left: "Kalan süre", left_none: "tahmin için veri yok", next_start: "Sıradaki başlatma turu", completed: "tamamlandı", no_number: "sayısal veri yok",
      part: "Bölüm", extra: "Ek bölüm", own_part: "Ana iş emri", own_part_text: "Ana iş emrindeki görevler", task: "Görev", handed: "Başka ajana aktarıldı", merging: "Birleştirme", merge_text: "Teslim edilen bölümler tek pakette toplanır.", parts_in: "bölüm geldi", result: "Sonuç", res_none: "Henüz hazır değil", res_ready: "Hazır, senin kontrolünü bekliyor", res_text: "Birleştirme bitince hazırlanan paket burada görünür.", merge_running: "Birleştiriliyor", merge_wait: "Sırasını bekliyor", merge_far: "Bölümler bekleniyor", merge_done: "Birleştirildi", no_split: "Görev dağılımı bekleniyor", details: "Ayrıntılar", close: "Kapat", parts: "bölüm", to_nexus: "NEXUS'a aktarıldı",
      rep_open: "Sonuç raporunu aç", rep_title: "Sonuç raporu", rep_hint: "Bir başlığa dokun, oku; kararını ve yorumunu hemen altına yaz. Her onay yalnızca kendi başlığı için geçerlidir.", rep_go: "Karar ve yorum alanına git", rep_tech: "Teknik ayrıntılar", rep_ask: "Onaylarsan şunu onaylamış olursun", rep_yours: "Yorumun ve kararın", rep_ph: "Yorumunu ya da kararını buraya yaz. Yalnızca onaylayacaksan boş bırakabilirsin.", rep_approve: "Onayla", rep_change: "Değişiklik istiyorum", rep_note: "Yalnızca yorum gönder", rep_send: "Gönder", replied: "Cevabın gönderildi", rep_see: "Raporun altındaki cevabına bakılacak", rep_all_ph: "Genel yorumunu ya da bütün kararlarını buraya yaz. Örnek: Karar 1: evet. Karar 3: SMS kalsın, gerisi olsun.", package: "Paket", rep_wait: "Kararını bekliyor", rep_old: "Rapor bu karardan sonra güncellendi.", decided: "karar verildi", d_approve: "Onaylandı", d_change: "Değişiklik istendi", d_note: "Yorum", res_decided: "Kararların kaydedildi",
      leg_run: "çalışıyor", leg_wait: "bekliyor", leg_done: "tamam", leg_bad: "takıldı ya da durdu", leg_off: "sırası gelmedi", flow_hint: "Ayrıntı için kutuya dokun.", pct_hint: "Yüzde, teslim edilen \"Bitti\" ölçütlerinden ve birleştirme adımından hesaplanır.", waiting: "Bekliyor"},
    en: {projects: "Projects", periodic: "Periodic Work", projects_sub: "Your work orders: their stage, who does what, and what came back.", periodic_sub: "Work that runs by itself on a fixed day and time. Times are Vancouver time and can shift by a few minutes.",
      now: "Working now", now_none: "No agent is working right now.", next_round: "Next start round for agents with a task", own_work: "own periodic work", read_at: "Read from GitHub", reload: "Refresh", halted_all: "Emergency stop is on; no agent is started.",
      phase: "Phase", phases: "Project phases", main_order: "Main work order", jobs: "jobs", agents: "agents", working: "working", criteria: "Done criteria", delivered_n: "delivered", crit_short: "criteria delivered", criteria_hint: "A criterion is ticked once the agent who owns it has delivered.",
      s1: "Assigning", s2: "In progress", s3: "Merging", s4: "Final check", done: "Done", cancelled: "Cancelled",
      st_running: "Working now", st_delivered: "Delivered", st_cancelled: "Cancelled", st_waiting: "Waiting for its turn", st_new: "Not started yet", st_stopped: "Stopped", st_limit: "Stuck, needs a check",
      next: "Next step", last: "Last note", own: "own list", read: "Read the agent's answer", notes: "NEXUS's plan and other notes", pack: "Finished package", order: "Full work order", updated: "updated", no_answer: "No answer yet.",
      unread: "The answers could not be read from GitHub just now. The panel will try again shortly.", empty: "No open work orders.", finished: "Recently finished", finished_sub: "Tap an item to read the answers.", loading: "Loading…", no_comments: "No agent answered on this item.", github: "View on GitHub",
      today: "Today", tomorrow: "Tomorrow", when: "When", does: "What it does", next_run: "Next", last_report: "Last report", never: "No report yet", hourly: "Hourly at :53", every: "Every", weekdays: "Every weekday", dispatcher: "Task dispatcher", dispatcher_role: "Automatic starter", meeting: "Meeting notes", meeting_role: "Prepared by NEXUS", run_now: "Working",
      col_project: "Project", col_state: "Status", col_progress: "Progress", col_owner: "Owner", col_time: "Time", col_job: "Job", col_period: "Schedule", col_next: "Time left", in_time: "left", elapsed: "so far", took: "taken", started: "Started", spent: "Time spent", left: "Time left", left_none: "no data for an estimate", next_start: "Next start round", completed: "complete", no_number: "no numbers yet",
      part: "Part", extra: "Extra part", own_part: "Main order", own_part_text: "Tasks in the main order", task: "Task", handed: "Handed to another agent", merging: "Merging", merge_text: "Delivered parts are put together in one package.", parts_in: "parts arrived", result: "Result", res_none: "Not ready yet", res_ready: "Ready, waiting for your check", res_text: "The finished package appears here once merging is done.", merge_running: "Merging now", merge_wait: "Waiting for its turn", merge_far: "Waiting for the parts", merge_done: "Merged", no_split: "Waiting for the assignment", details: "Details", close: "Close", parts: "parts", to_nexus: "Handed to NEXUS",
      rep_open: "Open the result report", rep_title: "Result report", rep_hint: "Tap a heading to read it; write your decision and comment right below it. Each approval covers its own heading only.", rep_go: "Go to decision and comment", rep_tech: "Technical details", rep_ask: "By approving you approve this", rep_yours: "Your comment and decision", rep_ph: "Write your comment or decision here. You may leave it empty if you only approve.", rep_approve: "Approve", rep_change: "I want changes", rep_note: "Send comment only", rep_send: "Send", replied: "Your answer was sent", rep_see: "See your answer under the report", rep_all_ph: "Write your general comment or all your decisions here. Example: Decision 1: yes. Decision 3: leave SMS out, do the rest.", package: "Package", rep_wait: "Waiting for your decision", rep_old: "The report was updated after this decision.", decided: "decided", d_approve: "Approved", d_change: "Changes requested", d_note: "Comment", res_decided: "Your decisions are saved",
      leg_run: "working", leg_wait: "waiting", leg_done: "done", leg_bad: "stuck or stopped", leg_off: "not reached yet", flow_hint: "Tap a box for details.", pct_hint: "The percentage counts the delivered \"done\" criteria and the merge step.", waiting: "Waiting"},
  };
  // Days: 0 = Sunday. Same times as agent_roster.ROSTER (tests/test_web_projects.py keeps them in step).
  const JOBS = [
    {id: "NEXUS", days: [1, 2, 3, 4, 5], at: "05:41", tr: "Bütün ajanların raporlarını okur, tek bir günlük durum özetinde birleştirir. Projelerde görevleri dağıtır, teslim edilen parçaları tek pakette toplar.", en: "Reads every agent's report and merges them into one daily brief. On projects it assigns the work and merges the parts into one package."},
    {id: "ATLAS", days: [5], at: "20:52", tr: "Sistemin genel yapısını, teknik borcu ve ajanların düzeltme paketlerini inceler; çelişen teknik bulguları çözer.", en: "Reviews the overall architecture, technical debt and the agents' fix packages; settles conflicting technical findings."},
    {id: "ALEX", days: [1], at: "21:13", tr: "Sunucu tarafını inceler: değişen kod, veritabanı, ödeme bağlantıları, hız ve hata riskleri.", en: "Reviews the server side: changed code, database, payment links, speed and error risks."},
    {id: "LEO", days: [2], at: "21:17", tr: "Web sitesini inceler: ana ekranlar, 10 dildeki eksik ya da yanlış yazılar, erişilebilirlik ve hız.", en: "Reviews the website: main screens, missing or wrong texts in 10 languages, accessibility and speed."},
    {id: "SHIELD", days: [3], at: "21:23", tr: "Güvenlik denetimi yapar: giriş, erişim yetkileri, kişisel veriler, dolandırıcılık riski ve belge doğrulama kuralları.", en: "Runs the security review: sign-in, access rights, personal data, fraud risk and document rules."},
    {id: "SCOUT", days: [4], at: "21:07", tr: "Bütün testleri çalıştırır, sonuçları sayar; kayıt, talep, teklif ve randevu yolundaki eksikleri bulur.", en: "Runs all tests and counts the results; finds gaps from sign-up to job request, quote and booking."},
    {id: "NOVA", days: [6], at: "10:19", tr: "Ürünü inceler: ev sahibi ve usta bugün ne yapabiliyor, ne eksik, rakipler ne sunuyor.", en: "Reviews the product: what homeowners and pros can do today, what is missing, what competitors offer."},
    {id: "LUNA", days: [4], at: "14:11", tr: "Ekranları kullanıcı gözüyle inceler: anlaşılırlık, tasarım tutarlılığı, kullanıcının vazgeçebileceği yerler.", en: "Reviews the screens as a user: clarity, design consistency, places where people give up."},
    {id: "ORION", days: [1], at: "14:37", tr: "AI özelliklerini inceler: ne hazır, ne kapalı, maliyeti ne, açmadan önce ne gerekli.", en: "Reviews the AI features: what is ready, what is off, what it costs, what is needed before switching on."},
    {id: "MAYA", days: [6], at: "15:13", tr: "Pazarlamayı inceler: rakipler, sitedeki metinlerin doğruluğu, Google'da bulunabilirlik, tanıtım kanalları.", en: "Reviews marketing: competitors, accuracy of public texts, findability on Google, channels."},
    {id: "MAX", days: [0], at: "14:29", tr: "Usta paketlerini ve satışı inceler: rakip paketler, ustanın neden ödeyeceği, karşılama adımları.", en: "Reviews pro plans and sales: competing plans, why a pro would pay, onboarding steps."},
    {id: "ARIA", days: [2], at: "14:23", tr: "Telefon uygulamasını inceler: ev sahibi ve usta modu, kamera, bildirimler, zayıf internette çalışma.", en: "Reviews the phone app: Home and Pro modes, camera, notifications, weak connections."},
    {id: "IRIS", days: [3], at: "14:47", tr: "Yayınları ve altyapıyı inceler: son yayınlar, Android ve iPhone sürümleri, servislerin kapasitesi, yedekler.", en: "Reviews releases and infrastructure: latest deploys, Android and iPhone builds, service capacity, backups."},
    {id: "FINN", days: [5], at: "13:41", tr: "Parayı inceler: paket geliri, vergi ve iade hesapları, aboneliklerimizin maliyeti, AI harcaması.", en: "Reviews the money: plan revenue, tax and refund calculations, our subscription costs, AI spending."},
    {id: "HUNTER", days: [3], at: "11:29", tr: "Usta kazanımını inceler: kayıttan ilk teklife kadar nerede vazgeçiyorlar, hangi kategori hazır, hangi kanal uygun.", en: "Reviews pro acquisition: where pros drop out before the first quote, which categories are ready, which channels fit."},
    {id: "meeting", days: [1], at: "10:07", tr: "Haftanın işlerini ve kararlarını PDF toplantı notu yapar, Yönetim Kurulu listesindeki adreslere e-postayla gönderir.", en: "Turns the week's work and decisions into a PDF and e-mails it to the Board list."},
    {id: "dispatcher", hourly: true, tr: "Yeni ya da yarım kalmış görevi olan ajanı başlatır. Bir ajan aynı iş için en çok 6 kez başlatılır.", en: "Starts the agents that have a new or unfinished task. An agent is started at most 6 times for the same task."},
  ];
  let ctx = null;  // {gh, repo, esc, md, mdInline, link, excerpt, labelsOf, lang, agents, role, fmtDate}
  const T = (k) => S[ctx.lang()][k];
  const E = (v) => ctx.esc(v);

  // ---------- reading the records ----------
  const CODE = /\b([A-Z]{2,6}-\d{3})(?:\/(\d+))?/;
  const CHECK = /^\s*[-*]\s*\[( |x|X)\]\s+(.+)$/;
  const isOrder = (issue, labels) => !issue.pull_request && !labels.some(l => l === "agent-report" || l === "hq-oneri") && (!labels.includes("karar") || labels.some(l => l.startsWith("agent:")));
  const named = (text) => ctx.agents.map(a => [a, (new RegExp(`(^|[^A-ZÇĞİÖŞÜa-z])${a}(?![A-ZÇĞİÖŞÜa-z])`).exec(text) || {index: -1}).index]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);

  // The agents' marker lines are dropped here; everything shown is still HTML-escaped by md().
  // One comment: who wrote it (agents all post through one account, so the first line tells) and what it is.
  function parseComment(c) {
    const body = String(c.body || ""), mark = /<!--\s*hq-(progress|limit|dispatch|package|claim|result|decision)(?::([A-Za-z]+))?(?::([a-z]+))?\s*-->/.exec(body);
    const text = body.split("\n").filter(l => !(l.trim().startsWith("<!--") && l.trim().endsWith("-->"))).join("\n").replace(/\n-{3,}\s*\n_Generated by \[Claude Code\][^\n]*\s*$/, "").trim(), first = text.split("\n").find(l => l.trim()) || "";
    const signed = /^\s*(#+\s|\*\*)/.test(first) ? named(first)[0] : null;
    const kind = mark ? mark[1] : "note";
    // Cem's own record: never an agent's answer, whatever names it mentions.
    if (kind === "decision") return {id: c.id, kind, agent: null, outcome: mark[2], target: mark[3], text, first, at: c.created_at, updated: c.updated_at || c.created_at, url: c.html_url};
    const agent = mark && mark[2] ? mark[2] : kind === "dispatch" ? named(first)[0] || null : kind === "package" || kind === "result" ? "NEXUS" : signed || null;
    return {id: c.id, kind, agent, text, first, at: c.created_at, updated: c.updated_at || c.created_at, url: c.html_url};
  }

  function criteriaOf(text) {
    const lines = String(text || "").split("\n"), start = lines.findIndex(l => /^#+.*bitti.*ölçüt/i.test(l)), out = [];
    if (start < 0) return out;
    for (const l of lines.slice(start + 1)) {
      if (/^#+\s/.test(l)) break;
      const m = CHECK.exec(l.replace(/\r$/, ""));
      if (m) out.push({text: m[2], checked: m[1] !== " "});
    }
    return out;
  }

  const nextStep = (text) => {
    const m = /(?:^|\n)[\s>*#-]*(?:Sıradaki adım|Sırada|Şimdi)\s*[:*]+[ \t]*\n*\s*([^\n]+)/.exec(text);
    return m ? m[1].trim() : "";
  };

  // The state of one order, from its labels and comments. `running`/`stopped` are sets of agent names.
  function readOrder(issue, comments, {running, stopped}) {
    const labels = ctx.labelsOf(issue), all = (comments || []).map(parseComment), closed = issue.state === "closed", cancelled = closed && issue.state_reason === "not_planned";
    const owing = labels.filter(l => l.startsWith("agent:")).map(l => l.slice(6).toUpperCase()).filter(a => ctx.agents.includes(a));
    const byAgent = (a) => all.filter(c => c.agent === a && c.kind !== "dispatch" && c.kind !== "limit" && c.kind !== "claim");
    const wrote = ctx.agents.filter(a => a !== "NEXUS" && byAgent(a).length);
    const owners = [...new Set([...owing, ...wrote])].map(agent => {
      const mine = byAgent(agent), own = mine.filter(c => c.kind === "progress").pop() || null, answer = mine.filter(c => c.kind !== "progress").pop() || null;
      const owes = owing.includes(agent), started = own || answer || all.some(c => c.kind === "dispatch" && c.agent === agent);
      const latest = [own, answer].filter(Boolean).sort((a, b) => a.updated < b.updated ? 1 : -1)[0] || null;
      // A later start clears an old "stuck" warning.
      const limit = all.filter(c => c.kind === "limit" && c.agent === agent).pop(), restarted = limit && all.some(c => c.kind === "dispatch" && c.agent === agent && c.at > limit.at);
      const state = (closed && !cancelled) || (!owes && answer) ? "delivered" : cancelled ? "cancelled" : stopped.has(agent) ? "stopped" : owes && running.has(agent) ? "running" : owes && limit && !restarted ? "limit" : started ? "waiting" : "new";
      const list = own ? own.text.split("\n").map(l => CHECK.exec(l.replace(/\r$/, ""))).filter(Boolean) : [];
      return {agent, state, latest, comments: mine, next: own && !closed && state !== "delivered" ? nextStep(own.text) : "", done: list.filter(m => m[1] !== " ").length, total: list.length};
    });
    const bracket = /^\[([^\]]*)\]/.exec(String(issue.title || "")), planned = bracket ? named(bracket[1]).filter(a => a !== "NEXUS") : [];
    const plan = all.filter(c => c.agent === "NEXUS" && criteriaOf(c.text).length).pop();
    const ready = labels.includes("kontrol-hazir"), fromBody = criteriaOf(issue.body), delivered = new Set(owners.filter(o => o.state === "delivered").map(o => o.agent));
    const criteria = (fromBody.length ? fromBody : plan ? criteriaOf(plan.text) : []).map(c => {
      const tail = /\(([^()]*)\)\s*$/.exec(c.text), inTail = tail ? named(tail[1]) : [], lead = named(c.text.split(/[\s,:]/)[0]);
      const who = inTail.length ? inTail : lead.length ? lead : owners.map(o => o.agent).filter(a => a !== "NEXUS");
      return {text: inTail.length ? c.text.slice(0, tail.index).trim() : c.text, who, done: (closed && !cancelled) || c.checked || (who.length > 0 && who.every(a => a === "NEXUS" ? ready : delivered.has(a)))};
    });
    const specialists = owing.filter(a => a !== "NEXUS");
    const stage = closed ? 5 : ready ? 4 : specialists.length ? 2 : owners.some(o => o.agent !== "NEXUS") ? 3 : 1;
    const shown = new Set(owners.flatMap(o => o.comments));
    const pack = all.filter(c => c.kind === "package").pop() || null;
    const report = all.filter(c => c.kind === "result").pop() || null;
    return {issue, number: issue.number, report, closed, cancelled, unread: comments === null, stage, owners, planned, criteria, pack, all,
            notes: all.filter(c => (c.kind === "note" || c.kind === "progress") && !shown.has(c) && c !== pack)};
  }

  // Phases written in the order itself ("Aşama 1: …"); the current one is the newest phase NEXUS plans for.
  function phasesOf(root) {
    const texts = [root.issue.body, ...root.all.map(c => c.text)].map(x => String(x || "")), found = new Map();
    for (const text of texts) for (const m of text.matchAll(/^\s*(?:[-*]\s*)?\**Aşama (\d)\**\s*:\s*\**\s*([^\n]{4,160})$/gm)) if (!found.has(Number(m[1]))) found.set(Number(m[1]), m[2].replace(/\*+/g, "").trim());
    const phases = [...found].sort((a, b) => a[0] - b[0]).map(([n, text]) => ({n, text}));
    const heads = root.all.filter(c => c.agent === "NEXUS" && c.kind !== "dispatch").map(c => /Aşama (\d)/.exec(c.first)).filter(Boolean);
    const start = /İş emri:\s*Aşama (\d)/i.exec(texts[0]);
    const current = heads.length ? Number(heads.pop()[1]) : start ? Number(start[1]) : null;
    return {phases, current};
  }

  const clean = (title) => String(title || "").replace(/^\[[^\]]*\]\s*/, "");
  function shortTitle(issue) {
    const title = clean(issue.title), rest = title.replace(CODE, "").replace(/^[\s:·—–-]+|[\s:·—–-]+$/g, "");
    return CODE.test(title) ? rest || title : title;
  }
  // "HIJEMBA — STR-001" says nothing: then the first plain line of the order's text is the name.
  function projectName(code, root) {
    if (!root) return code;
    const name = shortTitle(root.issue);
    if (!/^hijemba$/i.test(name)) return `${code} · ${name}`;
    const line = String(root.issue.body || "").split("\n").map(l => l.replace(/^#+\s*/, "").trim()).slice(1).find(l => l.length > 8 && l.length < 120 && !CODE.test(l) && !/[:.]/.test(l));
    return line ? `${code} · ${line}` : code;
  }

  // Groups orders into projects; closed parts of a project that is still open stay in it.
  function group(orders) {
    const map = new Map();
    for (const o of orders) {
      const m = CODE.exec(clean(o.issue.title)), key = m ? m[1] : `#${o.number}`;
      if (!map.has(key)) map.set(key, {key, code: m ? m[1] : null, root: null, parts: []});
      const p = map.get(key);
      if (m && !m[2] && !p.root) p.root = o; else p.parts.push({...o, part: m && m[2] ? Number(m[2]) : 99});
    }
    const list = [...map.values()].map(p => ({...p, parts: p.parts.sort((a, b) => a.part - b.part || b.number - a.number)})).filter(p => [p.root, ...p.parts].some(o => o && !o.closed));
    return list.sort((a, b) => (b.code ? 1 : 0) - (a.code ? 1 : 0) || Math.max(...[b.root, ...b.parts].filter(Boolean).map(o => o.number)) - Math.max(...[a.root, ...a.parts].filter(Boolean).map(o => o.number)));
  }

  // Comments of every open order. Unchanged answers cost nothing (ETag). null = could not be read.
  async function allComments(issue) {
    const out = [];
    for (let page = 1; page <= Math.ceil((issue.comments || 0) / 100); page++) out.push(...await ctx.gh(`repos/${ctx.repo}/issues/${issue.number}/comments?per_page=100&page=${page}`));
    return out;
  }

  async function collect(openIssues) {
    const open = openIssues.filter(i => isOrder(i, ctx.labelsOf(i)));
    const codes = new Set(open.map(i => (CODE.exec(clean(i.title)) || [])[1]).filter(Boolean));
    const closed = (await ctx.gh(`repos/${ctx.repo}/issues?state=closed&sort=updated&direction=desc&per_page=100`).catch(e => { if (e.rateLimited) throw e; return []; }))
      .filter(i => !i.pull_request && !ctx.labelsOf(i).some(l => ["agent-report", "hq-oneri", "karar"].includes(l)));
    const parts = closed.filter(i => codes.has((CODE.exec(clean(i.title)) || [])[1]));
    const orders = await Promise.all([...open, ...parts].map(async issue => ({issue, comments: await allComments(issue).catch(e => { if (e.rateLimited) throw e; return null; })})));
    const finished = closed.filter(i => i.state_reason !== "not_planned" && !parts.includes(i) && /^\[/.test(i.title || "")).sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at))).slice(0, 10);
    return {orders, finished};
  }

  // Same rule as the dispatcher: "calisiyor" counts while the report issue or a working note changed in the last 90 minutes.
  function stillRunning(agent, orders) {
    return orders.some(o => (o.comments || []).some(c => String(c.body || "").includes(`<!-- hq-progress:${agent} -->`) && Date.now() - Date.parse(c.updated_at || 0) <= RUNNING_MAX_MS));
  }

  // ---------- timetable ----------
  const wall = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric"}).formatToParts(new Date(ms)).map(x => [x.type, Number(x.value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);  // Vancouver's clock, written as if it were UTC
  };
  // Next run on Vancouver's clock: {in: days from today, day, at, order}.
  function nextRun(job, now = Date.now()) {
    const here = new Date(wall(now)), pad = (n) => String(n).padStart(2, "0");
    if (job.hourly) {
      const minutes = here.getUTCHours() * 60 + here.getUTCMinutes(), next = here.getUTCMinutes() < DISPATCH_MINUTE ? here.getUTCHours() : here.getUTCHours() + 1;
      return {in: next > 23 ? 1 : 0, day: (here.getUTCDay() + (next > 23 ? 1 : 0)) % 7, at: `${pad(next % 24)}:${DISPATCH_MINUTE}`, order: next * 60 + DISPATCH_MINUTE - minutes};
    }
    const [h, m] = job.at.split(":").map(Number), minutes = here.getUTCHours() * 60 + here.getUTCMinutes();
    for (let k = 0; k <= 7; k++) {
      const day = (here.getUTCDay() + k) % 7;
      if (job.days.includes(day) && (k > 0 || h * 60 + m > minutes)) return {in: k, day, at: job.at, order: k * 1440 + h * 60 + m - minutes};
    }
    return null;
  }
  const dayName = (day) => new Date(Date.UTC(2026, 0, 4 + day)).toLocaleDateString(ctx.lang() === "tr" ? "tr-TR" : "en-CA", {weekday: "long", timeZone: "UTC"});
  const nextText = (n) => `${n.in === 0 ? T("today") : n.in === 1 ? T("tomorrow") : dayName(n.day)} ${n.at}`;
  const whenText = (job) => job.hourly ? T("hourly") : job.days.length === 5 ? `${T("weekdays")} ${job.at}` : `${T("every")} ${dayName(job.days[0])} ${job.at}`;

  // ---------- drawing ----------
  const live = (d) => new Set(d.reports.filter(r => r.running).map(r => r.agent));
  function readAll(d) {
    const wf = d.workforce || {}, stopped = new Set(wf.emergency_stop ? ctx.agents : wf.stopped || []), running = live(d);
    return (d.projects.orders || []).map(o => readOrder(o.issue, o.comments, {running, stopped}));
  }

  function nowBox(d, orders) {
    const running = [...live(d)], halted = d.workforce && d.workforce.emergency_stop;
    const rows = running.map(a => {
      const on = orders.filter(o => o.owners.some(x => x.agent === a && x.state === "running"));
      return `<li><a class="chip on" href="#agent-${E(a)}">${E(a)}</a> <span>${on.length ? on.map(o => `<a href="#order-${o.number}">${E(o.part || CODE.test(clean(o.issue.title)) ? partName(o) : shortTitle(o.issue))}</a>`).join(" · ") : E(T("own_work"))}</span></li>`;
    }).join("");
    const owed = orders.some(o => o.owners.some(x => ["waiting", "new"].includes(x.state) && !o.closed));
    return `<div class="pjnow${running.length ? " on" : ""}"><p class="livebar${running.length ? " on" : ""}"><span class="dot"></span>${running.length ? `${E(T("now"))}: <strong>${running.length}/${ctx.agents.length}</strong>` : E(T("now_none"))}</p>` +
      (rows ? `<ul>${rows}</ul>` : "") + (halted ? `<p class="muted">${E(T("halted_all"))}</p>` : owed ? `<p class="muted">${E(T("next_round"))}: <strong>${E(nextRun({hourly: true}).at)}</strong></p>` : "") +
      `<p class="muted">${E(T("read_at"))}: ${E(ctx.fmtDate(ctx.readAt() || new Date()))} <button type="button" class="ghost" data-refresh>${E(T("reload"))}</button></p></div>`;
  }

  // The main order of a project carries the project's name; its own row is simply "Ana iş emri".
  const partName = (o) => { const m = CODE.exec(clean(o.issue.title)); return m && !m[2] ? `${m[1]} · ${T("main_order")}` : shortTitle(o.issue); };

  const BADGE = {running: "check-passing", delivered: "check-passing", waiting: "", new: "", cancelled: "", stopped: "check-failing", limit: "check-pending"};
  const steps = (stage) => `<ol class="pjsteps">${[1, 2, 3, 4].map(n => `<li class="${n < stage ? "past" : n === stage ? "on" : ""}"${n === stage ? ' aria-current="step"' : ""}><span>${E(T("s" + n))}</span></li>`).join("")}</ol>`;
  const commentHtml = (c) => `<div class="pjcomment"><small class="muted">${E(ctx.fmtDate(c.updated))}${c.agent ? ` · ${E(c.agent)}` : ""} · ${ctx.link(c.url, T("github"))}</small><div class="md">${ctx.md(c.text)}</div></div>`;
  const fold = (key, title, html) => `<details class="workmore" data-work="${E(key)}"><summary>${E(title)}</summary>${html}</details>`;

  // A short preview: without the title line, with list marks turned into readable signs.
  const preview = (text, size) => ctx.excerpt((/^#/.test(text) && text.replace(/^[^\n]*\n*/, "").trim() || text).replace(/^\s*[-*]\s*\[ \]\s*/gm, "○ ").replace(/^\s*[-*]\s*\[x\]\s*/gim, "✓ ").replace(/^\s*[-*]\s+/gm, "• "), size);

  function ownerRow(o, x) {
    const say = x.next ? [T("next"), x.next] : x.latest ? [T("last"), preview(x.latest.text, 220)] : null;
    return `<li class="pjowner ${x.state}"><div class="pjwho"><a class="chip${x.state === "running" ? " on" : ""}" href="#agent-${E(x.agent)}">${E(x.agent)}</a><span class="badge ${BADGE[x.state]}">${E(T("st_" + x.state))}</span>` +
      `${x.total ? `<span class="cnt">${x.done}/${x.total} ${E(T("own"))}</span>` : ""}${x.latest ? `<small class="muted">${E(ctx.fmtDate(x.latest.updated))} ${E(T("updated"))}</small>` : ""}</div>` +
      (say ? `<p><strong>${E(say[0])}:</strong> ${ctx.mdInline(say[1])}</p>` : o.unread ? "" : `<p class="muted">${E(T("no_answer"))}</p>`) +
      (x.comments.length ? fold(`${o.number}-${x.agent}`, T("read"), [...x.comments].reverse().map(commentHtml).join("")) : "") + "</li>";
  }

  function criteriaHtml(o) {
    if (!o.criteria.length) return "";
    const done = o.criteria.filter(c => c.done).length, all = o.criteria.length;
    return `<div class="pjcrit"><span>${E(T("criteria"))}: <strong>${done}/${all}</strong> ${E(T("delivered_n"))}</span><progress value="${done}" max="${all}">${done}/${all}</progress></div>` +
      `<details class="workmore" data-work="${o.number}-criteria"><summary>${E(T("criteria"))}</summary><ul class="pjlist">${o.criteria.map(c => `<li class="${c.done ? "done" : ""}">${c.done ? "✓" : "○"} ${ctx.mdInline(c.text)}${c.who.length ? ` <small class="muted">${E(c.who.join(", "))}</small>` : ""}</li>`).join("")}</ul><p class="muted">${E(T("criteria_hint"))}</p></details>`;
  }

  function orderCard(o, inProject) {
    const issue = o.issue, text = ctx.orderText(issue);
    return `<article class="prcard pjcard" id="order-${o.number}"><div class="prtop"><div><h3>${E(inProject ? partName(o) : shortTitle(issue))}</h3><small>#${o.number} · ${E(ctx.fmtDate(issue.created_at))} · ${ctx.link(issue.html_url, T("github"))}</small></div>` +
      `<span class="badge ${o.stage >= 4 && !o.cancelled ? "check-passing" : ""}">${E(o.closed ? T(o.cancelled ? "cancelled" : "done") : T("s" + o.stage))}</span></div>${o.closed ? "" : steps(o.stage)}` +
      (o.unread ? `<p class="notice">${E(T("unread"))}</p>` : "") + criteriaHtml(o) +
      (o.pack ? `<div class="pjpack"><h4>${E(T("pack"))}</h4><p>${ctx.mdInline(preview(o.pack.text, 400))}</p>${fold(`${o.number}-pack`, T("read"), commentHtml(o.pack))}</div>` : "") +
      (o.owners.length ? `<ul class="pjowners">${o.owners.map(x => ownerRow(o, x)).join("")}</ul>` : "") +
      (o.notes.length ? fold(`${o.number}-notes`, `${T("notes")} (${o.notes.length})`, o.notes.map(commentHtml).join("")) : "") +
      fold(`${o.number}-order`, T("order"), `<div class="md">${ctx.md(text)}</div>`) + "</article>";
  }

  // ---------- numbers ----------
  const span = (ms) => {
    if (!(ms >= 0)) return "";
    const tr = ctx.lang() === "tr", m = Math.round(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24), u = tr ? ["gün", "sa", "dk"] : ["d", "h", "min"];
    return d ? `${d} ${u[0]}${h % 24 ? ` ${h % 24} ${u[1]}` : ""}` : h ? `${h} ${u[1]}${m % 60 ? ` ${m % 60} ${u[2]}` : ""}` : `${m} ${u[2]}`;
  };
  const people = (o) => o.owners.filter(x => x.agent !== "NEXUS");
  // Delivered criteria; an order without written criteria counts its agents instead. null = cannot be known.
  function units(o) {
    if (o.unread) return null;
    if (o.criteria.length) return {done: o.criteria.filter(c => c.done).length, all: o.criteria.length};
    const who = people(o), all = Math.max(who.length, o.planned.length);
    return {done: who.filter(x => x.state === "delivered").length, all};
  }
  // Merging is one step of its own, unless the order already has a criterion for it.
  function percent(orders, merges) {
    const counted = orders.filter(x => !x.cancelled), extra = merges && !counted.some(o => o.criteria.some(c => c.who.join() === "NEXUS"));
    let done = extra && counted.every(o => o.stage >= 4) ? 1 : 0, all = extra ? 1 : 0;
    for (const o of counted) {
      const u = units(o);
      if (!u) return null;
      done += u.done; all += u.all;
    }
    return all ? Math.floor(done * 100 / all) : null;
  }
  const bar = (pct) => pct === null ? `<span class="muted">${E(T("no_number"))}</span>` : `<strong>%${pct}</strong><progress value="${pct}" max="100">%${pct}</progress>`;

  // ---------- flow ----------
  const LAMP = {running: "run", delivered: "ok", waiting: "wait", new: "wait", stopped: "bad", limit: "bad", cancelled: "off"};
  const lamp = (color, text) => `<span class="pjlamp ${color}">${E(text)}</span>`;
  const arrow = (on) => `<i class="pjarrow${on ? " on" : ""}" aria-hidden="true"></i>`;
  const boxState = (list) => ["running", "limit", "stopped"].find(s => list.some(x => x.state === s)) || (list.length && list.every(x => x.state === "delivered") ? "delivered" : list.length && list.every(x => x.state === "cancelled") ? "cancelled" : list.some(x => x.state !== "new") ? "waiting" : "new");
  const box = (key, color, label, title, body) => `<button type="button" class="pjbox ${color}" data-open="${E(key)}" aria-expanded="false"><small>${E(label)}</small><b>${E(title)}</b>${body}</button>`;
  const agentLamps = (list) => list.map(x => `<span class="pjagent"><em>${E(x.agent)}</em> ${lamp(LAMP[x.state], T("st_" + x.state))}</span>`).join("");

  function lane(o, key, label, title) {
    const all = people(o), first = o.planned.length ? all.filter(x => o.planned.includes(x.agent)) : all, later = all.filter(x => !first.includes(x));
    // Agents named in the title who have no label or answer yet are still to start.
    for (const agent of o.planned) if (!first.some(x => x.agent === agent)) first.push({agent, state: o.cancelled ? "cancelled" : o.closed ? "delivered" : "new"});
    const u = units(o), done = first.length && all.every(x => x.state === "delivered") && boxState(first) === "delivered", ends = all.map(x => x.latest && x.latest.updated).filter(Boolean).sort();
    const time = span((done ? Date.parse(ends[ends.length - 1] || o.issue.closed_at) : Date.now()) - Date.parse(o.issue.created_at));
    const body = agentLamps(first) + (o.unread ? "" : u.all ? `<span class="pjnum">${u.done}/${u.all}<progress value="${u.done}" max="${u.all}">${u.done}/${u.all}</progress></span>` : "") + (time && !o.cancelled ? `<span class="pjtime">${E(time)} ${E(T(done ? "took" : "elapsed"))}</span>` : "");
    const state = boxState(first);
    return `<div class="pjlane">${arrow(true)}${box(key, LAMP[state], label, title, body)}` +
      (later.length ? arrow(true) + box(key, LAMP[boxState(later)], T("handed"), later.map(x => x.agent).join(", "), agentLamps(later)) : "") + `${arrow(o.stage >= 3)}</div>`;
  }

  // One panel under the flow per box; the box's button opens it (see the click handler below).
  const panel = (key, title, html, anchor) => `<details class="pjdetail"${anchor ? ` id="${E(anchor)}"` : ""} data-work="${E(key)}"><summary>${E(title)} · ${E(T("close"))} ✕</summary>${html}</details>`;

  // ---------- result report ----------
  // What can be decided on: the combined report first, then each package. A decision counts only for the version it was
  // written under: a newer or edited report or package waits for a new one.
  function reportItems(orders) {
    const of = (o, c, target) => {
      const mine = o.all.filter(x => x.kind === "decision" && (x.target || "package") === target), last = mine.filter(x => x.outcome !== "note" && x.at >= c.updated).pop() || null;
      const [text, tech] = c.text.split(/^#+\s*Technical details[^\n]*$/im), ask = /^#+[^\n]*gereken[^\n]*onay[^\n]*\n+((?:\s*>[^\n]*\n?)+)/im.exec(c.text);
      return {o, c, target, mine, last, text: text.trim(), tech: (tech || "").trim(), ask: ask ? ask[1].split("\n").map(l => l.replace(/^\s*>\s?/, "").trim()).filter(Boolean).join(" ") : ""};
    };
    const reports = orders.filter(o => o.report).map(o => of(o, o.report, "result")), packs = orders.filter(o => o.pack).map(o => of(o, o.pack, "package"));
    // The report numbers the packages itself ("## Paket 1 … issues/281"): same numbers and order here.
    for (const part of reports.flatMap(x => x.text.split(/^#+\s+(?=Paket \d)/m).slice(1))) {
      const [, no, name] = /^Paket (\d+)[ \t]*:?[ \t]*([^\n]*)/.exec(part), at = /\/issues\/(\d+)/.exec(part), x = at && packs.find(k => k.o.number === Number(at[1]));
      if (x && !x.no) { x.no = Number(no); x.name = name.replace(/[*_`]/g, "").trim(); }
    }
    packs.sort((a, b) => (a.no || 99) - (b.no || 99));
    // With packages to decide on, the combined report takes text only: one button must never approve them all at once.
    const replied = packs.length > 0 && reports.some(x => x.mine.some(m => m.at >= x.c.updated));
    return [...reports.map(x => ({...x, textOnly: packs.length > 0})), ...packs.map(x => ({...x, replied}))];
  }
  const OUTCOME_LAMP = {approve: "ok", change: "bad"};
  const verdict = (x) => x.last ? lamp(OUTCOME_LAMP[x.last.outcome] || "wait", T("d_" + (x.last.outcome === "approve" ? "approve" : "change"))) : x.replied ? lamp("off", T("rep_see")) : lamp("wait", T("rep_wait"));

  function reportItem(id, p, x) {
    const key = `${id}-${x.o.number}-${x.target}`, about = x.target === "result" ? T("rep_title") : x.no ? `${T("package")} ${x.no}` : x.o === p.root ? T("own_part") : x.o.part && x.o.part !== 99 ? `${T("part")} ${x.o.part}` : T("task");
    const title = x.target === "result" ? projectName(p.code || shortTitle(x.o.issue), p.root) : x.name ? x.name : /^#/.test(x.text) ? x.text.split("\n")[0].replace(/^#+\s*/, "").replace(/^NİHAİ ÖNERİ:\s*/, "").replace(/[*_`]/g, "") : shortTitle(x.o.issue);
    const body = /^#/.test(x.text) ? x.text.replace(/^[^\n]*\n*/, "") : x.text;
    const records = x.mine.map(d => `<div class="pjcomment pjdec">${ctx.md(d.text)}${d.outcome !== "note" && d.at >= x.c.at && x.c.updated > d.at ? `<p class="muted">${E(T("rep_old"))}</p>` : ""}</div>`).join("");
    const label = x.target === "result" ? T("rep_title") : `${x.no ? `${T("package")} ${x.no} · ` : ""}#${x.o.number} · ${title}`, suggest = `${x.target}:${x.o.number}`;
    const form = ctx.viewer() ? ctx.suggestForm(suggest, label) :
      `<form class="decisionform" data-feedback="${E(`${x.o.number}:${x.target}`)}" data-version="${Number(x.c.id)}" data-updated="${E(x.c.updated)}" data-label="${E(label)}" data-ask="${E(x.ask)}">` +
      `<textarea name="note" rows="4" data-max="50000" placeholder="${E(T(x.textOnly ? "rep_all_ph" : "rep_ph"))}" aria-label="${E(T("rep_yours"))}"></textarea><div class="actions">${x.textOnly ? `<button class="primary" type="button" data-say="note">${E(T("rep_send"))}</button>` : `<button class="primary" type="button" data-say="approve">${E(T("rep_approve"))}</button>` +
      `<button class="danger" type="button" data-say="change">${E(T("rep_change"))}</button><button class="ghost" type="button" data-say="note">${E(T("rep_note"))}</button>`}</div></form>`;
    return `<details class="pjrep" data-work="${E(key)}"><summary><span><small>${E(about)} · #${x.o.number}</small><b>${E(title)}</b></span>${x.textOnly ? "" : verdict(x)}</summary><div class="pjread">` +
      `<p><button type="button" class="ghost" data-jump>${E(T("rep_go"))} ↓</button></p><div class="md">${ctx.md(body)}</div>${x.tech ? fold(key + "-tech", T("rep_tech"), `<div class="md">${ctx.md(x.tech)}</div>`) : ""}` +
      `<div class="pjsay"><h4>${E(T("rep_yours"))}</h4>${x.ask ? `<p class="muted">${E(T("rep_ask"))}:</p><blockquote>${ctx.mdInline(x.ask)}</blockquote>` : ""}${records}${ctx.suggestionHtml(suggest)}${form}</div></div></details>`;
  }

  function projectHtml(p) {
    const orders = [p.root, ...p.parts].filter(Boolean), open = orders.filter(o => !o.closed), id = "p-" + p.key.replace("#", "n"), key = (o) => `${id}-${o.number}`;
    const main = p.root || orders[0], single = !p.code, owners = open.flatMap(o => o.owners), nexus = owners.filter(x => x.agent === "NEXUS");
    const lead = named((/^\[([^\]]*)\]/.exec(String(main.issue.title || "")) || [])[1] || "")[0] || (p.code ? "NEXUS" : (main.owners[0] || {agent: "–"}).agent);
    const name = single ? shortTitle(main.issue) : projectName(p.code, p.root), ph = p.root ? phasesOf(p.root) : {phases: [], current: null}, cur = ph.phases.find(x => x.n === ph.current);
    const merges = !single || people(main).length > 1 || main.planned.length > 1 || nexus.length > 0 || !!main.pack, pct = percent(orders, merges);
    const ready = open.length > 0 && open.every(o => o.stage >= 4), stage = Math.min(...open.map(o => o.stage)), busy = new Set(owners.filter(x => x.state === "running").map(x => x.agent)), bad = owners.find(x => x.state === "limit" || x.state === "stopped");
    const items = reportItems(orders.filter(o => !o.cancelled)), asked = items.filter(x => !x.textOnly), settled = asked.filter(x => x.last).length, decidedText = `${settled}/${asked.length} ${T("decided")}`, allSettled = asked.length > 0 && settled === asked.length, replied = !allSettled && items.some(x => x.replied);
    const badges = (busy.size ? lamp("run", `${busy.size} ${T("agents")} ${T("working")}`) : "") + (bad ? lamp("bad", T("st_" + bad.state)) : "") + (ready ? (allSettled || replied ? lamp("ok", T(replied ? "replied" : "res_decided")) : lamp("wait", T("res_ready"))) : busy.size || bad ? "" : lamp("wait", `${T("s" + stage)} · ${T("waiting")}`));
    const start = Math.min(...orders.map(o => Date.parse(o.issue.created_at))), time = span(Date.now() - start);

    // The main order is a box of its own only when agents work directly on it.
    const live = orders.filter(o => o !== p.root || people(o).length || o.planned.length);
    const lanes = live.map(o => o === p.root ? lane(o, key(o), T("own_part"), T("own_part_text"))
      : single ? lane(o, key(o), T("task"), preview(ctx.orderText(o.issue), 110) || shortTitle(o.issue)) : lane(o, key(o), o.part === 99 ? T("extra") : `${T("part")} ${o.part}`, shortTitle(o.issue)));
    const counted = live.filter(o => !o.cancelled), arrived = counted.filter(o => o.stage >= 3).length, state = boxState(nexus);
    const merge = ready ? ["ok", "merge_done"] : state === "running" && arrived === counted.length ? ["run", "merge_running"] : ["limit", "stopped"].includes(state) ? ["bad", "st_" + state] : counted.length && arrived === counted.length ? ["wait", "merge_wait"] : ["off", "merge_far"];
    const mergeKey = id + "-merge", resultKey = id + "-result";
    const flow = `<div class="pjflow${lanes.length > 1 ? " many" : ""}"><div class="pjcol">${box(key(main), busy.size ? "run" : ready ? "ok" : "wait", T("col_project"), name, `<span class="pjagent"><em>${E(lead)}</em></span>`)}</div>` +
      `<div class="pjlanes">${lanes.join("") || `<div class="pjlane">${arrow(false)}<span class="pjbox off"><small>${E(T("s1"))}</small><b>${E(T("no_split"))}</b></span>${arrow(false)}</div>`}</div>` +
      (merges ? `<div class="pjcol">${box(mergeKey, merge[0], T("merging"), "NEXUS", lamp(merge[0], T(merge[1])) + (counted.length ? `<span class="pjnum">${arrived}/${counted.length} ${E(T("parts_in"))}</span>` : ""))}${arrow(ready)}</div>` : "") +
      `<div class="pjcol">${box(resultKey, allSettled || replied ? "ok" : ready || items.length ? "wait" : "off", T("result"), T(replied ? "replied" : ready && allSettled ? "res_decided" : ready ? "res_ready" : items.length ? "rep_title" : "res_none"), items.length ? `<span class="pjnum">${E(decidedText)}</span>` : "")}</div></div>`;
    const mergeHtml = `<p>${E(T("merge_text"))}</p><ul class="pjlist">${counted.map(o => `<li class="${o.stage >= 3 ? "done" : ""}">${o.stage >= 3 ? "✓" : "○"} <a href="#order-${o.number}">${E(o === p.root ? T("own_part") : o.part && o.part !== 99 ? `${T("part")} ${o.part}` : shortTitle(o.issue))}</a>: ${E(T(o.stage >= 4 ? "merge_done" : o.stage === 3 ? "to_nexus" : "s" + o.stage))}</li>`).join("")}</ul>`;
    const resultHtml = items.length ? `<p class="muted">${E(T("rep_hint"))}</p>${items.map(x => reportItem(id, p, x)).join("")}` : `<p>${E(T("res_text"))}</p>`;
    const crit = orders.filter(o => !o.cancelled).flatMap(o => o.criteria), facts = [
      pct === null ? "" : `<strong>%${pct}</strong> ${E(T("completed"))}`, crit.length ? `<strong>${crit.filter(c => c.done).length}/${crit.length}</strong> ${E(T("crit_short"))}` : "",
      single ? "" : `<strong>${live.length}</strong> ${E(T("parts"))}`, `<strong>${new Set(orders.flatMap(people).map(x => x.agent)).size}</strong> ${E(T("agents"))}, <strong>${busy.size}</strong> ${E(T("working"))}`,
      time ? `${E(T("spent"))}: <strong>${E(time)}</strong>` : "", `${E(T("left"))}: ${E(T("left_none"))}`,
      open.some(o => o.owners.some(x => x.state === "waiting" || x.state === "new")) ? `${E(T("next_start"))}: <strong>${E(span(nextRun({hourly: true}).order * 60000))}</strong> ${E(T("in_time"))}` : ""].filter(Boolean);

    return `<details class="pjrow" data-work="${E(id)}"><summary><span class="pjname"><b>${E(name)}</b>${ph.current ? `<small>${E(T("phase"))} ${ph.current}${ph.phases.length ? `/${ph.phases.length}` : ""}${cur ? `: ${E(cur.text)}` : ""}</small>` : single ? `<small>#${main.number}</small>` : ""}</span>` +
      `<span class="pjcell" data-label="${E(T("col_state"))}">${badges}</span><span class="pjcell pjpct" data-label="${E(T("col_progress"))}">${bar(pct)}</span><span class="pjcell" data-label="${E(T("col_owner"))}"><em>${E(lead)}</em></span><span class="pjcell" data-label="${E(T("col_time"))}">${time ? `${E(time)} ${E(T("elapsed"))}` : "–"}</span></summary>` +
      `<div class="pjopen">${items.length ? `<p><button type="button" class="primary pjgo" data-open="${E(resultKey)}">${E(T("rep_open"))} · ${E(decidedText)}</button></p>` : ""}<ul class="pjfacts">${facts.map(x => `<li>${x}</li>`).join("")}</ul>` +
      (ph.phases.length > 1 ? `<ol class="pjsteps phases" aria-label="${E(T("phases"))}">${ph.phases.map(x => `<li class="${x.n < ph.current ? "past" : x.n === ph.current ? "on" : ""}" title="${E(x.text)}"><span>${E(T("phase"))} ${x.n}</span></li>`).join("")}</ol>` : "") +
      flow + `<p class="pjlegend">${lamp("run", T("leg_run"))}${lamp("wait", T("leg_wait"))}${lamp("ok", T("leg_done"))}${lamp("bad", T("leg_bad"))}${lamp("off", T("leg_off"))}<span>${E(T("flow_hint"))} ${E(T("pct_hint"))}</span></p>` +
      orders.map(o => panel(key(o), single ? T("details") : partName(o), orderCard(o, !single))).join("") + (merges ? panel(mergeKey, T("merging"), mergeHtml) : "") + panel(resultKey, items.length ? T("rep_title") : T("result"), resultHtml, `report-${p.code || main.number}`) + "</div></details>";
  }
  const head = (keys, cls) => `<div class="pjhead ${cls}" aria-hidden="true">${keys.map(k => `<span>${E(T(k))}</span>`).join("")}</div>`;

  function projects(d) {
    const orders = readAll(d), list = group(orders), fin = d.projects.finished || [];
    return `<section class="panel openwork" id="projects"><h2 class="withcount">${E(T("projects"))}<span class="remain${count(d) ? " on" : ""}">${count(d)}</span></h2><p class="sub">${E(T("projects_sub"))}</p>` +
      nowBox(d, orders) + (list.length ? `<div class="pjtable">${head(["col_project", "col_state", "col_progress", "col_owner", "col_time"], "")}${list.map(projectHtml).join("")}</div>` : `<p class="muted">${E(T("empty"))}</p>`) + "</section>" +
      (fin.length ? `<section class="panel" id="finished-work"><h2>${E(T("finished"))}</h2><p class="muted">${E(T("finished_sub"))}</p>${fin.map(i => `<details class="pjfin" data-work="fin-${i.number}" data-answers="${i.number}" data-count="${Number(i.comments) || 0}"><summary>${E(clean(i.title))} <small class="muted">#${i.number} · ${E(ctx.fmtDate(i.closed_at))}</small></summary><div class="pjanswers">${E(T("loading"))}</div></details>`).join("")}</section>` : "");
  }
  // Rows of the list: orders with the same code are one project.
  const count = (d) => new Set((d.projects.orders || []).filter(o => o.issue.state !== "closed").map(o => (CODE.exec(clean(o.issue.title)) || [])[1] || o.issue.number)).size;

  function periodic(d) {
    const running = live(d), wf = d.workforce || {}, reports = Object.fromEntries(d.reports.map(r => [r.agent, r]));
    const cards = JOBS.map(job => ({job, next: nextRun(job)})).sort((a, b) => a.next.order - b.next.order).map(({job, next}) => {
      const agent = ctx.agents.includes(job.id), r = reports[job.id] || {}, name = agent ? job.id : T(job.id), role = agent ? ctx.role(job.id) : T(job.id + "_role");
      const halted = wf.emergency_stop || (wf.stopped || []).includes(job.id === "meeting" ? "NEXUS" : job.id);
      const on = agent && running.has(job.id), state = halted ? lamp("bad", T("st_stopped")) : on ? lamp("run", T("run_now")) : lamp("wait", T("waiting")), full = job[ctx.lang()], left = span(next.order * 60000);
      const last = !agent ? "" : r.body ? `<h4>${E(T("last_report"))} · ${E(ctx.fmtDate(r.last_report_at))}</h4><div class="md">${ctx.md(r.body)}</div><p>${ctx.link(r.last_report_url || r.issue_url, T("github"))}</p>` : `<p class="muted">${E(T("never"))}</p>`;
      return `<details class="pjrow job" data-work="job-${E(job.id)}"><summary><span class="pjname"><b>${E(full.split(/[:;.]/)[0])}</b></span><span class="pjcell" data-label="${E(T("col_owner"))}"><em>${E(name)}</em><small>${E(role)}</small></span><span class="pjcell" data-label="${E(T("col_period"))}">${E(whenText(job))}</span>` +
        `<span class="pjcell" data-label="${E(T("col_state"))}">${state}</span><span class="pjcell" data-label="${E(T("col_next"))}">${halted ? "–" : `<strong>${E(left)}</strong><small>${E(nextText(next))}</small>`}</span></summary><div class="pjopen"><p>${E(full)}</p>${last}</div></details>`;
    }).join("");
    return `<section class="panel" id="periodic"><h2 class="withcount">${E(T("periodic"))}<span class="remain">${JOBS.length}</span></h2><p class="muted">${E(T("periodic_sub"))}</p><div class="pjtable">${head(["col_job", "col_owner", "col_period", "col_state", "col_next"], "job")}${cards}</div></section>`;
  }

  // A box opens its panel under the flow, one at a time; aria-expanded also follows a repaint that reopens a panel.
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest && ev.target.closest("button[data-open]"), jump = ev.target.closest && ev.target.closest("button[data-jump]"), shut = ev.target.closest && ev.target.closest(".pjdetail > summary");
    if (jump) jump.closest(".pjread").querySelector(".pjsay").scrollIntoView({block: "start"});
    if (shut) {  // closing a panel goes back to its box
      const from = [...shut.closest(".pjopen").querySelectorAll(".pjbox[data-open]")].reverse().find(x => x.dataset.open === shut.parentElement.dataset.work);
      if (from) from.scrollIntoView({block: "center"});
    }
    if (!b) return;
    const all = [...b.closest(".pjopen").querySelectorAll(":scope > .pjdetail")], mine = all.find(x => x.dataset.work === b.dataset.open);
    all.forEach(x => { x.open = x === mine && !x.open; });
    if (mine && mine.open) mine.scrollIntoView({block: "start"});
  });
  document.addEventListener("toggle", (ev) => {
    const el = ev.target;
    if (el.matches && el.matches(".pjdetail")) el.parentElement.querySelectorAll(".pjbox[data-open]").forEach(b => { if (b.dataset.open === el.dataset.work) b.setAttribute("aria-expanded", String(el.open)); });
  }, true);

  // Answers on a finished order are fetched only when someone opens it.
  document.addEventListener("toggle", async (ev) => {
    const el = ev.target;
    if (!ctx || !el || !el.open || !el.dataset || !el.dataset.answers || el.dataset.loaded) return;
    el.dataset.loaded = "1";
    const box = el.querySelector(".pjanswers"), number = Number(el.dataset.answers);
    try {
      const all = (await allComments({number, comments: Number(el.dataset.count)})).map(parseComment).filter(c => !["dispatch", "claim", "limit"].includes(c.kind));
      box.innerHTML = all.length ? all.reverse().map(commentHtml).join("") : `<p class="muted">${E(T("no_comments"))}</p>`;
    } catch (_) { delete el.dataset.loaded; box.textContent = T("unread"); }
  }, true);

  window.HQ_PROJECTS = {
    use: (c) => { ctx = c; }, collect, stillRunning, count, projects, periodic, jobs: JOBS.length, title: (id) => T(id),
    _test: {S, JOBS, parseComment, criteriaOf, readOrder, phasesOf, group, projectName, nextRun, nextStep, isOrder, percent, span, reportItems},
  };
})();
