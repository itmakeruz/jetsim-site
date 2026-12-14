import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Loader from "@/components/Loader";
import { getImageUrl } from "@/config/imageUtils";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { useGroupSlugs } from "@/hooks/useGroupSlugs";
import { useSeoMeta } from "@/hooks/useSeoMeta";
import { getAllRegions, regionGroupsQuery } from "@/hooks/queries";
import { SITE_ORIGIN } from "@/lib/siteOrigin";
import { LANGS, countryPath, destinationsPath, destinationsTexts, money, type Lang } from "@/lib/seo";

/** Все направления: поиск, вкладки «Страны / Регионы», цена «от». Поиск выполняет сервер. */
export default function DestinationsPage({ lang }: { lang: Lang }) {
  const t = destinationsTexts(lang);
  const { i18n } = useTranslation();
  const [tab, setTab] = useState<"countries" | "regions">("countries");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  const slugs = useRegionSlugs();
  const groupSlugs = useGroupSlugs();
  const countries = useQuery({
    queryKey: ["dest-regions", i18n.language, term],
    queryFn: () => getAllRegions(term || null, 5000),
    placeholderData: keepPreviousData,
    enabled: tab === "countries",
  });
  const groups = useQuery({
    queryKey: ["dest-groups", i18n.language],
    queryFn: async () => {
      const [a, b] = await Promise.all([regionGroupsQuery("regional", 100, 1), regionGroupsQuery("global", 100, 1)]);
      return [...(a.data ?? []), ...(b.data ?? [])];
    },
    enabled: tab === "regions",
  });

  const seo = useMemo(() => {
    const url = SITE_ORIGIN + destinationsPath(lang);
    return {
      title: t.title,
      description: t.description,
      canonical: url,
      alternates: [
        ...LANGS.map((l) => ({ hreflang: l, href: SITE_ORIGIN + destinationsPath(l) })),
        { hreflang: "x-default", href: SITE_ORIGIN + destinationsPath("ru") },
      ],
      jsonLd: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: t.breadcrumbHome, item: SITE_ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: t.breadcrumbSelf, item: url },
      ] }],
    };
  }, [lang, t]);
  useSeoMeta(seo);

  const card = "flex items-center gap-3 rounded-[16px] border border-[#E8EDF2] bg-white px-4 py-3 shadow-[0px_4px_8.4px_0px_#AAAFB320] transition-all hover:-translate-y-0.5 hover:border-main-blue/45 hover:shadow-[0_14px_30px_-14px_rgba(25,120,229,0.5)]";

  return (
    <div className="container py-8">
      <nav aria-label="breadcrumb" className="text-[14px] text-[#4F7096]"><Link to="/" className="hover:underline">{t.breadcrumbHome}</Link> › <span>{t.breadcrumbSelf}</span></nav>
      <div className="mx-auto mt-6 max-w-[760px] text-center">
        <h1 className="text-[30px] font-extrabold text-[#0D141C] md:text-[42px]">{t.h1}</h1>
        <p className="mt-2 text-[16px] text-[#4F7096]">{t.sub}</p>
        <div role="tablist" className="mt-5 inline-flex rounded-full border border-[#E8EDF2] bg-[#F6F8FB] p-1">
          {(["countries", "regions"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
              className={`rounded-full px-6 py-2 text-[15px] font-semibold ${tab === k ? "bg-[#112D6C] text-white" : "text-[#4F7096]"}`}>{k === "countries" ? t.countries : t.regions}</button>
          ))}
        </div>
        {tab === "countries" && (
          <label className="mt-5 flex items-center gap-3 rounded-full border border-[#E8EDF2] bg-white px-5 py-3 shadow-sm">
            <Search className="h-5 w-5 text-[#4F7096]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPh} className="w-full bg-transparent text-[16px] outline-none" />
          </label>
        )}
      </div>

      <div className="mt-8">
        {tab === "countries" ? (
          countries.isLoading ? <Loader /> : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(countries.data?.data ?? []).map((r) => {
                const slug = slugs.data?.get(r.id);
                const price = (r as { min_price?: number }).min_price;
                if (!slug) return null;
                return (
                  <li key={r.id}>
                    <Link to={countryPath(lang, slug)} className={card}>
                      {r.image && <img src={getImageUrl(r.image)} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-full object-cover" />}
                      <span className="min-w-0 flex-1"><b className="block truncate text-[16px] text-[#0D141C]">{r.name}</b>{price ? <span className="text-[14px] text-[#4F7096]">{t.from} {money(lang, price)}</span> : null}</span>
                    </Link>
                  </li>
                );
              })}
              {!countries.isFetching && !(countries.data?.data ?? []).length && <li className="col-span-full py-10 text-center text-[#4F7096]">{t.empty}</li>}
            </ul>
          )
        ) : groups.isLoading ? <Loader /> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(groups.data ?? []).map((g) => (
              <li key={g.id}>
                <Link to={groupSlugs.data?.get(g.id) ? countryPath(lang, groupSlugs.data.get(g.id)!) : `/tariffs/${g.id}`} className={card}>
                  {g.image && <img src={getImageUrl(g.image)} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-full object-cover" />}
                  <span className="min-w-0 flex-1"><b className="block truncate text-[16px] text-[#0D141C]">{g.name}</b>{g.min_price ? <span className="text-[14px] text-[#4F7096]">{t.from} {money(lang, g.min_price)}</span> : null}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
