// The record's numbers count up when they come into view (the old reveal()'s data-count).
import { useEffect, useRef, useState } from 'react';

export default function Count({ to, dec = 0 }: { to: number; dec?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const f = (t: number) => {
        const p = Math.min((t - t0) / 2000, 1);
        setV(to * (1 - Math.pow(1 - p, 4)));
        if (p < 1) raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    };
    if (!('IntersectionObserver' in window)) { setV(to); return undefined; }
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      run();
    }, { threshold: 0.2 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <em ref={ref}>{v.toFixed(dec)}</em>;
}
