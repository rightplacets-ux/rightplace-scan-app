import {
  createContext,
  useCallback,
  useContext,
  createElement,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Lang } from '@/types';
import { t } from '@/services/i18n';

const LANG_KEY = 'rp_lang_v1';

function getStoredLanguage(): Lang {
  return localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en';
}

function applyLanguage(lang: Lang) {
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('rtl', lang === 'ar');
  document.title = t('documentTitle', lang);
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('documentDescription', lang));
}

export function initializeLanguageDocument() {
  applyLanguage(getStoredLanguage());
}

interface LanguageContextValue {
  lang: Lang;
  setLanguage: (lang: Lang) => void;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getStoredLanguage);

  useEffect(() => {
    applyLanguage(lang);
  }, [lang]);

  const setLanguage = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem(LANG_KEY, next);
    applyLanguage(next);
  }, []);

  const value = useMemo(
    () => ({ lang, setLanguage, isRTL: lang === 'ar' }),
    [lang, setLanguage]
  );

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider.');
  return context;
}
