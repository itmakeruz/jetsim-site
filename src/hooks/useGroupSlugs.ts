import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { buildGroupSlugMap, buildSlugMap, type SeoGroup, type SeoRegion } from "@/lib/seo";

const publicApi = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 15000 });

/** Адреса пакетов на несколько стран: /ru/esim-europe/. Считаются по английским названиям вместе со странами, чтобы адреса не пересекались. */
export function useGroupSlugs() {
  return useQuery({
    queryKey: ["group-slugs"],
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      const headers = { lang: "en" };
      const [regions, groups] = await Promise.all([
        publicApi.get<{ data: SeoRegion[] }>("/region", { params: { size: 5000 }, headers }),
        publicApi.get<{ data: SeoGroup[] }>("/region-group", { params: { size: 200, page: 1 }, headers }),
      ]);
      return buildGroupSlugMap(groups.data.data ?? [], buildSlugMap(regions.data.data ?? []).values());
    },
  });
}
