/**
 * SEO страниц стран: адреса вида /ru/esim-thailand, тексты и разметка.
 * Файл без зависимостей от приложения и только со стираемым синтаксисом TypeScript: его же
 * использует скрипт сборки scripts/prerender.mjs (Node 22+), чтобы статические страницы и React совпадали.
 */
export type Lang = "ru" | "en";
export const LANGS: Lang[] = ["ru", "en"];

export interface SeoRegion {
  id: number;
  name: string;
  iso_code?: string | null;
  min_price?: number | null;
}

export const slugify = (name: string): string =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Адреса строим по английскому названию. При совпадении второй получает код страны (или id). Порядок — по id, поэтому адреса стабильны. */
export function buildSlugMap(regionsEn: SeoRegion[]): Map<number, string> {
  const used = new Set<string>();
  const map = new Map<number, string>();
  for (const r of [...regionsEn].sort((a, b) => a.id - b.id)) {
    let slug = slugify(r.name);
    if (!slug) continue;
    if (used.has(slug)) slug = `${slug}-${(r.iso_code || String(r.id)).toLowerCase()}`;
    used.add(slug);
    map.set(r.id, slug);
  }
  return map;
}

export interface SeoGroup {
  id: number;
  name: string;
  regions?: unknown[] | null;
}

/**
 * Адреса пакетов на несколько стран (Европа, Азия, мир…) строятся так же, по английскому названию.
 * Группа из одной страны своей страницы не получает: её адрес — страница страны.
 * Если адрес занят страной или другой группой, добавляем «-region», затем id. Порядок по id, поэтому адреса стабильны.
 */
export function buildGroupSlugMap(groupsEn: SeoGroup[], takenBySlugs: Iterable<string>): Map<number, string> {
  const used = new Set<string>(takenBySlugs);
  const map = new Map<number, string>();
  for (const g of [...groupsEn].sort((a, b) => a.id - b.id)) {
    if ((g.regions?.length ?? 0) < 2) continue;
    const base = slugify(g.name);
    if (!base) continue;
    let slug = base;
    if (used.has(slug)) slug = `${base}-region`;
    if (used.has(slug)) slug = `${base}-${g.id}`;
    used.add(slug);
    map.set(g.id, slug);
  }
  return map;
}

/** Адрес со слешем на конце: именно так отдаёт каталог nginx (адрес без слеша перенаправляет на него), поэтому canonical, sitemap и ссылки совпадают. */
export const countryPath = (lang: Lang, slug: string) => `/${lang}/esim-${slug}/`;

export const destinationsPath = (lang: Lang) => `/${lang}/destinations/`;

export function destinationsTexts(lang: Lang) {
  if (lang === "en") {
    return {
      title: "eSIM destinations: countries and regions | JetSim",
      description: "Choose a destination for your travel eSIM: data plans for countries and regions, activation in 2 minutes, no roaming fees.",
      h1: "Choose a destination",
      sub: "Data plans for countries and regions: simple and secure internet around the world.",
      searchPh: "Search destination",
      countries: "Countries",
      regions: "Regions",
      empty: "Nothing found",
      from: "from",
      breadcrumbHome: "Home",
      breadcrumbSelf: "Destinations",
    };
  }
  return {
    title: "Направления eSIM: страны и регионы | JetSim",
    description: "Выберите направление для eSIM: пакеты данных для стран и регионов, активация за 2 минуты, без роуминга.",
    h1: "Выберите направление",
    sub: "Пакеты данных для стран и регионов: простой и безопасный интернет по всему миру.",
    searchPh: "Искать направление",
    countries: "Страны",
    regions: "Регионы",
    empty: "Ничего не найдено",
    from: "от",
    breadcrumbHome: "Главная",
    breadcrumbSelf: "Направления",
  };
}

const fmt = (n: number) => n.toLocaleString("ru-RU").replace(/[\u00a0\u202f]/g, " ");

/** Цены сайта — в рублях. */
export const CURRENCY = { code: "RUB", symbol: "₽" } as const;
export const money = (_lang: Lang, n: number) => `${fmt(n)} ${CURRENCY.symbol}`;

export interface FaqItem { q: string; a: string }

