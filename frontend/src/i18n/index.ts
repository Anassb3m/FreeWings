import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';

export const supportedLocales = ['en', 'fr', 'ar', 'es'] as const;
export type SupportedLocale = typeof supportedLocales[number];

export const localeLabels: Record<SupportedLocale, string> = {
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
  es: 'Español',
};

export const rtlLocales: SupportedLocale[] = ['ar'];

const storedLocale = localStorage.getItem('freewings_locale') as SupportedLocale | null;
const browserLocale = navigator.language?.slice(0, 2) as SupportedLocale | undefined;
const initialLocale = storedLocale && supportedLocales.includes(storedLocale)
  ? storedLocale
  : browserLocale && supportedLocales.includes(browserLocale)
    ? browserLocale
    : 'en';

const localeLoaders: Record<SupportedLocale, () => Promise<Record<string, unknown>>> = {
  en: () => Promise.resolve(en),
  fr: () => import('./locales/fr.json').then((module) => module.default),
  ar: () => import('./locales/ar.json').then((module) => module.default),
  es: () => import('./locales/es.json').then((module) => module.default),
};

export const loadLocaleResources = async (locale: SupportedLocale) => {
  if (i18n.hasResourceBundle(locale, 'translation')) {
    return;
  }

  const resources = await localeLoaders[locale]();
  i18n.addResourceBundle(locale, 'translation', resources, true, true);
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
    },
    lng: initialLocale,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    returnNull: false,
  });

export default i18n;
