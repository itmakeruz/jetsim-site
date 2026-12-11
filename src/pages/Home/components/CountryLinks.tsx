import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { getAllRegions } from "@/hooks/queries";
import { countryPath, destinationsPath, type Lang } from "@/lib/seo";

/**
 * Внизу главной: кнопка на страницу «Направления» и свёрнутый полный список стран обычными ссылками.
 * Свёрнутый список остаётся в HTML, поэтому поисковики находят по нему страницы стран.
 */
export default function CountryLinks() {
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language === "en" ? "en" : "ru";
  const slugs = useRegionSlugs();
  const regions = useQuery({ queryKey: ["regions", i18n.language], queryFn: () => getAllRegions(null, 5000) });
  const items = (regions.data?.data ?? [])
    .map((r) => ({ id: r.id, name: r.name, slug: slugs.data?.get(r.id) }))
    .filter((r): r is { id: number; name: string; slug: string } => Boolean(r.slug))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  if (!items.length) return null;
  const ru = lang === "ru";

  return (
    <section className="container py-10">
      <Link to={destinationsPath(lang)} className="group flex items-center justify-between gap-4 rounded-[18px] bg-[#112D6C] px-6 py-5 text-white shadow-[0_18px_40px_-22px_rgba(17,45,108,0.9)] transition-transform hover:-translate-y-0.5">
        <span>
          <b className="block text-[20px] md:text-[24px]">{ru ? "Все направления" : "All destinations"}</b>
          <span className="text-[14px] text-white/80 md:text-[16px]">{ru ? `${items.length} стран и регионов: найдите свою страну` : `${items.length} countries and regions: find yours`}</span>
        </span>
        <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" />
      </Link>
      <details className="mt-4 rounded-[14px] border border-[#E8EDF2] bg-white px-5 py-3">
        <summary className="cursor-pointer text-[15px] font-semibold text-[#4F7096]">{ru ? "Показать список стран" : "Show all countries"}</summary>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((r) => (
            <li key={r.id}><Link to={countryPath(lang, r.slug)} className="text-[14px] text-[#4F7096] hover:text-main-blue hover:underline">eSIM {r.name}</Link></li>
          ))}
        </ul>
      </details>
    </section>
  );
}
