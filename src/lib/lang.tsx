// URL-driven EN / 中文: `/` is always EN, `/zh/` is ZH. Switching navigates
// between corresponding EN and `/zh/...` URLs so search engines index both.
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { langFromPath, langPath, swapLangPath, type Lang } from './langPaths';

export { langFromPath, langPath, swapLangPath, type Lang };

interface LangCtx { lang: Lang; setLang: (l: Lang) => void; L: <T>(en: T, zh: T) => T; zh: boolean }
const Ctx = createContext<LangCtx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const lang = langFromPath(pathname);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((next: Lang) => {
    const dest = swapLangPath(pathname, next, search, hash);
    if (dest !== `${pathname}${search}${hash}`) navigate(dest);
  }, [pathname, search, hash, navigate]);

  const value = useMemo<LangCtx>(() => ({
    lang,
    setLang,
    zh: lang === 'zh',
    L: (en, zh) => (lang === 'zh' ? zh : en),
  }), [lang, setLang]);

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
