// Статические SEO-страницы стран: dist/<lang>/esim-<slug>/index.html + sitemap.xml.
// Запускается после vite build. Каждая страница — копия dist/index.html с нужными title/description/canonical/hreflang/JSON-LD
// и текстом внутри #root (React при загрузке заменяет его живой страницей). Источник данных — публичный API сайта.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const origin = (process.env.SITE_ORIGIN || "https://jetsim.ru").replace(/\/+$/, "");
const api = (process.env.VITE_API_URL || process.env.PRERENDER_API_URL || "https://api.jetsim.ru").replace(/\/+$/, "");

let seo;
try {
  seo = await import("../src/lib/seo.ts");
} catch (e) {
  console.warn(`[prerender] нужен Node 22.18+ (поддержка .ts без флагов): ${e.message}. SEO-страницы не созданы.`);
  process.exit(0);
}
const { LANGS, buildSlugMap, buildGroupSlugMap, buildCountrySeo, countryPath, money, destinationsPath, destinationsTexts } = seo;
const { countryContent } = await import("../src/pages/CountrySeo/countryContent.ts");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const get = async (path, lang) => {
  const res = await fetch(api + path, { headers: { lang }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};

async function pool(items, size, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n]); }
  }));
  return out;
}

const template = await readFile(join(dist, "index.html"), "utf8");

let regionsByLang;
try {
  regionsByLang = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await get("/region?size=5000", l)).data ?? []])));
} catch (e) {
  console.warn(`[prerender] не удалось получить список стран: ${e.message}. SEO-страницы не созданы.`);
  process.exit(0);
}
const slugs = buildSlugMap(regionsByLang.en);

// Пакеты на несколько стран (Европа, Азия, весь мир): свои страницы, адреса считаются вместе со странами
let groupsByLang = Object.fromEntries(LANGS.map((l) => [l, []]));
try {
  groupsByLang = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await get("/region-group?size=200&page=1", l)).data ?? []])));
} catch (e) {
  console.warn(`[prerender] не удалось получить пакеты на несколько стран: ${e.message}. Их страницы не созданы.`);
}
const groupSlugs = buildGroupSlugMap(groupsByLang.en, slugs.values());

