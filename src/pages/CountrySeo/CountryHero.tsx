import { getImageUrl } from "@/config/imageUtils";

interface CountryHeroProps {
  name: string;
  title: string;
  intro: string;
  /** Флаг страны (иконка региона) */
  flag?: string | null;
  /** Обложка страны: если загружена в админке, служит фоном; иначе фон строится из флага */
  cover?: string | null;
  priceText?: string | null;
  badges: string[];
}

/** Шапка страницы страны: фон страны, флаг, заголовок и главные преимущества. */
export default function CountryHero({ name, title, intro, flag, cover, priceText, badges }: CountryHeroProps) {
  const flagUrl = flag ? getImageUrl(flag) : "";
  const coverUrl = cover ? getImageUrl(cover) : "";
  return (
    <section className="relative isolate overflow-hidden rounded-[24px] bg-[#0B1F4D] text-white shadow-[0_24px_60px_-28px_rgba(11,31,77,0.8)]">
      {coverUrl ? (
        <img src={coverUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      ) : flagUrl ? (
        // Обложки нет: увеличенный и размытый флаг даёт фон в цветах страны
        <img src={flagUrl} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full scale-[2.4] object-cover opacity-80 blur-[46px]" />
      ) : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B1F4D]/95 via-[#0B1F4D]/70 to-[#0B1F4D]/20" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />

      <div className="flex min-h-[260px] flex-col justify-end gap-5 p-6 md:min-h-[340px] md:p-10">
        <div className="flex items-center gap-4">
          {flagUrl && (
            <span className="grid h-[64px] w-[64px] shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-white/90 bg-white shadow-lg md:h-[84px] md:w-[84px]">
              <img src={flagUrl} alt={name} className="h-full w-full object-cover" />
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-[30px] font-extrabold leading-tight tracking-tight md:text-[48px]">{title}</h1>
            {priceText && <p className="mt-1 text-[18px] font-semibold text-white/90 md:text-[22px]">{priceText}</p>}
          </div>
        </div>
        <p className="max-w-[640px] text-[15px] leading-relaxed text-white/85 md:text-[17px]">{intro}</p>
        <ul className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <li key={b} className="rounded-full border border-white/25 bg-white/12 px-3.5 py-1.5 text-[13px] font-medium backdrop-blur md:text-[14px]">{b}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
