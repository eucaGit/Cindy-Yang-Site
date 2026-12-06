// Cindy Yang's site (doc/cindy-site.md C2). Default `/` is always English;
// `/zh/` is Chinese (`/ZH/` redirects to `/zh/`). Legacy paths still work.
import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import Home from './pages/Home';
import { BlogList, BlogPost } from './pages/Blog';
import { Footer, Nav } from './components/Chrome';
import { ADMIN_URL } from './lib/api';
import { langPath, useLang } from './lib/lang';
import { normalizeZhRedirect } from './lib/langPaths';

function OldBlog() {
  const [q] = useSearchParams();
  const slug = q.get('p');
  return <Navigate to={slug ? `/blog/${encodeURIComponent(slug)}` : '/blog'} replace />;
}

function Admin() {
  useEffect(() => { location.replace(ADMIN_URL); }, []);
  return null;
}

function NotFound() {
  const { lang, zh } = useLang();
  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        <h2>{zh ? '找不到这个页面。' : 'Page not found.'}</h2>
        <p className="lead" style={{ marginTop: 18 }}>
          <Link to={langPath('/', lang)} style={{ color: 'var(--gaea)' }}>{zh ? '回到首页' : 'Back to the home page'}</Link>
        </p>
      </main>
      <Footer home={false} />
    </>
  );
}

export default function App() {
  const { pathname, search, hash } = useLocation();
  const zhRedirect = normalizeZhRedirect(pathname, search, hash);

  useEffect(() => {
    if (pathname !== '/' && pathname !== '/zh' && pathname !== '/zh/') window.scrollTo(0, 0);
  }, [pathname]);

  if (zhRedirect) return <Navigate to={zhRedirect} replace />;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/index.html" element={<Navigate to="/" replace />} />
      <Route path="/blog" element={<BlogList />} />
      <Route path="/blog.html" element={<OldBlog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/zh" element={<Home />} />
      <Route path="/zh/" element={<Home />} />
      <Route path="/zh/blog" element={<BlogList />} />
      <Route path="/zh/blog/:slug" element={<BlogPost />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
