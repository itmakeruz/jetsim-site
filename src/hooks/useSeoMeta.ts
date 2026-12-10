import { useEffect } from "react";

interface SeoMeta {
  title?: string;
  description?: string;
  canonical: string;
  alternates?: { hreflang: string; href: string }[];
  jsonLd?: unknown[];
}

const ensure = (selector: string, create: () => HTMLElement) => {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
};

const meta = (attr: "name" | "property", key: string) =>
  ensure(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement("meta");
    m.setAttribute(attr, key);
    return m;
  });

/** Заголовок, описание, canonical, языковые версии и JSON-LD для страницы. При уходе со страницы возвращает прежние значения. */
export function useSeoMeta(seo: SeoMeta | null) {
  useEffect(() => {
    if (!seo) return;
    const prevTitle = document.title;
    const touched: { el: HTMLElement; attr: string; prev: string | null }[] = [];
    const setAttr = (el: HTMLElement, attr: string, value: string) => {
      touched.push({ el, attr, prev: el.getAttribute(attr) });
      el.setAttribute(attr, value);
    };

    if (seo.title) {
      document.title = seo.title;
      setAttr(meta("property", "og:title"), "content", seo.title);
    }
    if (seo.description) {
      setAttr(meta("name", "description"), "content", seo.description);
      setAttr(meta("property", "og:description"), "content", seo.description);
    }
    setAttr(meta("property", "og:url"), "content", seo.canonical);
    setAttr(
      ensure('link[rel="canonical"]', () => {
        const l = document.createElement("link");
        l.rel = "canonical";
        return l;
      }),
      "href",
      seo.canonical
    );

    // Языковые версии страницы: прежние (для главной) убираем и возвращаем при уходе
    const oldAlternates = seo.alternates ? [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')] : [];
    oldAlternates.forEach((l) => l.remove());
    const added = (seo.alternates ?? []).map((a) => {
      const l = document.createElement("link");
      l.rel = "alternate";
      l.hreflang = a.hreflang;
      l.href = a.href;
      document.head.appendChild(l);
      return l;
    });

    let ld: HTMLScriptElement | null = null;
    if (seo.jsonLd) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.dataset.seo = "page";
      ld.text = JSON.stringify(seo.jsonLd);
      // Статическая страница от сборки уже содержит свою разметку: заменяем её, чтобы не было дублей
      document.head.querySelectorAll('script[type="application/ld+json"][data-seo]').forEach((s) => s.remove());
      document.head.appendChild(ld);
    }

    return () => {
      if (seo.title) document.title = prevTitle;
      touched.reverse().forEach(({ el, attr, prev }) => (prev === null ? el.removeAttribute(attr) : el.setAttribute(attr, prev)));
      added.forEach((l) => l.remove());
      oldAlternates.forEach((l) => document.head.appendChild(l));
      ld?.remove();
    };
  }, [seo]);
}
