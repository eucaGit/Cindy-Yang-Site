// The blog's Markdown and link helpers (src/lib/format.ts): escape everything,
// links only to http(s) or the site's own pages, the old site's paths mapped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asset, localHref, md, when } from '../src/lib/format.ts';

test('md escapes HTML and builds its few tags', () => {
  assert.equal(md('<script>x</script>'), '<p>&lt;script&gt;x&lt;/script&gt;</p>');
  assert.equal(md('## Hi **there**'), '<h2>Hi <b>there</b></h2>');
  assert.equal(md('![cap](img/a.webp)'), '<img src="/img/a.webp" alt="cap" loading="lazy">');
  assert.match(md('[go](https://x.com/a?b=1&c=2)'), /href="https:\/\/x\.com\/a\?b=1&amp;c=2" target="_blank"/);
});

test('no script links, the old pages mapped', () => {
  assert.match(md('[x](javascript:void0//x.html)'), /href="#"/);
  assert.equal(localHref('blog.html?p=from-cadet-to-founder'), '/blog/from-cadet-to-founder');
  assert.equal(localHref('index.html#top'), '/#top');
  assert.equal(localHref('blog.html'), '/blog');
  assert.equal(asset('img/x.png'), '/img/x.png');
  assert.equal(asset('data:x'), '');
});

test('dates to the precision given', () => {
  assert.equal(when('2022', false), '2022');
  assert.equal(when('2022-09', false), 'Sep 2022');
  assert.equal(when('2022-09-28', true), '2022年9月28日');
});
