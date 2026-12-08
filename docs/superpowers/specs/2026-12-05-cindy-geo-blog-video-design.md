# Cindy Yang Site — Bilingual GEO/AEO Blog, Categorized Video Showcase & Automated Content Operations Design

**Date:** 2026-12-05
**Repos:**
- Frontend: `eucaGit/Cindy-Yang-Site` (branch `g-force`, live at `https://cindy.gaearealty.com/`)
- Admin UI & Backend Contract: `shuoranz/gforce-frontend` (`gforce.gaearealty.com/admin/cindy-site`)
- Backend (private, contract-only): `gaea-backend` (Cloud Run `us-central1`)

---

## 1. Intent & Why

Cindy Yang's website (`https://cindy.gaearealty.com/`) currently acts as a bilingual single-page portfolio backed by G-Force, but it cannot capture organic or AI-search (ChatGPT, Google AI Overviews, Perplexity) traffic effectively:

1. Opening `https://cindy.gaearealty.com/` switches to Chinese automatically for Chinese-locale browsers because language selection relies on `navigator.language` and `localStorage` on a single URL.
2. Blog posts are rendered purely client-side on a single `/blog/:slug` URL in only one language at a time, with no static HTML, no `hreflang`, no structured data (`Article` / `FAQPage`), no categories, and no YouTube video embed support. AI crawlers that do not execute JavaScript only see `<div id="root"></div>`.
3. The Video section displays 20 flat home-tour cards with single-language titles and no categorization.
4. There is no repeatable hyper-local GEO/AEO content pipeline or AI-visibility tracking loop.

The goal is to turn the site into a bilingual GEO/AEO hub for 10 core Santa Clara County cities (down to Nextdoor-level neighborhoods) plus Cindy's personal-growth pillars, while keeping the existing dark matte Gaea aesthetic and launching without blocking on private backend timelines.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Part 1A (`Cindy-Yang-Site` frontend):**
  - URL-driven bilingual routing: `/` is always English by default; `/zh/` is Chinese (`/ZH/*` redirects to `/zh/*`). One-click EN/中文 switcher navigates between corresponding EN and ZH URLs.
  - Pre-prepared dual EN/ZH blog content indexed as separate crawlable HTML pages at build time, complete with `hreflang`, `canonical`, OpenGraph, `Article` + `FAQPage` + `RealEstateAgent` JSON-LD, `sitemap.xml`, `robots.txt`, and `llms.txt`.
  - Blog categories: `Seller`, `Buyer`, `About Cindy` (plus `All`). `Seller` and `Buyer` cover Silicon Valley hyper-local real estate GEO/AEO; `About Cindy` covers women's empowerment, personal growth, family, health, financial freedom, career development, and education.
  - Markdown renderer (`src/lib/format.ts`) supports YouTube video embeds (responsive `youtube-nocookie.com` iframe), `###` subheadings, bullet/numbered lists, Markdown tables, and FAQ blocks.
  - Video section (`#videos`) organized into 3 categories: **独家代理房源 (`Exclusive Listings`)**, **卖房秘籍 (`Seller Playbook`)**, and **成长感悟 (`Growth & Insights`)**, displaying bilingual ZH + EN titles cleanly on every card. All 20 existing videos default to `Exclusive Listings`.
- **Part 1B (`shuoranz/gforce-frontend` + backend contract):**
  - Add native `category` dropdown fields to `post` and `video` editors in `src/features/agent-site-admin/KindTab.tsx`, plus bilingual/GEO helper hints.
  - Follow `gforce-frontend` repo rules: add `backend-requests/016-cindy-blog-video-geo.md` (requesting native `category` storage on `post` and `video`, optional FAQ/neighborhood metadata, and backend dynamic SSR for crawlers) and update `dev-mocks/routes.ts`.
  - Ensure immediate launch compatibility before backend merges: blog categories fall back cleanly to a `tags` prefix convention (`cat:seller`, `cat:buyer`, `cat:about-cindy`) and video categories default to `exclusive-listings` (or optional local override map).
