import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Loader from "../../components/Loader";
import SingleRegionHead from "./components/SingleRegionHead";
import TariffSection from "./components/TariffSection";
import TariffBottomBar from "./components/TariffBottomBar";
import { tariffsQuery, tariffsByRegionIdsQuery } from "../../hooks/queries";
import { useTranslation } from "react-i18next";
import { useTariffStore } from "@/store/tariffStore";
import { useEffect } from "react";
import Empty from "@/pages/Empty/Empty";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { useGroupSlugs } from "@/hooks/useGroupSlugs";
import { useSeoMeta } from "@/hooks/useSeoMeta";
import { countryPath } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/siteOrigin";

/** idOverride — когда страница открыта по SEO-адресу страны (/ru/esim-…), а не по /tariffs/:id. */
function Tariffs({ idOverride }: { idOverride?: string } = {}) {
  const { i18n, t } = useTranslation();
  const params = useParams<{ id: string }>();
  const id = idOverride ?? params.id;
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get("type");
  const { selectedTariff, setSelectedTariff } = useTariffStore();

  const isRegionIds = id?.startsWith("ids=");
  const regionIds = isRegionIds ? id?.replace("ids=", "") : null;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["tariffs", id, typeParam, i18n.language],
    queryFn: () => {
      if (isRegionIds && regionIds) {
        return tariffsByRegionIdsQuery(regionIds);
      }
      return tariffsQuery(id!, typeParam || null);
    },
    enabled: !!id,
  });

  // Старый адрес /tariffs/… не должен считаться дублем: если тарифы одной страны, canonical ведёт на её страницу (/ru/esim-…/)
  // /tariffs/ids=<страна>: regions — сама страна. /tariffs/<группа>: regions — одна запись с id и именем самой группы, а страна видна только в тарифах.
  const slugs = useRegionSlugs();
  const groupSlugs = useGroupSlugs();
  const allTariffs = [...(data?.data?.tariffs?.local ?? []), ...(data?.data?.tariffs?.regional ?? []), ...(data?.data?.tariffs?.global ?? [])];
  const tariffRegions = new Set(allTariffs.flatMap((x) => (x.regions ?? []).map((r) => r.id)));
  let seoSlug: string | undefined;
  if (!idOverride && data) {
    if (isRegionIds) seoSlug = data.data.regions?.length === 1 ? slugs.data?.get(data.data.regions[0].id) : undefined;
    else seoSlug = groupSlugs.data?.get(Number(id)) ?? (tariffRegions.size === 1 ? slugs.data?.get([...tariffRegions][0]) : undefined);
  }
  useSeoMeta(seoSlug ? { canonical: SITE_ORIGIN + countryPath(i18n.language === "en" ? "en" : "ru", seoSlug) } : null);

  useEffect(() => {
    return () => {
      setSelectedTariff(null);
    };
  }, [setSelectedTariff]);
  if (isLoading) {
    return (
      <div className="container py-8">
        <Loader />
      </div>
    );
  }

  const region = data?.data?.regions;
  const tariffs = data?.data?.tariffs;
  if (isError) {
    return <Empty text={t("error.tariff_not_found")} />;
  }
  return (
    <div className={`container py-8 ${selectedTariff ? "pb-[150px]" : ""}`}>
      <SingleRegionHead regions={region as any} tariffs={tariffs as any} />
      <div className="flex flex-col gap-[40px]">
        <TariffSection
          title="Локальные тарифы"
          tariffs={tariffs?.local || []}
        />
        <TariffSection
          title="Региональные тарифы"
          tariffs={tariffs?.regional || []}
        />
        <TariffSection
          title="Глобальные тарифы"
          tariffs={tariffs?.global || []}
        />
      </div>
      {selectedTariff && <TariffBottomBar />}
    </div>
  );
}

export default Tariffs;
