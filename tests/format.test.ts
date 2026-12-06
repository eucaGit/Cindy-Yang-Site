// The blog's Markdown and link helpers (src/lib/format.ts): escape everything,
// links only to http(s) or the site's own pages, the old site's paths mapped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asset, extractFaqs, localHref, md, when, youtubeId } from '../src/lib/format.ts';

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

test('youtubeId extracts valid 11-char IDs and rejects invalid or unsafe URLs', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=GQNAWw-2gVo'), 'GQNAWw-2gVo');
  assert.equal(youtubeId('https://youtu.be/GQNAWw-2gVo?t=30'), 'GQNAWw-2gVo');
  assert.equal(youtubeId('https://www.youtube.com/shorts/GQNAWw-2gVo'), 'GQNAWw-2gVo');
  assert.equal(youtubeId('https://www.youtube.com/embed/GQNAWw-2gVo'), 'GQNAWw-2gVo');
  assert.equal(youtubeId('https://www.youtube.com/watch?v=short'), null);
  assert.equal(youtubeId('https://evil.com/watch?v=GQNAWw-2gVo'), null);
  assert.equal(youtubeId('javascript:alert(1)'), null);
});

test('md renders YouTube embeds, h3, lists, blockquotes, tables, and escapes XSS', () => {
  const yt = md('https://youtu.be/GQNAWw-2gVo');
  assert.match(yt, /<div class="embed-yt"><iframe src="https:\/\/www\.youtube-nocookie\.com\/embed\/GQNAWw-2gVo\?rel=0"/);
  assert.equal(md('### South Palo Alto'), '<h3>South Palo Alto</h3>');
  assert.equal(md('- One\n- Two'), '<ul><li>One</li><li>Two</li></ul>');
  assert.equal(md('1. First\n2. Second'), '<ol><li>First</li><li>Second</li></ol>');
  assert.equal(md('> Direct *answer* with `code`'), '<blockquote>Direct <em>answer</em> with <code>code</code></blockquote>');
  const tbl = md('| Item | Cost |\n| --- | --- |\n| Tax | <script>alert(1)</script> |');
  assert.match(tbl, /<div class="tbl-wrap"><table><thead><tr><th>Item<\/th><th>Cost<\/th><\/tr><\/thead><tbody><tr><td>Tax<\/td><td>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/td><\/tr><\/tbody><\/table><\/div>/);
});

test('extractFaqs parses FAQ and 常见问题 sections cleanly', () => {
  const src = [
    '## Intro',
    'Overview.',
    '## FAQ',
    '### How much is Palo Alto transfer tax?',
    'Palo Alto charges **$3.30 per $1,000** plus Santa Clara County tax.',
    '### Who pays it?',
    'Negotiable between buyer and seller.',
    '## Next Steps',
    'Contact Cindy.',
  ].join('\n\n');
  assert.deepEqual(extractFaqs(src), [
    { question: 'How much is Palo Alto transfer tax?', answer: 'Palo Alto charges $3.30 per $1,000 plus Santa Clara County tax.' },
    { question: 'Who pays it?', answer: 'Negotiable between buyer and seller.' },
  ]);

  const zh = '## 常见问题\n\n### 卖房过户费谁出？\n\n通常买卖双方协商。\n';
  assert.deepEqual(extractFaqs(zh), [
    { question: '卖房过户费谁出？', answer: '通常买卖双方协商。' },
  ]);

  const singleNl = '## FAQ\n### Single newline question?\nSingle newline answer.';
  assert.deepEqual(extractFaqs(singleNl), [
    { question: 'Single newline question?', answer: 'Single newline answer.' },
  ]);
  assert.equal(md('### Heading\nParagraph under heading.'), '<h3>Heading</h3><p>Paragraph under heading.</p>');
});
