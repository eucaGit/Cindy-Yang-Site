import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminPostPayload } from '../scripts/publish-draft.mjs';

test('buildAdminPostPayload builds G-Force admin PUT body with synced cat:<category> tag', () => {
  const draft = {
    slug: 'palo-alto-transfer-tax',
    date: '2026-12-06',
    category: 'seller',
    tags: ['Palo Alto', 'South Palo Alto', 'cat:buyer'],
    cover: '/img/growth-journey.webp',
    title_en: 'Palo Alto Transfer Tax',
    title_zh: '帕洛阿尔托过户税',
    excerpt_en: 'Seller closing cost guide.',
    excerpt_zh: '卖房过户费指南。',
    body_en: 'English body.',
    body_zh: '中文正文。',
  };
  const payload = buildAdminPostPayload(draft, true);
  assert.equal(payload.key, 'palo-alto-transfer-tax');
  assert.equal(payload.visible, true);
  assert.deepEqual(payload.data.tags, ['cat:seller', 'Palo Alto', 'South Palo Alto']);
  assert.equal('category' in payload.data, false);
});

test('buildAdminPostPayload rejects invalid slug', () => {
  assert.throws(() => buildAdminPostPayload({ slug: 'Bad Slug!', category: 'seller', title_en: 'A', body_en: 'B' }));
});