- **Part 2 (Hyper-local GEO Topic Matrix & Daily Workflow):**
  - Build a structured Topic Matrix across the **10 selected Santa Clara County cities**: Palo Alto, Los Altos, Los Altos Hills, Mountain View, Cupertino, Saratoga, Los Gatos, Sunnyvale, Santa Clara, San Jose — broken down to Nextdoor-level neighborhoods (e.g., South Palo Alto, Midtown, Palo Verde, Old Palo Alto, Monta Vista, Willow Glen, Almaden Valley, etc.) and AnswerThePublic-style multi-turn buyer/seller intents (first-time buyer, investment property, upgrade, downgrade, retire, closing costs/transfer tax, seller net sheet, feng shui, ADU/remodel) alongside `About Cindy` pillars.
  - Configure two scheduled daily automations (**09:00** and **15:30 America/Los_Angeles**) that select the next matrix topic, draft comprehensive pre-prepared EN + ZH GEO articles (with FAQ & optional YouTube embed slot), save drafts to a tracked workspace queue, and email an approval reminder to `Bayareacindyyang@gmail.com` via Gmail (`ongoing@gmail.com`). Approved drafts are published to `/admin/cindy-site`.
- **Part 3 (AiM Radar Visibility Research):**
  - Configure a twice-daily scheduled research automation for `https://radar.aimarketingacademy.com/` targeting **Sean Chen** at **Gaea Realty**, reporting scores, visibility gaps, and recommendations to `Bayareacindyyang@gmail.com`.

### Non-Goals
- Migrating `Cindy-Yang-Site` from Vite + React to Next.js, Astro, or another framework.
- Publishing or syncing blog posts to the GAEA main brokerage site (`/admin/website/content`). Only Cindy's personal site (`/admin/cindy-site`) is in scope.
- Auto-publishing unapproved AI drafts directly to production without user sign-off.
- Real-time client-side machine translation.

### Anti-Goals
- Never auto-switch `/` to Chinese based on `navigator.language` or `localStorage`.
- Never serve empty `<div id="root"></div>` HTML to search engines or AI crawlers for blog routes.
- Never break legacy links (`/index.html`, `/blog.html?p=<slug>`, `/blog/:slug`, `/admin/*`).
- Never fabricate real estate statistics/tax rates in blog drafts, and never attempt to bypass CAPTCHAs or anti-bot gates on `radar.aimarketingacademy.com`.

---

## 3. Constraints

1. **Private Backend (`gaea-backend`):** Source code is owned by the G-Force team and is not accessible from this environment. Backend schema and SSR changes must be specified cleanly in `shuoranz/gforce-frontend/backend-requests/016-cindy-blog-video-geo.md`.
2. **Firebase Hosting SPA Rewrite:** `firebase.json` rewrites `/api/**` and `/media/**` to Cloud Run `gaea-backend` and `**` to `/index.html`. Firebase Hosting serves static files in `dist/` **before** applying the `**` fallback rewrite — which enables build-time static HTML pre-rendering (`dist/blog/<slug>/index.html`, `dist/zh/blog/<slug>/index.html`) with zero hosting infrastructure changes.
3. **Notification Channel:** Gmail plugin is authenticated as `ongoing@gmail.com`; reminders and research reports are emailed to `Bayareacindyyang@gmail.com`.
4. **Scheduled Automations:** Antigravity schedule sidecars live under `~/.gemini/config/sidecars/<id>/sidecar.json` and require the user to enable them in the Automations dashboard (never auto-enabled by the agent).
5. **External Form Gate on AiM Radar:** `radar.aimarketingacademy.com` is an external lead-gated web tool. If it requires CAPTCHA verification, SMS/email OTP, or blocks automated/random contact inputs, the automation must stop and report the exact block to the user rather than circumventing it.

---

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **1. Dual-Track (Pre-render + Admin UI + Backend Contract)** | Upgrade `Cindy-Yang-Site` with URL-based EN/ZH routing, categories, YouTube/rich Markdown, and build-time static HTML pre-rendering for all EN/ZH blog routes; update `gforce-frontend` admin UI and submit `backend-requests/016-*.md`. | Launches immediately with full AI-crawler indexability; zero backend blocking. Until backend adds dynamic SSR, newly published posts require a frontend rebuild/deploy (automatable via GitHub Action or post-publish hook) to refresh static HTML. | **Picked by user** |
| **2. Backend-First Pure Dynamic SSR** | Submit backend request and wait for `gaea-backend` team to ship `category` fields and dynamic SSR before updating frontend. | Zero rebuild needed on publish, but completely blocked on private backend schedule. | Rejected |
| **3. Framework Rewrite (Next.js / Astro)** | Replace Vite SPA with SSR framework and new hosting runtime. | High migration cost, breaks simple Firebase Hosting setup, unnecessary complexity. | Rejected |

