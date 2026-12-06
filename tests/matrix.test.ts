import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SERVED_CITIES } from '../src/lib/seo.ts';

const MATRIX_PATH = join(import.meta.dirname, '..', 'content', 'topic-matrix.json');
const EXCLUDED = new Set(['Campbell', 'Milpitas', 'Morgan Hill', 'Gilroy', 'Monte Sereno']);
const REQUIRED_ABOUT_PILLARS = ['women', 'growth', 'family', 'health', 'financial-freedom', 'career', 'education'];

test('topic-matrix.json has >= 60 unique bilingual hyper-local GEO topics covering all 10 cities and About Cindy pillars', () => {
  const data = JSON.parse(readFileSync(MATRIX_PATH, 'utf8'));
  const topics = data.topics;
  assert.ok(Array.isArray(topics) && topics.length >= 60, `Expected >= 60 topics, got ${topics?.length}`);

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const cityCounts = new Map<string, number>();
  const aboutPillars = new Set<string>();

  for (const t of topics) {
    assert.ok(t.id && !ids.has(t.id), `Duplicate or missing id: ${t.id}`);
    assert.ok(t.slug && !slugs.has(t.slug), `Duplicate or missing slug: ${t.slug}`);
    ids.add(t.id);
    slugs.add(t.slug);

    assert.ok(['seller', 'buyer', 'about-cindy'].includes(t.category), `Invalid category: ${t.category}`);
    assert.ok(['queued', 'drafted', 'approved', 'published'].includes(t.status), `Invalid status: ${t.status}`);
    assert.ok(t.title_en?.trim() && t.title_zh?.trim(), `Missing bilingual title on ${t.id}`);
    assert.ok(t.query_en?.trim() && t.query_zh?.trim(), `Missing bilingual search query on ${t.id}`);
    assert.ok(t.intent?.trim() && t.funnel_stage?.trim(), `Missing intent/funnel_stage on ${t.id}`);

    if (t.city) {
      assert.ok(!EXCLUDED.has(t.city), `Excluded city present: ${t.city}`);
      cityCounts.set(t.city, (cityCounts.get(t.city) || 0) + 1);
      if (t.category !== 'about-cindy') {
        assert.ok(t.neighborhood?.trim(), `Missing hyper-local neighborhood on ${t.id}`);
      }
    }
    if (t.category === 'about-cindy' && Array.isArray(t.pillars)) {
      for (const p of t.pillars) aboutPillars.add(p);
    }
  }

  for (const city of SERVED_CITIES) {
    const count = cityCounts.get(city) || 0;
    assert.ok(count >= 4, `City ${city} has only ${count} topics (expected >= 4)`);
  }
  for (const pillar of REQUIRED_ABOUT_PILLARS) {
    assert.ok(aboutPillars.has(pillar), `Missing About Cindy pillar: ${pillar}`);
  }
});
