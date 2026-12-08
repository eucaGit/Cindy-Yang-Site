// Canonical blog and video categories with backward-compatible tag/map fallback
// so the site works immediately before G-Force backend merges `016`.
import type { Lang } from './langPaths.ts';
import { VIDEO_CATEGORY_MAP } from './videoCategories.ts';

export type BlogCategory = 'seller' | 'buyer' | 'about-cindy';
export type VideoCategory = 'exclusive-listings' | 'seller-playbook' | 'growth-insights';

export const BLOG_CATEGORIES: { key: BlogCategory; en: string; zh: string }[] = [
  { key: 'seller', en: 'Seller', zh: '卖房指南' },
  { key: 'buyer', en: 'Buyer', zh: '买房指南' },
  { key: 'about-cindy', en: 'About Cindy', zh: '关于 Cindy' },
];

export const VIDEO_CATEGORIES: { key: VideoCategory; en: string; zh: string }[] = [
  { key: 'exclusive-listings', en: 'Exclusive Listings', zh: '独家代理房源' },
  { key: 'seller-playbook', en: 'Seller Playbook', zh: '卖房秘籍' },
  { key: 'growth-insights', en: 'Growth & Insights', zh: '成长感悟' },
];

const BLOG_CAT_SET = new Set<string>(BLOG_CATEGORIES.map(c => c.key));
const VIDEO_CAT_SET = new Set<string>(VIDEO_CATEGORIES.map(c => c.key));
const ABOUT_LEGACY_TAGS = new Set(['growth', 'women', 'education', 'family', 'health', 'leadership', 'career', 'financial-freedom']);

function normalizeBlogCategory(raw?: string): BlogCategory | null {
  const k = String(raw || '').trim().toLowerCase();
  return BLOG_CAT_SET.has(k) ? (k as BlogCategory) : null;
}

export function resolvePostCategory(post: { category?: string; tags?: string[] }): BlogCategory {
  const direct = normalizeBlogCategory(post.category);
  if (direct) return direct;
  const tags = (post.tags || []).map(t => String(t).trim().toLowerCase());
  for (const t of tags) {
    if (t.startsWith('cat:')) {
      const parsed = normalizeBlogCategory(t.slice(4));
      if (parsed) return parsed;
    }
  }
  for (const t of tags) {
    const bare = normalizeBlogCategory(t);
    if (bare) return bare;
  }
  if (tags.some(t => ABOUT_LEGACY_TAGS.has(t))) return 'about-cindy';
  return 'seller';
}

export function visiblePostTags(tags?: string[]): string[] {
  return (tags || [])
    .map(t => String(t).trim())
    .filter(t => t && !/^cat:/i.test(t));
}

export function resolveVideoCategory(video: { category?: string; youtube?: string }): VideoCategory {
  const direct = String(video.category || '').trim().toLowerCase();
  if (VIDEO_CAT_SET.has(direct)) return direct as VideoCategory;
  const mapped = video.youtube ? VIDEO_CATEGORY_MAP[video.youtube] : undefined;
  if (mapped && VIDEO_CAT_SET.has(mapped)) return mapped;
  return 'exclusive-listings';
}

export function postHasLang(
  post: { title_en?: string; title_zh?: string; body_en?: string; body_zh?: string },
  lang: Lang,
): boolean {
  if (lang === 'zh') return Boolean(post.title_zh?.trim() && post.body_zh?.trim());
  return Boolean(post.title_en?.trim() && post.body_en?.trim());
}

export function postCardHasBothTitles(post: { title_en?: string; title_zh?: string }): boolean {
  return Boolean(post.title_en?.trim() && post.title_zh?.trim());
}

export function blogCategoryLabel(key: BlogCategory): { en: string; zh: string } {
  return BLOG_CATEGORIES.find(c => c.key === key) || BLOG_CATEGORIES[0];
}

export function videoCategoryLabel(key: VideoCategory): { en: string; zh: string } {
  return VIDEO_CATEGORIES.find(c => c.key === key) || VIDEO_CATEGORIES[0];
}