---

## 5. Detailed Design

### Part 1A: `Cindy-Yang-Site` Frontend

#### 1. URL-Driven Bilingual Routing (`src/lib/lang.tsx`, `src/App.tsx`, `src/components/Chrome.tsx`)
- **Language source of truth = URL pathname** (no `navigator.language` auto-detection, no `localStorage` overriding `/`):
  - English (default): `/`, `/blog`, `/blog/:slug`
  - Chinese: `/zh`, `/zh/`, `/zh/blog`, `/zh/blog/:slug`
  - Case-insensitive redirect: `/ZH` and `/ZH/*` immediately redirect (`replace`) to lowercase `/zh` or `/zh/*`.
- **One-click Switcher (`Nav`):**
  - Clicking `中文` from `/blog/palo-alto-transfer-tax` navigates to `/zh/blog/palo-alto-transfer-tax` (preserving hash/query).
  - Clicking `EN` from `/zh/blog/palo-alto-transfer-tax` navigates to `/blog/palo-alto-transfer-tax`.
  - All internal `<Link>` calls in `Nav`, `Footer`, `Home`, and `Blog` use a helper `langPath(path, lang)` so staying in `/zh/...` keeps the user in Chinese across navigation, and `/` stays in English.
  - `document.documentElement.lang` syncs to `'zh-Hans'` on `/zh/*` (matching `[lang=zh]` CSS via prefix or keeping `lang="zh"` on `<html>` so existing `html[lang=zh]` CSS rules continue working without churn; builder call: keep `html[lang="zh"]` for CSS compatibility and use `zh-Hans` in `hreflang` links).
- **Legacy Redirects Preserved:** `/index.html` → `/`, `/blog.html?p=<slug>` → `/blog/<slug>`, `/blog.html` → `/blog`, `/admin/*` → `https://gforce.gaearealty.com/admin/cindy-site`.

#### 2. Blog Categories & Page Layout (`src/pages/Blog.tsx`)
- **3 Canonical Categories** (stable keys):
  - `seller` — EN: `Seller` / ZH: `卖房指南`
  - `buyer` — EN: `Buyer` / ZH: `买房指南`
  - `about-cindy` — EN: `About Cindy` / ZH: `关于 Cindy` (covering women, growth, family, health, financial freedom, career, education)
- **Category Resolution (Backward-Compatible Fallback):**
  1. If `post.category` is present and valid (`seller` | `buyer` | `about-cindy`), use it.
  2. Otherwise check `post.tags` for `cat:seller`, `cat:buyer`, `cat:about-cindy` (or bare `seller`, `buyer`, `about-cindy`).
  3. Otherwise default to `about-cindy` if tags include `growth` / `women` / `education` / `family` / `leadership` (so existing `from-cadet-to-founder` automatically lands under `About Cindy`), else `seller`.
  - Hide internal `cat:*` prefix tags from visible tag pills on the page.
- **Blog List UI (`/blog` & `/zh/blog`):**
  - Filter tabs (`All` / `Seller` / `Buyer` / `About Cindy`, localized) synced with `?cat=<key>` query param for shareable category links.
  - Card shows cover, category badge, date, localized title, localized excerpt, and subtle "EN / 中文 available" indicator when both copies exist.
- **Blog Post UI (`/blog/:slug` & `/zh/blog/:slug`):**
  - Category badge + date + neighborhood/topic tags.
  - Inline one-click language switch pill near the article header ("阅读中文版" on EN page → `/zh/blog/:slug`; "Read in English" on ZH page → `/blog/:slug`) in addition to top nav toggle.
  - Related posts block (same category, up to 3) for internal linking / GEO crawl depth.
  - Existing valuation CTA card preserved at bottom.

