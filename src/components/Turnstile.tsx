// Cloudflare Turnstile for the chat's lead (www-frontend's LeadForm check):
// with VITE_TURNSTILE_SITE_KEY set (deploy.sh), the widget runs and the backend
// checks its token when TURNSTILE_SECRET is set. A token is single-use, so a
// new `round` renders a fresh widget after a failed send.
import { useEffect, useRef } from 'react';

export const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: { sitekey: string; callback: (t: string) => void; 'expired-callback': () => void }) => string;
      remove: (id: string) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;
function load(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ||= new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true });
    s.onload = () => resolve();
    s.onerror = () => { scriptPromise = null; reject(new Error('The check could not load')); };
    document.head.append(s);
  });
  return scriptPromise;
}

export default function Turnstile({ round, onToken }: { round: number; onToken: (t: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    if (!TURNSTILE_KEY || !ref.current) return undefined;
    let id: string | null = null;
    let cancelled = false;
    load().then(() => {
      if (cancelled || !ref.current || !window.turnstile) return;
      id = window.turnstile.render(ref.current, { sitekey: TURNSTILE_KEY, callback: t => cb.current(t), 'expired-callback': () => cb.current('') });
    }).catch(() => { /* the server tells if the check is needed */ });
    return () => {
      cancelled = true;
      if (id && window.turnstile) window.turnstile.remove(id);
      cb.current('');
    };
  }, [round]);
  return TURNSTILE_KEY ? <div ref={ref} style={{ marginTop: 10 }} /> : null;
}
