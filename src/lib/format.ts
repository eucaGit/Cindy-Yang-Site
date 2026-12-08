// Formatting helpers (money, dates, safe links, Markdown + YouTube embeds, FAQ extraction).

export const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

const YT_ID_RE = /^[\w-]{11}$/;
const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com']);

export function youtubeId(raw: string): string | null {
  const s = String(raw || '').trim();
  if (!/^https?:\/\//i.test(s)) return null;
  try {
    const u = new URL(s);
    if (!YT_HOSTS.has(u.hostname.toLowerCase())) return null;
    let id = '';
    if (u.hostname.toLowerCase() === 'youtu.be') {
      id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (u.pathname === '/watch') {
      id = u.searchParams.get('v') || '';
    } else {
      const m = u.pathname.match(/^\/(?:embed|shorts)\/([^/?#]+)/);
      if (m) id = m[1];
    }
    return YT_ID_RE.test(id) ? id : null;
  } catch {
    return null;
  }
}

function inlineMd(raw: string): string {
  return esc(raw)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^\w*])\*([^*]+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+|\/[^)]+|[^)]+\.html[^)]*)\)/g, (_m, t: string, u: string) => {
      const href = localHref(u.replace(/&amp;/g, '&'));
      const ext = /^https?:/i.test(href);
      return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''} style="color:var(--gaea)">${t}</a>`;
    });
}

function parseTable(block: string): string | null {
  const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2 || !lines[0].includes('|') || !/^\|?[\s:-]+\|[\s|:-]*$/.test(lines[1])) return null;
  const splitRow = (row: string) => row.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  const head = splitRow(lines[0]).map(c => `<th>${inlineMd(c)}</th>`).join('');
  const body = lines.slice(2).map(r => `<tr>${splitRow(r).map(c => `<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="tbl-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function splitBlocks(src: string): string[] {
  const out: string[] = [];
  for (const raw of String(src || '').replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n');
    let buf: string[] = [];
    for (const line of lines) {
      if (/^#{2,3}\s+/.test(line.trim())) {
        if (buf.length) { out.push(buf.join('\n').trim()); buf = []; }
        out.push(line.trim());
      } else {
        buf.push(line);
      }
    }
    if (buf.length) out.push(buf.join('\n').trim());
  }
  return out.filter(Boolean);
}

// Escape-first Markdown: ##/### headings, images, YouTube embeds, lists, blockquotes,
// pipe tables, **bold**, *italic*, `code`, [text](url).
export function md(src: string): string {
  return splitBlocks(src).map(b => {
    const im = b.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (im) return `<img src="${esc(asset(im[2]))}" alt="${esc(im[1])}" loading="lazy">`;

    if (!b.includes('\n')) {
      const yt = youtubeId(b);
      if (yt) {
        return `<div class="embed-yt"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy" title="YouTube video"></iframe></div>`;
      }
    }

    const table = parseTable(b);
    if (table) return table;

    if (b.startsWith('### ')) return `<h3>${inlineMd(b.slice(4))}</h3>`;
    if (b.startsWith('## ')) return `<h2>${inlineMd(b.slice(3))}</h2>`;

    const lines = b.split('\n');
    if (lines.every(l => /^>\s?/.test(l))) {
      return `<blockquote>${lines.map(l => inlineMd(l.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    }
    if (lines.every(l => /^[-*]\s+/.test(l))) {
      return `<ul>${lines.map(l => `<li>${inlineMd(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    }
    if (lines.every(l => /^\d+\.\s+/.test(l))) {
      return `<ol>${lines.map(l => `<li>${inlineMd(l.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`;
    }

    return `<p>${inlineMd(b).replace(/\n/g, '<br>')}</p>`;
  }).join('');
}

export interface FaqItem {
  question: string;
  answer: string;
}

function stripMdPlain(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*([^*]+?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const FAQ_HEADING_RE = /^##\s+(?:(?:faq|frequently asked questions)\b|常见问题|常见问答)/i;

export function extractFaqs(src: string): FaqItem[] {
  const blocks = splitBlocks(src);
  const items: FaqItem[] = [];
  let inFaq = false;
  let currentQ = '';
  let currentA: string[] = [];

  const flush = () => {
    if (currentQ && currentA.length) {
      items.push({ question: stripMdPlain(currentQ), answer: stripMdPlain(currentA.join(' ')) });
    }
    currentQ = '';
    currentA = [];
  };

  for (const b of blocks) {
    if (b.startsWith('## ')) {
      if (inFaq) { flush(); break; }
      if (FAQ_HEADING_RE.test(b)) inFaq = true;
      continue;
    }
    if (!inFaq) continue;
    if (b.startsWith('### ')) {
      flush();
      currentQ = b.slice(4).trim();
    } else if (currentQ) {
      currentA.push(b);
    }
  }
  if (inFaq) flush();
  return items;
}
