/* HiJemba HQ web panel: "Tanıtım Sunumu" (Cem, 2026-12-29): one slide per panel page (what it is for, how it works,
 * what it shows), and one button that turns all of them into a PDF, so nobody has to remember how the panel works.
 *
 * What keeps it current: the pages, their names, their order, the numbers, the agents and what starts them are read from the
 * panel itself, so a new or renamed page appears here by itself. The explanations (TEXT below) are written by hand.
 * tests/test_web_guide.py fails when a page has no explanation, and when a panel file changed after the explanations
 * were last compared with it (guide-check.js, written by scripts/guide_checked.py).
 *
 * The drawings are lists of simple shapes, used twice: as SVG on the page and as vector shapes in the PDF.
 * jsPDF and the two fonts are loaded only when the PDF is asked for. The CSP forbids style="".
 */
(() => {
  "use strict";
  const S = {
    tr: {title: "Tanıtım Sunumu", sub: "Her panel sayfası için bir slayt: ne işe yarar, nasıl çalışır, ne gösterir.", pdf: "PDF'e dönüştür", busy: "PDF hazırlanıyor…", done: "PDF indirildi ✓", open: "Dosyayı aç", failed: "PDF hazırlanamadı. İnternet bağlantını kontrol edip yeniden dene.",
      what: "Ne işe yarar", how: "Nasıl çalışır", shows: "Ne gösterir", sign: "Menüdeki işaret", num: "Menüdeki sayı", now: "Şu an", go: "Bu sayfayı aç", prev: "Önceki", next: "Sonraki", pick: "Slayt seç", missing: "Bu sayfanın açıklaması henüz yazılmadı.", checked: "Açıklamalar panelle en son karşılaştırıldı:", general: "Genel",
      cover: "HiJemba HQ Paneli", cover_sub: "Panel ne iş yapar, nasıl çalışır, ne gösterir", map: "Panelde neler var", team: "Ajanlar kimdir", hours: "Sağda her ajanı neyin başlattığı yazar. Ajanların belli günü ve saati yoktur.", services: "Bu sayfadaki servisler", estop: "Acil durdurma açık: hiçbir ajan çalışmıyor.", file: "HiJemba-HQ-Paneli-Tanitim"},
    en: {title: "Panel Guide", sub: "One slide per panel page: what it is for, how it works, what it shows.", pdf: "Convert to PDF", busy: "Preparing the PDF…", done: "PDF downloaded ✓", open: "Open the file", failed: "The PDF could not be made. Check your connection and try again.",
      what: "What it is for", how: "How it works", shows: "What it shows", sign: "Sign in the menu", num: "Number in the menu", now: "Now", go: "Open this page", prev: "Previous", next: "Next", pick: "Choose a slide", missing: "This page has no explanation yet.", checked: "Explanations last compared with the panel:", general: "General",
      cover: "HiJemba HQ Panel", cover_sub: "What the panel does, how it works, what it shows", map: "What is in the panel", team: "Who the agents are", hours: "On the right: what starts each agent. Agents have no fixed day or time.", services: "Services on this page", estop: "Emergency stop is on: no agent is working.", file: "HiJemba-HQ-Panel-Guide"},
  };

  // id: [drawing, tr, en]; a language is [what, [how], [shows], meaning of the number in the menu].
  const INTRO = {
    "about": ["screens", ["Panel nedir", "HiJemba'nın yönetim ekranıdır. Site, uygulama, para, servisler ve ajan ekibi tek yerden izlenir ve yönetilir.",
        ["Telefonda ve bilgisayarda aynı adresten açılır: hijemba.github.io/hq", "Herkes kendi anahtarıyla girer; anahtar yalnız o cihazda saklanır", "Panel kendini 5 dakikada bir yeniler"],
        ["Üst sırada ana bölümler, altında o bölümün sayfaları", "Her düğmede o sayfanın en önemli sayısı", "Açık olan sayfa yeşildir"]],
      ["What the panel is", "HiJemba's management screen. The site, app, money, services and agent team are watched and run from one place.",
        ["Opens at the same address on phone and computer: hijemba.github.io/hq", "Everyone signs in with their own key, kept only on that device", "The panel refreshes itself every 5 minutes"],
        ["Main sections on top, the section's pages below", "Each button carries that page's most important number", "The open page is green"]]],
    "flow": ["flow", ["Bilgi nereden geliyor", "Panelin kendi sunucusu yoktur. Bütün kayıtlar HiJemba'nın özel GitHub alanında durur; panel onları okur ve gösterir.",
        ["Servis testleri ve raporlar GitHub'da hazırlanır", "Bilgisayardaki yönetim programı açıksa o da rapor gönderir", "Senin kararların ve iş emirlerin de GitHub'a kaydedilir"],
        ["Kişi bilgileri istisnadır: doğrudan HiJemba sunucusundan gelir, hiçbir yere yazılmaz", "İnternet ya da GitHub cevap vermezse son bilinen durum görünür"]],
      ["Where the information comes from", "The panel has no server of its own. All records live in HiJemba's private GitHub space; the panel reads and shows them.",
        ["Service tests and reports are prepared in GitHub", "If the admin program on the computer is on, it sends reports too", "Your decisions and work orders are saved to GitHub as well"],
        ["Personal details are the exception: they come straight from the HiJemba server and are written nowhere", "If the internet or GitHub does not answer, the last known state is shown"]]],
    "work": ["steps", ["Bir iş nasıl ilerler", "Sen fikri verirsin, ekip araştırmadan koda kadar hazırlar, NEXUS tek paket halinde getirir, sen bir kere onaylarsın. Onayın olmadan hiçbir kod ana koda eklenmez.",
        ["1. Yeni İş Emri sayfasında işi düz yazıyla anlatırsın", "2. NEXUS en geç bir saat içinde başlar ve işi ajanlara dağıtır", "3. Araştırma, maliyet, tasarım, kod ve kontrol sırayla biter", "4. Hazır paket Projeler sayfasındaki sonuç kutusuna gelir, sen onaylarsın"],
        ["Projeler sayfasında işin hangi aşamada olduğu görünür", "Kod değişikliği varsa Onay Bekleyen İşler sayfasına düşer; Birleştir koda ekler, Deploy canlıya çıkarır", "Ajanın sana sorusu varsa Bekleyen Sorular sayfasına gelir"]],
      ["How a job moves along", "You give the idea, the team prepares everything from research to code, NEXUS brings it as one package and you approve once. No code joins the main code without your approval.",
        ["1. You describe the job in plain words under New work order", "2. NEXUS starts within an hour and assigns the work to the agents", "3. Research, cost, design, code and checks are finished in turn", "4. The finished package arrives in the result box under Projects and you approve it"],
        ["Projects shows the stage each job is in", "Code changes land on the approvals page; Merge adds them to the code, Deploy puts them live", "If an agent has a question for you, it lands on the questions page"]]],
    "roles": ["people", ["Kim ne yapabilir", "İki giriş türü vardır: Yönetici (Cem) ve İnceleyici (Melike).",
        ["Yönetici onaylar, reddeder, yayın başlatır ve ekibi yönetir", "İnceleyici her şeyi okur, ama birleştiremez, karar veremez ve yayın başlatamaz", "İnceleyicinin önerisi ilgili kartın altında Yöneticiye görünür"],
        ["Kararların yanında kimin verdiği yazar", "Müşteri ve Pro kişi bilgilerini yalnız Yönetici görür"]],
      ["Who can do what", "There are two kinds of sign-in: Owner (Cem) and Reviewer (Melike).",
        ["The owner approves, rejects, deploys and runs the team", "The reviewer reads everything but cannot merge, decide or deploy", "The reviewer's suggestion appears to the owner under the card"],
        ["Each decision carries the name of the person who made it", "Only the owner sees customers' and pros' personal details"]]],
  };
  const TEXT = {
    "services": ["lights", ["Dış servislerin (ödeme, SMS, mail, giriş, sunucu) çalışıp çalışmadığını tek düğmeyle dener.",
        ["Testi başlat düğmesine basarsın; test GitHub'da yapılır, bilgisayar gerekmez", "Birkaç dakika sürer, ışıklar tek tek güncellenir", "Bir servise dokununca ayrıntısı ve hesap bağlantısı açılır"],
        ["Kaç servisin çalıştığı", "Yeşil: çalışıyor, sarı: dikkat, kırmızı: sorun var", "Son testin ne zaman yapıldığı"], "▶ test buradan başlar"],
      ["Tests with one button whether the outside services (payments, SMS, mail, sign-in, servers) work.",
        ["Press Start test; it runs in GitHub, no computer needed", "It takes a few minutes and the lights update one by one", "Tap a service for its details and account link"],
        ["How many services work", "Green: working, yellow: attention, red: problem", "When the last test ran"], "▶ tests start here"]],
    "svc-app": ["lights", ["Uygulamanın ve sitenin doğrudan kullandığı servisleri gösterir. Biri bozulursa kullanıcı hemen etkilenir.",
        ["Her kutu bir servistir; dokununca ayrıntı açılır", "Tek bir servisi ayrıca test edebilirsin"],
        ["Servisin durumu ve ücreti", "Limiti varsa ne kadarının dolduğu"], "çalışan servis / toplam; sorun varsa sorunlu servis sayısı"],
      ["Shows the services the app and site use directly. If one breaks, users feel it at once.",
        ["Each box is a service; tap it for details", "You can test a single service on its own"],
        ["The service's state and fee", "How full its limit is, if it has one"], "working / total; with a problem, the number of failing services"]],
    "svc-infra": ["server", ["Sitenin arkasındaki altyapıyı gösterir: sunucu, veritabanı, kod deposu ve uygulama derleme.",
        ["Durumlar servis testinden gelir", "Kutuya dokununca hesap ve fatura bağlantısı açılır"],
        ["Altyapı servislerinin durumu", "Kullanım limitine ne kadar yaklaşıldığı"], "çalışan servis / toplam; sorun varsa sorunlu servis sayısı"],
      ["Shows the infrastructure behind the site: server, database, code storage and app builds.",
        ["States come from the service test", "Tap a box for the account and billing links"],
        ["The state of each infrastructure service", "How close usage is to the limit"], "working / total; with a problem, the number of failing services"]],
    "svc-store": ["phone", ["Google Play ve App Store hesaplarının durumunu gösterir.",
        ["Durumlar servis testinden gelir", "Kutuya dokununca mağaza hesabı açılır"],
        ["Mağaza hesaplarının çalışıp çalışmadığı", "Üyelik ücretleri"], "çalışan hesap / toplam; sorun varsa sorunlu hesap sayısı"],
      ["Shows the state of the Google Play and App Store accounts.",
        ["States come from the service test", "Tap a box to open the store account"],
        ["Whether the store accounts work", "Membership fees"], "working / total; with a problem, the number of failing accounts"]],
    "svc-mail": ["mail", ["Alan adlarını ve şirket e-posta kutularını gösterir.",
        ["Durumlar servis testinden gelir", "Kutuya dokununca ayrıntı ve hesap bağlantısı açılır"],
        ["Alan adları ve e-posta kutularının durumu", "Bunların ücretleri"], "çalışan servis / toplam; sorun varsa sorunlu servis sayısı"],
      ["Shows the domains and the company mailboxes.",
        ["States come from the service test", "Tap a box for details and the account link"],
        ["The state of domains and mailboxes", "What they cost"], "working / total; with a problem, the number of failing services"]],
    "svc-cal": ["calendar", ["Bitecek, yenilenecek ya da ödenecek her şeyi tarih sırasıyla gösterir. Amaç hiçbir süreyi kaçırmamaktır.",
        ["En yakın ve en önemli tarihler üstte büyük yazar", "Altında 12 aylık takvim vardır", "Bir tarihe dokununca ne yapman gerektiği yazar"],
        ["Elle yenilemen gerekenler", "Kendi yenilenenler ve karttan çekilecekler", "Bilerek bırakılanlar"], "takvimdeki kayıt sayısı"],
      ["Shows everything that expires, renews or has to be paid, in date order, so no deadline is missed.",
        ["The nearest and most important dates are big at the top", "Below is a 12-month calendar", "Tap a date to read what you need to do"],
        ["What you must renew by hand", "What renews itself and what is charged to the card", "What is being let go on purpose"], "entries in the calendar"]],
    "svc-usage": ["gauge", ["Servislerin ücretsiz ya da satın alınmış limitlerinin ne kadarının dolduğunu gösterir.",
        ["Her gösterge bir limittir; doldukça rengi değişir", "Kullanılan ve limit servisin kendisinden okunur; servis limit bildirmiyorsa yalnız kullanılan yazar"],
        ["Veritabanı, mail ve test dakikası gibi limitler", "Kalan kredi ve bakiye", "Bakiyenin tahminen kaç gün yeteceği"], "en dolu limitin yüzdesi"],
      ["Shows how much of each service's free or paid limit is used up.",
        ["Each dial is one limit; its colour changes as it fills", "Used amount and limit are read from the service itself; if it reports no limit, only the used amount is shown"],
        ["Limits such as database, mail and test minutes", "Credit and balance left", "About how many days the balance will last"], "the fullest limit, in percent"]],
    "svc-fees": ["table", ["Hangi servise ne kadar ödediğimizi ödeme türüne göre ayırır.",
        ["Servisler aylık, yıllık, kullandıkça ve ücretsiz diye dört kutuda toplanır", "Tutarlar elle yazılmaz: servisin kendisinden ya da kestiği faturadan gelir; logoya dokununca nereden geldiği görünür"],
        ["Her kutunun toplam tutarı", "Sürekli ücreti olmayan ya da ödeme kaydı bulunmayan servisler"], "ücretli servis sayısı"],
      ["Splits what we pay for each service by kind of payment.",
        ["Services are grouped in four boxes: monthly, yearly, pay as you go and free", "Amounts are never typed in: they come from the service itself or its bills; tap a logo to see the source"],
        ["The total of each box", "Services with no running fee or no payment on record"], "number of paid services"]],
    "svc-paid": ["line", ["Bugüne kadar servislere gerçekten ödenen parayı gösterir.",
        ["Ödemeler ay ay çizgide görünür; bir aya dokununca dağılımı açılır", "Dolar ödemeleri o günün kuruyla Kanada dolarına çevrilir"],
        ["Toplam ödenen ve aylık ortalama", "Paranın hangi servise gittiği", "Tek tek ödeme listesi"], "bugüne kadar ödenen toplam (CAD)"],
      ["Shows the money actually paid to services so far.",
        ["Payments are drawn month by month; tap a month for its split", "US dollar payments are converted at that day's rate"],
        ["Total paid and monthly average", "Which service the money went to", "The list of single payments"], "total paid so far (CAD)"]],
    "report": ["bars", ["İşin genel durumunu bir bakışta gösterir: kaç üye, kaç talep, ne kadar ciro.",
        ["Rakamlar HiJemba veritabanından hazırlanır; test ve kurucu hesapları sayılmaz", "Rakamlar saat başı tazelenir; Yenile düğmesiyle hemen de yenileyebilirsin", "Bir kutuya dokununca o konunun sayfası açılır"],
        ["Homeowner, Pro, ücretli abone ve ciro", "Haftalık ve yıllık yeni kayıtlar", "Talepten yoruma kadar kaç kişinin ilerlediği"], ""],
      ["Shows the business at a glance: members, jobs and revenue.",
        ["Numbers come from the HiJemba database; test and founder accounts are left out", "They are updated every hour; the Refresh button updates them at once", "Tap a box to open that subject's page"],
        ["Homeowners, pros, paying subscribers and revenue", "New sign-ups by week and year", "How many people get from a job to a review"], ""]],
    "rep-home": ["people", ["Ev sahiplerinin sayısını ve sitede nereye kadar ilerlediklerini gösterir.",
        ["Bir sayıya dokununca arkasındaki isimler, isme dokununca kişinin sayfası açılır; orada girişleri, hareketleri ve test/kurucu işareti de vardır", "Kişi bilgilerini yalnız Yönetici görür ve her bakış kayda geçer"],
        ["Toplam, bu hafta ve bugün gelenler", "E-postasını onaylayan, talep açan, Pro tutan kişi sayısı"], "toplam Homeowner"],
      ["Shows how many homeowners there are and how far they got on the site.",
        ["Tap a number for the names behind it, tap a name for that person's page", "Only the owner sees personal details, and every look is logged"],
        ["Total, this week and today", "How many confirmed their email, posted a job, hired a pro"], "total homeowners"]],
    "rep-pro": ["people", ["Pro'ların sayısını ve işe ne kadar hazır olduklarını gösterir.",
        ["Bir sayıya dokununca isimler, isme dokununca Pro'nun sayfası açılır; orada girişleri, hareketleri ve test/kurucu işareti de vardır", "Kişi bilgilerini yalnız Yönetici görür ve her bakış kayda geçer"],
        ["Toplam, bu hafta gelen ve işe açık olanlar", "Hizmet seçen, belgesi onaylanan, teklif veren sayısı", "Belgelerin durumu ve ortalama puan"], "toplam Pro"],
      ["Shows how many pros there are and how ready they are for work.",
        ["Tap a number for the names, tap a name for the pro's page, with sign-ins, actions and the test/founder mark", "Only the owner sees personal details, and every look is logged"],
        ["Total, new this week and open to work", "How many picked services, got a document approved, sent a quote", "Document states and average rating"], "total pros"]],
    "rep-subs": ["donut", ["Hangi Pro'nun hangi pakette olduğunu toplu olarak gösterir.",
        ["Ödeme karttan, App Store'dan ya da Google Play'den gelebilir", "Stripe test modundaysa sayfada uyarı çıkar"],
        ["Ücretli abone ve bu hafta yeni gelenler", "Ücretsiz, Silver ve Platinum dağılımı", "İptal edecekler ve nereden ödedikleri"], "ücretli abone sayısı"],
      ["Shows how the pros are spread over the plans.",
        ["Payment can come by card, App Store or Google Play", "A notice appears while Stripe is in test mode"],
        ["Paying subscribers and new ones this week", "The split between Free, Silver and Platinum", "Who will cancel and where they pay"], "paying subscribers"]],
    "rep-revenue": ["money", ["HiJemba'nın kazandığı parayı gösterir: iş komisyonu ve paket satışı.",
        ["Müşteriden tahsil edilen para ile bizim ciromuz ayrı gösterilir", "Test parası gerçek ciroya eklenmez, ayrı kutuda durur"],
        ["Son 12 ayın cirosu, komisyon ve paket geliri", "Tahsilat, iade ve ödeme bekleyen işler", "Stripe bakiyesi"], "12 aylık ciro (CAD)"],
      ["Shows the money HiJemba earns: job commission and plan sales.",
        ["Money collected from customers and our own revenue are kept apart", "Test money is never added to revenue; it has its own box"],
        ["12-month revenue, commission and plan income", "Collected, refunded and jobs awaiting payment", "The Stripe balance"], "12-month revenue (CAD)"]],
    "rep-cats": ["table", ["Hangi hizmette Pro var, hangisinde yok, onu gösterir. Pro aranacak alanlar buradan anlaşılır.",
        ["Bir kategoriye dokununca alt hizmetleri açılır", "Bir çubuk Pro sayısını, öteki talep sayısını gösterir"],
        ["Pro'su olmayan kategoriler", "Talep olup Pro olmayan hizmetler"], "Pro'su olan kategori sayısı"],
      ["Shows which services have pros and which do not, so it is clear where pros are needed.",
        ["Tap a category to open its services", "One bar counts pros, the other counts jobs"],
        ["Categories without a pro", "Services with jobs but no pro"], "categories that have a pro"]],
    "rep-flow": ["funnel", ["Bir talebin tekliften işe ve yoruma kadar nerede takıldığını gösterir.",
        ["Her basamakta kaç talebin kaldığı ve tutarı yazar", "Talep formunda fiyat sorulmaz; tutar işin ya da teklifin fiyatından gelir"],
        ["Talep, teklif, kabul, iş, tamamlanan ve yorum sayıları", "Talep başına teklif ve ortalama tutar", "Yorum yıldızları"], "toplam talep"],
      ["Shows where a job gets stuck on its way from quote to booking to review.",
        ["Each step tells how many jobs are left and their value", "The job form asks for no price; the amount comes from the booking or the quote"],
        ["Jobs, quotes, accepted, booked, completed and reviewed", "Quotes per job and the average amount", "Review stars"], "total jobs"]],
    "traffic": ["line", ["Siteye kaç kişi geldiğini ve ne kadar kaldığını gösterir.",
        ["Üstten siteyi (hijemba.com ya da tuncderman.com) ve süreyi seçersin", "Süre 24 saat, 7 gün ya da 30 gün olabilir", "Kendi ziyaretlerin de sayılır"],
        ["Ziyaretçi, oturum ve sayfa görüntüleme", "Ortanca kalış ve tek sayfada çıkanlar", "Gün gün ve ay ay grafik"], "seçili sürede gelen ziyaretçi"],
      ["Shows how many people came to the site and how long they stayed.",
        ["Pick the site (hijemba.com or tuncderman.com) and the period at the top", "The period is 24 hours, 7 days or 30 days", "Your own visits count too"],
        ["Visitors, sessions and page views", "Median stay and people who left after one page", "Charts by day and by month"], "visitors in the chosen period"]],
    "trf-pages": ["table", ["Sitede en çok hangi sayfaların açıldığını gösterir.",
        ["Site ve süre seçimi burada da geçerlidir"], ["Sayfa adresleri, çoktan aza", "Her sayfanın toplam içindeki payı"], "listedeki sayfa sayısı"],
      ["Shows which pages of the site are opened most.",
        ["The site and period choice applies here too"], ["Page addresses, most opened first", "Each page's share of the total"], "pages in the list"]],
    "trf-places": ["globe", ["Ziyaretçilerin hangi ülke ve şehirden geldiğini gösterir.",
        ["Bir ülkeye dokununca şehirleri, saatleri ve ziyaretleri açılır", "İsim ya da IP adresi tutulmaz"],
        ["Ülke ve şehirlere göre ziyaret", "Hangi sayfada ne kadar kaldıkları", "Günün hangi saatinde geldikleri"], "ülke sayısı"],
      ["Shows which countries and cities visitors come from.",
        ["Tap a country for its cities, hours and visits", "No names or IP addresses are kept"],
        ["Visits by country and city", "How long they stayed on each page", "The hours at which they came"], "number of countries"]],
    "trf-tech": ["phone", ["Ziyaretçilerin hangi cihazla girdiğini gösterir.",
        ["Site ve süre seçimi burada da geçerlidir"], ["Telefon, bilgisayar ve tablet payı", "Tarayıcı ya da uygulama", "İşletim sistemi"], "telefondan girenlerin yüzdesi"],
      ["Shows which devices visitors use.",
        ["The site and period choice applies here too"], ["Share of phone, computer and tablet", "Browser or app", "Operating system"], "share of visits from phones"]],
    "trf-health": ["gauge", ["Sitenin kullanıcıda ne kadar hızlı açıldığını ve hata verip vermediğini gösterir.",
        ["Ölçüm gerçek ziyaretlerden gelir, deneme değildir"], ["Açılış hızı: hızlı, orta ya da yavaş", "Sayfa hataları ve reddedilen istekler", "En çok görülen hatalar"], "sayfanın açılış süresi (saniye)"],
      ["Shows how fast the site opens for users and whether it gives errors.",
        ["Measured on real visits, not in a test"], ["Load speed: fast, fair or slow", "Page errors and refused requests", "The most common errors"], "page load time (seconds)"]],
    "dep-cloud": ["rocket", ["GitHub'daki onaylı kodu canlıya çıkarır. Bilgisayar gerekmez, telefondan da başlatılır.",
        ["Bir adımı ya da Hepsini yayınla'yı seçip deploy şifresini yazarsın", "Sıra: veritabanı, sunucu, site, sonra iPhone ve Android", "Bir adım hata verirse sonrakiler başlamaz"],
        ["Hangi adımda yayınlanmamış yeni kod olduğu", "Son yayınlar ve sonuçları", "Kodun bilgisayardaki yedeği"], "yayında olan adım / toplam"],
      ["Puts the approved code on GitHub live. Needs no computer and can be started from the phone.",
        ["Pick a step or Deploy everything and enter the deploy PIN", "Order: database, server, site, then iPhone and Android", "If a step fails, the next ones do not start"],
        ["Which steps have new code that is not live yet", "The latest deploys and their results", "The code backup on the computer"], "steps live / total"]],
    "dep-test": ["flask", ["Yeni kodu canlıya çıkarmadan önce ayrı bir sitede denemeni sağlar.",
        ["Denemek istediğin değişikliği seçip alanı açarsın; ayrı sunucu ve ayrı veritabanı kurulur", "Sayfa sana adres ve giriş kodu verir", "İşin bitince kapatırsın; 12 saatten uzun açık kalan alanı panel kapatır"],
        ["Deneme alanının açık mı kapalı mı olduğu", "Hangi değişikliğin denendiği"], "alanın durumu"],
      ["Lets you try new code on a separate site before it goes live.",
        ["Pick the change to try and open the area; a separate server and database are set up", "The page gives you an address and a sign-in code", "Close it when done; the panel closes an area left open for more than 12 hours"],
        ["Whether the test area is open or closed", "Which change is being tried"], "state of the area"]],
    "dep-pc": ["screens", ["Bilgisayarda yapılan değişiklikleri tek düğmeyle canlıya çıkarır: gönder, test et, yayınla.",
        ["Bilgisayar açıkken Gönder, test et, yayınla düğmesine basıp deploy şifresini yazarsın", "Değişen dosyalar GitHub'a gider ve otomatik test edilir", "Testler geçerse yayın kendiliğinden başlar; geçmezse hiçbir şey yayınlanmaz"],
        ["Gönderilmeyi bekleyen dosya olup olmadığı", "Testlerin ve beş yayın adımının durumu", "Altta, adımları tek tek çalıştıran eski liste"], "güncel adım / toplam"],
      ["Puts changes made on the computer live with one button: send, test, deploy.",
        ["With the computer on, press Send, test, deploy and enter the deploy PIN", "The changed files go to GitHub and are tested automatically", "If the tests pass the deploy starts by itself; if not, nothing is deployed"],
        ["Whether files are waiting to be sent", "The state of the tests and the five deploy steps", "Below, the older list that runs steps one by one"], "steps up to date / total"]],
    "dep-history": ["bars", ["Bilgisayardan yapılan yayınların geçmişini gösterir.",
        ["Kayıtlar bilgisayardaki yönetim programından gelir"], ["Gün gün başarılı ve hatalı adımlar", "Son çalışan adımlar ve saatleri"], "kayıtlı adım sayısı"],
      ["Shows the history of deploys made from the computer.",
        ["Records come from the admin program on the computer"], ["Successful and failed steps by day", "The last steps that ran, with times"], "recorded steps"]],
    "adm-docs": ["approve", ["Otomatik kontrolün emin olamadığı Pro belgelerine burada sen karar verirsin.",
        ["Belgeyi aç düğmesi belgeyi yeni sekmede gösterir", "Onayla ya da Reddet dersin, istersen not yazarsın; Pro'ya bildirim gider", "Otomatik kontrolün karar verdiği belgeler buraya düşmez"],
        ["Belgenin sahibi, numarası, vereni ve geçerlilik tarihi", "Otomatik kontrolde neyin tuttuğu, neyin tutmadığı", "Onaylanan ve reddedilen eski belgeler"], "kararını bekleyen belge"],
      ["You decide here on the pro documents the automatic check was not sure about.",
        ["Open document shows it in a new tab", "Press Approve or Reject and add a note if you like; the pro is notified", "Documents the automatic check decided do not come here"],
        ["Holder, number, issuer and expiry date", "What matched and what did not in the automatic check", "Earlier approved and rejected documents"], "documents waiting for you"]],
    "adm-jobs": ["form", ["Müşterilerin açtığı bütün talepleri listeler ve gerekirse birini iptal etmeni sağlar.",
        ["Üstteki düğmelerle açık, işe dönüşen, biten ya da iptal olanları seçersin", "İptal ederken müşteriye gidecek mesajı düzeltebilirsin", "Yalnız açık talepler iptal edilir ve iptal geri alınamaz"],
        ["Talebin adı, hizmeti, şehri ve tarihi", "Kaç teklif geldiği", "Müşterinin adı; dokununca sayfası açılır"], "açık talep"],
      ["Lists every request customers posted and lets you cancel one if needed.",
        ["The buttons on top pick open, booked, completed or cancelled ones", "You can edit the message the customer gets when you cancel", "Only open requests can be cancelled, and it can't be undone"],
        ["The request's name, service, city and date", "How many quotes came in", "The customer's name; tap it for their page"], "open requests"]],
    "adm-catalog": ["switches", ["Müşteriye talep açarken sorulan soruları kategori kategori gösterir ve ayarlatır.",
        ["Kategoriye, sonra hizmete dokununca soruları açılır", "Her sorunun cevap türü, zorunluluğu ve yayında olması buradan değişir", "Üstteki anahtar, Pro'su olmayan kategorileri sitede gizler"],
        ["Her hizmetin soruları ve seçenekleri", "Sitede kapalı olan kategori ve hizmetler"], "kategori sayısı"],
      ["Shows the questions customers are asked per category and lets you adjust them.",
        ["Tap a category, then a service, to open its questions", "Change each question's answer type and whether it is required or live", "The switch on top hides categories without pros on the site"],
        ["Each service's questions and options", "Categories and services that are off on the site"], "categories"]],
    "adm-subs": ["money", ["Kimin hangi pakette olduğunu kişi kişi gösterir. Yalnız bakmak içindir.",
        ["Ücretli olanlar önce gelir; Hepsi düğmesi ücretsizleri de ekler", "Ad ya da mail ile arayabilirsin", "Ada dokununca kişinin sayfası açılır"],
        ["Paket, başlangıç ve bitiş tarihi", "Nereden ödendiği ve hediye olup olmadığı"], "ücretli abonelik"],
      ["Shows person by person who is on which plan. It is for looking only.",
        ["Paid ones come first; All adds the free ones", "Search by name or email", "Tap a name for the person's page"],
        ["Plan, start and end date", "Where it is paid from and whether it is a gift"], "paid subscriptions"]],
    "adm-log": ["table", ["Yönetim tarafında yapılan her değişikliğin kaydını tutar.",
        ["Değişiklikler, bakışlar ve başarısız denemeler ayrı ayrı seçilir", "Kayıtlar silinemez ve buradan değiştirilemez"],
        ["Ne yapıldığı, kimin yaptığı ve saati", "Değişen bilginin eski ve yeni hali", "Kişi bilgilerine kimin baktığı"], ""],
      ["Keeps a record of every change made on the admin side.",
        ["Changes, looks and failed tries are picked separately", "Records can't be deleted or edited here"],
        ["What was done, by whom and when", "The old and new value of what changed", "Who looked at personal details"], ""]],
    "decisions": ["question", ["Ajanların sana sorduğu ve cevabını beklediği konular burada durur.",
        ["Onaylar, reddeder ya da yalnız yanıt yazarsın", "Cevap verince sıradaki soru kendiliğinden gelir", "Kararın, tarihi ve isminle birlikte kaydedilir"],
        ["Soru ve ajanın önerisi", "İnceleyicinin önerisi", "Altta bugüne kadarki karar kaydı"], "cevap bekleyen soru"],
      ["Questions the agents asked you and that wait for your answer.",
        ["You approve, reject or just reply", "After an answer the next question comes up by itself", "Your decision is saved with its date and your name"],
        ["The question and the agent's proposal", "The reviewer's suggestion", "The log of all past decisions at the bottom"], "questions waiting for an answer"]],
    "review": ["approve", ["Ajanların hazırladığı kod değişiklikleri senin onayını burada bekler.",
        ["Birleştir dersen değişiklik ana koda eklenir; canlıya ancak Deploy ile çıkar", "Reddet dersen nedenini yazabilirsin", "Testi geçmeyen ya da çakışan işler ayrı bir grupta bekler"],
        ["Sorun, çözüm, risk ve test özeti", "Testlerin geçip geçmediği", "Hangi dosyaların değiştiği"], "onaya hazır iş"],
      ["Code changes prepared by agents wait here for your approval.",
        ["Merge adds the change to the main code; only Deploy puts it live", "If you reject it, you can say why", "Work with failing tests or conflicts waits in its own group"],
        ["A summary of problem, solution, risk and tests", "Whether the tests passed", "Which files changed"], "jobs ready for approval"]],
    "team": ["team", ["Bütün ajanları ve her birinin ne yaptığını tek ekranda gösterir.",
        ["Üstte ekibin nasıl çalıştığı, her kartta o ajanın çalışma şekli yazar", "Bir ajana dokununca son raporu ve işleri açılır", "Oradan o ajana doğrudan görev ya da mesaj yazabilirsin", "Ajan çalışırken kartı yeşil yanar"],
        ["Her ajanın getirdiği, onaylanan ve bekleyen işleri", "Ajanı neyin başlattığı, ne yaptığı ve ne zaman durduğu", "Bu ay harcanan GitHub test dakikası"], "şu an çalışan ajan / toplam"],
      ["Shows all agents and what each one does on one screen.",
        ["The top says how the team works; each card says how that agent works", "Tap an agent for its latest report and jobs", "From there you can write that agent a task or message", "An agent's card is green while it works"],
        ["Each agent's delivered, approved and waiting jobs", "What starts the agent, what it does and when it stops", "GitHub test minutes used this month"], "agents working now / total"]],
    "projects": ["flow", ["Verdiğin iş emirlerinin hangi aşamada olduğunu gösterir.",
        ["Her satır bir projedir; dokununca kutulu akış açılır", "Akış soldan sağa ilerler: proje, bölümler, birleştirme, sonuç", "Sonuç kutusunda raporu okur, altına kararını yazarsın"],
        ["Yeşil çalışıyor, sarı bekliyor, mavi tamam", "Yüzde, sorumlu ajan ve geçen süre", "Son biten işler"], "açık proje"],
      ["Shows the stage of the work orders you gave.",
        ["Each row is a project; tap it to open the flow of boxes", "It runs left to right: project, parts, merging, result", "In the result box you read the report and write your decision below it"],
        ["Green is working, yellow is waiting, blue is done", "Percentage, responsible agent and time spent", "Recently finished work"], "open projects"]],
    "periodic": ["clock", ["Belli saatte kendiliğinden çalışan işlerin listesidir: görev dağıtıcı ve haftalık toplantı notu.",
        ["Görev dağıtıcı, bekleyen işi olan ajanı her saat başlatır", "Ajanların belli günü ve saati yoktur, iş gelince çalışırlar", "Satıra dokununca işin açıklaması açılır"],
        ["İşin sorumlusu, periyodu ve sıradaki çalışması", "Altta, ajanların açmadığı kod değişiklikleri"], "periyodik iş sayısı"],
      ["The list of jobs that run by the clock: the task dispatcher and the weekly meeting notes.",
        ["Every hour the task dispatcher starts agents that have work waiting", "Agents have no fixed day or time; they work when work arrives", "Tap a row for the job's description"],
        ["Who is responsible, how often and when next", "Below: code changes not opened by an agent"], "number of periodic jobs"]],
    "new-order": ["form", ["Ajanlara yeni iş verdiğin yerdir.",
        ["İşi düz yazıyla anlatırsın; ilk satır başlık olur", "NEXUS hazır seçilidir ve işi gereken ajanlara dağıtır; istersen başka ajan eklersin", "En çok 4 ekran görüntüsü ekleyebilirsin"],
        ["Yazı kutusu ve ajan listesi", "Gönderince iş Projeler sayfasında görünür"], "+ yeni iş açılır"],
      ["Where you give the agents new work.",
        ["You describe the job in plain words; the first line becomes the title", "NEXUS is already chosen and assigns the work to the agents it needs; you can add others", "You can add up to 4 screenshots"],
        ["The text box and the list of agents", "Once sent, the job appears under Projects"], "+ opens a new job"]],
    "workforce": ["switches", ["Ajanları durdurduğun ve yeniden başlattığın yerdir.",
        ["Tek bir ajanı ya da Acil durdur ile hepsini durdurursun", "Durdurulan ajan yeni iş almaz; o an çalışan yarıda kesilmez", "Yeniden başlatmak için Tüm ajanları yeniden başlat'a basarsın"],
        ["Her ajanın durumu: Hazır ya da Durduruldu", "Her ajanı neyin başlattığı", "Kimin ne zaman durdurduğu"], "durdurulmamış ajan sayısı"],
      ["Where you stop agents and start them again.",
        ["You stop one agent, or all of them with the emergency stop", "A stopped agent takes no new work; work in progress is not cut off", "To start again, press Restart all agents"],
        ["Each agent's state: ready or stopped", "What starts each agent", "Who stopped what and when"], "agents that are not stopped"]],
    "recipients": ["mail", ["Haftalık toplantı notunun gönderileceği kişilerin listesidir.",
        ["Kişinin adını ve e-postasını yazıp Kaydet dersin", "Toplantı notu her pazartesi PDF olarak bu adreslere gider"],
        ["Listedeki isimler ve adresler"], "listedeki kişi sayısı"],
      ["The people who receive the weekly meeting notes.",
        ["Enter a name and email, then press Save", "The notes go to these addresses as a PDF every Monday"],
        ["The names and addresses on the list"], "people on the list"]],
    "guide": ["slides", ["Şu an okuduğun sunumdur. Panelden bir süre uzak kalınca ne yaptığımızı hatırlatır.",
        ["Sayfa adları, sıraları, sayılar ve ajan listesi doğrudan panelden okunur", "Panelin kodu değişince açıklamalar da kontrol edilir; edilmezse otomatik test hata verir", "PDF'e dönüştür düğmesi bütün slaytları tek dosya yapar"],
        ["Her panel sayfası için bir slayt", "PDF, indirdiğin andaki durumu gösterir"], "slayt sayısı"],
      ["The presentation you are reading. It reminds you what we built after some time away.",
        ["Page names, their order, numbers and the agent list are read from the panel itself", "When the panel's code changes, the explanations are checked too; otherwise an automatic test fails", "Convert to PDF turns all slides into one file"],
        ["One slide for each panel page", "The PDF shows the state at the moment you download it"], "number of slides"]],
  };

  // ---------- drawings: shapes on a 320 x 220 field; [kind, ...numbers, fill, line] ----------
  const NAVY = "#0B3B6E", CYAN = "#00AACF", TEAL = "#00C4AF", LINE = "#C8E4F5", PALE = "#E0F5FF", WHITE = "#FFFFFF", GREEN = "#12B886", YELLOW = "#F2B600", RED = "#E03131", GREY = "#AEBFCB";
  const box = (x, y, w, h, fill, line = "", r = 8) => ["box", x, y, w, h, r, fill, line], dot = (x, y, r, fill, line = "") => ["dot", x, y, r, fill, line];
  const path = (pts, line, w = 4) => ["path", pts, "", line, w], shape = (pts, fill) => ["path", pts, fill, "", 0];
  const row = (n, f) => Array.from({length: n}, (_, i) => f(i)).flat();
  const arc = (cx, cy, r, a, b) => row(25, i => { const t = (a + (b - a) * i / 24) * Math.PI / 180; return [[cx + r * Math.cos(t), cy + r * Math.sin(t)]]; });
  const slice = (cx, cy, r, a, b, fill) => shape([[cx, cy], ...arc(cx, cy, r, a, b)], fill);
  const tick = (x, y, k, line = WHITE, w = 5) => path([[x - k, y], [x - k * 0.25, y + k * 0.75], [x + k, y - k * 0.75]], line, w);
  const arrow = (x, y) => [path([[x, y], [x + 16, y]], CYAN, 4), shape([[x + 14, y - 7], [x + 25, y], [x + 14, y + 7]], CYAN)];
  const person = (x, y, k, fill) => [dot(x, y, 13 * k, fill), shape([[x - 24 * k, y + 50 * k], ...arc(x, y + 44 * k, 24 * k, 180, 360), [x + 24 * k, y + 50 * k]], fill)];
  const page = () => [box(30, 20, 260, 180, WHITE, LINE, 12), box(30, 20, 260, 26, NAVY, "", 12), dot(46, 33, 4, TEAL), dot(60, 33, 4, CYAN)];
  const DRAW = {
    screens: () => [box(30, 30, 200, 130, WHITE, NAVY, 10), box(44, 44, 172, 20, NAVY, "", 5), ...row(3, i => [box(44 + i * 59, 74, 54, 34, i ? PALE : GREEN, "", 5)]), box(44, 116, 172, 30, PALE, "", 5), box(105, 160, 50, 14, NAVY, "", 2), box(222, 74, 70, 126, WHITE, NAVY, 12), ...row(3, i => [box(232, 92 + i * 30, 50, 22, i ? PALE : GREEN, "", 5)])],
    flow: () => [...row(3, i => [box(112, 24 + i * 60, 86, 46, WHITE, [GREEN, YELLOW, CYAN][i]), box(124, 36 + i * 60, 50, 6, NAVY, "", 2), box(124, 50 + i * 60, 60, 5, LINE, "", 2)]), box(14, 78, 66, 58, NAVY), box(230, 78, 76, 58, GREEN), tick(268, 107, 13), ...arrow(84, 107), ...arrow(201, 107)],
    steps: () => row(4, i => [dot(50 + i * 73, 110, 27, [NAVY, CYAN, YELLOW, GREEN][i]), ...(i < 3 ? [path([[80 + i * 73, 110], [93 + i * 73, 110]], GREY, 4)] : []), ...[[box(39, 98, 22, 5, WHITE, "", 1), box(39, 108, 22, 5, WHITE, "", 1), box(39, 118, 14, 5, WHITE, "", 1)], [dot(123, 110, 12, "", WHITE), dot(123, 110, 4, WHITE)], [tick(196, 110, 11)], [shape([[269, 92], [282, 116], [269, 110], [256, 116]], WHITE)]][i]]),
    people: () => [...person(78, 76, 1, CYAN), ...person(242, 76, 1, TEAL), ...person(160, 64, 1.5, NAVY)],
    lights: () => row(12, i => { const x = 34 + (i % 4) * 66, y = 26 + Math.floor(i / 4) * 60; return [box(x, y, 56, 48, WHITE, LINE), box(x + 10, y + 11, 16, 16, PALE, "", 4), dot(x + 42, y + 19, 7, i === 6 ? YELLOW : GREEN), box(x + 10, y + 35, 32, 5, LINE, "", 2)]; }),
    server: () => row(3, i => [box(70, 28 + i * 58, 180, 48, i === 1 ? CYAN : NAVY, "", 8), dot(92, 52 + i * 58, 7, GREEN), dot(114, 52 + i * 58, 7, WHITE), box(150, 48 + i * 58, 80, 8, WHITE, "", 3)]),
    phone: () => [box(56, 18, 100, 184, NAVY, "", 16), box(64, 34, 84, 146, WHITE, "", 4), ...row(3, i => [box(72, 44 + i * 44, 68, 34, [CYAN, PALE, PALE][i], "", 6)]), box(180, 62, 104, 72, WHITE, NAVY, 8), box(192, 74, 80, 12, CYAN, "", 3), box(192, 94, 80, 28, PALE, "", 3), box(214, 134, 36, 10, NAVY, "", 1)],
    mail: () => [box(50, 40, 220, 144, WHITE, NAVY, 12), path([[56, 50], [160, 126], [264, 50]], NAVY, 4), dot(264, 44, 20, GREEN), tick(264, 44, 9)],
    calendar: () => [...page(), ...row(18, i => [box(46 + (i % 6) * 39, 60 + Math.floor(i / 6) * 44, 32, 34, {4: RED, 8: YELLOW, 15: GREEN}[i] || PALE, "", 5)])],
    gauge: () => [path(arc(160, 150, 92, 180, 360), PALE, 24), path(arc(160, 150, 92, 180, 270), GREEN, 24), path(arc(160, 150, 92, 270, 312), YELLOW, 24), path([[160, 150], [204, 100]], NAVY, 7), dot(160, 150, 13, NAVY)],
    table: () => [...page(), ...row(5, i => [box(46, 60 + i * 27, 62, 9, NAVY, "", 3), box(122, 58 + i * 27, 150, 13, PALE, "", 4), box(122, 58 + i * 27, [142, 104, 82, 46, 24][i], 13, i % 2 ? TEAL : CYAN, "", 4)])],
    line: () => [...page(), ...row(3, i => [box(46, 80 + i * 38, 228, 2, LINE, "", 0)]), shape([[50, 172], [90, 146], [130, 154], [170, 112], [210, 124], [262, 72], [262, 188], [50, 188]], PALE), path([[50, 172], [90, 146], [130, 154], [170, 112], [210, 124], [262, 72]], CYAN, 5), dot(262, 72, 8, NAVY)],
    bars: () => [...page(), ...row(6, i => [box(50 + i * 38, 188 - [40, 62, 54, 88, 76, 118][i], 13, [40, 62, 54, 88, 76, 118][i], CYAN, "", 3), box(65 + i * 38, 188 - [24, 38, 46, 50, 64, 82][i], 13, [24, 38, 46, 50, 64, 82][i], TEAL, "", 3)])],
    donut: () => [slice(110, 110, 78, -90, 110, CYAN), slice(110, 110, 78, 110, 210, TEAL), slice(110, 110, 78, 210, 270, NAVY), dot(110, 110, 42, WHITE), ...row(3, i => [box(214, 70 + i * 34, 14, 14, [CYAN, TEAL, NAVY][i], "", 3), box(236, 73 + i * 34, [60, 46, 34][i], 8, GREY, "", 3)])],
    money: () => [...row(4, i => [box(44 + i * 40, 190 - (i + 1) * 30, 30, (i + 1) * 30, [LINE, TEAL, CYAN, NAVY][i], "", 4)]), dot(248, 90, 46, YELLOW), dot(248, 90, 34, "", WHITE), path([[260, 76], [250, 70], [238, 76], [240, 87], [256, 93], [258, 104], [246, 110], [236, 104]], WHITE, 5), path([[248, 64], [248, 116]], WHITE, 4)],
    funnel: () => row(5, i => [shape([[40 + i * 24, 28 + i * 34], [280 - i * 24, 28 + i * 34], [260 - i * 24, 56 + i * 34], [60 + i * 24, 56 + i * 34]], [NAVY, "#0E7EC5", CYAN, TEAL, GREEN][i])]),
    globe: () => [dot(160, 110, 84, PALE, CYAN), path([[76, 110], [244, 110]], CYAN, 3), path([[160, 26], [160, 194]], CYAN, 3), path([[122, 36], [108, 110], [122, 184]], CYAN, 3), path([[198, 36], [212, 110], [198, 184]], CYAN, 3), ...[[118, 78, NAVY], [206, 96, GREEN], [150, 146, NAVY]].flatMap(([x, y, c]) => [shape([[x - 11, y - 2], [x + 11, y - 2], [x, y + 18]], c), dot(x, y - 5, 12, c), dot(x, y - 5, 4, WHITE)])],
    rocket: () => [shape([[160, 16], [188, 62], [188, 138], [132, 138], [132, 62]], NAVY), dot(160, 78, 15, PALE), dot(160, 78, 8, CYAN), shape([[132, 100], [102, 148], [132, 138]], CYAN), shape([[188, 100], [218, 148], [188, 138]], CYAN), shape([[144, 144], [176, 144], [160, 194]], YELLOW), ...[[56, 60], [262, 46], [276, 132], [44, 140]].map(([x, y]) => dot(x, y, 5, TEAL))],
    flask: () => [shape([[138, 40], [182, 40], [182, 92], [232, 186], [88, 186], [138, 92]], PALE), shape([[113, 139], [207, 139], [232, 186], [88, 186]], TEAL), path([[138, 40], [138, 92], [88, 186], [232, 186], [182, 92], [182, 40]], NAVY, 6), box(126, 28, 68, 14, NAVY, "", 5), dot(146, 162, 7, WHITE), dot(176, 170, 5, WHITE), dot(162, 116, 6, TEAL)],
    question: () => [box(36, 26, 190, 104, NAVY, "", 16), shape([[70, 126], [104, 126], [70, 154]], NAVY), path([[112, 66], [118, 52], [132, 47], [146, 54], [147, 68], [132, 80], [132, 90]], WHITE, 7), dot(132, 107, 5, WHITE), box(150, 142, 134, 52, GREEN, "", 12), tick(217, 168, 14)],
    approve: () => [box(48, 22, 170, 176, WHITE, LINE, 12), box(64, 40, 90, 10, NAVY, "", 3), ...row(4, i => [box(64, 64 + i * 20, [136, 118, 130, 84][i], 7, LINE, "", 3)]), box(64, 158, 62, 24, GREEN, "", 6), box(136, 158, 62, 24, WHITE, GREY, 6), dot(236, 78, 38, GREEN), tick(236, 78, 17, WHITE, 7)],
    team: () => row(8, i => { const x = 64 + (i % 4) * 64, y = 48 + Math.floor(i / 4) * 92; return [box(x - 27, y - 28, 54, 82, i === 1 ? "#EBFBEE" : WHITE, i === 1 ? GREEN : LINE), ...person(x, y - 4, 0.7, i === 1 ? GREEN : i % 3 ? CYAN : NAVY)]; }),
    clock: () => [dot(160, 110, 86, WHITE, NAVY), ...row(12, i => { const t = i * Math.PI / 6; return [dot(160 + 70 * Math.cos(t), 110 + 70 * Math.sin(t), i % 3 ? 3 : 6, i % 3 ? GREY : NAVY)]; }), path([[160, 110], [160, 62]], NAVY, 7), path([[160, 110], [196, 128]], CYAN, 7), dot(160, 110, 9, NAVY)],
    form: () => [...page(), box(46, 60, 228, 64, "#F4FBFF", LINE, 6), box(58, 72, 120, 7, NAVY, "", 3), box(58, 88, 180, 6, GREY, "", 3), box(58, 102, 150, 6, GREY, "", 3), ...row(4, i => [box(46 + i * 38, 138, 30, 18, i < 2 ? GREEN : PALE, "", 9)]), box(204, 164, 70, 24, CYAN, "", 6), path([[214, 176], [250, 176]], WHITE, 4), shape([[248, 169], [262, 176], [248, 183]], WHITE)],
    switches: () => row(4, i => [box(50, 24 + i * 46, 220, 38, WHITE, LINE), box(66, 39 + i * 46, 90, 8, NAVY, "", 3), box(206, 32 + i * 46, 48, 22, i === 2 ? RED : GREEN, "", 11), dot(i === 2 ? 218 : 242, 43 + i * 46, 8, WHITE)]),
    slides: () => [box(76, 24, 214, 130, PALE, LINE, 8), box(54, 42, 214, 130, WHITE, LINE, 8), box(30, 62, 214, 130, WHITE, NAVY, 8), box(46, 78, 100, 12, NAVY, "", 3), box(46, 102, 84, 7, GREY, "", 3), box(46, 118, 70, 7, GREY, "", 3), box(46, 134, 78, 7, GREY, "", 3), box(160, 100, 68, 74, CYAN, "", 6), box(230, 164, 60, 34, RED, "", 6), box(242, 178, 36, 6, WHITE, "", 2)],
  };

  // ---------- slides ----------
  let ctx = null, root = null, at = 0, state = "", fileUrl = "", libs = null, shownKey = "";
  const L = () => ctx && ctx.lang() === "en" ? "en" : "tr", T = (k) => S[L()][k];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const lang = (entry) => entry[L() === "en" ? 2 : 1];
  const day = (v) => new Date(v).toLocaleDateString(L() === "en" ? "en-CA" : "tr-TR", {day: "numeric", month: "long", year: "numeric", timeZone: "America/Vancouver"});
  // A number that is not read yet, or a sign such as ▶ and +, is not a number worth printing.
  const real = (v) => /[\p{L}\d]/u.test(String(v ?? "")) ? String(v) : "";
  const count = (pages) => Object.keys(INTRO).length + 3 + pages;  // plus the cover, the map and the agents

  function slides() {
    const worlds = ctx.worlds(), stopped = ctx.stopped();
    const intro = Object.entries(INTRO).map(([id, e]) => { const [title, what, how, shows] = lang(e); return {id, chapter: T("general"), title, draw: e[0], what, how, shows}; });
    const map = {id: "map", chapter: T("general"), title: T("map"), columns: worlds.map(w => ({head: w.label, items: w.pages.map(p => ({text: p.label}))}))};
    const staff = ctx.roster(), half = Math.ceil(staff.length / 2);
    const team = {id: "agents", chapter: T("general"), title: T("team"), note: stopped ? T("estop") : T("hours"), wide: true, columns: [staff.slice(0, half), staff.slice(half)].map(l => ({head: "", items: l.map(r => ({bold: r[0], text: r[1], side: r[2]}))}))};
    const pages = worlds.flatMap(w => w.pages.map(p => {
      const e = Object.hasOwn(TEXT, p.id) ? TEXT[p.id] : null, base = {id: p.id, chapter: w.label, title: p.label, href: p.id};
      if (!e) return {...base, draw: "slides", what: T("missing"), how: [], shows: []};
      const [what, how, shows, num] = lang(e), names = ctx.names(p.id);
      return {...base, draw: e[0], what, how, shows: names.length ? [...shows, `${T("services")}: ${names.join(", ")}`] : shows, num, count: real(p.count), note: stopped && ["team", "workforce", "periodic"].includes(p.id) ? T("estop") : ""};
    }));
    return [{id: "cover", cover: true, title: T("cover")}, ...intro.slice(0, 1), map, ...intro.slice(1), team, ...pages];
  }

  // ---------- on the page ----------
  const pts = (l) => l.map(p => p.map(n => +n.toFixed(1)).join(",")).join(" ");
  const svg = (name) => `<svg viewBox="0 0 320 220" aria-hidden="true">${DRAW[name]().map(s => {
    if (s[0] === "box") return `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}" rx="${Math.min(s[5], s[3] / 2, s[4] / 2)}" fill="${s[6] || "none"}"${s[7] ? ` stroke="${s[7]}" stroke-width="2"` : ""}/>`;
    if (s[0] === "dot") return `<circle cx="${s[1].toFixed(1)}" cy="${s[2].toFixed(1)}" r="${s[3]}" fill="${s[4] || "none"}"${s[5] ? ` stroke="${s[5]}" stroke-width="4"` : ""}/>`;
    return s[2] ? `<polygon points="${pts(s[1])}" fill="${s[2]}"/>` : `<polyline points="${pts(s[1])}" fill="none" stroke="${s[3]}" stroke-width="${s[4]}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("")}</svg>`;
  const numText = (s) => `${T(/^[▶+]/.test(s.num) ? "sign" : "num")}: ${s.num}`;
  const list = (k, l) => l.length ? `<div><h4>${esc(T(k))}</h4><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  const checked = () => window.HQ_GUIDE_CHECK ? `${T("checked")} ${day(window.HQ_GUIDE_CHECK.date + "T20:00:00Z")}` : "";
  function slideHtml(s, i, all) {
    const top = `<div class="gd-top"><span>${esc(s.chapter || "")}</span><span>${i + 1} / ${all}</span></div>`;
    if (s.cover) return `<article class="gd-slide gd-cover"><div><img src="logo.png" alt="HiJemba"><h3>${esc(s.title)}</h3><p>${esc(T("cover_sub"))}</p><small>${esc(day(Date.now()))}</small></div>${svg("screens")}</article>`;
    if (s.columns) return `<article class="gd-slide">${top}<h3>${esc(s.title)}</h3>${s.note ? `<p class="gd-note${ctx.stopped() ? "" : " calm"}">${esc(s.note)}</p>` : ""}<div class="gd-cols${s.wide ? " wide" : ""}">${s.columns.map(c => `<div>${c.head ? `<h4>${esc(c.head)}</h4>` : ""}<ul>${c.items.map(x => `<li>${x.bold ? `<b>${esc(x.bold)}</b> ` : ""}${esc(x.text)}${x.side ? `<small>${esc(x.side)}</small>` : ""}</li>`).join("")}</ul></div>`).join("")}</div></article>`;
    return `<article class="gd-slide">${top}<h3>${esc(s.title)}</h3><p class="gd-what">${esc(s.what)}</p><div class="gd-body"><div class="gd-text">${list("how", s.how)}${list("shows", s.shows)}</div>` +
      `<div class="gd-side">${svg(s.draw)}${s.num ? `<p class="gd-num">${s.count ? `<strong>${esc(s.count)}</strong>` : ""}<span>${esc(numText(s))}</span></p>` : ""}${s.note ? `<p class="gd-note">${esc(s.note)}</p>` : ""}${s.href && s.href !== "guide" ? `<a class="gd-go" href="#${esc(s.href)}">${esc(T("go"))} ›</a>` : ""}</div></div></article>`;
  }
  function paint() {
    if (!root || !ctx) return;
    const all = slides(), focus = root.contains(document.activeElement) && document.activeElement.tagName === "BUTTON" ? document.activeElement.dataset.guide : "";
    at = Math.min(Math.max(at, 0), all.length - 1);
    // The arrows at the ends use aria-disabled: a disabled button would hold back the panel's own refresh (quiet() in app.js).
    let group = null;
    const options = all.map((s, i) => { const head = s.chapter || T("general"), open = head !== group ? `${group === null ? "" : "</optgroup>"}<optgroup label="${esc(head)}">` : ""; group = head; return `${open}<option value="${i}"${i === at ? " selected" : ""}>${i + 1}. ${esc(s.title)}</option>`; }).join("") + "</optgroup>";
    root.innerHTML = `<section class="panel gd"><div class="gd-head"><div><h2>${esc(T("title"))}</h2><p class="sub">${esc(T("sub"))}</p></div><div class="gd-pdf"><button type="button" class="primary" data-guide="pdf"${state === "busy" ? " disabled" : ""}>${esc(T(state === "busy" ? "busy" : "pdf"))}</button><span role="status">${state === "failed" ? esc(T("failed")) : state === "done" ? `${esc(T("done"))} <a href="${esc(fileUrl)}" target="_blank" rel="noopener">${esc(T("open"))}</a>` : ""}</span></div></div>` +
      slideHtml(all[at], at, all.length) +
      `<div class="gd-nav"><button type="button" data-guide="prev"${at ? "" : ' aria-disabled="true"'}>‹ ${esc(T("prev"))}</button><select data-guide="pick" aria-label="${esc(T("pick"))}">${options}</select><button type="button" data-guide="next"${at < all.length - 1 ? "" : ' aria-disabled="true"'}>${esc(T("next"))} ›</button></div><p class="gd-checked">${esc(checked())}</p></section>`;
    if (focus) { const el = root.querySelector(`[data-guide="${focus}"]`); if (el) el.focus({preventScroll: true}); }
    shownKey = location.hash;
  }
  // The address names the open slide, so a reload or a shared link opens the same one.
  function show(i) { const all = slides(); at = Math.min(Math.max(i, 0), all.length - 1); history.replaceState(null, "", "#guide/" + all[at].id); paint();
    // On a phone the arrows are below a long slide: start the next one at its top, not at its end.
    const el = root.querySelector(".gd-slide"), nav = document.querySelector("#tabs"); if (nav && el.getBoundingClientRect().top < nav.getBoundingClientRect().bottom) window.scrollBy(0, el.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - 8); }
  function fromHash() { const m = /^#guide\/([\w-]+)$/.exec(location.hash); if (!m || !ctx) return; const i = slides().findIndex(s => s.id === m[1]); if (i >= 0) at = i; }

  // ---------- PDF: 960 x 540 points, same slides, same drawings ----------
  const load = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.appendChild(s); });
  // The fonts are a script and the logo goes through a canvas, so the page's CSP needs no new address for fetch().
  async function tools() {
    if (!window.jspdf) await load("vendor/jspdf.umd.min.js");
    if (!window.HQ_GUIDE_FONTS) await load("vendor/guide-fonts.js");
    const img = new Image(); img.src = "logo.png"; await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext("2d").drawImage(img, 0, 0);
    return {...window.HQ_GUIDE_FONTS, logo: c.toDataURL("image/png"), ratio: c.width / c.height};
  }
  function drawPdf(doc, name, x0, y0, k) {
    for (const s of DRAW[name]()) {
      if (s[0] === "path") {
        const p = s[1].map(([x, y]) => [x0 + x * k, y0 + y * k]), steps = p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]);
        if (s[2]) doc.setFillColor(s[2]); else { doc.setDrawColor(s[3]); doc.setLineWidth(s[4] * k); }
        doc.lines(steps, p[0][0], p[0][1], [1, 1], s[2] ? "F" : "S", !!s[2]);
        continue;
      }
      const [fill, line] = s.slice(-2), how = fill && line ? "FD" : fill ? "F" : "S";
      if (fill) doc.setFillColor(fill); if (line) { doc.setDrawColor(line); doc.setLineWidth((s[0] === "dot" ? 4 : 2) * k); }
      if (s[0] === "dot") doc.circle(x0 + s[1] * k, y0 + s[2] * k, s[3] * k, how);
      else { const r = Math.min(s[5], s[3] / 2, s[4] / 2) * k; doc.roundedRect(x0 + s[1] * k, y0 + s[2] * k, s[3] * k, s[4] * k, r, r, how); }
    }
  }
  function makePdf(t) {
    const W = 960, H = 540, M = 48, all = slides(), doc = new window.jspdf.jsPDF({orientation: "landscape", unit: "pt", format: [W, H], compress: true, putOnlyUsedFonts: true});
    for (const [file, weight] of [["normal", "normal"], ["bold", "bold"]]) { doc.addFileToVFS(`pjs-${file}.ttf`, t[file]); doc.addFont(`pjs-${file}.ttf`, "PJS", weight); }
    doc.setProperties({title: T("cover") + " · " + T("title"), author: "HiJemba"}); doc.setLineCap("round"); doc.setLineJoin("round");
    const logo = (x, y, h) => doc.addImage(t.logo, "PNG", x, y, h * t.ratio, h, "logo", "FAST");
    const text = (v, x, y, size, o = {}) => { doc.setFont("PJS", o.bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(o.color || "#0B1E35"); const l = o.width ? doc.splitTextToSize(String(v), o.width) : [String(v)]; if (!o.dry) doc.text(l, x, y + size * 0.8, {lineHeightFactor: 1.35, align: o.align || "left"}); return y + l.length * size * 1.35; };
    const bullets = (head, l, x, y, w, size, dry) => { if (!l.length) return y; y = text(head, x, y, size, {bold: true, color: "#0E7EC5", dry}) + 3; for (const v of l) { if (!dry) { doc.setFillColor(TEAL); doc.circle(x + 4, y + size * 0.52, 2.6, "F"); } y = text(v, x + 15, y, size, {width: w - 15, dry}) + size * 0.32; } return y + size * 0.7; };
    // The biggest size at which the block still fits its height.
    const fit = (from, to, room, f) => { for (let z = from; z > to; z -= 0.5) if (f(z, true) <= room) return z; return to; };
    all.forEach((s, i) => {
      if (i) doc.addPage([W, H], "landscape");
      doc.setFillColor("#FFFFFF"); doc.rect(0, 0, W, H, "F");
      if (s.cover) {
        doc.setFillColor(NAVY); doc.rect(0, 0, 18, H, "F"); doc.setFillColor(TEAL); doc.rect(18, 0, 6, H, "F");
        logo(84, 110, 46); let y = text(s.title, 84, 196, 42, {bold: true, color: NAVY, width: 440}); y = text(T("cover_sub"), 84, y + 10, 19, {color: "#5B7089", width: 420}); text(day(Date.now()), 84, y + 26, 15, {bold: true, color: "#087F5B"});
        drawPdf(doc, "screens", 540, 146, 1.15); return;
      }
      doc.setFillColor(NAVY); doc.rect(0, 0, W, 8, "F"); doc.setFillColor(TEAL); doc.rect(0, 8, W, 3, "F");
      text(s.chapter, M, 28, 13, {bold: true, color: "#087F5B"});
      let y = text(s.title, M, 50, 30, {bold: true, color: NAVY, width: W - 2 * M}) + 4;
      if (s.columns) {
        if (s.note) y = text(s.note, M, y, 13, {color: "#5B7089"});
        const top = y + 14, gap = 18, w = (W - 2 * M - gap * (s.columns.length - 1)) / s.columns.length;
        const column = (c, x, z, dry) => { let at = top; if (c.head) at = text(c.head, x + 12, at + 10, z + 1, {bold: true, color: NAVY, width: w - 24, dry}) + 6;
          for (const it of c.items) { if (it.bold) { text(it.bold, x + 12, at, z, {bold: true, color: "#0E7EC5", dry}); const a = text(it.text, x + 92, at, z, {width: w - 230, dry}), b = text(it.side, x + w - 132, at, z - 1, {width: 124, color: "#5B7089", dry}); at = Math.max(a, b) + z * 0.55; } else at = text(it.text, x + 12, at, z, {width: w - 24, dry}) + z * 0.5; } return at; };
        const z = fit(15, 8, H - 50, (v) => Math.max(...s.columns.map(c => column(c, 0, v, true))));
        s.columns.forEach((c, k) => { const x = M + k * (w + gap); if (c.head) { doc.setFillColor("#F4FBFF"); doc.setDrawColor(LINE); doc.setLineWidth(1); doc.roundedRect(x, top, w, H - 46 - top, 10, 10, "FD"); } column(c, x, z); });
      } else {
        const w = 520; y = text(s.what, M, y, 17, {width: W - 2 * M, color: "#0B1E35"}) + 14;
        const body = (z, dry) => bullets(T("shows"), s.shows, M, bullets(T("how"), s.how, M, y, w, z, dry), w, z, dry);
        body(fit(19, 9, H - 44, body));
        const x = 604, pw = W - M - x; let py = y;
        doc.setFillColor("#EEF7F9"); doc.roundedRect(x, py, pw, 222, 12, 12, "F"); drawPdf(doc, s.draw, x + (pw - 304) / 2, py + 7, 0.95); py += 238;
        if (s.num) { if (s.count) py = text(s.count, x, py, 28, {bold: true, color: "#087F5B"}) - 4; py = text(numText(s), x, py, 12, {color: "#5B7089", width: pw}); }
        if (s.note) text(s.note, x, py + 5, 12, {bold: true, color: "#C92A2A", width: pw});
      }
      logo(M, H - 32, 14); text(`${day(Date.now())}   ·   ${i + 1} / ${all.length}`, W - M, H - 30, 10.5, {color: "#5B7089", align: "right"});
    });
    return doc.output("blob");
  }
  async function pdf() {
    if (state === "busy") return;
    const mine = ctx; state = "busy"; paint();
    try {
      libs = libs || await tools();
      if (ctx === null || mine === null) return;  // signed out meanwhile
      const blob = makePdf(libs); if (fileUrl) URL.revokeObjectURL(fileUrl);
      fileUrl = URL.createObjectURL(new File([blob], T("file") + ".pdf", {type: "application/pdf"}));
      const a = document.createElement("a"); a.href = fileUrl; a.download = `${T("file")}-${new Date().toLocaleDateString("en-CA", {timeZone: "America/Vancouver"})}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      state = "done";
    } catch (e) { console.error(e); state = "failed"; }
    paint();
  }

  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button[data-guide]"); if (!b || !root || !root.contains(b)) return; const k = b.dataset.guide; if (k === "pdf") pdf(); else show(at + (k === "next" ? 1 : -1)); });
  document.addEventListener("change", e => { if (e.target.matches && e.target.matches("select[data-guide]")) show(Number(e.target.value)); });
  document.addEventListener("keydown", e => { if (!root || !root.offsetParent || !["ArrowLeft", "ArrowRight"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; e.preventDefault(); show(at + (e.key === "ArrowRight" ? 1 : -1)); });
  // Swipe sideways on a phone; a mostly vertical move stays a scroll.
  let from = null;
  document.addEventListener("touchstart", e => { from = root && e.target.closest(".gd-slide") && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
  document.addEventListener("touchend", e => { if (!from) return; const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1]; from = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) show(at + (dx < 0 ? 1 : -1)); }, {passive: true});

  window.HQ_GUIDE = {
    title: () => T("title"), use: (c) => { ctx = c; }, count,
    shell: () => `<div data-guide-root></div>`,
    mount() { root = document.querySelector("[data-guide-root]"); fromHash(); paint(); },
    shown(isOpen) { if (isOpen && shownKey !== location.hash) { fromHash(); paint(); } },
    // A number in the menu arrived after the slide was drawn. An open list of slides is left alone.
    fresh() { if (!(document.activeElement && document.activeElement.matches("select[data-guide]"))) paint(); },
    reset() { root = null; at = 0; state = ""; shownKey = ""; if (fileUrl) URL.revokeObjectURL(fileUrl); fileUrl = ""; },
    _test: {S, INTRO, TEXT, DRAW, slides, slideHtml, svg},
  };
})();
