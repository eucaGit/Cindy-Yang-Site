// Cindy's site on the G-Force backend (doc/cindy-site.md C1): /api/v1/agent-site/cindy.
// Firebase Hosting (and Vite locally) send /api to the backend, so calls are same-origin.

export const SITE = 'cindy';
const BASE = `/api/v1/agent-site/${SITE}`;

export interface Stats {
  homes_closed: number; total_volume_m: number; largest_m: number; reviews: number;
  seller_past_year: string; seller_5yr: string; avg_price: string;
}
export interface Settings {
  name: string; contact_email: string; hero_photo: string; channel: string; stats: Stats; features: Record<string, boolean>;
}
export interface Sale {
  id: string; price: number; addr: string; bd: string; ba: string; sqft: string; date: string; side: string;
  photo: string; src: string; url: string; pinned: boolean;
}
export interface Listing { id: string; price: string; addr: string; meta: string; status: string; desc_en: string; desc_zh: string; photo: string }
export interface Video { id: string; youtube: string; title_en: string; title_zh: string; sub_en: string; sub_zh: string; category?: string }
export interface PostCard {
  slug: string; date: string; tags: string[]; cover: string; title_en: string; title_zh: string; excerpt_en: string; excerpt_zh: string; category?: string;
}
export interface Post extends PostCard { body_en: string; body_zh: string }
export interface Review { id: string; k: 's' | 'b' | 'c'; src: 'Z' | 'G'; n: string; d: string; w: string; t: string }
export interface SiteData { settings: Settings; sales: Sale[]; listings: Listing[]; videos: Video[]; posts: PostCard[]; reviews: Review[] }

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(body?.error?.message || `Request failed (${res.status})`, res.status);
  return body.data as T;
}

export const getSite = () => call<SiteData>('');
export const getPost = (slug: string) => call<Post>(`/posts/${encodeURIComponent(slug)}`);

export interface LeadBody {
  contact: string; address?: string; condition?: string; timeline?: string; topic?: string;
  log: { who: 'c' | 'u'; text: string }[]; page: string; consent: true; website?: string; turnstile_token?: string;
}
export const sendLead = (b: LeadBody) => call<{ ok: true }>('/lead', { method: 'POST', body: JSON.stringify(b) });

// G-Force, where Cindy edits the site (C3).
export const GFORCE = (import.meta.env.VITE_GFORCE_URL || 'https://gforce.gaearealty.com').replace(/\/$/, '');
export const ADMIN_URL = `${GFORCE}/admin/cindy-site`;
