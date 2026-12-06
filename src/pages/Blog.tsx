// Bilingual GEO/AEO Blog: `/blog` (EN) & `/zh/blog` (ZH), categorized into
// Seller, Buyer, and About Cindy, with pre-prepared EN/ZH switching and JSON-LD.
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Footer, Nav } from '@/components/Chrome';
import { langPath, swapLangPath, useLang } from '@/lib/lang';
import { useSite } from '@/lib/site';
import { getPost, type Post, type PostCard } from '@/lib/api';
import { asset, md } from '@/lib/format';
import {
  BLOG_CATEGORIES,
  blogCategoryLabel,
  postCardHasBothTitles,
  postHasLang,
  resolvePostCategory,
  visiblePostTags,
  type BlogCategory,
} from '@/lib/categories';
import { applyHeadMeta, buildAlternates, buildPostJsonLd } from '@/lib/seo';

const pick = (p: PostCard | Post, k: 'title' | 'excerpt' | 'body', zh: boolean) => {
  const r = p as unknown as Record<string, string>;
  return zh ? (r[`${k}_zh`] || r[`${k}_en`] || '') : (r[`${k}_en`] || r[`${k}_zh`] || '');
};

export function BlogList() {
  const { data, error } = useSite();
  const { lang, zh } = useLang();
  const [params, setParams] = useSearchParams();
  const rawCat = params.get('cat');
  const activeCat: 'all' | BlogCategory =
    rawCat === 'seller' || rawCat === 'buyer' || rawCat === 'about-cindy' ? rawCat : 'all';

  useEffect(() => {
    const alt = buildAlternates('/blog', lang, true, true);
    applyHeadMeta({
      title: zh
        ? '博客 · Cindy Yang · Gaea 家易地产 · 硅谷买卖房与女性成长'
        : 'Blog · Cindy Yang · Gaea Realty · Silicon Valley Real Estate & Growth',
      description: zh
        ? 'Cindy Yang 硅谷双语专栏 — 卖房指南、买房攻略、帕洛阿尔托及南湾社区深度解析，以及女性成长、家庭、健康、财务自由与教育分享。'
        : 'Cindy Yang’s bilingual Silicon Valley blog — hyper-local Seller & Buyer guides across Santa Clara County plus women’s empowerment, growth, family, health, financial freedom, and education.',
      canonical: alt.canonical,
      alternates: alt.alternates,
      noindex: alt.noindex,
    });
  }, [lang, zh]);

  const allPosts = data?.posts || [];
  const filtered = activeCat === 'all' ? allPosts : allPosts.filter(p => resolvePostCategory(p) === activeCat);
  const countOf = (k: 'all' | BlogCategory) =>
    k === 'all' ? allPosts.length : allPosts.filter(p => resolvePostCategory(p) === k).length;

  const setCat = (k: 'all' | BlogCategory) => {
    if (k === 'all') setParams({});
    else setParams({ cat: k });
  };

  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        <div className="eyebrow">
          <b>Blog</b> &nbsp;{zh ? '卖房 · 买房 · 女性成长 · 家庭 · 财务自由 · 教育' : 'Seller · Buyer · Growth · Family · Health · Wealth · Education'}
        </div>
        <h2 style={{ marginTop: 16 }}>{zh ? '写给想走得更远的人。' : 'Notes for people who want to go further.'}</h2>
        <p className="lead" style={{ marginTop: 14 }}>
          {zh
            ? '硅谷社区级买卖房深度指南，与女性成长、家庭、健康、职业与财务自由的真实思考。'
            : 'Hyper-local Silicon Valley Seller & Buyer guides alongside honest notes on women’s growth, family, health, career, education, and financial freedom.'}
        </p>

        <div className="tabs" style={{ marginTop: 32 }}>
          <button className={`tab${activeCat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')}>
            {zh ? `全部 (${countOf('all')})` : `All (${countOf('all')})`}
          </button>
          {BLOG_CATEGORIES.map(c => (
            <button key={c.key} className={`tab${activeCat === c.key ? ' on' : ''}`} onClick={() => setCat(c.key)}>
              {zh ? `${c.zh} (${countOf(c.key)})` : `${c.en} (${countOf(c.key)})`}
            </button>
          ))}
        </div>

        <div className="posts">
          {filtered.map(p => {
            const cat = blogCategoryLabel(resolvePostCategory(p));
            const tags = visiblePostTags(p.tags).slice(0, 3);
            return (
              <Link key={p.slug} className="post-card glass" to={langPath(`/blog/${encodeURIComponent(p.slug)}`, lang)}>
                {p.cover && <div className="cv" style={{ backgroundImage: `url('${asset(p.cover)}')` }} />}
                <div className="in">
                  <div className="post-meta-bar">
                    <span className="tag">{zh ? cat.zh : cat.en}</span>
                    <span className="note">{p.date}</span>
                    {postCardHasBothTitles(p) && <span className="lang-pill">EN · 中文</span>}
                  </div>
                  <h3>{pick(p, 'title', zh)}</h3>
                  <p>{pick(p, 'excerpt', zh)}</p>
                  {tags.length > 0 && (
                    <div className="post-tags">{tags.map(t => <span key={t}>#{t}</span>)}</div>
                  )}
                </div>
              </Link>
            );
          })}
          {data && !filtered.length && (
            <p className="lead">{zh ? '该分类下文章即将更新。' : 'Guides in this category are coming soon.'}</p>
          )}
          {error && <p className="lead">{error}</p>}
        </div>
      </main>
      <Footer home={false} />
    </>
  );
}

export function BlogPost() {
  const { slug = '' } = useParams();
  const { lang, zh } = useLang();
  const { data } = useSite();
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
    if (!post) return;
    const hasEn = postHasLang(post, 'en');
    const hasZh = postHasLang(post, 'zh');
    const alt = buildAlternates(`/blog/${encodeURIComponent(post.slug)}`, lang, hasEn, hasZh);
    applyHeadMeta({
      title: `${pick(post, 'title', zh)} · Cindy Yang`,
      description: pick(post, 'excerpt', zh),
      canonical: alt.canonical,
      alternates: alt.alternates,
      noindex: alt.noindex,
      jsonLd: buildPostJsonLd(post, lang),
    });
    window.scrollTo(0, 0);
  }, [post, lang, zh]);

  const postCat = post ? resolvePostCategory(post) : 'seller';
  const catLabel = blogCategoryLabel(postCat);
  const hasEn = post ? postHasLang(post, 'en') : false;
  const hasZh = post ? postHasLang(post, 'zh') : false;
  const hasCurrentLang = post ? postHasLang(post, lang) : true;
  const otherLang = zh ? 'en' : 'zh';
  const hasOtherLang = zh ? hasEn : hasZh;
  const tags = post ? visiblePostTags(post.tags) : [];
  const related = post
    ? (data?.posts || []).filter(p => p.slug !== post.slug && resolvePostCategory(p) === postCat).slice(0, 3)
    : [];

  return (
    <>
      <Nav home={false} />
      <main className="wrap" style={{ paddingTop: 64, paddingBottom: 110 }}>
        {missing && (
          <div className="article">
            <Link className="note" to={langPath('/blog', lang)}>← {zh ? '全部文章' : 'All posts'}</Link>
            <h2 style={{ marginTop: 28 }}>{zh ? '找不到这篇文章。' : 'This post could not be found.'}</h2>
          </div>
        )}
        {post && (
          <article className="article">
            <div className="article-top-bar">
              <Link className="note" to={langPath('/blog', lang)}>← {zh ? '全部文章' : 'All posts'}</Link>
              {hasOtherLang && (
                <Link className="lang-switch-btn" to={swapLangPath(`/blog/${encodeURIComponent(post.slug)}`, otherLang)}>
                  {zh ? 'Read in English →' : '阅读中文版 →'}
                </Link>
              )}
            </div>

            {!hasCurrentLang && (
              <div className="glass fallback-banner">
                {zh ? '中文版暂未上线，当前展示英文原文。' : 'English edition coming soon — showing the Chinese original.'}
              </div>
            )}

            <div className="post-meta-bar" style={{ marginTop: 24 }}>
              <Link className="tag" to={langPath(`/blog?cat=${postCat}`, lang)}>{zh ? catLabel.zh : catLabel.en}</Link>
              <span className="note">{post.date}</span>
            </div>
            <h1 style={{ marginTop: 16 }}>{pick(post, 'title', zh)}</h1>
            <p className="lead" style={{ marginTop: 18 }}>{pick(post, 'excerpt', zh)}</p>

            {tags.length > 0 && (
              <div className="post-tags" style={{ marginTop: 18 }}>
                {tags.map(t => <span key={t}>#{t}</span>)}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 28 }}>
              <img src="/cindy.png" alt="Cindy Yang" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover' }} />
              <div><b>Cindy Yang</b><div className="note">Gaea Realty · {zh ? '硅谷' : 'Silicon Valley'}</div></div>
            </div>

            {/* md() escapes HTML first and allows only its vetted tags + youtube-nocookie iframes */}
            <div className="body" dangerouslySetInnerHTML={{ __html: md(pick(post, 'body', zh)) }} />

            <div className="glass" style={{ borderRadius: 24, padding: 28, marginTop: 40 }}>
              <h3>{zh ? '想聊聊你的房子，或者别的？' : 'Want to talk about your home — or anything else?'}</h3>
              <p className="note" style={{ margin: '8px 0 16px', fontSize: 15 }}>
                {zh ? '输入地址和房屋状况，我会亲自回复。' : 'Type your address and condition; I reply personally.'}
              </p>
              <Link className="btn" to={langPath('/#top', lang)}>{zh ? '我的房子值多少？' : 'What’s my home worth?'}</Link>
            </div>

            {related.length > 0 && (
              <div className="related-posts">
                <div className="eyebrow"><b>{zh ? '延伸阅读' : 'Related Guides'}</b></div>
                <div className="posts" style={{ marginTop: 18 }}>
                  {related.map(r => (
                    <Link key={r.slug} className="post-card glass" to={langPath(`/blog/${encodeURIComponent(r.slug)}`, lang)}>
                      <div className="in">
                        <div className="note">{r.date}</div>
                        <h3>{pick(r, 'title', zh)}</h3>
                        <p>{pick(r, 'excerpt', zh)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>
        )}
      </main>
      <Footer home={false} />
    </>
  );
}