function page(lang, region, plans, slug = slugs.get(region.id)) {
  const s = buildCountrySeo(origin, lang, slug, region.name, region.min_price, plans);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(s.title)}</title>`);
  html = html.replace(/<meta\s+name="title"[\s\S]*?\/>/, `<meta name="title" content="${esc(s.title)}" />`);
  html = html.replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(s.description)}" />`);
  html = html.replace(/<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${esc(s.canonical)}" />`);
  html = html.replace(/<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${esc(s.title)}" />`);
  html = html.replace(/<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${esc(s.description)}" />`);
  html = html.replace(/<link\s+rel="canonical"[^>]*\/?>/, `<link rel="canonical" href="${esc(s.canonical)}" />`);
  html = html.replace(/\s*<link\s+rel="alternate"\s+hreflang[^>]*\/?>/g, "");
  const head =
    s.alternates.map((a) => `    <link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}" />`).join("\n") +
    "\n" + s.jsonLd.map((j) => `    <script type="application/ld+json" data-seo="page">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n");
  html = html.replace("</head>", `${head}\n  </head>`);
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
  const unlimited = lang === "en" ? "∞ Unlimited" : "∞ Безлимит";
  const list = plans.map((p) => `<li>${p.gb >= 999 ? unlimited : `${p.gb} ${s.gb}`} · ${p.days} ${s.days} — ${money(lang, p.price)}</li>`).join("");
  const body = `<main style="max-width:860px;margin:0 auto;padding:24px;font-family:Arial,sans-serif">
<h1>${esc(s.h1)}</h1><p>${esc(s.intro)}</p>
${list ? `<h2>${esc(s.plansTitle)}</h2><ul>${list}</ul>` : ""}
<h2>${esc(s.howTitle)}</h2><ol>${s.how.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>
<h2>${esc(s.faqTitle)}</h2>${s.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
${(countryContent(lang, slug, region.name) || []).map((c) => `<h2>${esc(c.q)}</h2><p>${esc(c.a)}</p>`).join("")}
<p><a href="/">${esc(s.breadcrumbHome)}</a></p></main>`;
  html = html.replace(/<div id="root">\s*<\/div>/, `<div id="root">${body}</div>`);
  return { html, path: countryPath(lang, slug) };
}

async function plansFor(id, lang) {
  try {
    const t = (await get(`/region-group/plans/id?ids=${id}`, lang)).data?.tariffs ?? {};
    return [...(t.local ?? [])]
      .filter((x) => x.quantity_internet > 0)
      .map((x) => ({ gb: x.quantity_internet, days: x.validity_period, price: x.price_sell }))
      .sort((a, b) => a.gb - b.gb || a.price - b.price)
      .slice(0, 12);
  } catch {
    return [];
  }
}

async function groupPlansFor(id, lang) {
  try {
    const t = (await get(`/region-group/plans/${id}?type=group`, lang)).data?.tariffs ?? {};
    return [...(t.local ?? []), ...(t.regional ?? []), ...(t.global ?? [])]
      .filter((x) => x.quantity_internet > 0)
      .map((x) => ({ gb: x.quantity_internet, days: x.validity_period, price: x.price_sell }))
      .sort((a, b) => a.gb - b.gb || a.price - b.price)
      .slice(0, 12);
  } catch {
    return [];
  }
}

const jobs = LANGS.flatMap((lang) => regionsByLang[lang].filter((r) => slugs.has(r.id)).map((region) => ({ lang, region })));
const groupJobs = LANGS.flatMap((lang) => groupsByLang[lang].filter((g) => groupSlugs.has(g.id)).map((region) => ({ lang, region })));
let written = 0;
const withPlans = new Set();
const listed = Object.fromEntries(LANGS.map((l) => [l, []]));
await pool(jobs, 6, async ({ lang, region }) => {
  const plans = await plansFor(region.id, lang);
  // Страница без тарифов страны — пустая; поисковикам её не отдаём (в приложении она всё равно открывается)
  if (!plans.length) return;
  withPlans.add(slugs.get(region.id));
  listed[lang].push({ slug: slugs.get(region.id), name: region.name, price: Math.min(...plans.map((p) => p.price)) });
  const { html, path } = page(lang, region, plans);
  const file = join(dist, path, "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  written++;
});

const listedGroups = Object.fromEntries(LANGS.map((l) => [l, []]));
await pool(groupJobs, 6, async ({ lang, region }) => {
  const plans = await groupPlansFor(region.id, lang);
  if (!plans.length) return;
  const slug = groupSlugs.get(region.id);
  withPlans.add(slug);
  listedGroups[lang].push({ slug, name: region.name, price: Math.min(...plans.map((p) => p.price)) });
  const { html, path } = page(lang, region, plans, slug);
  const file = join(dist, path, "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  written++;
});

// Страницы «Направления»: список ссылок на страны с тарифами
for (const lang of LANGS) {
  const t = destinationsTexts(lang);
  const url = origin + destinationsPath(lang);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(t.title)}</title>`);
  html = html.replace(/<meta\s+name="title"[\s\S]*?\/>/, `<meta name="title" content="${esc(t.title)}" />`);
  html = html.replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(t.description)}" />`);
  html = html.replace(/<link\s+rel="canonical"[^>]*\/?>/, `<link rel="canonical" href="${esc(url)}" />`);
  html = html.replace(/\s*<link\s+rel="alternate"\s+hreflang[^>]*\/?>/g, "");
  html = html.replace("</head>", `${LANGS.map((l) => `    <link rel="alternate" hreflang="${l}" href="${esc(origin + destinationsPath(l))}" />`).join("\n")}\n    <link rel="alternate" hreflang="x-default" href="${esc(origin + destinationsPath("ru"))}" />\n  </head>`);
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
  const items = [...listed[lang], ...listedGroups[lang]].sort((a, b) => a.name.localeCompare(b.name, lang)).map((x) => `<li><a href="${countryPath(lang, x.slug)}">eSIM ${esc(x.name)} — ${t.from} ${money(lang, x.price)}</a></li>`).join("");
  html = html.replace(/<div id="root">\s*<\/div>/, `<div id="root"><main style="max-width:860px;margin:0 auto;padding:24px;font-family:Arial,sans-serif"><h1>${esc(t.h1)}</h1><p>${esc(t.sub)}</p><ul>${items}</ul><p><a href="/">${esc(t.breadcrumbHome)}</a></p></main></div>`);
  const file = join(dist, destinationsPath(lang), "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

// sitemap.xml: главная, основные страницы и все страны на двух языках со ссылками на языковые версии
const staticPages = ["/", "/how", "/faq", "/about"];
const destUrls = LANGS.map((lang) => `<url><loc>${origin}${destinationsPath(lang)}</loc>${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${origin}${destinationsPath(l)}"/>`).join("")}<xhtml:link rel="alternate" hreflang="x-default" href="${origin}${destinationsPath("ru")}"/></url>`);
const urls = [
  ...staticPages.map((p) => `<url><loc>${origin}${p}</loc></url>`),
  ...destUrls,
  ...[...withPlans].flatMap((slug) =>
    LANGS.map((lang) => `<url><loc>${origin}${countryPath(lang, slug)}</loc>${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${origin}${countryPath(l, slug)}"/>`).join("")}<xhtml:link rel="alternate" hreflang="x-default" href="${origin}${countryPath("ru", slug)}"/></url>`)),
];
await writeFile(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`);
console.log(`[prerender] страниц стран: ${written}, sitemap.xml: ${urls.length} адресов`);
