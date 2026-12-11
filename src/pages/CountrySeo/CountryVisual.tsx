import { Clock, Headset, Signal, Wifi } from "lucide-react";
import { getImageUrl } from "@/config/imageUtils";

interface CountryVisualProps {
  name: string;
  flag?: string | null;
  /** Обложка страны (загружается в админке). Нет обложки: фон строится из флага. */
  cover?: string | null;
  priceText?: string | null;
  has5g: boolean;
  tiles: { price: string; network: string; activation: string; support: string };
}

/** Визуал страны слева от выбора пакета: фон страны, флаг с «сигнальными» кольцами и ключевые факты. */
export default function CountryVisual({ name, flag, cover, priceText, has5g, tiles }: CountryVisualProps) {
  const flagUrl = flag ? getImageUrl(flag) : "";
  const coverUrl = cover ? getImageUrl(cover) : "";
  return (
    <aside className="relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0B1F4D] p-6 text-white shadow-[0_28px_70px_-30px_rgba(11,31,77,0.85)] lg:sticky lg:top-24 lg:min-h-[620px] lg:p-8">
      {coverUrl ? (
        <img src={coverUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      ) : flagUrl ? (
        <img src={flagUrl} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full scale-[2.6] object-cover opacity-90 blur-[50px]" />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0B1F4D]/25 via-[#0B1F4D]/55 to-[#0B1F4D]/95" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.14] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />

      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[13px] font-semibold backdrop-blur"><Wifi className="h-3.5 w-3.5" />eSIM</span>
        <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[13px] font-semibold backdrop-blur">{has5g ? "4G / 5G" : "4G"}</span>
      </div>

      <div className="relative my-6 flex flex-col items-center text-center lg:my-10">
        <span aria-hidden="true" className="absolute top-[-22px] h-[150px] w-[150px] animate-ping rounded-full border border-white/25 [animation-duration:3.2s] lg:h-[190px] lg:w-[190px]" />
        <span aria-hidden="true" className="absolute top-[-52px] h-[210px] w-[210px] animate-ping rounded-full border border-white/15 [animation-duration:3.2s] [animation-delay:1.2s] lg:top-[-62px] lg:h-[250px] lg:w-[250px]" />
        {flagUrl && (
          <span className="relative grid h-[104px] w-[104px] place-items-center overflow-hidden rounded-full border-[4px] border-white bg-white shadow-[0_14px_36px_rgba(0,0,0,0.4)] lg:h-[130px] lg:w-[130px]">
            <img src={flagUrl} alt={name} className="h-full w-full object-cover" />
          </span>
        )}
        <div className="relative mt-6 text-[32px] font-extrabold leading-tight tracking-tight lg:text-[40px]">{name}</div>
        {priceText && <div className="relative mt-1 text-[18px] font-semibold text-white/90">{priceText}</div>}
      </div>

      <ul className="grid grid-cols-2 gap-2.5">
        {[
          { icon: <Signal className="h-4 w-4" />, text: tiles.network },
          { icon: <Clock className="h-4 w-4" />, text: tiles.activation },
          { icon: <Headset className="h-4 w-4" />, text: tiles.support },
          { icon: <Wifi className="h-4 w-4" />, text: tiles.price },
        ].map((t) => (
          <li key={t.text} className="flex items-center gap-2 rounded-[14px] border border-white/20 bg-white/10 px-3 py-2.5 text-[13px] font-medium leading-tight backdrop-blur">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15">{t.icon}</span>{t.text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