#### 3. Rich Markdown & YouTube Embeds (`src/lib/format.ts`)
Extend `md()` while preserving strict escape-first XSS safety:
- **YouTube embed syntax:** A standalone paragraph containing a YouTube URL (`https://www.youtube.com/watch?v=<id>`, `https://youtu.be/<id>`, `https://www.youtube.com/shorts/<id>`, or `https://www.youtube.com/embed/<id>`) renders a responsive 16:9 `youtube-nocookie.com/embed/<id>` iframe container (`.embed-yt`). Validate `<id>` strictly against `/^[\w-]{11}$/`.
- **Additional GEO-essential Markdown blocks:**
  - `### Heading` → `<h3>` (plus anchor `id` slugs for deep links)
  - Unordered (`- ` / `* `) and ordered (`1. `) lists → `<ul>` / `<ol>`
  - Blockquotes (`> `) → `<blockquote>` (ideal for key-takeaway / direct-answer callout boxes that AI engines quote)
  - Pipe tables (`| col | col |`) → `<div class="tbl-wrap"><table>...</table></div>` (ideal for seller net sheets, transfer tax comparisons, neighborhood school/price tables)
  - Inline `` `code` `` and `*italic*`
  - Existing `##`, `![alt](src)`, `**bold**`, `[text](url)` unchanged and unit-tested in `tests/format.test.ts`.

