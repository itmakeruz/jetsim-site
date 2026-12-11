/**
 * Какие разделы тарифов показывать на странице страны (/ru/esim-…/).
 * Региональные и глобальные пакеты пока скрыты. Чтобы вернуть раздел, поставьте true.
 */
export const COUNTRY_PAGE_SECTIONS = { local: true, regional: false, global: false } as const;
