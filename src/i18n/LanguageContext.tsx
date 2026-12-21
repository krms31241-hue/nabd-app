import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  LOCALE_MAP,
  LOCALE_STORAGE_KEY,
  resolveInitialLocale,
  translate,
  type LocaleId,
  type LocaleMeta,
  type TranslationKey,
} from './translations';

interface LanguageContextValue {
  locale: LocaleId;
  meta: LocaleMeta;
  isRtl: boolean;
  setLocale: (next: LocaleId) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'ar',
  meta: LOCALE_MAP.ar,
  isRtl: true,
  setLocale: () => {},
  t: (key) => translate('ar', key),
});

function readStoredLocale(): LocaleId {
  if (typeof localStorage === 'undefined') return 'ar';
  try {
    return resolveInitialLocale(localStorage.getItem(LOCALE_STORAGE_KEY));
  } catch {
    return 'ar';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleId>(() => readStoredLocale());
  const meta = LOCALE_MAP[locale] ?? LOCALE_MAP.ar;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = meta.id;
      document.documentElement.dir = meta.dir;
    }
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, meta.id);
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [meta]);

  const setLocale = useCallback((next: LocaleId) => {
    setLocaleState(resolveInitialLocale(next));
  }, []);

  const t = useCallback((key: TranslationKey) => translate(locale, key), [locale]);

  const value = useMemo(
    () => ({
      locale,
      meta,
      isRtl: meta.dir === 'rtl',
      setLocale,
      t,
    }),
    [locale, meta, setLocale, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
