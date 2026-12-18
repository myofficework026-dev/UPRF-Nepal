import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  formatPublicString,
  publicCategoryLabel,
  publicString,
  type PublicLang,
  type PublicStringKey,
} from '../i18n/publicStrings';

interface PublicLangContextValue {
  lang: PublicLang;
  setLang: (lang: PublicLang) => void;
  toggleLang: () => void;
  /** Translate a UI string key in the current public language. */
  tr: (key: PublicStringKey) => string;
  /** Translate a string with {placeholder} variables. */
  trVar: (
    key: PublicStringKey,
    vars: Record<string, string | number>
  ) => string;
  /** Label for a post category (news/notice/press_release/event). */
  trCategory: (category: string) => string;
}

const PublicLangContext = createContext<PublicLangContextValue | null>(null);

const STORAGE_KEY = 'uprfPublicLang';

export const PublicLangProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [lang, setLangState] = useState<PublicLang>(() => {
    if (typeof window === 'undefined') return 'ne';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' || saved === 'ne' ? saved : 'ne';
    } catch {
      return 'ne';
    }
  });

  const setLang = (next: PublicLang) => {
    setLangState(next);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable — language still applies for this session */
    }
  };

  const toggleLang = () => setLang(lang === 'ne' ? 'en' : 'ne');

  // <html lang> drives fonts (Devanagari vs Latin) and screen readers.
  useEffect(() => {
    document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';
  }, [lang]);

  const value = useMemo<PublicLangContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      tr: (key) => publicString(lang, key),
      trVar: (key, vars) => formatPublicString(lang, key, vars),
      trCategory: (category) => publicCategoryLabel(lang, category),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang]
  );

  return (
    <PublicLangContext.Provider value={value}>
      {children}
    </PublicLangContext.Provider>
  );
};

export function usePublicLang(): PublicLangContextValue {
  const ctx = useContext(PublicLangContext);
  if (!ctx) {
    throw new Error('usePublicLang must be used inside <PublicLangProvider>.');
  }
  return ctx;
}
