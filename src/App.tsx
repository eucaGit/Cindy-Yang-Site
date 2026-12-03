// Cindy Yang's site (doc/cindy-site.md C2). The old static site's addresses
// still work: /index.html, /blog.html?p=slug and /admin/ (now G-Force's admin).
import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import Home from './pages/Home';
import { BlogList, BlogPost } from './pages/Blog';
import { Footer, Nav } from './components/Chrome';
import { ADMIN_URL } from './lib/api';
import { useLang } from './lib/lang';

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
  const { zh } = useLang();
  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        <h2>{zh ? '找不到这个页面。' : 'Page not found.'}</h2>
        <p className="lead" style={{ marginTop: 18 }}><Link to="/" style={{ color: 'var(--gaea)' }}>{zh ? '回到首页' : 'Back to the home page'}</Link></p>
      </main>
      <Footer home={false} />
    </>
  );
}

export default function App() {
  const { pathname } = useLocation();
  // a new page starts at the top (the home page scrolls to its #section itself)
  useEffect(() => { if (pathname !== '/') window.scrollTo(0, 0); }, [pathname]);
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/index.html" element={<Navigate to="/" replace />} />
      <Route path="/blog" element={<BlogList />} />
      <Route path="/blog.html" element={<OldBlog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
