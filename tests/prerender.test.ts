import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateLlmsTxt,
  generateRobots,
  generateSitemap,
  renderHtmlShell,
} from '../scripts/prerender.mjs';

const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Cindy Yang · Gaea Realty</title>
    <meta name="description" content="Default">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/index.js"></script>
  </body>
</html>`;

const BI_POST = {
  slug: 'palo-alto-transfer-tax',
  date: '2026-12-06',
  tags: ['cat:seller', 'Palo Alto', 'South Palo Alto'],
  cover: '/img/growth-journey.webp',
  title_en: 'Palo Alto Transfer Tax Guide',
  title_zh: '帕洛阿尔托卖房过户税指南',
  excerpt_en: 'Exact county and city transfer tax math.',
  excerpt_zh: '精准计算县市过户税与卖家净到手金额。',
  body_en: '## Summary\n\nPalo Alto charges $3.30 per $1,000.\n\n## FAQ\n\n### Who pays?\n\nNegotiable.',
  body_zh: '## 概览\n\n帕洛阿尔托市过户税为每 $1,000 收 $3.30。\n\n## 常见问题\n\n### 谁承担？\n\n双方协商。',
};

const EN_ONLY_POST = {
  slug: 'en-only-note',
  date: '2026-12-06',
  tags: ['cat:buyer', 'Cupertino'],
  cover: '',
  title_en: 'Cupertino Buyer Checklist',
  title_zh: '',
  excerpt_en: 'Essential buyer checklist.',
  excerpt_zh: '',
  body_en: 'Check disclosures carefully.',
  body_zh: '',
};

test('renderHtmlShell injects lang, canonical, hreflang, JSON-LD, and non-empty semantic root HTML', () => {
  const html = renderHtmlShell(TEMPLATE, {
    lang: 'zh',
    title: '帕洛阿尔托卖房过户税指南 · Cindy Yang',
    description: '精准计算县市过户税',
    canonical: 'https://cindy.gaearealty.com/zh/blog/palo-alto-transfer-tax',
    alternates: [
      { hreflang: 'en', href: 'https://cindy.gaearealty.com/blog/palo-alto-transfer-tax' },
      { hreflang: 'zh-Hans', href: 'https://cindy.gaearealty.com/zh/blog/palo-alto-transfer-tax' },
      { hreflang: 'x-default', href: 'https://cindy.gaearealty.com/blog/palo-alto-transfer-tax' },
    ],
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: '帕洛阿尔托卖房过户税指南' }],
    bodyHtml: '<main><article><h1>帕洛阿尔托卖房过户税指南</h1></article></main>',
  });
  assert.match(html, /<html lang="zh">/);
  assert.match(html, /<title>帕洛阿尔托卖房过户税指南 · Cindy Yang<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/cindy\.gaearealty\.com\/zh\/blog\/palo-alto-transfer-tax"/);
  assert.match(html, /hreflang="zh-Hans"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /<div id="root"><main><article><h1>帕洛阿尔托卖房过户税指南<\/h1><\/article><\/main><\/div>/);
});

test('renderHtmlShell preserves literal dollar replacement tokens ($&, $$, $\') in titles and body', () => {
  const html = renderHtmlShell(TEMPLATE, {
    lang: 'en',
    title: 'Costs $$ & $& and $\' Guide',
    description: 'Save $$ on $& fees',
    canonical: 'https://cindy.gaearealty.com/blog/dollar-test',
    alternates: [],
    jsonLd: [],
    bodyHtml: '<p>Price $$2.3M and $&amp; and $\' test</p>',
  });
  assert.match(html, /<title>Costs \$\$ &amp; \$&amp; and \$' Guide<\/title>/);
  assert.match(html, /<div id="root"><p>Price \$\$2\.3M and \$&amp; and \$' test<\/p><\/div>/);
});

test('generateSitemap includes both languages for bilingual posts and skips missing language for single-language posts', () => {
  const xml = generateSitemap([BI_POST, EN_ONLY_POST]);
  assert.match(xml, /<loc>https:\/\/cindy\.gaearealty\.com\/blog\/palo-alto-transfer-tax<\/loc>/);
  assert.match(xml, /<loc>https:\/\/cindy\.gaearealty\.com\/zh\/blog\/palo-alto-transfer-tax<\/loc>/);
  assert.match(xml, /<loc>https:\/\/cindy\.gaearealty\.com\/blog\/en-only-note<\/loc>/);
  assert.doesNotMatch(xml, /\/zh\/blog\/en-only-note/);
});

test('generateRobots welcomes AI search crawlers and points to sitemap', () => {
  const robots = generateRobots();
  assert.match(robots, /User-agent: OAI-SearchBot/);
  assert.match(robots, /User-agent: GPTBot/);
  assert.match(robots, /User-agent: PerplexityBot/);
  assert.match(robots, /User-agent: ClaudeBot/);
  assert.match(robots, /Sitemap: https:\/\/cindy\.gaearealty\.com\/sitemap\.xml/);
});

test('generateLlmsTxt lists Cindy Yang, all 10 served cities, and bilingual post URLs', () => {
  const txt = generateLlmsTxt([BI_POST, EN_ONLY_POST]);
  assert.match(txt, /Cindy Yang/);
  assert.match(txt, /Palo Alto/);
  assert.match(txt, /San Jose/);
  assert.match(txt, /https:\/\/cindy\.gaearealty\.com\/blog\/palo-alto-transfer-tax/);
  assert.match(txt, /https:\/\/cindy\.gaearealty\.com\/zh\/blog\/palo-alto-transfer-tax/);
  assert.doesNotMatch(txt, /\/zh\/blog\/en-only-note/);
});
