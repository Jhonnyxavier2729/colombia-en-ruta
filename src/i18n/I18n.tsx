import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import uiEs from './ui.es.json';
import uiEn from './ui.en.json';
import uiPt from './ui.pt.json';
import contentEn from './content.en.json';
import contentPt from './content.pt.json';
import { photos } from '../photoCredits';
import type { Region, Tour, TourPhotoId } from '../data/catalog';

export const languages = [
  { code: 'es', label: 'ES', name: 'Español', htmlLang: 'es-CO' },
  { code: 'en', label: 'EN', name: 'English', htmlLang: 'en' },
  { code: 'pt', label: 'PT', name: 'Português', htmlLang: 'pt-BR' },
] as const;
export type Lang = (typeof languages)[number]['code'];
export type UiKey = keyof typeof uiEs;

type TourText = { title?: string; location?: string; description?: string; duration?: string; priceNote?: string; stops?: string[] };
type Content = {
  categories: Record<string, string>;
  regions: Record<string, { name: string; blurb: string }>;
  tours: Record<string, TourText>;
  photos: Record<string, { caption: string; alt: string }>;
};

const ui: Record<Lang, Record<UiKey, string>> = { es: uiEs, en: uiEn, pt: uiPt };
const content: Partial<Record<Lang, Content>> = { en: contentEn, pt: contentPt };
// v2: English became the default, so choices saved before that start over.
const STORAGE_KEY = 'colombia-en-ruta:lang:v2';

function isLang(value: unknown): value is Lang {
  return languages.some(({ code }) => code === value);
}

/** The visitor's saved choice, otherwise English. */
export function detectLanguage(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch { /* storage unavailable */ }
  return 'en';
}

function fill(template: string, vars?: Record<string, string | number>) {
  return vars ? template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : template;
}

function createTranslator(lang: Lang) {
  const strings = ui[lang];
  const local = content[lang];
  const t = (key: UiKey, vars?: Record<string, string | number>) => fill(strings[key] || uiEs[key], vars);
  return {
    lang,
    t,
    count: (count: number, one: UiKey, many: UiKey) => t(count === 1 ? one : many, { count }),
    category: (name: string) => local?.categories[name] ?? name,
    region: (region: Region) => ({ ...region, ...local?.regions[region.id] }),
    photo: (id: string) => {
      const base = photos[id as TourPhotoId];
      return { ...base, ...local?.photos[id] };
    },
    tour: (tour: Tour) => {
      const text = local?.tours[tour.id] ?? {};
      return {
        title: text.title ?? tour.title,
        location: text.location ?? tour.location,
        description: text.description ?? tour.description,
        duration: text.duration ?? tour.duration,
        priceNote: text.priceNote ?? ('priceNote' in tour ? tour.priceNote : undefined),
        stops: text.stops ?? tour.stops,
        category: local?.categories[tour.category] ?? tour.category,
      };
    },
  };
}

export type Translator = ReturnType<typeof createTranslator> & { setLang: (lang: Lang) => void };
const I18nContext = createContext<Translator | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLanguage);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable */ }
  }, []);

  const value = useMemo(() => ({ ...createTranslator(lang), setLang }), [lang, setLang]);

  useEffect(() => {
    const meta = languages.find(({ code }) => code === lang)!;
    document.documentElement.lang = meta.htmlLang;
    document.title = value.t('meta.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', value.t('meta.description'));
  }, [lang, value]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Translator {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
