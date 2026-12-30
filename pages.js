/* HiJemba HQ web panel: pages moved here from the admin panel (Cem, 2026-12-24): business report, site traffic, deploy.
 *
 * Same look and same rules as services.js: one page per heading, big numbers and charts, few words. The admin agent on
 * Cem's computer builds three small summaries (numbers only, no names, addresses or keys) and pushes them to the private
 * repo's branch hq-services: report.json, traffic.json, deploy.json. A refresh or a deploy is a request on hq-data that
 * the agent picks up within seconds. A deploy also needs the deploy PIN, which is set on the computer only and leaves
 * this page encrypted, tied to one request. Styles that depend on data go through SVG (the CSP forbids style="").
 */
(() => {
  "use strict";
  const REPO = "HiJemba/hijemba-hq", BRANCH = "hq-services", REQUEST = "services-request.json", WAIT_MS = {refresh: 240000, deploy: 90000, send: 240000, backup: 420000};
  const PAGES = {
    report: ["report", "rep-home", "rep-pro", "rep-subs", "rep-revenue", "rep-cats", "rep-flow"],
    traffic: ["traffic", "trf-pages", "trf-places", "trf-tech", "trf-health"],
    deploy: ["dep-cloud", "dep-test", "dep-pc", "dep-history"], // #deploy opens the first one
  };
  const S = {
    tr: {report: "Ticari Rapor", traffic: "Site Trafiği", deploy: "Deploy",
      "tab-report": "Özet", "tab-rep-home": "Homeowner", "tab-rep-pro": "Pro'lar", "tab-rep-subs": "Aboneler", "tab-rep-revenue": "Ciro", "tab-rep-cats": "Kategoriler", "tab-rep-flow": "Talep, teklif, iş",
      "tab-traffic": "Ziyaretçi", "tab-trf-pages": "Sayfalar", "tab-trf-places": "Ülkeler", "tab-trf-tech": "Cihazlar", "tab-trf-health": "Hız ve hata", "tab-dep-cloud": "GitHub'dan yayın", "tab-dep-test": "Deneme alanı", "tab-dep-pc": "Bilgisayardan yayın", "tab-dep-history": "Bilgisayar geçmişi",
      refresh: "Yenile", refreshing: "Yenileniyor…", updated: "Güncellendi", nodata: "Bilgisayardaki ajan bu sayfayı henüz göndermedi. Birkaç dakika sonra gelir.", offline: "Bilgisayar kapalı; son bilinen durum gösteriliyor.", nopick: "Bilgisayar cevap vermedi. Bilgisayar açık mı?", failed: "İstek gönderilemedi", refreshed: "Güncel ✓", notfresh: "Yenilenemedi, eski rakamlar duruyor.", stale: "Son yenileme başarısız oldu; bu rakamlar eski olabilir.",
      week: "7 gün", year: "12 ay", this_week: "bu hafta", today: "bugün", total: "Toplam", none: "Henüz yok", hidden: "test ve kurucu hesabı sayılmıyor", testmoney: "Stripe test modunda. Test parası gerçek para değildir ve ciroya eklenmez.", test_box: "Test parası", test_sub: "gerçek para değil", test_balance: "Stripe test bakiyesi",
      homes: "Homeowner", pros: "Pro", newusers: "Yeni kayıtlar", active: "Aktif hesap", email_ok: "E-postası onaylı", phone_ok: "Telefonu onaylı", asking: "Talep açan", repeat: "Birden çok talep açan", hired: "Pro tutan", lastweek: "geçen hafta",
      available: "İşe açık", services: "Hizmet seçmiş", quoting: "Teklif veren", didjob: "İş bitiren", verified: "Belgesi onaylı", rating: "Ortalama puan", docs: "Belgeler", steps: "Nereye kadar geldiler",
      p_free: "Ücretsiz", p_growth: "Silver", p_pro: "Platinum", paid_subs: "Ücretli abone", plan_split: "Paket dağılımı", cancelling: "İptal edecek", new_paid: "Yeni ücretli", src_stripe: "Karttan", src_apple: "App Store", src_google: "Google Play", source: "Nereden ödüyorlar",
      revenue: "Ciromuz", commission: "Komisyon", packages: "Paket satışı", collected: "Müşteriden tahsilat", balance: "Stripe bakiyesi", refunded: "İade", waiting: "Ödeme bekleyen iş", rev_by: "Ciro: komisyon ve paket", col_by: "Müşterilerden tahsil edilen", net: "vergi hariç",
      cats_pro: "Pro sayısı", cats_jobs: "Talep sayısı", cats_pick: "Kategoriye dokun, altı açılsın", subs_none: "Bu kategoride pro ya da talep yok.", nopro: "Pro'su olmayan kategori", gap: "Talep var, pro yok",
      f_jobs: "Talep", unpriced: "talebin fiyatı yok", quote_avg: "ortalama teklif", worth_how: "Talep formunda fiyat sorulmuyor. Tutar işin fiyatından gelir; iş yoksa kabul edilen tekliften, o da yoksa en düşük tekliften. Aynı talebin teklifleri toplanmaz.", f_quoted: "Teklif alan", f_accepted: "Kabul edilen", f_booked: "İşe dönüşen", f_done: "Tamamlanan", f_reviewed: "Yorum alan", funnel: "Talepten yoruma", quotes: "Teklif", perjob: "Talep başına teklif", quote_sum: "Teklif tutarı", done_sum: "Biten iş tutarı", jobs_new: "Yeni talep ve teklif", job_state: "Taleplerin durumu", book_state: "İşlerin durumu", stars: "Yorum yıldızları",
      visitors: "Ziyaretçi", sessions: "Oturum", views: "Sayfa görüntüleme", perses: "Oturum başına sayfa", stay: "Ortanca kalış", bounce: "Tek sayfada çıkan", d1: "24 saat", d7: "7 gün", d30: "30 gün", by_month: "Ay ay", top_pages: "En çok açılan sayfalar", countries: "Hangi ülkeden", c_tap: "Ülkeye dokun: şehirler, süreler ve gezilen sayfalar açılır.", visits: "Ziyaret", visit_n: "ziyareti", t_total: "Toplam süre", t_mid: "Ortanca süre", people: "Ziyaretçi", cities: "Şehirler", city_n: "şehir", v_visits: "Ziyaretler", v_pages: "Sayfalar", v_hours: "Saatler", all_cities: "Bütün şehirler", by_page: "Hangi sayfada ne kadar kaldılar", when: "Ne zaman geldiler", visit_list: "Ziyaretler tek tek", more: "Daha fazla göster", back: "Ülkeler", nocity: "Şehir bilinmiyor", short: "kısa bakış", since: "Listedeki ilk ziyaret:", hour: "sa", devices: "Cihaz", browsers: "Tarayıcı", oses: "İşletim sistemi", platforms: "Nereden giriyorlar", speed: "Açılış hızı", sp_ok: "Hızlı", sp_mid: "Orta", sp_bad: "Yavaş", js: "Sayfa hatası", http: "Reddedilen istek", errors: "En çok görülen hatalar", noerr: "Hata yok", cut: "Çok fazla kayıt var; en yoğun günler eksik sayılmış olabilir.", sec: "sn", min: "dk", nosite: "Bu sitenin verisi okunamadı.",
      bk: "Bilgisayara yedekle", bk_go: "Yedekle", bk_busy: "Yedekleniyor…", bk_say: "Ana kopya GitHub'da. Bu düğme son halini bilgisayardaki klasörlere indirir; yayın yapmaz.", bk_when: "Son yedek", bk_never: "Henüz yedek alınmadı", bk_done: "Bilgisayara yedeklendi ✓", bk_new: "yenilik indirildi", bk_same: "Zaten güncel", bk_local: "Bilgisayarda GitHub'a gönderilmemiş değişiklik var; dokunulmadı", bk_net: "GitHub'a ulaşılamadı", bk_branch: "Klasör ana dalda değil; dokunulmadı", e_backup_failed: "Yedek tamamlanmadı; ayrıntı aşağıda.", samples: "ölçüm", self: "Kendi ziyaretlerin de sayılır.",
      inapp: "Uygulama içinden", mobile: "Telefon", desktop: "Bilgisayar", tablet: "Tablet", web: "Tarayıcı", ios: "iPhone uygulaması", android: "Android uygulaması", unknown: "Bilinmiyor", others: "Diğer",
      d_ok: "Her şey yayında", d_warn: "adımda bekleyen var", d_fail: "adımda sorun var", d_busy: "Deploy sürüyor", pc_off: "Bilgisayar kapalı", in_order: "adım yayında", server: "Sunucu sağlıklı", server_bad: "Sunucu sağlığı", start: "Başlat", start_step: "Bu adımı başlat", pin: "Deploy şifresi", pin_note: "Şifre şifreli gider, kaydedilmez. Bilgisayarın açık olması gerekir.", pin_none: "Telefondan başlatma kapalı. Açmak için bilgisayardaki HiJemba Kasa penceresinde \"Yayın PIN'i\" bölümünden bir şifre belirle.", pin_locked: "5 yanlış denemeden sonra kilitlendi. Bilgisayardaki HiJemba Kasa penceresinden yeni şifre belirle.", pin_bad: "Şifre 6 ile 12 arası rakamdır.", close: "Kapat", open: "Hesabı aç", started: "Başlatıldı ✓", sending: "Bilgisayara iletiliyor…", mig_note: "Bekleyen veritabanı değişikliği varsa bilgisayar ekranında 5 dakika onay bekler; onay gelmezse uygulanmadan atlanır.", d_when: "Son yayın", ran: "Son çalıştırma", version: "Sürüm", readonly: "Deploy'u yalnız yönetici başlatabilir.", by_day: "Gün gün adım sayısı", good: "Başarılı", bad: "Hatalı", last_runs: "Son çalışanlar",
      e_wrong: "Şifre yanlış.", e_locked: "Kilitlendi: 5 yanlış deneme.", e_none: "Bilgisayarda deploy şifresi yok.", e_stale: "İstek süresi geçti, yeniden dene. Telefonun saati doğru mu?", e_unreadable: "İstek okunamadı, yeniden dene.", e_running: "Bu adım zaten çalışıyor.", e_start_failed: "Başlatılamadı.", e_unknown: "Bilinmeyen istek.",
      ship: "Gönder, test et, yayınla", ship_send: "GitHub'a gönder", ship_test: "Otomatik testler", ship_db: "Bekleyen veritabanı değişikliğini de uygula", ship_note: "Değişen dosyalar GitHub'a gider ve test edilir. Testler geçerse yayın kendiliğinden başlar: veritabanı, sunucu, site, iPhone, Android. Test geçmezse hiçbir şey yayınlanmaz.", ship_keep: "\"Başladı\" yazana kadar sayfayı açık tut.", ship_sending: "Dosyalar bilgisayardan GitHub'a gönderiliyor…", ship_starting: "Gönderildi ✓ Yayın isteği iletiliyor…", ship_started: "Başladı ✓ Testler geçince yayın kendiliğinden sürer. Bu sayfayı kapatabilirsin.", ship_failed: "Dosyalar gönderildi, yayın başlatılamadı", ship_busy: "Süren bir yayın var; bitince yeniden başlatılabilir.", ship_none: "Gönderilecek değişiklik yok", ship_files: "dosya gönderilmeyi bekliyor", ship_commits: "kayıt gönderilmeyi bekliyor", ship_last: "Son gönderme", ship_sent: "dosya gönderildi", ship_same: "Değişiklik yoktu", ship_ready: "Gönderilmedi", ship_stopped: "Yayın başlamadı", ship_testing: "Testler sürüyor, geçerse yayın başlar",
      t_ok: "Testler geçti", t_busy: "Testler sürüyor", t_fail: "Testler geçmedi; bu kod yayınlanmaz", t_unknown: "Test sonucu okunamadı", d_wait: "adımda yayınlanmamış değişiklik var", one: "Adımları bilgisayardan tek tek çalıştır", one_say: "Eski yol. Tek düğme çalışmazsa ya da yalnız bir adım gerekiyorsa kullanılır. Bu adımlar test sonucunu beklemez.",
      e_sent: "Gönderildi", e_send_conflict: "Aynı dosya hem bilgisayarda hem GitHub'da değişmiş. Hiçbir şey gönderilmedi.", e_send_net: "Bilgisayar GitHub'a ulaşamadı. Hiçbir şey gönderilmedi.", e_send_push: "GitHub gönderilen dosyaları kabul etmedi. Yeniden dene.", e_send_branch: "Klasör ana dalda değil. Hiçbir şey gönderilmedi.", e_send_half: "Klasörde yarım kalmış bir birleştirme var. Hiçbir şey gönderilmedi.", e_send_secret: "Yeni dosyalar arasında anahtar ya da parola dosyası var. Hiçbir şey gönderilmedi.", e_send_commit: "Değişiklikler kaydedilemedi. Hiçbir şey gönderilmedi.",
      c_current: "Güncel", c_cloud: "GitHub'dan yayınlandı", c_run_failed: "Son çalıştırma hatalı bitti", c_skipped: "Atlandı", c_unread: "Durum okunamadı", c_not_pushed: "GitHub'a gönderilmemiş", c_new_code: "Yayınlanmamış yeni kod var", c_after_site: "S3 adımını bekliyor", c_rolling: "Sunucu yeni sürüme geçiyor", c_ver_live: "Yayında", c_ver_wait: "Yazıldı, S3 adımını bekliyor", ver_name: "Yeni sürüm adı", ver_write: "Yaz", ver_bad: "Yalnız harf, rakam, nokta, tire ve alt çizgi; en çok 64 karakter.", ver_done: "Yazıldı ✓", ver_note: "Sonra sırayla GitHub Frontend ve S3 adımları.", c_dirty: "gönderilmemiş dosya", c_mig_local: "bekleyen veritabanı değişikliği", c_mig_remote: "bilgisayarda olmayan değişiklik", c_fn_changed: "Yüklenmemiş fonksiyon var", c_old_version: "Sunucuda eski sürüm", c_health: "Sunucu sağlığı iyi değil", c_build_failed: "Derleme hatalı bitti", c_building: "Derleniyor", c_play_old: "Mağazada eski sürüm", c_play_wait: "Mağazada onay bekliyor", c_cleaning: "Temizleniyor", c_no_run: "Kayıt yok", c_not_seen: "Henüz yansımadı", c_running: "Çalışıyor",
      s_ok: "Güncel", s_warn: "Dikkat", s_fail: "Sorun var", s_busy: "Çalışıyor", s_unknown: "Bilinmiyor",
      frontendVersion: "Frontend version", gitBackend: "GitHub Backend", gitFrontend: "GitHub Frontend", supabase: "Supabase Migration / Functions", awsEb: "Backend Elastic Beanstalk", frontendS3: "Frontend ZIP → S3", cfInvalidate: "CloudFront Invalidation", codemagic: "Codemagic iOS Build", androidDeploy: "Android Deploy", tuncderman: "tuncderman.com",
      st_open: "Açık", st_quoted: "Teklif aldı", st_booked: "İşe dönüştü", st_cancelled: "İptal", st_completed: "Tamamlandı", st_confirmed: "Onaylı", st_in_progress: "Sürüyor", st_pending: "Bekliyor", st_expired: "Süresi doldu", st_approved: "Onaylı", st_rejected: "Reddedildi", st_disputed: "Anlaşmazlık", st_closed: "Kapandı", st_draft: "Taslak"},
    en: {report: "Business Report", traffic: "Site Traffic", deploy: "Deploy",
      "tab-report": "Summary", "tab-rep-home": "Homeowners", "tab-rep-pro": "Pros", "tab-rep-subs": "Subscribers", "tab-rep-revenue": "Revenue", "tab-rep-cats": "Categories", "tab-rep-flow": "Jobs and quotes",
      "tab-traffic": "Visitors", "tab-trf-pages": "Pages", "tab-trf-places": "Countries", "tab-trf-tech": "Devices", "tab-trf-health": "Speed, errors", "tab-dep-cloud": "From GitHub", "tab-dep-test": "Test area", "tab-dep-pc": "From the computer", "tab-dep-history": "Computer history",
      refresh: "Refresh", refreshing: "Refreshing…", updated: "Updated", nodata: "The agent on the computer has not sent this page yet. It comes in a few minutes.", offline: "The computer is off; this is the last known state.", nopick: "The computer did not answer. Is it switched on?", failed: "Could not send the request", refreshed: "Up to date ✓", notfresh: "Could not refresh; these are the older numbers.", stale: "The last refresh failed; these numbers may be old.",
      week: "7 days", year: "12 months", this_week: "this week", today: "today", total: "Total", none: "None yet", hidden: "test and founder accounts left out", testmoney: "Stripe is in test mode. Test money is not real and is not added to revenue.", test_box: "Test money", test_sub: "not real money", test_balance: "Stripe test balance",
      homes: "Homeowner", pros: "Pro", newusers: "New sign-ups", active: "Active account", email_ok: "Email confirmed", phone_ok: "Phone confirmed", asking: "Posted a job", repeat: "Posted more than one", hired: "Hired a pro", lastweek: "last week",
      available: "Open to work", services: "Picked services", quoting: "Sent a quote", didjob: "Finished a job", verified: "Document approved", rating: "Average rating", docs: "Documents", steps: "How far they got",
      p_free: "Free", p_growth: "Silver", p_pro: "Platinum", paid_subs: "Paying subscribers", plan_split: "Plans", cancelling: "Will cancel", new_paid: "New paying", src_stripe: "By card", src_apple: "App Store", src_google: "Google Play", source: "Where they pay",
      revenue: "Our revenue", commission: "Commission", packages: "Plan sales", collected: "Collected from customers", balance: "Stripe balance", refunded: "Refunded", waiting: "Jobs awaiting payment", rev_by: "Revenue: commission and plans", col_by: "Collected from customers", net: "before tax",
      cats_pro: "Pros", cats_jobs: "Jobs", cats_pick: "Tap a category to open it", subs_none: "No pros or jobs in this category.", nopro: "Categories without a pro", gap: "Jobs but no pro",
      f_jobs: "Jobs", unpriced: "without a price", quote_avg: "average quote", worth_how: "The job form asks for no price. The amount is the booking price; without a booking the accepted quote, otherwise the lowest quote. Quotes for the same job are never added up.", f_quoted: "Got a quote", f_accepted: "Accepted", f_booked: "Booked", f_done: "Completed", f_reviewed: "Reviewed", funnel: "From job to review", quotes: "Quotes", perjob: "Quotes per job", quote_sum: "Quoted amount", done_sum: "Completed amount", jobs_new: "New jobs and quotes", job_state: "Job states", book_state: "Booking states", stars: "Review stars",
      visitors: "Visitors", sessions: "Sessions", views: "Page views", perses: "Pages per session", stay: "Median stay", bounce: "Left after one page", d1: "24 hours", d7: "7 days", d30: "30 days", by_month: "By month", top_pages: "Most opened pages", countries: "Countries", c_tap: "Tap a country for its cities, times and visited pages.", visits: "Visits", visit_n: "visit", t_total: "Total time", t_mid: "Median time", people: "Visitors", cities: "Cities", city_n: "cities", v_visits: "Visits", v_pages: "Pages", v_hours: "Hours", all_cities: "All cities", by_page: "Time spent on each page", when: "When they came", visit_list: "Visit by visit", more: "Show more", back: "Countries", nocity: "City unknown", short: "quick look", since: "First visit in the list:", hour: "h", devices: "Device", browsers: "Browser", oses: "Operating system", platforms: "Where they come in", speed: "Load speed", sp_ok: "Fast", sp_mid: "Fair", sp_bad: "Slow", js: "Page errors", http: "Refused requests", errors: "Most common errors", noerr: "No errors", cut: "Very many records; the busiest days may be undercounted.", sec: "s", min: "min", bk: "Back up to the computer", bk_go: "Back up", bk_busy: "Backing up…", bk_say: "GitHub holds the main copy. This button downloads its latest state to the folders on the computer; it deploys nothing.", bk_when: "Last backup", bk_never: "No backup yet", bk_done: "Backed up to the computer ✓", bk_new: "updates downloaded", bk_same: "Already up to date", bk_local: "The computer has changes that are not on GitHub; left untouched", bk_net: "GitHub could not be reached", bk_branch: "The folder is not on the main branch; left untouched", e_backup_failed: "The backup is not complete; details below.",
      nosite: "This site's data could not be read.", samples: "samples", self: "Your own visits count too.",
      inapp: "Inside an app", mobile: "Phone", desktop: "Computer", tablet: "Tablet", web: "Browser", ios: "iPhone app", android: "Android app", unknown: "Unknown", others: "Other",
      d_ok: "Everything is live", d_warn: "steps waiting", d_fail: "steps with a problem", d_busy: "Deploy running", pc_off: "Computer off", in_order: "steps live", server: "Server healthy", server_bad: "Server health", start: "Start", start_step: "Start this step", pin: "Deploy PIN", pin_note: "The PIN is sent encrypted and not stored. The computer must be on.", pin_none: "Starting from the phone is off. To allow it, set a PIN under \"Yayın PIN'i\" in the HiJemba Kasa window on the computer.", pin_locked: "Locked after 5 wrong tries. Set a new PIN in the HiJemba Kasa window on the computer.", pin_bad: "The PIN is 6 to 12 digits.", close: "Close", open: "Open account", started: "Started ✓", sending: "Sending to the computer…", mig_note: "If a database change is waiting, the computer waits 5 minutes for approval on its screen; without it the change is skipped.", d_when: "Last live", ran: "Last run", version: "Version", readonly: "Only the owner can start a deploy.", by_day: "Steps per day", good: "Succeeded", bad: "Failed", last_runs: "Last runs",
      e_wrong: "Wrong PIN.", e_locked: "Locked: 5 wrong tries.", e_none: "There is no deploy PIN on the computer.", e_stale: "The request expired, try again. Is this device's clock right?", e_unreadable: "The request could not be read, try again.", e_running: "This step is already running.", e_start_failed: "Could not start.", e_unknown: "Unknown request.",
      ship: "Send, test, deploy", ship_send: "Computer to GitHub", ship_test: "Automatic tests", ship_db: "Also apply waiting database changes", ship_note: "Changed files go to GitHub and are tested. If the tests pass, the deploy starts by itself: database, server, site, iPhone, Android. If a test fails, nothing is deployed.", ship_keep: "Keep the page open until it says \"Started\".", ship_sending: "Sending the files from the computer to GitHub…", ship_starting: "Sent ✓ Asking GitHub to deploy…", ship_started: "Started ✓ The deploy goes on by itself once the tests pass. You can close this page.", ship_failed: "The files were sent, but the deploy could not start", ship_busy: "A deploy is running; start again when it ends.", ship_none: "Nothing to send", ship_files: "files waiting to be sent", ship_commits: "commits waiting to be sent", ship_last: "Last sent", ship_sent: "files sent", ship_same: "No changes", ship_ready: "Not sent", ship_stopped: "The deploy did not start", ship_testing: "Tests running; the deploy starts if they pass",
      t_ok: "Tests passed", t_busy: "Tests running", t_fail: "Tests failed; this code is not deployed", t_unknown: "Could not read the test result", d_wait: "steps with changes not live yet", one: "Run single steps on the computer", one_say: "The older way. Use it if the single button does not work or only one step is needed. These steps do not wait for the tests.",
      e_sent: "Sent", e_send_conflict: "The same file changed on the computer and on GitHub. Nothing was sent.", e_send_net: "The computer could not reach GitHub. Nothing was sent.", e_send_push: "GitHub did not accept the files. Try again.", e_send_branch: "The folder is not on the main branch. Nothing was sent.", e_send_half: "The folder has an unfinished merge. Nothing was sent.", e_send_secret: "The new files include a key or password file. Nothing was sent.", e_send_commit: "The changes could not be saved. Nothing was sent.",
      c_current: "Up to date", c_cloud: "Deployed from GitHub", c_run_failed: "Last run failed", c_skipped: "Skipped", c_unread: "Could not be read", c_not_pushed: "Not pushed to GitHub", c_new_code: "New code not deployed yet", c_after_site: "Waiting for the S3 step", c_rolling: "Server is switching to the new version", c_ver_live: "Live", c_ver_wait: "Written, waiting for the S3 step", ver_name: "New version name", ver_write: "Write", ver_bad: "Only letters, digits, dot, dash and underscore; at most 64 characters.", ver_done: "Written ✓", ver_note: "Then run GitHub Frontend and S3, in that order.", c_dirty: "files not pushed", c_mig_local: "database changes waiting", c_mig_remote: "changes missing on the computer", c_fn_changed: "Functions not uploaded", c_old_version: "Old version on the server", c_health: "Server health is not good", c_build_failed: "Build failed", c_building: "Building", c_play_old: "Old version in the store", c_play_wait: "Waiting in the store", c_cleaning: "Clearing", c_no_run: "No record", c_not_seen: "Not visible yet", c_running: "Running",
      s_ok: "Up to date", s_warn: "Attention", s_fail: "Problem", s_busy: "Running", s_unknown: "Unknown",
      frontendVersion: "Frontend version", gitBackend: "GitHub Backend", gitFrontend: "GitHub Frontend", supabase: "Supabase Migration / Functions", awsEb: "Backend Elastic Beanstalk", frontendS3: "Frontend ZIP → S3", cfInvalidate: "CloudFront Invalidation", codemagic: "Codemagic iOS Build", androidDeploy: "Android Deploy", tuncderman: "tuncderman.com",
      st_open: "Open", st_quoted: "Quoted", st_booked: "Booked", st_cancelled: "Cancelled", st_completed: "Completed", st_confirmed: "Confirmed", st_in_progress: "In progress", st_pending: "Pending", st_expired: "Expired", st_approved: "Approved", st_rejected: "Rejected", st_disputed: "Disputed", st_closed: "Closed", st_draft: "Draft"},
  };
  // Which outside service (services.js) a deploy step belongs to: its logo and its account link.
  const STEP_SERVICE = {frontendVersion: "github", gitBackend: "github", gitFrontend: "github", supabase: "supabase", awsEb: "aws", frontendS3: "aws", cfInvalidate: "aws", codemagic: "codemagic", androidDeploy: "google-play", tuncderman: "aws"};

  const CLOUD = window.HQ_DEPLOY, TRY = window.HQ_TEST, PEOPLE = window.HQ_PEOPLE, SVC = window.HQ_SERVICES, {esc, num, cash, ago, lamp, logo, loc} = SVC.kit;
  let ctx = null, open = null, gen = 0, timer = null, pulling = false, pending = null, notice = "", sheetId = null, sheetNote = null, chartN = 0, painted = "", key = "";
  let span = "m", site = "hijemba", range = "d7", cat = null, city = null, view = "visits", shown = 5;
  const data = {}, errors = {}, roots = {}, charts = {};
  const L = () => (ctx && ctx.lang() === "en" ? "en" : "tr");
  const T = (k) => S[L()][k] || k;
  const has = (k) => Object.hasOwn(S[L()], k);
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  // "#trf-places/TR" is the Turkey page inside "#trf-places".
  const plain = (id) => String(id || "").split("/")[0], sub = () => location.hash.slice(1).split("/")[1] || "";
  const worldOf = (id) => Object.keys(PAGES).find(w => w === plain(id) || PAGES[w].includes(plain(id)));
  const section = (w) => { const h = plain(location.hash.slice(1)); return PAGES[w].includes(h) ? h : PAGES[w][0]; };
  const dayLabel = (k, o) => new Date(k + "T12:00:00Z").toLocaleDateString(loc(), {timeZone: "UTC", ...o});

  // ---------- building blocks ----------
  const head = (k, side = "") => `<div class="hqp-head"><h2 class="svc-h">${esc(T(k))}</h2>${side}</div>`;
  const kpi = (label, value, o = {}) => { const tag = o.href ? "a" : "div"; return `<${tag} class="hqp-kpi${o.cls ? " " + o.cls : ""}"${o.href ? ` href="#${o.href}"` : ""}><span>${esc(label)}</span><strong>${value}</strong>${o.sub ? `<b class="${o.up ? "up" : ""}">${esc(o.sub)}</b>` : ""}</${tag}>`; };
  const kpis = (list) => `<div class="hqp-kpis">${list.join("")}</div>`;
  const card = (title, body, cls = "") => `<article class="svc-card ${cls}"><h3>${esc(title)}</h3>${body}</article>`;
  const empty = (k = "none") => `<p class="svc-empty">${esc(T(k))}</p>`;
  const seg = (attr, on, opts) => `<div class="hqp-seg" role="group">${opts.map(([v, l]) => `<button type="button" ${attr}="${v}" aria-pressed="${v === on}"${v === on ? ' class="on"' : ""}>${esc(l)}</button>`).join("")}</div>`;
  const svgBar = (v, max, hue) => `<svg class="hqp-bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="t" width="100" height="10"/>${v > 0 ? `<rect class="f h${hue}" width="${Math.max(1.5, 100 * v / Math.max(1, max)).toFixed(1)}" height="10"/>` : ""}</svg>`;
  // Horizontal bars, one hue: size is the message, the name and number stand beside it.
  const bars = (rows, o = {}) => rows.length ? `<ul class="hqp-bars">${rows.map(r => `<li><span>${esc(r.label)}</span><b>${o.fmt ? o.fmt(r.v) : num(r.v, 0)}${r.amount ? ` <em>· ${esc(r.amount)}</em>` : ""}${o.share ? ` <em>%${pct(r.v, o.share)}</em>` : ""}</b>${svgBar(r.v, o.max || Math.max(...rows.map(x => x.v)), o.hue || 1)}</li>`).join("")}</ul>` : empty();
  // Steps people went through, widest first; the percentage is of the first step.
  const funnel = (rows, hue = 1) => `<ol class="hqp-funnel">${rows.map((r, i) => { const x = `<strong>${num(r.v, 0)}</strong><span>${esc(r.label)}${r.amount ? `<b>${esc(r.amount)}</b>` : ""}</span>${svgBar(r.v, rows[0].v, hue)}<em>${i ? `%${pct(r.v, rows[0].v)}` : ""}</em>`; return `<li>${r.href ? `<a href="#${r.href}">${x}</a>` : `<div>${x}</div>`}</li>`; }).join("")}</ol>`;
  function donut(parts, label, center) {
    const all = sum(parts.map(p => p.v)); if (!all) return empty();
    const C = 2 * Math.PI * 62, live = parts.filter(p => p.v); let at = 0;
    const arcs = live.map(p => { const len = C * p.v / all, a = `<circle class="slice h${p.hue}" cx="80" cy="80" r="62" stroke-dasharray="${Math.max(1, len - (live.length > 1 ? 2 : 0)).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" data-tip="${esc(p.label)}: ${num(p.v, 0)}"/>`; at += len; return a; }).join("");
    return `<div class="svc-donut"><div class="pie"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(label)}">${arcs}</svg><div><strong>${center != null ? center : num(all, 0)}</strong></div></div><ul>${parts.map(p => `<li class="hqp-leg"><i class="sw h${p.hue}"></i><span>${esc(p.label)}</span><b>${num(p.v, 0)}</b><em>%${pct(p.v, all)}</em></li>`).join("")}</ul></div>`;
  }
  // series: [{label, hue, v: []}], columns side by side or stacked; the svg is drawn once the width is known.
  function chart(labels, series, o = {}) {
    if (!series.some(s => s.v.some(Boolean))) return empty();
    const id = "c" + (++chartN); charts[id] = {labels, series, ...o};
    return `${series.length > 1 ? `<div class="hqp-legend">${series.map(s => `<span><i class="sw h${s.hue}"></i>${esc(s.label)}</span>`).join("")}</div>` : ""}<div class="svc-plot hqp-plot" data-hqp-chart="${id}" role="img" aria-label="${esc(series.map(s => `${s.label}: ${s.v.map((v, i) => `${labels[i].long} ${v}`).join(", ")}`).join(". "))}"></div>`;
  }
  function draw() {
    const root = open && roots[open]; if (!root) return;
    root.querySelectorAll("[data-hqp-chart]").forEach(box => {
      const c = charts[box.dataset.hqpChart], W = box.clientWidth; if (!c || !W) return;
      const fmt = c.fmt || (v => num(v, 0)), n = c.labels.length, tops = c.labels.map((_, i) => c.stack ? sum(c.series.map(s => s.v[i])) : Math.max(...c.series.map(s => s.v[i])));
      const top = Math.max(...tops), raw = Math.max(1, top) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.max(c.fmt ? 0.01 : 1, [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw && (c.fmt || Number.isInteger(s))) || mag * 10), max = Math.max(step, Math.ceil(top / step) * step);
      const H = W < 480 ? 220 : 280, l = c.fmt ? 58 : 38, r = 8, t = 24, b = 28, band = (W - l - r) / n, y = v => H - b - v / max * (H - t - b);
      let g = ""; for (let v = 0; v <= max + step / 2; v += step) g += `<line class="${v ? "grid" : "base"}" x1="${l}" x2="${W - r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="ax" x="${l - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`;
      const peak = tops.indexOf(top), wide = Math.max(...c.labels.map(x => x.short.length)) * 7 + 8, every = Math.max(1, Math.ceil(wide / band));
      const col = (x, w, v0, v1, hue, cap) => { const y1 = y(v1), y0 = y(v0), q = Math.min(4, w / 2, y0 - y1); return v1 > v0 ? `<path class="col h${hue}" d="M${x.toFixed(1)} ${y0.toFixed(1)}V${(y1 + (cap ? q : 0)).toFixed(1)}${cap ? `q0 ${-q} ${q} ${-q}h${(w - 2 * q).toFixed(1)}q${q} 0 ${q} ${q}` : `h${w.toFixed(1)}`}V${y0.toFixed(1)}Z"/>` : ""; };
      const cols = c.labels.map((lb, i) => {
        const x0 = l + i * band, inner = Math.min(band * 0.72, c.stack || c.series.length < 2 ? 34 : 56), k = c.stack ? 1 : c.series.length, w = Math.max(2, (inner - 2 * (k - 1)) / k), xs = x0 + (band - inner) / 2; let at = 0, last = -1;
        c.series.forEach((s, j) => { if (s.v[i] > 0) last = j; });
        const body = c.series.map((s, j) => { if (!c.stack) return col(xs + j * (w + 2), w, 0, s.v[i], s.hue, true); const from = at; at += s.v[i]; return col(xs, w, from + (from ? max * 2 / (H - t - b) : 0), at, s.hue, j === last); }).join("");
        const say = `${lb.long}||${c.series.map(s => `${s.hue}|${s.label}|${fmt(s.v[i])}`).join("||")}`;
        return `<g class="bin" data-hqp-tip="${esc(say)}"><rect class="hit" x="${x0.toFixed(1)}" y="0" width="${band.toFixed(1)}" height="${H}"/>${body}${i === peak && top ? `<text class="val" x="${Math.min(W - 4 - fmt(top).length * 4.6, Math.max(l + 12, x0 + band / 2)).toFixed(1)}" y="${(y(top) - 7).toFixed(1)}" text-anchor="middle">${fmt(top)}</text>` : ""}${(n - 1 - i) % every === 0 ? `<text class="ax" x="${(x0 + band / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(lb.short)}</text>` : ""}</g>`;
      }).join("");
      box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}${cols}</svg>`;
    });
  }

  // ---------- business report ----------
  const spanSeg = () => seg("data-hqp-span", span, [["d", T("week")], ["m", T("year")]]);
  const spanLabels = (d) => span === "d" ? d.days.map(k => ({short: dayLabel(k, {weekday: "short"}), long: dayLabel(k, {day: "numeric", month: "long"})})) : d.months.map(k => ({short: dayLabel(k + "-01", {month: "short"}), long: dayLabel(k + "-01", {month: "long", year: "numeric"})}));
  // With a Stripe test key every amount that comes from Stripe is test money: it is shown in its own box, never as revenue.
  const isTest = (d) => d.mode === "test", PAID = ["commission", "package", "collected"];
  const months = (d, key) => sum((d.series[key] || {m: []}).m), real = (d, key) => isTest(d) ? 0 : months(d, key);
  const ser = (d, key) => (!(isTest(d) && PAID.includes(key)) && d.series[key] || {d: d.days.map(() => 0), m: d.months.map(() => 0)})[span];
  const C$ = (v) => cash(v || 0, "CAD");
  const money = (d) => isTest(d) ? `<p class="notice">${esc(T("testmoney"))}</p>` : "";
  const plusWeek = (n) => ({sub: `+${n} ${T("this_week")}`, up: n > 0});
  const paidSubs = (d) => d.subs ? (d.subs.plans.growth || 0) + (d.subs.plans.pro || 0) : 0;
  const revYear = (d) => real(d, "commission") + real(d, "package");
  const catName = (c) => L() === "tr" ? c.tr : c.en;
  const states = (o, hues) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({label: has("st_" + k) ? T("st_" + k) : k.replace(/_/g, " "), v, hue: hues || 1}));
  const flowRows = (f) => ["jobs", "quoted", "accepted", "booked", "done", "reviewed"].map(k => ({label: T("f_" + k), v: f[k], amount: f.amounts && C$(f.amounts[k])})); // a report made before 2026-12-24 has no amounts
  const stateRows = (n, a) => Object.entries(n || {}).sort((x, y) => y[1] - x[1]).map(([k]) => ({...states({[k]: n[k]})[0], amount: a && a[k] > 0 ? C$(a[k]) : ""}));
  const REPORT = {
    report(d) {
      const f = d.flow || {}, tiles = [
        d.home && kpi(T("homes"), d.home.total, {href: "rep-home", ...plusWeek(d.home.week)}), d.pro && kpi(T("pros"), d.pro.total, {href: "rep-pro", ...plusWeek(d.pro.week)}),
        d.subs && kpi(T("paid_subs"), paidSubs(d), {href: "rep-subs", ...plusWeek(d.subs.newPaidW || 0)}), kpi(T("revenue"), C$(Math.round(revYear(d))), {href: "rep-revenue", sub: T("year")}),
        d.flow && kpi(T("f_jobs"), f.jobs, {href: "rep-flow", sub: `${f.quotes} ${T("quotes").toLocaleLowerCase(loc())}`}), d.flow && kpi(T("f_done"), f.done, {href: "rep-flow", sub: C$(f.doneAmount)})].filter(Boolean);
      return head("report", refresh("report")) + kpis(tiles) + `<div class="hqp-two">${card(T("newusers"), spanSeg() + chart(spanLabels(d), [{label: T("pros"), hue: 1, v: ser(d, "usersPro")}, {label: T("homes"), hue: 2, v: ser(d, "usersCustomer")}]))}${d.flow ? card(T("funnel"), funnel(flowRows(f))) : ""}</div>`;
    },
    "rep-home"(d) {
      if (sub()) return PEOPLE.view("customer", sub(), d.hidden);
      const to = (g, n) => PEOPLE.href("customer", g, n);
      const h = d.home; if (!h) return head("tab-rep-home") + empty();
      return head("tab-rep-home", refresh("report")) + kpis([kpi(T("total"), h.total, {href: to("all", h.total)}), kpi(T("this_week"), `+${h.week}`, {sub: `${T("lastweek")} +${h.prevWeek}`, href: to("week", h.week)}), kpi(T("today"), `+${h.today}`, {href: to("today", h.today)})]) +
        `<div class="hqp-two">${card(T("newusers"), spanSeg() + chart(spanLabels(d), [{label: T("homes"), hue: 2, v: ser(d, "usersCustomer")}]))}${card(T("steps"), funnel([["total", h.total, "all"], ["email_ok", h.email, "email"], ["asking", h.asking, "asking"], ["hired", h.hired, "hired"], ["repeat", h.repeat, "repeat"]].map(([k, v, g]) => ({label: T(k), v, href: to(g, v)})), 2))}</div>`;
    },
    "rep-pro"(d) {
      if (sub()) return PEOPLE.view("pro", sub(), d.hidden);
      const to = (g, n) => PEOPLE.href("pro", g, n);
      const p = d.pro; if (!p) return head("tab-rep-pro") + empty();
      return head("tab-rep-pro", refresh("report")) + kpis([kpi(T("total"), p.total, {href: to("all", p.total)}), kpi(T("this_week"), `+${p.week}`, {sub: `${T("lastweek")} +${p.prevWeek}`, href: to("week", p.week)}), kpi(T("available"), p.available, {href: to("available", p.available)}), kpi(T("rating"), p.rating ? `★ ${num(p.rating, 1)}` : "–")]) +
        `<div class="hqp-two">${card(T("newusers"), spanSeg() + chart(spanLabels(d), [{label: T("pros"), hue: 1, v: ser(d, "usersPro")}]))}${card(T("steps"), funnel([["total", p.total, "all"], ["email_ok", p.email, "email"], ["services", p.services, "services"], ["verified", p.verified, "verified"], ["quoting", p.quoting, "quoting"], ["didjob", p.hired, "done"]].map(([k, v, g]) => ({label: T(k), v, href: to(g, v)}))))}</div>` +
        card(T("docs"), bars(states(p.docs)), "hqp-gap");
    },
    "rep-subs"(d) {
      const s = d.subs; if (!s) return head("tab-rep-subs") + empty();
      const src = Object.entries(s.sources || {}).map(([k, v]) => ({label: has("src_" + k) ? T("src_" + k) : k, v}));
      return head("tab-rep-subs", refresh("report")) + money(d) + kpis([kpi(T("paid_subs"), paidSubs(d), {sub: `/ ${sum(Object.values(s.plans))} ${T("pros")}`}), kpi(T("new_paid"), `+${s.newPaidW || 0}`, {sub: T("this_week")}), kpi(T("cancelling"), s.cancelling || 0)]) +
        `<div class="hqp-two">${card(T("plan_split"), donut([["pro", 4], ["growth", 7], ["free", 0]].map(([k, hue]) => ({label: T("p_" + k), v: s.plans[k] || 0, hue})), T("plan_split")))}${card(T("source"), bars(src))}</div>`;
    },
    "rep-revenue"(d) {
      const m = d.money || {}, p = m.pay && m.pay.all, test = isTest(d);
      return head("revenue", refresh("report")) + money(d) + kpis([kpi(T("revenue"), C$(Math.round(revYear(d))), {sub: T("year")}), kpi(T("commission"), C$(real(d, "commission")), {sub: T("year")}), kpi(T("packages"), C$(real(d, "package")), {sub: T("net")}),
        ...(p ? [kpi(T("collected"), C$(test ? 0 : p.total), {sub: `${T("refunded")} ${C$(test ? 0 : p.refunded)}`}), kpi(T("waiting"), m.pay.waiting)] : []), ...(test ? [kpi(T("test_box"), C$(months(d, "commission") + months(d, "package")), {sub: T("test_sub"), cls: "test"})] : []),
        ...(m.balance ? [kpi(T(test ? "test_balance" : "balance"), C$(m.balance.available), test ? {sub: T("test_sub"), cls: "test"} : {})] : [])]) +
        `<div class="hqp-two">${card(T("rev_by"), spanSeg() + chart(spanLabels(d), [{label: T("commission"), hue: 3, v: ser(d, "commission")}, {label: T("packages"), hue: 7, v: ser(d, "package")}], {stack: true, fmt: v => C$(v)}))}${card(T("col_by"), spanSeg() + chart(spanLabels(d), [{label: T("collected"), hue: 1, v: ser(d, "collected")}], {fmt: v => C$(v)}))}</div>`;
    },
    "rep-cats"(d) {
      const c = d.cats; if (!c) return head("tab-rep-cats") + empty();
      const on = c.filter(x => x.pros || x.jobs), off = c.filter(x => !x.pros), gap = c.flatMap(x => x.subs.filter(s => s.jobs && !s.pros)).length, mp = Math.max(1, ...c.map(x => x.pros)), mj = Math.max(1, ...c.map(x => x.jobs));
      const line = (x, a, b) => `<span class="hqp-pair"><i class="sw h1"></i><b>${x.pros}</b>${svgBar(x.pros, a, 1)}<i class="sw h2"></i><b>${x.jobs}</b>${svgBar(x.jobs, b, 2)}</span>`;
      const sm = (x) => [Math.max(1, ...x.subs.map(s => s.pros)), Math.max(1, ...x.subs.map(s => s.jobs))];
      return head("tab-rep-cats", refresh("report")) + kpis([kpi(T("tab-rep-cats"), `${on.length}<small>/${c.length}</small>`), kpi(T("nopro"), off.length, {cls: off.length ? "mid" : ""}), kpi(T("gap"), gap, {cls: gap ? "bad" : ""})]) +
        `<article class="svc-card"><div class="hqp-legend"><span><i class="sw h1"></i>${esc(T("cats_pro"))}</span><span><i class="sw h2"></i>${esc(T("cats_jobs"))}</span></div><p class="hqp-say">${esc(T("cats_pick"))}</p><ul class="hqp-cats">${c.map(x => { const o = cat === x.en, [a, b] = o ? sm(x) : []; return `<li class="${x.pros || x.jobs ? "" : "zero"}"><button type="button" data-hqp-cat="${esc(x.en)}" aria-expanded="${o}"><strong>${esc(catName(x))}</strong>${line(x, mp, mj)}</button>${o ? `<ul>${x.subs.length ? x.subs.map(s => `<li><span>${esc(catName(s))}</span>${line(s, a, b)}</li>`).join("") : `<li class="hqp-say">${esc(T("subs_none"))}</li>`}</ul>` : ""}</li>`; }).join("")}</ul></article>`;
    },
    "rep-flow"(d) {
      const f = d.flow; if (!f) return head("tab-rep-flow") + empty();
      return head("funnel", refresh("report")) + kpis([kpi(T("f_jobs"), f.jobs, f.amounts ? {sub: C$(f.amounts.jobs) + (f.unpriced ? ` · ${f.unpriced} ${T("unpriced")}` : "")} : {}), kpi(T("quotes"), f.quotes, {sub: C$(f.quoteAmount)}), kpi(T("perjob"), num(f.perJob, 1), f.quoteAvg ? {sub: `${T("quote_avg")} ${C$(f.quoteAvg)}`} : {}), kpi(T("f_done"), f.done, {sub: C$(f.doneAmount)})]) +
        `<div class="hqp-two">${card(T("funnel"), funnel(flowRows(f)) + (f.amounts ? `<p class="hqp-say">${esc(T("worth_how"))}</p>` : ""))}${card(T("jobs_new"), spanSeg() + chart(spanLabels(d), [{label: T("f_jobs"), hue: 1, v: ser(d, "jobs")}, {label: T("quotes"), hue: 2, v: ser(d, "quotesN")}]))}</div>` +
        `<div class="hqp-three">${card(T("job_state"), bars(stateRows(f.jobStatus, f.jobStatusAmount)))}${card(T("book_state"), bars(stateRows(f.bookStatus, f.bookStatusAmount)))}${card(T("stars"), f.reviews ? bars(f.stars.map((v, i) => ({label: "★".repeat(i + 1), v})).reverse(), {hue: 4}) : empty())}</div>`;
    },
  };

  // ---------- site traffic ----------
  const siteSeg = () => `<div class="hqp-bar2">${seg("data-hqp-site", site, [["hijemba", "hijemba.com"], ["tuncderman", "tuncderman.com"]])}${seg("data-hqp-range", range, ["d1", "d7", "d30"].map(k => [k, T(k)]))}</div>`;
  const nice = (k) => { const x = String(k || "").toLowerCase(); return ["mobile", "desktop", "tablet", "web", "ios", "android"].includes(x) ? T(x) : !x || x === "?" || x === "??" || x === "unknown" ? T("unknown") : /not.?a.?brand/.test(x) ? T("others") : k; };
  const browser = (k) => /webview/i.test(k) ? T("inapp") : /^google chrome$/i.test(k) ? "Chrome" : nice(k), system = (k) => /^mac/i.test(k) ? "macOS" : /^(ios|android)$/i.test(k) ? k : nice(k);
  const rowsOf = (l, name = nice) => { const m = new Map(); (l || []).forEach(([k, v]) => m.set(name(k), (m.get(name(k)) || 0) + v)); return [...m].map(([label, v]) => ({label, v})).sort((a, b) => b.v - a.v); };
  const country = (k) => { try { return /^[A-Z]{2}$/.test(k) ? new Intl.DisplayNames([loc()], {type: "region"}).of(k) : T("unknown"); } catch { return k; } };
  const stay = (s) => s == null ? "–" : s < 90 ? `${s}<small> ${esc(T("sec"))}</small>` : `${num(s / 60, 1)}<small> ${esc(T("min"))}</small>`;
  const traffic = (title, body) => (d) => { const s = d.sites[site]; return head(title, refresh("traffic")) + siteSeg() + (!s || s.error || !s.ranges ? empty("nosite") : (s.truncated && range === "d30" ? `<p class="notice">${esc(T("cut"))}</p>` : "") + body(s.ranges[range], s)); };
  const ICONS = {clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3.5 2", pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5", phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm3 15h2", pc: "M4 5h16v10H4zM9 19h6m-3-4v4"};
  const icon = (k) => `<svg class="hqp-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;
  const lasted = (s) => s < 60 ? `${Math.round(s)} ${T("sec")}` : s < 3600 ? `${Math.floor(s / 60)} ${T("min")}${s < 600 && s % 60 ? ` ${Math.round(s % 60)} ${T("sec")}` : ""}` : `${Math.floor(s / 3600)} ${T("hour")} ${Math.floor(s % 3600 / 60)} ${T("min")}`;
  const inRange = (l, d) => { const from = Date.parse(d.at) - {d1: 1, d7: 7, d30: 30}[range] * 86400000; return l.filter(v => Date.parse(v.t) >= from); };
  const mid = (l) => l.length ? l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)] : 0;
  const pageTimes = (l) => { const m = new Map(); l.forEach(v => v.p.forEach(([p, s]) => { const x = m.get(p) || {label: p, v: 0, n: 0}; x.v += s; x.n++; m.set(p, x); })); return [...m.values()].sort((a, b) => b.v - a.v || b.n - a.n); };
  // One country: big numbers, cities (tap = filter), time per page, hours of the day, then every visit with its own path.
  function place(code, all) {
    const back = `<a class="hqp-back" href="#trf-places">‹ ${esc(T("back"))}</a>`, title = `<div class="hqp-land">${back}<h2>${esc(country(code === "XX" ? "??" : code))}</h2></div>`;
    if (!all.length) return title + empty();
    const towns = new Map(); all.forEach(v => { const x = towns.get(v.y) || {y: v.y, r: v.r, v: 0, s: 0}; x.v++; x.s += v.s; towns.set(v.y, x); });
    const tl = [...towns.values()].sort((a, b) => b.v - a.v || b.s - a.s), on = city !== null && towns.has(city) ? city : null, list = on === null ? all : all.filter(v => v.y === on);
    const hue = new Map(pageTimes(all).slice(0, 8).map((x, i) => [x.label, i + 1])), pages = pageTimes(list).slice(0, 8), maxS = Math.max(1, ...pages.map(x => x.v));
    const van = (t) => Number(new Date(t).toLocaleTimeString("en-CA", {timeZone: "America/Vancouver", hour: "2-digit", hour12: false}).slice(0, 2)) % 24, hours = Array(24).fill(0); list.forEach(v => hours[van(v.t)]++);
    const visit = (v) => { const span = Math.max(1, sum(v.p.map(x => x[1]))); let at = 0;
      const line = v.p.map(([p, s]) => { const w = 100 * s / span, h = `<rect class="col h${hue.get(p) || 0}" x="${at.toFixed(2)}" width="${Math.max(0, w - 0.6).toFixed(2)}" height="10"/>`; at += w; return s ? h : ""; }).join("");
      return `<li><div class="top"><span class="hqp-dev">${icon(/iphone|ipad|android|mobil|phone|ios|galaxy|samsung|pixel/i.test(v.d + v.a) ? "phone" : "pc")}</span><div><strong>${esc(v.y || T("nocity"))}</strong><small>${esc([new Date(v.t).toLocaleString(loc(), {timeZone: "America/Vancouver", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}), v.d].filter(Boolean).join(" · "))}</small></div>${v.n > 1 ? `<em>${v.n}. ${esc(T("visit_n"))}</em>` : ""}<b>${v.s ? lasted(v.s) : esc(T("short"))}</b></div>${line ? `<svg class="hqp-path" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">${line}</svg>` : ""}<div class="hqp-hops">${v.p.map(([p, s]) => `<span><i class="sw h${hue.get(p) || 0}"></i>${esc(p)}${s ? `<b>${lasted(s)}</b>` : ""}</span>`).join("")}</div></li>`; };
    return title + kpis([kpi(T("visits"), num(list.length, 0)), kpi(T("people"), num(new Set(list.map(v => v.w)).size, 0)), kpi(T("t_total"), esc(lasted(sum(list.map(v => v.s))))), kpi(T("t_mid"), esc(lasted(mid(list.map(v => v.s)))))]) +
      card(T("cities"), `<div class="hqp-towns"><button type="button" data-hqp-city="*" aria-pressed="${on === null}">${esc(T("all_cities"))}<b>${all.length}</b></button>${tl.slice(0, 30).map(x => `<button type="button" data-hqp-city="${esc(x.y)}" aria-pressed="${on === x.y}">${icon("pin")}<span>${esc(x.y || T("nocity"))}${x.r && x.r !== x.y ? `<small>${esc(x.r)}</small>` : ""}</span><b>${x.v}</b></button>`).join("")}</div>`, "hqp-gap") + `<div class="hqp-bar2 hqp-views">${seg("data-hqp-view", view, ["visits", "pages", "hours"].map(k => [k, T("v_" + k)]))}</div>` +
      (view === "pages" ? card(T("by_page"), pages.length ? `<ul class="hqp-bars">${pages.map(x => `<li><span>${esc(x.label)}</span><b>${esc(lasted(x.v))} <em>${x.n}×</em></b>${svgBar(x.v, maxS, hue.get(x.label) || 0)}</li>`).join("")}</ul>` : empty(), "hqp-gap") : view === "hours" ? card(T("when"), chart(hours.map((_, h) => ({short: String(h).padStart(2, "0"), long: `${String(h).padStart(2, "0")}:00`})), [{label: T("visits"), hue: 1, v: hours}]), "hqp-gap") :
      card(T("visit_list"), `<ul class="hqp-visits">${list.slice(0, shown).map(visit).join("")}</ul>${list.length > shown ? `<button type="button" class="hqp-more" data-hqp-more="1">${esc(T("more"))} (${list.length - shown})</button>` : ""}`, "hqp-gap"));
  }
  const TRAFFIC = {
    traffic: traffic("traffic", (r, s) => {
      const pts = range === "d1" ? s.hours : s.days.slice(range === "d7" ? -7 : -30), hour = (k, o) => new Date(k).toLocaleTimeString(loc(), {timeZone: "America/Vancouver", hour: "2-digit", minute: "2-digit", ...o});
      const labels = pts.map(p => range === "d1" ? {short: hour(p.k).slice(0, L() === "tr" ? 5 : 8), long: hour(p.k)} : {short: dayLabel(p.k, range === "d7" ? {weekday: "short"} : {day: "numeric"}), long: dayLabel(p.k, {day: "numeric", month: "long"})}), mo = s.months || [];
      return kpis([kpi(T("visitors"), num(r.uniqueVisitors, 0)), kpi(T("sessions"), num(r.sessions, 0)), kpi(T("views"), num(r.pageViews, 0)), kpi(T("perses"), num(r.pagesPerSession, 1)), kpi(T("stay"), stay(r.medianSessionSec)), kpi(T("bounce"), r.bounceRate == null ? "–" : `%${r.bounceRate}`)]) +
        card(T("visitors"), chart(labels, [{label: T("visitors"), hue: 1, v: pts.map(p => p.u)}])) + card(T("views"), chart(labels, [{label: T("views"), hue: 7, v: pts.map(p => p.v)}]), "hqp-gap") +
        (mo.length > 1 ? card(`${T("sessions")} · ${T("by_month")}`, chart(mo.map(m => ({short: dayLabel(m.m + "-01", {month: "short"}), long: dayLabel(m.m + "-01", {month: "long", year: "numeric"})})), [{label: T("sessions"), hue: 1, v: mo.map(m => m.s)}]), "hqp-gap") : "") + `<p class="hqp-say">${esc(T("self"))}</p>`;
    }),
    "trf-pages": traffic("top_pages", (r) => card(T("views"), bars(rowsOf(r.pages, k => k), {share: r.pageViews}))),
    "trf-places": (d) => {
      const s = d.sites[site], all = s && s.visits;
      if (!all) return traffic("countries", (r) => card(T("sessions"), bars(rowsOf(r.countries, country), {share: sum(r.countries.map(x => x[1]))})))(d);
      const list = inRange(all, d), first = list.length && list.length === all.length ? all[all.length - 1] : null, code = sub().toUpperCase();
      if (code) return head("countries", refresh("traffic")) + siteSeg() + place(code, list.filter(v => (v.c || "??") === code.replace("XX", "??")));
      const m = new Map(); list.forEach(v => { const k = v.c || "??", x = m.get(k) || {k, v: 0, s: 0, y: new Set()}; x.v++; x.s += v.s; if (v.y) x.y.add(v.y); m.set(k, x); });
      const rows = [...m.values()].sort((a, b) => b.v - a.v || b.s - a.s), top = rows.length ? rows[0].v : 1;
      return head("countries", refresh("traffic")) + siteSeg() + (rows.length ? `<article class="svc-card"><h3>${esc(T("visits"))}</h3><p class="hqp-say">${esc(T("c_tap"))}</p><ul class="hqp-lands">${rows.map(x => `<li><a href="#trf-places/${x.k === "??" ? "XX" : esc(x.k)}"><strong>${esc(country(x.k))}</strong><b>${num(x.v, 0)} <em>%${pct(x.v, list.length)}</em></b>${svgBar(x.v, top, 1)}<span>${icon("clock")}${lasted(x.s)}</span>${x.y.size ? `<span>${icon("pin")}${x.y.size === 1 ? esc([...x.y][0]) : `${x.y.size} ${esc(T("city_n"))}`}</span>` : ""}<i aria-hidden="true">›</i></a></li>`).join("")}</ul></article>` : card(T("visits"), empty())) + `<p class="hqp-say">${esc(T("self"))}${first ? ` ${esc(T("since"))} ${esc(new Date(first.t).toLocaleDateString(loc(), {timeZone: "America/Vancouver", day: "numeric", month: "long"}))}.` : ""}</p>`;
    },
    "trf-tech": traffic("tab-trf-tech", (r) => { const dev = rowsOf(r.devices); return `<div class="hqp-two">${card(T("devices"), donut(dev.map(x => ({...x, hue: {[T("desktop")]: 1, [T("mobile")]: 2, [T("tablet")]: 3}[x.label] || 0})), T("devices")))}${card(T("platforms"), bars(rowsOf(r.platforms)))}${card(T("browsers"), bars(rowsOf(r.browsers, browser)))}${card(T("oses"), bars(rowsOf(r.oses, system)))}</div>`; }),
    "trf-health": traffic("tab-trf-health", (r) => {
      const ms = r.lcpP75ms, s = ms == null ? "unknown" : ms <= 2500 ? "ok" : ms <= 4000 ? "mid" : "bad", C = Math.PI * 40;
      return `<div class="hqp-two"><article class="svc-card hqp-speed"><h3>${esc(T("speed"))}</h3>${ms == null ? empty() : `<svg viewBox="0 0 100 58" aria-hidden="true"><path class="t" d="M10 52a40 40 0 0 1 80 0"/><path class="f ${s}" d="M10 52a40 40 0 0 1 80 0" stroke-dasharray="${(C * Math.min(1, ms / 6000)).toFixed(1)} 200"/></svg><strong>${num(ms / 1000, 1)}<small> ${esc(T("sec"))}</small></strong><b class="${s}">${esc(T("sp_" + s))}</b><span>${r.lcpSamples} ${esc(T("samples"))}</span>`}</article>
        <div>${kpis([kpi(T("js"), num(r.jsErrors, 0), {cls: r.jsErrors ? "mid" : ""}), kpi(T("http"), num(r.httpErrors, 0))])}${card(T("errors"), r.errors.length ? bars(rowsOf(r.errors, k => k), {hue: 8}) : empty("noerr"))}</div></div>`;
    }),
  };

  // ---------- deploy ----------
  const flying = (id) => pending && pending.kind === "deploy" && pending.task === id;
  const pcOff = () => SVC.known() && !SVC.online();
  // With the computer off its last file can still say "running": nobody knows how that step ended, so it is not shown as running.
  // A step deployed from GitHub after the computer's own last deploy: the computer does not know about it, GitHub's state is the right one.
  const TWIN = {frontendVersion: "site", supabase: "database", awsEb: "api", frontendS3: "site", cfInvalidate: "site", codemagic: "ios", androidDeploy: "android"};
  const LOCAL = ["mig_local", "mig_remote", "fn_changed", "not_pushed"]; // about files on the computer: a deploy from GitHub does not settle these
  // AWS stamps the new server version shortly after GitHub's job has ended. "Old version" means the server runs another version
  // than the computer's last one, so a deploy from GitHub in those minutes is the one that is live.
  const ownDate = (s) => { const at = [s.db, s.fn, s.at].filter(Boolean).sort().pop(); return at && s.code === "old_version" ? new Date(Date.parse(at) - 10 * 60000).toISOString() : at; };
  const byCloud = (s) => s.state === "ok" || LOCAL.includes(s.code) || (s.state === "busy" && !pcOff()) ? null : CLOUD.after(TWIN[s.id], ownDate(s));
  const stepState = (s) => { if (flying(s.id)) return "busy"; const c = byCloud(s); return c ? c.s : s.state === "busy" && pcOff() ? "unknown" : s.state; };
  // Supabase has two dates, database change and functions: the newer one is its last deploy.
  const liveAt = (s) => { const c = byCloud(s); return c ? c.at : [s.db, s.fn].filter(Boolean).sort().pop() || s.at; };
  const stepText = (s) => flying(s.id) ? T("sending") : byCloud(s) ? T({ok: "c_cloud", warn: "c_new_code"}[stepState(s)] || "s_" + stepState(s)) : s.state === "busy" && pcOff() ? T("s_unknown") : `${s.n != null ? s.n + " " : ""}${T("c_" + s.code)}`;
  const stepList = (d) => `<ol class="hqp-steps">${d.steps.map((s, i) => { const st = stepState(s); return `<li><button type="button" class="${st}" data-hqp-step="${s.id}"><span class="no">${d.steps[0].id === "frontendVersion" ? i : i + 1}</span>${logo(STEP_SERVICE[s.id], 28)}<span class="tx"><strong>${esc(T(s.id))}</strong><small>${esc(stepText(s))}</small>${s.id === "frontendVersion" && s.tag ? `<code>${esc(s.tag)}</code>` : ""}</span><em>${liveAt(s) ? esc(ago(liveAt(s))) : ""}</em>${lamp(st)}</button></li>`; }).join("")}</ol>`;
  // The single button: `go` is GitHub's encrypted start request, sent as soon as the computer says its files are there.
  let go = null, starting = false, single = false;
  const shipping = () => starting || flying("send");
  function sendRow(d) {
    const w = d.waits && Object.values(d.waits), row = {id: "ship", logo: "github", title: T("ship_send"), at: d.send && d.send.at};
    if (shipping()) return {...row, s: "busy", text: T(starting ? "ship_starting" : "ship_sending")};
    if (!w || w.some(x => !x)) return {...row, s: "unknown", text: T("c_unread")};
    const files = sum(w.map(x => x.files)), commits = sum(w.map(x => x.commits)), bad = d.send && !d.send.ok && Object.values(d.send.repos).find(x => !x.ok);
    if (!files && !commits) return {...row, s: "ok", text: T("ship_none")};
    return bad ? {...row, s: "fail", text: T("e_send_" + bad.code)} : {...row, s: "warn", text: files ? `${files} ${T("ship_files")}` : `${commits} ${T("ship_commits")}`};
  }
  function testRow() {
    const t = CLOUD.tests(), s = ["fail", "busy", "unknown"].find(k => t.some(x => x.s === k)) || "ok";
    return {id: "tests", logo: "github", title: T("ship_test"), s, text: T("t_" + s), at: s === "busy" ? null : t.map(x => x.at).filter(Boolean).sort().pop()};
  }
  const shipRows = (d) => [sendRow(d), testRow(), ...CLOUD.rows().map(x => ({...x, cloud: true}))];
  async function ship(pin, db) {
    if (pending || shipping() || CLOUD.running()) return; const g = gen;
    try { go = await CLOUD.prepare("all", pin, db); } catch (e) { sheetNote = {ok: false, text: String(e.message || e).slice(0, 160)}; sheet(); return; }
    if (g === gen) await send("deploy", {task: "send", pin});
  }
  async function shipped() {
    const g = gen, c = ctx, f = go; go = null; if (!f) return; starting = true; sheetNote = {ok: true, text: T("ship_starting")}; repaint();
    try { await f(); if (g !== gen) return; sheetNote = {ok: true, text: T("ship_started")}; c.toast(T("ship_started")); await new Promise(r => setTimeout(r, 4000)); if (g === gen) await CLOUD.load(); }
    catch (e) { if (g === gen) sheetNote = {ok: false, text: `${T("ship_failed")}: ${String(e.message || e).slice(0, 160)}`}; }
    finally { if (g === gen) { starting = false; repaint(); schedule(); } }
  }
  const DEPLOY = {
    // One button for everything (Cem, 2026-12-30): the computer sends its changes, GitHub tests them and deploys only if they pass.
    "dep-pc"(d) {
      const rows = shipRows(d), n = (k) => rows.filter(x => x.s === k).length, bad = n("fail"), warn = n("warn") + n("unknown"), busy = n("busy"), good = n("ok"), all = rows.length, C = 2 * Math.PI * 52; let at = 0;
      const arcs = [["ok", good], ["run", busy], ["warn", warn], ["fail", bad]].map(([k, v]) => { if (!v) return ""; const len = C * v / all, a = `<circle class="arc ${k}" cx="60" cy="60" r="52" stroke-dasharray="${Math.max(0, len - (v === all ? 0 : 3)).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-at).toFixed(1)}"/>`; at += len; return a; }).join("");
      const say = shipping() ? T("ship_sending") : pcOff() ? T("pc_off") : CLOUD.running() ? T(rows[1].s === "busy" ? "ship_testing" : "d_busy") : bad ? `${bad} ${T("d_fail")}` : warn ? `${warn} ${T("d_wait")}` : busy ? T("t_busy") : T("d_ok"), health = /green|ok/i.test(d.health || "");
      return CLOUD.halted().map(x => `<p class="hqp-state fail">${esc(T("ship_stopped"))}: ${esc(x)}</p>`).join("") + `<div class="svc-hero"><div class="svc-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"/>${arcs}</svg><div><strong>${good}<small>/${all}</small></strong><span>${esc(T("in_order"))}</span></div></div><div class="svc-hero-main"><h2 class="hqp-say1">${esc(say)}</h2><div class="svc-pills"><span class="svc-pill">${lamp(health ? "ok" : "warn")}${esc(health ? T("server") : `${T("server_bad")}: ${d.health || "?"}`)}</span>${d.version ? `<span class="svc-pill flat">${esc(d.version.replace(/^(\d{4})(\d\d)(\d\d)_(\d\d)(\d\d)\d\d$/, "$3.$2.$1 $4:$5"))}</span>` : ""}</div>${ctx.viewer() ? "" : `<button type="button" class="svc-go" data-hqp-step="ship"${pending || shipping() || CLOUD.running() || !SVC.online() ? " disabled" : ""}>▶ ${esc(T("ship"))}</button>`}${refresh("deploy")}</div></div>
        <ol class="hqp-steps">${rows.map((x, i) => `<li><button type="button" class="${x.s}" ${x.cloud ? "data-hqc-step" : "data-hqp-step"}="${x.id}"><span class="no">${i + 1}</span>${logo(x.logo, 28)}<span class="tx"><strong>${esc(x.title)}</strong><small>${esc(x.text)}</small></span><em>${x.at ? esc(ago(x.at)) : ""}</em>${lamp(x.s)}</button></li>`).join("")}</ol>
        <details class="svc-table" data-hqp-one${single ? " open" : ""}><summary>${esc(T("one"))}</summary><p class="hqp-say">${esc(T("one_say"))}</p>${stepList(d)}</details>`;
    },
    "dep-cloud": () => CLOUD.view(), // read straight from GitHub (deploy.js), not from the computer
    "dep-test": () => TRY.view(), // testarea.js, also straight from GitHub
    "dep-history"(d) {
      return head("tab-dep-history", refresh("deploy")) + card(T("by_day"), chart((d.days || []).map(x => ({short: dayLabel(x.k, {day: "numeric", month: "short"}), long: dayLabel(x.k, {day: "numeric", month: "long"})})), [{label: T("good"), hue: "ok", v: d.days.map(x => x.ok)}, {label: T("bad"), hue: "bad", v: d.days.map(x => x.bad)}], {stack: true})) +
        card(T("last_runs"), d.log.length ? `<ul class="hqp-log">${d.log.map(x => `<li>${lamp(x.r === "success" ? "ok" : x.r === "skipped" ? "unknown" : "fail")}${logo(STEP_SERVICE[x.id], 22)}<strong>${esc(T(x.id))}</strong><span>${esc(new Date(x.at).toLocaleString(loc(), {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}))}</span></li>`).join("")}</ul>` : empty(), "hqp-gap");
    },
  };
  // The computer is only a backup: one button brings the folders there to what GitHub has.
  function backup(d) {
    const b = d && d.backup, busy = pending && pending.kind === "backup", on = SVC.online();
    const rows = b ? Object.entries(b.repos).map(([k, x]) => `<li>${lamp(x.ok ? "ok" : "warn")}${logo("github", 22)}<strong>${esc(k === "backend" ? "Backend" : "Frontend")}</strong><span>${esc(x.code === "new" ? `${x.n} ${T("bk_new")}` : T("bk_" + x.code))}</span></li>`).join("") : "";
    return card(T("bk"), `<p class="hqp-say">${esc(T("bk_say"))}</p>${rows ? `<ul class="hqp-log">${rows}</ul>` : ""}<div class="hqp-fresh"><span>${esc(b && b.good ? `${T("bk_when")}: ${ago(b.good)}` : T("bk_never"))}${SVC.known() && !on ? ` · ${esc(T("offline"))}` : ""}</span>${ctx.viewer() ? "" : `<button type="button" data-hqp-backup="1"${pending || !on ? " disabled" : ""}>⬇ ${esc(T(busy ? "bk_busy" : "bk_go"))}</button>`}</div>`, "hqp-gap");
  }
  const VIEW = {report: REPORT, traffic: TRAFFIC, deploy: DEPLOY};

  function refresh(w) {
    const busy = pending && pending.kind === "refresh" && pending.page === w, d = data[w];
    return `<div class="hqp-fresh"><span>${esc(T("updated"))}: ${esc(d ? ago(d.at) : "–")}</span>${ctx.viewer() ? "" : `<button type="button" data-hqp-refresh="${w}"${pending || !(SVC.online() || fromCloud(w)) ? " disabled" : ""}>↻ ${esc(T(busy ? "refreshing" : "refresh"))}</button>`}</div>`;
  }

  // ---------- step sheet ----------
  function dialog() {
    let d = document.getElementById("hq-sheet");
    if (!d) { d = document.createElement("dialog"); d.id = "hq-sheet"; document.body.appendChild(d); d.addEventListener("close", () => { sheetId = null; sheetNote = null; }); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
    return d;
  }
  // Same form as the old admin panel's suggestion; every site deploy needs a name of its own.
  const freshVersion = () => { const n = new Date(), p = (x) => String(x).padStart(2, "0"); return `hijemba-api-${n.getFullYear()}${p(n.getMonth() + 1)}${p(n.getDate())}_${p(n.getHours())}${p(n.getMinutes())}${p(n.getSeconds())}`; };
  function shipSheet(d) {
    const tests = sheetId === "tests", row = tests ? testRow() : sendRow(data.deploy), pinBox = d.querySelector("[data-hqp-pin]"), keep = pinBox ? pinBox.value : "", had = pinBox && document.activeElement === pinBox, tick = d.querySelector("[data-hqp-db]"), db = tick && tick.checked, lock = data.deploy.lock, last = data.deploy.send;
    const name = (k) => k === "backend" ? "Backend" : "Frontend", time = (x) => new Date(x).toLocaleString(loc(), {day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"});
    const facts = tests ? CLOUD.tests().map(x => [name(x.side), T("t_" + x.s)]) : last ? [[T("ship_last"), time(last.at)], ...Object.entries(last.repos).map(([k, x]) => [name(k), !x.ok ? T("e_send_" + x.code) + (x.files ? " " + x.files.join(", ") : "") : x.code === "sent" ? `${x.n} ${T("ship_sent")}` : T("ship_" + x.code)])] : [];
    const form = tests ? "" : ctx.viewer() ? `<p class="hqp-lock">${esc(T("readonly"))}</p>` : lock !== "ready" ? `<p class="hqp-lock">🔒 ${esc(T(lock === "locked" ? "pin_locked" : "pin_none"))}</p>` : CLOUD.running() && !shipping() ? `<p class="hqp-lock">${esc(T("ship_busy"))}</p>` :
      `<form class="svc-sms" data-hqp-start="send"><b>${esc(T("ship"))}</b><div><input type="password" inputmode="numeric" autocomplete="off" maxlength="12" data-hqp-pin placeholder="${esc(T("pin"))}" aria-label="${esc(T("pin"))}"><button type="submit"${pending || shipping() || !SVC.online() ? " disabled" : ""}>▶ ${esc(T("start"))}</button></div><label class="hqc-db"><input type="checkbox" data-hqp-db${db ? " checked" : ""}>${esc(T("ship_db"))}</label><small>${esc(SVC.online() ? `${T("ship_note")} ${T("ship_keep")}` : T("offline"))}</small></form>`;
    d.innerHTML = `<div class="svc-sh">${logo("github", 34)}<div><h2>${esc(row.title)}</h2></div><span class="svc-pill ${row.s}">${lamp(row.s)}${esc(T("s_" + row.s))}</span><button type="button" class="svc-x" data-hqp-close aria-label="${esc(T("close"))}">✕</button></div>
      <p class="hqp-state ${row.s}">${esc(row.text)}</p>${facts.length ? `<dl class="hqp-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}${form}${sheetNote ? `<p class="hqp-note ${sheetNote.ok ? "ok" : "bad"}" role="status">${esc(sheetNote.text)}</p>` : ""}${tests ? `<div class="svc-acts">${CLOUD.tests().filter(x => x.url).map(x => `<a class="svc-act account" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${name(x.side)} ↗</a>`).join("")}</div>` : ""}`;
    const now = d.querySelector("[data-hqp-pin]"); if (now && keep) now.value = keep; if (now && had) now.focus();
    if (!d.open) d.showModal();
  }
  function sheet() {
    if (["ship", "tests"].includes(sheetId) && data.deploy) return shipSheet(dialog());
    const s = sheetId && data.deploy && data.deploy.steps.find(x => x.id === sheetId), d = dialog(); if (!s) { if (d.open) d.close(); return; }
    const st = stepState(s), typed = d.querySelector("[data-hqp-pin]"), keep = typed ? typed.value : "", had = typed && document.activeElement === typed, lock = data.deploy.lock, href = SVC.link(STEP_SERVICE[s.id]);
    const time = (x) => new Date(x).toLocaleString(loc(), {day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"});
    const ver = s.id === "frontendVersion", name = d.querySelector("[data-hqp-ver]"), named = name && name.dataset.typed ? name.value : freshVersion();
    const verBox = ver ? `<label class="hqp-ver">${esc(T("ver_name"))}<input type="text" data-hqp-ver maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(named)}"${name && name.dataset.typed ? ` data-typed="1"` : ""}></label>` : "";
    const start = ctx.viewer() ? `<p class="hqp-lock">${esc(T("readonly"))}</p>` : lock === "ready" ? `<form class="svc-sms" data-hqp-start="${s.id}"><b>${esc(T("start_step"))}</b>${verBox}<div><input type="password" inputmode="numeric" autocomplete="off" maxlength="12" data-hqp-pin placeholder="${esc(T("pin"))}" aria-label="${esc(T("pin"))}"><button type="submit"${pending || st === "busy" || !SVC.online() ? " disabled" : ""}>${ver ? esc(T("ver_write")) : `▶ ${esc(T("start"))}`}</button></div><small>${esc(SVC.online() ? T("pin_note") : T("offline"))}${s.id === "supabase" ? " " + esc(T("mig_note")) : ver ? " " + esc(T("ver_note")) : ""}</small></form>` : `<p class="hqp-lock">🔒 ${esc(T(lock === "locked" ? "pin_locked" : "pin_none"))}</p>`;
    d.innerHTML = `<div class="svc-sh">${logo(STEP_SERVICE[s.id], 34)}<div><h2>${esc(T(s.id))}</h2></div><span class="svc-pill ${st}">${lamp(st)}${esc(T("s_" + st))}</span><button type="button" class="svc-x" data-hqp-close aria-label="${esc(T("close"))}">✕</button></div>
      <p class="hqp-state ${st}">${esc(stepText(s))}</p><dl class="hqp-facts">${[["d_when", liveAt(s) && time(liveAt(s))], ["ran", s.run && time(s.run)], ["version", s.tag]].filter(x => x[1]).map(([k, v]) => `<div><dt>${esc(T(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${start}${sheetNote ? `<p class="hqp-note ${sheetNote.ok ? "ok" : "bad"}" role="status">${esc(sheetNote.text)}</p>` : ""}${href ? `<div class="svc-acts"><a class="svc-act account" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(T("open"))} ↗</a></div>` : ""}`;
    const now = d.querySelector("[data-hqp-pin]"); if (now && keep) now.value = keep; if (now && had) now.focus();
    if (!d.open) d.showModal();
  }

  // ---------- painting, data and requests ----------
  function paint() {
    const root = open && roots[open]; if (!root) return;
    painted = section(open); key = painted + "/" + sub(); chartN = 0; for (const k of Object.keys(charts)) delete charts[k];
    const d = data[open], sel = root.contains(document.activeElement) ? [...document.activeElement.attributes].find(a => a.name.startsWith("data-hqp-")) : null;
    root.innerHTML = (notice ? `<p class="notice" role="status">${esc(notice)}</p>` : "") + (painted === "dep-cloud" ? CLOUD.view() + backup(d) : painted === "dep-test" ? TRY.view() : !d ? `<p class="notice">${esc(errors[open] || "…")}</p>` : (SVC.known() && !SVC.online() && !fromCloud(open) ? `<p class="notice">${esc(T("offline"))}</p>` : d.stale ? `<p class="notice">${esc(T("stale"))}</p>` : "") + VIEW[open][painted](d) + (open === "report" && d.hidden ? `<p class="hqp-say">${d.hidden} ${esc(T("hidden"))}</p>` : "")) + `<div class="svc-tip" hidden></div>`;
    draw();
    if (sel) { const el = root.querySelector(`[${sel.name}="${CSS.escape(sel.value)}"]`); if (el) { el.focus({preventScroll: true}); if (el.type === "search") el.setSelectionRange(el.value.length, el.value.length); } }
  }
  const CLOUD_BRANCH = "hq-cloud", CLOUD_FLOW = "hq-reports.yml", CLOUDY = ["report", "traffic"], CLOUD_WAIT = 900000;
  const cloudHas = {}; // per summary: true once GitHub has a copy, false when it has none (asked once per sign-in)
  const repaint = () => { paint(); if (sheetId) sheet(); if (ctx) ctx.badge(); };
  // The computer and GitHub Actions (pc/cloud/reports.js) build the same summary; the newer one is shown. Answers to
  // requests sent to the computer come only from its own copy.
  const newest = (pc, cl) => !cl ? pc : !pc || Date.parse(cl.at) > Date.parse(pc.at) ? {...cl, last: pc && pc.last} : pc;
  // GitHub's own clock can skip a run. An old report that is being looked at with the computer off is rebuilt without a tap.
  const OLD_MS = {report: 65 * 60000, traffic: 6.5 * 3600000}, asked = {};
  function freshen(w) {
    if (!OLD_MS[w] || w !== open || pending || ctx.viewer() || !SVC.known() || SVC.online() || !fromCloud(w) || !data[w]) return;
    if (Date.now() - Date.parse(data[w].at) < OLD_MS[w] || Date.now() - (asked[w] || 0) < 20 * 60000) return;
    asked[w] = Date.now(); send("refresh", {page: w});
  }
  const fromCloud = (w) => cloudHas[w] === true; // GitHub can refresh it, whichever copy is shown now
  async function pull(w) {
    if (!ctx || pulling || !w) return;
    pulling = true; const g = gen;
    try {
      const read = async (branch) => { const res = await ctx.gh(`repos/${REPO}/contents/${w}.json?ref=${branch}`); return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(res.content || "").replace(/\s/g, "")), c => c.charCodeAt(0)))); };
      const [pc, cl] = await Promise.all([read(BRANCH).catch(e => { if (e.status !== 404 || !CLOUDY.includes(w)) throw e; return null; }), CLOUDY.includes(w) && cloudHas[w] !== false ? read(CLOUD_BRANCH).catch(e => { if (e.status === 404 && g === gen) cloudHas[w] = false; return null; }) : null]);
      if (g !== gen) return; if (cl) cloudHas[w] = true; if (!pc && !cl) throw Object.assign(new Error("404"), {status: 404});
      const next = newest(pc, cl), was = JSON.stringify(data[w]);
      data[w] = next; errors[w] = "";
      const l = next.last;
      if (pending && pending.page === w && pending.cloud && next.by === "cloud" && Date.parse(next.at) > pending.at) { pending = null; ctx.toast(T("refreshed")); repaint(); }
      else if (pending && pending.page === w && l && l.id === pending.id) {
        const p = pending; pending = null;
        if (p.task === "send") { if (l.ok) shipped(); else { go = null; sheetNote = {ok: false, text: T("e_" + l.code)}; } }
        else if (p.kind === "deploy") { const done = T(p.task === "frontendVersion" ? "ver_done" : "started"); sheetNote = l.ok ? {ok: true, text: done} : {ok: false, text: T("e_" + l.code)}; if (l.ok) ctx.toast(`${T(p.task)}: ${done}`); }
        else if (p.kind === "backup") { if (l.ok) ctx.toast(T("bk_done")); else notice = T("e_" + l.code); }
        else if (l.ok) ctx.toast(T("refreshed")); else notice = T("notfresh");
        repaint();
      } else if (was !== JSON.stringify(next)) repaint();
    } catch (e) {
      if (g !== gen) return;
      if (!data[w]) { errors[w] = e.status === 404 ? T("nodata") : String(e.message || e); paint(); }
    } finally { pulling = false; }
    freshen(w);
    if (pending && Date.now() - pending.at > (pending.cloud ? CLOUD_WAIT : WAIT_MS[pending.task === "send" ? "send" : pending.kind])) { const p = pending; pending = null; go = null; if (p.kind === "deploy" && sheetId) sheetNote = {ok: false, text: T("nopick")}; else notice = T(p.cloud ? "notfresh" : "nopick"); repaint(); }
  }
  const working = () => !!(data.deploy && !pcOff() && data.deploy.steps.some(s => s.state === "busy"));
  const onCloud = () => open === "deploy" && section("deploy") === "dep-cloud";
  const usesCloud = () => onCloud() || (open === "deploy" && section("deploy") === "dep-pc"); // the computer's tab compares with GitHub too
  const cloud = async () => { await CLOUD.load(); if (usesCloud()) paint(); if (ctx) ctx.badge(); };
  const onTest = () => open === "deploy" && section("deploy") === "dep-test";
  const picking = () => document.activeElement && document.activeElement.matches("[data-hqt-ref]"); // a repaint would close the open list
  const tryout = async () => { await TRY.load(); if (onTest() && !picking()) paint(); if (ctx) ctx.badge(); };
  function schedule() {
    clearTimeout(timer); if (!ctx) return;
    timer = setTimeout(async () => { if (document.visibilityState === "visible") { if (pending) await pull(pending.page); else if (open) { await pull(open); if (usesCloud()) await cloud(); if (onTest()) await tryout(); SVC.poke(); } } schedule(); }, pending ? 3000 : (usesCloud() && (CLOUD.running() || CLOUD.tests().some(x => x.s === "busy"))) || (onTest() && TRY.running()) ? 10000 : open === "deploy" && working() ? 10000 : 60000);
  }
  async function send(kind, extra) {
    if (pending) return;
    const g = gen, c = ctx, by = c.actor(), id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, "0")).join(""), page = kind === "deploy" ? "deploy" : extra.page;
    const alive = () => { if (g !== gen) throw new Error("signed out"); };
    const cloud = kind === "refresh" && !SVC.online() && fromCloud(page); // computer off: GitHub Actions does it
    notice = ""; pending = {id, kind, page, task: extra.task, at: Date.now(), cloud}; repaint(); schedule();
    try {
      if (cloud) { await c.gh(`repos/${REPO}/actions/workflows/${CLOUD_FLOW}/dispatches`, {method: "POST", body: {ref: "main", inputs: {what: page}}}); return; }
      let to;
      if (extra.pin) {
        const key = await crypto.subtle.importKey("jwk", SVC.publicKey(), {name: "RSA-OAEP", hash: "SHA-256"}, false, ["encrypt"]);
        to = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({name: "RSA-OAEP"}, key, new TextEncoder().encode(JSON.stringify({p: extra.pin, i: id, t: extra.task, at: Date.now(), ...(extra.version ? {v: extra.version} : {})}))))));
      }
      alive(); await c.ensureData(); alive();
      for (let k = 0; ; k++) {
        const cur = await c.readData(REQUEST, null); alive();
        try { await c.writeData(REQUEST, {id, at: new Date().toISOString(), by, kind, ...(kind === "deploy" ? {task: extra.task, to} : {page})}, cur.sha, `HQ web panel: ${kind} ${extra.task || page}`); break; }
        catch (e) { alive(); if (k >= 3 || ![409, 422].includes(e.status)) throw e; }
      }
    } catch (e) { if (g !== gen) return; pending = null; go = null; const text = `${T("failed")}: ${String(e.message || e).slice(0, 160)}`; if (kind === "deploy" && sheetId) sheetNote = {ok: false, text}; else notice = text; repaint(); }
  }

  // ---------- events ----------
  document.addEventListener("click", e => {
    if (!ctx || !e.target.closest) return;
    const hit = (a) => e.target.closest(`[${a}]`); let el;
    if (hit("data-hqp-close")) dialog().close();
    else if ((el = hit("data-hqp-refresh"))) { if (el.dataset.hqpRefresh === "report") PEOPLE.refresh(); send("refresh", {page: el.dataset.hqpRefresh}); }
    else if (hit("data-hqp-backup")) send("backup", {page: "deploy"});
    else if ((el = hit("data-hqp-span"))) { span = el.dataset.hqpSpan; paint(); }
    else if ((el = hit("data-hqp-site"))) { site = el.dataset.hqpSite; city = null; shown = 5; paint(); ctx.badge(); }
    else if ((el = hit("data-hqp-range"))) { range = el.dataset.hqpRange; shown = 5; paint(); ctx.badge(); }
    else if ((el = hit("data-hqp-city"))) { city = el.dataset.hqpCity === "*" ? null : el.dataset.hqpCity; shown = 5; paint(); }
    else if ((el = hit("data-hqp-view"))) { view = el.dataset.hqpView; paint(); }
    else if (hit("data-hqp-more")) { shown += 10; paint(); }
    else if ((el = hit("data-hqp-cat"))) { cat = cat === el.dataset.hqpCat ? null : el.dataset.hqpCat; paint(); }
    else if ((el = hit("data-hqp-step"))) { sheetId = el.dataset.hqpStep; sheetNote = null; sheet(); }
    else tip(e);
  });
  document.addEventListener("toggle", e => { if (e.target.matches && e.target.matches("[data-hqp-one]")) single = e.target.open; }, true); // a repaint keeps the list open
  document.addEventListener("input", e => { if (e.target.matches("[data-hqp-ver]")) e.target.dataset.typed = "1"; });
  document.addEventListener("submit", e => {
    if (!e.target.matches("[data-hqp-start]")) return;
    e.preventDefault(); const box = e.target.querySelector("[data-hqp-pin]"), pin = box.value.trim(); sheetNote = null;
    if (!/^\d{6,12}$/.test(pin)) { sheetNote = {ok: false, text: T("pin_bad")}; sheet(); return; }
    const ver = e.target.querySelector("[data-hqp-ver]"), version = ver ? ver.value.trim() : "";
    if (ver && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(version)) { sheetNote = {ok: false, text: T("ver_bad")}; sheet(); return; }
    const tick = e.target.querySelector("[data-hqp-db]"), db = !!(tick && tick.checked); box.value = "";
    if (e.target.dataset.hqpStart === "send") ship(pin, db); else send("deploy", {task: e.target.dataset.hqpStart, pin, version});
  });
  function tip(e) {
    const root = open && roots[open], box = root && root.querySelector(".svc-tip"); if (!box) return;
    const bin = e.target.closest && e.target.closest("[data-hqp-tip]"), sl = e.target.closest && e.target.closest("[data-tip]");
    if (!root.contains(bin || sl)) { box.hidden = true; return; }
    if (sl) box.textContent = sl.dataset.tip;
    else { const [title, ...rows] = bin.dataset.hqpTip.split("||"); box.innerHTML = `<b>${esc(title)}</b>${rows.map(r => { const [h, n, v] = r.split("|"); return `<span><i class="sw h${esc(h)}"></i>${esc(n)}<em>${esc(v)}</em></span>`; }).join("")}`; }
    box.hidden = false; const w = box.offsetWidth;
    box.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, e.clientX - w / 2))}px`; box.style.top = `${Math.max(6, e.clientY - box.offsetHeight - 16)}px`;
  }
  document.addEventListener("pointermove", e => { if (e.pointerType === "mouse") tip(e); });
  window.addEventListener("resize", () => { if (open) draw(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && open) pull(open).then(schedule); });

  const badges = {
    report: (d) => ({count: d.flow ? `${(d.home || {}).total + (d.pro || {}).total || "…"}` : "…"}),
    traffic: (d) => { const s = d.sites.hijemba; return {count: s && s.ranges ? num(s.ranges.d7.uniqueVisitors, 0) : "…"}; },
    deploy: () => ({count: CLOUD.count(), alarm: CLOUD.failed(), live: CLOUD.running()}), // GitHub is the main way
  };
  const tabCount = {
    "rep-home": d => d.home && d.home.total, "rep-pro": d => d.pro && d.pro.total, "rep-subs": d => d.subs && paidSubs(d), "rep-revenue": d => C$(Math.round(revYear(d))), "rep-cats": d => d.cats && d.cats.filter(c => c.pros).length, "rep-flow": d => d.flow && d.flow.jobs, report: () => "▦",
    traffic: d => trf(d, r => num(r.uniqueVisitors, 0)), "trf-pages": d => trf(d, r => r.pages.length), "trf-places": d => { const v = (d.sites[site] || {}).visits; return v ? new Set(inRange(v, d).map(x => x.c)).size : trf(d, r => r.countries.length); }, "trf-tech": d => trf(d, r => `%${pct((r.devices.find(x => x[0] === "mobile") || [0, 0])[1], sum(r.devices.map(x => x[1])))}`), "trf-health": d => trf(d, r => r.lcpP75ms == null ? "–" : `${num(r.lcpP75ms / 1000, 1)}${T("sec")}`),
    "dep-pc": d => { const r = shipRows(d); return CLOUD.ready() ? `${r.filter(x => x.s === "ok").length}/${r.length}` : "…"; }, "dep-cloud": () => CLOUD.count(), "dep-test": () => TRY.count(), "dep-history": d => d.log.length,
  };
  const trf = (d, fn) => { const s = d.sites[site]; return s && s.ranges ? fn(s.ranges[range]) : "–"; };

  window.HQ_PAGES = {
    ids: Object.keys(PAGES), worldOf,
    title: (w) => T(w),
    badge: (w) => data[w] || w === "deploy" ? badges[w](data[w]) : {count: "…"},
    tabs: (w) => PAGES[w].map(id => { const c = data[w] || ["dep-cloud", "dep-test"].includes(id) ? tabCount[id](data[w]) : "…"; return {id, label: T("tab-" + id), count: c == null ? "–" : c}; }),
    section,
    shell: (w) => `<div class="svc" id="${w}" data-hqp-root="${w}"></div>`,
    mount(c, w) { ctx = c; PEOPLE.use(c, () => { if (open === "report" && sub()) paint(); }); CLOUD.use(c, () => { if (usesCloud()) paint(); }); TRY.use(c, () => { if (onTest()) paint(); }); for (const k of Object.keys(PAGES)) roots[k] = document.querySelector(`[data-hqp-root="${k}"]`); const first = open === null; open = worldOf(w) ? w : null; paint(); if (first) this.warm(); if (open && !data[open]) pull(open).then(schedule); else if (!timer) schedule(); },
    // The numbers on the top buttons need one read of each summary after sign-in.
    async warm() { for (const k of Object.keys(PAGES)) if (!data[k]) await pull(k); if (ctx) await cloud(); if (ctx) await tryout(); schedule(); },
    shown(w) { const was = open; open = worldOf(w) ? w : null; if (open && (open !== was || key !== section(open) + "/" + sub())) { notice = ""; city = null; shown = 5; paint(); } if (open && open !== was) pull(open).then(schedule); if (usesCloud()) cloud().then(schedule); if (onTest()) tryout().then(schedule); },
    reset() { gen++; CLOUD.reset(); TRY.reset(); PEOPLE.reset(); clearTimeout(timer); timer = null; const d = document.getElementById("hq-sheet"); if (d) d.remove(); for (const o of [data, errors, roots, charts, cloudHas, asked]) for (const k of Object.keys(o)) delete o[k]; ctx = null; open = null; pending = null; notice = ""; sheetId = null; sheetNote = null; go = null; starting = false; single = false; },
    _test: {S, PAGES, VIEW, backup, stepList, shipRows, ship, newest, pull, send, data, set: (w, d, c) => { data[w] = d; ctx = c; open = w; }},
  };
})();
