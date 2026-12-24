import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import zhCN from './locales/zh-CN';

export type SupportedLocale = 'en' | 'zh-CN';

export const LANG_STORAGE_KEY = 'vyos-ui-lang';

function isSupportedLocale(value: string | null): value is SupportedLocale {
  return value === 'en' || value === 'zh-CN';
}

function detectInitialLocale(): SupportedLocale {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (isSupportedLocale(saved)) return saved;
  const browserLang = window.navigator.language.toLowerCase();
  return browserLang.startsWith('zh') ? 'zh-CN' : 'en';
}

const initialLocale = detectInitialLocale();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    'zh-CN': { translation: zhCN },
  },
  lng: initialLocale,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLocale;
}

i18n.on('languageChanged', (lng) => {
  if (isSupportedLocale(lng)) {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, lng);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lng;
    }
  }
});

export function changeLanguage(lng: SupportedLocale): void {
  void i18n.changeLanguage(lng);
}

export function normalizeLocale(lng?: string): SupportedLocale {
  return lng && lng.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

export default i18n;
