// EN / 中文, as the old site's setLang/initLang (site.js): the choice is
// <html lang>, which site.css uses to show one of each <span data-l> pair,
// remembered in this browser. L(en, zh) picks a string for text built in code.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'zh';

function initial(): Lang {
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch { /* no storage */ }
  return navigator.language?.startsWith('zh') ? 'zh' : 'en';
}

interface LangCtx { lang: Lang; setLang: (l: Lang) => void; L: <T>(en: T, zh: T) => T; zh: boolean }
const Ctx = createContext<LangCtx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('lang', l); } catch { /* no storage */ }
  }, []);
  const value = useMemo<LangCtx>(() => ({ lang, setLang, zh: lang === 'zh', L: (en, zh) => (lang === 'zh' ? zh : en) }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLang outside LangProvider');
  return c;
}

// Both languages in the page, as the old markup had them (search engines read both).
export const T = ({ en, zh }: { en: ReactNode; zh: ReactNode }) => (
  <><span data-l="en">{en}</span><span data-l="zh">{zh}</span></>
);