export function countryTexts(lang: Lang, name: string, minPrice?: number | null) {
  const from = minPrice && minPrice > 0 ? minPrice : null;
  if (lang === "en") {
    return {
      title: `eSIM ${name} — buy a travel eSIM online | JetSim`,
      description: `Buy an eSIM for ${name} online${from ? ` from ${fmt(from)} ₽` : ""}. Activate in 2 minutes, no roaming fees, pick the data and days you need. 24/7 support.`,
      h1: `eSIM for ${name}`,
      intro: `A JetSim eSIM gives you mobile internet in ${name} without roaming charges and without a physical SIM card. Choose a data plan, pay online and get the QR code by email within minutes.`,
      plansTitle: `Data plans for ${name}`,
      howTitle: "How to get connected",
      how: ["Choose a plan and pay online.", "Get the QR code by email and in your account.", "Scan it in your phone settings and turn on data roaming when you arrive."],
      faqTitle: "Frequently asked questions",
      faq: [
        { q: `Does an eSIM work in ${name}?`, a: `Yes. Install the JetSim eSIM before the trip and turn on data roaming for it when you arrive in ${name}. Your phone must support eSIM.` },
        { q: "How fast can I get the eSIM?", a: "The QR code arrives by email within minutes after payment and is always available in your JetSim account." },
        { q: "Can I keep my main number?", a: "Yes. The eSIM is a separate data line, so your regular SIM stays active for calls and messages." },
        { q: "What if I need more data?", a: "Buy another plan in your account at any time." },
      ] as FaqItem[],
      from: "from",
      gb: "GB",
      days: "days",
      badges: ["Activation in 2 minutes", "No roaming fees", "24/7 support"],
      fromLabel: "from",
      networkLabel: "4G/5G",
      emptyTitle: "No dedicated plans for this destination yet",
      emptyText: "Check multi-country packages: they work here too.",
      emptyCta: "View packages",
      regionalTitle: "Regional plans",
      globalTitle: "Global plans",
      breadcrumbHome: "Home",
    };
  }
  return {
    title: `eSIM ${name} — купить eSIM для путешествий | JetSim`,
    description: `Купить eSIM ${name} онлайн${from ? ` от ${fmt(from)} ₽` : ""}. Активация за 2 минуты, без роуминга, выберите нужный объём ГБ и срок. Поддержка 24/7.`,
    h1: `eSIM ${name}`,
    intro: `eSIM JetSim — мобильный интернет в поездке: ${name} без роуминговых сборов и без физической SIM-карты. Выберите пакет, оплатите онлайн и получите QR-код на почту за несколько минут.`,
    plansTitle: `Тарифы eSIM: ${name}`,
    howTitle: "Как подключиться",
    how: ["Выберите тариф и оплатите онлайн.", "Получите QR-код на почту и в личном кабинете.", "Отсканируйте его в настройках телефона и включите передачу данных в роуминге на месте."],
    faqTitle: "Частые вопросы",
    faq: [
      { q: `Работает ли eSIM: ${name}?`, a: `Да. Установите eSIM JetSim до поездки и включите для неё передачу данных в роуминге, когда прилетите. Телефон должен поддерживать eSIM.` },
      { q: "Как быстро я получу eSIM?", a: "QR-код приходит на почту через несколько минут после оплаты и всегда доступен в личном кабинете JetSim." },
      { q: "Сохранится ли мой основной номер?", a: "Да. eSIM — отдельная линия для интернета, обычная SIM остаётся для звонков и сообщений." },
      { q: "Что делать, если не хватило трафика?", a: "Докупите новый пакет в личном кабинете в любой момент." },
    ] as FaqItem[],
    from: "от",
    gb: "ГБ",
    days: "дн.",
    badges: ["Активация за 2 минуты", "Без роуминга", "Поддержка 24/7"],
    fromLabel: "от",
    networkLabel: "4G/5G",
    emptyTitle: "Для этого направления пока нет отдельных тарифов",
    emptyText: "Загляните в пакеты на несколько стран: они тоже работают здесь.",
    emptyCta: "Смотреть пакеты",
    regionalTitle: "Региональные тарифы",
    globalTitle: "Глобальные тарифы",
    breadcrumbHome: "Главная",
  };
}

export interface CountryPlan { gb: number; days: number; price: number }

/** Мета, ссылки на языковые версии и JSON-LD для страницы страны. */
export function buildCountrySeo(origin: string, lang: Lang, slug: string, name: string, minPrice: number | null | undefined, plans: CountryPlan[] = []) {
  const prices = plans.map((p) => p.price).filter((p) => p > 0);
  const low = prices.length ? Math.min(...prices) : minPrice && minPrice > 0 ? minPrice : null;
  const t = countryTexts(lang, name, low);
  const url = origin + countryPath(lang, slug);
  const alternates = [
    ...LANGS.map((l) => ({ hreflang: l, href: origin + countryPath(l, slug) })),
    { hreflang: "x-default", href: origin + countryPath("ru", slug) },
  ];
  const jsonLd: unknown[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t.breadcrumbHome, item: origin + "/" },
        { "@type": "ListItem", position: 2, name: t.h1, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  if (low) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Product",
      name: t.h1,
      description: t.description,
      brand: { "@type": "Brand", name: "JetSim" },
      offers: { "@type": "AggregateOffer", priceCurrency: CURRENCY.code, lowPrice: low, offerCount: Math.max(plans.length, 1), availability: "https://schema.org/InStock", url },
    });
  }
  return { ...t, url, canonical: url, alternates, jsonLd };
}
