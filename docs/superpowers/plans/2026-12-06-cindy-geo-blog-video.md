# Cindy Yang Site — Bilingual GEO/AEO Blog, Video & Automation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `cindy.gaearealty.com` (`Cindy-Yang-Site`) and its G-Force admin (`gforce-frontend`) with URL-driven EN/ZH routing, categorized GEO/AEO bilingual Blog + YouTube embeds + static pre-rendering, categorized bilingual-titled Videos, a 10-city Santa Clara County hyper-local Topic Matrix, daily 09:00/15:30 PT draft-and-email automations, and a twice-daily AiM Radar visibility monitor.

**Architecture:** Dual-track rollout. `Cindy-Yang-Site` stays a lightweight Vite + React SPA on Firebase Hosting, augmented with URL-driven `/` (EN) vs `/zh/` (ZH) routing, rich Markdown + YouTube embeds, JSON-LD (`Article` + `FAQPage` + `RealEstateAgent`), and a zero-browser Node post-build pre-renderer that outputs crawlable static HTML, `sitemap.xml`, `robots.txt`, and `llms.txt` into `dist/`. `shuoranz/gforce-frontend` adds `category` controls (with safe `cat:<slug>` tag sync before private `gaea-backend` merges `backend-requests/016-cindy-blog-video-geo.md`). Automations run via Antigravity schedule sidecars emailing `Bayareacindyyang@gmail.com` through the connected Gmail plugin (`ongoing@gmail.com`).

**Tech Stack:** React 19, TypeScript, Vite 8, React Router 7, Node 24 (`node --test`), Firebase Hosting, GitHub CLI (`gh`), Gmail plugin CLI, Antigravity schedule sidecars.

**Spec:** [2026-12-05-cindy-geo-blog-video-design.md](file:///Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site/docs/superpowers/specs/2026-12-05-cindy-geo-blog-video-design.md)

## Global Constraints

- Default route `/` MUST always render English; never auto-redirect `/` to Chinese based on `navigator.language` or `localStorage`.
- Chinese lives at `/zh/*`; `/ZH` and `/ZH/*` must redirect cleanly to lowercase `/zh/*`.
- Preserve all legacy routes: `/index.html`, `/blog.html`, `/blog.html?p=<slug>`, `/blog/:slug`, `/admin/*`.
- Blog categories use exact stable keys: `seller`, `buyer`, `about-cindy`.
- Video categories use exact stable keys: `exclusive-listings`, `seller-playbook`, `growth-insights`; all 20 existing videos default to `exclusive-listings`.
- Target 10 Santa Clara County cities (exact): Palo Alto, Los Altos, Los Altos Hills, Mountain View, Cupertino, Saratoga, Los Gatos, Sunnyvale, Santa Clara, San Jose.
- Reminder & report recipient: `Bayareacindyyang@gmail.com` (sent via connected `ongoing@gmail.com`).
- Only Cindy's personal site (`/admin/cindy-site`) is in scope; never publish to `/admin/website/content`.
- Never auto-enable schedule sidecars in `user_config.json`; never auto-publish unapproved drafts; never bypass CAPTCHAs on `radar.aimarketingacademy.com`.
- `Cindy-Yang-Site` uses zero new runtime npm dependencies (pure TypeScript/Node stdlib).

## Review Focus

1. Uppercase or mixed-case Chinese URLs (`/ZH`, `/ZH/blog/my-post?cat=seller#faq`) must normalize to lowercase `/zh/...` while preserving slug, query, and hash — tested in Task 1.
2. Single-language blog posts (EN-only or ZH-only) must pre-render only the populated language, omit the missing language from `sitemap.xml` and `hreflang`, and emit `noindex` + canonical to the populated language if visited directly — tested in Tasks 3 & 6.
3. Untrusted HTML inside Markdown tables, lists, FAQ answers, or malformed YouTube URLs (`javascript:`, non-11-char IDs) must be HTML-escaped and never render unsafe `<iframe>` or links — tested in Task 2.
4. Legacy posts without `category` (e.g., `from-cadet-to-founder` with `["growth","women"]`, or posts tagged `["cat:buyer","Palo Alto"]`) must resolve the right category and hide internal `cat:*` tags from display — tested in Task 3.
5. `scripts/prerender.mjs` must handle `SKIP_PRERENDER=1` cleanly without crashing local builds, and fail with a clear error when live API fetch fails without `SKIP_PRERENDER=1` — tested in Task 6.

---

### Task 1: URL-Driven Bilingual Routing & Path Helpers (`Cindy-Yang-Site`)

**Files:**
- Modify: `src/lib/lang.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/Chrome.tsx`
- Modify: `firebase.json`
- Test: `tests/lang.test.ts`

**Interfaces:**
- Consumes: React Router 7 (`useLocation`, `useNavigate`, `Routes`, `Route`, `Navigate`)
- Produces:
  - `export type Lang = 'en' | 'zh'`
  - `export function langFromPath(pathname: string): Lang`
  - `export function normalizeZhRedirect(pathname: string, search?: string, hash?: string): string | null`
  - `export function langPath(path: string, lang: Lang): string`
  - `export function swapLangPath(pathname: string, target: Lang, search?: string, hash?: string): string`
  - `LangProvider` deriving `lang` from `useLocation().pathname`, `setLang(l)` navigating via `swapLangPath`, no `navigator.language` or `localStorage` override.

- [ ] **Step 1: Write failing routing helper tests in `tests/lang.test.ts`**

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFromPath, langPath, normalizeZhRedirect, swapLangPath } from '../src/lib/langPaths.ts';