#### 4. Video Section Upgrade (`src/pages/Home.tsx`, `src/site.css`, `src/lib/api.ts`)
- **3 Video Categories** (tabs above `.vids` grid, styled using existing `.tabs` / `.tab` dark matte pills):
  1. `exclusive-listings` — ZH: `独家代理房源` / EN: `Exclusive Listings`
  2. `seller-playbook` — ZH: `卖房秘籍` / EN: `Seller Playbook`
  3. `growth-insights` — ZH: `成长感悟` / EN: `Growth & Insights`
  - Plus an `All` / `全部` tab first (or default to `Exclusive Listings` when other tabs are empty — builder call: include `All` / `全部` plus the 3 category tabs; when a category has 0 videos yet, show a clean bilingual "Coming soon / 即将更新" placeholder rather than hiding the category tab so Cindy's 3-category structure is immediately visible).
- **Video Category Resolution (Backward-Compatible):**
  1. Read `video.category` if present from G-Force backend.
  2. Otherwise check optional checked-in override map `src/lib/videoCategories.ts` (keyed by YouTube video ID → `'exclusive-listings' | 'seller-playbook' | 'growth-insights'`), allowing Cindy to populate all 3 tabs immediately even before `gaea-backend` adds `video.category`.
  3. Default to `'exclusive-listings'` for all unmapped videos (matches user confirmation that all 20 current videos are Exclusive Listings).
- **Bilingual Card Title Layout (Always Shows Both ZH & EN):**
  ```
  +----------------------------------------+
  |  [16:9 YouTube Thumbnail + Gold Play]  |
  +----------------------------------------+
  |  EXCLUSIVE LISTINGS · 独家代理房源       |  <-- subtle gold eyebrow/badge (optional)
  |  1033 Yorktown Dr, Sunnyvale           |  <-- Primary line (current page lang, crisp ivory)
  |  桑尼维尔 1033 Yorktown Dr 独家代理      |  <-- Secondary line (other lang, muted warm tint)
  |  Sold · Santa Clara                    |  <-- Subtitle (localized, if present)
  +----------------------------------------+
  ```
  - If `title_zh` is empty on an existing video, display `title_en` cleanly without an awkward blank second line (and during Part 1 implementation, keep layout balanced for mixed-completeness items).

#### 5. GEO / AEO Crawlability & Pre-rendering (`scripts/prerender.mjs`, `firebase.json`, `index.html`)
- **Head Metadata & Structured Data (both runtime React & pre-rendered static HTML):**
  - Dynamic `<title>`, `<meta name="description">`, `<link rel="canonical">`.
  - Bidirectional `hreflang` tags on every page:
    - `<link rel="alternate" hreflang="en" href="https://cindy.gaearealty.com/blog/<slug>">`
    - `<link rel="alternate" hreflang="zh-Hans" href="https://cindy.gaearealty.com/zh/blog/<slug>">`
    - `<link rel="alternate" hreflang="x-default" href="https://cindy.gaearealty.com/blog/<slug>">`
  - JSON-LD injected into `<head>`:
    - Home (`/`, `/zh/`): `RealEstateAgent` + `Person` (Cindy Yang, Gaea Realty, `areaServed` listing the 10 Santa Clara County cities).
    - Blog Post (`/blog/:slug`, `/zh/blog/:slug`): `BlogPosting` / `Article` (`inLanguage: "en"` or `"zh-Hans"`, `author`, `publisher`, `datePublished`, `about` city/neighborhood entities) + `FAQPage` (auto-extracted from `## FAQ` / `## 常见问题` `### Question` + answer blocks so Google AI Overviews and ChatGPT ingest Q&A pairs directly).
- **Single-Language Post Handling (Builder/Architect Call — SEO Safety):**
  - If a post has both EN and ZH (`title` + `body` non-empty), pre-render both `/blog/<slug>/index.html` and `/zh/blog/<slug>/index.html` and emit bidirectional `hreflang` + sitemap entries.
  - If a post only has one language populated (e.g., EN only), pre-render **only** that language's static page, include only that URL in `sitemap.xml`, and omit the untranslated `hreflang` alternate. If a visitor manually opens the missing-language URL (e.g., `/zh/blog/<slug>`), render the fallback copy with `<meta name="robots" content="noindex">`, `<link rel="canonical">` pointing to the populated language URL, and a concise notice.
- **Build-Time Pre-rendering (`npm run build`):**
  - Lightweight pure-Node script `scripts/prerender.mjs` (zero Puppeteer/Playwright dependency) runs after `vite build`:
    1. Fetches live public API (`https://cindy.gaearealty.com/api/v1/agent-site/cindy` + each post's `/posts/:slug`, configurable via `PRERENDER_API_URL`, gracefully skippable offline via `SKIP_PRERENDER=1`).
    2. Using `dist/index.html` as template, writes complete semantic HTML (head meta + `hreflang` + JSON-LD + rendered `<article>` body inside `<div id="root">`) to:
       - `dist/zh/index.html`
       - `dist/blog/index.html` and `dist/zh/blog/index.html`
       - `dist/blog/<slug>/index.html` and `dist/zh/blog/<slug>/index.html` for every published post
    3. Generates `dist/sitemap.xml` (listing `/`, `/zh/`, `/blog`, `/zh/blog`, and every EN + ZH blog post with `xhtml:link` alternates), `dist/robots.txt` (explicitly welcoming `Googlebot`, `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, pointing to sitemap), and `dist/llms.txt` (concise bilingual directory of Cindy Yang, Gaea Realty, 10 served cities, and published guides).
  - Add `/ZH/**` → `/zh/**` redirect rule in `firebase.json` (`redirects`) alongside client-side route redirect so even HTTP-level crawlers get a clean 301 redirect.
  - Optional GitHub Action (`.github/workflows/rebuild-static.yml`, disabled/manual until Firebase deploy token is configured) to allow automated daily rebuilds at 9:15 AM & 3:45 PM PT before backend dynamic SSR ships.

---

### Part 1B: `shuoranz/gforce-frontend` Admin UI & Backend Contract

- **Admin UI changes (`src/features/agent-site-admin/KindTab.tsx`):**
  - Add `category` select field to `FIELDS.post`:
    - `[['seller', 'Seller (卖房指南)'], ['buyer', 'Buyer (买房指南)'], ['about-cindy', 'About Cindy (关于 Cindy)']]`
  - Add `category` select field to `FIELDS.video`:
    - `[['exclusive-listings', 'Exclusive Listings (独家代理房源)'], ['seller-playbook', 'Seller Playbook (卖房秘籍)'], ['growth-insights', 'Growth & Insights (成长感悟)']]`
  - Update `body_en` / `body_zh` field hint to document YouTube URL auto-embed and FAQ `## FAQ` + `### Question` formatting.
  - Update `NEW.post` default `{ category: 'seller', date: ... }` and `NEW.video` default `{ category: 'exclusive-listings' }`.
  - Add category badge display in item list subtitle (`titleOf`) so Cindy can scan categories at a glance.
  - **Pre-Backend Write Safety (Builder/Architect Call):** Because `gaea-backend` validates fields against `agentsite/fields.js` and may reject unknown fields with HTTP 400, the `gforce-frontend` PR must **not** break live saves before `016-cindy-blog-video-geo.md` ships:
    - On `post`, mirror the selected category into `tags` as `cat:<category>` (replacing any prior `cat:*` tag) so saves work immediately against live `gaea-backend`; only send the top-level `category` payload field once backend support is enabled (or in `DEV_MOCKS=true`), per `gforce-frontend/CLAUDE.md`.
    - On `video`, gate sending top-level `category` behind backend support / `DEV_MOCKS=true`; until backend merges, `Cindy-Yang-Site` reads `video.category || VIDEO_CATEGORY_MAP[video.youtube] || 'exclusive-listings'`.
- **Backend Request (`backend-requests/016-cindy-blog-video-geo.md`):**
  - Follows `TEMPLATE.md` strictly with required headings (`Why`, `Frontend changes`, `Changes to existing responses`, `Data to store`, `Anything else`).
  - Requests:
    1. Persist `category` on `post` (`'seller' | 'buyer' | 'about-cindy'`, default `'about-cindy'` for existing bio posts or `'seller'`) and `video` (`'exclusive-listings' | 'seller-playbook' | 'growth-insights'`, default `'exclusive-listings'` for existing 20 videos) in `agentsite/fields.js` and return them on `GET /api/v1/agent-site/:key` and `GET /api/v1/agent-site/:key/posts/:slug`.
    2. (Phase-2 backend enhancement) Serve dynamic SEO HTML / `sitemap.xml` for `/blog/:slug` and `/zh/blog/:slug` directly from `gaea-backend` so new posts update without frontend rebuild.

---

### Part 2: Hyper-local GEO Topic Matrix & Daily Automation

- **10 Target Cities (Santa Clara County):**
  1. Palo Alto (e.g., South Palo Alto, Midtown, Palo Verde, Old Palo Alto, Professorville, Crescent Park, Barron Park, Charleston Meadows)
  2. Los Altos (North Los Altos, South Los Altos, Woodland Acres, Loyola Corners, Country Club)
  3. Los Altos Hills (Fremont Pines, Purissima, Robleda, Concepcion)
  4. Mountain View (Cuesta Park, Waverly Park, Old Mountain View, Monta Loma, Shoreline West, Rex Manor)
  5. Cupertino (Monta Vista, Rancho Rinconada, Garden Gate, Oak Valley, Seven Springs)
  6. Saratoga (Golden Triangle, Brookview, Saratoga Woods, Quito Village, Downtown Saratoga)
  7. Los Gatos (Almond Grove, Glenridge, Blossom Manor, Rinconada Hills, Downtown Los Gatos)
  8. Sunnyvale (Birdland, Cumberland, Heritage District, Cherry Chase, Ponderosa Park, Lakewood)
  9. Santa Clara (Old Quad, Rivermark, Killarney Farms, Briarwood, Mission Park)
  10. San Jose (Willow Glen, Almaden Valley, Evergreen, Silver Creek, Berryessa, Cambrian Park, Rose Garden, Santana Row / West San Jose)
- **Topic Matrix Artifact (`content/topic-matrix.json` + human-readable `content/TOPIC_MATRIX.md` in `Cindy-Yang-Site`):**
  - Structured dimensions:
    - **Category:** `seller` (~40%), `buyer` (~40%), `about-cindy` (~20%)
    - **Geo:** `city` + `neighborhood` (for `seller` & `buyer`; optional Silicon Valley context for `about-cindy`)
    - **Persona / Life-Stage:** first-time home buyer, investment property / 1031 / ADU, upgrade (move-up family), downgrade / empty nester, retire / Prop 19 tax-base transfer, women's empowerment / personal growth / family / health / financial freedom / career / education
    - **AnswerThePublic Funnel Pattern:** "How much / 多少钱" (transfer tax, seller net sheet, staging ROI), "Which / 怎么选" (neighborhood/school comparisons), "Mistakes / 避坑" (feng shui red flags, disclosure traps, foundation/solar liens), "Step-by-step / 流程" (selling timeline, contingent buy+sell)
    - **Status:** `queued` | `drafted` | `approved` | `published`
  - Seed initial matrix with **60+ concrete, hyper-local EN/ZH paired topics** covering all 10 cities and all `About Cindy` themes, ready for months of daily 2x cadence and expandable continuously.
- **Article GEO Standard (Every Draft):**
  - Pre-prepared native EN + native ZH pair (not literal word-for-word translation; culturally native phrasing matching how EN and ZH users actually ask ChatGPT/Google).
  - Structure optimized for AI citation: Direct Answer Summary (40–60 words at top) → Local Neighborhood Context → Breakdown / Comparison Table (e.g., Seller Net Sheet / Cost Table) → Actionable Checklist → Optional YouTube Video Embed slot → 4–6 AnswerThePublic-style `## FAQ` (`### Question`) blocks → Cindy Yang / Gaea Realty local credibility CTA.
- **Fact Sourcing & Accuracy Standard (Builder/Architect Call):**
  - Maintain a vetted local reference file `content/santa-clara-facts.md` containing verified Santa Clara County documentary transfer tax (\$1.10/\$1,000), city transfer taxes (e.g., Palo Alto, Mountain View, San Jose Measure E tiers), Prop 19 rules, and standard California disclosure/closing-cost frameworks.
  - Scheduled draft runs may also use live web search with explicit citations. Any current market stat (e.g., monthly median price or mortgage rate) that cannot be verified from a primary source must be flagged with `[VERIFY: ...]` and summarized at the top of the approval email.
  - For `About Cindy` drafts, generate full first-person EN + ZH prose grounded strictly in Cindy's verified bio (`Home.tsx` & `from-cadet-to-founder`) with explicit `[PERSONAL STORY SLOT]` markers where Cindy can drop a personal anecdote during review.
- **Daily Schedule, Approval & Publish Handoff (2 Antigravity Schedule Sidecars):**
  - `cindy-blog-morning`: `CRON_TZ=America/Los_Angeles 0 9 * * *` (daily 9:00 AM PT)
  - `cindy-blog-afternoon`: `CRON_TZ=America/Los_Angeles 30 15 * * *` (daily 3:30 PM PT)
  - Each run:
    1. Picks next `queued` topic from `content/topic-matrix.json` (alternating Seller/Buyer and periodic About Cindy) or proposes a fresh timely local topic.
    2. Generates full EN + ZH Markdown draft + metadata (`slug`, `category`, `tags`, `excerpt_en/zh`, optional YouTube link slot) and saves it to `content/drafts/YYYY-MM-DD-<slug>.json`.
    3. Sends an email reminder via Gmail (`ongoing@gmail.com` → `Bayareacindyyang@gmail.com`) with the **full EN + ZH draft inlined** (mobile-readable without opening local files), any `[VERIFY]` / `[PERSONAL STORY SLOT]` callouts at the top, and a direct link to `/admin/cindy-site`.
    4. Marks topic `drafted` in `content/topic-matrix.json`.
  - **Approved Publish & Static Refresh Flow (User Decision):**
    - Once the user approves a draft (with optional edits or YouTube link), the agent publishes the approved post to `/admin/cindy-site` (via the user's authenticated G-Force session/API) and runs a `Cindy-Yang-Site` static pre-render build + Firebase Hosting deploy so the new EN + ZH static HTML pages, `sitemap.xml`, and `llms.txt` go live immediately.
  - User enables the sidecars in the Automations dashboard; no auto-publish until user approves.

---

### Part 3: Twice-Daily AiM Radar Research Automation

- **Target:** `https://radar.aimarketingacademy.com/`
- **Query Entity:** Name = **Sean Chen**, Brokerage = **Gaea Realty**
- **Schedule:** 2 runs/day (`CRON_TZ=America/Los_Angeles 0 10,16 * * *` — 10:00 AM & 4:00 PM PT, staggered 1 hour after blog runs; builder call, adjustable anytime).
- **Behavior & Reporting (User Decision):**
  - During the initial live test run, verify whether `radar.aimarketingacademy.com` displays results immediately on-page or delivers them by email:
    - **If on-page:** capture scores, AI engine breakdown (ChatGPT / Google AI Overviews / AI Mode), and top action items directly, save to `content/radar-reports/YYYY-MM-DD-HH.md`, and email summary to `Bayareacindyyang@gmail.com`.
    - **If email delivery is required:** submit `ongoing@gmail.com` so the automation can read back the delivered report via the connected Gmail plugin, log it to `content/radar-reports/YYYY-MM-DD-HH.md`, and forward the structured summary to `Bayareacindyyang@gmail.com`.
  - **Compliance & Anti-Bot Guardrail:** Do NOT bypass CAPTCHAs or anti-bot checks. If a CAPTCHA or SMS gate blocks unattended runs, stop and email `Bayareacindyyang@gmail.com` with the exact block so the user can complete it manually.

---

## 6. What's Left to the Builder

- Exact CSS spacing, responsive breakpoints, and typography scale for the bilingual Video card titles and Blog category pills (must match existing dark matte charcoal/Gaea-gold palette in `src/site.css`).
- Exact neighborhood list expansion beyond the seed neighborhoods across the 10 selected Santa Clara County cities.
- Helper structure for `scripts/prerender.mjs` and unit tests covering `format.ts` (YouTube embeds, tables, lists, FAQ extraction, XSS escaping), URL language routing, and category fallback resolution.
- Exact `dev-mocks/routes.ts` entries and test assertions in `shuoranz/gforce-frontend` to satisfy its `npm test` and `npm run build` gates.
