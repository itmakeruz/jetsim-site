import { Minus, Plus, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CURRENCY, money, type Lang } from "@/lib/seo";
import { isUnlimitedTariff, splitTariffs } from "@/lib/tariffKind";
import { APP_ROUTES } from "@/router/path";
import { useTariffStore } from "@/store/tariffStore";
import type { Tariff } from "@/types/api";
import ESIMSupportModal from "@/pages/Tariffs/components/ESIMSupportModal";
import type { pickerCopy } from "./copy";

type Copy = ReturnType<typeof pickerCopy>;

/** «1 день», «3 дня», «7 дней» / "1 day", "7 days" */
const dayLabel = (lang: Lang, n: number) => {
  if (lang === "en") return `${n} ${n === 1 ? "day" : "days"}`;
  const m10 = n % 10, m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? "день" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "дня" : "дней"}`;
};

const round = (n: number) => ((CURRENCY.code as string) === "USD" ? Math.round(n * 100) / 100 : Math.round(n));

/** Выбор пакета: вкладки «Стандарт / Безлимит», карточки с выбором, количество eSIM и одна кнопка «Продолжить». */
export default function PlanPicker({ tariffs, lang, copy }: { tariffs: Tariff[]; lang: Lang; copy: Copy }) {
  const { limited, unlimited } = useMemo(() => splitTariffs(tariffs), [tariffs]);
  const [tab, setTab] = useState<"standard" | "unlimited">(limited.length ? "standard" : "unlimited");
  const tabList = tab === "standard" ? limited : unlimited;
  // Срок: пакетов много, поэтому сначала выбираем срок, ниже видны только пакеты с этим сроком
  const dayOptions = useMemo(() => [...new Set(tabList.map((t) => t.validity_period))].sort((a, b) => a - b), [tabList]);
  const [daysPicked, setDaysPicked] = useState<number | null>(null);
  const days = daysPicked !== null && dayOptions.includes(daysPicked) ? daysPicked : [...tabList].sort((a, b) => a.price_sell - b.price_sell)[0]?.validity_period;
  const list = useMemo(() => tabList.filter((t) => t.validity_period === days).sort((a, b) => a.quantity_internet - b.quantity_internet || a.price_sell - b.price_sell), [tabList, days]);
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { selectedTariffs, increaseQuantity, decreaseQuantity } = useTariffStore();

  // Если выбранного пакета нет на текущей вкладке, выбираем первый (самый дешёвый)
  const selected = list.find((t) => t.id === pickedId) ?? list[0];
  const total = selected ? selected.price_sell * qty : 0;

  const proceed = async () => {
    if (!selected) return;
    setConfirmOpen(false);
    setBusy(true);
    try {
      // В корзине должно оказаться ровно выбранное количество этого пакета
      let have = selectedTariffs.find((t) => t.id === selected.id)?.quantity ?? 0;
      while (have < qty) { await increaseQuantity(selected); have++; }
      while (have > qty) { await decreaseQuantity(selected); have--; }
      navigate(APP_ROUTES.PAYMENT);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[20px] bg-white p-5 shadow-[0px_4px_8.4px_0px_#AAAFB361] md:p-7">
      <h2 className="text-[22px] font-bold text-[#0D141C] md:text-[26px]">{copy.choose}</h2>

      {limited.length > 0 && unlimited.length > 0 && (
        <div role="tablist" className="mt-4 inline-flex rounded-full border border-[#E8EDF2] bg-[#F6F8FB] p-1">
          {(["standard", "unlimited"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
              className={`rounded-full px-5 py-2 text-[15px] font-semibold transition-colors ${tab === k ? "bg-[#112D6C] text-white" : "text-[#4F7096] hover:text-[#112D6C]"}`}>
              {k === "standard" ? copy.standard : copy.unlimited}
            </button>
          ))}
        </div>
      )}

      {dayOptions.length > 1 && (
        <div className="mt-5">
          <div className="text-[14px] font-semibold text-[#4F7096]">{copy.validity}</div>
          {dayOptions.length <= 6 ? (
            <div role="radiogroup" aria-label={copy.validity} className="mt-2 flex flex-wrap gap-2">
              {dayOptions.map((d) => (
                <button key={d} type="button" role="radio" aria-checked={d === days} onClick={() => setDaysPicked(d)}
                  className={`rounded-full border-2 px-4 py-2 text-[15px] font-semibold transition-colors ${d === days ? "border-[#1978E5] bg-[#1978E5] text-white shadow-[0_8px_18px_-10px_rgba(25,120,229,0.9)]" : "border-[#E8EDF2] bg-white text-[#0D141C] hover:border-[#1978E5]/50"}`}>
                  {dayLabel(lang, d)}
                </button>
              ))}
            </div>
          ) : (
            <select value={days} onChange={(e) => setDaysPicked(Number(e.target.value))} aria-label={copy.validity}
              className="mt-2 w-full rounded-[12px] border-2 border-[#E8EDF2] bg-white px-4 py-3 text-[16px] font-semibold text-[#0D141C] outline-none focus:border-[#1978E5] sm:w-[260px]">
              {dayOptions.map((d) => <option key={d} value={d}>{dayLabel(lang, d)}</option>)}
            </select>
          )}
        </div>
      )}

      <div role="radiogroup" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {list.map((t) => {
          const on = selected?.id === t.id;
          const unl = isUnlimitedTariff(t);
          const sub = unl ? t.price_sell / Math.max(t.validity_period, 1) : t.price_sell / Math.max(t.quantity_internet, 1);
          return (
            <label key={t.id} className={`cursor-pointer rounded-[14px] border-2 p-4 transition-all ${on ? "border-[#1978E5] bg-[#1978E5]/[0.06] shadow-[0_10px_24px_-14px_rgba(25,120,229,0.7)]" : "border-[#E8EDF2] hover:border-[#1978E5]/45"}`}>
              <input type="radio" name="plan" className="sr-only" checked={on} onChange={() => setPickedId(t.id)} />
              <div className="flex items-start justify-between gap-2">
                <span className="text-[20px] font-extrabold leading-tight text-[#0D141C]">{unl ? copy.unlimitedLabel : `${t.quantity_internet} ${copy.gb}`}</span>
                <span className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-[#1978E5]" : "border-[#B8C4D6]"}`}>{on && <span className="h-2.5 w-2.5 rounded-full bg-[#1978E5]" />}</span>
              </div>
              <div className="mt-0.5 text-[14px] text-[#4F7096]">{t.validity_period} {copy.days}</div>
              <div className="mt-3 text-[20px] font-bold text-[#1978E5]">{money(lang, t.price_sell)}</div>
              <span className="mt-2 inline-block rounded-md bg-[#F1F5FB] px-2 py-0.5 text-[12px] font-medium text-[#4F7096]">≈ {money(lang, round(sub))}{unl ? copy.perDay : copy.perGb}</span>
            </label>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E8EDF2] pt-5">
        <div className="min-w-0">
          <div className="text-[16px] font-semibold leading-tight text-[#0D141C]">{copy.qtyTitle}</div>
          <div className="text-[13px] text-[#4F7096]">{copy.qtyHint}</div>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1 rounded-[12px] border border-[#E8EDF2] px-1.5 py-1 sm:gap-3 sm:px-2">
          <button type="button" aria-label="−" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-9 w-9 place-items-center rounded-lg text-[#1978E5] hover:bg-[#1978E5]/10 disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <span className="min-w-7 text-center text-[17px] font-bold">{qty}</span>
          <button type="button" aria-label="+" disabled={qty >= 10} onClick={() => setQty((q) => Math.min(10, q + 1))} className="grid h-9 w-9 place-items-center rounded-lg text-[#1978E5] hover:bg-[#1978E5]/10 disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </div>
      </div>

      <button type="button" disabled={!selected || busy} onClick={() => setConfirmOpen(true)}
        className="mt-5 flex w-full items-center justify-between gap-3 rounded-[12px] bg-[#112D6C] px-5 py-4 text-[17px] font-bold sm:px-6 sm:text-[18px] text-white transition-colors hover:bg-[#0d2457] disabled:opacity-50">
        <span>{copy.cont}</span>
        <span className="text-right leading-tight"><span className="block text-[12px] font-medium text-white/70 sm:inline sm:text-[inherit] sm:font-bold sm:text-white">{copy.total}:</span> <span className="whitespace-nowrap">{money(lang, total)}</span></span>
      </button>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#4F7096]">
        <Link to="/faq" className="underline hover:text-[#112D6C]">{copy.compat}</Link>
        <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#17B650]" />{copy.secure}</span>
      </div>

      <ESIMSupportModal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={proceed} />
    </section>
  );
}
