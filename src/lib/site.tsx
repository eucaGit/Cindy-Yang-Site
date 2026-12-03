// The site's content, loaded once for every page (the old site's loadJSON calls).
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { getSite, type SiteData } from './api';

interface SiteState { data: SiteData | null; error: string | null }
const Ctx = createContext<SiteState>({ data: null, error: null });

export function SiteProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SiteState>({ data: null, error: null });
  useEffect(() => {
    let live = true;
    getSite().then(data => live && setState({ data, error: null }), err => live && setState({ data: null, error: err.message }));
    return () => { live = false; };
  }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useSite = () => useContext(Ctx);

// The old reveal(): .reveal elements fade in when they scroll into view. Runs
// after each render, so sections that arrive with the data are caught too.
export function useReveal() {
  const io = useRef<IntersectionObserver | null>(null);
  useEffect(() => () => { io.current?.disconnect(); io.current = null; }, []);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
      return;
    }
    const obs = io.current ||= new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      e.target.classList.add('in');
    }), { threshold: 0.2 });
    // observing an element twice is a no-op, so every render may look again
    document.querySelectorAll('.reveal:not(.in)').forEach(el => obs.observe(el));
  });
}
