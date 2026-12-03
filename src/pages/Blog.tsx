// The blog (blog.html): the list at /blog, a post at /blog/:slug (was blog.html?p=slug).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Footer, Nav } from '@/components/Chrome';
import { useLang } from '@/lib/lang';
import { useSite } from '@/lib/site';
import { getPost, type Post, type PostCard } from '@/lib/api';
import { asset, md } from '@/lib/format';

const pick = (p: PostCard | Post, k: 'title' | 'excerpt' | 'body', zh: boolean) => {
  const r = p as unknown as Record<string, string>;
  return zh ? (r[`${k}_zh`] || r[`${k}_en`] || '') : (r[`${k}_en`] || r[`${k}_zh`] || '');
};

function setMeta(title: string, description: string) {
  document.title = title;
  document.querySelector('meta[name=description]')?.setAttribute('content', description);
}

export function BlogList() {
  const { data, error } = useSite();
  const { zh } = useLang();
  useEffect(() => setMeta('Blog · Cindy Yang · Gaea Realty', 'Cindy Yang’s blog — growth, education, women’s empowerment, home improvement and selling a home in Silicon Valley.'), []);
  const P = data?.posts || [];
  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        <div className="eyebrow"><b>Blog</b> &nbsp;{zh ? '成长 · 教育 · 女性 · 房屋' : 'Growth · Education · Women · Homes'}</div>
        <h2 style={{ marginTop: 16 }}>{zh ? '写给想走得更远的人。' : 'Notes for people who want to go further.'}</h2>
        <div className="posts">
          {P.map(p => (
            <Link key={p.slug} className="post-card glass" to={`/blog/${encodeURIComponent(p.slug)}`}>
              {p.cover && <div className="cv" style={{ backgroundImage: `url('${asset(p.cover)}')` }} />}
              <div className="in"><div className="note">{p.date}</div><h3>{pick(p, 'title', zh)}</h3><p>{pick(p, 'excerpt', zh)}</p></div>
            </Link>
          ))}
          {data && !P.length && <p className="lead">{zh ? '即将更新。' : 'Coming soon.'}</p>}
          {error && <p className="lead">{error}</p>}
        </div>
      </main>
      <Footer home={false} />
    </>
  );
}

export function BlogPost() {
  const { slug = '' } = useParams();
  const { zh } = useLang();
  const [post, setPost] = useState<Post | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let live = true;
    setPost(null);
    setMissing(false);
    getPost(slug).then(p => live && setPost(p), () => live && setMissing(true));
    return () => { live = false; };
  }, [slug]);
  useEffect(() => {
    if (post) setMeta(`${pick(post, 'title', zh)} · Cindy Yang`, pick(post, 'excerpt', zh));
    window.scrollTo(0, 0);
  }, [post, zh]);

  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        {missing && (
          <div className="article">
            <Link className="note" to="/blog">← {zh ? '全部文章' : 'All posts'}</Link>
            <h2 style={{ marginTop: 28 }}>{zh ? '找不到这篇文章。' : 'This post could not be found.'}</h2>
          </div>
        )}
        {post && (
          <article className="article">
            <Link className="note" to="/blog">← {zh ? '全部文章' : 'All posts'}</Link>
            <div className="eyebrow" style={{ marginTop: 28 }}><b>Blog</b> &nbsp;{post.date}</div>
            <h1 style={{ marginTop: 16 }}>{pick(post, 'title', zh)}</h1>
            <p className="lead" style={{ marginTop: 18 }}>{pick(post, 'excerpt', zh)}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28 }}>
              <img src="/cindy.png" alt="" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
              <div><b>Cindy Yang</b><div className="note">Gaea Realty · {zh ? '硅谷' : 'Silicon Valley'}</div></div>
            </div>
            {/* md() escapes everything first and allows only its own few tags */}
            <div className="body" dangerouslySetInnerHTML={{ __html: md(pick(post, 'body', zh)) }} />
            <div className="glass" style={{ borderRadius: 24, padding: 28, marginTop: 40 }}>
              <h3>{zh ? '想聊聊你的房子，或者别的？' : 'Want to talk about your home — or anything else?'}</h3>
              <p className="note" style={{ margin: '8px 0 16px', fontSize: 15 }}>{zh ? '输入地址和房屋状况，我会亲自回复。' : 'Type your address and condition; I reply personally.'}</p>
              <Link className="btn" to="/#top">{zh ? '我的房子值多少？' : 'What’s my home worth?'}</Link>
            </div>
          </article>
        )}
      </main>
      <Footer home={false} />
    </>
  );
}
