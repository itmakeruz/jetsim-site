import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { buildSlugMap, type SeoRegion } from "@/lib/seo";

const publicApi = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 15000 });

/** Адреса стран строятся по английским названиям, поэтому список всегда грузим на английском (публичный запрос, без входа). */
export function useRegionSlugs() {
  return useQuery({
    queryKey: ["region-slugs"],
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      const { data } = await publicApi.get<{ data: SeoRegion[] }>("/region", { params: { size: 5000 }, headers: { lang: "en" } });
      return buildSlugMap(data.data ?? []);
    },
  });
}
