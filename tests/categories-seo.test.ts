import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_CATEGORIES,
  VIDEO_CATEGORIES,
  postHasLang,
  resolvePostCategory,
  resolveVideoCategory,
  visiblePostTags,
} from '../src/lib/categories.ts';
import {
  SERVED_CITIES,
  SITE_ORIGIN,
  buildAlternates,
  buildHomeJsonLd,
  buildPostJsonLd,
} from '../src/lib/seo.ts';

test('resolvePostCategory respects explicit category, cat: tags, legacy bio tags, and default', () => {
  assert.equal(resolvePostCategory({ category: 'buyer', tags: ['cat:seller'] }), 'buyer');
  assert.equal(resolvePostCategory({ tags: ['cat:buyer', 'Palo Alto'] }), 'buyer');
  assert.equal(resolvePostCategory({ tags: ['cat:about-cindy', 'women'] }), 'about-cindy');
  assert.equal(resolvePostCategory({ tags: ['growth', 'education', 'women', 'leadership'] }), 'about-cindy');
  assert.equal(resolvePostCategory({ tags: ['Palo Alto', 'transfer-tax'] }), 'seller');
  assert.deepEqual(BLOG_CATEGORIES.map(c => c.key), ['seller', 'buyer', 'about-cindy']);
});

test('visiblePostTags hides internal cat:* prefix tags', () => {
  assert.deepEqual(visiblePostTags(['cat:buyer', 'Palo Alto', 'Midtown']), ['Palo Alto', 'Midtown']);
  assert.deepEqual(visiblePostTags(undefined), []);
});

test('resolveVideoCategory falls back cleanly to exclusive-listings', () => {
  assert.equal(resolveVideoCategory({ category: 'seller-playbook', youtube: 'GQNAWw-2gVo' }), 'seller-playbook');
  assert.equal(resolveVideoCategory({ youtube: 'GQNAWw-2gVo' }), 'exclusive-listings');
  assert.deepEqual(VIDEO_CATEGORIES.map(c => c.key), ['exclusive-listings', 'seller-playbook', 'growth-insights']);
});

test('postHasLang checks both title and body presence', () => {
  const enOnly = { title_en: 'T', title_zh: '', body_en: 'Body', body_zh: '' };
  assert.equal(postHasLang(enOnly, 'en'), true);
  assert.equal(postHasLang(enOnly, 'zh'), false);
});

test('buildAlternates handles bilingual and single-language SEO rules', () => {
  const biEn = buildAlternates('/blog/test', 'en', true, true);
  assert.equal(biEn.noindex, false);
  assert.equal(biEn.canonical, `${SITE_ORIGIN}/blog/test`);
  assert.equal(biEn.alternates.length, 3);
  assert.deepEqual(biEn.alternates.map(a => a.hreflang), ['en', 'zh-Hans', 'x-default']);

  const missingZh = buildAlternates('/blog/test', 'zh', true, false);
  assert.equal(missingZh.noindex, true);
  assert.equal(missingZh.canonical, `${SITE_ORIGIN}/blog/test`);
  assert.deepEqual(missingZh.alternates, []);
});

test('buildHomeJsonLd includes RealEstateAgent with all 10 served Santa Clara County cities', () => {
  assert.equal(SERVED_CITIES.length, 10);
  const graphs = buildHomeJsonLd('en');
  const agent = graphs.find(g => g['@type'] === 'RealEstateAgent');
  assert.ok(agent);
  const areas = (agent.areaServed as { name: string }[]).map(a => a.name);
  assert.ok(areas.includes('Palo Alto'));
  assert.ok(areas.includes('San Jose'));
  assert.ok(!areas.includes('Campbell'));
  assert.ok(!areas.includes('Gilroy'));
});

test('buildPostJsonLd outputs BlogPosting and optional FAQPage', () => {
  const basePost = {
    slug: 'palo-alto-transfer-tax',
    date: '2026-12-06',
    tags: ['cat:seller', 'Palo Alto'],
    cover: '/img/growth-journey.webp',
    title_en: 'Palo Alto Transfer Tax',
    title_zh: '帕洛阿尔托过户税',
    excerpt_en: 'Complete seller transfer tax breakdown.',
    excerpt_zh: '完整卖房过户税说明。',
    body_en: 'Intro.\n\n## FAQ\n\n### How much is it?\n\n$3.30 per $1,000 in Palo Alto.',
    body_zh: '简介。',
  };
  const enLd = buildPostJsonLd(basePost, 'en');
  assert.deepEqual(enLd.map(x => x['@type']), ['BlogPosting', 'FAQPage']);

  const zhLd = buildPostJsonLd(basePost, 'zh');
  assert.deepEqual(zhLd.map(x => x['@type']), ['BlogPosting']);
});
