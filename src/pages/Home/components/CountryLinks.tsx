import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { getAllRegions } from "@/hooks/queries";
import { countryPath, type Lang } from "@/lib/seo";

/** Список стран обычными ссылками: по ним поисковики находят страницы стран (/ru/esim-thailand). */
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

  return (
    <section className="container py-10">
      <h2 className="text-[24px] font-bold text-[#0D141C]">{lang === "en" ? "eSIM by country" : "eSIM по странам"}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((r) => (
          <li key={r.id}>
            <Link to={countryPath(lang, r.slug)} className="text-[15px] text-[#4F7096] hover:text-main-blue hover:underline">
              eSIM {r.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
