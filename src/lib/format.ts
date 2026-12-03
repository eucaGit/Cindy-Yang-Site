// The old site's helpers (index.html, site.js): money, dates, the spec line,
// and its very small Markdown for blog posts.

export const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const money = (n: number) => `$${n.toLocaleString('en-US')}`;

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "2022", "2022-09" or "2022-09-28", shown to the precision the source had.
export function when(d: string, zh: boolean): string {
  const p = String(d || '').split('-');
  if (!p[0]) return '';
  if (p.length === 1) return zh ? `${p[0]}年` : p[0];
  if (p.length === 2) return zh ? `${p[0]}年${+p[1]}月` : `${MON[+p[1] - 1]} ${p[0]}`;
  return zh ? `${p[0]}年${+p[1]}月${+p[2]}日` : `${MON[+p[1] - 1]} ${+p[2]}, ${p[0]}`;
}

// A photo or link path from the content: https as it is, the site's own files from the root.
export function asset(p: string): string {
  const s = String(p || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  if (s.includes(':')) return '';
  return `/${s}`;
}

// The old site's links inside a post: its pages map to the new addresses.
export function localHref(u: string): string {
  const s = String(u || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.includes(':')) return '#';
  const post = s.match(/^(?:\.?\/)?blog\.html\?p=([\w-]+)/);
  if (post) return `/blog/${post[1]}`;
  if (/^(?:\.?\/)?blog\.html/.test(s)) return '/blog';
  const home = s.match(/^(?:\.?\/)?index\.html(#[\w-]+)?$/);
  if (home) return `/${home[1] || ''}`;
  return asset(s);
}

// ## headings, ![alt](src) images, **bold**, [text](url), paragraphs. Everything is
// escaped first; links go only to http(s) or the site's own pages.
export function md(src: string): string {
  return String(src || '').split(/\n{2,}/).map(block => {
    const b = block.trim();
    if (!b) return '';
    const im = b.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (im) return `<img src="${esc(asset(im[2]))}" alt="${esc(im[1])}" loading="lazy">`;
    const h = esc(b)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:[^)]+|[^)]+\.html[^)]*)\)/g, (_m, t: string, u: string) => {
        const href = localHref(u.replace(/&amp;/g, '&'));
        const ext = /^https?:/i.test(href);
        return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''} style="color:var(--gaea)">${t}</a>`;
      })
      .replace(/\n/g, '<br>');
    if (b.startsWith('## ')) return `<h2>${h.slice(3)}</h2>`;
    return `<p>${h}</p>`;
  }).join('');
}
