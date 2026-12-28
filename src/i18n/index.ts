import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import zhCN from './locales/zh-CN';

export type SupportedLocale = 'en' | 'zh-CN';
export type LanguagePreference = 'auto' | SupportedLocale;

export const LANG_STORAGE_KEY = 'vyos-ui-lang';

function isSupportedLocale(value: string | null): value is SupportedLocale {
  return value === 'en' || value === 'zh-CN';
}

function isLanguagePreference(value: string | null): value is LanguagePreference {
  return value === 'auto' || isSupportedLocale(value);
}

function detectBrowserLocale(): SupportedLocale {
  if (typeof window === 'undefined') return 'en';
  const browserLang = window.navigator.language.toLowerCase();
  return browserLang.startsWith('zh') ? 'zh-CN' : 'en';
}

function getInitialPreference(): LanguagePreference {
  if (typeof window === 'undefined') return 'auto';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (isLanguagePreference(saved)) return saved;
  return 'auto';
}

function resolveLocale(pref: LanguagePreference): SupportedLocale {
  return pref === 'auto' ? detectBrowserLocale() : pref;
}

let currentPreference: LanguagePreference = getInitialPreference();
const preferenceListeners = new Set<() => void>();

function notifyPreferenceListeners(): void {
  for (const listener of preferenceListeners) {
    listener();
  }
}

export function getLanguagePreference(): LanguagePreference {
  return currentPreference;
}

export function subscribeLanguagePreference(listener: () => void): () => void {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

export function setLanguagePreference(pref: LanguagePreference): void {
  currentPreference = pref;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LANG_STORAGE_KEY, pref);
  }
  notifyPreferenceListeners();
  void i18n.changeLanguage(resolveLocale(pref));
}

const initialLocale = resolveLocale(currentPreference);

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
  if (isSupportedLocale(lng) && typeof document !== 'undefined') {
    document.documentElement.lang = lng;
  }
});

if (typeof window !== 'undefined') {
  window.addEventListener('languagechange', () => {
    if (currentPreference === 'auto') {
      void i18n.changeLanguage(detectBrowserLocale());
    }
  });
}

export function changeLanguage(lng: SupportedLocale): void {
  setLanguagePreference(lng);
}

export function normalizeLocale(lng?: string): SupportedLocale {
  return lng && lng.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

export default i18n;
