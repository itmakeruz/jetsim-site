import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import Loader from "@/components/Loader";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { useSeoMeta } from "@/hooks/useSeoMeta";
import { getAllRegions } from "@/hooks/queries";
import { buildCountrySeo, countryPath, type Lang } from "@/lib/seo";
import Error404 from "@/pages/404/Error404";
import Tariffs from "@/pages/Tariffs/Tariffs";

const ORIGIN = (import.meta.env.VITE_SITE_ORIGIN as string | undefined) || "https://jetsim.ru";

/** Страница страны для поиска: /ru/esim-thailand. Тарифы — те же, что на /tariffs/ids=…, плюс текст и вопросы-ответы. */
export default function CountrySeoPage() {
  const { lang, page } = useParams<{ lang: string; page: string }>();
  const valid = (lang === "ru" || lang === "en") && /^esim-.+/.test(page ?? "");
  const slug = valid ? page!.slice(5) : "";
  const { i18n } = useTranslation();

  useEffect(() => {
    if (valid && i18n.language !== lang) void i18n.changeLanguage(lang);
  }, [valid, lang, i18n]);

  const slugs = useRegionSlugs();
  const regions = useQuery({ queryKey: ["regions", i18n.language], queryFn: () => getAllRegions(null, 5000), enabled: valid });

  const region = useMemo(() => {
    if (!slugs.data) return undefined;
    return regions.data?.data?.find((r) => slugs.data.get(r.id) === slug);
  }, [slugs.data, regions.data, slug]);

  const seo = useMemo(
    () => (valid && region ? buildCountrySeo(ORIGIN, lang as Lang, slug, region.name, (region as { min_price?: number }).min_price) : null),
    [valid, region, lang, slug]
  );
  useSeoMeta(seo);

  if (!valid) return <Error404 />;
  if (slugs.isLoading || regions.isLoading) return <div className="container py-8"><Loader /></div>;
  if (!region || !seo) return <Error404 />;

  return (
    <>
      <div className="container pt-8">
        <h1 className="text-[28px] font-bold text-[#0D141C] md:text-[36px]">{seo.h1}</h1>
        <p className="mt-3 max-w-[820px] text-[16px] leading-relaxed text-[#4F7096]">{seo.intro}</p>
      </div>
      <Tariffs idOverride={`ids=${region.id}`} />
      <section className="container pb-12">
        <h2 className="text-[22px] font-bold text-[#0D141C]">{seo.howTitle}</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-[16px] text-[#4F7096]">
          {seo.how.map((s) => <li key={s}>{s}</li>)}
        </ol>
        <h2 className="mt-8 text-[22px] font-bold text-[#0D141C]">{seo.faqTitle}</h2>
        <div className="mt-3 space-y-4">
          {seo.faq.map((f) => (
            <div key={f.q}>
              <h3 className="text-[17px] font-semibold text-[#0D141C]">{f.q}</h3>
              <p className="mt-1 text-[16px] text-[#4F7096]">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-8"><Link to={`/${lang}`} className="text-main-blue underline">{seo.breadcrumbHome}</Link> · <Link to={countryPath(lang as Lang, slug)} className="text-main-blue underline">{seo.h1}</Link></p>
      </section>
    </>
  );
}