test('langFromPath defaults to en and detects /zh prefix', () => {
  assert.equal(langFromPath('/'), 'en');
  assert.equal(langFromPath('/blog/palo-alto'), 'en');
  assert.equal(langFromPath('/zh'), 'zh');
  assert.equal(langFromPath('/zh/'), 'zh');
  assert.equal(langFromPath('/zh/blog/palo-alto'), 'zh');
  assert.equal(langFromPath('/zhang'), 'en');
});

test('normalizeZhRedirect normalizes uppercase /ZH preserving slug, query, hash', () => {
  assert.equal(normalizeZhRedirect('/ZH'), '/zh/');
  assert.equal(normalizeZhRedirect('/ZH/'), '/zh/');
  assert.equal(normalizeZhRedirect('/ZH/blog/my-post', '?cat=seller', '#faq'), '/zh/blog/my-post?cat=seller#faq');
  assert.equal(normalizeZhRedirect('/Zh/Blog', '?cat=buyer', ''), '/zh/Blog?cat=buyer');
  assert.equal(normalizeZhRedirect('/zh/blog'), null);
  assert.equal(normalizeZhRedirect('/blog'), null);
});

test('langPath and swapLangPath convert cleanly between EN and ZH', () => {
  assert.equal(langPath('/', 'en'), '/');
  assert.equal(langPath('/', 'zh'), '/zh/');
  assert.equal(langPath('/blog/abc', 'zh'), '/zh/blog/abc');
  assert.equal(langPath('/#videos', 'zh'), '/zh/#videos');
  assert.equal(swapLangPath('/blog/abc', 'zh', '?cat=seller', '#top'), '/zh/blog/abc?cat=seller#top');
  assert.equal(swapLangPath('/zh/blog/abc', 'en', '?cat=seller', ''), '/blog/abc?cat=seller');
  assert.equal(swapLangPath('/zh/', 'en'), '/');
  assert.equal(swapLangPath('/', 'zh'), '/zh/');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/lang.test.ts`
Expected: FAIL with module not found (`src/lib/langPaths.ts`).

- [ ] **Step 3: Implement pure URL helpers in `src/lib/langPaths.ts` and wire `src/lib/lang.tsx`, `src/App.tsx`, `src/components/Chrome.tsx`, `firebase.json`**

- Create `src/lib/langPaths.ts` exporting `Lang`, `langFromPath`, `normalizeZhRedirect`, `langPath`, `swapLangPath` (pure TS with no React imports so `node --test` and `scripts/prerender.mjs` can import it directly).
- Update `src/lib/lang.tsx`: remove `navigator.language` and `localStorage`; read `lang = langFromPath(loc.pathname)`, sync `document.documentElement.lang = lang`, and implement `setLang(l)` via `navigate(swapLangPath(loc.pathname, l, loc.search, loc.hash))`. Re-export `langPath` from `src/lib/lang.tsx`.
- Update `src/App.tsx`:
  - Add uppercase/mixed-case `/ZH` guard component at top of `App` using `normalizeZhRedirect(pathname, search, hash)` → `<Navigate to={target} replace />`.
  - Mount routes for both `/` (`/`, `/blog`, `/blog/:slug`) and `/zh` (`/zh`, `/zh/`, `/zh/blog`, `/zh/blog/:slug`), while preserving `/index.html`, `/blog.html`, `/admin/*`.
- Update `src/components/Chrome.tsx`: all nav/footer links use `langPath(..., lang)` so navigating inside `/zh/` stays in Chinese; update `Home` video/listings/testimony nav links to also work from `/blog` via `<Sec>` when appropriate.
- Update `firebase.json`: add `redirects` for `"/ZH"` → `"/zh/"` (301) and `"/ZH/:rest*"` → `"/zh/:rest*"` (301).

- [ ] **Step 4: Run tests and verify build**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm ci && npm test && npm run build`
Expected: All tests PASS and Vite build succeeds with exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/langPaths.ts src/lib/lang.tsx src/App.tsx src/components/Chrome.tsx firebase.json tests/lang.test.ts
git commit -m "feat: switch bilingual routing to URL-driven / (EN) and /zh/ (ZH)"
```

---

### Task 2: Rich Markdown, YouTube Embeds & FAQ Extractor (`Cindy-Yang-Site`)

**Files:**
- Modify: `src/lib/format.ts`
- Test: `tests/format.test.ts`

**Interfaces:**
- Consumes: existing `esc`, `asset`, `localHref` in `src/lib/format.ts`
- Produces:
  - `export function youtubeId(url: string): string | null`
  - `export function md(src: string): string` (extended with YouTube embeds, `###`, `<ul>`/`<ol>`, `<blockquote>`, Markdown pipe `<table>`, inline `*italic*` & `` `code` ``)
  - `export interface FaqItem { question: string; answer: string }`
  - `export function extractFaqs(src: string): FaqItem[]`

- [ ] **Step 1: Add failing tests in `tests/format.test.ts`**

Add tests asserting:
- `youtubeId` extracts 11-char IDs from `https://www.youtube.com/watch?v=GQNAWw-2gVo`, `https://youtu.be/GQNAWw-2gVo?t=30`, `https://www.youtube.com/shorts/GQNAWw-2gVo`, `https://www.youtube.com/embed/GQNAWw-2gVo`, and returns `null` for invalid length, non-YouTube domains, or `javascript:` URLs.
- `md('https://youtu.be/GQNAWw-2gVo')` renders `<div class="embed-yt"><iframe src="https://www.youtube-nocookie.com/embed/GQNAWw-2gVo?rel=0" ...></iframe></div>`.
- `md` renders `### Subheading` → `<h3 ...>`, `- a\n- b` → `<ul><li>a</li><li>b</li></ul>`, `1. a\n2. b` → `<ol><li>a</li><li>b</li></ol>`, `> quote` → `<blockquote>quote</blockquote>`, and pipe table `| A | B |\n| --- | --- |\n| 1 | <script> |` → `<div class="tbl-wrap"><table>...` with `&lt;script&gt;` escaped.
- `extractFaqs` extracts `### Question` + answer text under `## FAQ` or `## 常见问题` (stopping at the next `## ` section), stripping Markdown formatting from plain-text FAQ answers.

- [ ] **Step 2: Run test to verify new assertions fail**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/format.test.ts`
Expected: FAIL (`youtubeId` / `extractFaqs` not exported, new blocks not parsed).

- [ ] **Step 3: Implement `youtubeId`, extended `md`, and `extractFaqs` in `src/lib/format.ts`**

Keep escape-first architecture: run `esc()` before inline formatting on every text node, validate YouTube IDs strictly against `/^[\w-]{11}$/`, and preserve all existing `md` behaviors.

- [ ] **Step 4: Run tests to verify pass**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/format.test.ts`
Expected: All tests in `tests/format.test.ts` PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/format.ts tests/format.test.ts
git commit -m "feat: add YouTube embeds, rich Markdown, and FAQ extraction to format.ts"
```

---

### Task 3: Blog/Video Category Resolution & SEO/JSON-LD Builders (`Cindy-Yang-Site`)

**Files:**
- Modify: `src/lib/api.ts`
- Create: `src/lib/categories.ts`
- Create: `src/lib/videoCategories.ts`
- Create: `src/lib/seo.ts`
- Test: `tests/categories-seo.test.ts`

**Interfaces:**
- Consumes: `Lang`, `langPath` from `src/lib/langPaths.ts`; `extractFaqs` from `src/lib/format.ts`; `PostCard`, `Post`, `Video` from `src/lib/api.ts`
- Produces:
  - `src/lib/api.ts`: add optional `category?: string` to `PostCard` and `Video`
  - `src/lib/categories.ts`:
    - `export type BlogCategory = 'seller' | 'buyer' | 'about-cindy'`
    - `export type VideoCategory = 'exclusive-listings' | 'seller-playbook' | 'growth-insights'`
    - `export const BLOG_CATEGORIES: { key: BlogCategory; en: string; zh: string }[]`
    - `export const VIDEO_CATEGORIES: { key: VideoCategory; en: string; zh: string }[]`
    - `export function resolvePostCategory(post: Pick<PostCard, 'category' | 'tags'>): BlogCategory`
    - `export function visiblePostTags(tags?: string[]): string[]`
    - `export function resolveVideoCategory(video: Pick<Video, 'category' | 'youtube'>): VideoCategory`
    - `export function postHasLang(post: Pick<Post, 'title_en' | 'title_zh' | 'body_en' | 'body_zh'>, lang: Lang): boolean`
  - `src/lib/videoCategories.ts`: `export const VIDEO_CATEGORY_MAP: Record<string, VideoCategory>`
  - `src/lib/seo.ts`:
    - `export const SITE_ORIGIN = 'https://cindy.gaearealty.com'`
    - `export const SERVED_CITIES: readonly string[]` (the 10 selected Santa Clara County cities)
    - `export function buildHomeJsonLd(lang: Lang): Record<string, unknown>[]`
    - `export function buildPostJsonLd(post: Post, lang: Lang): Record<string, unknown>[]`
    - `export function buildAlternates(pathWithoutLang: string, lang: Lang, hasEn: boolean, hasZh: boolean): { canonical: string; alternates: { hreflang: string; href: string }[]; noindex: boolean }`
    - `export function applyHeadMeta(opts: HeadMetaOptions): void` (runtime DOM updater for title, description, canonical, hreflang, robots, JSON-LD script tag)

- [ ] **Step 1: Write failing tests in `tests/categories-seo.test.ts`**

Test:
- `resolvePostCategory`: explicit `category` wins; `tags: ['cat:buyer', 'Palo Alto']` → `'buyer'`; `tags: ['growth', 'women']` (existing `from-cadet-to-founder`) → `'about-cindy'`; fallback → `'seller'`.
- `visiblePostTags(['cat:buyer', 'Palo Alto', 'Midtown'])` → `['Palo Alto', 'Midtown']`.
- `resolveVideoCategory`: explicit `category` wins; `VIDEO_CATEGORY_MAP` override next; default `'exclusive-listings'`.
- `buildAlternates('/blog/test', 'zh', true, false)` (EN-only post opened at `/zh/blog/test`) → `noindex: true`, `canonical: 'https://cindy.gaearealty.com/blog/test'`, `alternates: []`.
- `buildAlternates('/blog/test', 'en', true, true)` → `noindex: false`, canonical EN, 3 alternates (`en`, `zh-Hans`, `x-default`).
- `buildPostJsonLd` returns `[BlogPosting]` when no FAQ, and `[BlogPosting, FAQPage]` when `body` includes `## FAQ` + `### Question`.
- `buildHomeJsonLd` includes `RealEstateAgent` with all 10 `SERVED_CITIES`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/categories-seo.test.ts`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `src/lib/api.ts` type additions, `src/lib/videoCategories.ts`, `src/lib/categories.ts`, and `src/lib/seo.ts`**

Keep `seo.ts` pure-data builders usable in both Node (`scripts/prerender.mjs`) and browser (`applyHeadMeta` guarded by `typeof document !== 'undefined'`).

- [ ] **Step 4: Run all unit tests**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm test`
Expected: All tests in `format.test.ts`, `lang.test.ts`, and `categories-seo.test.ts` PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/api.ts src/lib/categories.ts src/lib/videoCategories.ts src/lib/seo.ts tests/categories-seo.test.ts
git commit -m "feat: add blog/video category resolution and GEO JSON-LD/hreflang helpers"
```

---

### Task 4: Blog Page Upgrade (`Cindy-Yang-Site`)

**Files:**
- Modify: `src/pages/Blog.tsx`
- Modify: `src/site.css`

**Interfaces:**
- Consumes: `langPath`, `useLang` (`src/lib/lang.tsx`); `BLOG_CATEGORIES`, `resolvePostCategory`, `visiblePostTags`, `postHasLang` (`src/lib/categories.ts`); `applyHeadMeta`, `buildAlternates`, `buildPostJsonLd` (`src/lib/seo.ts`); `md` (`src/lib/format.ts`)
- Produces: upgraded `BlogList` and `BlogPost` components with category filtering, bilingual switch pill, YouTube/table/list/blockquote styling, single-language fallback banner + `noindex`, related posts, and runtime SEO head updates.

- [ ] **Step 1: Upgrade `BlogList` in `src/pages/Blog.tsx`**

- Read `?cat=` from `useSearchParams()`. Render filter tabs: `All / 全部`, `Seller / 卖房指南`, `Buyer / 买房指南`, `About Cindy / 关于 Cindy` using existing `.tabs` / `.tab` classes.
- Display category badge (`.tag`), date, localized title/excerpt, visible tags (excluding `cat:*`), and bilingual indicator (`EN · 中文`) on cards that have both titles.
- All post links use `langPath('/blog/' + encodeURIComponent(p.slug), lang)`.
- Call `applyHeadMeta` with localized title, description, canonical, and EN/ZH `hreflang`.

- [ ] **Step 2: Upgrade `BlogPost` in `src/pages/Blog.tsx`**

- Show back link (`langPath('/blog', lang)`), category badge, date, visible topic/neighborhood tags, and an inline one-click language switch link (`阅读中文版` ↔ `Read in English`) pointing to the alternate URL when both languages exist.
- If the requested language copy is missing (`!postHasLang(post, lang)`), show a subtle notice banner and pass `noindex: true` via `buildAlternates` to `applyHeadMeta`.
- Call `applyHeadMeta` with `buildPostJsonLd(post, lang)`.
- Render up to 3 related posts from the same category below the article body (using `data?.posts`).

- [ ] **Step 3: Add responsive CSS rules in `src/site.css`**

Add matte dark-theme styles for `.embed-yt` (16:9 responsive iframe wrapper), `.article .body h3`, `ul`/`ol`, `blockquote`, `.tbl-wrap table`, `.post-meta-bar`, `.lang-pill`, and `.related-posts`.

- [ ] **Step 4: Build and type-check**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm test && npm run build`
Expected: `tsc -b && vite build` passes cleanly with zero errors.

- [ ] **Step 5: Commit**

```bash
git add src/pages/Blog.tsx src/site.css
git commit -m "feat: add blog categories, bilingual switch, YouTube/rich markdown styling, and SEO head"
```

---

### Task 5: Video Section 3-Category Bilingual Upgrade & Home Links (`Cindy-Yang-Site`)

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/site.css`

**Interfaces:**
- Consumes: `VIDEO_CATEGORIES`, `resolveVideoCategory` (`src/lib/categories.ts`); `langPath`, `useLang` (`src/lib/lang.tsx`); `applyHeadMeta`, `buildAlternates`, `buildHomeJsonLd` (`src/lib/seo.ts`)
- Produces: categorized `#videos` section with 3 bilingual tabs (`独家代理房源` / `Exclusive Listings`, `卖房秘籍` / `Seller Playbook`, `成长感悟` / `Growth & Insights`) + `All / 全部`, dual-language card titles, and `RealEstateAgent` JSON-LD on Home.

- [ ] **Step 1: Upgrade `#videos` and `VideoCard` in `src/pages/Home.tsx`**

- Add `videoCat` state (`'all' | VideoCategory`, default `'all'`), render tabs (`All / 全部` + the 3 `VIDEO_CATEGORIES` with bilingual labels and item counts).
- Filter `data.videos` via `resolveVideoCategory(v)`. When a selected category has 0 videos, render a clean frosted `.glass` bilingual empty state ("New videos coming soon · 精彩视频即将上线").
- Update `VideoCard` to show **both EN and ZH titles** gracefully:
  - Category micro-label in Gaea gold (e.g., `EXCLUSIVE LISTINGS · 独家代理房源`).
  - Primary title line in active language (`title_en` on `/`, `title_zh || title_en` on `/zh/`).
  - Secondary title line in the other language whenever both `title_en` and `title_zh` are present and distinct (styled smaller, softer ivory opacity).
  - Localized subtitle line when present.
- Update Home's blog links (`/blog/from-cadet-to-founder` and latest 3 posts) to use `langPath(..., lang)`.
- Call `applyHeadMeta` on `Home` with localized title/description, `buildAlternates('/', lang, true, true)`, and `buildHomeJsonLd(lang)`.

- [ ] **Step 2: Style dual-language video cards in `src/site.css`**

Add `.vid .cat-label`, `.vid .cap-main`, `.vid .cap-alt`, `.vid .cap-sub`, `.vids-empty` matching the dark matte luxury theme (`.dark .glass`, `--gaea` gold accent, balanced line height and card alignment).

- [ ] **Step 3: Build, type-check, and visually inspect in dev/preview if needed**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm test && npm run build`
Expected: Zero TypeScript or Vite errors.

- [ ] **Step 4: Commit**

```bash
git add src/pages/Home.tsx src/site.css
git commit -m "feat: add 3 video categories with bilingual card titles and Home JSON-LD"
```

---

### Task 6: Build-Time Dual-Language Pre-rendering, Sitemap, Robots & `llms.txt` (`Cindy-Yang-Site`)

**Files:**
- Create: `scripts/prerender.mjs`
- Modify: `package.json`
- Create: `.github/workflows/rebuild-static.yml`
- Test: `tests/prerender.test.ts`

**Interfaces:**
- Consumes: `md`, `esc`, `extractFaqs` (`src/lib/format.ts`); `resolvePostCategory`, `postHasLang`, `visiblePostTags` (`src/lib/categories.ts`); `SITE_ORIGIN`, `SERVED_CITIES`, `buildAlternates`, `buildHomeJsonLd`, `buildPostJsonLd` (`src/lib/seo.ts`)
- Produces:
  - `export function renderHtmlShell(template: string, opts: RenderPageOpts): string`
  - `export function generateSitemap(posts: Post[]): string`
  - `export function generateRobots(): string`
  - `export function generateLlmsTxt(posts: Post[]): string`
  - CLI entrypoint in `scripts/prerender.mjs` invoked by `npm run build` (respects `SKIP_PRERENDER=1` and `PRERENDER_API_URL`, defaults to `https://cindy.gaearealty.com/api/v1/agent-site/cindy`).

- [ ] **Step 1: Write failing tests in `tests/prerender.test.ts`**

Test:
- `renderHtmlShell` injects `<html lang="zh">`, `<title>`, `<meta name="description">`, `<link rel="canonical">`, `hreflang` links, `<script type="application/ld+json">`, and semantic HTML inside `<div id="root">...</div>` (no empty root!).
- `generateSitemap` outputs both `/blog/<slug>` and `/zh/blog/<slug>` with `xhtml:link` alternates for bilingual posts, and **only** the populated URL (no missing-language URL or broken alternate) for single-language posts.
- `generateRobots` explicitly allows `Googlebot`, `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot` and declares `Sitemap: https://cindy.gaearealty.com/sitemap.xml`.
- `generateLlmsTxt` lists Cindy Yang, Gaea Realty, all 10 Santa Clara County cities, and published EN + ZH post URLs.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/prerender.test.ts`
Expected: FAIL (`scripts/prerender.mjs` not found).

- [ ] **Step 3: Implement `scripts/prerender.mjs`, wire `package.json`, and add `.github/workflows/rebuild-static.yml`**

- `scripts/prerender.mjs` runs natively on Node 24 (importing TS helpers directly via Node's native TS stripping or keeping shared helpers in `.ts`), writes:
  - `dist/index.html` (enhanced EN home with JSON-LD + hreflang), `dist/zh/index.html`
  - `dist/blog/index.html`, `dist/zh/blog/index.html`
  - `dist/blog/<slug>/index.html` (when EN exists), `dist/zh/blog/<slug>/index.html` (when ZH exists)
  - `dist/sitemap.xml`, `dist/robots.txt`, `dist/llms.txt`
- When `SKIP_PRERENDER=1`, exit 0 with a clear log line; otherwise fetch live API and throw a clear error if unreachable so CI never silently deploys un-prerendered pages.
- Update `package.json` `"build": "tsc -b && vite build && node scripts/prerender.mjs"` and add `"build:fast": "tsc -b && vite build"`.
- Create `.github/workflows/rebuild-static.yml` (manual `workflow_dispatch` + commented twice-daily cron ready to enable once `FIREBASE_TOKEN` secret is added).

- [ ] **Step 4: Run unit tests + live pre-render build verification**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm test && SKIP_PRERENDER=1 npm run build`
Then run live pre-render check (with network if needed): `npm run build` and verify `dist/blog/from-cadet-to-founder/index.html`, `dist/zh/blog/from-cadet-to-founder/index.html`, `dist/sitemap.xml`, `dist/robots.txt`, and `dist/llms.txt` contain full HTML + JSON-LD + `hreflang`.
Expected: All files generated and non-empty with real rendered article content.

- [ ] **Step 5: Commit**

```bash
git add scripts/prerender.mjs package.json .github/workflows/rebuild-static.yml tests/prerender.test.ts
git commit -m "feat: add build-time bilingual GEO pre-rendering, sitemap, robots.txt, and llms.txt"
```

---

### Task 7: G-Force Admin UI & Backend Contract (`shuoranz/gforce-frontend`)

**Files:**
- Clone repo to `/Users/sean/.gemini/antigravity/scratch/gforce-frontend` on a new branch `feat/cindy-blog-video-geo`
- Modify: `src/features/agent-site-admin/KindTab.tsx`
- Create: `backend-requests/016-cindy-blog-video-geo.md`

**Interfaces:**
- Consumes: `agentSiteApi` (`src/features/agent-site-admin/api.ts`), `backend-requests/TEMPLATE.md`
- Produces:
  - Category `<select>` in `FIELDS.post` (`seller`, `buyer`, `about-cindy`) and `FIELDS.video` (`exclusive-listings`, `seller-playbook`, `growth-insights`).
  - Pre-backend safe save logic: on `post` save, automatically sync `cat:<category>` into `tags` (removing stale `cat:*` tags) and avoid sending unknown top-level `category` when not supported (or strip only if not in backend whitelist — verify exact behavior safely so live saves never HTTP 400).
  - Updated `body_en` / `body_zh` hints documenting YouTube embed URLs and `## FAQ` + `### Question` syntax.
  - `backend-requests/016-cindy-blog-video-geo.md` passing `gforce-frontend`'s `npm test` validator.

- [ ] **Step 1: Clone `shuoranz/gforce-frontend` and inspect `tests/`**

Run: `gh repo clone shuoranz/gforce-frontend /Users/sean/.gemini/antigravity/scratch/gforce-frontend` and create branch `git checkout -b feat/cindy-blog-video-geo`. Read `tests/` to see exact `backend-requests/` test assertions.

- [ ] **Step 2: Write `backend-requests/016-cindy-blog-video-geo.md` following `TEMPLATE.md`**

Include all required headings (`Why`, `Frontend changes`, `Changes to existing responses`, `Data to store`, `Anything else`) specifying:
- `post.category` (`'seller' | 'buyer' | 'about-cindy'`), `video.category` (`'exclusive-listings' | 'seller-playbook' | 'growth-insights'`) in `agentsite/fields.js`, returned on `GET /api/v1/agent-site/:key` and `GET /api/v1/agent-site/:key/posts/:slug`.
- Phase-2 dynamic SSR/sitemap request for `/blog/:slug` and `/zh/blog/:slug`.

- [ ] **Step 3: Update `src/features/agent-site-admin/KindTab.tsx`**

- Add `category` select option to `post` and `video` editors, show category badge in `titleOf`, add GEO/YouTube Markdown hint on body fields.
- Ensure pre-backend safety: derive initial `post.category` from `item.category` or `cat:*` in `item.tags`; on save for `post`, write `cat:<category>` into `tags` (deduplicated) so `Cindy-Yang-Site` displays categories immediately without risking backend HTTP 400; document how to drop tag mirroring once `016` ships.

- [ ] **Step 4: Run `npm test` and `npm run build` in `gforce-frontend`**

Run: `cd /Users/sean/.gemini/antigravity/scratch/gforce-frontend && npm ci && npm test && npm run build`
Expected: All `gforce-frontend` tests (including backend-request schema check) and production build PASS.

- [ ] **Step 5: Commit on `feat/cindy-blog-video-geo`**

```bash
git add backend-requests/016-cindy-blog-video-geo.md src/features/agent-site-admin/KindTab.tsx
git commit -m "feat(agent-site-admin): add blog/video categories and backend request 016"
```

---

### Task 8: Hyper-local 10-City GEO Topic Matrix & Verified Santa Clara Facts (`Cindy-Yang-Site`)

**Files:**
- Create: `content/santa-clara-facts.md`
- Create: `content/topic-matrix.json`
- Create: `content/TOPIC_MATRIX.md`
- Test: `tests/matrix.test.ts`

**Interfaces:**
- Consumes: `SERVED_CITIES` (`src/lib/seo.ts`), `BlogCategory` (`src/lib/categories.ts`)
- Produces:
  - `content/santa-clara-facts.md`: verified baseline Santa Clara County documentary transfer tax (\$1.10/\$1,000), city transfer taxes (Palo Alto \$3.30/\$1,000, Mountain View \$3.30/\$1,000, San Jose \$3.30/\$1,000 + Measure E tiers), Prop 19 base-year value transfer rules, California TDS/NHD/closing cost framework.
  - `content/topic-matrix.json`: 60+ structured EN/ZH hyper-local topics spanning all 10 cities down to Nextdoor neighborhoods (South Palo Alto, Midtown, Palo Verde, North Los Altos, Monta Vista, Willow Glen, Almaden Valley, Evergreen, Birdland, Old Quad, etc.), all buyer/seller personas (first-time buyer, investment/ADU/1031, upgrade, downgrade, retire/Prop 19, seller net sheet, transfer tax, feng shui), and all `about-cindy` pillars (women, growth, family, health, financial freedom, career, education).
  - `content/TOPIC_MATRIX.md`: human-readable summary table for quick review.

- [ ] **Step 1: Write failing matrix validation test in `tests/matrix.test.ts`**

Assert:
- `content/topic-matrix.json` parses cleanly and contains ≥ 60 topics with unique `id` and `slug`.
- Every topic has valid `category` (`seller` | `buyer` | `about-cindy`), `status` (`queued` | `drafted` | `approved` | `published`), non-empty `title_en`, `title_zh`, `query_en`, `query_zh`, `intent`, `funnel_stage`.
- Every one of the 10 `SERVED_CITIES` appears at least 4 times with non-empty `neighborhood` values.
- `about-cindy` covers all required pillars (`women`, `growth`, `family`, `health`, `financial-freedom`, `career`, `education`).
- Zero excluded cities (Campbell, Milpitas, Morgan Hill, Gilroy, Monte Sereno) appear as target cities.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && node --test tests/matrix.test.ts`
Expected: FAIL (`content/topic-matrix.json` not found).

- [ ] **Step 3: Create `content/santa-clara-facts.md`, `content/topic-matrix.json`, and `content/TOPIC_MATRIX.md`**

Verify city transfer tax rates via official sources or mark clearly in `santa-clara-facts.md` with effective date/source URLs. Populate 64+ rich AnswerThePublic-funnel hyper-local topics across all 10 cities + `About Cindy`.

- [ ] **Step 4: Run test suite**

Run: `cd /Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site && npm test`
Expected: All tests including `tests/matrix.test.ts` PASS.

- [ ] **Step 5: Commit**

```bash
git add content/santa-clara-facts.md content/topic-matrix.json content/TOPIC_MATRIX.md tests/matrix.test.ts
git commit -m "feat: add 10-city hyper-local GEO topic matrix and Santa Clara facts reference"
```

---

### Task 9: Daily 09:00 & 15:30 PT Blog Automations & Publish Helper

**Files:**
- Create: `/Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site/scripts/publish-draft.mjs`
- Create: `/Users/sean/.gemini/config/sidecars/cindy-blog-morning/sidecar.json`
- Create: `/Users/sean/.gemini/config/sidecars/cindy-blog-afternoon/sidecar.json`

**Interfaces:**
- Consumes: `content/topic-matrix.json`, `content/santa-clara-facts.md`, `gmail` plugin CLI (`ongoing@gmail.com` → `Bayareacindyyang@gmail.com`), `automation/SKILL.md` schema
- Produces:
  - Two Antigravity schedule sidecars (`cindy-blog-morning` at `CRON_TZ=America/Los_Angeles 0 9 * * *` and `cindy-blog-afternoon` at `CRON_TZ=America/Los_Angeles 30 15 * * *`), NOT auto-enabled, with self-contained prompts that pick the next queued topic, draft full native EN + ZH GEO Markdown (with FAQ + optional YouTube slot + `[VERIFY]` / `[PERSONAL STORY SLOT]` callouts), save to `content/drafts/YYYY-MM-DD-<slug>.json`, mark `drafted`, and email the **full EN + ZH draft inline** to `Bayareacindyyang@gmail.com`.
  - `scripts/publish-draft.mjs`: takes a draft JSON path + G-Force token (from env `GFORCE_TOKEN`) to PUT the approved post to `/api/v1/agent-site/cindy/admin/items/post` (with `cat:<category>` synced in `tags`), mark topic `published`, and optionally run `npm run build` for static pre-render refresh.

- [ ] **Step 1: Implement `scripts/publish-draft.mjs` with `--dry-run` validation**

Test dry-run mode on a sample payload so request formatting, `cat:<category>` tag sync, and slug validation are verified without mutating production.

- [ ] **Step 2: Create `cindy-blog-morning` and `cindy-blog-afternoon` `sidecar.json` files**

Follow `automation/SKILL.md` strictly: snake_case fields (`restart_policy: "always"`, `display_name`, `description`, `agent_permissions`), absolute paths, `"--"` before prompt, verified grants only (`read_file`, `write_file`, `command(gmail ...)` — verify exact `gmail` CLI syntax from `/Users/sean/.gemini/config/plugins/gmail/skills/gmail/SKILL.md` first!). Never touch `user_config.json`.

- [ ] **Step 3: Commit repo helper (`scripts/publish-draft.mjs`)**

```bash
git add scripts/publish-draft.mjs
git commit -m "feat: add approved draft publisher helper for G-Force cindy-site"
```

---

### Task 10: Twice-Daily AiM Radar Research Automation (`Sean Chen` / `Gaea Realty`)

**Files:**
- Create: `/Users/sean/.gemini/config/sidecars/sean-aim-radar-monitor/sidecar.json`
- Create: `/Users/sean/.gemini/antigravity/scratch/Cindy-Yang-Site/content/radar-reports/.gitkeep`

**Interfaces:**
- Consumes: `https://radar.aimarketingacademy.com/`, `gmail` plugin CLI (`ongoing@gmail.com` → `Bayareacindyyang@gmail.com`), `automation/SKILL.md` schema
- Produces:
  - `sean-aim-radar-monitor` schedule sidecar (`CRON_TZ=America/Los_Angeles 0 10,16 * * *`), NOT auto-enabled, querying **Sean Chen** / **Gaea Realty**, capturing on-page scores or falling back to `ongoing@gmail.com` email read-back if email-gated, saving `content/radar-reports/YYYY-MM-DD-HH.md`, emailing summary to `Bayareacindyyang@gmail.com`, and stopping cleanly without bypassing any CAPTCHA/anti-bot gate.

- [ ] **Step 1: Create `content/radar-reports/.gitkeep` and `sean-aim-radar-monitor/sidecar.json`**

Follow `automation/SKILL.md` strictly (exact verified tool/command grants only, never auto-enabled).

- [ ] **Step 2: Present Automations Dashboard link & offer Step-5 test runs**

Per `automation/SKILL.md`, list all 3 automation display names (`Cindy Blog Morning GEO Draft`, `Cindy Blog Afternoon GEO Draft`, `Sean Chen AiM Radar Monitor`), provide `[Open Automations Dashboard](sidecar://dashboard)`, and offer to execute a live test run of the morning draft + AiM Radar probe to verify permissions and confirm whether AiM Radar displays results on-page or requires `ongoing@gmail.com` email delivery.
