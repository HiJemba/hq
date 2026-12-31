/* HiJemba HQ web panel: "Servisler" page (Cem, 2026-12-24).
 *
 * One page per heading (buttons in the tab bar) for every outside service: lights, a test button, fees, usage against limits,
 * what was really paid, and a calendar of everything that expires. The data is a small summary that the
 * admin agent on Cem's computer pushes to the private repo (branch hq-services, services.json); the test
 * button leaves a request on hq-data that the agent picks up within seconds. With the computer off, the same tests run in GitHub
 * Actions (hq-services.yml, branch hq-cloud-services); each service shows the newer of the two results. No secrets reach this page.
 * Styles that depend on data are set through el.style or SVG, because the page's CSP forbids style="".
 */
(() => {
  "use strict";
  const REPO = "HiJemba/hijemba-hq", BRANCH = "hq-services", FILE = "services.json", REQUEST = "services-request.json";
  const LOCAL_KEY = "hq-svc-local", DAY = 86400000, ONLINE_MS = 22 * 60000, PICKUP_MS = 75000, RUN_MAX_MS = 6 * 60000;
  const CLOUD_BRANCH = "hq-cloud-services", CLOUD_FLOW = "hq-services.yml", CLOUD_PICKUP_MS = 5 * 60000, CLOUD_RUN_MAX_MS = 15 * 60000, AUTO_KEY = "hq-svc-auto";
  const GROUPS = [["g_app", ["site", "azure-oauth", "google-oauth", "apple-signin", "google-cloud", "resend", "vonage", "stripe", "cloudflare"]],
                  ["g_infra", ["aws", "supabase", "github", "codemagic"]], ["g_store", ["google-play", "apple-dev"]],
                  ["g_mail", ["domains", "admin-mail", "mailboxes", "gmail"]]];
  // Colour follows the service, never its rank. Fixed order, checked for colour-blind separation; the rest is grey.
  const HUE = {supabase: 1, mailboxes: 2, domains: 3, "apple-dev": 4, "admin-mail": 5, github: 6, aws: 7, vonage: 8};
  const PIE_ORDER = Object.keys(HUE);
  const LOGO = {
    "aws": ["#232F3E", "M6.763 10.036c0 .296.032.535.088.71.064.176.144.368.256.576.04.063.056.127.056.183 0 .08-.048.16-.152.24l-.503.335a.383.383 0 0 1-.208.072c-.08 0-.16-.04-.239-.112a2.47 2.47 0 0 1-.287-.375 6.18 6.18 0 0 1-.248-.471c-.622.734-1.405 1.101-2.347 1.101-.67 0-1.205-.191-1.596-.574-.391-.384-.59-.894-.59-1.533 0-.678.239-1.23.726-1.644.487-.415 1.133-.623 1.955-.623.272 0 .551.024.846.064.296.04.6.104.918.176v-.583c0-.607-.127-1.03-.375-1.277-.255-.248-.686-.367-1.3-.367-.28 0-.568.031-.863.103-.295.072-.583.16-.862.272a2.287 2.287 0 0 1-.28.104.488.488 0 0 1-.127.023c-.112 0-.168-.08-.168-.247v-.391c0-.128.016-.224.056-.28a.597.597 0 0 1 .224-.167c.279-.144.614-.264 1.005-.36a4.84 4.84 0 0 1 1.246-.151c.95 0 1.644.216 2.091.647.439.43.662 1.085.662 1.963v2.586zm-3.24 1.214c.263 0 .534-.048.822-.144.287-.096.543-.271.758-.51.128-.152.224-.32.272-.512.047-.191.08-.423.08-.694v-.335a6.66 6.66 0 0 0-.735-.136 6.02 6.02 0 0 0-.75-.048c-.535 0-.926.104-1.19.32-.263.215-.39.518-.39.917 0 .375.095.655.295.846.191.2.47.296.838.296zm6.41.862c-.144 0-.24-.024-.304-.08-.064-.048-.12-.16-.168-.311L7.586 5.55a1.398 1.398 0 0 1-.072-.32c0-.128.064-.2.191-.2h.783c.151 0 .255.025.31.08.065.048.113.16.16.312l1.342 5.284 1.245-5.284c.04-.16.088-.264.151-.312a.549.549 0 0 1 .32-.08h.638c.152 0 .256.025.32.08.063.048.12.16.151.312l1.261 5.348 1.381-5.348c.048-.16.104-.264.16-.312a.52.52 0 0 1 .311-.08h.743c.127 0 .2.065.2.2 0 .04-.009.08-.017.128a1.137 1.137 0 0 1-.056.2l-1.923 6.17c-.048.16-.104.263-.168.311a.51.51 0 0 1-.303.08h-.687c-.151 0-.255-.024-.32-.08-.063-.056-.119-.16-.15-.32l-1.238-5.148-1.23 5.14c-.04.16-.087.264-.15.32-.065.056-.177.08-.32.08zm10.256.215c-.415 0-.83-.048-1.229-.143-.399-.096-.71-.2-.918-.32-.128-.071-.215-.151-.247-.223a.563.563 0 0 1-.048-.224v-.407c0-.167.064-.247.183-.247.048 0 .096.008.144.024.048.016.12.048.2.08.271.12.566.215.878.279.319.064.63.096.95.096.502 0 .894-.088 1.165-.264a.86.86 0 0 0 .415-.758.777.777 0 0 0-.215-.559c-.144-.151-.416-.287-.807-.415l-1.157-.36c-.583-.183-1.014-.454-1.277-.813a1.902 1.902 0 0 1-.4-1.158c0-.335.073-.63.216-.886.144-.255.335-.479.575-.654.24-.184.51-.32.83-.415.32-.096.655-.136 1.006-.136.175 0 .359.008.535.032.183.024.35.056.518.088.16.04.312.08.455.127.144.048.256.096.336.144a.69.69 0 0 1 .24.2.43.43 0 0 1 .071.263v.375c0 .168-.064.256-.184.256a.83.83 0 0 1-.303-.096 3.652 3.652 0 0 0-1.532-.311c-.455 0-.815.071-1.062.223-.248.152-.375.383-.375.71 0 .224.08.416.24.567.159.152.454.304.877.44l1.134.358c.574.184.99.44 1.237.767.247.327.367.702.367 1.117 0 .343-.072.655-.207.926-.144.272-.336.511-.583.703-.248.2-.543.343-.886.447-.36.111-.734.167-1.142.167zM21.698 16.207c-2.626 1.94-6.442 2.969-9.722 2.969-4.598 0-8.74-1.7-11.87-4.526-.247-.223-.024-.527.272-.351 3.384 1.963 7.559 3.153 11.877 3.153 2.914 0 6.114-.607 9.06-1.852.439-.2.814.287.383.607zM22.792 14.961c-.336-.43-2.22-.207-3.074-.103-.255.032-.295-.192-.063-.36 1.5-1.053 3.967-.75 4.254-.399.287.36-.08 2.826-1.485 4.007-.215.184-.423.088-.327-.151.32-.79 1.03-2.57.695-2.994z"],
    "supabase": ["#3ECF8E", "M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z"],
    "google-cloud": ["#4285F4", "M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z"],
    "google-oauth": ["#4285F4", "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"],
    "apple-signin": ["#000000", "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"],
    "cloudflare": ["#F38020", "M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727"],
    "stripe": ["#635BFF", "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z"],
    "google-play": ["#01875F", "M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"],
    "apple-dev": ["#0D96F6", "M8.8086 14.9194l6.1107-11.0368c.0837-.1513.1682-.302.2437-.4584.0685-.142.1267-.2854.1646-.4403.0803-.3259.0588-.6656-.066-.9767-.1238-.3095-.3417-.5678-.6201-.7355a1.4175 1.4175 0 0 0-.921-.1924c-.3207.043-.6135.1935-.8443.4288-.1094.1118-.1996.2361-.2832.369-.092.1463-.175.2979-.259.4492l-.3864.6979-.3865-.6979c-.0837-.1515-.1667-.303-.2587-.4492-.0837-.1329-.1739-.2572-.2835-.369-.2305-.2353-.5233-.3857-.844-.429a1.4181 1.4181 0 0 0-.921.1926c-.2784.1677-.4964.426-.6203.7355-.1246.311-.1461.6508-.066.9767.038.155.0962.2984.1648.4403.0753.1564.1598.307.2437.4584l1.248 2.2543-4.8625 8.7825H2.0295c-.1676 0-.3351-.0007-.5026.0092-.1522.009-.3004.0284-.448.0714-.3108.0906-.5822.2798-.7783.548-.195.2665-.3006.5929-.3006.9279 0 .3352.1057.6612.3006.9277.196.2683.4675.4575.7782.548.1477.043.296.0623.4481.0715.1675.01.335.009.5026.009h13.0974c.0171-.0357.059-.1294.1-.2697.415-1.4151-.6156-2.843-2.0347-2.843zM3.113 18.5418l-.7922 1.5008c-.0818.1553-.1644.31-.2384.4705-.067.1458-.124.293-.1611.452-.0785.3346-.0576.6834.0645 1.0029.1212.3175.3346.583.607.7549.2727.172.5891.2416.9013.1975.3139-.044.6005-.1986.8263-.4402.1072-.1148.1954-.2424.2772-.3787.0902-.1503.1714-.3059.2535-.4612L6 19.4636c-.0896-.149-.9473-1.4704-2.887-.9218m20.5861-3.0056a1.4707 1.4707 0 0 0-.779-.5407c-.1476-.0425-.2961-.0616-.4483-.0705-.1678-.0099-.3352-.0091-.503-.0091H18.648l-4.3891-7.817c-.6655.7005-.9632 1.485-1.0773 2.1976-.1655 1.0333.0367 2.0934.546 3.0004l5.2741 9.3933c.084.1494.167.299.2591.4435.0837.131.1739.2537.2836.364.231.2323.5238.3809.8449.4232.3192.0424.643-.0244.9217-.1899.2784-.1653.4968-.4204.621-.7257.1246-.3072.146-.6425.0658-.9641-.0381-.1529-.0962-.2945-.165-.4346-.0753-.1543-.1598-.303-.2438-.4524l-1.216-2.1662h1.596c.1677 0 .3351.0009.5029-.009.1522-.009.3007-.028.4483-.0705a1.4707 1.4707 0 0 0 .779-.5407A1.5386 1.5386 0 0 0 24 16.452a1.539 1.539 0 0 0-.3009-.9158Z"],
    "codemagic": ["#2B5EF5", "M22.833 10.117L16.937 7.24c-.07-.035-.106-.106-.142-.177l-2.912-5.896c-.498-1.03-1.776-1.457-2.807-.96a2.09 2.09 0 0 0-.959.96L7.205 7.063a.81.81 0 0 1-.142.177l-5.896 2.913c-1.03.497-1.457 1.776-.96 2.806a2.1 2.1 0 0 0 .96.96l5.896 2.876c.07.036.106.107.142.142l2.948 5.896c.497 1.03 1.776 1.457 2.806.96a2.09 2.09 0 0 0 .959-.96l2.877-5.896c.036-.07.107-.142.142-.142l5.896-2.912c1.03-.498 1.457-1.776.96-2.806-.178-.427-.533-.746-.96-.96zm-4.368.427l-2.735 2.38c-.533.497-.924 1.136-1.066 1.847l-.71 3.551c-.036.143-.178.25-.32.214-.071 0-.107-.036-.142-.107l-2.38-2.735c-.497-.533-1.137-.923-1.847-1.066l-3.552-.71c-.142-.035-.249-.178-.213-.32 0-.07.035-.106.106-.142l2.735-2.38c.533-.497.924-1.136 1.066-1.847l.71-3.551c.036-.143.178-.25.32-.214a.27.27 0 0 1 .142.071l2.38 2.735c.497.533 1.137.924 1.847 1.066l3.552.71c.142.036.249.178.213.32a.38.38 0 0 1-.106.178z"],
    "github": ["#181717", "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"],
    "resend": ["#000000", "M14.679 0c4.648 0 7.413 2.765 7.413 6.434s-2.765 6.434-7.413 6.434H12.33L24 24h-8.245l-8.88-8.44c-.636-.588-.93-1.273-.93-1.86 0-.831.587-1.565 1.713-1.883l4.574-1.224c1.737-.465 2.936-1.81 2.936-3.572 0-2.153-1.761-3.4-3.939-3.4H0V0z"],
    "vonage": ["#000000", "M9.279 11.617l-4.54-10.07H0l6.797 15.296a.084.084 0 0 0 .153 0zm9.898-10.07s-6.148 13.868-6.917 15.565c-1.838 4.056-3.2 5.07-4.588 5.289a.026.026 0 0 0 .004.052h4.34c1.911 0 3.219-1.285 5.06-5.341C17.72 15.694 24 1.547 24 1.547z"],
    "domains": ["#1BDBDB", "M20.702 2.29c-2.494-1.554-5.778-1.187-8.706.654C9.076 1.104 5.79.736 3.3 2.29c-3.941 2.463-4.42 8.806-1.07 14.167 2.47 3.954 6.333 6.269 9.77 6.226 3.439.043 7.301-2.273 9.771-6.226 3.347-5.361 2.872-11.704-1.069-14.167zM4.042 15.328a12.838 12.838 0 01-1.546-3.541 10.12 10.12 0 01-.336-3.338c.15-1.98.956-3.524 2.27-4.345 1.315-.822 3.052-.87 4.903-.137.281.113.556.24.825.382A15.11 15.11 0 007.5 7.54c-2.035 3.255-2.655 6.878-1.945 9.765a13.247 13.247 0 01-1.514-1.98zm17.465-3.541a12.866 12.866 0 01-1.547 3.54 13.25 13.25 0 01-1.513 1.984c.635-2.589.203-5.76-1.353-8.734a.39.39 0 00-.563-.153l-4.852 3.032a.397.397 0 00-.126.546l.712 1.139a.395.395 0 00.547.126l3.145-1.965c.101.306.203.606.28.916.296 1.086.41 2.214.335 3.337-.15 1.982-.956 3.525-2.27 4.347a4.437 4.437 0 01-2.25.65h-.101a4.432 4.432 0 01-2.25-.65c-1.314-.822-2.121-2.365-2.27-4.347-.074-1.123.039-2.251.335-3.337a13.212 13.212 0 014.05-6.482 10.148 10.148 0 012.849-1.765c1.845-.733 3.586-.685 4.9.137 1.316.822 2.122 2.365 2.271 4.345a10.146 10.146 0 01-.33 3.334z"],
    "gmail": ["#EA4335", "M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"],
    "admin-mail": ["#4285F4", "M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"],
    "mailboxes": ["#0078D4", "M7.88 12.04q0 .45-.11.87-.1.41-.33.74-.22.33-.58.52-.37.2-.87.2t-.85-.2q-.35-.21-.57-.55-.22-.33-.33-.75-.1-.42-.1-.86t.1-.87q.1-.43.34-.76.22-.34.59-.54.36-.2.87-.2t.86.2q.35.21.57.55.22.34.31.77.1.43.1.88zM24 12v9.38q0 .46-.33.8-.33.32-.8.32H7.13q-.46 0-.8-.33-.32-.33-.32-.8V18H1q-.41 0-.7-.3-.3-.29-.3-.7V7q0-.41.3-.7Q.58 6 1 6h6.5V2.55q0-.44.3-.75.3-.3.75-.3h12.9q.44 0 .75.3.3.3.3.75V10.85l1.24.72h.01q.1.07.18.18.07.12.07.25zm-6-8.25v3h3v-3zm0 4.5v3h3v-3zm0 4.5v1.83l3.05-1.83zm-5.25-9v3h3.75v-3zm0 4.5v3h3.75v-3zm0 4.5v2.03l2.41 1.5 1.34-.8v-2.73zM9 3.75V6h2l.13.01.12.04v-2.3zM5.98 15.98q.9 0 1.6-.3.7-.32 1.19-.86.48-.55.73-1.28.25-.74.25-1.61 0-.83-.25-1.55-.24-.71-.71-1.24t-1.15-.83q-.68-.3-1.55-.3-.92 0-1.64.3-.71.3-1.2.85-.5.54-.75 1.3-.25.74-.25 1.63 0 .85.26 1.56.26.72.74 1.23.48.52 1.17.81.69.3 1.56.3zM7.5 21h12.39L12 16.08V17q0 .41-.3.7-.29.3-.7.3H7.5zm15-.13v-7.24l-5.9 3.54Z"],
  };
  const S = {
    tr: {title: "Servisler", start: "Testi başlat", again: "Yeniden test et", sending: "Bilgisayara iletiliyor…", testing: "Test ediliyor", working: "çalışıyor", last: "Son test", never: "Henüz test yok",
      online: "Bilgisayar açık", offline: "Bilgisayar kapalı", offline_why: "Test bilgisayardan yapılıyor. Bilgisayar açılınca düğme çalışır; aşağıdakiler son bilinen durum.", nopick: "Bilgisayar cevap vermedi. Bilgisayar açık mı?",
      cloud_why: "Bilgisayar gerekmiyor: test GitHub'da yapılır, birkaç dakika sürer.", cloud_sending: "GitHub'a iletiliyor…", cloud_nopick: "GitHub henüz başlamadı. Birkaç dakika sonra sonucu burada görürsünüz.",
      g_app: "Uygulama", g_infra: "Altyapı", g_store: "Mağazalar", g_mail: "Alan adı ve e-posta",
      ok: "Çalışıyor", warn: "Dikkat", fail: "Sorun var", unknown: "Bilinmiyor", busy: "Deneniyor", test_mode: "Test modu",
      open: "Hesabı aç", bill: "Fatura", try: "Kendin dene", only: "Bunu test et", close: "Kapat", owner: "Hesap", local: "Bu bilgisayarda doğru Chrome hesabıyla aç", noprofile: "Bu hesap bu bilgisayardaki Chrome'da ekli değil; düz bağlantı açılır.",
      free: "Ücretsiz", included: "dahil", per_month: "ay", per_year: "yıl", once: "bir kez", commission: "Satıştan kesinti", k_free: "Sürekli ücreti yok", k_monthly: "Aylık", k_usage: "Kullandıkça", k_yearly: "Yıllık", inside_free: "Ücretsiz sınırda", no_fee: "Ödeme kaydı yok", no_amount: "tutar bildirilmiyor", no_limit: "Servis limit bildirmiyor", plan: "Plan", from_api: "Servisin kendisinden okundu", from_bill: "Son fatura", from_year: "Son 12 ayın faturaları toplamı", from_notice: "Servisin yenileme bildirimi", from_last: "Tutar bir önceki faturadan; yeni fatura farklı olabilir.",
      s_test: "Test", s_mail: "Alan adı, posta", s_usage: "Kullanım", money: "Ücretler", paid: "Ödenenler", total: "Bugüne kadar ödenen", by_month: "Ay ay ödenen", all_split: "Toplamın dağılımı", month_split: "Ayın dağılımı", prev: "Önceki ay", next: "Sonraki ay", going: "ay sürüyor", nothing: "Ödeme yok", table: "Ödeme listesi", est: "tahmini", fxnote: "Dolarlar, ödeme gününün Kanada Merkez Bankası kuruyla çevrildi; bankanın kestiği tutar biraz farklı olabilir.", norate: "{n} ödeme bu toplamda yok: günün kuru henüz okunamadı", avg: "Aylık ortalama", other: "Diğer", date: "Tarih", service: "Servis", amount: "Tutar", month: "Ay",
      usage: "Kullanım ve limit", days_left: "gün yeter", credit: "Kredi", balance: "Bakiye", cal: "Takvim", later: "Daha sonra", today: "bugün", tomorrow: "yarın", days: "gün",
      t_manual: "Sen yenileyeceksin", t_auto: "Kendi yenilenir", t_pay: "Ödeme", t_end: "Bilerek bitiyor",
      w_membership: "Üyelik", w_mailbox: "E-posta kutusu", w_renew: "Yenileme", w_credit_out: "Kredi bitiyor", w_card: "Kart bitiyor", w_ssl: "SSL", w_key: "API anahtarı", w_secret: "Giriş anahtarı", w_cert: "iOS sertifikası", w_profile: "iOS profili", w_domain: "Alan adı", w_let_go: "Bırakılıyor", w_monthly: "Aylık ödeme",
      d_manual: "Bu tarihten önce elle yenilenmesi gerekiyor.", d_auto: "Kendiliğinden yenilenir, bir şey yapman gerekmiyor.", d_pay: "Karttan kendiliğinden çekilir.", d_end: "Yenilenmeyecek; bu senin kararın.", d_credit_out: "Tahmini tarih. Sonra AWS karttan çekmeye başlar.",
      sms: "Gerçek SMS dene", sms_ph: "Telefon numarası", sms_go: "Gönder", sms_note: "Numara şifreli gider, kaydedilmez.", sms_ok: "Gönderildi, telefonuna bak.", sms_fail: "SMS gönderilemedi", sms_left: "hak kaldı", bad_number: "10 haneli Kanada ya da ABD numarası yaz.",
      nodata: "Bilgisayardaki ajan henüz bilgi göndermedi.", readonly: "Testi yalnız yönetici başlatabilir.", done_ok: "Test bitti", failed: "Test başlatılamadı",
      u_disk: "Veritabanı", u_connections: "Bağlantı", u_actions: "Otomatik testler", u_build: "Uygulama derleme", u_month: "Mail, bu ay", u_day: "Mail, bugün"},
    en: {title: "Services", start: "Start test", again: "Test again", sending: "Sending to the computer…", testing: "Testing", working: "working", last: "Last test", never: "No test yet",
      online: "Computer on", offline: "Computer off", offline_why: "Tests run from the computer. The button works once it is on; below is the last known state.", nopick: "The computer did not answer. Is it switched on?",
      cloud_why: "No computer needed: the test runs in GitHub and takes a few minutes.", cloud_sending: "Sending to GitHub…", cloud_nopick: "GitHub has not started yet. The result will show here in a few minutes.",
      g_app: "App", g_infra: "Infrastructure", g_store: "Stores", g_mail: "Domains and email",
      ok: "Working", warn: "Attention", fail: "Problem", unknown: "Unknown", busy: "Testing", test_mode: "Test mode",
      open: "Open account", bill: "Billing", try: "Try it yourself", only: "Test this one", close: "Close", owner: "Account", local: "Open with the right Chrome account on this computer", noprofile: "This account is not in Chrome on this computer; a plain link opens.",
      free: "Free", included: "included", per_month: "mo", per_year: "yr", once: "one time", commission: "Cut from sales", k_free: "No running fee", k_monthly: "Monthly", k_usage: "Pay as you go", k_yearly: "Yearly", inside_free: "Within free limit", no_fee: "No payment on record", no_amount: "amount not reported", no_limit: "The service reports no limit", plan: "Plan", from_api: "Read from the service itself", from_bill: "Last bill", from_year: "Sum of the last 12 months' bills", from_notice: "The service's renewal notice", from_last: "Amount from the previous bill; the new one can differ.",
      s_test: "Test", s_mail: "Domains, mail", s_usage: "Usage", money: "Fees", paid: "Payments", total: "Paid to date", by_month: "Paid per month", all_split: "Split of the total", month_split: "Split of the month", prev: "Previous month", next: "Next month", going: "month in progress", nothing: "No payments", table: "Payment list", est: "estimate", fxnote: "US dollars are converted at the Bank of Canada rate of the payment day; the amount your bank charged can differ slightly.", norate: "{n} payments are not in this total: no exchange rate yet", avg: "Monthly average", other: "Other", date: "Date", service: "Service", amount: "Amount", month: "Month",
      usage: "Usage and limits", days_left: "days left", credit: "Credit", balance: "Balance", cal: "Calendar", later: "Later", today: "today", tomorrow: "tomorrow", days: "days",
      t_manual: "You renew it", t_auto: "Renews itself", t_pay: "Payment", t_end: "Ending on purpose",
      w_membership: "Membership", w_mailbox: "Mailbox", w_renew: "Renewal", w_credit_out: "Credit runs out", w_card: "Card expires", w_ssl: "SSL", w_key: "API key", w_secret: "Sign-in key", w_cert: "iOS certificate", w_profile: "iOS profile", w_domain: "Domain", w_let_go: "Letting go", w_monthly: "Monthly payment",
      d_manual: "Must be renewed by hand before this date.", d_auto: "Renews by itself, nothing to do.", d_pay: "Charged to the card automatically.", d_end: "Will not be renewed; this was your decision.", d_credit_out: "Estimated date. After it AWS starts charging the card.",
      sms: "Try a real SMS", sms_ph: "Phone number", sms_go: "Send", sms_note: "The number is sent encrypted and not stored.", sms_ok: "Sent, check your phone.", sms_fail: "SMS could not be sent", sms_left: "left", bad_number: "Enter a 10-digit Canada or US number.",
      nodata: "The agent on the computer has not sent anything yet.", readonly: "Only the owner can start a test.", done_ok: "Test finished", failed: "Could not start the test",
      u_disk: "Database", u_connections: "Connections", u_actions: "Automated tests", u_build: "App builds", u_month: "Mail this month", u_day: "Mail today"},
  };
  const NAME = {
    tr: {site: "Web sitesi", "azure-oauth": "Microsoft ile giriş", "google-oauth": "Google ile giriş", "apple-signin": "Apple ile giriş", "google-cloud": "Harita", resend: "Mail gönderme", vonage: "SMS gönderme", stripe: "Ödeme alma", cloudflare: "Bot koruması",
      aws: "Sunucu", supabase: "Veritabanı", github: "Kod deposu", codemagic: "Uygulama derleme", "google-play": "Google Play", "apple-dev": "App Store", domains: "Alan adları", "admin-mail": "HiJemba posta", mailboxes: "Şirket posta", gmail: "Gmail hesapları"},
    en: {site: "Website", "azure-oauth": "Microsoft sign-in", "google-oauth": "Google sign-in", "apple-signin": "Apple sign-in", "google-cloud": "Maps", resend: "Sending mail", vonage: "Sending SMS", stripe: "Taking payments", cloudflare: "Bot protection",
      aws: "Server", supabase: "Database", github: "Code", codemagic: "App builds", "google-play": "Google Play", "apple-dev": "App Store", domains: "Domains", "admin-mail": "HiJemba mail", mailboxes: "Company mail", gmail: "Gmail accounts"},
  };
  const BRAND = {site: "hijemba.com", "azure-oauth": "Azure", "google-oauth": "Google", "apple-signin": "Apple", "google-cloud": "Google Cloud", resend: "Resend", vonage: "Vonage", stripe: "Stripe", cloudflare: "Cloudflare", aws: "AWS", supabase: "Supabase",
    github: "GitHub", codemagic: "Codemagic", "google-play": "Google", "apple-dev": "Apple Developer", domains: "GoDaddy", "admin-mail": "Google Workspace", mailboxes: "Microsoft 365", gmail: "Google"};
  const ICON = {ok: "✓", warn: "!", fail: "✕", unknown: "?", busy: "…"};
  const TYPE_ICON = {manual: "✋", auto: "↻", pay: "$", end: "■"};

  let ctx = null, root = null, snap = null, error = "", pending = null, month = null, openId = null, openDate = null, timer = null, visible = false, polling = false, calX = 0, tableOpen = false, notice = "", smsNote = null, shownState = "", painted = "", gen = 0, cloud = null, noCloud = false;
  const L = () => (ctx && ctx.lang() === "en" ? "en" : "tr");
  const T = (k) => S[L()][k] || k;
  const loc = () => (L() === "tr" ? "tr-TR" : "en-CA");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const num = (v, d = 2) => Number(v).toLocaleString(loc(), {maximumFractionDigits: d});
  const cash = (v, cur) => (cur === "USD" ? "US$" : "C$") + Number(v).toLocaleString(loc(), Number.isInteger(Math.round(v * 100) / 100) ? {maximumFractionDigits: 0} : {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const name = (id) => NAME[L()][id] || id;
  const utc = (d) => { const [y, m, x] = d.split("-").map(Number); return Date.UTC(y, m - 1, x || 1); };
  const todayUtc = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
  const daysTo = (d) => Math.round((utc(d) - todayUtc()) / DAY);
  const monthName = (m, long) => new Date(utc(m)).toLocaleDateString(loc(), {month: long ? "long" : "short", timeZone: "UTC", ...(long ? {year: "numeric"} : {})});
  const dayName = (d) => new Date(utc(d)).toLocaleDateString(loc(), {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"});
  const inDays = (n) => n === 0 ? T("today") : n === 1 ? T("tomorrow") : `${n} ${T("days")}`;
  const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000), f = new Intl.RelativeTimeFormat(loc(), {numeric: "auto"}); return m < 1 ? f.format(0, "minute") : m < 60 ? f.format(-m, "minute") : m < 1440 ? f.format(-Math.round(m / 60), "hour") : f.format(-Math.round(m / 1440), "day"); };
  const item = (id) => snap && snap.items.find(i => i.id === id);
  const online = () => !!snap && Date.now() - Date.parse(snap.pcAt || snap.at) < ONLINE_MS;  // about the computer, not about the newest result
  const ready = () => !noCloud || online();  // tests run in GitHub (Cem, 2026-12-28: never ask the computer); the computer only while GitHub has no result file at all
  const sending = () => T(pending && pending.cloud ? "cloud_sending" : "sending");
  const smsBox = () => { const b = snap && snap.sms; return !b ? null : b.cloud ? {jwk: b.cloud, left: b.cloudLeft} : online() ? b : null; };
  const live = (r) => !!r && !r.finishedAt && Date.now() - Date.parse(r.startedAt) < (r.cloud ? CLOUD_RUN_MAX_MS : RUN_MAX_MS);  // a run that broke off is over after a while
  const running = () => snap && live(snap.run) ? snap.run : null;
  function logo(id, size = 26) {
    if (id === "site") return `<svg class="svc-logo" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><g fill="none" stroke="#00AACF" stroke-width="2"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20"/></g></svg>`;
    if (id === "azure-oauth") return `<svg class="svc-logo" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="#f25022" d="M1 1h10.5v10.5H1z"/><path fill="#7fba00" d="M12.5 1H23v10.5H12.5z"/><path fill="#00a4ef" d="M1 12.5h10.5V23H1z"/><path fill="#ffb900" d="M12.5 12.5H23V23H12.5z"/></svg>`;
    const l = LOGO[id];
    return l ? `<svg class="svc-logo" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path fill="${l[0]}" d="${l[1]}"/></svg>` : `<span class="svc-logo">•</span>`;
  }
  const lamp = (s) => `<i class="svc-lamp ${s}" aria-hidden="true">${ICON[s]}</i>`;
  const bar = (pct, cls = "") => `<svg class="svc-bar ${cls}" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="t" width="100" height="6"/><rect class="f" width="${Math.max(1.5, Math.min(100, pct)).toFixed(1)}" height="6"/></svg>`;
  const level = (pct) => pct >= 90 ? "bad" : pct >= 75 ? "mid" : "";
  const usageName = (u) => S[L()]["u_" + u.k] || u.k;
  // The limit comes from the service; without one only the used amount is shown, never a guess (Cem, 2026-12-31).
  const share = (u) => u.limit > 0 ? 100 * u.used / u.limit : null;
  const usageText = (u) => { const max = u.limit > 0 ? ` / ${num(u.limit, 2)}` : ""; return u.unit === "%" ? `%${num(u.used, 0)}` : u.unit === "$" ? `US$${num(u.used, 2)}${max}` : `${num(u.used, u.used < 1 ? 2 : 0)}${max}${u.unit ? " " + u.unit : ""}`; };

  function feeChip(it) {
    const f = it.fee || {kind: "none"};
    if (f.kind === "none") return `<span class="svc-fee free">${esc(T("no_fee"))}</span>`;
    if (f.kind === "free") return `<span class="svc-fee free">${esc(T("free"))}</span>`;
    if (f.kind === "included") return `<span class="svc-fee free">${esc((BRAND[f.by] || "").split(" ")[0])} ${esc(T("included"))}</span>`;
    if (f.commission) return `<span class="svc-fee">${esc(T("commission"))}</span>`;
    if (f.free) return `<span class="svc-fee free">${esc(T("inside_free"))}</span>`;
    const per = f.kind === "yearly" ? "per_year" : f.kind === "once" ? "" : "per_month";
    if (f.amount == null) return `<span class="svc-fee">${f.kind === "once" ? "" : `${esc(T("k_" + f.kind))}: `}${esc(T("no_amount"))}</span>`;
    return `<span class="svc-fee">${f.est ? "≈ " : ""}${cash(f.amount, f.cur)}${per ? `<small>/${esc(T(per))}</small>` : ` <small>${esc(T("once"))}</small>`}</span>`;
  }
  // Where the amount comes from, under the fee in the detail sheet.
  function feeSource(it) {
    const f = it.fee || {}, day = f.date && ["bill", "notice"].includes(f.src) ? `: ${dayName(f.date)}` : "";
    return f.src ? T("from_" + f.src) + day : "";
  }
  function stateOf(it) {
    const r = running();
    if (pending && pending.phase === "sent" && (!pending.ids || pending.ids.includes(it.id))) return "busy";
    if (r && r.ids.includes(it.id) && !(r.done || []).includes(it.id)) return "busy";
    return it.state;
  }

  // ---------- sections ----------
  function hero() {
    const items = snap.items, bad = items.filter(i => i.state === "fail").length, warn = items.filter(i => i.state === "warn").length, good = items.length - bad - warn - items.filter(i => i.state === "unknown").length;
    const r = running(), sent = pending && pending.phase === "sent", done = r ? (r.done || []).length : 0, all = r ? r.ids.length : items.length;
    const C = 2 * Math.PI * 52, frac = r || sent ? (r ? done / all : 0) : good / items.length, on = online();
    const segs = r || sent ? `<circle class="arc run" cx="60" cy="60" r="52" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}"/>`
      : [["ok", good], ["warn", warn], ["fail", bad]].reduce((a, [k, n]) => { if (n) { const len = C * n / items.length; a.html += `<circle class="arc ${k}" cx="60" cy="60" r="52" stroke-dasharray="${Math.max(0, len - 3).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-a.at).toFixed(1)}"/>`; a.at += len; } return a; }, {html: "", at: 0}).html;
    const last = snap.lastTest, when = last && last.at || snap.lastFull;
    const label = sent ? sending() : r ? `${T("testing")} ${done}/${all}` : `▶ ${T(when ? "again" : "start")}`;
    const pills = [["fail", bad], ["warn", warn], ["ok", good]].filter(x => x[1]).map(([k, n]) => `<span class="svc-pill ${k}">${lamp(k)}<b>${n}</b> ${esc(T(k))}</span>`).join("");
    return `<section class="svc-hero"><div class="svc-ring" role="img" aria-label="${good}/${items.length} ${esc(T("working"))}"><svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="52"/>${segs}</svg><div><strong>${r ? done : good}<small>/${all}</small></strong><span>${esc(r || sent ? T("testing") : T("working"))}</span></div></div>
      <div class="svc-hero-main">${ctx.viewer() ? `<p class="svc-why">${esc(T("readonly"))}</p>` : `<button type="button" class="svc-go" data-svc-test${r || sent || !ready() ? " disabled" : ""}>${esc(label)}</button>`}
      <div class="svc-pills">${pills}</div>
      <div class="svc-meta">${noCloud ? `<span class="svc-pc ${on ? "on" : ""}">${esc(T(on ? "online" : "offline"))}</span>` : ""}<span>${when ? `${esc(T("last"))}: <b>${esc(ago(when))}</b>` : esc(T("never"))}</span></div>
      ${notice || !noCloud || !on ? `<p class="svc-why" role="status">${esc(notice || T(noCloud ? "offline_why" : "cloud_why"))}</p>` : ""}</div></section>`;
  }
  function tile(it) {
    const s = stateOf(it), top = (it.usage || []).map(u => ({u, p: share(u)})).filter(x => x.p !== null).sort((a, b) => b.p - a.p)[0];
    const label = s === "warn" && it.testMode ? T("test_mode") : T(s);
    return `<button type="button" class="svc-tile ${s}" data-svc-open="${esc(it.id)}"><span class="svc-top">${logo(it.id, 30)}${lamp(s)}</span><strong>${esc(name(it.id))}</strong><span class="svc-state">${esc(label)}</span>${feeChip(it)}${top ? bar(top.p, level(top.p)) : `<span class="svc-nobar"></span>`}</button>`;
  }
  function groupItems(g) {
    const known = new Set(GROUPS.flatMap(x => x[1])), extra = snap.items.filter(i => !known.has(i.id)).map(i => i.id);
    return [...GROUPS.find(x => x[0] === g)[1], ...(g === "g_infra" ? extra : [])].map(item).filter(Boolean);
  }
  const tiles = (g) => `<div class="svc-grid">${groupItems(g).map(tile).join("")}</div>`;
  // The opening page: every service as one small lit button, so a test can be followed at a glance.
  const strip = () => `<div class="svc-strip">${GROUPS.flatMap(g => groupItems(g[0])).map(it => { const s = stateOf(it), n = `${name(it.id)}: ${s === "warn" && it.testMode ? T("test_mode") : T(s)}`; return `<button type="button" class="${s}" data-svc-open="${esc(it.id)}" title="${esc(n)}" aria-label="${esc(n)}">${logo(it.id, 28)}${lamp(s)}</button>`; }).join("")}</div>`;

  // ---------- page buttons: one per heading, the address (#svc-...) says which is open ----------
  const GROUP_TAB = {"svc-app": "g_app", "svc-infra": "g_infra", "svc-store": "g_store", "svc-mail": "g_mail"};
  function tabs() {
    const base = [["services", "s_test"], ["svc-app", "g_app"], ["svc-infra", "g_infra"], ["svc-store", "g_store"], ["svc-mail", "s_mail"], ["svc-cal", "cal"], ["svc-usage", "s_usage"], ["svc-fees", "money"], ["svc-paid", "paid"]];
    return base.map(([id, k]) => {
      const out = {id, label: T(k), count: "…"};
      if (id === "services") return {...out, count: "▶", live: !!running()};
      if (!snap) return out;
      if (GROUP_TAB[id]) { const l = groupItems(GROUP_TAB[id]), bad = l.filter(i => i.state === "fail").length; return {...out, count: bad || `${l.filter(i => i.state === "ok").length}/${l.length}`, alarm: bad > 0}; }
      if (id === "svc-cal") return {...out, count: dateList().length};
      if (id === "svc-usage") return {...out, count: `%${Math.round(Math.max(0, ...snap.items.flatMap(i => (i.usage || []).map(u => share(u) || 0))))}`};
      if (id === "svc-fees") return {...out, count: snap.items.filter(i => i.fee && i.fee.amount && ["monthly", "yearly", "usage"].includes(i.fee.kind) && !i.fee.free).length};
      return {...out, count: cash(Math.round(payData().total), "CAD")};
    });
  }
  const section = () => { const h = location.hash.slice(1); return tabs().some(x => x.id === h) ? h : "services"; };
  function page(id) {
    if (id === "services") return hero() + strip();
    const head = (k) => (notice ? `<p class="notice" role="status">${esc(notice)}</p>` : "") + `<h2 class="svc-h">${esc(T(k))}</h2>`;
    if (GROUP_TAB[id]) return head(GROUP_TAB[id]) + tiles(GROUP_TAB[id]);
    if (id === "svc-cal") return head("cal") + calendar();
    if (id === "svc-usage") return head("usage") + gauges();
    if (id === "svc-fees") return head("money") + fees();
    return head("paid") + ((snap.payments || []).length ? payments() : `<p class="notice">${esc(T("nothing"))}</p>`);
  }
  function fees() {
    const by = {free: [], monthly: [], usage: [], yearly: []};
    for (const it of snap.items) { const f = it.fee || {}; if (["free", "included", "none"].includes(f.kind) || f.free || f.kind === "once") by.free.push(it); else if (by[f.kind]) by[f.kind].push(it); }
    const sum = (l) => { const c = {}; l.forEach(i => { if (i.fee.amount) c[i.fee.cur] = (c[i.fee.cur] || 0) + i.fee.amount; }); return Object.entries(c).map(([k, v]) => cash(v, k)).join(" + "); };
    return `<div class="svc-fees">${["monthly", "usage", "yearly", "free"].map(k => `<article class="svc-feebox ${k}"><span>${esc(T("k_" + k))}</span><strong>${k === "free" ? by.free.length : sum(by[k]) ? (k === "usage" ? "≈ " : "") + sum(by[k]) : "–"}</strong><div class="svc-logos">${by[k].map(i => `<button type="button" data-svc-open="${esc(i.id)}" title="${esc(name(i.id))}" aria-label="${esc(name(i.id))}">${logo(i.id, 24)}</button>`).join("")}</div></article>`).join("")}</div>`;
  }

  // ---------- payments ----------
  // Until the day's own Bank of Canada rate is there, the rate of the newest payment that has one.
  const rate = () => { const x = (snap.payments || []).filter(p => p.cur === "USD" && p.cad && p.amount).pop(); return x ? x.cad / x.amount : null; };
  const cad = (p) => p.cad != null ? p.cad : p.cur === "CAD" ? p.amount : rate() ? p.amount * rate() : null; // null: no rate yet, so not in any total
  function payData() {
    const list = snap.payments || [], sums = {};
    list.forEach(p => { const m = p.date.slice(0, 7); (sums[m] = sums[m] || []).push(p); });
    const n = new Date(), now = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`, months = [];
    if (list.length) for (let [y, m] = list[0].date.split("-").map(Number); ;) { const k = `${y}-${String(m).padStart(2, "0")}`; months.push({m: k, list: sums[k] || [], sum: (sums[k] || []).reduce((a, p) => a + (cad(p) || 0), 0)}); if (k >= now) break; if (++m > 12) { m = 1; y++; } }
    return {list, months, now, total: list.reduce((a, p) => a + (cad(p) || 0), 0), norate: list.filter(p => cad(p) == null).length};
  }
  const splitOf = (list) => { const c = {}; list.forEach(p => { if (cad(p) != null) c[p.id] = (c[p.id] || 0) + cad(p); }); return Object.entries(c).map(([id, v]) => ({id, v})).sort((a, b) => (PIE_ORDER.indexOf(a.id) + 1 || 99) - (PIE_ORDER.indexOf(b.id) + 1 || 99)); };
  function donut(list, center) {
    const parts = splitOf(list), sum = parts.reduce((a, p) => a + p.v, 0);
    if (!sum) return `<p class="svc-empty">${esc(T("nothing"))}</p>`;
    const R = 62, C = 2 * Math.PI * R; let at = 0;
    const arcs = parts.map(p => { const len = C * p.v / sum, gap = parts.length > 1 ? 2 : 0, a = `<circle class="slice h${HUE[p.id] || 0}" cx="80" cy="80" r="${R}" stroke-dasharray="${Math.max(1, len - gap).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" data-tip="${esc(name(p.id))}: ${cash(p.v, "CAD")}"/>`; at += len; return a; }).join("");
    const legend = parts.slice().sort((a, b) => b.v - a.v).map(p => `<li><button type="button" data-svc-open="${esc(p.id)}"><i class="sw h${HUE[p.id] || 0}"></i><span>${esc(BRAND[p.id])}<small>${esc(name(p.id))}</small></span><b>${cash(Math.round(p.v), "CAD")}</b><em>%${Math.round(100 * p.v / sum)}</em></button></li>`).join("");
    return `<div class="svc-donut"><div class="pie"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(center)}">${arcs}</svg><div><strong>${cash(Math.round(sum), "CAD")}</strong></div></div><ul>${legend}</ul></div>`;
  }
  function payments() {
    const d = payData(); if (!d.list.length) return "";
    if (!month || !d.months.some(x => x.m === month)) { const prev = d.months.filter(x => x.m < d.now); month = (prev[prev.length - 1] || d.months[d.months.length - 1]).m; }
    const i = d.months.findIndex(x => x.m === month), sel = d.months[i];
    const full = d.months.filter(x => x.m < d.now), avg = full.length ? full.reduce((a, x) => a + x.sum, 0) / full.length : 0;
    const rows = d.list.slice().reverse().map(p => `<tr><td>${esc(p.date)}</td><td>${esc(BRAND[p.id])} · ${esc(name(p.id))}${p.est ? ` <small>(${esc(T("est"))})</small>` : ""}</td><td>${cash(p.amount, p.cur)}</td><td>${cad(p) == null ? "–" : (p.cur === "CAD" ? "" : "≈ ") + cash(cad(p), "CAD")}</td></tr>`).join("");
    return `<div class="svc-pay"><article class="svc-card svc-line"><div class="svc-kpis"><div><span>${esc(T("total"))}</span><strong>≈ ${cash(Math.round(d.total), "CAD")}</strong>${d.norate ? `<small>${esc(T("norate").replace("{n}", d.norate))}</small>` : ""}</div><div class="sel"><span>${esc(monthName(month, true))}${month === d.now ? ` · ${esc(T("going"))}` : ""}</span><strong>${cash(Math.round(sel.sum), "CAD")}</strong></div><div><span>${esc(T("avg"))}</span><strong>${cash(Math.round(avg), "CAD")}</strong></div></div>
      <h3>${esc(T("by_month"))}</h3><div class="svc-plot" data-svc-plot></div></article>
      <article class="svc-card"><h3>${esc(T("all_split"))}</h3>${donut(d.list, T("all_split"))}</article>
      <article class="svc-card"><div class="svc-mhead"><h3>${esc(T("month_split"))}</h3><div class="svc-mpick"><button type="button" data-svc-mstep="-1" aria-label="${esc(T("prev"))}"${i <= 0 ? " disabled" : ""}>‹</button><select data-svc-month aria-label="${esc(T("month"))}">${d.months.slice().reverse().map(x => `<option value="${x.m}"${x.m === month ? " selected" : ""}>${esc(monthName(x.m, true))}</option>`).join("")}</select><button type="button" data-svc-mstep="1" aria-label="${esc(T("next"))}"${i >= d.months.length - 1 ? " disabled" : ""}>›</button></div></div>${donut(sel.list, monthName(month, true))}</article></div>
      <details class="svc-table"${tableOpen ? " open" : ""}><summary>${esc(T("table"))} (${d.list.length})</summary><p>${esc(T("fxnote"))}</p><div class="table-wrap"><table><tr><th>${esc(T("date"))}</th><th>${esc(T("service"))}</th><th>${esc(T("amount"))}</th><th>CAD</th></tr>${rows}</table></div></details>`;
  }
  function drawLine() {
    const box = root && root.querySelector("[data-svc-plot]"); if (!box || !box.clientWidth) return;
    const all = payData(), pts = all.months.slice(-12), W = box.clientWidth, H = W < 480 ? 230 : 330, l = 46, r = 18, t = 26, b = 30, top = Math.max(1, ...pts.map(p => p.sum));
    const step = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(s => top / s <= 4) || Math.ceil(top / 4), max = Math.ceil(top / step) * step;
    const x = (i) => pts.length < 2 ? (l + W - r) / 2 : l + i * (W - l - r) / (pts.length - 1), y = (v) => H - b - v / max * (H - t - b);
    let g = ""; for (let v = 0; v <= max; v += step) g += `<line class="${v ? "grid" : "base"}" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${num(v, 0)}</text>`;
    const path = (list, from) => list.map((p, i) => `${i ? "L" : "M"}${x(i + from).toFixed(1)} ${y(p.sum).toFixed(1)}`).join("");
    const open = pts.length > 1 && pts[pts.length - 1].m === all.now, solid = open ? pts.slice(0, -1) : pts, peak = pts.reduce((a, p, i) => p.sum > pts[a].sum ? i : a, 0);
    const every = W < 420 && pts.length > 7 ? 2 : 1, band = pts.length < 2 ? W : (W - l - r) / (pts.length - 1);
    // Amount labels sit above the line: of three positions, take the one that needs the least lift.
    const lineTop = (x0, x1) => { let m = H; pts.forEach((p, i) => { if (x(i) >= x0 && x(i) <= x1) m = Math.min(m, y(p.sum)); if (i) for (const q of [x0, x1]) if (q >= x(i - 1) && q <= x(i)) m = Math.min(m, y(pts[i - 1].sum) + (y(p.sum) - y(pts[i - 1].sum)) * (q - x(i - 1)) / (x(i) - x(i - 1))); }); return m; };
    const taken = [], label = {};
    for (const i of new Set([peak, pts.findIndex(p => p.m === month)])) {
      if (i < 0) continue;
      const txt = cash(Math.round(pts[i].sum), "CAD"), w = txt.length * 9 + 4;
      const best = [-w / 2, 6, -w - 6].map(dx => { const x0 = Math.min(Math.max(x(i) + dx, 2), W - w - 2); let ty = Math.min(lineTop(x0 - 4, x0 + w + 4) - 8, y(pts[i].sum) - 13); for (const q of taken) if (x0 < q.x1 && x0 + w > q.x0 && Math.abs(ty - q.ty) < 17) ty = q.ty - 17; return {x0, x1: x0 + w, ty}; }).filter(c => c.ty >= 12).sort((a, c) => c.ty - a.ty)[0];
      if (best) { taken.push(best); label[i] = `<text class="val" x="${((best.x0 + best.x1) / 2).toFixed(1)}" y="${best.ty.toFixed(1)}" text-anchor="middle">${txt}</text>`; }
    }
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(T("by_month"))}">${g}<path class="area" d="${path(solid, 0)}L${x(solid.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="ln" d="${path(solid, 0)}"/>${open ? `<path class="ln open" d="${path(pts.slice(-2), pts.length - 2)}"/>` : ""}` +
      pts.map((p, i) => `<g class="pt${p.m === month ? " on" : ""}" data-svc-pt="${p.m}" tabindex="0" role="button" aria-label="${esc(monthName(p.m, true))}: ${cash(Math.round(p.sum), "CAD")}"><rect class="hit" x="${(x(i) - band / 2).toFixed(1)}" y="0" width="${band.toFixed(1)}" height="${H}"/><circle cx="${x(i).toFixed(1)}" cy="${y(p.sum).toFixed(1)}" r="${p.m === month ? 7 : 5}"${open && i === pts.length - 1 ? ' class="hollow"' : ""}/>${label[i] || ""}${i % every === (pts.length - 1) % every ? `<text class="ax" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(monthName(p.m))}</text>` : ""}</g>`).join("") + "</svg>";
  }

  // ---------- usage and calendar ----------
  function gauges() {
    const cards = [];
    for (const it of snap.items) (it.usage || []).map(u => ({u, p: share(u)})).sort((a, b) => (b.p ?? -1) - (a.p ?? -1)).slice(0, 2).forEach(({u, p}) => {
      const C = Math.PI * 40;
      if (p === null) { cards.push(`<button type="button" class="svc-gauge bal" data-svc-open="${esc(it.id)}"><span class="svc-glogo">${logo(it.id, 20)}</span><strong class="big">${esc(usageText(u))}</strong><span class="gn">${esc(usageName(u))}</span><b>${esc(T("no_limit"))}</b></button>`); return; }
      cards.push(`<button type="button" class="svc-gauge" data-svc-open="${esc(it.id)}"><span class="svc-glogo">${logo(it.id, 20)}</span><svg viewBox="0 0 100 58" aria-hidden="true"><path class="t" d="M10 52a40 40 0 0 1 80 0"/><path class="f ${level(p)}" d="M10 52a40 40 0 0 1 80 0" stroke-dasharray="${Math.max(2, C * Math.min(1, p / 100)).toFixed(1)} 200"/></svg><strong>%${p < 1 && p > 0 ? "<1" : Math.round(p)}</strong><span class="gn">${esc(usageName(u))}</span>${u.unit === "%" ? "" : `<b>${esc(usageText(u))}</b>`}</button>`);
    });
    const money = snap.items.filter(i => i.balance).map(it => { const b = it.balance, d = b.days, cls = d == null ? "" : d <= 14 ? "bad" : d <= 45 ? "mid" : "";
      return `<button type="button" class="svc-gauge bal ${cls}" data-svc-open="${esc(it.id)}"><span class="svc-glogo">${logo(it.id, 20)}</span><strong class="big">${cash(b.left, b.cur)}</strong><span class="gn">${esc(BRAND[it.id])} · ${esc(T(b.credit ? "credit" : "balance"))}</span>${d == null ? "" : `<b>${d} ${esc(T("days_left"))}</b>`}</button>`; });
    return `<div class="svc-gauges">${money.join("")}${cards.join("")}</div>`;
  }
  function dateList() {
    const out = [];
    (snap.dates || []).forEach((d, k) => { const same = out.find(o => o.date === d.date && o.what === d.what && o.id === d.id && o.type === d.type); if (same) { same.names.push(d.name); if (d.amount) { same.amount = (same.amount || 0) + d.amount; same.cur = d.cur; if (d.est) same.est = true; if (d.src) same.src = d.src; } } else out.push({...d, names: [d.name], k}); });
    return out.filter(d => daysTo(d.date) >= 0);
  }
  const urgency = (d) => { const n = daysTo(d.date); return d.type === "manual" || d.what === "credit_out" ? (n <= 14 ? "bad" : n <= 60 ? "mid" : d.type) : d.type; };
  function calendar() {
    const list = dateList(), hot = (d) => ({bad: 0, mid: 1}[urgency(d)] ?? 2), first = list.slice().sort((a, b) => hot(a) - hot(b) || a.date.localeCompare(b.date)).slice(0, 4).sort((a, b) => a.date.localeCompare(b.date)), n = new Date(), cols = [];
    for (let i = 0; i < 12; i++) { const x = new Date(Date.UTC(n.getFullYear(), n.getMonth() + i, 1)), m = x.toISOString().slice(0, 7); cols.push({m, list: list.filter(d => d.date.slice(0, 7) === m)}); }
    const later = list.filter(d => d.date.slice(0, 7) > cols[11].m);
    const chip = (d, long) => `<button type="button" class="svc-date ${urgency(d)}" data-svc-date="${d.k}"><b>${long ? esc(d.date.slice(0, 7).split("-").reverse().join(".")) : Number(d.date.slice(8))}</b>${logo(d.id, 20)}<span>${esc(T("w_" + d.what))}${d.names.length > 1 ? ` ×${d.names.length}` : ""}</span><i>${TYPE_ICON[d.type]}</i></button>`;
    // At most three dates under each other; a busy month grows sideways, so quiet months stay short.
    const days = (l, long) => `<div class="days">${l.map(d => chip(d, long)).join("")}</div>`, wide = (l) => l.length > 3 ? ` w${Math.min(4, Math.ceil(l.length / 3))}` : "";
    return `<div class="svc-next">${first.map(d => { const left = daysTo(d.date); return `<button type="button" class="svc-count ${urgency(d)}" data-svc-date="${d.k}">${logo(d.id, 28)}<strong>${left > 1 ? left : esc(inDays(left))}${left > 1 ? `<small>${esc(T("days"))}</small>` : ""}</strong><span>${esc(BRAND[d.id] || d.name)}</span><b>${esc(T("w_" + d.what))}${d.amount ? ` · ${d.est ? "≈ " : ""}${cash(d.amount, d.cur)}` : ""}</b></button>`; }).join("")}</div>
      <div class="svc-legend">${["manual", "pay", "auto", "end"].map(k => `<span class="${k}"><i>${TYPE_ICON[k]}</i>${esc(T("t_" + k))}</span>`).join("")}</div>
      <div class="svc-cal" data-svc-cal tabindex="0" role="group" aria-label="${esc(T("cal"))}">${cols.map((c, i) => `<div class="mo${i ? "" : " now"}${wide(c.list)}"><h4>${esc(monthName(c.m))}${i === 0 || c.m.endsWith("-01") ? ` <small>${c.m.slice(0, 4)}</small>` : ""}</h4>${days(c.list)}</div>`).join("")}${later.length ? `<div class="mo later${wide(later)}"><h4>${esc(T("later"))}</h4>${days(later, true)}</div>` : ""}</div>`;
  }

  function paint() {
    if (!root) return;
    painted = section();
    if (!snap) { root.innerHTML = `<p class="notice">${esc(error || "…")}</p>`; return; }
    const cal = root.querySelector("[data-svc-cal]"); if (cal) calX = cal.scrollLeft;
    const focus = root.contains(document.activeElement) ? selectorOf(document.activeElement) : null;
    root.innerHTML = page(painted) + `<div class="svc-tip" hidden></div>`;
    const c2 = root.querySelector("[data-svc-cal]"); if (c2) c2.scrollLeft = calX;
    drawLine();
    if (focus) { const el = root.querySelector(focus); if (el) el.focus({preventScroll: true}); }
  }
  const selectorOf = (el) => { for (const a of ["data-svc-open", "data-svc-date", "data-svc-pt", "data-svc-mstep"]) if (el.hasAttribute(a)) return `[${a}="${CSS.escape(el.getAttribute(a))}"]`; return el.hasAttribute("data-svc-month") ? "[data-svc-month]" : null; };

  // ---------- detail sheet ----------
  function dialog() {
    let d = document.getElementById("svc-sheet");
    if (!d) { d = document.createElement("dialog"); d.id = "svc-sheet"; document.body.appendChild(d); d.addEventListener("close", () => { openId = null; openDate = null; smsNote = null; }); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
    return d;
  }
  const localDefault = () => /Windows/.test(navigator.userAgent) && /^cem\b/i.test(ctx.actor());
  const useLocal = () => { const v = localStorage.getItem(LOCAL_KEY); return v === null ? localDefault() : v === "1"; };
  function href(it, kind) {
    const url = it.links[kind]; if (!url || !/^https:\/\//.test(url)) return "";
    if (useLocal() && it.profile && snap.open && online()) return `http://127.0.0.1:${Number(snap.open.port) || 8787}/ac/${encodeURIComponent(it.id)}/${kind}?k=${encodeURIComponent(snap.open.key)}`;
    return it.owner && /^https:\/\/([a-z-]+\.)*google\.com\//.test(url) ? `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(it.owner)}&continue=${encodeURIComponent(url)}` : url;
  }
  const actions = (it) => ["account", "billing", "try"].map(k => [k, href(it, k)]).filter(x => x[1]).map(([k, u]) => `<a class="svc-act ${k}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(T(k === "account" ? "open" : k === "billing" ? "bill" : "try"))} ↗</a>`).join("");
  function sheet() {
    const it = openId && item(openId), dt = openDate !== null ? dateList().find(d => d.k === openDate) : null;
    const d = dialog(); if (!it && !dt) { if (d.open) d.close(); return; }
    const typed = d.querySelector("[data-svc-phone]"), keep = typed ? typed.value : "", had = typed && document.activeElement === typed;
    const close = `<button type="button" class="svc-x" data-svc-close aria-label="${esc(T("close"))}">✕</button>`;
    if (dt) {
      const o = item(dt.id), left = daysTo(dt.date), u = urgency(dt);
      d.innerHTML = `<div class="svc-sh">${logo(dt.id, 34)}<div><h2>${esc(T("w_" + dt.what))}</h2><span>${esc(BRAND[dt.id] || "")}</span></div>${close}</div><div class="svc-big ${u}"><strong>${left > 1 ? left : esc(inDays(left))}</strong>${left > 1 ? `<span>${esc(T("days"))}</span>` : ""}<b>${esc(dayName(dt.date))}</b>${dt.amount ? `<b>${dt.est ? "≈ " : ""}${cash(dt.amount, dt.cur)}</b>` : ""}</div>
        <ul class="svc-names">${dt.names.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="svc-say"><i class="${dt.type}">${TYPE_ICON[dt.type]}</i>${esc(T(dt.what === "credit_out" ? "d_credit_out" : "d_" + dt.type))}${dt.src === "last" ? ` ${esc(T("from_last"))}` : ""}</p><div class="svc-acts">${o ? actions(o) : ""}</div>`;
    } else {
      const s = stateOf(it), r = running(), free = !(r || (pending && pending.phase === "sent")), dates = dateList().filter(x => x.id === it.id);
      const lights = it.lights.filter((l, i, all) => all.findIndex(x => x.n === l.n && x.t === l.t) === i).sort((a, b) => "fail warn unknown ok".indexOf(a.s) - "fail warn unknown ok".indexOf(b.s));
      const box = smsBox() || {left: snap.sms ? snap.sms.left : 0}, sms = it.id === "vonage" && !ctx.viewer() && snap.sms ? `<form class="svc-sms" data-svc-sms><b>${esc(T("sms"))}</b><div><input type="tel" data-svc-phone autocomplete="tel" inputmode="tel" placeholder="${esc(T("sms_ph"))}" aria-label="${esc(T("sms_ph"))}" maxlength="20"><button type="submit"${free && smsBox() && box.left > 0 ? "" : " disabled"}>${esc(free ? T("sms_go") : sending())}</button></div><small>${esc(T("sms_note"))} ${box.left} ${esc(T("sms_left"))}.</small>${smsNote ? `<p class="${smsNote.ok ? "ok" : "bad"}" role="status">${esc(smsNote.text)}</p>` : ""}</form>` : "";
      d.innerHTML = `<div class="svc-sh">${logo(it.id, 34)}<div><h2>${esc(name(it.id))}</h2><span>${esc(BRAND[it.id] || it.name)}</span></div><span class="svc-pill ${s}">${lamp(s)}${esc(s === "warn" && it.testMode ? T("test_mode") : T(s))}</span>${close}</div>
        <div class="svc-acts">${actions(it)}${ctx.viewer() ? "" : `<button type="button" class="svc-act test" data-svc-one="${esc(it.id)}"${free && ready() ? "" : " disabled"}>${esc(free ? "▶ " + T("only") : T("testing"))}</button>`}</div>${notice ? `<p class="svc-why">${esc(notice)}</p>` : ""}
        <div class="svc-facts">${it.plan ? `<span class="svc-fee">${esc(T("plan"))}: ${esc(it.plan)}</span>` : ""}${feeChip(it)}${it.balance ? `<span class="svc-fee">${esc(T(it.balance.credit ? "credit" : "balance"))} ${cash(it.balance.left, it.balance.cur)}</span>` : ""}${it.at ? `<span class="svc-fee">${esc(T("last"))}: ${esc(ago(it.at))}</span>` : ""}</div>
        ${feeSource(it) ? `<p class="svc-owner">${esc(feeSource(it))}</p>` : ""}
        <ul class="svc-lights">${lights.map(l => `<li class="${l.s}">${lamp(l.s)}<span>${esc(l.n)}${l.s !== "ok" && l.t ? `<small>${esc(l.t)}</small>` : ""}</span></li>`).join("")}</ul>
        ${sms}${(it.usage || []).map(u => { const p = share(u); return `<div class="svc-use"><span>${esc(usageName(u))}</span><b>${esc(usageText(u))}</b>${p === null ? "" : bar(p, level(p))}</div>`; }).join("")}
        ${dates.length ? `<div class="svc-sdates">${dates.map(x => `<button type="button" class="svc-date ${urgency(x)}" data-svc-date="${x.k}"><b>${inDays(daysTo(x.date))}</b><span>${esc(T("w_" + x.what))}${x.names.length > 1 ? ` ×${x.names.length}` : ""}</span><i>${TYPE_ICON[x.type]}</i></button>`).join("")}</div>` : ""}
        ${it.owner ? `<p class="svc-owner">${esc(T("owner"))}: <b>${esc(it.owner)}</b></p>` : ""}${/Windows/.test(navigator.userAgent) ? `<label class="svc-local"><input type="checkbox" data-svc-local${useLocal() ? " checked" : ""}> ${esc(T("local"))}</label>${useLocal() && !it.profile ? `<p class="svc-owner">${esc(T("noprofile"))}</p>` : ""}` : ""}`;
    }
    const now = d.querySelector("[data-svc-phone]"); if (now && keep) { now.value = keep; if (had) now.focus(); }
    if (!d.open) d.showModal();
  }
  const refresh = () => { paint(); if (openId || openDate !== null) sheet(); if (ctx) ctx.badge(); };

  // ---------- data and test request ----------
  // The user asked once (2026-12-24) to close the errors that were already over and start clean. Only log errors in tests older than
  // this moment are closed; anything still true (old keys, test mode) and every error in a later test shows as before.
  const CLEAN = Date.parse("2026-12-24T22:15:00Z"), PAST = /5xx yanıtları$|hataları( \(ERROR\/FATAL\))?$/;
  function clean(s) {
    for (const it of s.items || []) {
      if (!(Date.parse(it.at) <= CLEAN) || !it.lights.some(l => l.s === "warn" && PAST.test(l.n))) continue;
      it.lights = it.lights.filter(l => !l.n.startsWith("Yeniden başladı: ")).map(l => l.s === "warn" && PAST.test(l.n) ? {n: l.n, s: "ok"} : l);
      const report = it.lights.find(l => /sağlık raporu$/.test(l.n) && /^\d+ uyarı$/.test(l.t || "")), left = it.lights.filter(l => l !== report && l.s === "warn").length;
      if (report) { report.s = left ? "warn" : "ok"; report.t = left ? `${left} uyarı` : ""; }
      if (it.state === "warn" && !it.lights.some(l => l.s !== "ok")) it.state = "ok";
    }
    return s;
  }
  // Every service shows its newer result, with the dates that came with it; the rest comes from the newer file.
  function merge(pc, cl) {
    if (!cl) return {...pc, pcAt: pc.at};
    const t = (v) => Date.parse(v) || 0, theirs = new Map(cl.items.map(i => [i.id, i])), from = {};
    const items = pc.items.map(i => { const c = theirs.get(i.id), use = c && t(c.at) > t(i.at); from[i.id] = use ? cl : pc; return use ? c : i; });
    const dates = [...Object.entries(from).flatMap(([id, f]) => (f.dates || []).filter(d => d.id === id)), ...(pc.dates || []).filter(d => !from[d.id])].sort((a, b) => a.date.localeCompare(b.date));
    const runs = [pc.run, cl.run].filter(Boolean).sort((a, b) => live(a) - live(b) || t(a.startedAt) - t(b.startedAt)), test = [pc.lastTest, cl.lastTest].filter(Boolean).sort((a, b) => t(a.at) - t(b.at));
    return {...pc, pcAt: pc.at, items, dates, run: runs.pop() || null, lastTest: test.pop() || null, lastFull: t(cl.lastFull) > t(pc.lastFull) ? cl.lastFull : pc.lastFull,
      payments: t(cl.at) > t(pc.at) ? cl.payments : pc.payments, sms: pc.sms && {...pc.sms, cloud: cl.sms && cl.sms.cloud, cloudLeft: cl.sms ? cl.sms.left : 0}};
  }
  // Nobody needs to press anything for a daily test: with the computer off, opening the page starts one when the last is a day old.
  function daily() {
    if (!visible || !ctx || ctx.viewer() || online() || !cloud || pending || running() || Date.now() - Math.max(Date.parse(snap.lastFull) || 0, snap.lastTest && snap.lastTest.full ? Date.parse(snap.lastTest.at) : 0) < DAY || Date.now() - Number(localStorage.getItem(AUTO_KEY)) < DAY / 4) return;
    localStorage.setItem(AUTO_KEY, String(Date.now())); request("test", null);
  }
  async function pull() {
    if (!ctx || polling) return;
    polling = true; const g = gen;
    try {
      const read = async (branch) => { const res = await ctx.gh(`repos/${REPO}/contents/${FILE}?ref=${branch}`); return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(res.content || "").replace(/\s/g, "")), c => c.charCodeAt(0)))); };
      const wait = noCloud || (pending && !pending.cloud);  // while the computer works on a request, only its file changes
      const [next, cl] = await Promise.all([read(BRANCH), wait ? null : read(CLOUD_BRANCH).catch(e => { if (e.status === 404 && g === gen) noCloud = true; return null; })]);
      if (g !== gen) return; if (cl) cloud = cl;
      const was = shownState; snap = clean(merge(next, cloud)); error = ""; if (running() && notice === T("cloud_nopick")) notice = ""; shownState = `${snap.pcAt}|${cloud && cloud.at}|${online()}|${!!running()}`;  // the computer can go quiet without a new snapshot
      const changed = shownState !== was;
      const r = snap.run, mine = pending && r && r.id === pending.id;
      if (mine && pending.phase === "sent") pending.phase = "seen";
      if (mine && r.finishedAt) {
        if (pending.kind === "sms") { const l = (item("vonage") || {lights: []}).lights.find(x => x.real); smsNote = l && l.s === "ok" ? {ok: true, text: T("sms_ok")} : {ok: false, text: `${T("sms_fail")}${l && l.t ? ": " + l.t : ""}`}; }
        else { const bad = snap.items.filter(i => r.ids.includes(i.id) && i.state === "fail"); ctx.toast(bad.length ? `✕ ${bad.map(i => name(i.id)).join(", ")}` : `${T("done_ok")} ✓`); }
        pending = null;
      }
      if (changed) refresh();
      daily();
    } catch (e) {
      if (g !== gen) return;
      if (!snap) { error = e.status === 404 ? T("nodata") : String(e.message || e); paint(); }
    } finally { polling = false; }
    if (pending && pending.phase === "sent" && Date.now() - pending.at > (pending.cloud ? CLOUD_PICKUP_MS : PICKUP_MS)) { notice = T(pending.cloud ? "cloud_nopick" : "nopick"); pending = null; refresh(); }
    if (pending && Date.now() - pending.at > (pending.cloud ? CLOUD_RUN_MAX_MS : RUN_MAX_MS)) { pending = null; refresh(); }
  }
  function schedule() {
    clearTimeout(timer); if (!ctx) return;
    const fast = pending || running(), slow = fast && fast.cloud;
    timer = setTimeout(async () => { if (document.visibilityState === "visible" && (visible || fast)) await pull(); schedule(); }, fast ? (slow ? 5000 : 2500) : 60000);
  }
  async function request(kind, ids, to) {
    if (pending || running()) return;
    notice = ""; const id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, "0")).join("");
    pending = {id, kind, ids: ids || (kind === "sms" ? ["vonage"] : null), at: Date.now(), phase: "sent", cloud: kind === "sms" ? !!(snap.sms && snap.sms.cloud) : !noCloud};  // an SMS number is locked with the key of the one that sends it
    refresh(); schedule();
    // After a sign-out this request must stop: it may not be written with the next person's key.
    const g = gen, by = ctx.actor(), c = ctx, alive = () => { if (g !== gen) throw new Error("signed out"); };
    try {
      if (pending.cloud) { await c.gh(`repos/${REPO}/actions/workflows/${CLOUD_FLOW}/dispatches`, {method: "POST", body: {ref: "main", inputs: {kind, ids: (ids || []).join(), request: id, by: String(by || ""), to: to || ""}}}); return; }
      await c.ensureData(); alive();
      for (let k = 0; ; k++) {
        const cur = await c.readData(REQUEST, null); alive();
        try { await c.writeData(REQUEST, {id, at: new Date().toISOString(), by, kind, ids: ids || null, ...(to ? {to} : {})}, cur.sha, `HQ web panel: service ${kind}`); break; }
        catch (e) { alive(); if (k >= 3 || ![409, 422].includes(e.status)) throw e; }
      }
    } catch (e) { if (g !== gen) return; pending = null; notice = `${T("failed")}: ${String(e.message || e).slice(0, 160)}`; refresh(); }
  }
  async function sendSms(raw) {
    const n = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(n)) { smsNote = {ok: false, text: T("bad_number")}; sheet(); return; }
    smsNote = null; const g = gen, box0 = smsBox(); if (!box0) return;
    const key = await crypto.subtle.importKey("jwk", box0.jwk, {name: "RSA-OAEP", hash: "SHA-256"}, false, ["encrypt"]);
    const box = new Uint8Array(await crypto.subtle.encrypt({name: "RSA-OAEP"}, key, new TextEncoder().encode("1" + n)));
    if (g !== gen) return;
    await request("sms", null, btoa(String.fromCharCode(...box)));
  }

  // ---------- events ----------
  document.addEventListener("click", e => {
    if (!ctx || !e.target.closest) return;
    const hit = (a) => e.target.closest(`[${a}]`); let el;
    if (hit("data-svc-close")) dialog().close();
    else if (hit("data-svc-test")) request("test", null);
    else if ((el = hit("data-svc-one"))) request("test", [el.dataset.svcOne]);
    else if ((el = hit("data-svc-open"))) { openDate = null; openId = el.dataset.svcOpen; smsNote = null; sheet(); }
    else if ((el = hit("data-svc-date"))) { openId = null; openDate = Number(el.dataset.svcDate); sheet(); }
    else if ((el = hit("data-svc-pt"))) { month = el.dataset.svcPt; paint(); }
    else if ((el = hit("data-svc-mstep"))) { const m = payData().months, i = m.findIndex(x => x.m === month) + Number(el.dataset.svcMstep); if (m[i]) { month = m[i].m; paint(); } }
  });
  document.addEventListener("keydown", e => { const p = e.target.closest && e.target.closest("[data-svc-pt]"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); month = p.dataset.svcPt; paint(); } });
  document.addEventListener("change", e => {
    if (e.target.matches("[data-svc-month]")) { month = e.target.value; paint(); }
    if (e.target.matches("[data-svc-local]")) { localStorage.setItem(LOCAL_KEY, e.target.checked ? "1" : "0"); sheet(); }
  });
  document.addEventListener("submit", e => { if (e.target.matches("[data-svc-sms]")) { e.preventDefault(); sendSms(e.target.querySelector("[data-svc-phone]").value).catch(x => { smsNote = {ok: false, text: String(x.message || x)}; sheet(); }); } });
  document.addEventListener("toggle", e => { if (e.target.matches && e.target.matches("details.svc-table")) tableOpen = e.target.open; }, true);
  const tip = (e) => {
    const box = root && root.querySelector(".svc-tip"); if (!box) return;
    const pt = e.target.closest && e.target.closest("[data-svc-pt]"), sl = e.target.closest && e.target.closest("[data-tip]");
    if (!pt && !sl) { box.hidden = true; return; }
    if (sl) box.textContent = sl.dataset.tip;
    else { const m = payData().months.find(x => x.m === pt.dataset.svcPt); box.innerHTML = `<b>${esc(monthName(m.m, true))}</b>${splitOf(m.list).map(p => `<span><i class="sw h${HUE[p.id] || 0}"></i>${esc(BRAND[p.id])}<em>${cash(p.v, "CAD")}</em></span>`).join("") || `<span>${esc(T("nothing"))}</span>`}`; }
    box.hidden = false; const w = box.offsetWidth;
    box.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, e.clientX - w / 2))}px`; box.style.top = `${Math.max(6, e.clientY - box.offsetHeight - 16)}px`;
  };
  document.addEventListener("pointermove", e => { if (e.pointerType === "mouse") tip(e); });
  window.addEventListener("resize", () => { if (visible) drawLine(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && visible) pull().then(schedule); });

  window.HQ_SERVICES = {
    shell: () => `<div class="svc" id="services" data-svc-root></div>`,
    // Called after every repaint of the panel: the page element is new each time, the state lives here.
    mount(c, isOpen) {
      ctx = c; root = document.querySelector("[data-svc-root]");
      const was = visible; visible = isOpen; paint();
      if (!snap || (isOpen && !was)) pull().then(schedule); else if (!timer) schedule();
    },
    shown(isOpen) { const was = visible; visible = isOpen; if (isOpen && (!was || painted !== section())) paint(); if (isOpen && !was) pull().then(schedule); },
    tabs, section,
    names: (id) => (GROUPS.find(x => x[0] === GROUP_TAB[id]) || ["", []])[1].map(name),  // for the slides (guide.js)
    reset() { gen++; clearTimeout(timer); timer = null; const d = document.getElementById("svc-sheet"); if (d) d.remove(); ctx = null; root = null; snap = null; cloud = null; noCloud = false; shownState = ""; pending = null; month = null; openId = null; openDate = null; notice = ""; visible = false; },
    badge() { if (!snap) return {count: "…"}; const n = (s) => snap.items.filter(i => i.state === s).length, bad = n("fail"); return {count: bad || `${n("ok")}/${snap.items.length}`, alarm: bad > 0, live: !!running()}; },
    // Shared with pages.js (pages moved from the admin panel): same look, same numbers, same agent.
    kit: {esc, num, cash, ago, lamp, logo, loc},
    known: () => !!snap, online, publicKey: () => snap && snap.sms && snap.sms.jwk, link: (id) => { const it = item(id); return it ? href(it, "account") : ""; },
    poke: () => { if (!visible) pull(); },
    _test: {clean, merge, set: (s) => { snap = s; }, dateList, payData, splitOf},
  };
})();
