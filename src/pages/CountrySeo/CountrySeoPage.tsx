import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import Loader from "@/components/Loader";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { useSeoMeta } from "@/hooks/useSeoMeta";
import { getAllRegions, tariffsByRegionIdsQuery } from "@/hooks/queries";
import { COUNTRY_PAGE_SECTIONS } from "@/lib/features";
import { SITE_ORIGIN } from "@/lib/siteOrigin";
import { buildCountrySeo, countryPath, destinationsPath, destinationsTexts, money, type CountryPlan, type Lang } from "@/lib/seo";
import Error404 from "@/pages/404/Error404";
import { matchInstallNotices } from "@/pages/Tariffs/components/SingleRegionHead";
import CountryVisual from "./CountryVisual";
import { countryContent } from "./countryContent";
import DestinationsPage from "./DestinationsPage";
import { CountryExtras, MorePackages } from "./CountryExtras";
import { pickerCopy } from "./copy";
import PlanPicker from "./PlanPicker";

/** Страница страны для поиска: /ru/esim-thailand/. Шапка с фоном страны, тарифы этой страны, как подключиться и вопросы-ответы. */
function CountryPage() {
  const { lang, page } = useParams<{ lang: string; page: string }>();
  const valid = (lang === "ru" || lang === "en") && /^esim-.+/.test(page ?? "");
  const slug = valid ? page!.slice(5) : "";
  const { i18n, t } = useTranslation();

  useEffect(() => {
    if (valid && i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [valid, lang, i18n]);

  const slugs = useRegionSlugs();
  const regions = useQuery({ queryKey: ["regions", i18n.language], queryFn: () => getAllRegions(null, 5000), enabled: valid });
  const region = useMemo(() => {
    if (!slugs.data) return undefined;
    return regions.data?.data?.find((r) => slugs.data.get(r.id) === slug);
  }, [slugs.data, regions.data, slug]);

  // Тарифы страны (тот же ключ кэша, что у страницы /tariffs/ids=…)
  const tariffs = useQuery({
    queryKey: ["tariffs", `ids=${region?.id}`, null, i18n.language],
    queryFn: () => tariffsByRegionIdsQuery(String(region!.id)),
    enabled: Boolean(region),
  });
  const all = tariffs.data?.data?.tariffs;
  const local = COUNTRY_PAGE_SECTIONS.local ? all?.local ?? [] : [];
  const regional = all?.regional ?? [];
  const global = all?.global ?? [];
  const plans: CountryPlan[] = local.map((x) => ({ gb: x.quantity_internet, days: x.validity_period, price: x.price_sell }));

  const seo = useMemo(
    () => (valid && region ? buildCountrySeo(SITE_ORIGIN, lang as Lang, slug, region.name, (region as { min_price?: number }).min_price, plans) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [valid, region, lang, slug, tariffs.data]
  );
  useSeoMeta(seo);

  if (!valid) return <Error404 />;
  if (slugs.isLoading || regions.isLoading) return <div className="container py-8"><Loader /></div>;
  if (!region || !seo) return <Error404 />;

  const low = plans.length ? Math.min(...plans.map((x) => x.price)) : null;
  const notices = matchInstallNotices([region] as never, all as never);
  const copy = pickerCopy(lang as Lang, region.name);
  const cover = (region as { cover_image?: string | null }).cover_image;

  const dt = destinationsTexts(lang as Lang);
  const content = countryContent(lang as string, slug, region.name);

  return (
    <>
      <div className="container pt-5">
        <nav aria-label="breadcrumb" className="text-[14px] text-[#4F7096]">
          <Link to="/" className="hover:underline">{seo.breadcrumbHome}</Link> › <Link to={destinationsPath(lang as Lang)} className="hover:underline">{dt.breadcrumbSelf}</Link> › <span className="text-[#0D141C]">{region.name}</span>
        </nav>

        <div className="mt-4 grid items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-8">
          <CountryVisual
            name={region.name}
            flag={region.image}
            cover={cover}
            priceText={low ? `${seo.fromLabel} ${money(lang as Lang, low)}` : null}
            has5g={local.some((x) => x.is_5g)}
            tiles={{ network: local.some((x) => x.is_5g) ? "4G / 5G" : "4G", activation: seo.badges[0], price: seo.badges[1], support: seo.badges[2] }}
          />
          <div className="flex min-w-0 flex-col gap-5">
            <header>
              <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-[#0D141C] md:text-[40px]">{seo.h1}</h1>
              <p className="mt-2 max-w-[680px] text-[16px] leading-relaxed text-[#4F7096]">{seo.intro}</p>
            </header>
            {notices.length > 0 && (
              <div role="note" className="rounded-[12px] border border-[#F0B429] bg-[#FFF8E6] p-4">
                <h3 className="text-base font-semibold text-[#8A5A00]">{t("install_notice.title")}</h3>
                <ul className="mt-1 flex flex-col gap-1">
                  {notices.map((n) => <li key={n} className="text-sm leading-snug text-[#5C3D00] md:text-base">{t(`install_notice.${n}`)}</li>)}
                </ul>
              </div>
            )}
            {tariffs.isLoading ? <Loader /> : local.length > 0 ? (
              <PlanPicker key={region.id} tariffs={local} lang={lang as Lang} copy={copy} />
            ) : (
              <MorePackages regional={regional} global={global} regionId={region.id} lang={lang as Lang} copy={copy} empty />
            )}
          </div>
        </div>
      </div>

      <div className="container flex flex-col gap-10 py-10">
        {!tariffs.isLoading && local.length > 0 && <MorePackages regional={regional} global={global} regionId={region.id} lang={lang as Lang} copy={copy} empty={false} />}
        <CountryExtras copy={copy} dataOnly={!local.some((x) => (x as { includes_minutes?: boolean; includes_sms?: boolean }).includes_minutes || (x as { includes_sms?: boolean }).includes_sms)} />
        {content && (
          <section>
            <h2 className="text-[22px] font-bold text-[#0D141C]">{region.name}: {lang === "ru" ? "о поездке и интернете" : "travel and data"}</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {content.map((c) => (
                <article key={c.q} className="rounded-[14px] bg-white p-5 shadow-[0px_4px_8.4px_0px_#AAAFB361]">
                  <h3 className="text-[17px] font-semibold text-[#0D141C]">{c.q}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4F7096]">{c.a}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      <section className="container pb-12">
        <h2 className="text-[22px] font-bold text-[#0D141C]">{seo.faqTitle}</h2>
        <div className="mt-3 space-y-3">
          {seo.faq.map((f) => (
            <details key={f.q} className="group rounded-[14px] bg-white p-4 shadow-[0px_4px_8.4px_0px_#AAAFB361]">
              <summary className="cursor-pointer list-none text-[17px] font-semibold text-[#0D141C]">{f.q}</summary>
              <p className="mt-2 text-[16px] text-[#4F7096]">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8"><Link to="/" className="text-main-blue underline">{seo.breadcrumbHome}</Link> · <Link to={countryPath(lang as Lang, slug)} className="text-main-blue underline">{seo.h1}</Link></p>
      </section>
    </>
  );
}

/** /:lang/destinations/ — все направления; /:lang/esim-<страна>/ — страница страны. */
export default function SeoPage() {
  const { lang, page } = useParams<{ lang: string; page: string }>();
  if ((lang === "ru" || lang === "en") && page === "destinations") return <DestinationsPage lang={lang} />;
  return <CountryPage />;
}
