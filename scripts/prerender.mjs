// Build-time dual-language static HTML pre-renderer for GEO/AEO/SEO.
// Runs on Node 24+ after `vite build`, generating crawlable HTML for EN (`/`)
// and ZH (`/zh/`) home, blog list, and every published blog post, plus
// `sitemap.xml`, `robots.txt`, and `llms.txt`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { esc, md } from '../src/lib/format.ts';
import {
  blogCategoryLabel,
  postHasLang,
  resolvePostCategory,
  visiblePostTags,
} from '../src/lib/categories.ts';
import { langPath } from '../src/lib/langPaths.ts';
import {
  SERVED_CITIES,
  SITE_ORIGIN,
  buildAlternates,
  buildHomeJsonLd,
  buildPostJsonLd,
} from '../src/lib/seo.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const API_BASE = (process.env.PRERENDER_API_URL || `${SITE_ORIGIN}/api/v1/agent-site/cindy`).replace(/\/$/, '');

function escapeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function renderHtmlShell(template, opts) {
  const { lang, title, description, canonical, alternates = [], noindex = false, jsonLd = [], bodyHtml = '' } = opts;
  const headAdditions = [
    `<link rel="canonical" href="${esc(canonical)}">`,
    ...alternates.map(a => `<link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(a.href)}">`),
    noindex ? '<meta name="robots" content="noindex, follow">' : '',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:type" content="${opts.ogType || 'website'}">`,
    ...jsonLd.map(obj => `<script type="application/ld+json" data-geo-ld="1">${escapeJsonLd(obj)}</script>`),
  ].filter(Boolean).join('\n    ');

  let out = template;
  out = out.replace(/<html lang="[^"]*">/, () => `<html lang="${lang === 'zh' ? 'zh' : 'en'}">`);
  out = out.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
  out = out.replace(
    /<meta name="description" content="[^"]*">/,
    () => `<meta name="description" content="${esc(description)}">`,
  );
  out = out.replace('</head>', () => `    ${headAdditions}\n  </head>`);
  out = out.replace('<div id="root"></div>', () => `<div id="root">${bodyHtml}</div>`);
  return out;
}

function xmlUrlEntry(loc, lastmod, alternates) {
  const links = alternates.map(
    a => `    <xhtml:link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(a.href)}" />`,
  ).join('\n');
  return [
    '  <url>',
    `    <loc>${esc(loc)}</loc>`,
    lastmod ? `    <lastmod>${esc(lastmod)}</lastmod>` : '',
    links,
    '  </url>',
  ].filter(Boolean).join('\n');
}

