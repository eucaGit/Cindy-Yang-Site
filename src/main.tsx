import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { LangProvider } from './lib/lang';
import { SiteProvider } from './lib/site';
import { ChatProvider } from './components/Chat';
import './site.css';

// With a custom domain (VITE_CINDY_DOMAIN, set by deploy.sh from CINDY_SITE_URL),
// Firebase's own addresses send visitors there, except a preview (?preview, once
// per tab) to check the site before the domain moves. Without one, the site
// simply lives at https://gaea-cindy.web.app.
const DOMAIN = import.meta.env.VITE_CINDY_DOMAIN;
if (DOMAIN && /\.(web\.app|firebaseapp\.com)$/.test(location.hostname)) {
  let preview = false;
  try {
    if (/[?&]preview\b/.test(location.search)) sessionStorage.setItem('cindyPreview', '1');
    preview = Boolean(sessionStorage.getItem('cindyPreview'));
  } catch { /* no storage: no preview */ }
  if (!preview) location.replace(DOMAIN.replace(/\/$/, '') + location.pathname + location.search + location.hash);
}

// After a deploy, an open tab asks for page files that no longer exist: load
// the new version (once per minute at most, so a real outage can't loop).
window.addEventListener('vite:preloadError', event => {
  let last = 0;
  try { last = Number(sessionStorage.getItem('cindyReloadedAt') || 0); } catch { /* no storage */ }
  if (Date.now() - last < 60000) return;
  event.preventDefault();
  try { sessionStorage.setItem('cindyReloadedAt', String(Date.now())); } catch { /* no storage */ }
  window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <SiteProvider>
          <ChatProvider>
            <App />
          </ChatProvider>
        </SiteProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
);
