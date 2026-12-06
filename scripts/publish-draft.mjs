// Publishes an approved bilingual draft JSON to G-Force (`/api/v1/agent-site/cindy/admin/items/post`)
// and updates `content/topic-matrix.json` status to `published`.
// Usage:
//   node scripts/publish-draft.mjs content/drafts/2026-12-06-slug.json --dry-run
//   GFORCE_TOKEN=<jwt> node scripts/publish-draft.mjs content/drafts/2026-12-06-slug.json [--publish]
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MATRIX_PATH = path.join(ROOT, 'content', 'topic-matrix.json');
const GFORCE_API = (process.env.GFORCE_API_URL || 'https://gforce.gaearealty.com/api/v1').replace(/\/$/, '');
const VALID_CATS = new Set(['seller', 'buyer', 'about-cindy']);
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,79}$/;

export function buildAdminPostPayload(draft, visible = false, includeNativeCategory = false) {
  const slug = String(draft.slug || '').trim();
  if (!SLUG_RE.test(slug)) {
    throw new Error(`Invalid slug "${slug}": must match ${SLUG_RE}`);
  }
  const rawCat = String(draft.category || 'seller').trim().toLowerCase();
  if (!VALID_CATS.has(rawCat)) {
    throw new Error(`Invalid category "${rawCat}": must be seller | buyer | about-cindy`);
  }
  const baseTags = Array.isArray(draft.tags)
    ? draft.tags.map(t => String(t).trim()).filter(t => t && !/^cat:/i.test(t))
    : [];
  const data = {
    title_en: String(draft.title_en || '').trim(),
    title_zh: String(draft.title_zh || '').trim(),
    date: String(draft.date || new Date().toLocaleDateString('en-CA')).trim(),
    tags: [`cat:${rawCat}`, ...baseTags],
    cover: String(draft.cover || '').trim(),
    excerpt_en: String(draft.excerpt_en || '').trim(),
    excerpt_zh: String(draft.excerpt_zh || '').trim(),
    body_en: String(draft.body_en || '').trim(),
    body_zh: String(draft.body_zh || '').trim(),
  };
  if (includeNativeCategory) data.category = rawCat;
  return { key: slug, visible: Boolean(visible), data };
}

async function main() {
  const args = process.argv.slice(2);
  const draftArg = args.find(a => !a.startsWith('--'));
  const dryRun = args.includes('--dry-run');
  const publish = args.includes('--publish');
  const nativeCat = args.includes('--native-category');

  if (!draftArg) {
    console.error('Usage: node scripts/publish-draft.mjs <draft.json> [--dry-run] [--publish]');
    process.exit(1);
  }
  const draft = JSON.parse(readFileSync(path.resolve(draftArg), 'utf8'));
  const payload = buildAdminPostPayload(draft, publish, nativeCat);

  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const token = process.env.GFORCE_TOKEN;
  if (!token) {
    console.error('Missing GFORCE_TOKEN env var. Set GFORCE_TOKEN to a valid G-Force JWT or run with --dry-run.');
    process.exit(1);
  }

  const res = await fetch(`${GFORCE_API}/agent-site/cindy/admin/items/post`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`G-Force publish failed (${res.status}): ${body?.error?.message || JSON.stringify(body)}`);
  }

  if (draft.topic_id) {
    const matrix = JSON.parse(readFileSync(MATRIX_PATH, 'utf8'));
    const entry = matrix.topics.find(t => t.id === draft.topic_id);
    if (entry) {
      entry.status = publish ? 'published' : 'approved';
      writeFileSync(MATRIX_PATH, JSON.stringify(matrix, null, 2) + '\n', 'utf8');
    }
  }
  console.log(`[publish-draft] ${publish ? 'Published' : 'Saved draft'} /blog/${payload.key} & /zh/blog/${payload.key}`);
}

const isEntry = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntry) {
  main().catch(err => {
    console.error('[publish-draft] Error:', err.message);
    process.exit(1);
  });
}