export function generateSitemap(posts) {
  const today = new Date().toISOString().slice(0, 10);
  const homeAlt = buildAlternates('/', 'en', true, true).alternates;
  const blogAlt = buildAlternates('/blog', 'en', true, true).alternates;
  const urls = [
    xmlUrlEntry(`${SITE_ORIGIN}/`, today, homeAlt),
    xmlUrlEntry(`${SITE_ORIGIN}/zh/`, today, homeAlt),
    xmlUrlEntry(`${SITE_ORIGIN}/blog`, today, blogAlt),
    xmlUrlEntry(`${SITE_ORIGIN}/zh/blog`, today, blogAlt),
  ];

  for (const p of posts) {
    const hasEn = postHasLang(p, 'en');
    const hasZh = postHasLang(p, 'zh');
    const slugPath = `/blog/${encodeURIComponent(p.slug)}`;
    const alts = hasEn && hasZh ? buildAlternates(slugPath, 'en', true, true).alternates : [];
    if (hasEn) urls.push(xmlUrlEntry(`${SITE_ORIGIN}${langPath(slugPath, 'en')}`, p.date || today, alts));
    if (hasZh) urls.push(xmlUrlEntry(`${SITE_ORIGIN}${langPath(slugPath, 'zh')}`, p.date || today, alts));
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export function generateRobots() {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
  ].join('\n');
}

export function generateLlmsTxt(posts) {
  const lines = [
    '# Cindy Yang · Gaea Realty (硅谷家易地产)',
    '',
    '> Bilingual (English & Chinese) Silicon Valley real estate advisor, co-founder of Gaea Realty, investor, and women-empowerment advocate.',
    '',
    '## Core Service Area (Santa Clara County, CA)',
    SERVED_CITIES.map(c => `- ${c}, CA`).join('\n'),
    '',
    '## Key Pages',
    `- [English Home](${SITE_ORIGIN}/)`,
    `- [中文首页](${SITE_ORIGIN}/zh/)`,
    `- [English Blog — Seller, Buyer & About Cindy](${SITE_ORIGIN}/blog)`,
    `- [中文博客 — 卖房指南、买房指南与关于 Cindy](${SITE_ORIGIN}/zh/blog)`,
    '',
    '## Published Guides',
  ];

  for (const p of posts) {
    const cat = blogCategoryLabel(resolvePostCategory(p));
    const slugPath = `/blog/${encodeURIComponent(p.slug)}`;
    if (postHasLang(p, 'en')) {
      lines.push(`- [${p.title_en}](${SITE_ORIGIN}${langPath(slugPath, 'en')}) (${cat.en}): ${p.excerpt_en || ''}`);
    }
    if (postHasLang(p, 'zh')) {
      lines.push(`- [${p.title_zh}](${SITE_ORIGIN}${langPath(slugPath, 'zh')}) (${cat.zh}): ${p.excerpt_zh || ''}`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

function writeRouteHtml(relPath, html) {
  const target = path.join(DIST, relPath);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, html, 'utf8');
}

function renderHomeStaticBody(lang, posts) {
  const zh = lang === 'zh';
  const links = posts.map(p => {
    if (!postHasLang(p, lang)) return '';
    const title = zh ? p.title_zh : p.title_en;
    return `<li><a href="${esc(langPath(`/blog/${encodeURIComponent(p.slug)}`, lang))}">${esc(title)}</a></li>`;
  }).filter(Boolean).join('');
  return `<main class="wrap"><h1>${zh ? 'Cindy Yang · Gaea 家易地产 · 硅谷买卖房专家' : 'Cindy Yang · Gaea Realty · Silicon Valley Real Estate'}</h1><p>${zh ? `服务 Santa Clara County 核心十城：${SERVED_CITIES.join('、')}。` : `Serving 10 Santa Clara County cities: ${SERVED_CITIES.join(', ')}.`}</p>${links ? `<section><h2>${zh ? '最新博客' : 'Latest Guides'}</h2><ul>${links}</ul></section>` : ''}</main>`;
}

function renderBlogListBody(lang, posts) {
  const zh = lang === 'zh';
  const items = posts.map(p => {
    const title = zh ? (p.title_zh || p.title_en) : (p.title_en || p.title_zh);
    const excerpt = zh ? (p.excerpt_zh || p.excerpt_en) : (p.excerpt_en || p.excerpt_zh);
    const cat = blogCategoryLabel(resolvePostCategory(p));
    return `<article><span>${esc(zh ? cat.zh : cat.en)} · ${esc(p.date)}</span><h3><a href="${esc(langPath(`/blog/${encodeURIComponent(p.slug)}`, lang))}">${esc(title)}</a></h3><p>${esc(excerpt)}</p></article>`;
  }).join('');
  return `<main class="wrap"><h1>${zh ? 'Cindy Yang 硅谷双语博客' : 'Cindy Yang Silicon Valley Bilingual Blog'}</h1>${items}</main>`;
}

function renderPostBody(post, lang) {
  const zh = lang === 'zh';
  const title = zh ? (post.title_zh || post.title_en) : (post.title_en || post.title_zh);
  const excerpt = zh ? (post.excerpt_zh || post.excerpt_en) : (post.excerpt_en || post.excerpt_zh);
  const body = zh ? (post.body_zh || post.body_en) : (post.body_en || post.body_zh);
  const cat = blogCategoryLabel(resolvePostCategory(post));
  const tags = visiblePostTags(post.tags).map(t => `<span>#${esc(t)}</span>`).join(' ');
  return `<main class="wrap"><article class="article"><div>${esc(zh ? cat.zh : cat.en)} · ${esc(post.date)}</div><h1>${esc(title)}</h1><p>${esc(excerpt)}</p>${tags ? `<div>${tags}</div>` : ''}<div class="body">${md(body)}</div></article></main>`;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const body = await res.json();
  return body.data;
}

export async function runPrerender() {
  if (process.env.SKIP_PRERENDER === '1') {
    console.log('[prerender] SKIP_PRERENDER=1 — skipping static route pre-rendering.');
    return;
  }

  const templatePath = path.join(DIST, 'index.html');
  const template = readFileSync(templatePath, 'utf8');

  const site = await fetchJson(API_BASE);
  const postCards = site.posts || [];
  const fullPosts = [];
  for (const card of postCards) {
    const full = await fetchJson(`${API_BASE}/posts/${encodeURIComponent(card.slug)}`);
    fullPosts.push(full);
  }

  // 1. Home EN (`/`) & ZH (`/zh/`)
  for (const lang of ['en', 'zh']) {
    const zh = lang === 'zh';
    const alt = buildAlternates('/', lang, true, true);
    const html = renderHtmlShell(template, {
      lang,
      title: zh
        ? 'Cindy Yang · Gaea 家易地产 · 硅谷买卖房专家'
        : 'Cindy Yang · Gaea Realty · Silicon Valley Real Estate',
      description: zh
        ? 'Cindy Yang — 硅谷 Gaea 家易地产联合创始人，累计成交近 3 亿美元。专注 Palo Alto、Los Altos、Cupertino、Sunnyvale、San Jose 等 10 城买卖房与估值。'
        : 'Cindy Yang — Silicon Valley real estate investor, co-founder of Gaea Realty, and women-empowerment advocate. 169+ homes closed across Santa Clara County.',
      canonical: alt.canonical,
      alternates: alt.alternates,
      noindex: alt.noindex,
      jsonLd: buildHomeJsonLd(lang),
      bodyHtml: renderHomeStaticBody(lang, fullPosts),
    });
    writeRouteHtml(zh ? 'zh/index.html' : 'index.html', html);
  }

  // 2. Blog List EN (`/blog`) & ZH (`/zh/blog`)
  for (const lang of ['en', 'zh']) {
    const zh = lang === 'zh';
    const alt = buildAlternates('/blog', lang, true, true);
    const html = renderHtmlShell(template, {
      lang,
      title: zh
        ? '博客 · Cindy Yang · Gaea 家易地产 · 硅谷买卖房与女性成长'
        : 'Blog · Cindy Yang · Gaea Realty · Silicon Valley Real Estate & Growth',
      description: zh
        ? 'Cindy Yang 硅谷双语专栏 — 卖房指南、买房攻略与女性成长、家庭、健康、财务自由、教育分享。'
        : 'Cindy Yang’s bilingual Silicon Valley blog — hyper-local Seller & Buyer guides plus women’s empowerment, growth, family, health, financial freedom, and education.',
      canonical: alt.canonical,
      alternates: alt.alternates,
      noindex: alt.noindex,
      bodyHtml: renderBlogListBody(lang, fullPosts),
    });
    writeRouteHtml(zh ? 'zh/blog/index.html' : 'blog/index.html', html);
  }

  // 3. Individual Blog Posts (only pre-render populated languages)
  let postPages = 0;
  for (const post of fullPosts) {
    const hasEn = postHasLang(post, 'en');
    const hasZh = postHasLang(post, 'zh');
    const slugPath = `/blog/${encodeURIComponent(post.slug)}`;
    for (const lang of ['en', 'zh']) {
      if ((lang === 'en' && !hasEn) || (lang === 'zh' && !hasZh)) continue;
      const zh = lang === 'zh';
      const alt = buildAlternates(slugPath, lang, hasEn, hasZh);
      const html = renderHtmlShell(template, {
        lang,
        title: `${zh ? post.title_zh : post.title_en} · Cindy Yang`,
        description: zh ? (post.excerpt_zh || post.excerpt_en) : (post.excerpt_en || post.excerpt_zh),
        canonical: alt.canonical,
        alternates: alt.alternates,
        noindex: alt.noindex,
        ogType: 'article',
        jsonLd: buildPostJsonLd(post, lang),
        bodyHtml: renderPostBody(post, lang),
      });
      writeRouteHtml(zh ? `zh/blog/${post.slug}/index.html` : `blog/${post.slug}/index.html`, html);
      postPages++;
    }
  }

  // 4. Sitemap, robots.txt, llms.txt
  writeFileSync(path.join(DIST, 'sitemap.xml'), generateSitemap(fullPosts), 'utf8');
  writeFileSync(path.join(DIST, 'robots.txt'), generateRobots(), 'utf8');
  writeFileSync(path.join(DIST, 'llms.txt'), generateLlmsTxt(fullPosts), 'utf8');
  console.log(`[prerender] Built ${postPages} bilingual post pages + sitemap.xml, robots.txt, llms.txt from ${API_BASE}`);
}

const isEntry = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntry) {
  runPrerender().catch(err => {
    console.error('[prerender] Failed:', err.message);
    process.exit(1);
  });
}
