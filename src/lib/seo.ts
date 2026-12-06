// GEO / AEO / SEO helpers: canonical, hreflang alternates, JSON-LD builders
// (usable both in Node pre-rendering and runtime React <head> updates).
import type { Post } from './api.ts';
import { visiblePostTags } from './categories.ts';
import { asset, extractFaqs } from './format.ts';
import { langPath, type Lang } from './langPaths.ts';

export const SITE_ORIGIN = 'https://cindy.gaearealty.com';

export const SERVED_CITIES = [
  'Palo Alto',
  'Los Altos',
  'Los Altos Hills',
  'Mountain View',
  'Cupertino',
  'Saratoga',
  'Los Gatos',
  'Sunnyvale',
  'Santa Clara',
  'San Jose',
] as const;

export interface AlternateLink {
  hreflang: string;
  href: string;
}

export interface AlternateMeta {
  canonical: string;
  alternates: AlternateLink[];
  noindex: boolean;
}

export function buildAlternates(
  pathWithoutLang: string,
  lang: Lang,
  hasEn: boolean,
  hasZh: boolean,
): AlternateMeta {
  const enUrl = `${SITE_ORIGIN}${langPath(pathWithoutLang, 'en')}`;
  const zhUrl = `${SITE_ORIGIN}${langPath(pathWithoutLang, 'zh')}`;

  if (hasEn && hasZh) {
    return {
      canonical: lang === 'zh' ? zhUrl : enUrl,
      alternates: [
        { hreflang: 'en', href: enUrl },
        { hreflang: 'zh-Hans', href: zhUrl },
        { hreflang: 'x-default', href: enUrl },
      ],
      noindex: false,
    };
  }
  if (hasEn && !hasZh) {
    return {
      canonical: enUrl,
      alternates: [],
      noindex: lang === 'zh',
    };
  }
  if (!hasEn && hasZh) {
    return {
      canonical: zhUrl,
      alternates: [],
      noindex: lang === 'en',
    };
  }
  return {
    canonical: lang === 'zh' ? zhUrl : enUrl,
    alternates: [],
    noindex: true,
  };
}

export function buildHomeJsonLd(lang: Lang): Record<string, unknown>[] {
  const url = `${SITE_ORIGIN}${langPath('/', lang)}`;
  const areaServed = SERVED_CITIES.map(name => ({
    '@type': 'City',
    name,
    containedInPlace: { '@type': 'AdministrativeArea', name: 'Santa Clara County, CA' },
  }));
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'RealEstateAgent',
      name: 'Cindy Yang · Gaea Realty',
      url,
      image: `${SITE_ORIGIN}/img/cindy-hero.jpg`,
      email: 'cindy@gaearealty.com',
      knowsLanguage: ['en', 'zh-Hans'],
      areaServed,
      memberOf: {
        '@type': 'Organization',
        name: 'Gaea Realty',
        url: 'https://www.gaearealty.com',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Cindy Yang',
      jobTitle: lang === 'zh' ? '硅谷地产经纪人 · Gaea 家易地产联合创始人' : 'Silicon Valley Real Estate Advisor & Co-Founder, Gaea Realty',
      url,
      image: `${SITE_ORIGIN}/cindy.png`,
      alumniOf: 'Texas A&M University',
      worksFor: { '@type': 'Organization', name: 'Gaea Realty', url: 'https://www.gaearealty.com' },
    },
  ];
}

export function buildPostJsonLd(post: Post, lang: Lang): Record<string, unknown>[] {
  const isZh = lang === 'zh';
  const headline = isZh ? (post.title_zh || post.title_en) : (post.title_en || post.title_zh);
  const description = isZh ? (post.excerpt_zh || post.excerpt_en) : (post.excerpt_en || post.excerpt_zh);
  const body = isZh ? (post.body_zh || post.body_en) : (post.body_en || post.body_zh);
  const url = `${SITE_ORIGIN}${langPath(`/blog/${encodeURIComponent(post.slug)}`, lang)}`;
  const cover = post.cover ? asset(post.cover) : '/img/cindy-hero.jpg';
  const image = /^https?:\/\//i.test(cover) ? cover : `${SITE_ORIGIN}${cover}`;
  const tags = visiblePostTags(post.tags);

  const graphs: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline,
      description,
      url,
      image,
      datePublished: post.date,
      inLanguage: isZh ? 'zh-Hans' : 'en',
      keywords: tags.join(', '),
      author: { '@type': 'Person', name: 'Cindy Yang', url: SITE_ORIGIN },
      publisher: {
        '@type': 'Organization',
        name: 'Gaea Realty',
        url: 'https://www.gaearealty.com',
        logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/img/gaea-mark.png` },
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    },
  ];

  const faqs = extractFaqs(body);
  if (faqs.length) {
    graphs.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }
  return graphs;
}

export interface HeadMetaOptions {
  title: string;
  description: string;
  canonical: string;
  alternates: AlternateLink[];
  noindex?: boolean;
  jsonLd?: Record<string, unknown>[];
}

export function applyHeadMeta(opts: HeadMetaOptions): void {
  if (typeof document === 'undefined') return;
  document.title = opts.title;

  const setMetaTag = (name: string, content: string | null) => {
    let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (content === null) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMetaTag('description', opts.description);
  setMetaTag('robots', opts.noindex ? 'noindex, follow' : null);

  let canon = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canon) {
    canon = document.createElement('link');
    canon.rel = 'canonical';
    document.head.appendChild(canon);
  }
  canon.href = opts.canonical;

  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(n => n.remove());
  for (const alt of opts.alternates) {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = alt.hreflang;
    link.href = alt.href;
    document.head.appendChild(link);
  }

  document.querySelectorAll('script[data-geo-ld="1"]').forEach(n => n.remove());
  if (opts.jsonLd?.length) {
    for (const obj of opts.jsonLd) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-geo-ld', '1');
      s.textContent = JSON.stringify(obj);
      document.head.appendChild(s);
    }
  }
}
