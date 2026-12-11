import { Link } from "react-router-dom";
import { money, type Lang } from "@/lib/seo";
import type { Tariff } from "@/types/api";
import type { pickerCopy } from "./copy";

type Copy = ReturnType<typeof pickerCopy>;

const card = "rounded-[14px] bg-white p-4 shadow-[0px_4px_8.4px_0px_#AAAFB361]";
const minPrice = (list: Tariff[]) => (list.length ? Math.min(...list.map((t) => t.price_sell)) : null);

/** Пакеты на несколько стран: региональные и глобальные. Здесь они остаются доступными, не загромождая тарифы страны. */
export function MorePackages({ regional, global, regionId, lang, copy, empty }: { regional: Tariff[]; global: Tariff[]; regionId: number; lang: Lang; copy: Copy; empty: boolean }) {
  const items = [
    { key: "regional", title: copy.regional, price: minPrice(regional), count: regional.length },
    { key: "global", title: copy.global, price: minPrice(global), count: global.length },
  ].filter((i) => i.price !== null);
  if (!items.length) return null;
  return (
    <section>
      <h2 className="text-[22px] font-bold text-[#0D141C]">{empty ? copy.emptyTitle : copy.moreTitle}</h2>
      <p className="mt-1 text-[#4F7096]">{empty ? copy.emptySub : copy.moreSub}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((i) => (
          <Link key={i.key} to={`/tariffs/ids=${regionId}`} className={`${card} flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(25,120,229,0.5)]`}>
            <span className="text-[18px] font-semibold text-[#0D141C]">{i.title}</span>
            <span className="text-[16px] font-bold text-[#1978E5]">{copy.from} {money(lang, i.price!)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CountryExtras({ copy, dataOnly }: { copy: Copy; dataOnly: boolean }) {
  const know = [...(dataOnly ? [copy.dataOnly] : []), copy.support, copy.before];
  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="text-[22px] font-bold text-[#0D141C]">{copy.stepsTitle}</h2>
        <p className="mt-1 text-[#4F7096]">{copy.stepsSub}</p>
        <ol className="mt-4 grid gap-3 md:grid-cols-3">
          {copy.steps.map((s, i) => (
            <li key={s.t} className={`${card} flex gap-3`}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-main-blue text-sm font-bold text-white">{i + 1}</span>
              <span><b className="block text-[16px] text-[#0D141C]">{s.t}</b><span className="text-[15px] text-[#4F7096]">{s.d}</span></span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-[22px] font-bold text-[#0D141C]">{copy.knowTitle}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {know.map((k) => (
            <div key={k.t} className={card}><b className="block text-[16px] text-[#0D141C]">{k.t}</b><span className="text-[15px] text-[#4F7096]">{k.d}</span></div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[22px] font-bold text-[#0D141C]">{copy.benefitsTitle}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {copy.benefits.map((b) => (
            <div key={b.t} className={card}><b className="block text-[16px] text-[#0D141C]">{b.t}</b><span className="text-[15px] text-[#4F7096]">{b.d}</span></div>
          ))}
        </div>
      </section>
    </div>
  );
}
